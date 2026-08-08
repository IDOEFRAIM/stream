'use client';

import { createContext, useContext, useState } from 'react';

const UserContext = createContext(null);

// Hydraté depuis le Server Component racine (app/layout.js), qui a lu le
// cookie httpOnly côté serveur via getCurrentUser(). Ce contexte ne sert
// qu'à mettre l'UI à jour immédiatement après login/register/logout côté
// client, sans attendre un nouveau round-trip serveur — le cookie httpOnly
// reste la seule source de vérité pour l'accès réel aux pages protégées.
export function UserProvider({ initialUser, children }) {
  const [user, setUser] = useState(initialUser);
  return <UserContext.Provider value={{ user, setUser }}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser doit être utilisé dans UserProvider');
  return ctx;
}
