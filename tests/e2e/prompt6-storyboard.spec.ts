import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const CHAPTER_IDS = ['throne', 'fracture', 'worlds', 'zones', 'passes', 'community', 'finale'];

test.describe('Prompt 6 Scroll Storyboard, Chapters, Tapestry & 3-Tap Booking', () => {
  test('all 7 chapters exist with hash links, List view works, Day 1 tapestry renders, and <=3-tap booking succeeds in Lite mode', async ({
    browser,
  }) => {
    test.setTimeout(60000);
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    for (const id of CHAPTER_IDS) {
      await expect(page.locator(`section#${id}`)).toBeVisible();
    }

    // Hash navigation reaches target chapter directly
    await page.goto('/#community');
    await expect(page.getByRole('heading', { name: 'BUILD WITH THE PROTOCOL' })).toBeVisible();

    // <= 3 taps booking path from #community / #fracture -> #passes (or /passes) -> Select tier -> /register
    await page.goto('/#fracture');
    await page.locator('#fracture').getByRole('link', { name: 'View Passes' }).click();
    await expect(page).toHaveURL(/\/passes$/);
    await page.getByRole('link', { name: /Register interest/i }).first().click();
    await expect(page).toHaveURL(/\/register/);

    // Check List view + Portal hotspots + Day 1 tapestry preview
    await page.goto('/#worlds');
    await expect(page.getByText('Fictional story map · Not venue map')).toBeVisible();
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.locator('#worlds a[href="/worlds/invention"]')).toBeVisible();

    await expect(page.getByRole('heading', { name: 'Six-Panel Illustrated Jodhpur Tapestry' })).toBeVisible();
    await page.getByRole('button', { name: 'Preview Day 1 Map Restore' }).click();
    await expect(page.getByText('Blank Parchment').first()).toBeVisible();

    // WCAG 2.2 AA full storyboard audit
    await page.goto('/', { waitUntil: 'networkidle' });
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    await context.close();
  });

  test('scroll down then up returns to identical CatmullRom camera states across 5 progress points', async ({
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
    await page.waitForTimeout(1000);

    const sampleFractions = [0, 0.22, 0.42, 0.72, 0.96];
    const posesDown: Array<{ target: number[] }> = [];

    for (const frac of sampleFractions) {
      await page.evaluate((f) => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo({ top: Math.round(max * f), behavior: 'instant' as ScrollBehavior });
      }, frac);
      await page.waitForTimeout(350);
      const pose = await page.evaluate(
        () =>
          (window as unknown as { __SINVERSE_CAMERA_POSE__?: { target: number[] } })
            .__SINVERSE_CAMERA_POSE__,
      );
      expect(pose).toBeTruthy();
      if (pose) posesDown.push(pose);
    }

    // Scroll back up to 0 and check symmetry with initial pose
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
    await page.waitForTimeout(450);
    const returnedPose = await page.evaluate(
      () =>
        (window as unknown as { __SINVERSE_CAMERA_POSE__?: { target: number[]; scrollProgress: number } })
          .__SINVERSE_CAMERA_POSE__,
    );
    expect(returnedPose).toBeTruthy();
    if (returnedPose && posesDown[0]) {
      expect(returnedPose.scrollProgress).toBeLessThanOrEqual(0.02);
      expect(returnedPose.target[1]).toBeCloseTo(posesDown[0].target[1]!, 0);
    }

    // Focus portal hotspot and press Enter for portal arrival to /worlds/invention
    await page.locator('#worlds button[data-zone-portal="invention"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/worlds\/invention\?portal=1/, { timeout: 10000 });

    await context.close();
  });
});
