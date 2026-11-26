'use client';

import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONE_LIST } from '@/lib/config/zones';
import { useWorldStore } from '@/lib/world/store';
import { PORTAL_ARC_POSITIONS } from './ZonePortalRoom3D';

const LazyZonePortalRoom3D = lazy(() => import('./ZonePortalRoom3D'));

const FRACTURE_COUNT = 28;

export function HallChapters3D() {
  const shardsRef = useRef<THREE.InstancedMesh>(null);
  const portalsGroupRef = useRef<THREE.Group>(null);
  const activeChapter = useWorldStore((s) => s.activeChapter);
  const focusedZoneId = useWorldStore((s) => s.focusedZoneId);

  const shardSeed = useMemo(() => {
    const items: Array<{ basePos: THREE.Vector3; driftDir: THREE.Vector3; scale: THREE.Vector3 }> = [];
    let s = 4242;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < FRACTURE_COUNT; i++) {
      const angle = (i / FRACTURE_COUNT) * Math.PI * 2;
      const radius = 2.6 + rand() * 3.8;
      items.push({
        basePos: new THREE.Vector3(Math.cos(angle) * radius, 3.6 + (rand() - 0.5) * 3.4, -14.2 - rand() * 5.0),
        driftDir: new THREE.Vector3(Math.cos(angle) * 2.8, (rand() - 0.2) * 2.4, -rand() * 3.5),
        scale: new THREE.Vector3(0.45 + rand() * 0.9, 0.35 + rand() * 1.1, 0.45 + rand() * 0.8),
      });
    }
    return items;
  }, []);

  const shardGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const shardMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9C6B45',
        emissive: '#0b4936',
        emissiveIntensity: 0.2,
        roughness: 0.78,
        metalness: 0.25,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      shardGeo.dispose();
      shardMat.dispose();
    };
  }, [shardGeo, shardMat]);

  const dummyRef = useRef(new THREE.Object3D());
  const emblemCenter = useMemo(() => new THREE.Vector3(0, 4.9, -12.6), []);

  useFrame((state) => {
    const store = useWorldStore.getState();
    const p = store.scrollProgress;
    const t = state.clock.elapsedTime;
    const dummy = dummyRef.current;

    // 02 Fracture drift (peaks 0.15-0.28) vs 07 Finale convergence into S emblem (0.94-1.0)
    const fractureStrength = THREE.MathUtils.clamp(
      Math.sin(THREE.MathUtils.clamp((p - 0.08) / 0.32, 0, 1) * Math.PI),
      0,
      1,
    );
    const convergeStrength = THREE.MathUtils.smoothstep(p, 0.88, 1.0);

    const mesh = shardsRef.current;
    if (mesh) {
      for (let i = 0; i < FRACTURE_COUNT; i++) {
        const item = shardSeed[i]!;
        dummy.position.copy(item.basePos).addScaledVector(item.driftDir, fractureStrength * 1.6);
        dummy.position.lerp(emblemCenter, convergeStrength * 0.85);
        dummy.position.y += Math.sin(t * 0.8 + i) * 0.08;
        dummy.rotation.set(t * 0.15 + i, t * 0.2 + i * 0.5, 0);
        const sScale = 1 - convergeStrength * 0.72;
        dummy.scale.set(item.scale.x * sScale, item.scale.y * sScale, item.scale.z * sScale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Subtle desktop cursor parallax on portal ring
    if (portalsGroupRef.current && !store.isMobile) {
      portalsGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        portalsGroupRef.current.rotation.y,
        store.pointerParallax.x * 0.04,
        0.08,
      );
      portalsGroupRef.current.position.y = THREE.MathUtils.lerp(
        portalsGroupRef.current.position.y,
        store.pointerParallax.y * 0.18,
        0.08,
      );
    }
  });

  const showZoneRooms =
    activeChapter === 'worlds' || activeChapter === 'zones' || Boolean(focusedZoneId);

  return (
    <group name="Storyboard_Chapters_3D">
      {/* Instanced Jodhpur Architectural Fracture Fragments */}
      <instancedMesh
        ref={shardsRef}
        name="Jodhpur_Fracture_Shards"
        args={[shardGeo, shardMat, FRACTURE_COUNT]}
      />

      {/* Six Floating Districts Half-Ring Portals */}
      <group ref={portalsGroupRef} name="Six_Districts_Portal_Ring">
        {ZONE_LIST.map((zone) => {
          const pos = PORTAL_ARC_POSITIONS[zone.id];
          const isFocused = focusedZoneId === zone.id;
          return (
            <group
              key={zone.id}
              name={`Portal_${zone.id}`}
              position={pos}
              scale={isFocused ? 1.15 : 1}
            >
              <mesh>
                <torusGeometry args={[1.15, 0.075, 10, 28]} />
                <meshStandardMaterial
                  color="#C7B484"
                  metalness={1}
                  roughness={0.22}
                  emissive={zone.accent}
                  emissiveIntensity={isFocused ? 0.85 : 0.25}
                />
              </mesh>
              <mesh>
                <circleGeometry args={[1.04, 24]} />
                <meshBasicMaterial
                  color={zone.accent}
                  transparent
                  opacity={isFocused ? 0.28 : 0.11}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          );
        })}

        {showZoneRooms && (
          <Suspense fallback={null}>
            <LazyZonePortalRoom3D />
          </Suspense>
        )}
      </group>
    </group>
  );
}
