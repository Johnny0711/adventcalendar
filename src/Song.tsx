import { useEffect, useRef, useState } from 'react';
import type { DayContent } from '../server/content';

type SongBlock = Extract<DayContent['blocks'][number], { type: 'song' }>;

function timestamp(seconds: number) {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

export function Song({ block, day }: { block: SongBlock; day: number }) {
  const base = `/api/media/${day}/`;
  const url = `${base}${encodeURIComponent(block.src)}`;
  const embeddedCover = `${url}/cover`;
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const customCover = block.cover
    ? `${base}${encodeURIComponent(block.cover)}`
    : undefined;
  const cover = [customCover, embeddedCover].find(
    (candidate): candidate is string =>
      !!candidate && !failedImages.includes(candidate),
  );
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const playAttempt = useRef(0);
  const title = block.title ?? 'Song';

  useEffect(() => {
    const player = audio.current;
    return () => {
      playAttempt.current++;
      if (player && !player.paused) player.pause();
    };
  }, []);

  const updateDuration = () => {
    const value = audio.current?.duration;
    setDuration(value && Number.isFinite(value) && value > 0 ? value : 0);
  };

  async function togglePlayback() {
    const player = audio.current;
    if (!player) return;
    if (playing || !player.paused) {
      playAttempt.current++;
      player.pause();
      setPlaying(false);
      setBuffering(false);
      return;
    }
    const attempt = ++playAttempt.current;
    setPlaybackFailed(false);
    setBuffering(true);
    try {
      await player.play();
    } catch {
      if (attempt === playAttempt.current) {
        setPlaying(false);
        setBuffering(false);
        setPlaybackFailed(true);
      }
    }
  }

  return (
    <section className="song-card" aria-label={title}>
      <div className="song-heading">
        <div className="song-artwork">
          {cover ? (
            <img
              src={cover}
              alt={`Cover art for ${title}`}
              loading="lazy"
              onError={() =>
                setFailedImages((previous) => [...previous, cover])
              }
            />
          ) : (
            <span className="song-placeholder" aria-hidden="true">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <path d="M9 17V5l12-2v12M9 9l12-2" />
                <ellipse cx="6" cy="17" rx="3" ry="2.5" />
                <ellipse cx="18" cy="15" rx="3" ry="2.5" />
              </svg>
            </span>
          )}
        </div>
        <div className="song-details">
          <h2>{title}</h2>
          {block.artist && <p className="song-artist">{block.artist}</p>}
        </div>
        <button
          className="song-play"
          type="button"
          aria-label={`${playing ? 'Pause' : 'Play'} ${title}`}
          onClick={() => void togglePlayback()}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            {playing ? (
              <>
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </>
            ) : (
              <path d="M8 4.8c0-.8.9-1.3 1.6-.9l12 7.2c.7.4.7 1.4 0 1.8l-12 7.2c-.7.4-1.6-.1-1.6-.9Z" />
            )}
          </svg>
        </button>
      </div>
      <span className="sr-only" role="status">
        {buffering ? 'Loading audio' : ''}
      </span>
      <audio
        ref={audio}
        className="song-audio"
        hidden
        src={url}
        controls
        preload="metadata"
        aria-label={`Play ${title}`}
        onError={() => {
          playAttempt.current++;
          setPlaybackFailed(true);
          setPlaying(false);
          setBuffering(false);
        }}
        onLoadedMetadata={() => {
          setPlaybackFailed(false);
          updateDuration();
        }}
        onDurationChange={updateDuration}
        onTimeUpdate={() => {
          const time = audio.current?.currentTime ?? 0;
          setElapsed(Number.isFinite(time) ? time : 0);
        }}
        onPlay={() => setPlaying(true)}
        onPlaying={() => {
          setPlaying(true);
          setBuffering(false);
        }}
        onWaiting={() => setBuffering(true)}
        onPause={() => {
          setPlaying(false);
          setBuffering(false);
        }}
        onEnded={() => {
          setPlaying(false);
          setBuffering(false);
        }}
        onVolumeChange={() => setMuted(audio.current?.muted ?? false)}
      />
      <div className="song-controls">
        <div className="song-timeline">
          <div className="song-seek">
            <progress
              value={duration ? Math.min(elapsed, duration) : 0}
              max={duration || 1}
              aria-hidden="true"
            />
            <input
              type="range"
              min="0"
              max={duration || 1}
              step="0.1"
              value={duration ? Math.min(elapsed, duration) : 0}
              disabled={!duration}
              aria-label={`Seek in ${title}`}
              aria-valuetext={`${timestamp(elapsed)} of ${timestamp(duration)}`}
              onChange={(event) => {
                const time = Number(event.currentTarget.value);
                if (audio.current && duration) {
                  audio.current.currentTime = time;
                  setElapsed(time);
                }
              }}
            />
          </div>
          <div className="song-times" aria-hidden="true">
            <span>{timestamp(elapsed)}</span>
            <span>{timestamp(duration)}</span>
          </div>
        </div>
        <button
          className="song-mute"
          type="button"
          aria-label={`${muted ? 'Unmute' : 'Mute'} ${title}`}
          onClick={() => {
            if (audio.current) {
              audio.current.muted = !audio.current.muted;
              setMuted(audio.current.muted);
            }
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M11 5 6 9H3v6h3l5 4Z" />
            {muted ? (
              <path d="m16 9 6 6m0-6-6 6" />
            ) : (
              <>
                <path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
              </>
            )}
          </svg>
        </button>
      </div>
      {playbackFailed && (
        <p className="song-caption" role="status">
          This song couldn’t be loaded. Try reopening the day or check the audio
          format.
        </p>
      )}
      {block.caption && <p className="song-caption">{block.caption}</p>}
    </section>
  );
}
