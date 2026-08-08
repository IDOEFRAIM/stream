'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

const DataSaverContext = createContext(null);
const STORAGE_KEY = 'streamwa_data_saver';

function getConnection() {
  if (typeof navigator === 'undefined') return null;
  return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
}

function isSlowNetwork(connection) {
  if (!connection) return false;
  // `saveData` = l'utilisateur a explicitement activé l'économie de données
  // au niveau OS/navigateur ; effectiveType couvre le cas d'un réseau
  // simplement lent sans que l'utilisateur ait rien configuré.
  return connection.saveData === true || ['slow-2g', '2g'].includes(connection.effectiveType);
}

export function DataSaverProvider({ children }) {
  const [enabled, setEnabled] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [autoDetected, setAutoDetected] = useState(false);
  const userOverridden = useRef(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored !== null) {
      // L'utilisateur a déjà fait un choix explicite par le passé : on le
      // respecte, jamais de détection automatique qui l'écraserait.
      userOverridden.current = true;
      setEnabled(stored === 'true');
      setHydrated(true);
      return;
    }

    // Premier passage sans préférence enregistrée : on suggère activement
    // le mode économie si le réseau détecté est manifestement mauvais —
    // l'utilisateur cible n'a souvent pas l'énergie de chercher le bouton.
    const connection = getConnection();
    if (isSlowNetwork(connection)) {
      setEnabled(true);
      setAutoDetected(true);
    }
    setHydrated(true);

    if (!connection) return undefined;
    const onChange = () => {
      if (userOverridden.current) return; // un choix manuel a déjà été fait cette session
      const slow = isSlowNetwork(connection);
      setEnabled(slow);
      setAutoDetected(slow);
    };
    connection.addEventListener?.('change', onChange);
    return () => connection.removeEventListener?.('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    userOverridden.current = true;
    setAutoDetected(false);
    setEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  return (
    <DataSaverContext.Provider value={{ enabled, toggle, hydrated, autoDetected }}>
      {children}
    </DataSaverContext.Provider>
  );
}

export function useDataSaver() {
  const ctx = useContext(DataSaverContext);
  if (!ctx) throw new Error('useDataSaver doit être utilisé dans DataSaverProvider');
  return ctx;
}
