module.exports = {
  MAX_FAILURES: 3,
  LOCK_MINUTES: 15,

  recordFailure(user) {
    user.mfaFailedAttempts = (user.mfaFailedAttempts || 0) + 1;
    if (user.mfaFailedAttempts >= this.MAX_FAILURES) {
      user.mfaLockedUntil = new Date(Date.now() + this.LOCK_MINUTES * 60 * 1000);
    }
  },

  reset(user) {
    user.mfaFailedAttempts = 0;
    user.mfaLockedUntil = null;
  },

  isLocked(user) {
    if (!user || !user.mfaLockedUntil) return false;
    if (new Date() > user.mfaLockedUntil) {
      this.reset(user);
      return false;
    }
    return true;
  },

  getRemainingSeconds(user) {
    if (!user || !user.mfaLockedUntil) return 0;
    return Math.ceil((user.mfaLockedUntil.getTime() - Date.now()) / 1000);
  },
};