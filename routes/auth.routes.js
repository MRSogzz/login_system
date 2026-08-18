const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const mfaController = require('../controllers/mfa.controller');
const authenticate = require('../middleware/authenticate');
const {
  loginLimiter,
  registerLimiter,
  mfaSetupLimiter,
  mfaVerifyLimiter,
} = require('../middleware/rateLimiters');

router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

router.post('/mfa/setup', authenticate, mfaSetupLimiter, mfaController.setup);
router.post('/mfa/verify', authenticate, mfaVerifyLimiter, mfaController.verify);

module.exports = router;