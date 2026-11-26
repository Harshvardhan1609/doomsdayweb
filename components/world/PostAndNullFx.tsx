'use client';

import { useMemo } from 'react';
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

export function PostProcessingStack({ enabled }: { enabled: boolean }) {
  const glitchActive = useWorldStore((s) => s.glitchActive);
  const offset = useMemo(
    () => (glitchActive ? new THREE.Vector2(0.0055, 0.003) : new THREE.Vector2(0, 0)),
    [glitchActive],
  );

  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom luminanceThreshold={0.85} mipmapBlur intensity={0.6} />
      <Vignette eskil={false} offset={0.35} darkness={0.55} />
      <Noise opacity={0.03} blendFunction={BlendFunction.SOFT_LIGHT} />
      <ChromaticAberration
        offset={offset}
        radialModulation={false}
        modulationOffset={0.15}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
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
