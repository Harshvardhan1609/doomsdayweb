'use client';

import { create } from 'zustand';
import type { ZoneId } from '@/lib/config/zones';
import type { ResolvedQualityTier, UserQualityPreference } from './quality';
import { getWorldAudioManager } from './audio';

export type ChapterId =
  | 'throne'
  | 'fracture'
  | 'worlds'
  | 'zones'
  | 'passes'
  | 'community'
  | 'finale';

export interface StoryPanelDto {
  zoneId: ZoneId;
  panelTitle: string;
  panelTitleHi: string;
  cityLandmark: string;
  cityLandmarkHi: string;
  restorationStatus: 'fractured' | 'in_progress' | 'restored';
}

export function resolveChapterFromProgress(p: number): ChapterId {
  if (p < 0.15) return 'throne';
  if (p < 0.28) return 'fracture';
  if (p < 0.48) return 'worlds';
  if (p < 0.68) return 'zones';
  if (p < 0.8) return 'passes';
  if (p < 0.94) return 'community';
  return 'finale';
}

const AUDIO_STORAGE_KEY = 'sinverse_audio_muted';
const QUALITY_STORAGE_KEY = 'sinverse_quality_tier';
const PREFS_EVENT = 'sinverse-prefs-change';

const SAFE_NO_GLITCH_PATHS = ['/register', '/contact', '/login', '/onboarding', '/account', '/admin', '/checkout'];

export interface WorldPerfMetrics {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  updatedAt: number;
}

export interface WorldStoreState {
  userPreference: UserQualityPreference;
  resolvedTier: ResolvedQualityTier;
  isMobile: boolean;
  gpuTier: number;
  detectionReason: string | null;
  contextLost: boolean;
  audioMuted: boolean;
  introSkipped: boolean;
  loadProgress: number | null;
  loadError: string | null;
  scrollProgress: number;
  scrollVelocity: number;
  isTabVisible: boolean;
  isCanvasInView: boolean;
  activeChapter: ChapterId;
  focusedZoneId: ZoneId | null;
  pointerParallax: { x: number; y: number };
  storyPanels: StoryPanelDto[];
  portalTravelTarget: ZoneId | null;

  // Null Engine FX (max 600ms, max 3 flashes/sec, never on forms/checkout)
  glitchActive: boolean;
  glitchIntensity: number;
  glitchReason: string | null;
  lastGlitchAt: number;

  metrics: WorldPerfMetrics;

  setUserPreference: (pref: UserQualityPreference) => void;
  syncFromStorage: () => void;
  setDetectedTier: (payload: {
    resolved: ResolvedQualityTier;
    isMobile: boolean;
    gpuTier: number;
    reason: string | null;
  }) => void;
  stepDownTier: () => void;
  setAudioMuted: (muted: boolean) => void;
  setContextLost: (lost: boolean) => void;
  setIntroSkipped: (skipped: boolean) => void;
  setLoadState: (progress: number | null, error?: string | null) => void;
  setScrollProgress: (p: number) => void;
  setScrollVelocity: (v: number) => void;
  setVisibility: (partial: { isTabVisible?: boolean; isCanvasInView?: boolean }) => void;
  setMetrics: (metrics: WorldPerfMetrics) => void;
  setFocusedZoneId: (zoneId: ZoneId | null) => void;
  setPointerParallax: (x: number, y: number) => void;
  setStoryPanels: (panels: StoryPanelDto[]) => void;
  setPortalTravelTarget: (zoneId: ZoneId | null) => void;
  triggerNullGlitch: (reason?: string, durationMs?: number) => boolean;
}

