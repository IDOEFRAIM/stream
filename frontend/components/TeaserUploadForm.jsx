'use client';

import { useRef, useState } from 'react';

export default function TeaserUploadForm({ videos }) {
  const [videoId, setVideoId] = useState(videos[0]?._id || '');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFiles = (fileList) => {
    const picked = fileList?.[0];
    if (picked) setFile(picked);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file || !videoId) {
      setError('Sélectionnez une vidéo parente et un fichier');
      return;
    }
    setError('');
    setStatus('uploading');

    const payload = new FormData();
    payload.append('videoId', videoId);
    payload.append('teaser', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/teasers');
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) setProgress(Math.round((evt.loaded * 100) / evt.total));
    };
    xhr.onload = () => {
      if (xhr.status === 202) {
        setStatus('ready');
        setFile(null);
        setProgress(0);
      } else {
        setStatus('failed');
        setError(JSON.parse(xhr.responseText || '{}').message || "Échec de l'upload");
      }
    };
    xhr.onerror = () => {
      setStatus('failed');
      setError('Erreur réseau');
    };
    xhr.send(payload);
  };

  if (videos.length === 0) {
    return <p className="text-sm text-neutral-500">Aucune vidéo publiée à associer pour l'instant.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-neutral-900 rounded-lg p-6">
      {error && <p className="text-sm text-red-400">{error}</p>}

      <div>
        <label className="text-xs text-neutral-400 block mb-1.5">Vidéo parente</label>
        <select
          value={videoId}
          onChange={(e) => setVideoId(e.target.value)}
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        >
          {videos.map((v) => (
            <option key={v._id} value={v._id}>
              {v.title}
            </option>
          ))}
        </select>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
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
          <p className="text-sm">{file.name}</p>
        ) : (
          <p className="text-sm text-neutral-400">Extrait vertical 15-30s — glissez-déposez ou cliquez</p>
        )}
      </div>

      {status === 'uploading' && (
        <div className="w-full h-2 bg-neutral-800 rounded overflow-hidden">
          <div className="h-full bg-red-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'uploading'}
        className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
      >
        {status === 'uploading' ? `Envoi... ${progress}%` : 'Publier le teaser'}
      </button>

      {status === 'ready' && <p className="text-sm text-green-400">Teaser en cours de traitement.</p>}
    </form>
  );
}
