const userModel = require('../models/user.model');
const passwordService = require('../services/password.service');
const jwtService = require('../services/jwt.service');
const loginDelayService = require('../services/loginDelay.service');
const mfaLockService = require('../services/mfaLock.service');
const totpService = require('../services/totp.service');
const config = require('../config');
const { COMMON_PASSWORDS } = require('../utils/constants');
const { sha256 } = require('../utils/crypto.util');

const refreshLocks = new Map();

// ============================================================
// 註冊（✅ 修正：加入 responsibility）
// ============================================================
exports.register = async (req, res) => {
  const { username, password, responsibility = 'employee' } = req.body;
  const genericError = 'Registration failed, please try again later.';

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
    const passwordHash = await passwordService.hash(password);
    if (userModel.findByUsername(username)) {
      return res.status(400).json({ error: genericError });
    }
    // ✅ 傳入 responsibility
    const newUser = new userModel.User({ username, passwordHash, responsibility });
    userModel.save(newUser);
    console.log(`[AUDIT] User registered: ${username} (${responsibility})`);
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

  if (mfaLockService.isLocked(user)) {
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
      responsibility: user.responsibility,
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
  if (refreshLocks.has(tokenHash)) {
    try { await refreshLocks.get(tokenHash); } catch {}
    return res.status(409).json({ error: 'Refresh token already used. Please login again.' });
  }

  let lockResolve;
  const lockPromise = new Promise(resolve => { lockResolve = resolve; });
  refreshLocks.set(tokenHash, lockPromise);

  try {
    const result = jwtService.verifyRefreshToken(rawToken);
    if (!result.valid) {
      if (result.decoded && result.reason === 'revoked') {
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
    responsibility: user.responsibility,
    mfaEnabled: user.mfaEnabled,
  });
};