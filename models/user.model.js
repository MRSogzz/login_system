const crypto = require('crypto');
const { RESPONSIBILITIES } = require('./role.model');
const users = [];

class User {
  constructor({ username, passwordHash, responsibility = 'employee', department = null, manager = null }) {
    this.id = crypto.randomUUID();
    this.username = username;
    this.passwordHash = passwordHash;
    // 權限相關
    this.responsibility = responsibility;
    this.department = department;
    this.manager = manager;
    this.customPermissions = [];
    this.deniedPermissions = [];
    this.isActive = true;
    // MFA
    this.mfaEnabled = false;
    this.mfaSecret = null;
    this.mfaFailedAttempts = 0;
    this.mfaLockedUntil = null;
    this.mfaSetupSession = null;
    this._mfaVerifyFailures = 0;
    this._mfaVerifyLockedUntil = null;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }
}

// ============================================================
// CRUD 操作
// ============================================================
function findByUsername(username) {
  return users.find(u => u.username.toLowerCase() === username.toLowerCase());
}

function findById(id) {
  return users.find(u => u.id === id);
}

function findAll(activeOnly = true) {
  return activeOnly ? users.filter(u => u.isActive) : users;
}

function findByDepartment(deptId) {
  return users.filter(u => u.department === deptId && u.isActive);
}

function findSubordinates(managerId) {
  return users.filter(u => u.manager === managerId && u.isActive);
}

function save(user) {
  user.updatedAt = new Date();
  const idx = users.findIndex(u => u.id === user.id);
  if (idx > -1) users[idx] = user;
  else users.push(user);
  return user;
}

// ============================================================
// 權限檢查
// ============================================================
function getUserPermissions(user) {
  if (!user) return [];
  const all = new Set();
  const rolePerms = require('./role.model').getResponsibilityPermissions(user.responsibility);
  rolePerms.forEach(p => all.add(p));
  user.customPermissions.forEach(p => all.add(p));
  user.deniedPermissions.forEach(p => all.delete(p));
  return [...all];
}

function userHasPermission(user, requiredPermission) {
  if (!user || !user.isActive) return false;
  if (user.responsibility === 'super_admin') return true;
  const perms = getUserPermissions(user);
  return perms.includes(requiredPermission) || perms.includes('super:admin');
}

// ============================================================
// 職責輔助方法
// ============================================================
function getResponsibilityName(user) {
  return require('./role.model').getResponsibilityName(user.responsibility);
}

function getResponsibilityLevel(user) {
  return require('./role.model').getResponsibilityLevel(user.responsibility);
}

function canUserManageTarget(manager, target) {
  if (!manager || !target) return false;
  if (manager.responsibility === 'super_admin') return true;
  if (manager.id === target.id) return false;
  const managerLevel = require('./role.model').getResponsibilityLevel(manager.responsibility);
  const targetLevel = require('./role.model').getResponsibilityLevel(target.responsibility);
  return managerLevel > targetLevel;
}

// ============================================================
// 資源所有權檢查（用於「檢視部門資料」等）
// ============================================================
function isUserInSameDepartment(user, targetUserId) {
  const target = findById(targetUserId);
  if (!target) return false;
  return user.department && user.department === target.department;
}

function canUserAccessUserData(viewer, target) {
  // 超級管理員可看所有人
  if (viewer.responsibility === 'super_admin') return true;
  // C-Level 可看所有人
  if (getResponsibilityLevel(viewer) >= 80) return true;
  // 部門主管可看同部門
  if (getResponsibilityLevel(viewer) >= 60 && isUserInSameDepartment(viewer, target.id)) return true;
  // 專業人員可看同部門
  if (getResponsibilityLevel(viewer) >= 45 && isUserInSameDepartment(viewer, target.id)) return true;
  // 只能看自己
  return viewer.id === target.id;
}

module.exports = {
  users,
  User,
  findByUsername,
  findById,
  findAll,
  findByDepartment,
  findSubordinates,
  save,
  getUserPermissions,
  userHasPermission,
  getResponsibilityName,
  getResponsibilityLevel,
  canUserManageTarget,
  isUserInSameDepartment,
  canUserAccessUserData,
};