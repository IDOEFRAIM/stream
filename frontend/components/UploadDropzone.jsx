'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const CATEGORIES = ['film', 'serie', 'musique', 'education', 'sport', 'actualite', 'autre'];

function formatSize(bytes) {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} Go` : `${mb.toFixed(0)} Mo`;
}

export default function UploadDropzone() {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', category: 'autre', tags: '' });
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState(''); // '', uploading, processing, ready, failed
  const [error, setError] = useState('');
  const pollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => () => clearInterval(pollRef.current), []);

  const handleFiles = (fileList) => {
    const picked = fileList?.[0];
    if (!picked) return;
    if (!picked.type.startsWith('video/')) {
      setError('Le fichier doit être une vidéo');
      return;
    }
    setError('');
    setFile(picked);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  }, []);

  const pollStatus = (videoId) => {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/admin/videos/${videoId}/status`, { cache: 'no-store' });
        const data = await res.json();
        setStatus(data.status);
        if (data.status === 'ready' || data.status === 'failed') {
          clearInterval(pollRef.current);
        }
      } catch {
        clearInterval(pollRef.current);
      }
    }, 4000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      setError('Sélectionnez un fichier vidéo');
      return;
    }
    setError('');
    setStatus('uploading');
    setProgress(0);

    const payload = new FormData();
    payload.append('video', file);
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));

    // XHR plutôt que fetch : c'est le seul moyen d'obtenir une progression
    // d'upload en pourcentage dans le navigateur (fetch ne l'expose pas).
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/videos');
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) setProgress(Math.round((evt.loaded * 100) / evt.total));
    };
    xhr.onload = () => {
      if (xhr.status === 202) {
        const data = JSON.parse(xhr.responseText);
        setStatus('processing');
        pollStatus(data.id);
      } else {
        setStatus('failed');
        setError(JSON.parse(xhr.responseText || '{}').message || "Échec de l'upload");
      }
    };
    xhr.onerror = () => {
      setStatus('failed');
      setError('Erreur réseau pendant l\'upload');
    };
    xhr.send(payload);
  };

  const busy = status === 'uploading' || status === 'processing';

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-neutral-900 rounded-lg p-6">
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          dragActive ? 'border-red-500 bg-red-500/5' : 'border-white/20 hover:border-white/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {file ? (
          <p className="text-sm">
            {file.name} <span className="text-neutral-500">· {formatSize(file.size)}</span>
          </p>
        ) : (
          <>
            <p className="text-sm text-neutral-300">Glissez-déposez une vidéo ici</p>
            <p className="text-xs text-neutral-500 mt-1">ou cliquez pour parcourir (mp4, mov, mkv, webm)</p>
          </>
        )}
      </div>

      <input
        required
        placeholder="Titre"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />
      <textarea
        placeholder="Description"
        rows={3}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />
      <select
        value={form.category}
        onChange={(e) => setForm({ ...form, category: e.target.value })}
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      >
        {CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>
      <input
        placeholder="Tags (séparés par des virgules)"
        value={form.tags}
        onChange={(e) => setForm({ ...form, tags: e.target.value })}
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />

      {status === 'uploading' && (
        <div className="w-full h-2 bg-neutral-800 rounded overflow-hidden">
          <div
            className="h-full bg-red-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
      >
        {status === 'uploading'
          ? `Envoi... ${progress}%`
          : status === 'processing'
          ? 'Transcodage en cours...'
          : 'Publier'}
      </button>

      {status === 'ready' && (
        <p className="text-sm text-green-400">Vidéo prête et publiée sur le catalogue.</p>
      )}
      {status === 'failed' && <p className="text-sm text-red-400">Le traitement a échoué. Réessayez.</p>}
    </form>
  );
}
