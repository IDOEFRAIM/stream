const express = require('express');
const rateLimit = require('express-rate-limit');
const { serveAd, trackEvent } = require('../controllers/adController');

const router = express.Router();

// Le tracking est appelé très fréquemment (chaque impression/clic) : limite
// haute, juste là pour absorber un abus grossier plutôt qu'un usage normal.
const trackLimiter = rateLimit({ windowMs: 60 * 1000, max: 120 });

router.get('/serve', serveAd);
router.post('/:id/track', trackLimiter, trackEvent);

module.exports = router;
