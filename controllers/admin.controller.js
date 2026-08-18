const userModel = require('../models/user.model');
const { RESPONSIBILITIES } = require('../models/role.model');

// 列出所有使用者（維持相容性）
exports.listUsers = async (req, res) => {
  const users = userModel.findAll(true).map(u => ({
    id: u.id,
    username: u.username,
    responsibility: u.responsibility,
    department: u.department,
    isActive: u.isActive,
    mfaEnabled: u.mfaEnabled,
    createdAt: u.createdAt,
  }));
  res.json({ users });
};

// 刪除使用者
exports.deleteUser = async (req, res) => {
  const { userId } = req.params;
  const target = userModel.findById(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.userId) return res.status(400).json({ error: 'Cannot delete yourself' });
  if (target.responsibility === 'super_admin') {
    return res.status(403).json({ error: 'Cannot delete super admin' });
  }
  const idx = userModel.users.findIndex(u => u.id === userId);
  userModel.users.splice(idx, 1);
  console.log(`[AUDIT] User ${target.username} deleted by ${req.user.username}`);
  res.json({ message: 'User deleted' });
};

// 更新職責（支援 ID 或使用者名稱）
exports.updateResponsibility = async (req, res) => {
  const { userId } = req.params;
  const { responsibility } = req.body;
  if (!RESPONSIBILITIES[responsibility.toUpperCase()]) {
    return res.status(400).json({ error: 'Invalid responsibility' });
  }
  let target = userModel.findById(userId);
  if (!target) {
    target = userModel.findByUsername(userId);
  }
  if (!target) return res.status(404).json({ error: 'User not found' });
  const manager = req.user;
  if (!userModel.canUserManageTarget(manager, target)) {
    return res.status(403).json({ error: 'Cannot manage this user' });
  }
  if (target.id === manager.id) {
    return res.status(400).json({ error: 'Cannot change own responsibility' });
  }
  target.responsibility = responsibility.toLowerCase();
  userModel.save(target);
  console.log(`[AUDIT] ${target.username} responsibility changed to ${responsibility} by ${manager.username}`);
  res.json({ message: 'Responsibility updated', user: { id: target.id, username: target.username, responsibility: target.responsibility } });
};

// 取得系統日誌
exports.getSystemLogs = async (req, res) => {
  res.json({ logs: ['System started', 'User login', 'MFA enabled'] });
};