const express = require('express');
const { listUsers, setUserBlocked } = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect, adminOnly); // toute la gestion des comptes est réservée aux admins

router.get('/', listUsers);
router.patch('/:id/block', setUserBlocked);

module.exports = router;
