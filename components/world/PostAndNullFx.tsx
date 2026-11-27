'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Noise,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { useWorldStore } from '@/lib/world/store';

function VelocityReactivePostRig({
  bloomRef,
  chromaRef,
}: {
  bloomRef: React.RefObject<{ intensity: number } | null>;
  chromaRef: React.RefObject<{ offset: THREE.Vector2 } | null>;
}) {
  const smoothedVelRef = useRef(0);

  useFrame((_, delta) => {
    const store = useWorldStore.getState();
    const targetVel = Math.abs(store.scrollVelocity);
    smoothedVelRef.current = THREE.MathUtils.lerp(
      smoothedVelRef.current,
      targetVel,
      1 - Math.exp(-delta * 8),
    );
    const vel = smoothedVelRef.current;

    // Chapter transition surge peaks softly when passing chapter boundaries
    const chapterTransitions = [0.15, 0.28, 0.48, 0.68, 0.8, 0.94];
    let boundaryWeight = 0;
    for (const c of chapterTransitions) {
      const dist = Math.abs(store.scrollProgress - c);
      if (dist < 0.045) {
        boundaryWeight = Math.max(boundaryWeight, Math.cos((dist / 0.045) * (Math.PI / 2)));
      }
    }

    const bloomNode = bloomRef.current;
    if (bloomNode) {
      bloomNode.intensity =
        0.58 + vel * 0.42 + boundaryWeight * 0.25 + (store.glitchActive ? 0.55 : 0);
    }

    const chromaNode = chromaRef.current;
    if (chromaNode && chromaNode.offset) {
      const amt = store.glitchActive
        ? 0.0055
        : 0.00035 + vel * 0.0022 + boundaryWeight * 0.0011;
      chromaNode.offset.set(amt, amt * 0.6);
    }
  });

  return null;
}

export function PostProcessingStack({ enabled }: { enabled: boolean }) {
  const bloomRef = useRef<{ intensity: number } | null>(null);
  const chromaRef = useRef<{ offset: THREE.Vector2 } | null>(null);
  const baseOffset = useMemo(() => new THREE.Vector2(0.00035, 0.0002), []);

  if (!enabled) return null;

  return (
    <>
      <VelocityReactivePostRig bloomRef={bloomRef} chromaRef={chromaRef} />
      <EffectComposer multisampling={0}>
        <Bloom ref={bloomRef as never} luminanceThreshold={0.82} mipmapBlur intensity={0.62} />
        <Vignette eskil={false} offset={0.34} darkness={0.56} />
        <Noise opacity={0.028} blendFunction={BlendFunction.SOFT_LIGHT} />
        <ChromaticAberration
          ref={chromaRef as never}
          offset={baseOffset}
          radialModulation={false}
          modulationOffset={0.18}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}

/**
 * Red-black deletion scanlines + subtle pixel-to-ash veil rendered ONLY during active
 * triggerNullGlitch() bursts (<= 600 ms, never during form input or checkout).
 */
export function NullEngineOverlay() {
  const glitchActive = useWorldStore((s) => s.glitchActive);
  const glitchReason = useWorldStore((s) => s.glitchReason);

  if (!glitchActive) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="null-engine-fx"
      data-glitch-reason={glitchReason ?? 'null-breach'}
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden transition-opacity duration-150"
      style={{
        background:
          'repeating-linear-gradient(0deg, rgba(200,16,46,0.18) 0px, rgba(3,8,6,0.68) 2px, transparent 4px, transparent 8px)',
        mixBlendMode: 'screen',
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 35%, rgba(139,0,0,0.42) 85%, rgba(3,8,6,0.92) 100%)',
        }}
      />
    </div>
  );
}
