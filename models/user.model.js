const crypto = require('crypto');
const users = [];

class User {
  constructor({ username, passwordHash }) {
    this.id = crypto.randomUUID();
    this.username = username;
    this.passwordHash = passwordHash;
    this.mfaEnabled = false;
    this.mfaSecret = null;
    this.mfaFailedAttempts = 0;
    this.mfaLockedUntil = null;
    this.mfaSetupSession = null; // { secret, secretDisplayed, expiresAt }
    this._mfaVerifyFailures = 0;
    this._mfaVerifyLockedUntil = null;
    this.createdAt = new Date();
  }
}

function findByUsername(username) {
  return users.find(u => u.username.toLowerCase() === username.toLowerCase());
}

function findById(id) {
  return users.find(u => u.id === id);
}

function save(user) {
  const idx = users.findIndex(u => u.id === user.id);
  if (idx > -1) users[idx] = user;
  else users.push(user);
  return user;
}

module.exports = { users, User, findByUsername, findById, save };