import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Prompt 5 WebGL Engine, Fallback Tiers & Cleanup', () => {
  test('prefers-reduced-motion starts in Lite mode with 0 <canvas>, working 2D links, and 0 severe axe violations', async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);

    await expect(page.locator('[data-testid="world-canvas-container"]')).toHaveAttribute(
      'data-quality-tier',
      'lite',
    );
    await expect(page.locator('[data-testid="world-canvas-container"] canvas')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'THE LAST PROTOCOL' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Explore events/i })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);
    expect(errors).toEqual([]);
    await context.close();
  });

  test('renders 3D Hall on Medium tier, allows Skip to festival, handles context loss, and cleans up across route changes', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.addInitScript(() => {
      window.localStorage.setItem('sinverse_quality_tier', 'medium');
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="world-canvas-container"] canvas')).toBeVisible({
      timeout: 15000,
    });

    // Skip button works immediately without blocking 2D nav
    const skipBtn = page.getByRole('button', { name: 'Skip to festival' });
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
      await expect(skipBtn).toHaveCount(0);
    }

    // Wait briefly for telemetry metrics window
    await page.waitForTimeout(1200);
    const metrics = await page.evaluate(
      () =>
        (window as unknown as {
          __SINVERSE_3D_METRICS__?: { drawCalls: number; triangles: number; geometries: number };
        }).__SINVERSE_3D_METRICS__,
    );
    expect(metrics).toBeTruthy();
    if (metrics) {
      expect(metrics.drawCalls).toBeLessThanOrEqual(150);
      expect(metrics.triangles).toBeLessThanOrEqual(300000);
    }

    // Route-change loop: navigate to non-immersive route (/events), world route, back to /
    await page.goto('/events', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="world-canvas-container"] canvas')).toHaveCount(0);

    await page.goto('/worlds/invention', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="world-canvas-container"] canvas')).toBeVisible({
      timeout: 15000,
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="world-canvas-container"] canvas')).toBeVisible({
      timeout: 15000,
    });

    const metricsAfterRoundTrip = await page.evaluate(
      () =>
        (window as unknown as {
          __SINVERSE_3D_METRICS__?: { geometries: number; textures: number };
        }).__SINVERSE_3D_METRICS__,
    );
    if (metrics && metricsAfterRoundTrip) {
      expect(metricsAfterRoundTrip.geometries).toBeLessThanOrEqual(metrics.geometries + 2);
    }

    // WebGL context loss fallback exposes Retry 3D cleanly
    await page.evaluate(() => {
      const canvas = document.querySelector('[data-testid="world-canvas-container"] canvas');
      canvas?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    });
    await expect(page.getByText('WebGL Context Paused')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry 3D' })).toBeVisible();

    await context.close();
  });
});
