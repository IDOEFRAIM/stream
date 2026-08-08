const mongoose = require('mongoose');

// Contrairement à Producer, il n'existe pas de "candidature" annonceur — le
// premier Campaign soumis avec une adresse email crée implicitement cette
// fiche (voir campaignController.submitCampaign), qui sert ensuite d'ancrage
// pour l'annuaire admin (tag de confiance, agrégats de trafic).
const advertiserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },

    // Un annonceur 'suspended' voit toutes ses campagnes actives mises en
    // pause en cascade (fraude au clic, litige de paiement) et ne peut plus
    // en soumettre de nouvelles tant que le statut n'est pas levé.
    tag: { type: String, enum: ['none', 'verified', 'premium', 'suspended'], default: 'none' },
    tagReason: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Advertiser', advertiserSchema);
