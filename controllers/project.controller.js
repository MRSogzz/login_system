const userModel = require('../models/user.model');

// 模擬專案資料（實際應使用資料庫）
const projects = [];
const projectMembers = [];

// ============================================================
// 建立專案（PROJECT_CREATE）
// ============================================================
exports.createProject = async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });
  
  const project = {
    id: crypto.randomUUID(),
    name,
    description,
    ownerId: req.userId,
    createdAt: new Date(),
    status: 'active',
  };
  projects.push(project);
  res.json({ message: 'Project created', project });
};

// ============================================================
// 列出專案（PROJECT_LIST）
// ============================================================
exports.listProjects = async (req, res) => {
  const user = userModel.findById(req.userId);
  // 根據權限決定顯示範圍
  const userLevel = userModel.getResponsibilityLevel(user);
  
  let visibleProjects = projects;
  if (userLevel < 60) {
    // 部門主管以下：只顯示參與的專案
    const memberProjectIds = projectMembers
      .filter(m => m.userId === req.userId)
      .map(m => m.projectId);
    visibleProjects = projects.filter(p => 
      p.ownerId === req.userId || memberProjectIds.includes(p.id)
    );
  }
  
  res.json({ projects: visibleProjects });
};

// ============================================================
// 管理專案任務（PROJECT_TASK）
// ============================================================
exports.manageTask = async (req, res) => {
  const { projectId } = req.params;
  const { task, action } = req.body;
  // 實際專案任務管理邏輯
  res.json({ message: `Task ${action} for project ${projectId}` });
};