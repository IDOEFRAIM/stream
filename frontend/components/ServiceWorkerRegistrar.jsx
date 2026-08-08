'use client';

import { useEffect } from 'react';
import { registerServiceWorker } from '../lib/offlineDownload';

// Composant "vide" monté une fois dans le layout racine — enregistre le
// Service Worker sans rien rendre à l'écran.
export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return null;
}
