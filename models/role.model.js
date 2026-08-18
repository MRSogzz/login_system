// ============================================================
// 權限定義（Permission）
// ============================================================
const PERMISSIONS = {
  // ==================== 使用者資料 ====================
  USER_READ_SELF: 'user:read:self',       // 檢視自己資料
  USER_WRITE_SELF: 'user:write:self',     // 修改自己資料
  USER_READ_DEPT: 'user:read:dept',       // 檢視部門資料
  USER_READ_ALL: 'user:read:all',         // 檢視所有使用者
  
  // ==================== 部門管理 ====================
  DEPT_BUDGET: 'dept:budget',             // 管理部門預算
  DEPT_READ: 'dept:read',                 // 檢視部門資訊
  
  // ==================== 專案管理 ====================
  PROJECT_CREATE: 'project:create',       // 建立專案
  PROJECT_READ: 'project:read',           // 檢視專案
  PROJECT_WRITE: 'project:write',         // 修改專案
  PROJECT_DELETE: 'project:delete',       // 刪除專案
  PROJECT_TASK: 'project:task',           // 管理專案任務
  PROJECT_LIST: 'project:list',           // 列出所有專案
  
  // ==================== 財務管理 ====================
  FINANCE_READ: 'finance:read',           // 檢視財務資料
  FINANCE_APPROVE: 'finance:approve',     // 財務審核
  
  // ==================== 人事管理 ====================
  HR_RECRUIT: 'hr:recruit',               // 人資招募
  HR_READ: 'hr:read',                     // 檢視人事資料
  HR_WRITE: 'hr:write',                   // 編輯人事資料
  
  // ==================== 權限管理 ====================
  ROLE_ASSIGN: 'role:assign',             // 分配職責權限
  ROLE_READ: 'role:read',                 // 檢視職責權限
  
  // ==================== 系統管理 ====================
  SYSTEM_MAINTENANCE: 'system:maintenance', // 系統維護
  SYSTEM_LOGS: 'system:logs',             // 檢視稽核日誌
  SYSTEM_BACKUP: 'system:backup',         // 系統備份還原
  SYSTEM_CONFIG: 'system:config',         // 系統設定
  
  // ==================== 最高權限 ====================
  SUPER_ADMIN: 'super:admin',             // 超級管理員（全權限）
};

