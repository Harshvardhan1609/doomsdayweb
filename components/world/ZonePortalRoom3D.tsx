'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONE_LIST, type ZoneId } from '@/lib/config/zones';
import { useWorldStore } from '@/lib/world/store';

export const PORTAL_ARC_POSITIONS: Record<ZoneId, [number, number, number]> = {
  invention: [-7.2, 3.6, -24.5],
  ideas: [-4.4, 4.3, -27.2],
  gaming: [-1.5, 4.7, -28.6],
  machines: [1.5, 4.7, -28.6],
  culture: [4.4, 4.3, -27.2],
  fandom: [7.2, 3.6, -24.5],
};

function ZoneMotif({ zoneId, accent }: { zoneId: ZoneId; accent: string }) {
  const spinRef = useRef<THREE.Group>(null);
  const color = useMemo(() => new THREE.Color(accent), [accent]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (spinRef.current) {
      spinRef.current.rotation.y = t * 0.45;
      if (zoneId === 'ideas' || zoneId === 'machines') {
        spinRef.current.rotation.z = t * 0.25;
      }
    }
  });

  if (zoneId === 'invention') {
    // Circuit tracery ring in emerald stained glass
    return (
      <group ref={spinRef} name="ZoneRoom_Invention">
        <mesh>
          <torusGeometry args={[0.72, 0.04, 8, 6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.75} metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.9, 0.06, 0.06]} />
          <meshStandardMaterial color="#C7B484" metalness={1} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (zoneId === 'ideas') {
    // Rotating geometric jade-teal light mandala
    return (
      <group ref={spinRef} name="ZoneRoom_Ideas">
        <mesh>
          <octahedronGeometry args={[0.58, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.65} wireframe />
        </mesh>
        <mesh>
          <torusGeometry args={[0.8, 0.025, 8, 24]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
        </mesh>
      </group>
    );
  }

  if (zoneId === 'gaming') {
    // Arena concentric rings + scoreboard pillars
    return (
      <group ref={spinRef} name="ZoneRoom_Gaming">
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.78, 0.04, 8, 24]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
        </mesh>
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.16, 1.05, 0.16]} />
            <meshStandardMaterial color="#C7B484" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
      </group>
    );
  }

  if (zoneId === 'machines') {
    // Molten forge + gear rose window
    return (
      <group ref={spinRef} name="ZoneRoom_Machines">
        <mesh>
          <torusGeometry args={[0.68, 0.08, 6, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.28, 0.36, 0.45, 6]} />
          <meshStandardMaterial color="#9C6B45" roughness={0.8} />
        </mesh>
      </group>
    );
  }

  if (zoneId === 'culture') {
    // Great hall arches + acoustic wave rings
    return (
      <group ref={spinRef} name="ZoneRoom_Culture">
        {[0.38, 0.62, 0.86].map((r) => (
          <mesh key={r}>
            <torusGeometry args={[r, 0.022, 8, 28]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} />
          </mesh>
        ))}
      </group>
    );
  }

  // Fandom: floating paper/ink panels (non-franchise geometric panels)
  return (
    <group ref={spinRef} name="ZoneRoom_Fandom">
      {[-0.4, 0, 0.4].map((x, idx) => (
        <mesh key={x} position={[x, (idx - 1) * 0.15, idx * 0.12]} rotation={[0, idx * 0.35, 0]}>
          <boxGeometry args={[0.42, 0.62, 0.03]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export default function ZonePortalRoom3D() {
  const focusedZoneId = useWorldStore((s) => s.focusedZoneId);

  return (
    <group name="Zone_Motifs_Layer">
      {ZONE_LIST.map((zone) => {
        const pos = PORTAL_ARC_POSITIONS[zone.id];
        const isFocused = focusedZoneId === zone.id;
        return (
          <group
            key={zone.id}
            position={[pos[0], pos[1], pos[2] - 1.1]}
            scale={isFocused ? 1.25 : 0.95}
          >
            <ZoneMotif zoneId={zone.id} accent={zone.accent} />
          </group>
        );
      })}
    </group>
  );
}
