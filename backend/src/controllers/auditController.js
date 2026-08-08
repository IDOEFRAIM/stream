const asyncHandler = require('express-async-handler');
const AuditLog = require('../models/AuditLog');

// GET /api/audit-logs?action=&targetType=&page=&limit= (admin)
const listAuditLogs = asyncHandler(async (req, res) => {
  const { action, targetType, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (action) filter.action = action;
  if (targetType) filter.targetType = targetType;

  const skip = (Number(page) - 1) * Number(limit);

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    AuditLog.countDocuments(filter),
  ]);

  res.json({ logs, total, page: Number(page), pages: Math.ceil(total / limit) });
});

module.exports = { listAuditLogs };
