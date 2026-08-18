const userModel = require('../models/user.model');

// ============================================================
// 取得自己的資料（USER_READ_SELF）
// ============================================================
exports.getSelf = async (req, res) => {
  const user = userModel.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    id: user.id,
    username: user.username,
    responsibility: user.responsibility,
    department: user.department,
    mfaEnabled: user.mfaEnabled,
    isActive: user.isActive,
    createdAt: user.createdAt,
  });
};

// ============================================================
// 修改自己的資料（USER_WRITE_SELF）
// ============================================================
exports.updateSelf = async (req, res) => {
  const user = userModel.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const { username, department } = req.body;
  if (username) user.username = username;
  if (department) user.department = department;
  
  userModel.save(user);
  res.json({ message: 'Profile updated', user: { id: user.id, username: user.username } });
};

// ============================================================
// 檢視部門使用者（USER_READ_DEPT）
// ============================================================
exports.getDepartmentUsers = async (req, res) => {
  const user = userModel.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  if (!user.department) {
    return res.status(400).json({ error: 'User has no department' });
  }
  
  const users = userModel.findByDepartment(user.department).map(u => ({
    id: u.id,
    username: u.username,
    responsibility: u.responsibility,
    isActive: u.isActive,
  }));
  res.json({ department: user.department, users });
};

// ============================================================
// 列出所有使用者（USER_READ_ALL）
// ============================================================
exports.getAllUsers = async (req, res) => {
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