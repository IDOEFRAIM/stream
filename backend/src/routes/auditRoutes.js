const express = require('express');
const { listAuditLogs } = require('../controllers/auditController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, adminOnly, listAuditLogs);

module.exports = router;
