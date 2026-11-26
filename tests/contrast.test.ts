import { describe, expect, it } from 'vitest';
import { USED_CONTRAST_PAIRS } from '@/lib/config/tokens';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function channelLuminance(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('WCAG 2.2 AA Contrast Audit', () => {
  it('ensures every colour pair used in the UI passes WCAG 2.2 AA', () => {
    for (const pair of USED_CONTRAST_PAIRS) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      const minRequired = pair.level === 'normal-text' ? 4.5 : 3.0;
      expect(
        ratio,
        `${pair.name} (${pair.fg} on ${pair.bg}) contrast ${ratio.toFixed(2)}:1 < ${minRequired}:1`,
      ).toBeGreaterThanOrEqual(minRequired);
    }
  });
});
