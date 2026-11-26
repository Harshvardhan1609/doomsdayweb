'use client';

import { useSyncExternalStore } from 'react';
import { Volume2, VolumeX, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export type QualityTier = 'auto' | 'lite' | 'medium' | 'cinematic';

const AUDIO_STORAGE_KEY = 'sinverse_audio_muted';
const QUALITY_STORAGE_KEY = 'sinverse_quality_tier';
const PREFS_EVENT = 'sinverse-prefs-change';

function subscribePrefs(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(PREFS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(PREFS_EVENT, callback);
  };
}

function getMutedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(AUDIO_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function getQualitySnapshot(): QualityTier {
  try {
    const val = window.localStorage.getItem(QUALITY_STORAGE_KEY) as QualityTier | null;
    if (val && ['auto', 'lite', 'medium', 'cinematic'].includes(val)) return val;
  } catch {
    // ignore
  }
  return 'auto';
}

export interface HudControlsProps {
  labels: {
    audioMuted: string;
    audioUnmuted: string;
    audioToggleLabel: string;
    qualityLabel: string;
    qualityAuto: string;
    qualityLite: string;
    qualityMedium: string;
    qualityCinematic: string;
  };
}

export function HudControls({ labels }: HudControlsProps) {
  // Audio is muted by default per brand kit §11
  const muted = useSyncExternalStore(subscribePrefs, getMutedSnapshot, () => true);
  const quality = useSyncExternalStore(subscribePrefs, getQualitySnapshot, () => 'auto');

  function toggleAudio() {
    const next = !muted;
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  function handleQualityChange(next: QualityTier) {
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleAudio}
        aria-label={labels.audioToggleLabel}
        aria-pressed={!muted}
        title={muted ? labels.audioMuted : labels.audioUnmuted}
        className={cn(
          'inline-flex h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border px-2.5 text-[12px] transition-colors',
          muted
            ? 'border-obsidian-600 bg-obsidian-950 text-gold-400 hover:text-white'
            : 'border-emerald-400/60 bg-emerald-900/60 text-emerald-200',
        )}
      >
        {muted ? (
          <VolumeX className="h-4 w-4 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
        )}
        <span className="sr-only">{muted ? labels.audioMuted : labels.audioUnmuted}</span>
      </button>

      <label className="inline-flex h-[44px] items-center gap-1.5 rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-2.5">
        <SlidersHorizontal className="h-4 w-4 shrink-0 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
        <span className="sr-only">{labels.qualityLabel}</span>
        <select
          aria-label={labels.qualityLabel}
          value={quality}
          onChange={(e) => handleQualityChange(e.target.value as QualityTier)}
          className="cursor-pointer bg-obsidian-950 text-[12px] font-medium text-gold-300 focus:outline-none"
        >
          <option value="auto">{labels.qualityAuto}</option>
          <option value="lite">{labels.qualityLite}</option>
          <option value="medium">{labels.qualityMedium}</option>
          <option value="cinematic">{labels.qualityCinematic}</option>
        </select>
      </label>
    </div>
  );
}
