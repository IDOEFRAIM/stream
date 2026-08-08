const express = require('express');
const { setAdvertiserTag } = require('../controllers/advertiserController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.patch('/:id/tag', protect, adminOnly, setAdvertiserTag);

module.exports = router;
