const mongoose = require('mongoose');

// Journal append-only des actions administratives sensibles — jamais modifié
// ni supprimé après coup (aucune route UPDATE/DELETE n'existe pour ce modèle).
// N'enregistre QUE les mutations privilégiées (validation, suspension,
// blocage...), pas chaque requête HTTP : un log qui capture tout est un log
// que personne ne lit jamais.
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actorEmail: { type: String, required: true }, // dénormalisé : lisible même si le compte est supprimé plus tard

    action: {
      type: String,
      required: true,
      enum: [
        'campaign.approve',
        'campaign.reject',
        'campaign.edit',
        'campaign.request_revision',
        'campaign.pause',
        'campaign.resume',
        'producer.approve',
        'producer.reject',
        'producer.set_tag',
        'producer.revenue_settle',
        'advertiser.set_tag',
        'video.suspend',
        'video.reactivate',
        'video.edit_metadata',
        'user.block',
        'user.unblock',
      ],
    },

    targetType: { type: String, required: true, enum: ['Campaign', 'Producer', 'Advertiser', 'Video', 'User'] },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },

    reason: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }, // détail libre (ex: ancien/nouveau statut)

    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
