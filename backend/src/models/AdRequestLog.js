const mongoose = require('mongoose');

// Journal léger d'occupation : UNE entrée par appel à /api/ads/serve, qu'une
// pub ait été trouvée ou non — c'est la seule façon de calculer un vrai Fill
// Rate (AdEvent ne trace que les impressions RÉELLEMENT servies, jamais les
// échecs de remplissage). Purgé automatiquement après 30 jours (index TTL) :
// c'est un journal opérationnel de court terme, pas un historique métier —
// contrairement à AdEvent/AuditLog qui, eux, ne s'effacent jamais.
const adRequestLogSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['banner', 'preroll'], required: true },
    placement: { type: String, required: true },
    category: { type: String, default: '' },
    region: { type: String, default: '' },
    connectionType: { type: String, default: '' },
    filled: { type: Boolean, required: true },
  },
  { timestamps: true }
);

adRequestLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
adRequestLogSchema.index({ createdAt: -1, filled: 1 });

module.exports = mongoose.model('AdRequestLog', adRequestLogSchema);