// ============================================================
// 職責定義（依矩陣配置）
// ============================================================
const RESPONSIBILITIES = {
  // ==================== 超級管理員 ====================
  SUPER_ADMIN: {
    id: 'super_admin',
    name: '超級管理員',
    level: 100,
    description: '系統最高權限，所有功能皆可操作',
    permissions: [
      PERMISSIONS.SUPER_ADMIN,
      // 所有權限都在此被覆蓋
    ],
    inherits: ['ceo'],  // 繼承 CEO 所有權限
  },

  // ==================== C-Level ====================
  CEO: {
    id: 'ceo',
    name: '執行長',
    level: 90,
    description: '公司最高決策者，可檢視所有報表與財務',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.USER_READ_ALL,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.DEPT_BUDGET,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.FINANCE_READ,
      PERMISSIONS.HR_READ,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.SYSTEM_LOGS,
    ],
    inherits: ['c_level'],
  },

  CFO: {
    id: 'cfo',
    name: '財務長',
    level: 88,
    description: '財務管理、預算編列與審核',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.DEPT_BUDGET,
      PERMISSIONS.FINANCE_READ,
      PERMISSIONS.FINANCE_APPROVE,   // 財務審核
      PERMISSIONS.REPORT_READ,
      PERMISSIONS.REPORT_EXPORT,
    ],
    inherits: ['c_level'],
  },

  COO: {
    id: 'coo',
    name: '營運長',
    level: 88,
    description: '公司營運管理，部門與專案監督',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.USER_READ_ALL,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.DEPT_BUDGET,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_WRITE,
      PERMISSIONS.PROJECT_DELETE,
      PERMISSIONS.PROJECT_TASK,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.REPORT_READ,
      PERMISSIONS.REPORT_WRITE,
      PERMISSIONS.REPORT_EXPORT,
    ],
    inherits: ['c_level'],
  },

  // 基礎 C-Level 權限（供繼承用，不直接指派）
  C_LEVEL: {
    id: 'c_level',
    name: '高階管理層基礎',
    level: 80,
    description: 'C-Level 共同基礎權限',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.FINANCE_READ,
      PERMISSIONS.HR_READ,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.SYSTEM_LOGS,
    ],
    inherits: ['department_head'],
  },

  // ==================== 部門主管 ====================
  TECH_LEAD: {
    id: 'tech_lead',
    name: '技術主管',
    level: 70,
    description: '技術部門管理，系統維護',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.DEPT_BUDGET,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_WRITE,
      PERMISSIONS.PROJECT_TASK,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.SYSTEM_MAINTENANCE,
      PERMISSIONS.SYSTEM_LOGS,
      PERMISSIONS.REPORT_READ,
    ],
    inherits: ['department_head'],
  },

  HR_LEAD: {
    id: 'hr_lead',
    name: '人資主管',
    level: 70,
    description: '人力資源管理，招募與職責分配',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.USER_READ_ALL,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.HR_READ,
      PERMISSIONS.HR_WRITE,
      PERMISSIONS.HR_RECRUIT,          // 人資招募
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.ROLE_ASSIGN,          // 分配職責權限
      PERMISSIONS.REPORT_READ,
      PERMISSIONS.REPORT_EXPORT,
    ],
    inherits: ['department_head'],
  },

  SALES_LEAD: {
    id: 'sales_lead',
    name: '業務主管',
    level: 70,
    description: '業務部門管理，客戶與訂單',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.DEPT_BUDGET,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_WRITE,
      PERMISSIONS.PROJECT_TASK,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.REPORT_READ,
      PERMISSIONS.REPORT_EXPORT,
    ],
    inherits: ['department_head'],
  },

  // 基礎部門主管權限（供繼承用，不直接指派）
  DEPARTMENT_HEAD: {
    id: 'department_head',
    name: '部門主管基礎',
    level: 60,
    description: '部門主管共同基礎權限',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.USER_READ_DEPT,
      PERMISSIONS.DEPT_READ,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.REPORT_READ,
    ],
    inherits: ['professional'],
  },

  // ==================== 專業人員 ====================
  ENGINEER: {
    id: 'engineer',
    name: '工程師',
    level: 50,
    description: '軟體開發與技術支援',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.PROJECT_TASK,         // 管理專案任務
      PERMISSIONS.REPORT_READ,
      PERMISSIONS.SYSTEM_LOGS,
    ],
    inherits: ['professional'],
  },

  MARKETER: {
    id: 'marketer',
    name: '行銷專員',
    level: 50,
    description: '行銷活動與內容創作',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.PROJECT_TASK,
      PERMISSIONS.REPORT_READ,
    ],
    inherits: ['professional'],
  },

  HR_SPECIALIST: {
    id: 'hr_specialist',
    name: '人資專員',
    level: 50,
    description: '招募執行與員工關係',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.HR_READ,
      PERMISSIONS.HR_RECRUIT,          // 人資招募
      PERMISSIONS.REPORT_READ,
    ],
    inherits: ['professional'],
  },

  // 基礎專業人員權限（供繼承用，不直接指派）
  PROFESSIONAL: {
    id: 'professional',
    name: '專業人員基礎',
    level: 45,
    description: '專業人員共同基礎權限',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.REPORT_READ,
    ],
    inherits: ['employee'],
  },

  // ==================== 一般員工 ====================
  EMPLOYEE: {
    id: 'employee',
    name: '一般員工',
    level: 40,
    description: '基礎員工權限',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_LIST,
      PERMISSIONS.REPORT_READ,
    ],
    inherits: [],
  },

  // ==================== 實習生 ====================
  INTERN: {
    id: 'intern',
    name: '實習生',
    level: 10,
    description: '實習期間基礎權限',
    permissions: [
      PERMISSIONS.USER_READ_SELF,
      PERMISSIONS.USER_WRITE_SELF,
      PERMISSIONS.PROJECT_READ,
    ],
    inherits: [],
  },
};

// ============================================================
// 工具函數
// ============================================================
function getResponsibilityPermissions(respId) {
  const resp = RESPONSIBILITIES[respId.toUpperCase()];
  if (!resp) return [];
  const all = new Set();
  function collect(id) {
    const current = RESPONSIBILITIES[id.toUpperCase()];
    if (!current) return;
    current.permissions.forEach(p => all.add(p));
    current.inherits.forEach(inherited => collect(inherited));
  }
  collect(respId);
  return [...all];
}

function hasPermission(respId, requiredPermission) {
  if (respId === 'super_admin') return true;
  const permissions = getResponsibilityPermissions(respId);
  return permissions.includes(requiredPermission) || permissions.includes(PERMISSIONS.SUPER_ADMIN);
}

function getResponsibilityLevel(respId) {
  const resp = RESPONSIBILITIES[respId.toUpperCase()];
  return resp ? resp.level : 0;
}

function getResponsibilityName(respId) {
  const resp = RESPONSIBILITIES[respId.toUpperCase()];
  return resp ? resp.name : respId;
}

function listAllResponsibilities() {
  return Object.keys(RESPONSIBILITIES).filter(key => 
    !['c_level', 'department_head', 'professional', 'employee'].includes(key)
  );
}

module.exports = {
  PERMISSIONS,
  RESPONSIBILITIES,
  getResponsibilityPermissions,
  hasPermission,
  getResponsibilityLevel,
  getResponsibilityName,
  listAllResponsibilities,
};