import { redirect } from 'next/navigation';
import UploadDropzone from '../../../components/UploadDropzone';
import { getCurrentUser } from '../../../lib/session';

export const metadata = { title: 'Ajouter une vidéo' };

// Vérification autoritaire : revalide le rôle contre l'API Express à chaque
// chargement (middleware.js ne fait qu'un filtrage rapide et optimiste).
export default async function AdminUploadPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    redirect('/login');
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Ajouter une vidéo</h1>
      <UploadDropzone />
    </main>
  );
}
