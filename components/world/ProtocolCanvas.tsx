'use client';

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, useProgress } from '@react-three/drei';
import { computeTierCaps } from '@/lib/world/quality';
import { useWorldStore } from '@/lib/world/store';
import { HallOfTheLastProtocol } from './HallOfTheLastProtocol';
import { PostProcessingStack } from './PostAndNullFx';

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onError: (msg: string) => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onError: (msg: string) => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err: Error) {
    this.props.onError(err.message || 'WebGL initialisation failed.');
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function AssetProgressBridge() {
  const { active, progress, errors } = useProgress();
  const setLoadState = useWorldStore((s) => s.setLoadState);

  useEffect(() => {
    if (errors && errors.length > 0) {
      setLoadState(100, 'One or more visual assets could not load; fallback applied.');
      return;
    }
    if (!active && progress === 0) {
      // Procedural geometry with no pending remote GLBs is ready right away
      setLoadState(100, null);
      return;
    }
    setLoadState(active ? (progress > 0 ? progress : null) : 100, null);
  }, [active, progress, errors, setLoadState]);

  return null;
}

function TelemetryAndProbe() {
  const { gl } = useThree();
  const framesRef = useRef(0);
  const windowStartRef = useRef(0);
  const probeStartRef = useRef(0);
  const probeEvaluatedRef = useRef(false);

  useFrame(() => {
    const now = performance.now();
    if (windowStartRef.current === 0) {
      windowStartRef.current = now;
      probeStartRef.current = now;
    }
    framesRef.current += 1;

    const elapsed = now - windowStartRef.current;
    if (elapsed >= 500) {
      const fps = Math.round((framesRef.current * 1000) / elapsed);
      const store = useWorldStore.getState();

      store.setMetrics({
        fps,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        updatedAt: Date.now(),
      });

      // 2-second initial FPS probe step-down if sustained below 22 fps
      if (!probeEvaluatedRef.current && now - probeStartRef.current >= 2000) {
        probeEvaluatedRef.current = true;
        if (fps > 0 && fps < 22) {
          store.stepDownTier();
        }
      }

      framesRef.current = 0;
      windowStartRef.current = now;
    }
  });

  return null;
}

export default function ProtocolCanvas({
  shouldAnimate,
  attemptKey,
}: {
  shouldAnimate: boolean;
  attemptKey: number;
}) {
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const isMobile = useWorldStore((s) => s.isMobile);
  const setContextLost = useWorldStore((s) => s.setContextLost);
  const setLoadState = useWorldStore((s) => s.setLoadState);
  const stepDownTier = useWorldStore((s) => s.stepDownTier);

  const caps = useMemo(() => computeTierCaps(resolvedTier, isMobile), [resolvedTier, isMobile]);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  if (!caps.useWebGL) return null;

  return (
    <CanvasErrorBoundary onError={(msg) => setLoadState(0, msg)}>
      <Canvas
        key={attemptKey}
        dpr={caps.dpr}
        shadows={caps.shadows}
        frameloop={shouldAnimate ? 'always' : 'demand'}
        camera={{ fov: 42, near: 0.2, far: 120, position: [0, 2.7, 12.5] }}
        gl={{
          antialias: !isMobile,
          powerPreference: 'high-performance',
          alpha: true,
          stencil: false,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          const handleLost = (ev: Event) => {
            ev.preventDefault();
            setContextLost(true);
            gl.dispose();
          };
          const handleRestored = () => {
            setContextLost(false);
          };
          dom.addEventListener('webglcontextlost', handleLost, false);
          dom.addEventListener('webglcontextrestored', handleRestored, false);

          cleanupRef.current = () => {
            dom.removeEventListener('webglcontextlost', handleLost, false);
            dom.removeEventListener('webglcontextrestored', handleRestored, false);
            gl.renderLists?.dispose();
            gl.dispose();
          };
        }}
      >
        <Suspense fallback={null}>
          <AssetProgressBridge />
          <TelemetryAndProbe />
          <PerformanceMonitor onDecline={() => stepDownTier()} />
          {/* Lightweight cathedral PMREM studio lightformers (zero external HDR downloads) */}
          <Environment resolution={128} frames={1}>
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#1FB85A"
              position={[0, 7, -14]}
              scale={[10, 6, 1]}
              target={[0, 2, -13]}
            />
            <Lightformer
              form="rect"
              intensity={2.1}
              color="#C7B484"
              position={[7, 5, 4]}
              scale={[6, 8, 1]}
              target={[0, 2, -12]}
            />
            <Lightformer
              form="ring"
              intensity={1.5}
              color="#A5D9B9"
              position={[-6, 6, -4]}
              scale={[5, 5, 1]}
              target={[0, 3, -12]}
            />
          </Environment>
          <HallOfTheLastProtocol />
          <PostProcessingStack enabled={caps.postProcessing} />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
