const mongoose = require('mongoose');

// Une "rendition" = une piste HLS à une résolution/bitrate donné,
// générée une seule fois à l'upload (voir utils/transcode.js)
const renditionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true }, // '360p' | '480p' | '720p'
    bitrateKbps: { type: Number, required: true },
    playlistPath: { type: String, required: true }, // ex: /media/<id>/360p/index.m3u8
  },
  { _id: false }
);

const videoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      required: true,
      enum: ['film', 'serie', 'musique', 'education', 'sport', 'actualite', 'autre'],
      default: 'autre',
    },
    tags: [{ type: String }],
    durationSeconds: { type: Number, default: 0 },
    thumbnailUrl: { type: String, default: '' },

    // Statut du pipeline de transcodage asynchrone
    status: {
      type: String,
      enum: ['uploading', 'processing', 'ready', 'failed'],
      default: 'uploading',
    },

    // Playlist maître HLS (référence les renditions ci-dessous)
    masterPlaylistPath: { type: String, default: '' },
    renditions: [renditionSchema],

    views: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Rattachement optionnel à un producteur local (Hub Producteurs) :
    // absent/null = contenu propre à la plateforme, pas de partage de revenus.
    producer: { type: mongoose.Schema.Types.ObjectId, ref: 'Producer', default: null },
    // Part reversée au producteur sur les revenus publicitaires attribués à
    // cette œuvre (voir RevenueEntry) — copiée depuis Producer.revenueSharePercent
    // au moment de l'association, pour ne jamais changer rétroactivement un
    // accord déjà en cours.
    revenueSharePercent: { type: Number, default: 0 },

    // Modération : distincte de `status` (qui décrit le pipeline de
    // transcodage). Une vidéo 'ready' suspendue reste transcodée mais
    // disparaît du catalogue public — voir listVideos/getVideo.
    moderation: {
      suspended: { type: Boolean, default: false },
      // Catégorie officielle du motif (pour les statistiques/litiges), texte
      // libre en complément pour le détail — les deux sont montrés à l'admin.
      category: {
        type: String,
        enum: ['copyright', 'inadequation_culturelle_legale', 'qualite_technique', null],
        default: null,
      },
      reason: { type: String, default: '' },
      suspendedAt: { type: Date, default: null },
      suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
  },
  { timestamps: true }
);

videoSchema.index({ title: 'text', description: 'text', tags: 'text' });
videoSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('Video', videoSchema);
