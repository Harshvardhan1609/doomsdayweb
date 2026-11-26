'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { detectInitialQualityTier } from '@/lib/world/quality';
import { useWorldStore } from '@/lib/world/store';
import { ChapterLoaderOverlay } from './ChapterLoaderOverlay';
import { NullEngineOverlay } from './PostAndNullFx';

type ProtocolCanvasComponent = ComponentType<{
  shouldAnimate: boolean;
  attemptKey: number;
}>;

function isImmersiveRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname === '/' || pathname.startsWith('/worlds/');
}

export function WorldCanvasHost({ immersiveEnabled }: { immersiveEnabled: boolean }) {
  const pathname = usePathname();
  const immersiveRoute = immersiveEnabled && isImmersiveRoute(pathname);
  const hostRef = useRef<HTMLDivElement>(null);
  const [hydratedAfterPaint, setHydratedAfterPaint] = useState(false);
  const [attemptKey, setAttemptKey] = useState(1);
  const [LoadedCanvas, setLoadedCanvas] = useState<ProtocolCanvasComponent | null>(null);

  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const contextLost = useWorldStore((s) => s.contextLost);
  const loadError = useWorldStore((s) => s.loadError);
  const isTabVisible = useWorldStore((s) => s.isTabVisible);
  const isCanvasInView = useWorldStore((s) => s.isCanvasInView);
  const setDetectedTier = useWorldStore((s) => s.setDetectedTier);
  const syncFromStorage = useWorldStore((s) => s.syncFromStorage);
  const setScrollProgress = useWorldStore((s) => s.setScrollProgress);
  const setVisibility = useWorldStore((s) => s.setVisibility);
  const setContextLost = useWorldStore((s) => s.setContextLost);
  const setLoadState = useWorldStore((s) => s.setLoadState);

  // Defer 3D boot until after initial 2D paint
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const detected = await detectInitialQualityTier();
      if (!cancelled) {
        setDetectedTier(detected);
        setHydratedAfterPaint(true);
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [setDetectedTier]);

  // Sync HUD controls from localStorage custom events without re-dispatching loops
  useEffect(() => {
    const syncPrefs = () => {
      syncFromStorage();
    };
    window.addEventListener('sinverse-prefs-change', syncPrefs);
    window.addEventListener('storage', syncPrefs);
    return () => {
      window.removeEventListener('sinverse-prefs-change', syncPrefs);
      window.removeEventListener('storage', syncPrefs);
    };
  }, [syncFromStorage]);

  // Native scroll signal + visibility + offscreen pause
  useEffect(() => {
    if (!immersiveRoute) return;

    const onScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      setScrollProgress(Math.min(Math.max(window.scrollY / maxScroll, 0), 1));
      // Pause animation when user scrolls completely past the hero viewport on /
      if (pathname === '/') {
        setVisibility({ isCanvasInView: window.scrollY < window.innerHeight * 1.15 });
      } else {
        setVisibility({ isCanvasInView: true });
      }
    };

    const onVisibility = () => {
      setVisibility({ isTabVisible: document.visibilityState === 'visible' });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    onScroll();

    let observer: IntersectionObserver | null = null;
    if (hostRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          setVisibility({ isCanvasInView: visible });
        },
        { threshold: 0.01 },
      );
      observer.observe(hostRef.current);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, [immersiveRoute, pathname, setScrollProgress, setVisibility]);

  const showWebGL =
    hydratedAfterPaint &&
    resolvedTier !== 'lite' &&
    !contextLost &&
    !loadError;
  const shouldAnimate = showWebGL && isTabVisible && isCanvasInView;

  // Fetch Three.js/R3F chunk strictly on demand only when a non-Lite immersive session boots
  useEffect(() => {
    if (!immersiveRoute || !showWebGL || LoadedCanvas) return;
    let active = true;
    import('./ProtocolCanvas')
      .then((mod) => {
        if (active) setLoadedCanvas(() => mod.default);
      })
      .catch(() => {
        if (active) setLoadState(0, 'Unable to load 3D engine chunk; using 2D poster.');
      });
    return () => {
      active = false;
    };
  }, [immersiveRoute, showWebGL, LoadedCanvas, setLoadState]);

  if (!immersiveRoute) {
    return null;
  }

  function handleRetry() {
    setContextLost(false);
    setLoadState(0, null);
    setAttemptKey((k) => k + 1);
  }

  return (
    <>
      <div
        ref={hostRef}
        data-testid="world-canvas-container"
        data-quality-tier={resolvedTier}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100dvh] overflow-hidden"
      >
        {showWebGL && LoadedCanvas && (
          <div className="h-full w-full opacity-90">
            <LoadedCanvas shouldAnimate={shouldAnimate} attemptKey={attemptKey} />
          </div>
        )}
        {/* Protective obsidian contrast scrim so 2D hero & WCAG AA contrast never dip */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(7,18,14,0.48) 0%, rgba(7,18,14,0.68) 55%, rgba(7,18,14,0.98) 100%)',
          }}
        />
      </div>

      <NullEngineOverlay />
      <ChapterLoaderOverlay onRetry={handleRetry} />
      {process.env.NODE_ENV === 'development' && showWebGL && <DevTelemetryBadge />}
    </>
  );
}

function DevTelemetryBadge() {
  const metrics = useWorldStore((s) => s.metrics);
  const tier = useWorldStore((s) => s.resolvedTier);
  if (!metrics.updatedAt) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-20 left-4 z-30 rounded-[2px] border border-gold-500/30 bg-obsidian-950/85 px-2.5 py-1.5 font-mono text-[10px] text-emerald-200 md:bottom-4"
    >
      {tier.toUpperCase()} · {metrics.fps} FPS · {metrics.drawCalls} calls ·{' '}
      {(metrics.triangles / 1000).toFixed(1)}k tris · {metrics.geometries}G/{metrics.textures}T
    </div>
  );
}
