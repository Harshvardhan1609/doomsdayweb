import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { computeTierCaps } from '@/lib/world/quality';
import { getWorldAudioManager } from '@/lib/world/audio';
import { resolveChapterFromProgress, triggerNullGlitch, useWorldStore } from '@/lib/world/store';

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('3D Engine Tiers, Null Glitch Guardrails & Bundle Isolation', () => {
  it('enforces exact tier caps for Lite, Medium, and Cinematic', () => {
    const lite = computeTierCaps('lite', true);
    expect(lite.useWebGL).toBe(false);
    expect(lite.dustCount).toBe(0);
    expect(lite.shadows).toBe(false);
    expect(lite.reflections).toBe(false);

    const mobileMed = computeTierCaps('medium', true);
    expect(mobileMed.dpr[1]).toBeLessThanOrEqual(1.5);
    expect(mobileMed.dustCount).toBe(500);
    expect(mobileMed.shadows).toBe(false);
    expect(mobileMed.reflections).toBe(false);

    const desktopMed = computeTierCaps('medium', false);
    expect(desktopMed.dustCount).toBe(1500);

    const desktopCine = computeTierCaps('cinematic', false);
    expect(desktopCine.dpr[1]).toBeLessThanOrEqual(2);
    expect(desktopCine.dustCount).toBe(3000);
    expect(desktopCine.shadows).toBe(true);
    expect(desktopCine.reflections).toBe(true);
    expect(desktopCine.postProcessing).toBe(true);
  });

  it('clamps Null Engine glitch duration <= 600ms, cooldown >= 350ms, and blocks on form routes', () => {
    vi.useFakeTimers();
    const origMatchMedia = window.matchMedia;
    window.matchMedia = (() =>
      ({
        matches: false,
        media: '',
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }) as MediaQueryList);

    try {
      window.history.pushState({}, '', '/register');
      expect(triggerNullGlitch('form-test', 500)).toBe(false);

      window.history.pushState({}, '', '/');
      useWorldStore.setState({ lastGlitchAt: -1000, glitchActive: false });
      expect(triggerNullGlitch('chapter-threat', 1500)).toBe(true);
      expect(useWorldStore.getState().glitchActive).toBe(true);

      // Blocked immediately (cooldown prevents > 3 flashes/sec)
      expect(triggerNullGlitch('spam', 300)).toBe(false);

      // Automatically clears at max 600ms
      vi.advanceTimersByTime(650);
      expect(useWorldStore.getState().glitchActive).toBe(false);
    } finally {
      window.matchMedia = origMatchMedia;
      vi.useRealTimers();
    }
  });

  it('maps storyboard progress deterministically to chapters and keeps audio muted by default', () => {
    expect(resolveChapterFromProgress(0.05)).toBe('throne');
    expect(resolveChapterFromProgress(0.2)).toBe('fracture');
    expect(resolveChapterFromProgress(0.35)).toBe('worlds');
    expect(resolveChapterFromProgress(0.55)).toBe('zones');
    expect(resolveChapterFromProgress(0.72)).toBe('passes');
    expect(resolveChapterFromProgress(0.85)).toBe('community');
    expect(resolveChapterFromProgress(0.97)).toBe('finale');
    expect(getWorldAudioManager().isMuted()).toBe(true);
  });

  it('keeps Three.js and 3D world modules completely isolated from admin, dashboard, and scanner bundles', () => {
    const isolatedDirs = [
      'app/admin',
      'app/dashboard',
      'app/check-in',
      'app/judge',
      'components/admin',
      'components/dashboard',
    ];

    for (const rel of isolatedDirs) {
      for (const file of collectTsFiles(path.resolve(process.cwd(), rel))) {
        const content = fs.readFileSync(file, 'utf8');
        expect(content, `${file} must not import three`).not.toMatch(/from ['"]three/);
        expect(content, `${file} must not import @react-three`).not.toMatch(/from ['"]@react-three/);
        expect(content, `${file} must not import @/components/world`).not.toMatch(/from ['"]@\/components\/world/);
        expect(content, `${file} must not import r3f-perf`).not.toMatch(/from ['"]r3f-perf/);
      }
    }
  });
});
