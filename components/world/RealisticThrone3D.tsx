'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TierCapabilities } from '@/lib/world/quality';
import { useWorldStore } from '@/lib/world/store';
import {
  createBrushedBrassTextures,
  createHexEmeraldTexture,
  createLancetArchShape,
  createObsidianMarbleTextures,
  createParticleTorusMaterial,
} from './proceduralMaterials';

interface RealisticThrone3DProps {
  caps: TierCapabilities;
  sandstoneMaterial: THREE.MeshStandardMaterial;
  emblemTexture: THREE.Texture | null;
}

export function RealisticThrone3D({
  caps,
  sandstoneMaterial,
  emblemTexture,
}: RealisticThrone3DProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const midRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const emblemRef = useRef<THREE.Group>(null);
  const crystalCoreRef = useRef<THREE.Mesh>(null);
  const particleTorusRef = useRef<THREE.Points>(null);
  const matRefs = useRef<{
    torusParticleMat: THREE.ShaderMaterial | null;
    emeraldPrism: THREE.MeshPhysicalMaterial | null;
  }>({ torusParticleMat: null, emeraldPrism: null });

  const pbr = useMemo(() => {
    const obsidianTex = createObsidianMarbleTextures();
    const brassTex = createBrushedBrassTextures();
    const hexEmeraldTex = createHexEmeraldTexture();

    const obsidianMarble = new THREE.MeshPhysicalMaterial({
      map: obsidianTex.map,
      roughnessMap: obsidianTex.roughnessMap,
      normalMap: obsidianTex.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: new THREE.Color('#0c1713'),
      metalness: 0.32,
      roughness: 0.24,
      clearcoat: 0.75,
      clearcoatRoughness: 0.16,
    });

    const brushedBrass = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C7B484'),
      metalness: 0.96,
      roughness: 0.26,
      roughnessMap: brassTex.roughnessMap,
      bumpMap: brassTex.bumpMap,
      bumpScale: 0.015,
    });

    const velvetCushion = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#091b14'),
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.95,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color('#1FB85A'),
    });

    const emeraldPrism = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#11894b'),
      emissive: new THREE.Color('#1FB85A'),
      emissiveIntensity: 0.45,
      map: hexEmeraldTex,
      transmission: 0.9,
      thickness: 0.65,
      ior: 1.6,
      iridescence: 1.0,
      iridescenceIOR: 1.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      roughness: 0.08,
      metalness: 0.06,
      attenuationColor: new THREE.Color('#0E7A45'),
      attenuationDistance: 1.4,
    });

    const emissiveStrip = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1FB85A'),
      emissive: new THREE.Color('#1FB85A'),
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });

    // Sculpted pointed cathedral throne backrest frame (with arched gothic relief)
    const archOuter = createLancetArchShape(1.92, 3.35);
    const archCutout = createLancetArchShape(1.16, 2.68);
    archOuter.holes.push(archCutout);
    const backrestArchGeo = new THREE.ExtrudeGeometry(archOuter, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    backrestArchGeo.translate(0, 0, -0.11);

    // Emerald crystal core fitted directly inside the carved arch lancet opening
    const crystalShape = createLancetArchShape(1.1, 2.6);
    const crystalCoreGeo = new THREE.ExtrudeGeometry(crystalShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    crystalCoreGeo.translate(0, 0.02, -0.04);

    // Sculpted bevelled vacant velvet seat cushion
    const cushionShape = new THREE.Shape();
    cushionShape.moveTo(-0.74, -0.48);
    cushionShape.lineTo(0.74, -0.48);
    cushionShape.quadraticCurveTo(0.84, 0, 0.72, 0.5);
    cushionShape.lineTo(-0.72, 0.5);
    cushionShape.quadraticCurveTo(-0.84, 0, -0.74, -0.48);
    const cushionGeo = new THREE.ExtrudeGeometry(cushionShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    cushionGeo.rotateX(Math.PI / 2);

    // Cantilever curved scrolled armrests via TubeGeometry
    const makeArmrestGeo = (side: -1 | 1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.88, 0.36, -0.42),
        new THREE.Vector3(side * 0.94, 0.82, -0.18),
        new THREE.Vector3(side * 0.98, 0.86, 0.42),
        new THREE.Vector3(side * 0.92, 0.72, 0.78),
        new THREE.Vector3(side * 0.88, 0.22, 0.68),
      ]);
      return new THREE.TubeGeometry(curve, 24, 0.075, 10, false);
    };
    const armLeftGeo = makeArmrestGeo(-1);
    const armRightGeo = makeArmrestGeo(1);

    // Sculpted sidespire finials via LatheGeometry
    const spirePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.14, 0.04),
      new THREE.Vector2(0.11, 0.45),
      new THREE.Vector2(0.15, 0.62),
      new THREE.Vector2(0.08, 1.35),
      new THREE.Vector2(0.11, 1.48),
      new THREE.Vector2(0.025, 2.25),
      new THREE.Vector2(0.0, 2.38),
    ];
    const spireGeo = new THREE.LatheGeometry(spirePoints, 8);

    // Particle Torus sculpture orbiting the crest
    const pCount = caps.tier === 'cinematic' ? 900 : 450;
    const pPos = new Float32Array(pCount * 3);
    const pSeed = new Float32Array(pCount);
    const pPhase = new Float32Array(pCount);
    let seed = 8803;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const majorR = 2.05;
    const minorR = 0.36;
    for (let i = 0; i < pCount; i++) {
      const u = rnd() * Math.PI * 2;
      const v = rnd() * Math.PI * 2;
      const rad = majorR + minorR * Math.cos(v) * (0.65 + rnd() * 0.7);
      pPos[i * 3] = rad * Math.cos(u);
      pPos[i * 3 + 1] = rad * Math.sin(u) * 0.85;
      pPos[i * 3 + 2] = minorR * Math.sin(v) * 1.4;
      pSeed[i] = rnd();
      pPhase[i] = u;
    }
    const torusParticleGeo = new THREE.BufferGeometry();
    torusParticleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    torusParticleGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
    torusParticleGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1));
    const torusParticleMat = createParticleTorusMaterial();

    return {
      obsidianTex,
      brassTex,
      hexEmeraldTex,
      obsidianMarble,
      brushedBrass,
      velvetCushion,
      emeraldPrism,
      emissiveStrip,
      backrestArchGeo,
      crystalCoreGeo,
      cushionGeo,
      armLeftGeo,
      armRightGeo,
      spireGeo,
      torusParticleGeo,
      torusParticleMat,
    };
  }, [caps.tier]);

  useEffect(() => {
    return () => {
      pbr.obsidianTex.dispose();
      pbr.brassTex.dispose();
      pbr.hexEmeraldTex.dispose();
      pbr.obsidianMarble.dispose();
      pbr.brushedBrass.dispose();
      pbr.velvetCushion.dispose();
      pbr.emeraldPrism.dispose();
      pbr.emissiveStrip.dispose();
      pbr.backrestArchGeo.dispose();
      pbr.crystalCoreGeo.dispose();
      pbr.cushionGeo.dispose();
      pbr.armLeftGeo.dispose();
      pbr.armRightGeo.dispose();
      pbr.spireGeo.dispose();
      pbr.torusParticleGeo.dispose();
      pbr.torusParticleMat.dispose();
    };
  }, [pbr]);

  useEffect(() => {
    const refs = matRefs.current;
    refs.torusParticleMat = pbr.torusParticleMat;
    refs.emeraldPrism = pbr.emeraldPrism;
    return () => {
      refs.torusParticleMat = null;
      refs.emeraldPrism = null;
    };
  }, [pbr]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const store = useWorldStore.getState();
    const vel = Math.abs(store.scrollVelocity);
    const converge = THREE.MathUtils.smoothstep(store.scrollProgress, 0.82, 1.0);

    // Update particle torus shader uniforms safely
    const { torusParticleMat, emeraldPrism } = matRefs.current;
    if (torusParticleMat) {
      const u = torusParticleMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uConverge) u.uConverge.value = converge;
      if (u.uGlitch) u.uGlitch.value = store.glitchActive ? 1.0 : 0.0;
      if (u.uPixelRatio) u.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.75);
    }

    // Subtle crystal breathing glow
    if (emeraldPrism) {
      emeraldPrism.emissiveIntensity =
        0.42 + Math.sin(t * 1.4) * 0.1 + vel * 0.45 + (store.glitchActive ? 0.55 : 0);
    }

    // Kinetic astrolabe gimbal rings
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.22 + store.scrollProgress * 2.4;
      outerRingRef.current.rotation.y = Math.sin(t * 0.35) * 0.25;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.x = Math.PI * 0.16 + Math.sin(t * 0.48) * 0.22;
      midRingRef.current.rotation.z = -t * 0.31 - store.scrollProgress * 3.1;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = t * 0.52;
      innerRingRef.current.rotation.x = Math.cos(t * 0.41) * 0.18;
    }
    if (emblemRef.current) {
      emblemRef.current.position.y = 5.12 + Math.sin(t * 1.15) * 0.12;
      emblemRef.current.rotation.y = Math.sin(t * 0.45) * 0.11;
    }
  });

  return (
    <group name="Sovereign_Sanctum_Throne">
      {/* Stepped 3-Tier Octagonal Obsidian Marble & Brass Filigree Dais (Strictly Vacant) */}
      <group name="Throne_Pedestal" position={[0, 0, -13.2]}>
        <mesh position={[0, 0.21, 0]} material={pbr.obsidianMarble} receiveShadow={caps.shadows} castShadow={caps.shadows}>
          <cylinderGeometry args={[3.75, 4.3, 0.42, 8]} />
        </mesh>
        <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={pbr.brushedBrass}>
          <torusGeometry args={[3.76, 0.045, 8, 8]} />
        </mesh>
        {/* Emerald circuit perimeter step glow */}
        <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={pbr.emissiveStrip}>
          <torusGeometry args={[3.45, 0.022, 6, 8]} />
        </mesh>

        <mesh position={[0, 0.61, -0.22]} material={pbr.obsidianMarble} receiveShadow={caps.shadows} castShadow={caps.shadows}>
          <cylinderGeometry args={[2.68, 3.08, 0.38, 8]} />
        </mesh>
        <mesh position={[0, 0.82, -0.22]} rotation={[Math.PI / 2, 0, Math.PI / 8]} material={pbr.brushedBrass}>
          <torusGeometry args={[2.68, 0.04, 8, 8]} />
        </mesh>

        <mesh position={[0, 0.92, -0.45]} material={pbr.obsidianMarble} receiveShadow={caps.shadows}>
          <cylinderGeometry args={[1.72, 1.98, 0.24, 8]} />
        </mesh>

        {/* Focused Throne Accent Pool Light */}
        <pointLight position={[0, 2.9, 1.1]} intensity={14} distance={9} decay={2} color="#C7B484" />
        <pointLight position={[0, 2.5, -1.0]} intensity={10} distance={7} decay={2} color="#1FB85A" />

        {/* Empty Carved Sovereign Throne Architecture (NEVER occupant, mask, armour, cloak) */}
        <group name="Throne_Backrest_Empty" position={[0, 1.04, -0.62]}>
          {/* Carved Seat Plinth & Sculpted Front Apron */}
          <mesh position={[0, 0.24, 0.26]} material={pbr.obsidianMarble} castShadow={caps.shadows}>
            <boxGeometry args={[1.56, 0.48, 1.12]} />
          </mesh>
          <mesh position={[0, 0.24, 0.84]} material={pbr.brushedBrass}>
            <boxGeometry args={[1.22, 0.28, 0.04]} />
          </mesh>

          {/* Vacant Dark-Emerald Velvet Seat Cushion */}
          <mesh position={[0, 0.59, 0.28]} geometry={pbr.cushionGeo} material={pbr.velvetCushion} castShadow={caps.shadows} />

          {/* Twin Cantilever Brushed-Bronze Scrolled Armrests + Emerald Circuit Rails */}
          <mesh geometry={pbr.armLeftGeo} material={pbr.brushedBrass} castShadow={caps.shadows} />
          <mesh geometry={pbr.armRightGeo} material={pbr.brushedBrass} castShadow={caps.shadows} />
          {([-0.96, 0.96] as const).map((x) => (
            <mesh key={x} position={[x, 0.84, 0.14]} material={pbr.emissiveStrip}>
              <boxGeometry args={[0.04, 0.025, 0.62]} />
            </mesh>
          ))}

          {/* Towering Pointed Lancet Cathedral Backrest + Carved Sandstone Buttresses */}
          <mesh position={[0, 0.52, -0.32]} geometry={pbr.backrestArchGeo} material={pbr.obsidianMarble} castShadow={caps.shadows} />
          <mesh position={[0, 0.52, -0.42]} scale={[1.04, 1.02, 0.8]} geometry={pbr.backrestArchGeo} material={sandstoneMaterial} />

          {/* Faceted Iridescent Emerald Crystal Lancet Window Core */}
          <mesh ref={crystalCoreRef} position={[0, 0.52, -0.3]} geometry={pbr.crystalCoreGeo} material={pbr.emeraldPrism} />

          {/* Brass Lancet Mullion Tracery + Rose Halo */}
          <mesh position={[0, 2.24, -0.22]} material={pbr.brushedBrass}>
            <torusGeometry args={[0.42, 0.036, 10, 28]} />
          </mesh>
          <mesh position={[0, 2.24, -0.22]} rotation={[0, 0, Math.PI / 4]} material={pbr.brushedBrass}>
            <torusGeometry args={[0.26, 0.024, 6, 4]} />
          </mesh>
          <mesh position={[0, 1.65, -0.22]} material={pbr.brushedBrass}>
            <boxGeometry args={[0.055, 2.25, 0.055]} />
          </mesh>

          {/* Flanking Carved Obelisk Spires & Finials */}
          {([-1.08, 1.08] as const).map((x) => (
            <mesh key={x} position={[x, 0.48, -0.3]} geometry={pbr.spireGeo} material={pbr.brushedBrass} castShadow={caps.shadows} />
          ))}

          {/* Sovereign Crown Apex Ornament */}
          <mesh position={[0, 3.92, -0.3]} rotation={[0, 0, Math.PI / 4]} material={pbr.brushedBrass} castShadow={caps.shadows}>
            <octahedronGeometry args={[0.34, 0]} />
          </mesh>
        </group>
      </group>

      {/* Orbiting Brass Astrolabe Rings, Swirling Particle Torus & Floating S Emblem */}
      <group name="Throne_Astrolabe_Halo" position={[0, 4.95, -13.1]}>
        <mesh ref={outerRingRef} material={pbr.brushedBrass}>
          <torusGeometry args={[2.05, 0.03, 10, 48]} />
        </mesh>
        <mesh ref={midRingRef} material={pbr.brushedBrass}>
          <torusGeometry args={[1.62, 0.024, 10, 40]} />
        </mesh>
        <mesh ref={innerRingRef} material={pbr.emissiveStrip}>
          <torusGeometry args={[1.28, 0.015, 8, 36]} />
        </mesh>

        {/* Swirling Particle Torus Sculpture */}
        <points ref={particleTorusRef} name="Protocol_Particle_Torus" geometry={pbr.torusParticleGeo} material={pbr.torusParticleMat} />
      </group>

      {/* Floating Official Brand S Emblem */}
      <group ref={emblemRef} name="Emblem_Sinverse_S" position={[0, 5.12, -12.55]}>
        <mesh material={pbr.brushedBrass}>
          <torusGeometry args={[1.05, 0.048, 12, 36]} />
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
