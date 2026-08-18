const userModel = require('../models/user.model');

/**
 * 權限檢查中介層
 * @param {string|string[]} requiredPermissions - 需要的權限
 * @param {Object} options
 * @param {boolean} options.requireOwnership - 需要所有權檢查
 * @param {Function} options.getResourceOwnerId - 取得擁有者 ID 的函數
 * @param {string} options.scope - 'self' | 'department' | 'all'
 */
function authorize(requiredPermissions, options = {}) {
  const permissions = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  return async (req, res, next) => {
    if (!req.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const user = userModel.findById(req.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    // 檢查權限
    const hasAll = permissions.every(p => userModel.userHasPermission(user, p));
    if (!hasAll) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }

    // 資源所有權檢查
    if (options.requireOwnership && options.getResourceOwnerId) {
      const ownerId = await options.getResourceOwnerId(req);
      if (ownerId && ownerId !== req.userId) {
        const target = userModel.findById(ownerId);
        if (!userModel.canUserManageTarget(user, target)) {
          return res.status(403).json({ error: 'Forbidden: not your resource' });
        }
      }
    }

    // 範圍檢查（部門限制）
    if (options.scope === 'department') {
      const targetUserId = req.params.userId || req.body.userId;
      if (targetUserId) {
        const target = userModel.findById(targetUserId);
        if (target && !userModel.canUserAccessUserData(user, target)) {
          return res.status(403).json({ error: 'Forbidden: outside your department' });
        }
      }
    }

    req.user = user;
    req.userPermissions = userModel.getUserPermissions(user);
    next();
  };
}

/**
 * 僅檢查是否為自己的資源（用於 USER_READ_SELF / USER_WRITE_SELF）
 */
function requireSelf(req, res, next) {
  const targetUserId = req.params.userId || req.body.userId;
  if (targetUserId && targetUserId !== req.userId) {
    // 檢查是否為可管理目標的人
    const user = userModel.findById(req.userId);
    const target = userModel.findById(targetUserId);
    if (!userModel.canUserManageTarget(user, target)) {
      return res.status(403).json({ error: 'Forbidden: not your resource' });
    }
  }
  next();
}

module.exports = { authorize, requireSelf };