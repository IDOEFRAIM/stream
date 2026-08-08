const mongoose = require('mongoose');

// Pas de système de compte annonceur en V1 : la campagne porte directement
// les coordonnées de l'entreprise (soumission façon "demande"). Le paiement
// Mobile Money est simulé par la saisie manuelle d'un `budget` par l'admin
// après négociation téléphonique — très fréquent dans ce marché.
const campaignSchema = new mongoose.Schema(
  {
    advertiserName: { type: String, required: true, trim: true },
    advertiserEmail: { type: String, required: true, trim: true, lowercase: true },
    advertiserPhone: { type: String, trim: true },

    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },

    type: { type: String, enum: ['banner', 'preroll'], required: true },

    // Emplacement d'affichage. Pour les bannières : où sur le site.
    // Pour les pre-roll, l'emplacement est toujours implicite (avant lecture).
    placement: {
      type: String,
      enum: ['home_feed', 'watch_page', 'preroll'],
      required: true,
    },

    // Ciblage. Chaque dimension vide/absente = diffusion sans restriction sur
    // cet axe. `targetConnectionType` permet à un annonceur de ne payer que
    // pour des impressions sur bonne connexion (ex: une marque premium) ou au
    // contraire de cibler spécifiquement les connexions lentes (ex: un
    // opérateur telco vendant des forfaits data).
    targetCategory: {
      type: String,
      enum: ['film', 'serie', 'musique', 'education', 'sport', 'actualite', 'autre', ''],
      default: '',
    },
    targetRegion: {
      type: String,
      enum: ['', 'senegal', 'cote_ivoire', 'mali', 'burkina_faso', 'benin', 'togo', 'niger', 'guinee', 'nigeria', 'ghana'],
      default: '',
    },
    targetConnectionType: {
      type: String,
      enum: ['', 'wifi', '4g', '3g', '2g'],
      default: '',
    },

    clickThroughUrl: { type: String, required: true },

    // Média brut envoyé par l'annonceur. Pour les pre-roll, `mediaUrl` est
    // remplacé par la version compressée une fois la campagne validée
    // (voir utils/transcode.js -> compressAdSpot), `rawMediaPath` est gardé
    // pour permettre un re-traitement si besoin. `rawMediaMimeType` permet de
    // vérifier qu'un basculement banner<->preroll reste compatible avec le
    // fichier déjà envoyé (une image ne devient pas un spot vidéo par magie).
    mediaUrl: { type: String, default: '' },
    rawMediaPath: { type: String, default: '' },
    rawMediaMimeType: { type: String, default: '' },
    durationSeconds: { type: Number, default: 0 }, // pertinent pour les pre-roll

    startDate: { type: Date },
    endDate: { type: Date },

    // Contrôle financier : négocié par téléphone/WhatsApp puis saisi par
    // l'admin (voir campaignController.editCampaign). En centimes de XOF,
    // comme RevenueEntry, pour éviter les erreurs d'arrondi flottant.
    // 0 = pas de plafond budgétaire (seul impressionCap s'applique, si défini).
    budget: { type: Number, default: 0 },
    spentEstimate: { type: Number, default: 0 },
    // 0 = pas de plafond. Une fois atteint (comme le budget), la campagne
    // passe automatiquement en 'paused' — jamais 'rejected' : c'est réversible.
    impressionCap: { type: Number, default: 0 },

    // Cycle de vie complet négocié avec l'annonceur, pas un simple binaire.
    // 'processing' reste un état technique interne (compression du spot en
    // cours), pas une étape que l'admin choisit lui-même.
    status: {
      type: String,
      enum: ['pending', 'revision_requested', 'processing', 'active', 'paused', 'rejected'],
      default: 'pending',
    },

    // Visible par l'annonceur (canal hors-plateforme : WhatsApp/email) quand
    // l'admin demande une modification avant validation.
    adminComment: { type: String, default: '' },

    rejectionReason: { type: String, default: '' },
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Distingue une pause automatique (budget/plafond épuisé) d'une pause
    // manuelle décidée par l'admin — les deux sont réversibles via `resume`.
    pausedReason: { type: String, enum: ['manual', 'budget_exhausted', 'impression_cap', null], default: null },
    pausedAt: { type: Date, default: null },
    pausedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Compteurs dénormalisés pour un dashboard rapide sans agrégation ;
    // le détail événement par événement vit dans AdEvent.
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
  },
  { timestamps: true }
);

campaignSchema.index({ status: 1, type: 1, placement: 1, targetCategory: 1 });
campaignSchema.index({ advertiserEmail: 1 });

module.exports = mongoose.model('Campaign', campaignSchema);
