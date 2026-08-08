const mongoose = require('mongoose');

// Ledger d'accrual — un enregistrement par évènement générateur de revenu.
// Pas de traitement de paiement réel ici (Mobile Money simulé, comme pour
// Campaign) : `status` passe à 'paid' manuellement par un admin une fois le
// virement effectué hors-plateforme.
const revenueEntrySchema = new mongoose.Schema(
  {
    producer: { type: mongoose.Schema.Types.ObjectId, ref: 'Producer', required: true },
    video: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },

    source: { type: String, enum: ['ad_impression'], default: 'ad_impression' },
    amount: { type: Number, required: true }, // en centimes de XOF, pour éviter les erreurs d'arrondi flottant
    currency: { type: String, default: 'XOF' },

    status: { type: String, enum: ['accrued', 'paid'], default: 'accrued' },
  },
  { timestamps: true }
);

revenueEntrySchema.index({ producer: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('RevenueEntry', revenueEntrySchema);
