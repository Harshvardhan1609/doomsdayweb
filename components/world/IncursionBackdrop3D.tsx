'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore } from '@/lib/world/store';
import { createLiquidMetalFoldMaterial } from './proceduralMaterials';

function createIncursionBackdropMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: null },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uVelocity: { value: 0 },
      uGlitch: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uVelocity;
      void main() {
        vUv = uv;
        vec3 pos = position;
        // Subtle cathedral cyclorama breath + velocity warp
        pos.z += sin(uv.x * 3.14159 + uTime * 0.4) * (0.14 + uVelocity * 0.35);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uVelocity;
      uniform float uGlitch;
      varying vec2 vUv;

      void main() {
        // Subtle dimensional heat/rift distortion near upper ceiling incursion zone
        float topMask = smoothstep(0.45, 0.98, vUv.y);
        float ripple = sin(vUv.y * 28.0 - uTime * 1.9) * cos(vUv.x * 18.0 + uTime * 1.2);
        vec2 warpedUv = vUv + vec2(ripple * 0.0022 * (topMask + uVelocity * 1.5), 0.0);

        // Micro RGB rift separation on scroll velocity or Null Glitch
        float split = 0.0012 + uVelocity * 0.0045 + uGlitch * 0.008;
        float r = texture2D(uMap, warpedUv + vec2(split, 0.0)).r;
        float g = texture2D(uMap, warpedUv).g;
        float b = texture2D(uMap, warpedUv - vec2(split, 0.0)).b;
        vec3 col = vec3(r, g, b);

        // Soft edge vignette so plate melts seamlessly into obsidian fog
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeY = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float alpha = uOpacity * edgeX * edgeY;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Mounts photorealistic AI-generated cathedral throne + incursion rift plates (and optional
 * Google Veo / MP4 VideoTexture upgrade if /worlds/throne-incursion-loop.mp4 is present)
 * directly behind real-time 3D parallax architecture, particles, and camera flythrough.
 */
export function IncursionBackdrop3D({
  videoClipUrl,
}: {
  videoClipUrl?: string | null;
}) {
  const [throneTex, setThroneTex] = useState<THREE.Texture | null>(null);
  const [fractureTex, setFractureTex] = useState<THREE.Texture | null>(null);
  const throneMeshRef = useRef<THREE.Mesh>(null);
  const fractureMeshRef = useRef<THREE.Mesh>(null);
  const shaderRefs = useRef<{
    throneMat: THREE.ShaderMaterial | null;
    fractureMat: THREE.ShaderMaterial | null;
    metalMat: THREE.ShaderMaterial | null;
    throneTex: THREE.Texture | null;
    fractureTex: THREE.Texture | null;
  }>({ throneMat: null, fractureMat: null, metalMat: null, throneTex: null, fractureTex: null });

  const resources = useMemo(() => {
    const planeGeo = new THREE.PlaneGeometry(24, 13.5, 24, 16);
    const metalGeo = new THREE.PlaneGeometry(42, 24);
    const throneMat = createIncursionBackdropMaterial();
    const fractureMat = createIncursionBackdropMaterial();
    const metalMat = createLiquidMetalFoldMaterial();
    return { planeGeo, metalGeo, throneMat, fractureMat, metalMat };
  }, []);

  // Load high-res photorealistic plates cleanly & optionally upgrade throne plate to Veo VideoTexture
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    let loadedThrone: THREE.Texture | null = null;
    let loadedFracture: THREE.Texture | null = null;
    let videoEl: HTMLVideoElement | null = null;

    const loadFallbackImage = () => {
      loader.load(
        '/worlds/throne-incursion-plate.jpg',
        (tex) => {
          if (!active) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          loadedThrone = tex;
          setThroneTex(tex);
        },
        undefined,
        () => {},
      );
    };

    if (videoClipUrl) {
      videoEl = document.createElement('video');
      Object.assign(videoEl, {
        src: videoClipUrl,
        loop: true,
        muted: true,
        playsInline: true,
        crossOrigin: 'anonymous',
      });
      const onCanPlay = () => {
        if (!active || !videoEl) return;
        const vTex = new THREE.VideoTexture(videoEl);
        vTex.colorSpace = THREE.SRGBColorSpace;
        loadedThrone = vTex;
        setThroneTex(vTex);
      };
      const onErr = () => loadFallbackImage();
      videoEl.addEventListener('canplay', onCanPlay, { once: true });
      videoEl.addEventListener('error', onErr, { once: true });
      void videoEl.play().catch(() => loadFallbackImage());
    } else {
      loadFallbackImage();
    }

    loader.load(
      '/worlds/fracture-incursion-plate.jpg',
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        loadedFracture = tex;
        setFractureTex(tex);
      },
      undefined,
      () => {},
    );

    return () => {
      active = false;
      if (videoEl) {
        videoEl.pause();
        videoEl.src = '';
      }
      loadedThrone?.dispose();
      loadedFracture?.dispose();
    };
  }, [videoClipUrl]);

  useEffect(() => {
    const refs = shaderRefs.current;
    refs.throneMat = resources.throneMat;
    refs.fractureMat = resources.fractureMat;
    refs.metalMat = resources.metalMat;
    refs.throneTex = throneTex;
    refs.fractureTex = fractureTex;
    return () => {
      refs.throneMat = null;
      refs.fractureMat = null;
      refs.metalMat = null;
      refs.throneTex = null;
      refs.fractureTex = null;
    };
  }, [resources, throneTex, fractureTex]);

  useEffect(() => {
    return () => {
      resources.planeGeo.dispose();
      resources.metalGeo.dispose();
      resources.throneMat.dispose();
      resources.fractureMat.dispose();
      resources.metalMat.dispose();
    };
  }, [resources]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const store = useWorldStore.getState();
    const p = store.scrollProgress;
    const vel = Math.abs(store.scrollVelocity);
    const glitch = store.glitchActive ? 1.0 : 0.0;

    // Cross-dissolve smoothly: Throne incursion plate dominates Chapter 01 (0..0.24),
    // Fracture citadel incursion plate swells across Chapter 02-04 (0.14..0.72), fading cleanly at Finale
    const throneOpacity = throneTex ? THREE.MathUtils.clamp(1.0 - THREE.MathUtils.smoothstep(p, 0.14, 0.34), 0, 1) * 0.94 : 0;
    const fractureOpacity = fractureTex
      ? THREE.MathUtils.smoothstep(p, 0.08, 0.24) *
        (1.0 - THREE.MathUtils.smoothstep(p, 0.62, 0.85)) *
        0.92
      : 0;

    const { throneMat, fractureMat, metalMat, throneTex: tTex, fractureTex: fTex } = shaderRefs.current;
    if (metalMat) {
      const u = metalMat.uniforms;
      if (u.uTime) u.uTime.value = t;
      if (u.uProgress) u.uProgress.value = p;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uGlitch) u.uGlitch.value = glitch;
      if (u.uMouse && u.uMouse.value instanceof THREE.Vector2) {
        u.uMouse.value.lerp(new THREE.Vector2(store.pointerParallax.x, store.pointerParallax.y), 0.08);
      }
    }
    if (throneMat) {
      const u = throneMat.uniforms;
      if (u.uMap && u.uMap.value !== tTex) u.uMap.value = tTex;
      if (u.uTime) u.uTime.value = t;
      if (u.uOpacity) u.uOpacity.value = throneOpacity;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uGlitch) u.uGlitch.value = glitch;
    }
    if (fractureMat) {
      const u = fractureMat.uniforms;
      if (u.uMap && u.uMap.value !== fTex) u.uMap.value = fTex;
      if (u.uTime) u.uTime.value = t;
      if (u.uOpacity) u.uOpacity.value = fractureOpacity;
      if (u.uVelocity) u.uVelocity.value = vel;
      if (u.uGlitch) u.uGlitch.value = glitch;
    }

    if (throneMeshRef.current) {
      const baseX = store.isMobile ? 0 : 2.1;
      const parallaxX = store.isMobile ? 0 : -store.pointerParallax.x * 1.15;
      const parallaxY = store.isMobile ? 0 : -store.pointerParallax.y * 0.55;
      const scrollLift = THREE.MathUtils.clamp(p * 3.8, 0, 1.4);
      throneMeshRef.current.position.x = THREE.MathUtils.lerp(
        throneMeshRef.current.position.x,
        baseX + parallaxX,
        0.08,
      );
      throneMeshRef.current.position.y = THREE.MathUtils.lerp(
        throneMeshRef.current.position.y,
        4.65 + parallaxY + scrollLift * 0.65,
        0.08,
      );
      const scaleBoost = 1 + vel * 0.035 + Math.min(p, 0.25) * 0.18;
      throneMeshRef.current.scale.set(scaleBoost, scaleBoost, 1);
    }
    if (fractureMeshRef.current) {
      const parallaxX = store.isMobile ? 0 : -store.pointerParallax.x * 1.45;
      const parallaxY = store.isMobile ? 0 : -store.pointerParallax.y * 0.65;
      fractureMeshRef.current.position.x = THREE.MathUtils.lerp(
        fractureMeshRef.current.position.x,
        parallaxX,
        0.06,
      );
      fractureMeshRef.current.position.y = THREE.MathUtils.lerp(
        fractureMeshRef.current.position.y,
        5.2 + parallaxY - (p - 0.25) * 0.9,
        0.06,
      );
    }
  });

  return (
    <group name="Incursion_Photorealistic_Stage">
      {/* ZEN-inspired Liquid Obsidian & Emerald Fold GLSL Metal Backdrop */}
      <mesh
        name="Liquid_Metal_Fold_Cyclorama"
        position={[0, 5.0, -34.5]}
        geometry={resources.metalGeo}
        material={resources.metalMat}
      />
      <mesh
        ref={throneMeshRef}
        position={[2.1, 4.65, -19.8]}
        geometry={resources.planeGeo}
        material={resources.throneMat}
        visible={Boolean(throneTex)}
      />
      <mesh
        ref={fractureMeshRef}
        position={[0, 5.2, -31.0]}
        scale={[1.45, 1.45, 1]}
        geometry={resources.planeGeo}
        material={resources.fractureMat}
        visible={Boolean(fractureTex)}
      />
    </group>
  );
}
