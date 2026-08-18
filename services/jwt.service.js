const jwt = require('jsonwebtoken');
const config = require('../config');
const { sha256, uuid } = require('../utils/crypto.util');
const refreshTokenModel = require('../models/refreshToken.model');

module.exports = {
  generateAccessToken(userId) {
    return jwt.sign(
      { sub: userId, type: 'access' },
      config.JWT_ACCESS_SECRET,
      { expiresIn: '15m', issuer: 'myapp', audience: 'myapp-api' }
    );
  },

  generateRefreshToken(userId, familyId = null) {
    const jti = uuid();
    const fId = familyId || uuid();
    const token = jwt.sign(
      { sub: userId, type: 'refresh', jti, familyId: fId },
      config.JWT_REFRESH_SECRET,
      { expiresIn: '7d', issuer: 'myapp', audience: 'myapp-api' }
    );
    const tokenHash = sha256(token);
    refreshTokenModel.add(
      tokenHash,
      userId,
      jti,
      fId,
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    );
    return token;
  },

  verifyAccessToken(token) {
    try {
      const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET, {
        algorithms: ['HS256'],
        issuer: 'myapp',
        audience: 'myapp-api',
      });
      if (decoded.type !== 'access') throw new Error();
      return decoded;
    } catch {
      return null;
    }
  },

  verifyRefreshToken(rawToken) {
    try {
      const decoded = jwt.verify(rawToken, config.JWT_REFRESH_SECRET, {
        algorithms: ['HS256'],
        issuer: 'myapp',
        audience: 'myapp-api',
      });
      if (decoded.type !== 'refresh') throw new Error();

      const stored = refreshTokenModel.findByHash(sha256(rawToken));
      if (!stored) {
        return { decoded, valid: false, reason: 'not_found' };
      }
      if (stored.revokedAt) {
        return { decoded, valid: false, reason: 'revoked', stored };
      }
      if (new Date() > stored.expiresAt) {
        return { decoded, valid: false, reason: 'expired', stored };
      }
      return { decoded, valid: true, stored };
    } catch (err) {
      return { decoded: null, valid: false, reason: 'invalid' };
    }
  },

  revokeRefreshToken(rawToken, replacedBy = null) {
    refreshTokenModel.revokeByHash(sha256(rawToken), replacedBy);
  },

  revokeAllUser(userId) {
    refreshTokenModel.removeByUserId(userId);
  },

  revokeFamily(familyId) {
    refreshTokenModel.revokeAllByFamily(familyId);
  },

  isFamilyActive(familyId) {
    return refreshTokenModel.isFamilyActive(familyId);
  },
};