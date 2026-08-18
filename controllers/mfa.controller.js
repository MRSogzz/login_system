const userModel = require('../models/user.model');
const totpService = require('../services/totp.service');

// ============================================================
// MFA 設定（產生 Secret）
// ============================================================
exports.setup = async (req, res) => {
  const user = userModel.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.mfaEnabled) return res.status(400).json({ error: 'MFA already enabled' });

  const secret = totpService.generateSecret(user.username);
  const qrCode = await totpService.generateQRCode(secret.otpauth_url);
  const encryptedSecret = totpService.encryptSecret(secret.base32);

  // secretDisplayed = true 表示已回傳給客戶端（僅此一次）
  user.mfaSetupSession = {
    secret: encryptedSecret,
    secretDisplayed: true,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  };
  user._mfaVerifyFailures = 0;
  user._mfaVerifyLockedUntil = null;
  userModel.save(user);

  res.json({ secret: secret.base32, qrCode });
};

// ============================================================
// 啟用 MFA（驗證並啟用）
// ============================================================
exports.verify = async (req, res) => {
  const { mfaCode } = req.body;
  if (!mfaCode) return res.status(400).json({ error: 'MFA code required' });

  const user = userModel.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.mfaEnabled) return res.status(400).json({ error: 'MFA already enabled' });

  const session = user.mfaSetupSession;
  if (!session) return res.status(400).json({ error: 'Please setup MFA first' });
  if (new Date() > session.expiresAt) {
    user.mfaSetupSession = null;
    userModel.save(user);
    return res.status(400).json({ error: 'MFA setup expired. Please re-initiate.' });
  }

  // MFA 驗證失敗鎖定（獨立於登入 MFA 鎖定）
  if (user._mfaVerifyLockedUntil && new Date() < user._mfaVerifyLockedUntil) {
    const remaining = Math.ceil((user._mfaVerifyLockedUntil - Date.now()) / 1000);
    return res.status(423).json({ error: `MFA verification locked. Try again in ${remaining}s.` });
  }

  if (user._mfaVerifyFailures === undefined) user._mfaVerifyFailures = 0;

  const isValid = totpService.verify(session.secret, mfaCode);
  if (!isValid) {
    user._mfaVerifyFailures += 1;
    if (user._mfaVerifyFailures >= 3) {
      user._mfaVerifyLockedUntil = new Date(Date.now() + 15 * 60 * 1000);
    }
    userModel.save(user);
    return res.status(401).json({ error: 'Invalid MFA code' });
  }

  // 啟用 MFA
  user.mfaEnabled = true;
  user.mfaSecret = session.secret;
  user.mfaSetupSession = null;
  user._mfaVerifyFailures = 0;
  user._mfaVerifyLockedUntil = null;
  userModel.save(user);

  console.log(`[AUDIT] MFA enabled for ${user.username}`);
  res.json({ message: 'MFA enabled successfully' });
};