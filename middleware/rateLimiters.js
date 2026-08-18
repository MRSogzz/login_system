const rateLimit = require('express-rate-limit');

exports.loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: req => req.ip,
  validate: { ip: false }, // 關閉 IPv6 檢查
  handler: (req, res) => res.status(429).json({ error: 'Too many login attempts.' }),
});

exports.registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: req => req.ip,
  validate: { ip: false },
  handler: (req, res) => res.status(429).json({ error: 'Too many registration attempts.' }),
});

exports.mfaSetupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: req => req.ip,
  validate: { ip: false },
  handler: (req, res) => res.status(429).json({ error: 'Too many MFA setup attempts.' }),
});

exports.mfaVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: req => req.ip,
  validate: { ip: false },
  handler: (req, res) => res.status(429).json({ error: 'Too many MFA verification attempts.' }),
});