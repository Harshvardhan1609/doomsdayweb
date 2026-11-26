'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { computeTierCaps } from '@/lib/world/quality';
import { useWorldStore } from '@/lib/world/store';
import {
  createDustPointsMaterial,
  createGodRayMaterial,
  createLancetArchShape,
  createSandstoneNormalTexture,
} from './proceduralMaterials';
import { HallChapters3D } from './HallChapters3D';
import { CityMapTapestry3D } from './CityMapTapestry3D';
import { PORTAL_ARC_POSITIONS } from './ZonePortalRoom3D';

export function HallOfTheLastProtocol() {
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const isMobile = useWorldStore((s) => s.isMobile);
  const caps = useMemo(() => computeTierCaps(resolvedTier, isMobile), [resolvedTier, isMobile]);

  const emblemGroupRef = useRef<THREE.Group>(null);
  const columnsRef = useRef<THREE.InstancedMesh>(null);
  const jaaliRef = useRef<THREE.InstancedMesh>(null);
  const shaderRefs = useRef<{
    godRayMat: THREE.ShaderMaterial | null;
    dustMat: THREE.ShaderMaterial | null;
  }>({ godRayMat: null, dustMat: null });

  const [emblemTexture, setEmblemTexture] = useState<THREE.Texture | null>(null);

  // Load crisp brand S monogram texture onto floating throne emblem without CORS hotlinking
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      '/brand/s-monogram.jpg',
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setEmblemTexture(tex);
      },
      undefined,
      () => {
        // Fail silently; steel & emerald medallion bezel still renders
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      emblemTexture?.dispose();
    };
  }, [emblemTexture]);

  // Procedural geometries & materials (disposed cleanly on unmount)
  const resources = useMemo(() => {
    const sandstoneNormal = createSandstoneNormalTexture();

    const emeraldGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0E7A45'),
      emissive: new THREE.Color('#1FB85A'),
      emissiveIntensity: 0.28,
      transmission: 0.9,
      thickness: 0.6,
      ior: 1.57,
      attenuationColor: new THREE.Color('#0E7A45'),
      attenuationDistance: 1.6,
      roughness: 0.12,
      metalness: 0.05,
    });

    const steelMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C7B484'),
      metalness: 1,
      roughness: 0.25,
    });

    const sandstoneMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9C6B45'),
      roughness: 0.85,
      metalness: 0.08,
      normalMap: sandstoneNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
    });

    const obsidianDaisMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#030806'),
      roughness: 0.18,
      metalness: 0.45,
    });

    const lancetShape = createLancetArchShape(2.1, 7.6);
    const lancetGeometry = new THREE.ShapeGeometry(lancetShape, 18);

    const frameOuter = createLancetArchShape(2.4, 8.0);
    const frameHole = createLancetArchShape(2.04, 7.45);
    frameOuter.holes.push(frameHole);
    const lancetFrameGeo = new THREE.ExtrudeGeometry(frameOuter, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });

    const columnGeo = new THREE.CylinderGeometry(0.42, 0.5, 11.2, 12);
    const jaaliGeo = new THREE.BoxGeometry(0.18, 4.4, 1.8);
    const godRayMat = createGodRayMaterial();
    const dustMat = createDustPointsMaterial();

    return {
      sandstoneNormal,
      emeraldGlass,
      steelMaterial,
      sandstoneMaterial,
      obsidianDaisMaterial,
      lancetGeometry,
      lancetFrameGeo,
      columnGeo,
      jaaliGeo,
      godRayMat,
      dustMat,
    };
  }, []);

  // Dust geometry rebuilt only when dustCount changes across tiers
  const dustGeo = useMemo(() => {
    const count = Math.max(caps.dustCount, 1);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const scales = new Float32Array(count);

    let s = 9001;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 18;
      positions[i * 3 + 1] = rand() * 11 + 0.5;
      positions[i * 3 + 2] = -rand() * 24 + 4;
      seeds[i] = rand();
      scales[i] = 0.8 + rand() * 1.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    return geo;
  }, [caps.dustCount]);

  // Explicit disposal on unmount so route navigation leaks 0 geometries/materials/textures
  useEffect(() => {
    return () => {
      resources.sandstoneNormal.dispose();
      resources.emeraldGlass.dispose();
      resources.steelMaterial.dispose();
      resources.sandstoneMaterial.dispose();
      resources.obsidianDaisMaterial.dispose();
      resources.lancetGeometry.dispose();
      resources.lancetFrameGeo.dispose();
      resources.columnGeo.dispose();
      resources.jaaliGeo.dispose();
      resources.godRayMat.dispose();
      resources.dustMat.dispose();
    };
  }, [resources]);

  useEffect(() => {
    return () => {
      dustGeo.dispose();
    };
  }, [dustGeo]);

  // Bind shader refs for mutation-free React Compiler compliance inside useFrame
  useEffect(() => {
    const refs = shaderRefs.current;
    refs.godRayMat = resources.godRayMat;
    refs.dustMat = resources.dustMat;
    return () => {
      refs.godRayMat = null;
      refs.dustMat = null;
    };
  }, [resources]);

  // Populate instanced sandstone columns and Rajput jaali screens
  useEffect(() => {
    const cols = columnsRef.current;
    if (cols) {
      const dummy = new THREE.Object3D();
      const zPositions = [2, -2.5, -7, -11.5, -16];
      let idx = 0;
      for (const z of zPositions) {
        for (const x of [-6.8, 6.8]) {
          dummy.position.set(x, 5.6, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          cols.setMatrixAt(idx++, dummy.matrix);
        }
      }
      cols.instanceMatrix.needsUpdate = true;
    }

    const jaalis = jaaliRef.current;
    if (jaalis) {
      const dummy = new THREE.Object3D();
      const zPositions = [0, -4.7, -9.2, -13.8];
      let idx = 0;
      for (const z of zPositions) {
        for (const x of [-8.4, 8.4]) {
          dummy.position.set(x, 4.6, z);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          jaalis.setMatrixAt(idx++, dummy.matrix);
        }
      }
      jaalis.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Deterministic CatmullRom camera spline + lookAt spline (0.0 -> 1.0 across Chapters 01-07)
  const { cameraCurve, lookCurve } = useMemo(() => {
    const camPts = [
      new THREE.Vector3(0, 2.7, 11.4),   // 01 #throne start
      new THREE.Vector3(0, 2.8, 3.6),    // 01 #throne dolly
      new THREE.Vector3(0.4, 5.4, -7.2), // 02 #fracture lift through windows
      new THREE.Vector3(1.2, 6.2, -16.8),// 02 #fracture shards vista
      new THREE.Vector3(0, 4.9, -20.5),  // 03 #worlds 6 districts half-ring
      new THREE.Vector3(-4.2, 4.3, -23.0),// 04 #zones arc sweep left
      new THREE.Vector3(4.2, 4.3, -23.0), // 04 #zones arc sweep right
      new THREE.Vector3(-1.4, 3.6, -15.6),// 05 #passes sanctuary
      new THREE.Vector3(1.2, 4.0, -7.8),  // 06 #community tapestry view
      new THREE.Vector3(0, 4.5, -7.2),    // 07 #finale convergence on S emblem
    ];
    const lookPts = [
      new THREE.Vector3(0, 2.9, -12.8),  // throne
      new THREE.Vector3(0, 3.5, -13.0),  // throne + S
      new THREE.Vector3(0, 4.9, -16.5),  // lancet arch lift
      new THREE.Vector3(0, 4.2, -23.0),  // shards
      new THREE.Vector3(0, 4.2, -27.5),  // six districts core
      new THREE.Vector3(-4.4, 4.2, -27.5),// left portals
      new THREE.Vector3(4.4, 4.2, -27.5), // right portals
      new THREE.Vector3(0, 3.6, -13.2),   // throne & passes
      new THREE.Vector3(5.0, 4.0, -11.4), // city-map tapestry
      new THREE.Vector3(0, 4.9, -12.6),   // converging S emblem
    ];
    return {
      cameraCurve: new THREE.CatmullRomCurve3(camPts, false, 'catmullrom', 0.45),
      lookCurve: new THREE.CatmullRomCurve3(lookPts, false, 'catmullrom', 0.45),
    };
  }, []);

  const targetCamPosRef = useRef(new THREE.Vector3());
  const lookTargetRef = useRef(new THREE.Vector3(0, 3.2, -12.5));

  useFrame((state, delta) => {
    const targetCamPos = targetCamPosRef.current;
    const lookTarget = lookTargetRef.current;
    const store = useWorldStore.getState();
    const elapsed = state.clock.elapsedTime;
    const glitchVal = store.glitchActive ? 1.0 : 0.0;

    const { godRayMat, dustMat } = shaderRefs.current;
    if (godRayMat) {
      if (godRayMat.uniforms.uTime) godRayMat.uniforms.uTime.value = elapsed;
      if (godRayMat.uniforms.uGlitch) godRayMat.uniforms.uGlitch.value = glitchVal;
    }
    if (dustMat) {
      if (dustMat.uniforms.uTime) dustMat.uniforms.uTime.value = elapsed;
      if (dustMat.uniforms.uPixelRatio) {
        dustMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      }
      if (dustMat.uniforms.uGlitch) dustMat.uniforms.uGlitch.value = glitchVal;
    }

    // Gentle hover on the floating S emblem above the empty throne
    if (emblemGroupRef.current) {
      emblemGroupRef.current.position.y = 4.9 + Math.sin(elapsed * 1.1) * 0.14;
      emblemGroupRef.current.rotation.y = Math.sin(elapsed * 0.45) * 0.09;
    }

    // Never move camera while user is typing in a form field
    const activeTag = typeof document !== 'undefined' ? document.activeElement?.tagName : undefined;
    const isTypingInForm = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

    if (!isTypingInForm) {
      const p = THREE.MathUtils.clamp(store.scrollProgress, 0, 1);

      if (store.portalTravelTarget && PORTAL_ARC_POSITIONS[store.portalTravelTarget]) {
        const portalPos = PORTAL_ARC_POSITIONS[store.portalTravelTarget];
        targetCamPos.set(portalPos[0] * 0.85, portalPos[1], portalPos[2] + 3.2);
        lookTarget.set(portalPos[0], portalPos[1], portalPos[2]);
      } else {
        cameraCurve.getPointAt(p, targetCamPos);
        lookCurve.getPointAt(p, lookTarget);

        // Gentle initial architectural drift only at top of page when intro wasn't skipped
        if (p < 0.02 && !store.introSkipped) {
          targetCamPos.z += Math.max(0, 1 - elapsed * 0.35) * 1.4;
        }
        // Subtle cursor parallax in Worlds chapter on desktop
        if (!store.isMobile && store.activeChapter === 'worlds') {
          targetCamPos.x += store.pointerParallax.x * 0.65;
          targetCamPos.y += store.pointerParallax.y * 0.25;
        }
      }

      const damp = 1 - Math.exp(-delta * 6.5);
      const camPos = state.camera.position;
      camPos.set(
        THREE.MathUtils.lerp(camPos.x, targetCamPos.x, damp),
        THREE.MathUtils.lerp(camPos.y, targetCamPos.y, damp),
        THREE.MathUtils.lerp(camPos.z, targetCamPos.z, damp),
      );
      state.camera.lookAt(lookTarget);

      if (typeof window !== 'undefined') {
        (window as unknown as { __SINVERSE_CAMERA_POSE__?: unknown }).__SINVERSE_CAMERA_POSE__ = {
          scrollProgress: Number(p.toFixed(3)),
          target: targetCamPos.toArray().map((n) => Number(n.toFixed(3))),
          lookAt: lookTarget.toArray().map((n) => Number(n.toFixed(3))),
        };
      }
    }
  });

  return (
    <group name="HallOfTheLastProtocol">
      <color attach="background" args={['#030806']} />
      <fogExp2 attach="fog" args={['#07120e', 0.024]} />
      {/* Architectural Lighting Rig (brand-kit §9.3) */}
      <ambientLight intensity={0.22} color="#0b4936" />
      <directionalLight
        name="KeyLight_EmeraldWindows"
        position={[0, 12, -20]}
        intensity={2.4}
        color="#1FB85A"
        castShadow={caps.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight
        name="FillLight_WarmGold"
        position={[0, 1.8, -9.5]}
        intensity={18}
        distance={22}
        decay={2}
        color="#C7B484"
      />
      <directionalLight
        name="RimLight_SteelWhite"
        position={[6, 8, 8]}
        intensity={0.95}
        color="#E3EDE3"
      />

      {/* Obsidian Floor (planar reflections on desktop Cinematic only) */}
      <mesh
        name="Stepwell_Floor_Obsidian"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -6]}
        receiveShadow={caps.shadows}
      >
        <planeGeometry args={[28, 36]} />
        {caps.reflections ? (
          <MeshReflectorMaterial
            blur={[260, 80]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={22}
            roughness={0.15}
            depthScale={1.0}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#030806"
            metalness={0.4}
          />
        ) : (
          <meshStandardMaterial color="#030806" roughness={0.15} metalness={0.35} />
        )}
      </mesh>

      {/* Stepwell Concentric Inlay Rings */}
      <group name="Stepwell_Inlay_Rings" position={[0, 0.02, -5.2]}>
        {[3.2, 5.4, 7.6].map((radius, i) => (
          <mesh key={radius} rotation={[-Math.PI / 2, 0, (i * Math.PI) / 8]} material={resources.steelMaterial}>
            <ringGeometry args={[radius - 0.06, radius, 8]} />
          </mesh>
        ))}
      </group>

      {/* Instanced Sandstone Columns */}
      <instancedMesh
        ref={columnsRef}
        name="Sandstone_Column_Instanced"
        args={[resources.columnGeo, resources.sandstoneMaterial, 10]}
        castShadow={caps.shadows}
        receiveShadow={caps.shadows}
      />

      {/* Instanced Jaali Screens */}
      <instancedMesh
        ref={jaaliRef}
        name="Jaali_Screen_Instanced"
        args={[resources.jaaliGeo, resources.sandstoneMaterial, 8]}
      />

      {/* Jharokha Upper Balconies */}
      <group name="Jharokha_Balcony_Left" position={[-8.2, 7.4, -7.0]}>
        <mesh material={resources.sandstoneMaterial}>
          <boxGeometry args={[1.4, 0.55, 11.5]} />
        </mesh>
        <mesh position={[0.4, 0.45, 0]} material={resources.steelMaterial}>
          <boxGeometry args={[0.12, 0.5, 11.5]} />
        </mesh>
      </group>
      <group name="Jharokha_Balcony_Right" position={[8.2, 7.4, -7.0]}>
        <mesh material={resources.sandstoneMaterial}>
          <boxGeometry args={[1.4, 0.55, 11.5]} />
        </mesh>
        <mesh position={[-0.4, 0.45, 0]} material={resources.steelMaterial}>
          <boxGeometry args={[0.12, 0.5, 11.5]} />
        </mesh>
      </group>

      {/* Tall Lancet Stained-Glass Windows Behind the Throne */}
      {[-3.4, 0, 3.4].map((xPos, idx) => {
        const bayName =
          idx === 0
            ? 'Lancet_Window_Bay_Left'
            : idx === 1
              ? 'Lancet_Window_Bay_Center'
              : 'Lancet_Window_Bay_Right';
        const scale = idx === 1 ? 1.2 : 0.92;
        return (
          <group key={bayName} name={bayName} position={[xPos, 1.4, -18.2]} scale={[scale, scale, 1]}>
            <mesh geometry={resources.lancetGeometry} material={resources.emeraldGlass} />
            <mesh
              position={[0, 0, -0.1]}
              geometry={resources.lancetFrameGeo}
              material={resources.steelMaterial}
            />
            {/* Quatrefoil Tracery Medallion inside Lancet */}
            <mesh position={[0, 5.1, 0.08]} material={resources.steelMaterial}>
              <torusGeometry args={[0.52, 0.045, 8, 24]} />
            </mesh>
            <mesh position={[0, 2.5, 0.08]} material={resources.steelMaterial}>
              <boxGeometry args={[0.06, 4.8, 0.06]} />
            </mesh>
          </group>
        );
      })}

      {/* Volumetric God Ray Cones from Lancet Windows */}
      {caps.godRaysMode !== 'none' && (
        <group name="Volumetric_GodRay_Cones">
          {[-3.4, 0, 3.4].map((xPos, idx) => (
            <mesh
              key={xPos}
              position={[xPos * 0.72, 4.8, -11.8]}
              rotation={[Math.PI * 0.34, 0, 0]}
              material={resources.godRayMat}
            >
              <coneGeometry args={[idx === 1 ? 2.4 : 1.7, 15.5, 16, 1, true]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Stepped Throne Dais + Empty Original Throne (NEVER an occupant, mask, cloak, or armour) */}
      <group name="Throne_Pedestal" position={[0, 0, -13.2]}>
        <mesh position={[0, 0.25, 0]} material={resources.obsidianDaisMaterial} receiveShadow={caps.shadows}>
          <cylinderGeometry args={[3.6, 4.1, 0.5, 8]} />
        </mesh>
        <mesh position={[0, 0.65, -0.25]} material={resources.obsidianDaisMaterial} receiveShadow={caps.shadows}>
          <cylinderGeometry args={[2.5, 2.9, 0.4, 8]} />
        </mesh>
        <mesh position={[0, 0.9, -0.45]} material={resources.steelMaterial}>
          <torusGeometry args={[2.1, 0.04, 8, 8]} />
        </mesh>

        {/* Empty Throne Architecture */}
        <group name="Throne_Backrest_Empty" position={[0, 0.9, -0.65]}>
          {/* Seat plinth & armrests (strictly vacant) */}
          <mesh position={[0, 0.32, 0.3]} material={resources.obsidianDaisMaterial}>
            <boxGeometry args={[1.45, 0.55, 1.05]} />
          </mesh>
          <mesh position={[-0.78, 0.65, 0.3]} material={resources.steelMaterial}>
            <boxGeometry args={[0.16, 0.45, 1.05]} />
          </mesh>
          <mesh position={[0.78, 0.65, 0.3]} material={resources.steelMaterial}>
            <boxGeometry args={[0.16, 0.45, 1.05]} />
          </mesh>
          {/* Pointed Lancet Backrest Frame + Emerald Core */}
          <mesh position={[0, 1.55, -0.24]} material={resources.sandstoneMaterial}>
            <boxGeometry args={[1.5, 2.6, 0.24]} />
          </mesh>
          <mesh position={[0, 1.7, -0.1]} material={resources.emeraldGlass}>
            <boxGeometry args={[0.82, 2.1, 0.06]} />
          </mesh>
          <mesh position={[0, 3.05, -0.16]} rotation={[0, 0, Math.PI / 4]} material={resources.steelMaterial}>
            <boxGeometry args={[0.92, 0.92, 0.14]} />
          </mesh>
        </group>
      </group>

      {/* Floating Official Brand S Emblem Above the Empty Throne */}
      <group ref={emblemGroupRef} name="Emblem_Sinverse_S" position={[0, 4.9, -12.6]}>
        <mesh material={resources.steelMaterial}>
          <torusGeometry args={[1.08, 0.045, 12, 36]} />
        </mesh>
        {emblemTexture && (
          <mesh position={[0, 0, 0.02]}>
            <circleGeometry args={[0.98, 36]} />
            <meshBasicMaterial map={emblemTexture} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* Drifting Particle Motes (tier-capped 500 / 1500 / 3000) */}
      {caps.dustCount > 0 && (
        <points name="Dust_Motes_System" geometry={dustGeo} material={resources.dustMat} />
      )}

      {/* Storyboard Chapter Beats & City-Map Tapestry */}
      <HallChapters3D />
      <CityMapTapestry3D />
    </group>
  );
}
