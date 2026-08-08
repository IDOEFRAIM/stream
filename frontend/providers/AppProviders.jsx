'use client';

import { DataSaverProvider } from './DataSaverProvider';
import { UserProvider } from './UserProvider';

export default function AppProviders({ initialUser, children }) {
  return (
    <UserProvider initialUser={initialUser}>
      <DataSaverProvider>{children}</DataSaverProvider>
    </UserProvider>
  );
}
