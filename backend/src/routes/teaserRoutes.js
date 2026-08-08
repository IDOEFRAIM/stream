const express = require('express');
const { createTeaser, listTeasers } = require('../controllers/teaserController');
const { protect, adminOnly } = require('../middleware/auth');
const teaserUpload = require('../middleware/teaserUpload');

const router = express.Router();

router.get('/', listTeasers);
router.post('/', protect, adminOnly, teaserUpload.single('teaser'), createTeaser);

module.exports = router;
