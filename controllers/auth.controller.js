const userModel = require('../models/user.model');
const passwordService = require('../services/password.service');
const jwtService = require('../services/jwt.service');
const loginDelayService = require('../services/loginDelay.service');
const mfaLockService = require('../services/mfaLock.service');
const totpService = require('../services/totp.service');
const config = require('../config');
const { COMMON_PASSWORDS } = require('../utils/constants');
const { sha256 } = require('../utils/crypto.util');

// 記憶體鎖（Refresh Token 原子操作）
const refreshLocks = new Map();

// ============================================================
// 註冊
// ============================================================
exports.register = async (req, res) => {
  const { username, password } = req.body;
  const genericError = 'Registration failed, please try again later.';

  // 輸入驗證
  if (!username || !password) {
    return res.status(400).json({ error: genericError });
  }
  if (username.length < 3 || username.length > 30) {
    return res.status(400).json({ error: genericError });
  }
  if (password.length < 12 || password.length > 128) {
    return res.status(400).json({ error: genericError });
  }
  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    return res.status(400).json({ error: genericError });
  }

  try {
    // 先執行 Argon2 hash（防止 Timing Enumeration）
    const passwordHash = await passwordService.hash(password);

    // 檢查用戶是否存在
    if (userModel.findByUsername(username)) {
      // 存在則丟棄 hash，回傳通用錯誤
      return res.status(400).json({ error: genericError });
    }

    // 不存在則儲存
    const newUser = new userModel.User({ username, passwordHash });
    userModel.save(newUser);
    console.log(`[AUDIT] User registered: ${username}`);
    res.status(201).json({ message: 'Registration successful.' });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: genericError });
  }
};

// ============================================================
// 登入
// ============================================================
exports.login = async (req, res) => {
  const { username, password, mfaCode } = req.body;
  const ip = req.ip;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const user = userModel.findByUsername(username);
  if (!user) {
    await passwordService.dummyVerify(password);
    const delay = loginDelayService.recordFailure(username, ip);
    await new Promise(r => setTimeout(r, delay * 1000));
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // 檢查 MFA 鎖定（但統一返回 401，不透露狀態）
  if (mfaLockService.isLocked(user)) {
    // 記錄失敗但不透露原因
    const delay = loginDelayService.recordFailure(username, ip);
    await new Promise(r => setTimeout(r, delay * 1000));
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const passwordValid = await passwordService.verify(user.passwordHash, password);
  if (!passwordValid) {
    const delay = loginDelayService.recordFailure(username, ip);
    await new Promise(r => setTimeout(r, delay * 1000));
    console.log(`[AUDIT] Failed login for ${user.username}`);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  loginDelayService.reset(username, ip);

  // MFA 驗證
  if (user.mfaEnabled) {
    if (!mfaCode) {
      return res.status(200).json({ mfaRequired: true });
    }
    if (!totpService.verify(user.mfaSecret, mfaCode)) {
      mfaLockService.recordFailure(user);
      console.log(`[AUDIT] Failed MFA for ${user.username}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    mfaLockService.reset(user);
  }

  // 發行 Token
  const accessToken = jwtService.generateAccessToken(user.id);
  const refreshToken = jwtService.generateRefreshToken(user.id);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: config.COOKIE_SAMESITE,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth/refresh',
  });

  res.json({
    accessToken,
    user: {
      id: user.id,
      username: user.username,
      mfaEnabled: user.mfaEnabled,
    },
  });
  console.log(`[AUDIT] Successful login for ${user.username}`);
};

// ============================================================
// 刷新 Access Token
// ============================================================
exports.refresh = async (req, res) => {
  const rawToken = req.cookies.refreshToken;
  if (!rawToken) {
    return res.status(401).json({ error: 'Refresh token missing' });
  }

  const tokenHash = sha256(rawToken);

  // 原子鎖：同一 token 只能有一個請求處理
  if (refreshLocks.has(tokenHash)) {
    try {
      await refreshLocks.get(tokenHash);
    } catch {
      // 忽略
    }
    return res.status(409).json({ error: 'Refresh token already processed. Please login again.' });
  }

  let lockResolve;
  const lockPromise = new Promise(resolve => { lockResolve = resolve; });
  refreshLocks.set(tokenHash, lockPromise);

  try {
    const result = jwtService.verifyRefreshToken(rawToken);
    if (!result.valid) {
      // Token 不存在或已撤銷
      if (result.decoded && result.reason === 'revoked') {
        // 檢查 family 是否仍活躍 → 判定為重放攻擊
        const familyId = result.decoded.familyId;
        if (jwtService.isFamilyActive(familyId)) {
          console.warn(`[SECURITY] Reuse detected, revoking family ${familyId}`);
          jwtService.revokeFamily(familyId);
        }
      }
      res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const { decoded, stored } = result;
    const user = userModel.findById(decoded.sub);
    if (!user) {
      jwtService.revokeRefreshToken(rawToken);
      res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
      return res.status(401).json({ error: 'User not found' });
    }

    // 正常輪換：撤銷舊 Token，發行新 Token（同一 family）
    const newJti = crypto.randomUUID();
    jwtService.revokeRefreshToken(rawToken, newJti);
    const newRefreshToken = jwtService.generateRefreshToken(user.id, stored.familyId);
    const newAccessToken = jwtService.generateAccessToken(user.id);

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: config.COOKIE_SECURE,
      sameSite: config.COOKIE_SAMESITE,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth/refresh',
    });

    res.json({ accessToken: newAccessToken });
  } catch (err) {
    console.error('Refresh error:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    refreshLocks.delete(tokenHash);
    if (lockResolve) lockResolve();
  }
};

// ============================================================
// 登出
// ============================================================
exports.logout = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    jwtService.revokeRefreshToken(refreshToken);
    res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
  }
  res.json({ message: 'Logged out successfully' });
};

// ============================================================
// 取得個人資訊
// ============================================================
exports.me = async (req, res) => {
  const user = userModel.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    id: user.id,
    username: user.username,
    mfaEnabled: user.mfaEnabled,
  });
};