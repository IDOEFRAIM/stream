const mongoose = require('mongoose');

// Journal d'évènements append-only : source de vérité fine pour une future
// page d'analytics (courbes dans le temps, détection de fraude/doublons).
// Les compteurs rapides (Campaign.impressions/clicks) sont mis à jour en
// parallèle pour éviter une agrégation à chaque affichage du dashboard.
const adEventSchema = new mongoose.Schema(
  {
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true },
    type: { type: String, enum: ['impression', 'click'], required: true },
    // Contexte de diffusion : utile pour comprendre quelles vidéos/pages génèrent le plus de clics
    video: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', default: null },
    placement: { type: String, default: '' },
    // Pays résolu depuis l'IP au moment de l'évènement (voir utils/geo.js,
    // géolocalisation IP hors-ligne — pas d'appel réseau tiers). 'unknown' si
    // l'IP est privée/non résolvable (fréquent en dev/Docker local).
    country: { type: String, default: 'unknown' },
  },
  { timestamps: true }
);

adEventSchema.index({ campaign: 1, createdAt: -1 });
adEventSchema.index({ createdAt: -1, type: 1 });

module.exports = mongoose.model('AdEvent', adEventSchema);
