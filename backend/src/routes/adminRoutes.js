const express = require('express');
const { getSystemHealth } = require('../controllers/adminHealthController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/health', protect, adminOnly, getSystemHealth);

module.exports = router;
