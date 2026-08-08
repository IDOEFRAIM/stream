const express = require('express');
const { listFavorites, addFavorite, removeFavorite } = require('../controllers/favoriteController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // "Ma Liste" nécessite un compte

router.get('/', listFavorites);
router.post('/:videoId', addFavorite);
router.delete('/:videoId', removeFavorite);

module.exports = router;
