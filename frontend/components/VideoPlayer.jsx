'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { useDataSaver } from '../providers/DataSaverProvider';
import { registerViewAction } from '../app/actions/video';

const DATA_SAVER_MAX_HEIGHT = 360;

function formatTime(sec = 0) {
  if (!Number.isFinite(sec)) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = h ? String(m).padStart(2, '0') : m;
  return h ? `${h}:${mm}:${String(s).padStart(2, '0')}` : `${mm}:${String(s).padStart(2, '0')}`;
}

export default function VideoPlayer({ videoId, src, poster }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const hideControlsTimer = useRef(null);
  const viewRegistered = useRef(false);

  const { enabled: dataSaver } = useDataSaver();

  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1); // -1 = auto
  const [activeLevel, setActiveLevel] = useState(-1); // niveau réellement diffusé (utile en mode auto)
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [error, setError] = useState(null);

  // --- Initialisation HLS.js ---
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setError(null);

    if (video.canPlayType('application/vnd.apple.mpegurl') && !Hls.isSupported()) {
      video.src = src; // Safari/iOS : HLS natif
      return;
    }
    if (!Hls.isSupported()) {
      setError('Ce navigateur ne supporte pas la lecture vidéo HLS.');
      return;
    }

    const hls = new Hls({
      maxBufferLength: 20,
      maxMaxBufferLength: 60,
      fragLoadingMaxRetry: 6,
      manifestLoadingMaxRetry: 6,
      levelLoadingMaxRetry: 6,
      fragLoadingRetryDelay: 1000,
      startLevel: 0, // démarre en basse résolution : premier écran rapide sur 3G
    });
    hlsRef.current = hls;
    hls.loadSource(src);
    hls.attachMedia(video);

    hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
      setLevels(data.levels);
    });
    hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
      setActiveLevel(data.level);
    });
    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (!data.fatal) return;
      if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
        hls.startLoad();
      } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
        hls.recoverMediaError();
      } else {
        setError('La lecture a rencontré une erreur irrécupérable.');
        hls.destroy();
      }
    });

    return () => {
      hls.destroy();
      hlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // --- Mode économie de données : plafonne l'ABR sur le niveau <= 360p ---
  useEffect(() => {
    const hls = hlsRef.current;
    if (!hls || !levels.length) return;

    if (!dataSaver) {
      hls.autoLevelCapping = -1;
      return;
    }
    const capIndex = levels.findIndex((l) => l.height >= DATA_SAVER_MAX_HEIGHT);
    const cap = capIndex === -1 ? 0 : capIndex;
    hls.autoLevelCapping = cap;
    if (currentLevel === -1 && hls.currentLevel > cap) {
      hls.currentLevel = cap; // force la bascule immédiate si déjà en cours sur un niveau supérieur
    }
  }, [dataSaver, levels, currentLevel]);

  // --- Sélection manuelle de qualité ---
  const selectLevel = useCallback((index) => {
    const hls = hlsRef.current;
    if (!hls) return;
    hls.currentLevel = index; // -1 restaure l'ABR automatique
    setCurrentLevel(index);
    setQualityMenuOpen(false);
  }, []);

  // --- Évènements natifs <video> ---
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onDuration = () => setDuration(video.duration || 0);
    const onProgress = () => {
      if (video.buffered.length) {
        setBuffered(video.buffered.end(video.buffered.length - 1));
      }
    };
    const onPlay = () => {
      setPlaying(true);
      if (!viewRegistered.current) {
        viewRegistered.current = true;
        registerViewAction(videoId);
      }
    };
    const onPause = () => setPlaying(false);
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => setBuffering(false);
    const onVolumeChange = () => {
      setVolume(video.volume);
      setMuted(video.muted);
    };

    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('durationchange', onDuration);
    video.addEventListener('progress', onProgress);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('volumechange', onVolumeChange);

    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('durationchange', onDuration);
      video.removeEventListener('progress', onProgress);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('volumechange', onVolumeChange);
    };
  }, [videoId]);

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // --- Auto-masquage des contrôles pendant la lecture (tap pour ré-afficher) ---
  const scheduleHideControls = useCallback(() => {
    clearTimeout(hideControlsTimer.current);
    hideControlsTimer.current = setTimeout(() => {
      if (playing) setControlsVisible(false);
    }, 3000);
  }, [playing]);

  const wakeControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHideControls();
  }, [scheduleHideControls]);

  useEffect(() => {
    wakeControls();
    return () => clearTimeout(hideControlsTimer.current);
  }, [playing, wakeControls]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (video.paused) video.play();
    else video.pause();
  };

  const handleSeek = (e) => {
    videoRef.current.currentTime = Number(e.target.value);
  };

  const handleVolume = (e) => {
    const v = Number(e.target.value);
    videoRef.current.volume = v;
    videoRef.current.muted = v === 0;
  };

  const toggleMute = () => {
    videoRef.current.muted = !videoRef.current.muted;
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else containerRef.current.requestFullscreen();
  };

  const levelLabel = (level) => (level ? `${level.height}p` : '');
  const effectiveLabel =
    currentLevel === -1
      ? levels[activeLevel]
        ? `Auto (${levelLabel(levels[activeLevel])})`
        : 'Auto'
      : levelLabel(levels[currentLevel]);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-lg overflow-hidden select-none"
      onMouseMove={wakeControls}
      onClick={wakeControls}
    >
      <video
        ref={videoRef}
        poster={poster}
        playsInline
        onClick={togglePlay}
        className="w-full h-full"
      />

      {buffering && !error && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="h-10 w-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 text-center p-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {!playing && !error && !buffering && (
        <button
          onClick={togglePlay}
          aria-label="Lecture"
          className="absolute inset-0 flex items-center justify-center bg-black/20"
        >
          <span className="h-16 w-16 rounded-full bg-white/90 flex items-center justify-center text-black text-2xl">
            ▶
          </span>
        </button>
      )}

      {dataSaver && !error && (
        <span className="absolute top-2 right-2 bg-red-600/90 text-[11px] font-medium px-2 py-1 rounded">
          Économie de données · {DATA_SAVER_MAX_HEIGHT}p max
        </span>
      )}

      {/* Barre de contrôle custom */}
      {!error && (
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pt-8 pb-2 transition-opacity ${
            controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Barre de progression */}
          <div className="relative h-1.5 mb-2 group">
            <div className="absolute inset-0 rounded bg-white/20" />
            <div
              className="absolute inset-y-0 left-0 rounded bg-white/40"
              style={{ width: duration ? `${(buffered / duration) * 100}%` : '0%' }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded bg-red-500"
              style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }}
            />
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
              aria-label="Progression de la lecture"
            />
          </div>

          <div className="flex items-center gap-3 text-white">
            <button onClick={togglePlay} aria-label={playing ? 'Pause' : 'Lecture'} className="text-lg">
              {playing ? '⏸' : '▶'}
            </button>

            <button onClick={toggleMute} aria-label="Muet" className="text-base">
              {muted || volume === 0 ? '🔇' : '🔊'}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={handleVolume}
              className="w-16 accent-red-500 hidden sm:block"
              aria-label="Volume"
            />

            <span className="text-xs text-neutral-300 tabular-nums">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <div className="flex-1" />

            {/* Sélecteur de qualité manuel */}
            {levels.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setQualityMenuOpen((o) => !o)}
                  className="text-xs font-medium bg-white/10 hover:bg-white/20 px-2 py-1 rounded"
                >
                  {effectiveLabel}
                </button>
                {qualityMenuOpen && (
                  <ul className="absolute bottom-full right-0 mb-2 bg-neutral-900 border border-white/10 rounded shadow-lg overflow-hidden min-w-[110px] text-sm">
                    <li>
                      <button
                        onClick={() => selectLevel(-1)}
                        className={`w-full text-left px-3 py-2 hover:bg-white/10 ${
                          currentLevel === -1 ? 'text-red-500' : ''
                        }`}
                      >
                        Automatique
                      </button>
                    </li>
                    {levels.map((level, index) => {
                      const disabled = dataSaver && level.height > DATA_SAVER_MAX_HEIGHT;
                      return (
                        <li key={level.height + index}>
                          <button
                            disabled={disabled}
                            onClick={() => selectLevel(index)}
                            className={`w-full text-left px-3 py-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed ${
                              currentLevel === index ? 'text-red-500' : ''
                            }`}
                          >
                            {levelLabel(level)}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            <button onClick={toggleFullscreen} aria-label="Plein écran" className="text-base">
              {fullscreen ? '⤢' : '⛶'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
