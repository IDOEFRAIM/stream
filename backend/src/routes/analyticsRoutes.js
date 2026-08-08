const express = require('express');
const { getAdAnalytics, getBandwidth } = require('../controllers/analyticsController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/ads', protect, adminOnly, getAdAnalytics);
router.get('/bandwidth', protect, adminOnly, getBandwidth);

module.exports = router;