function readStoredPreference(): UserQualityPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const val = window.localStorage.getItem(QUALITY_STORAGE_KEY) as UserQualityPreference | null;
    if (val && ['auto', 'lite', 'medium', 'cinematic'].includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

function readStoredMuted(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(AUDIO_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

let glitchTimeoutHandle: ReturnType<typeof setTimeout> | null = null;

function canRunGlitchOnCurrentScreen(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const pathname = window.location.pathname;
  if (SAFE_NO_GLITCH_PATHS.some((prefix) => pathname.startsWith(prefix))) return false;

  const active = document.activeElement;
  if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return false;

  return true;
}

export const useWorldStore = create<WorldStoreState>((set, get) => ({
  userPreference: 'auto',
  resolvedTier: 'lite',
  isMobile: false,
  gpuTier: 0,
  detectionReason: null,
  contextLost: false,
  audioMuted: true,
  introSkipped: false,
  loadProgress: 0,
  loadError: null,
  scrollProgress: 0,
  scrollVelocity: 0,
  isTabVisible: true,
  isCanvasInView: true,
  activeChapter: 'throne',
  focusedZoneId: null,
  pointerParallax: { x: 0, y: 0 },
  storyPanels: [],
  portalTravelTarget: null,

  glitchActive: false,
  glitchIntensity: 0,
  glitchReason: null,
  lastGlitchAt: 0,

  metrics: {
    fps: 0,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    updatedAt: 0,
  },

  setUserPreference: (pref) => {
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, pref);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // ignore
    }
    set((state) => ({
      userPreference: pref,
      resolvedTier:
        pref === 'auto'
          ? state.detectionReason && ['reduced-motion', 'save-data', 'low-battery', 'webgl-unavailable', 'gpu-tier-0'].includes(state.detectionReason)
            ? 'lite'
            : state.isMobile
              ? 'medium'
              : state.gpuTier >= 3
                ? 'cinematic'
                : 'medium'
          : pref,
    }));
  },

  syncFromStorage: () => {
    const pref = readStoredPreference();
    const audioMuted = readStoredMuted();
    set((state) => ({
      userPreference: pref,
      audioMuted,
      resolvedTier:
        pref === 'auto'
          ? state.detectionReason && ['reduced-motion', 'save-data', 'low-battery', 'webgl-unavailable', 'gpu-tier-0'].includes(state.detectionReason)
            ? 'lite'
            : state.isMobile
              ? 'medium'
              : state.gpuTier >= 3
                ? 'cinematic'
                : 'medium'
          : pref,
    }));
  },

  setDetectedTier: ({ resolved, isMobile, gpuTier, reason }) => {
    const pref = readStoredPreference();
    const audioMuted = readStoredMuted();
    set({
      userPreference: pref,
      audioMuted,
      isMobile,
      gpuTier,
      detectionReason: reason,
      resolvedTier: pref === 'auto' ? resolved : pref,
    });
  },

  stepDownTier: () => {
    const current = get().resolvedTier;
    const pref = get().userPreference;
    // Only auto-step down when user has not explicitly pinned a manual override, or when FPS collapses badly
    if (pref !== 'auto' && current !== 'cinematic') return;
    if (current === 'cinematic') {
      set({ resolvedTier: 'medium', detectionReason: 'fps-step-down' });
    } else if (current === 'medium') {
      set({ resolvedTier: 'lite', detectionReason: 'fps-step-down' });
    }
  },

  setAudioMuted: (muted) => {
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, String(muted));
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // ignore
    }
    getWorldAudioManager().unlockFromUserGesture(!muted);
    set({ audioMuted: muted });
  },

  setContextLost: (contextLost) => set({ contextLost }),

  setIntroSkipped: (introSkipped) => set({ introSkipped }),

  setLoadState: (loadProgress, loadError = null) => set({ loadProgress, loadError }),

  setScrollProgress: (scrollProgress) => {
    const nextChapter = resolveChapterFromProgress(scrollProgress);
    if (get().activeChapter !== nextChapter) {
      set({ scrollProgress, activeChapter: nextChapter });
    } else {
      set({ scrollProgress });
    }
  },

  setScrollVelocity: (scrollVelocity) => {
    const clamped = Math.max(-1, Math.min(1, scrollVelocity));
    if (Math.abs(get().scrollVelocity - clamped) > 0.004 || (clamped === 0 && get().scrollVelocity !== 0)) {
      set({ scrollVelocity: clamped });
    }
  },

  setVisibility: (partial) => set((state) => ({ ...state, ...partial })),

  setFocusedZoneId: (focusedZoneId) => set({ focusedZoneId }),

  setPointerParallax: (x, y) => set({ pointerParallax: { x, y } }),

  setStoryPanels: (storyPanels) => set({ storyPanels }),

  setPortalTravelTarget: (portalTravelTarget) => set({ portalTravelTarget }),

  setMetrics: (metrics) => {
    if (typeof window !== 'undefined') {
      (window as unknown as { __SINVERSE_3D_METRICS__?: WorldPerfMetrics }).__SINVERSE_3D_METRICS__ = metrics;
    }
    set({ metrics });
  },

  triggerNullGlitch: (reason = 'null-breach', durationMs = 480) => {
    if (!canRunGlitchOnCurrentScreen()) return false;
    const now = performance.now();
    // Strict safety cap: never exceed 3 flashes per second (min 350ms cooldown between triggers) and max 600ms
    if (now - get().lastGlitchAt < 350) return false;

    const clampedDuration = Math.min(Math.max(durationMs, 120), 600);
    if (glitchTimeoutHandle) clearTimeout(glitchTimeoutHandle);

    set({
      glitchActive: true,
      glitchIntensity: 1,
      glitchReason: reason,
      lastGlitchAt: now,
    });

    glitchTimeoutHandle = setTimeout(() => {
      set({ glitchActive: false, glitchIntensity: 0, glitchReason: null });
    }, clampedDuration);

    return true;
  },
}));

/**
 * Global helper exported so chapters or dev tools can invoke Null Engine safely.
 */
export function triggerNullGlitch(reason?: string, durationMs?: number): boolean {
  return useWorldStore.getState().triggerNullGlitch(reason, durationMs);
}
