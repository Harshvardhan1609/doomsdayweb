'use client';

import { RefreshCw, Volume2, VolumeX, X } from 'lucide-react';
import { useWorldStore } from '@/lib/world/store';

export function ChapterLoaderOverlay({ onRetry }: { onRetry: () => void }) {
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const contextLost = useWorldStore((s) => s.contextLost);
  const loadError = useWorldStore((s) => s.loadError);
  const loadProgress = useWorldStore((s) => s.loadProgress);
  const introSkipped = useWorldStore((s) => s.introSkipped);
  const audioMuted = useWorldStore((s) => s.audioMuted);
  const setIntroSkipped = useWorldStore((s) => s.setIntroSkipped);
  const setAudioMuted = useWorldStore((s) => s.setAudioMuted);

  if (introSkipped && !contextLost && !loadError) {
    return null;
  }

  const pct = typeof loadProgress === 'number' ? Math.round(loadProgress) : null;
  const isComplete = pct !== null && pct >= 100 && !contextLost && !loadError;

  return (
    <aside
      aria-label="Chapter 00 Scene Loader Controls"
      className="pointer-events-none fixed right-4 bottom-16 z-30 w-[calc(100%-2rem)] max-w-sm md:bottom-6"
    >
      <div className="pointer-events-auto rounded-[4px] border border-gold-500/35 bg-obsidian-950/90 p-3.5 shadow-xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          {/* Stained-glass Emerald S "glass ignite" icon */}
          <div className="flex items-center gap-2.5">
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="3"
                stroke="#C7B484"
                strokeWidth="1.4"
                fill={isComplete ? 'rgba(14,122,69,0.55)' : 'rgba(7,18,14,0.8)'}
              />
              <path
                d="M21 9H12.5L9.5 13L21 18L18.5 23H10"
                stroke="#2EE06F"
                strokeWidth="2.1"
                strokeLinecap="square"
                strokeDasharray="48"
                strokeDashoffset={isComplete ? '0' : '14'}
                style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div>
              <div className="font-mono text-[11px] font-semibold tracking-wider text-gold-300 uppercase">
                {contextLost
                  ? 'WebGL Context Paused'
                  : loadError
                    ? '3D Scene Fallback Active'
                    : resolvedTier === 'lite'
                      ? 'Chapter 00 · Lite 2D Poster'
                      : isComplete
                        ? 'Hall of the Last Protocol'
                        : 'Igniting Hall Geometry'}
              </div>
              <div className="text-[11px] text-gold-400">
                {contextLost || loadError
                  ? '2D content remains active; retry or stay in Lite.'
                  : pct !== null
                    ? `${pct}% · ${resolvedTier.toUpperCase()} TIER`
                    : 'Streaming shaders...'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIntroSkipped(true)}
            aria-label="Skip to festival"
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-[2px] border border-obsidian-600 px-2 text-[11px] font-medium text-gold-300 hover:border-emerald-400 hover:text-white"
          >
            <span>Skip to festival</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Progress Bar */}
        {!isComplete && !contextLost && !loadError && resolvedTier !== 'lite' && (
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded bg-obsidian-800">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: pct !== null ? `${pct}%` : '45%' }}
            />
          </div>
        )}

        {/* Controls row */}
        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setAudioMuted(!audioMuted)}
            className="inline-flex items-center gap-1 text-gold-400 hover:text-white"
          >
            {audioMuted ? (
              <>
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Audio muted</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-200">Ambient unmuted</span>
              </>
            )}
          </button>

          {(contextLost || loadError) && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-[2px] border border-emerald-500/50 bg-emerald-900/50 px-2 py-0.5 font-medium text-emerald-200 hover:bg-emerald-700"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Retry 3D</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
