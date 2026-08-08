const mongoose = require('mongoose');

// Extrait vertical court (façon Reels) pointant vers une Video complète.
// Un même film peut avoir plusieurs teasers ; le flux public en pioche un
// mélange aléatoire pour la découverte (voir teaserController.listTeasers).
const teaserSchema = new mongoose.Schema(
  {
    video: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
    mediaUrl: { type: String, default: '' },
    thumbnailUrl: { type: String, default: '' },
    durationSeconds: { type: Number, default: 0 },

    status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
    active: { type: Boolean, default: true }, // permet de dépublier sans supprimer

    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

teaserSchema.index({ active: 1, status: 1 });

module.exports = mongoose.model('Teaser', teaserSchema);
