// ============================================================
// 檢視財務資料（FINANCE_READ）
// ============================================================
exports.getFinanceData = async (req, res) => {
  // 僅 C-Level 及以上可看
  res.json({ 
    message: 'Financial data (C-Level only)',
    data: { revenue: 1000000, expenses: 600000, profit: 400000 }
  });
};

// ============================================================
// 財務審核（FINANCE_APPROVE）
// ============================================================
exports.approveFinance = async (req, res) => {
  const { id, status } = req.body;
  // 僅 CFO 或超級管理員可執行
  res.json({ message: `Financial ${id} ${status}` });
};