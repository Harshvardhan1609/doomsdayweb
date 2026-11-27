'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TierCapabilities } from '@/lib/world/quality';
import { useWorldStore } from '@/lib/world/store';
import { createParticleTorusMaterial } from './proceduralMaterials';

interface RealisticThrone3DProps {
  caps: TierCapabilities;
  emblemTexture: THREE.Texture | null;
}

/**
 * Pure volumetric light, precision hairline brass astrolabe halos, and swirling luminous
 * protocol particles surrounding the full-bleed photorealistic Vacant Throne & Reality Incursion
 * backdrop — ZERO clunky blocks or solid boxes obscuring the scene.
 */
export function RealisticThrone3D({ caps, emblemTexture }: RealisticThrone3DProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const midRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const emblemRef = useRef<THREE.Group>(null);
  const matRefs = useRef<{ torusParticleMat: THREE.ShaderMaterial | null }>({
    torusParticleMat: null,
  });

  const pbr = useMemo(() => {
    const hairlineGold = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C7B484'),
      metalness: 0.96,
      roughness: 0.22,
    });

    const emeraldAura = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1FB85A'),
      emissive: new THREE.Color('#1FB85A'),
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.55,
      roughness: 0.2,
    });

    const pCount = caps.tier === 'cinematic' ? 1100 : 550;
    const pPos = new Float32Array(pCount * 3);
    const pSeed = new Float32Array(pCount);
    const pPhase = new Float32Array(pCount);
    let seed = 8803;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const majorR = 4.35;
    const minorR = 0.55;
    for (let i = 0; i < pCount; i++) {
      const u = rnd() * Math.PI * 2;
      const v = rnd() * Math.PI * 2;
      const rad = majorR + minorR * Math.cos(v) * (0.6 + rnd() * 0.8);
      pPos[i * 3] = rad * Math.cos(u);
      pPos[i * 3 + 1] = rad * Math.sin(u) * 0.8;
      pPos[i * 3 + 2] = minorR * Math.sin(v) * 1.6;
      pSeed[i] = rnd();
      pPhase[i] = u;
    }
    const torusParticleGeo = new THREE.BufferGeometry();
    torusParticleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    torusParticleGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
    torusParticleGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1));
    const torusParticleMat = createParticleTorusMaterial();

    return {
      hairlineGold,
      emeraldAura,
      torusParticleGeo,
      torusParticleMat,
    };
  }, [caps.tier]);

  useEffect(() => {
    return () => {
      pbr.hairlineGold.dispose();
      pbr.emeraldAura.dispose();
      pbr.torusParticleGeo.dispose();
      pbr.torusParticleMat.dispose();
    };
  }, [pbr]);

  useEffect(() => {
    const refs = matRefs.current;
    refs.torusParticleMat = pbr.torusParticleMat;
    return () => {
      refs.torusParticleMat = null;
    };
  }, [pbr]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const store = useWorldStore.getState();
    const vel = Math.abs(store.scrollVelocity);
    const converge = THREE.MathUtils.smoothstep(store.scrollProgress, 0.82, 1.0);

    const { torusParticleMat } = matRefs.current;
    if (torusParticleMat) {
      const u = torusParticleMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uConverge) u.uConverge.value = converge;
      if (u.uGlitch) u.uGlitch.value = store.glitchActive ? 1.0 : 0.0;
      if (u.uPixelRatio) u.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.75);
    }

    const px = store.isMobile ? 0 : store.pointerParallax.x;
    const py = store.isMobile ? 0 : store.pointerParallax.y;

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.16 + store.scrollProgress * 2.2;
      outerRingRef.current.rotation.y = px * 0.18 + Math.sin(t * 0.3) * 0.12;
      outerRingRef.current.rotation.x = -py * 0.12;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.x = Math.PI * 0.12 + py * 0.16 + Math.sin(t * 0.42) * 0.16;
      midRingRef.current.rotation.z = -t * 0.24 - store.scrollProgress * 2.8;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = t * 0.36 - px * 0.22;
      innerRingRef.current.rotation.x = Math.cos(t * 0.35) * 0.14;
    }
    if (emblemRef.current) {
      const visible = store.scrollProgress > 0.72;
      emblemRef.current.visible = visible;
      if (visible) {
        emblemRef.current.position.y = 4.9 + Math.sin(t * 1.1) * 0.1;
        emblemRef.current.rotation.y = Math.sin(t * 0.45) * 0.12;
      }
    }
  });

  return (
    <group name="Sovereign_Sanctum_Throne">
      {/* Perfectly Symmetrical Floor Rim Glow & Atmospheric Light Rig */}
      <pointLight position={[-3.2, 3.8, -12.0]} intensity={11} distance={14} decay={2} color="#C7B484" />
      <pointLight position={[3.2, 3.8, -12.0]} intensity={11} distance={14} decay={2} color="#C7B484" />
      <pointLight position={[0, 3.4, -15.5]} intensity={14} distance={15} decay={2} color="#1FB85A" />

      {/* Centered Symmetrical Parallax Astrolabe Rings + Swirling Particle Torus */}
      <group name="Throne_Astrolabe_Halo" position={[0, 4.55, -13.6]}>
        <mesh ref={outerRingRef} material={pbr.hairlineGold}>
          <torusGeometry args={[4.4, 0.015, 8, 64]} />
        </mesh>
        <mesh ref={midRingRef} material={pbr.hairlineGold}>
          <torusGeometry args={[3.9, 0.012, 8, 56]} />
        </mesh>
        <mesh ref={innerRingRef} material={pbr.emeraldAura}>
          <torusGeometry args={[3.45, 0.009, 6, 48]} />
        </mesh>

        <points
          name="Protocol_Particle_Torus"
          geometry={pbr.torusParticleGeo}
          material={pbr.torusParticleMat}
        />
      </group>

      {/* Finale S Crest — strictly revealed only on Chapter 07 Finale convergence */}
      <group ref={emblemRef} visible={false} name="Emblem_Sinverse_S" position={[0, 4.9, -12.6]} scale={0.85}>
        <mesh material={pbr.hairlineGold}>
          <torusGeometry args={[1.05, 0.032, 12, 36]} />
        </mesh>
        {emblemTexture && (
          <mesh position={[0, 0, 0.02]}>
            <circleGeometry args={[0.96, 36]} />
            <meshBasicMaterial map={emblemTexture} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  );
}
