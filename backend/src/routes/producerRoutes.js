const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  submitApplication,
  listProducers,
  updateProducerStatus,
  setProducerTag,
  getProducerRevenue,
  settleProducerRevenue,
} = require('../controllers/producerController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { message: 'Trop de candidatures envoyées, réessayez plus tard.' },
});

router.post('/', submitLimiter, submitApplication);

router.get('/', protect, adminOnly, listProducers);
router.patch('/:id', protect, adminOnly, updateProducerStatus);
router.patch('/:id/tag', protect, adminOnly, setProducerTag);
router.get('/:id/revenue', protect, adminOnly, getProducerRevenue);
router.patch('/:id/revenue/settle', protect, adminOnly, settleProducerRevenue);

module.exports = router;
