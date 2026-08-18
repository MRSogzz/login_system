const refreshTokens = [];

module.exports = {
  refreshTokens,

  add(tokenHash, userId, jti, familyId, expiresAt) {
    refreshTokens.push({
      tokenHash,
      userId,
      jti,
      familyId,
      expiresAt,
      createdAt: new Date(),
      revokedAt: null,
      replacedBy: null,
    });
  },

  findByHash(tokenHash) {
    return refreshTokens.find(rt => rt.tokenHash === tokenHash);
  },

  findActiveByHash(tokenHash) {
    const token = this.findByHash(tokenHash);
    return token && !token.revokedAt ? token : null;
  },

  findByFamily(familyId) {
    return refreshTokens.filter(rt => rt.familyId === familyId);
  },

  revokeByHash(tokenHash, replacedBy = null) {
    const token = this.findByHash(tokenHash);
    if (token && !token.revokedAt) {
      token.revokedAt = new Date();
      if (replacedBy) token.replacedBy = replacedBy;
    }
  },

  revokeAllByFamily(familyId) {
    refreshTokens.forEach(rt => {
      if (rt.familyId === familyId && !rt.revokedAt) {
        rt.revokedAt = new Date();
      }
    });
  },

  isFamilyActive(familyId) {
    return refreshTokens.some(rt => rt.familyId === familyId && !rt.revokedAt);
  },

  removeByUserId(userId) {
    // 硬刪除（僅用於清理，不影響稽核）
    for (let i = refreshTokens.length - 1; i >= 0; i--) {
      if (refreshTokens[i].userId === userId) refreshTokens.splice(i, 1);
    }
  },
};