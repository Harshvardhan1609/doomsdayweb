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

/**
 * Veined obsidian marble albedo + roughness + normal map triplet for the Throne dais & plinth.
 */
export function createObsidianMarbleTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const normCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = normCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = normCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const nCtx = normCanvas.getContext('2d');

  if (aCtx && rCtx && nCtx) {
    aCtx.fillStyle = '#040a08';
    aCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = 'rgb(42, 42, 42)'; // glossy polished dark stone base
    rCtx.fillRect(0, 0, size, size);

    nCtx.fillStyle = 'rgb(128, 128, 255)';
    nCtx.fillRect(0, 0, size, size);

    let s = 4199;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    // Soft smoky emerald & charcoal mineral clouding
    for (let i = 0; i < 42; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 28 + rand() * 85;
      const grad = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      grad.addColorStop(0, i % 3 === 0 ? 'rgba(14, 92, 56, 0.14)' : 'rgba(18, 28, 24, 0.24)');
      grad.addColorStop(1, 'rgba(4, 10, 8, 0)');
      aCtx.fillStyle = grad;
      aCtx.fillRect(0, 0, size, size);
    }

    // Pyrite gold + quartz emerald mineral veins across albedo, roughness & normal
    for (let v = 0; v < 24; v++) {
      const isGold = v % 3 === 0;
      let vx = rand() * size;
      let vy = rand() * size;
      aCtx.beginPath();
      rCtx.beginPath();
      nCtx.beginPath();
      aCtx.moveTo(vx, vy);
      rCtx.moveTo(vx, vy);
      nCtx.moveTo(vx, vy);

      for (let step = 0; step < 18; step++) {
        vx += (rand() - 0.35) * 44;
        vy += (rand() - 0.5) * 38;
        aCtx.lineTo(vx, vy);
        rCtx.lineTo(vx, vy);
        nCtx.lineTo(vx, vy);
      }

      aCtx.strokeStyle = isGold ? 'rgba(199, 180, 132, 0.34)' : 'rgba(31, 184, 90, 0.2)';
      aCtx.lineWidth = isGold ? 1.15 : 1.8;
      aCtx.stroke();

      rCtx.strokeStyle = 'rgb(95, 95, 95)';
      rCtx.lineWidth = 1.6;
      rCtx.stroke();

      nCtx.strokeStyle = 'rgb(112, 144, 245)';
      nCtx.lineWidth = 2;
      nCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const normalMap = new THREE.CanvasTexture(normCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, roughnessMap, normalMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.needsUpdate = true;
  }

  return {
    map,
    roughnessMap,
    normalMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
    },
  };
}

/**
 * Brushed champagne-bronze roughness + micro-bump maps for realistic metallic bevel speculars.
 */
