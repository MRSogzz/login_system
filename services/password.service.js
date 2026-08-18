const argon2 = require('argon2');
const config = require('../config');
const crypto = require('crypto');

let dummyHash = null;

module.exports = {
  async hash(plain) {
    return argon2.hash(plain + config.PEPPER, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  },

  async verify(hashed, plain) {
    try {
      return await argon2.verify(hashed, plain + config.PEPPER);
    } catch {
      return false;
    }
  },

  async dummyVerify(password) {
    if (!dummyHash) {
      dummyHash = await argon2.hash(crypto.randomBytes(32).toString('hex'), {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });
    }
    try {
      await argon2.verify(dummyHash, password + config.PEPPER);
    } catch {
      // 忽略
    }
    return false;
  },
};