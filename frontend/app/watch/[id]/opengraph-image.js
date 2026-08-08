import { ImageResponse } from 'next/og';
import { getVideo } from '../../../lib/api';

export const runtime = 'nodejs';
export const alt = 'Aperçu StreamWA';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const CATEGORY_LABELS = {
  film: 'Film',
  serie: 'Série',
  musique: 'Musique',
  education: 'Documentaire',
  sport: 'Sport',
  actualite: 'Actualités',
  autre: 'À découvrir',
};

// Convention de fichier App Router : Next génère automatiquement les balises
// og:image / twitter:image pour /watch/[id] à partir de ce composant — c'est
// ce que WhatsApp affiche comme "jolie carte" en dépliant le lien partagé.
// Volontairement en texte pur (pas de composition d'image distante) : plus
// rapide à générer et jamais en échec si la vignette source est indisponible.
export default async function Image({ params }) {
  const video = await getVideo(params.id).catch(() => null);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: 64,
          backgroundColor: '#0a0a0a',
          backgroundImage: 'linear-gradient(135deg, #1a0000 0%, #0a0a0a 60%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 32, fontWeight: 800, color: '#ef4444', marginBottom: 24 }}>
          StreamWA
        </div>
        {video ? (
          <>
            <div
              style={{
                display: 'flex',
                fontSize: 20,
                fontWeight: 600,
                color: '#ef4444',
                textTransform: 'uppercase',
                letterSpacing: 2,
                marginBottom: 12,
              }}
            >
              {CATEGORY_LABELS[video.category] || video.category}
            </div>
            <div style={{ display: 'flex', fontSize: 56, fontWeight: 800, lineHeight: 1.1, maxWidth: 1000 }}>
              {video.title}
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', fontSize: 40, fontWeight: 700 }}>Regarder maintenant</div>
        )}
      </div>
    ),
    { ...size }
  );
}
