const userModel = require('../models/user.model');
const { RESPONSIBILITIES } = require('../models/role.model');

// ============================================================
// 人資招募（HR_RECRUIT）
// ============================================================
exports.recruit = async (req, res) => {
  const { username, password, responsibility } = req.body;
  // 實際招募邏輯（建立新使用者）
  res.json({ message: 'Recruitment completed', user: { username, responsibility } });
};

// ============================================================
// 分配職責（ROLE_ASSIGN）
// ============================================================
exports.assignRole = async (req, res) => {
  const { userId } = req.params;
  const { responsibility } = req.body;
  
  const target = userModel.findById(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });
  
  const manager = req.user;
  if (!userModel.canUserManageTarget(manager, target)) {
    return res.status(403).json({ error: 'Cannot manage this user' });
  }
  
  // 檢查目標職責是否低於管理者的職責層級
  const targetLevel = require('../models/role.model').getResponsibilityLevel(responsibility);
  const managerLevel = require('../models/role.model').getResponsibilityLevel(manager.responsibility);
  if (targetLevel >= managerLevel && manager.responsibility !== 'super_admin') {
    return res.status(403).json({ error: 'Cannot assign equal or higher responsibility' });
  }
  
  target.responsibility = responsibility.toLowerCase();
  userModel.save(target);
  res.json({ message: 'Role assigned', user: { id: target.id, responsibility: target.responsibility } });
};