const mongoose = require('mongoose');

// Collection séparée plutôt qu'un tableau embarqué sur User : évite un
// document utilisateur qui grossit indéfiniment et permet d'indexer/compter
// efficacement (ex: "vidéos les plus mises en favori").
const favoriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    video: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
  },
  { timestamps: true }
);

favoriteSchema.index({ user: 1, video: 1 }, { unique: true });

module.exports = mongoose.model('Favorite', favoriteSchema);
