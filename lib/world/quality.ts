import { getGPUTier } from 'detect-gpu';

export type UserQualityPreference = 'auto' | 'lite' | 'medium' | 'cinematic';
export type ResolvedQualityTier = 'lite' | 'medium' | 'cinematic';

export interface TierCapabilities {
  tier: ResolvedQualityTier;
  useWebGL: boolean;
  dpr: [number, number];
  dustCount: number;
  shadows: boolean;
  reflections: boolean;
  postProcessing: boolean;
  godRaysMode: 'none' | 'cones' | 'cones+bloom';
  maxTextureSize: number;
}

export function computeTierCaps(
  tier: ResolvedQualityTier,
  isMobile: boolean,
): TierCapabilities {
  if (tier === 'lite') {
    return {
      tier: 'lite',
      useWebGL: false,
      dpr: [1, 1],
      dustCount: 0,
      shadows: false,
      reflections: false,
      postProcessing: false,
      godRaysMode: 'none',
      maxTextureSize: 1024,
    };
  }

  if (tier === 'medium') {
    return {
      tier: 'medium',
      useWebGL: true,
      dpr: isMobile ? [1, 1.25] : [1, 1.5],
      // Budget §2: dust 500 mobile Medium, 1500 desktop Medium; shadows & reflections off on mobile Medium
      dustCount: isMobile ? 500 : 1500,
      shadows: !isMobile,
      reflections: false,
      postProcessing: !isMobile,
      godRaysMode: 'cones',
      maxTextureSize: isMobile ? 1024 : 2048,
    };
  }

  return {
    tier: 'cinematic',
    useWebGL: true,
    dpr: isMobile ? [1, 1.5] : [1, 2],
    dustCount: isMobile ? 1500 : 3000,
    shadows: true,
    reflections: !isMobile,
    postProcessing: true,
    godRaysMode: isMobile ? 'cones' : 'cones+bloom',
    maxTextureSize: isMobile ? 1024 : 2048,
  };
}

export function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export async function isLowResourceEnvironment(): Promise<{
  forceLite: boolean;
  reason: string | null;
  isMobile: boolean;
}> {
  if (typeof window === 'undefined') {
    return { forceLite: true, reason: 'ssr', isMobile: false };
  }

  const isMobile = window.matchMedia('(max-width: 767px)').matches;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return { forceLite: true, reason: 'reduced-motion', isMobile };
  }

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    getBattery?: () => Promise<{ charging: boolean; level: number }>;
  };

  if (nav.connection?.saveData) {
    return { forceLite: true, reason: 'save-data', isMobile };
  }

  if (typeof nav.getBattery === 'function') {
    try {
      const battery = await nav.getBattery();
      if (!battery.charging && battery.level <= 0.2) {
        return { forceLite: true, reason: 'low-battery', isMobile };
      }
    } catch {
      // Ignore unsupported battery API errors
    }
  }

  if (!checkWebGLSupport()) {
    return { forceLite: true, reason: 'webgl-unavailable', isMobile };
  }

  return { forceLite: false, reason: null, isMobile };
}

export async function detectInitialQualityTier(): Promise<{
  resolved: ResolvedQualityTier;
  isMobile: boolean;
  gpuTier: number;
  reason: string | null;
}> {
  const env = await isLowResourceEnvironment();
  if (env.forceLite) {
    return { resolved: 'lite', isMobile: env.isMobile, gpuTier: 0, reason: env.reason };
  }

  try {
    const result = await getGPUTier();
    if (result.tier === 0 || result.type === 'BENCHMARK' && (result.fps ?? 60) < 20) {
      return {
        resolved: 'lite',
        isMobile: result.isMobile ?? env.isMobile,
        gpuTier: result.tier,
        reason: 'gpu-tier-0',
      };
    }
    if (result.tier >= 3 && !(result.isMobile ?? env.isMobile)) {
      return {
        resolved: 'cinematic',
        isMobile: false,
        gpuTier: result.tier,
        reason: null,
      };
    }
    return {
      resolved: 'medium',
      isMobile: result.isMobile ?? env.isMobile,
      gpuTier: result.tier,
      reason: null,
    };
  } catch {
    return {
      resolved: env.isMobile ? 'lite' : 'medium',
      isMobile: env.isMobile,
      gpuTier: 1,
      reason: 'detect-fallback',
    };
  }
}
