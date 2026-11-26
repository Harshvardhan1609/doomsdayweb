export const MOTION_TOKENS = {
  micro: {
    durationMs: 120,
    easing: 'cubic-bezier(0.2, 0, 0, 1)',
  },
  ui: {
    durationMs: 240,
    easing: 'cubic-bezier(0.2, 0, 0, 1)',
  },
  reveal: {
    durationMs: 600,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  camera: {
    minMs: 1600,
    defaultMs: 2000,
    maxMs: 2400,
    easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
  },
  cinematic: {
    minMs: 4000,
    defaultMs: 4800,
    maxMs: 6000,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  },
  reducedMotionFadeMs: 150,
} as const;
