'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TierCapabilities } from '@/lib/world/quality';
import { useWorldStore } from '@/lib/world/store';
import {
  createMultiverseFilamentMaterial,
  createTimelineStrandMaterial,
} from './proceduralMaterials';

interface StrandConfig {
  geo: THREE.TubeGeometry;
  curve: THREE.CatmullRomCurve3;
  isIncursion: boolean;
}

/**
 * Perfectly symmetrical 3D Multiverse Timeline Rivers, Branching Plasma Tendrils,
 * and Reality Incursion Collision Streams weaving symmetrically across the hall.
 */
export function MultiverseTimelines3D({ caps }: { caps: TierCapabilities }) {
  const groupRef = useRef<THREE.Group>(null);
  const shaderRefs = useRef<{
    filamentMat: THREE.ShaderMaterial | null;
    cyanMat: THREE.ShaderMaterial | null;
    crimsonMat: THREE.ShaderMaterial | null;
    sparkMat: THREE.ShaderMaterial | null;
  }>({ filamentMat: null, cyanMat: null, crimsonMat: null, sparkMat: null });

  const resources = useMemo(() => {
    const filamentGeo = new THREE.PlaneGeometry(34, 17, 1, 1);
    const filamentMat = createMultiverseFilamentMaterial();
    const cyanMat = createTimelineStrandMaterial(false);
    const crimsonMat = createTimelineStrandMaterial(true);

    const strands: StrandConfig[] = [];

    // 6 strictly symmetrical left/right mirrored pairs of Multiverse Timeline & Incursion arcs (12 splines)
    for (const side of [-1, 1] as const) {
      // 1. Primary braided cyan-emerald timeline stream curving gracefully outward
      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 4.45, -17.5),
        new THREE.Vector3(side * 1.9, 4.65, -15.2),
        new THREE.Vector3(side * 4.4, 4.15, -12.4),
        new THREE.Vector3(side * 7.2, 4.95, -9.2),
        new THREE.Vector3(side * 10.6, 4.35, -6.4),
      ]);
      strands.push({
        geo: new THREE.TubeGeometry(mainCurve, 36, 0.028, 6, false),
        curve: mainCurve,
        isIncursion: false,
      });

      // 2. Upper ascending dendritic branch timeline
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.9, 4.6, -16.8),
        new THREE.Vector3(side * 2.8, 5.5, -14.2),
        new THREE.Vector3(side * 5.6, 6.45, -11.4),
        new THREE.Vector3(side * 8.8, 7.6, -8.8),
      ]);
      strands.push({
        geo: new THREE.TubeGeometry(upperCurve, 28, 0.018, 5, false),
        curve: upperCurve,
        isIncursion: false,
      });

      // 3. Lower descending horizon branch timeline
      const lowerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.1, 4.25, -16.6),
        new THREE.Vector3(side * 3.1, 3.25, -13.8),
        new THREE.Vector3(side * 6.0, 2.35, -10.8),
        new THREE.Vector3(side * 9.2, 1.55, -7.8),
      ]);
      strands.push({
        geo: new THREE.TubeGeometry(lowerCurve, 28, 0.018, 5, false),
        curve: lowerCurve,
        isIncursion: false,
      });

      // 4. Secondary braided harmonic strand crossing main timeline (creates multiverse weave look)
      const weaveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 4.45, -17.2),
        new THREE.Vector3(side * 2.2, 3.85, -14.6),
        new THREE.Vector3(side * 4.9, 4.85, -11.9),
        new THREE.Vector3(side * 7.8, 3.95, -8.9),
        new THREE.Vector3(side * 11.0, 5.15, -5.8),
      ]);
      strands.push({
        geo: new THREE.TubeGeometry(weaveCurve, 32, 0.016, 5, false),
        curve: weaveCurve,
        isIncursion: false,
      });

      // 5. Overhead Null Engine crimson/gold Incursion fracture arc converging from top rift
      const incursionUpper = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.4, 7.8, -16.5),
        new THREE.Vector3(side * 2.5, 6.1, -14.0),
        new THREE.Vector3(side * 4.7, 4.7, -12.0),
        new THREE.Vector3(side * 7.4, 5.4, -9.6),
      ]);
      strands.push({
        geo: new THREE.TubeGeometry(incursionUpper, 26, 0.016, 5, false),
        curve: incursionUpper,
        isIncursion: true,
      });

      // 6. Crossing secondary incursion spark filament
      const incursionCross = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.4, 3.6, -15.5),
        new THREE.Vector3(side * 3.6, 4.9, -12.8),
        new THREE.Vector3(side * 6.4, 3.5, -10.2),
        new THREE.Vector3(side * 9.5, 4.2, -7.4),
      ]);
      strands.push({
        geo: new THREE.TubeGeometry(incursionCross, 24, 0.013, 5, false),
        curve: incursionCross,
        isIncursion: true,
      });
    }

    // Streaming energy sparks riding directly along all 12 symmetrical spline curves
    const perStrand = caps.tier === 'cinematic' ? 54 : 28;
    const totalSparks = strands.length * perStrand;
    const sparkPos = new Float32Array(totalSparks * 3);
    const sparkMix = new Float32Array(totalSparks);
    const sparkPhase = new Float32Array(totalSparks);

    let idx = 0;
    const tmp = new THREE.Vector3();
    for (let sIdx = 0; sIdx < strands.length; sIdx++) {
      const strand = strands[sIdx]!;
      for (let k = 0; k < perStrand; k++) {
        const u = (k + (sIdx % 3) * 0.27) / perStrand;
        strand.curve.getPointAt(u % 1, tmp);
        sparkPos[idx * 3] = tmp.x;
        sparkPos[idx * 3 + 1] = tmp.y + Math.sin(u * 14 + sIdx) * 0.08;
        sparkPos[idx * 3 + 2] = tmp.z;
        sparkMix[idx] = strand.isIncursion ? 1.0 : (k % 4 === 0 ? 0.6 : 0.0);
        sparkPhase[idx] = u + sIdx * 0.13;
        idx++;
      }
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('aMix', new THREE.BufferAttribute(sparkMix, 1));
    sparkGeo.setAttribute('aPhase', new THREE.BufferAttribute(sparkPhase, 1));

    const sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uVelocity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aMix;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uVelocity;
        varying float vMix;
        varying float vAlpha;
        void main() {
          vec3 pos = position;
          pos.y += sin(uTime * 1.8 + aPhase * 12.0) * (0.09 + uVelocity * 0.25);
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = clamp((2.8 + 2.2 * sin(uTime * 3.0 + aPhase * 20.0)) * uPixelRatio * (12.0 / max(-mv.z, 1.0)), 1.5, 9.5);
          vMix = aMix;
          vAlpha = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * 3.4 + aPhase * 18.0), 2.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vMix;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.05, d);
          vec3 cyan = vec3(0.45, 0.96, 0.88);
          vec3 gold = vec3(0.86, 0.76, 0.52);
          vec3 crimson = vec3(0.88, 0.12, 0.26);
          vec3 col = mix(cyan, gold, step(0.5, vMix) * (1.0 - step(0.8, vMix)));
          col = mix(col, crimson, step(0.8, vMix));
          gl_FragColor = vec4(col, glow * vAlpha * 0.85);
        }
      `,
    });

    return {
      filamentGeo,
      filamentMat,
      cyanMat,
      crimsonMat,
      strands,
      sparkGeo,
      sparkMat,
    };
  }, [caps.tier]);

  useEffect(() => {
    return () => {
      resources.filamentGeo.dispose();
      resources.filamentMat.dispose();
      resources.cyanMat.dispose();
      resources.crimsonMat.dispose();
      for (const s of resources.strands) {
        s.geo.dispose();
      }
      resources.sparkGeo.dispose();
      resources.sparkMat.dispose();
    };
  }, [resources]);

  useEffect(() => {
    const refs = shaderRefs.current;
    refs.filamentMat = resources.filamentMat;
    refs.cyanMat = resources.cyanMat;
    refs.crimsonMat = resources.crimsonMat;
    refs.sparkMat = resources.sparkMat;
    return () => {
      refs.filamentMat = null;
      refs.cyanMat = null;
      refs.crimsonMat = null;
      refs.sparkMat = null;
    };
  }, [resources]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const store = useWorldStore.getState();
    const p = store.scrollProgress;
    const vel = Math.abs(store.scrollVelocity);
    const fracture = Math.sin(THREE.MathUtils.clamp((p - 0.06) / 0.36, 0, 1) * Math.PI);
    const glitch = store.glitchActive ? 1.0 : 0.0;

    const { filamentMat, cyanMat, crimsonMat, sparkMat } = shaderRefs.current;
    if (filamentMat) {
      const u = filamentMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uProgress) u.uProgress.value = p;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uGlitch) u.uGlitch.value = glitch;
      if (u.uMouse && u.uMouse.value instanceof THREE.Vector2) {
        u.uMouse.value.lerp(new THREE.Vector2(store.pointerParallax.x, store.pointerParallax.y), 0.08);
      }
    }
    if (cyanMat) {
      const u = cyanMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uBranchSpread) u.uBranchSpread.value = fracture;
      if (u.uVelocity) u.uVelocity.value = vel;
    }
    if (crimsonMat) {
      const u = crimsonMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uBranchSpread) u.uBranchSpread.value = fracture;
      if (u.uVelocity) u.uVelocity.value = vel;
    }
    if (sparkMat) {
      const u = sparkMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uPixelRatio) u.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.75);
    }

    if (groupRef.current) {
      const breath = 1 + fracture * 0.12 + vel * 0.04;
      groupRef.current.scale.set(breath, 1 + fracture * 0.08, 1);
      if (!store.isMobile) {
        groupRef.current.position.x = THREE.MathUtils.lerp(
          groupRef.current.position.x,
          -store.pointerParallax.x * 0.35,
          0.08,
        );
      }
    }
  });

  return (
    <group ref={groupRef} name="Multiverse_Timelines_System">
      {/* Symmetrical Cosmic Branching Dendritic Plasma Shader Plane */}
      <mesh
        name="Multiverse_Dendritic_Filaments"
        position={[0, 4.65, -17.4]}
        geometry={resources.filamentGeo}
        material={resources.filamentMat}
      />

      {/* 12 Symmetrical Curved 3D Timeline & Incursion Tubes */}
      {resources.strands.map((strand, i) => (
        <mesh
          key={i}
          geometry={strand.geo}
          material={strand.isIncursion ? resources.crimsonMat : resources.cyanMat}
        />
      ))}

      {/* Flowing Energy Sparks Along Timelines */}
      <points
        name="Multiverse_Timeline_Sparks"
        geometry={resources.sparkGeo}
        material={resources.sparkMat}
      />
    </group>
  );
}

