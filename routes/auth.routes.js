const express = require('express');
const router = express.Router();

// 控制器導入
const authController = require('../controllers/auth.controller');
const mfaController = require('../controllers/mfa.controller');
const adminController = require('../controllers/admin.controller');
const userController = require('../controllers/user.controller');
const projectController = require('../controllers/project.controller');
const financeController = require('../controllers/finance.controller');
const hrController = require('../controllers/hr.controller');

// 中介層導入
const authenticate = require('../middleware/authenticate');
const { authorize, requireSelf } = require('../middleware/authorize');
const { PERMISSIONS } = require('../models/role.model');
const {
  loginLimiter,
  registerLimiter,
  mfaSetupLimiter,
  mfaVerifyLimiter,
} = require('../middleware/rateLimiters');

// ============================================================
// 公開路由
// ============================================================
router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/refresh', authController.refresh);

// ============================================================
// 一般使用者路由（需認證）
// ============================================================
router.post('/logout', authenticate, authController.logout);

// 檢視自己資料（USER_READ_SELF）
router.get('/me', authenticate, userController.getSelf);
// 或保留原有的 me 路由
// router.get('/me', authenticate, authController.me);

// 修改自己資料（USER_WRITE_SELF）
router.put('/users/me',
  authenticate,
  authorize(PERMISSIONS.USER_WRITE_SELF, { requireOwnership: true, getResourceOwnerId: (req) => req.userId }),
  userController.updateSelf
);

// 檢視部門資料（USER_READ_DEPT）
router.get('/users/department',
  authenticate,
  authorize(PERMISSIONS.USER_READ_DEPT),
  userController.getDepartmentUsers
);

// 檢視所有使用者（USER_READ_ALL）－ C-Level 以上
router.get('/admin/users',
  authenticate,
  authorize(PERMISSIONS.USER_READ_ALL),
  userController.getAllUsers
);

// ============================================================
// 專案管理路由
// ============================================================
// 建立專案（PROJECT_CREATE）
router.post('/projects',
  authenticate,
  authorize(PERMISSIONS.PROJECT_CREATE),
  projectController.createProject
);

// 列出專案（PROJECT_LIST）
router.get('/projects',
  authenticate,
  authorize(PERMISSIONS.PROJECT_LIST),
  projectController.listProjects
);

// 管理專案任務（PROJECT_TASK）
router.put('/projects/:projectId/tasks',
  authenticate,
  authorize(PERMISSIONS.PROJECT_TASK),
  projectController.manageTask
);

// ============================================================
// 財務管理路由
// ============================================================
// 檢視財務資料（FINANCE_READ）
router.get('/finance',
  authenticate,
  authorize(PERMISSIONS.FINANCE_READ),
  financeController.getFinanceData
);

// 財務審核（FINANCE_APPROVE）
router.post('/finance/approve',
  authenticate,
  authorize(PERMISSIONS.FINANCE_APPROVE),
  financeController.approveFinance
);

// ============================================================
// 人事管理路由
// ============================================================
// 人資招募（HR_RECRUIT）
router.post('/hr/recruit',
  authenticate,
  authorize(PERMISSIONS.HR_RECRUIT),
  hrController.recruit
);

// 分配職責（ROLE_ASSIGN）
router.put('/admin/users/:userId/role',
  authenticate,
  authorize(PERMISSIONS.ROLE_ASSIGN),
  hrController.assignRole
);

// ============================================================
// 系統管理路由
// ============================================================
// 系統維護（SYSTEM_MAINTENANCE）
router.post('/system/maintenance',
  authenticate,
  authorize(PERMISSIONS.SYSTEM_MAINTENANCE),
  (req, res) => res.json({ message: 'System maintenance mode toggled' })
);

// 檢視稽核日誌（SYSTEM_LOGS）
router.get('/system/logs',
  authenticate,
  authorize(PERMISSIONS.SYSTEM_LOGS),
  adminController.getSystemLogs
);

// 系統備份還原（SYSTEM_BACKUP）
router.post('/system/backup',
  authenticate,
  authorize(PERMISSIONS.SYSTEM_BACKUP),
  (req, res) => res.json({ message: 'System backup completed' })
);

module.exports = router;