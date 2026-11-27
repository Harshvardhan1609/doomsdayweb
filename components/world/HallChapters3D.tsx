'use client';

import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONE_LIST } from '@/lib/config/zones';
import { useWorldStore } from '@/lib/world/store';
import { createHexEmeraldTexture } from './proceduralMaterials';
import { PORTAL_ARC_POSITIONS } from './ZonePortalRoom3D';

const LazyZonePortalRoom3D = lazy(() => import('./ZonePortalRoom3D'));

/**
 * Chapters 03-04 Six Floating Iridescent Glass District Cards cleanly revealed once scrolling
 * past the Hero (#throne) & Fracture (#fracture) intro — ZERO blocky geometric shards in Hero.
 */
export function HallChapters3D() {
  const portalsGroupRef = useRef<THREE.Group>(null);
  const cardRefs = useRef<Array<THREE.Group | null>>([]);
  const activeChapter = useWorldStore((s) => s.activeChapter);
  const scrollProgress = useWorldStore((s) => s.scrollProgress);
  const focusedZoneId = useWorldStore((s) => s.focusedZoneId);

  const cardFrameGeo = useMemo(() => new THREE.BoxGeometry(2.02, 1.28, 0.055), []);
  const cardGlassGeo = useMemo(() => new THREE.PlaneGeometry(1.92, 1.18), []);
  const hexTex = useMemo(() => createHexEmeraldTexture(), []);

  useEffect(() => {
    return () => {
      cardFrameGeo.dispose();
      cardGlassGeo.dispose();
      hexTex.dispose();
    };
  }, [cardFrameGeo, cardGlassGeo, hexTex]);

  useFrame((state) => {
    const store = useWorldStore.getState();
    const t = state.clock.elapsedTime;

    if (portalsGroupRef.current && !store.isMobile) {
      portalsGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        portalsGroupRef.current.rotation.y,
        store.pointerParallax.x * 0.06,
        0.08,
      );
      portalsGroupRef.current.position.y = THREE.MathUtils.lerp(
        portalsGroupRef.current.position.y,
        store.pointerParallax.y * 0.24,
        0.08,
      );
    }

    cardRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      grp.position.y = Math.sin(t * 0.95 + idx * 1.1) * 0.14;
      grp.rotation.y = (idx - 2.5) * -0.14 + Math.sin(t * 0.5 + idx) * 0.04;
    });
  });

  const showPortals = scrollProgress >= 0.2 || activeChapter === 'worlds' || activeChapter === 'zones' || Boolean(focusedZoneId);
  const showZoneRooms =
    activeChapter === 'worlds' || activeChapter === 'zones' || Boolean(focusedZoneId);

  return (
    <group name="Storyboard_Chapters_3D">
      {/* Six Floating Districts Half-Ring Portals & Iridescent Glass Project Cards */}
      <group ref={portalsGroupRef} visible={showPortals} name="Six_Districts_Portal_Ring">
        {ZONE_LIST.map((zone, idx) => {
          const pos = PORTAL_ARC_POSITIONS[zone.id];
          const isFocused = focusedZoneId === zone.id;
          return (
            <group
              key={zone.id}
              name={`Portal_${zone.id}`}
              position={pos}
              scale={isFocused ? 1.16 : 1}
            >
              <mesh>
                <torusGeometry args={[1.15, 0.055, 10, 28]} />
                <meshStandardMaterial
                  color="#C7B484"
                  metalness={1}
                  roughness={0.22}
                  emissive={zone.accent}
                  emissiveIntensity={isFocused ? 0.85 : 0.25}
                />
              </mesh>
              <group
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                position={[0, 0, 0.18]}
              >
                <mesh geometry={cardFrameGeo}>
                  <meshStandardMaterial
                    color="#C7B484"
                    metalness={0.9}
                    roughness={0.24}
                    emissive={zone.accent}
                    emissiveIntensity={isFocused ? 0.45 : 0.12}
                    wireframe
                  />
                </mesh>
                <mesh geometry={cardGlassGeo}>
                  <meshPhysicalMaterial
                    map={hexTex}
                    color={zone.accent}
                    emissive={zone.accent}
                    emissiveIntensity={isFocused ? 0.42 : 0.16}
                    transmission={0.62}
                    thickness={0.35}
                    iridescence={1.0}
                    iridescenceIOR={1.36}
                    roughness={0.14}
                    transparent
                    opacity={isFocused ? 0.88 : 0.64}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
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
