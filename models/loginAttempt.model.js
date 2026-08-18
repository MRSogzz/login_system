const loginAttempts = {};

module.exports = {
  loginAttempts,
  get(key) { return loginAttempts[key]; },
  set(key, value) { loginAttempts[key] = value; },
  delete(key) { delete loginAttempts[key]; },
};