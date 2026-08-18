const loginAttemptModel = require('../models/loginAttempt.model');

// 全域失敗計數器（帶 TTL，防止記憶體無限增長）
const globalFailures = new Map();
const MAX_GLOBAL_ENTRIES = 10000;
const GLOBAL_TTL_MS = 15 * 60 * 1000;

function getGlobalFailureCount(username) {
  const entry = globalFailures.get(username);
  if (!entry) return 0;
  if (Date.now() - entry.lastFailureAt > GLOBAL_TTL_MS) {
    globalFailures.delete(username);
    return 0;
  }
  return entry.count;
}

function incrementGlobalFailure(username) {
  // 控制 Map 大小
  if (globalFailures.size > MAX_GLOBAL_ENTRIES) {
    const keys = [...globalFailures.keys()];
    for (let i = 0; i < Math.min(keys.length, 100); i++) {
      globalFailures.delete(keys[i]);
    }
  }

  const entry = globalFailures.get(username);
  const now = Date.now();

  if (!entry) {
    globalFailures.set(username, { count: 1, lastFailureAt: now });
    return 1;
  }

  if (now - entry.lastFailureAt > GLOBAL_TTL_MS) {
    globalFailures.set(username, { count: 1, lastFailureAt: now });
    return 1;
  }

  entry.count += 1;
  entry.lastFailureAt = now;
  return entry.count;
}

module.exports = {
  getKey(username, ip) {
    return `${ip}:${username.toLowerCase()}`;
  },

  recordFailure(username, ip) {
    const key = this.getKey(username, ip);
    const now = Date.now();
    const entry = loginAttemptModel.get(key);

    // 計算基礎延遲（IP+username）
    let baseDelay = 0;
    if (!entry) {
      loginAttemptModel.set(key, { count: 1, firstAttempt: now });
      baseDelay = 1;
    } else if (now - entry.firstAttempt > 30 * 60 * 1000) {
      loginAttemptModel.set(key, { count: 1, firstAttempt: now });
      baseDelay = 1;
    } else {
      entry.count += 1;
      const delays = [1, 2, 5, 10, 20];
      const idx = Math.min(entry.count - 1, delays.length - 1);
      baseDelay = delays[idx];
      loginAttemptModel.set(key, entry);
    }

    // 計算全域額外延遲
    const globalCount = incrementGlobalFailure(username);
    let extraDelay = 0;
    if (globalCount > 20) extraDelay = 30;
    else if (globalCount > 10) extraDelay = 10;
    else if (globalCount > 5) extraDelay = 5;

    return baseDelay + extraDelay;
  },

  reset(username, ip) {
    loginAttemptModel.delete(this.getKey(username, ip));
    // 注意：不重置全域計數，讓它自然過期
  },

  getCurrentDelay(username, ip) {
    const key = this.getKey(username, ip);
    const entry = loginAttemptModel.get(key);
    if (!entry) return 0;
    if (Date.now() - entry.firstAttempt > 30 * 60 * 1000) {
      loginAttemptModel.delete(key);
      return 0;
    }
    const delays = [1, 2, 5, 10, 20];
    const idx = Math.min(entry.count - 1, delays.length - 1);
    return delays[idx];
  },
};