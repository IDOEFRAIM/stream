/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Sortie autonome (ne copie que les fichiers réellement nécessaires à
  // l'exécution) : image Docker finale nettement plus légère, voir Dockerfile.
  output: 'standalone',
  images: {
    // Vignettes servies par l'API/CDN (dev local + prod)
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: '**' },
    ],
  },
};

module.exports = nextConfig;