export function createBrushedBrassTextures(): {
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 256;
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  rCanvas.width = bCanvas.width = size;
  rCanvas.height = bCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');

  if (rCtx && bCtx) {
    rCtx.fillStyle = 'rgb(64, 64, 64)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128, 128, 128)';
    bCtx.fillRect(0, 0, size, size);

    let s = 7331;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < 650; i++) {
      const y = rand() * size;
      const shadeR = Math.round(44 + rand() * 52);
      const shadeB = Math.round(112 + rand() * 32);
      rCtx.fillStyle = `rgb(${shadeR},${shadeR},${shadeR})`;
      rCtx.fillRect(0, y, size, 1);
      bCtx.fillStyle = `rgb(${shadeB},${shadeB},${shadeB})`;
      bCtx.fillRect(0, y, size, 1);
    }
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  for (const t of [roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.needsUpdate = true;
  }

  return {
    roughnessMap,
    bumpMap,
    dispose: () => {
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Hexagonal emerald crystal filigree texture (inspired by holographic facet mosaics, in brand emerald/gold).
 */
export function createHexEmeraldTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#072a1c');
    grad.addColorStop(0.5, '#0e7a45');
    grad.addColorStop(1, '#04140d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const r = 22;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);

    let s = 5150;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let col = -1; col < size / dx + 2; col++) {
      for (let row = -1; row < size / dy + 2; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        const lum = rand();
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const ang = (Math.PI / 3) * a;
          const px = cx + (r - 1.4) * Math.cos(ang);
          const py = cy + (r - 1.4) * Math.sin(ang);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle =
          lum > 0.72
            ? 'rgba(31, 184, 90, 0.42)'
            : lum > 0.35
              ? 'rgba(14, 122, 69, 0.28)'
              : 'rgba(199, 180, 132, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(199, 180, 132, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Animated Voronoi-like stepwell caustic shader plane subtly illuminating the obsidian floor.
 */
export function createStepwellCausticsMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uGlitch: { value: 0 },
      uColorA: { value: new THREE.Color('#1FB85A') },
      uColorB: { value: new THREE.Color('#C7B484') },
      uRed: { value: new THREE.Color('#C8102E') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uVelocity;
      uniform float uGlitch;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uRed;
      varying vec2 vUv;

      float causticPattern(vec2 p, float t) {
        vec2 uv = p * 8.0;
        float v = 0.0;
        for (int i = 0; i < 3; i++) {
          float fi = float(i) + 1.0;
          uv += vec2(sin(uv.y * 1.4 + t * 0.65 * fi), cos(uv.x * 1.3 - t * 0.52 * fi)) * 0.42;
          v += abs(sin(uv.x + sin(uv.y + t * 0.4))) * 0.35;
        }
        return pow(1.0 - clamp(v, 0.0, 1.0), 3.0);
      }

      void main() {
        vec2 centered = vUv - vec2(0.5);
        float dist = length(centered) * 2.0;
        float ringMask = smoothstep(1.0, 0.32, dist) * smoothstep(0.14, 0.34, dist);
        float c = causticPattern(centered, uTime * (1.0 + uVelocity * 1.4));
        vec3 col = mix(uColorA, uColorB, c * 0.55);
        col = mix(col, uRed, uGlitch * 0.75);
        gl_FragColor = vec4(col, c * ringMask * (0.32 + uVelocity * 0.25));
      }
    `,
  });
}

/**
 * Swirling Particle Protocol Torus / Orbital Sculpture ShaderMaterial (morphs & energizes on scroll).
 */
export function createParticleTorusMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uVelocity: { value: 0 },
      uConverge: { value: 0 },
      uGlitch: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uVelocity;
      uniform float uConverge;
      varying float vMix;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        float spin = uTime * (0.42 + uVelocity * 1.8) + aPhase * 0.35;
        float cs = cos(spin * 0.3);
        float sn = sin(spin * 0.3);
        pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;

        // Harmonic radial curl displacement
        float wave = sin(uTime * 1.4 + aSeed * 12.56);
        pos += normalize(pos + vec3(0.001)) * wave * (0.09 + uVelocity * 0.22);

        // Finale convergence pulls swarm gracefully into the Sovereign Crest center
        pos = mix(pos, pos * 0.28 + vec3(0.0, 0.9, 0.2), uConverge * 0.8);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp((2.6 + aSeed * 3.4) * uPixelRatio * (11.5 / max(-mvPosition.z, 1.0)), 1.5, 11.0);
        vMix = fract(aSeed * 2.13);
        vAlpha = 0.45 + 0.45 * sin(uTime * 1.9 + aPhase);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uGlitch;
      varying float vMix;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.04, d);
        vec3 emerald = vec3(0.12, 0.78, 0.42);
        vec3 gold = vec3(0.86, 0.76, 0.52);
        vec3 red = vec3(0.85, 0.08, 0.2);
        vec3 col = mix(emerald, gold, smoothstep(0.35, 0.75, vMix));
        col = mix(col, red, uGlitch * 0.85);
        gl_FragColor = vec4(col, core * vAlpha * 0.85);
      }
    `,
  });
}

/**
 * ZEN-style procedural liquid-metal / folded obsidian-emerald GLSL shader backdrop
 * responding smoothly to cursor pointer, scroll progress, velocity, and Null Engine bursts.
 */
export function createLiquidMetalFoldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uGlitch: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uVelocity;
      uniform vec2 uMouse;
      uniform float uGlitch;
      varying vec2 vUv;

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

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 4; i++) {
          val += amp * noise(p);
          p = p * 2.03 + vec2(1.7, 9.2);
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec2 uv = (vUv - 0.5) * vec2(1.8, 1.0);
        float t = uTime * 0.14 + uProgress * 2.4;

        // Pointer + velocity fold distortion
        vec2 warp = vec2(
          fbm(uv * 1.9 + vec2(t, -t * 0.6) + uMouse * 0.35),
          fbm(uv * 2.2 - vec2(-t * 0.5, t * 0.8) - uMouse * 0.25)
        );
        float fold = fbm(uv * 2.4 + warp * (1.85 + uVelocity * 0.8));

        // Specular ridge highlights simulating folded obsidian metal & emerald foil
        float ridge = pow(clamp(1.0 - abs(fold - 0.52) * 3.8, 0.0, 1.0), 2.4);
        float highlight = smoothstep(0.62, 0.96, fold);

        vec3 obsidian = vec3(0.012, 0.032, 0.024);
        vec3 emerald = vec3(0.055, 0.48, 0.27);
        vec3 gold = vec3(0.78, 0.70, 0.51);
        vec3 red = vec3(0.78, 0.06, 0.18);

        vec3 col = mix(obsidian, emerald * 0.72, highlight * 0.85);
        col += gold * ridge * (0.36 + uVelocity * 0.25);
        col = mix(col, red * 0.75, uGlitch * ridge * 0.9);

        float edgeFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x)
                       * smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        gl_FragColor = vec4(col, 0.62 * edgeFade);
      }
    `,
  });
}

/**
 * Symmetrical cosmic multiverse branching timeline filament GLSL shader (inspired by branching
 * dendritic energy rivers & colliding reality incursions). Uses ridged-multifractal FBM
 * mirrored cleanly around center axis x = 0.5 with emerald/cyan plasma cores & crimson rifts.
 */
export function createMultiverseFilamentMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uGlitch: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uVelocity;
      uniform vec2 uMouse;
      uniform float uGlitch;
      varying vec2 vUv;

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

      float ridgedFbm(vec2 p) {
        float sum = 0.0;
        float amp = 0.55;
        float freq = 1.0;
        for (int i = 0; i < 5; i++) {
          float n = 1.0 - abs(noise(p * freq) * 2.0 - 1.0);
          sum += pow(n, 3.0) * amp;
          p += vec2(1.37, 2.19);
          freq *= 2.06;
          amp *= 0.52;
        }
        return sum;
      }

      void main() {
        // Mirror X cleanly around center axis for strict cosmic symmetry
        vec2 centered = vUv - vec2(0.5, 0.48);
        vec2 symUv = vec2(abs(centered.x), centered.y);

        float t = uTime * 0.24 + uProgress * 3.0;
        float fracture = sin(clamp((uProgress - 0.06) / 0.36, 0.0, 1.0) * 3.14159);
        float branchSpread = 0.35 + fracture * 0.65 + uVelocity * 0.35;

        // Flowing primary timeline river + branching dendritic tendrils
        vec2 flowA = vec2(symUv.x * 3.4 - t * 0.45, symUv.y * 4.2 + sin(symUv.x * 5.0 - t) * 0.18);
        vec2 flowB = vec2(symUv.x * 6.5 - t * 0.72 + uMouse.x * 0.14, symUv.y * 7.8 + uMouse.y * 0.1);

        float mainRiver = exp(-pow(abs(symUv.y) * (5.2 - branchSpread * 1.4), 1.6));
        float filamentA = ridgedFbm(flowA + vec2(0.0, symUv.x * 1.4 * branchSpread));
        float filamentB = ridgedFbm(flowB);

        float strands = pow(clamp(filamentA * 0.85 + filamentB * 0.55, 0.0, 1.4), 2.3)
                      * (0.45 + 0.85 * mainRiver);

        // Travelling energy pulse outward along branches
        float pulse = 0.68 + 0.32 * sin(symUv.x * 20.0 - uTime * 2.8 + filamentA * 4.0);
        float coreWhite = smoothstep(0.62, 1.05, strands * pulse);

        // Collision / incursion crimson sparks where branches cross during fracture or glitch
        float clashZone = smoothstep(0.45, 0.92, filamentA * filamentB * 1.55) * (0.25 + fracture * 0.75 + uGlitch);

        vec3 tealEmerald = vec3(0.11, 0.76, 0.56);
        vec3 cyanIce = vec3(0.42, 0.90, 0.92);
        vec3 pureCore = vec3(0.92, 0.99, 0.97);
        vec3 incursionCrimson = vec3(0.86, 0.10, 0.24);
        vec3 goldSpark = vec3(0.82, 0.73, 0.52);

        vec3 col = mix(tealEmerald, cyanIce, smoothstep(0.25, 0.72, strands));
        col = mix(col, pureCore, coreWhite * 0.82);
        col = mix(col, mix(incursionCrimson, goldSpark, 0.38), clamp(clashZone * 0.85, 0.0, 0.88));

        float radialMask = smoothstep(0.54, 0.12, length(centered * vec2(1.0, 1.15)));
        float alpha = clamp(strands * pulse * radialMask * (0.58 + uVelocity * 0.28), 0.0, 0.9);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Travelling plasma pulse shader for sculpted 3D spline timeline strands.
 */
export function createTimelineStrandMaterial(isCrimsonBranch = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBranchSpread: { value: 0 },
      uVelocity: { value: 0 },
      uColorPrimary: {
        value: new THREE.Color(isCrimsonBranch ? '#C8102E' : '#2EE06F'),
      },
      uColorSecondary: {
        value: new THREE.Color(isCrimsonBranch ? '#F3E6C7' : '#64E9EE'),
      },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBranchSpread;
      uniform float uVelocity;
      uniform vec3 uColorPrimary;
      uniform vec3 uColorSecondary;
      varying vec2 vUv;

      void main() {
        float waveA = pow(0.5 + 0.5 * sin(vUv.x * 22.0 - uTime * (2.6 + uVelocity * 3.0)), 4.0);
        float waveB = pow(0.5 + 0.5 * sin(vUv.x * 11.0 - uTime * 1.4 + 1.5), 3.0);
        float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 col = mix(uColorPrimary, uColorSecondary, waveA * 0.7 + 0.2);
        col += vec3(0.9, 1.0, 0.98) * waveA * 0.45;
        float alpha = endFade * (0.28 + waveA * 0.52 + waveB * 0.2 + uBranchSpread * 0.22);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}
