const mongoose = require('mongoose');

// Même logique que Campaign : la candidature EST l'enregistrement (pas de
// compte à créer pour postuler), un super-admin valide manuellement et fixe
// la part de revenus reversée.
const producerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    companyName: { type: String, trim: true, default: '' },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: '' },

    contentType: {
      type: String,
      enum: ['long-metrage', 'serie', 'documentaire', 'court-metrage'],
      required: true,
    },
    catalogDescription: { type: String, required: true },
    portfolioUrl: { type: String, default: '' }, // lien vers un travail existant (YouTube, Vimeo...)

    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    rejectionReason: { type: String, default: '' },

    // Fixée par l'admin à l'approbation ; copiée sur chaque Video associée
    // ensuite pour figer l'accord (voir Video.revenueSharePercent).
    revenueSharePercent: { type: Number, default: 60 },

    // Statut de confiance attribué par l'admin — distinct de `status`
    // (validation de la candidature). Un partenaire 'suspended' voit toutes
    // ses vidéos actives suspendues en cascade (voir producerController.setTag).
    tag: { type: String, enum: ['none', 'verified', 'premium', 'suspended'], default: 'none' },
    tagReason: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Producer', producerSchema);
