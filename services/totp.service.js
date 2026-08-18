const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { encrypt, decrypt } = require('../utils/crypto.util');
const config = require('../config');

module.exports = {
  generateSecret(username) {
    return speakeasy.generateSecret({
      name: `MyApp:${username}`,
      issuer: 'MyApp',
      length: 20,
    });
  },

  verify(encryptedSecret, token) {
    const plain = config.ENCRYPT_TOTP
      ? decrypt(encryptedSecret, config.TOTP_ENCRYPTION_KEY_BUFFER)
      : encryptedSecret;
    return speakeasy.totp.verify({
      secret: plain,
      encoding: 'base32',
      token,
      window: 1,
    });
  },

  async generateQRCode(otpauthUrl) {
    return await QRCode.toDataURL(otpauthUrl);
  },

  encryptSecret(plain) {
    if (!config.ENCRYPT_TOTP) return plain;
    // 傳入 Buffer
    return encrypt(plain, config.TOTP_ENCRYPTION_KEY_BUFFER);
  },
};