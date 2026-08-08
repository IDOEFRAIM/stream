const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  submitCampaign,
  listCampaigns,
  approveCampaign,
  rejectCampaign,
  requestRevision,
  editCampaign,
  pauseCampaign,
  resumeCampaign,
  listAdvertisers,
} = require('../controllers/campaignController');
const { protect, adminOnly } = require('../middleware/auth');
const adUpload = require('../middleware/adUpload');

const router = express.Router();

// Formulaire public exposé à tout Internet : limite large mais dissuasive
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { message: 'Trop de demandes envoyées, réessayez plus tard.' },
});

router.post('/', submitLimiter, adUpload.single('media'), submitCampaign);

// Route littérale AVANT '/:id/*' pour éviter qu'Express ne lise "advertisers"
// comme un :id de campagne.
router.get('/advertisers', protect, adminOnly, listAdvertisers);

router.get('/', protect, adminOnly, listCampaigns);
router.patch('/:id/approve', protect, adminOnly, approveCampaign);
router.patch('/:id/reject', protect, adminOnly, rejectCampaign);
router.patch('/:id/request-revision', protect, adminOnly, requestRevision);
router.patch('/:id/edit', protect, adminOnly, editCampaign);
router.patch('/:id/pause', protect, adminOnly, pauseCampaign);
router.patch('/:id/resume', protect, adminOnly, resumeCampaign);

module.exports = router;
