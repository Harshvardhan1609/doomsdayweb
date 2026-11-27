'use client';

import { useMemo } from 'react';
import { ZONE_LIST, type ZoneId } from '@/lib/config/zones';
import { useWorldStore } from '@/lib/world/store';

export function CityMapTapestry3D() {
  const storyPanels = useWorldStore((s) => s.storyPanels);
  const activeChapter = useWorldStore((s) => s.activeChapter);
  const visible = activeChapter === 'zones' || activeChapter === 'passes' || activeChapter === 'community' || activeChapter === 'finale';

  const panelStatusByZone = useMemo(() => {
    const map = new Map<ZoneId, 'fractured' | 'in_progress' | 'restored'>();
    for (const p of storyPanels) {
      map.set(p.zoneId, p.restorationStatus);
    }
    return map;
  }, [storyPanels]);

  return (
    <group visible={visible} name="City_Map_Tapestry" position={[5.6, 4.1, -11.4]} rotation={[0, -Math.PI * 0.24, 0]}>
      {/* Tapestry steel-and-sandstone backing frame */}
      <mesh>
        <boxGeometry args={[3.9, 2.7, 0.1]} />
        <meshStandardMaterial color="#0b1f17" metalness={0.4} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[4.05, 2.85, 0.04]} />
        <meshStandardMaterial color="#C7B484" metalness={0.9} roughness={0.28} wireframe />
      </mesh>

      {/* Six discrete zone panels */}
      {ZONE_LIST.map((zone, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = (col - 1) * 1.18;
        const y = (0.5 - row) * 1.12;
        const status = panelStatusByZone.get(zone.id) ?? 'fractured';
        const isRestored = status === 'restored';
        const isInProgress = status === 'in_progress';

        return (
          <group key={zone.id} position={[x, y, 0.08]}>
            <mesh>
              <planeGeometry args={[1.02, 0.94]} />
              <meshStandardMaterial
                color={isRestored ? zone.accent : isInProgress ? '#69503a' : '#161b18'}
                emissive={isRestored ? zone.accent : isInProgress ? '#E0A43A' : '#030806'}
                emissiveIntensity={isRestored ? 0.55 : isInProgress ? 0.22 : 0.02}
                roughness={isRestored ? 0.35 : 0.88}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
