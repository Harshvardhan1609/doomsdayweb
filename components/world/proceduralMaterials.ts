'use client';

import * as THREE from 'three';

/**
 * Generates an original procedural ashlar sandstone normal map on an offscreen canvas.
 * Zero external image requests; deterministic architectural stone relief.
 */
export function createSandstoneNormalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Neutral flat normal base (128, 128, 255)
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, size, size);

    // Subtle ashlar stone block grooves
    const rows = 8;
    const rowH = size / rows;
    ctx.strokeStyle = 'rgb(108, 148, 238)';
    ctx.lineWidth = 2;

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      const offset = (r % 2) * (size / 4);
      for (let c = 0; c < 2; c++) {
        const x = (c * (size / 2) + offset) % size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }

    // Fine deterministic grain
    let seed = 1337;
    for (let i = 0; i < 2400; i++) {
      seed = (seed * 16807) % 2147483647;
      const px = seed % size;
      seed = (seed * 16807) % 2147483647;
      const py = seed % size;
      const dx = 122 + (seed % 13);
      ctx.fillStyle = `rgb(${dx}, ${dx}, 250)`;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 6);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a gothic pointed lancet arch Shape with centered cutout or full pane.
 */
export function createLancetArchShape(width: number, height: number): THREE.Shape {
  const hw = width / 2;
  const springY = height * 0.62;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, springY);
  shape.quadraticCurveTo(-hw * 0.88, height * 0.88, 0, height);
  shape.quadraticCurveTo(hw * 0.88, height * 0.88, hw, springY);
  shape.lineTo(hw, 0);
  shape.closePath();
  return shape;
}

export function createGodRayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uGlitch: { value: 0 },
      uEmerald: { value: new THREE.Color('#1FB85A') },
      uVoidRed: { value: new THREE.Color('#C8102E') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlitch;
      uniform vec3 uEmerald;
      uniform vec3 uVoidRed;
      varying vec2 vUv;
      varying vec3 vNormalView;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        float rimFade = pow(abs(vNormalView.z), 1.4);
        float drift = noise(vec2(vUv.x * 5.0 + uTime * 0.08, vUv.y * 2.5 - uTime * 0.04));
        float beam = verticalFade * rimFade * (0.55 + 0.45 * drift);

        float scanline = step(0.5, fract(vUv.y * 45.0 - uTime * 8.0));
        vec3 baseCol = mix(uEmerald, uVoidRed * 1.4, uGlitch * scanline);
        gl_FragColor = vec4(baseCol, beam * 0.22);
      }
    `,
  });
}

export function createDustPointsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uGlitch: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aScale;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vMix;
      void main() {
        vec3 pos = position;
        pos.y += mod(uTime * 0.22 + aSeed * 12.0, 12.0) - 6.0;
        pos.x += sin(uTime * 0.35 + aSeed * 6.28) * 0.45;
        pos.z += cos(uTime * 0.25 + aSeed * 4.71) * 0.35;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp(aScale * uPixelRatio * (18.0 / -mvPosition.z), 1.5, 9.0);
        vAlpha = smoothstep(-28.0, -4.0, mvPosition.z) * 0.65;
        vMix = fract(aSeed * 3.17);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uGlitch;
      varying float vAlpha;
      varying float vMix;
      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float soft = smoothstep(0.5, 0.05, dist);
        vec3 emerald = vec3(0.18, 0.88, 0.44);
        vec3 gold = vec3(0.78, 0.71, 0.52);
        vec3 red = vec3(0.78, 0.06, 0.18);
        vec3 col = mix(emerald, gold, step(0.45, vMix));
        col = mix(col, red, uGlitch * 0.85);
        gl_FragColor = vec4(col, soft * vAlpha);
      }
    `,
  });
}
