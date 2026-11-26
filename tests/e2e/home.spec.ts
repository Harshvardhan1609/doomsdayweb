import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const FORBIDDEN_FRANCHISE_TERMS = [
  'Wakanda',
  'Kamar-Taj',
  'Sakaar',
  'Nidavellir',
  'Asgard',
  'Knowhere',
  'S.H.I.E.L.D.',
  'Bifrost',
  'Avenger',
  'Infinity',
];

test.describe('Homepage v0 Acceptance', () => {
  test('renders full 2D homepage with JavaScript disabled and shows no franchise names', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'THE LAST PROTOCOL' })).toBeVisible();
    await expect(page.getByText('Build the future. Defend your world.')).toBeVisible();
    await expect(page.getByText(/24–25 December 2026/)).toBeVisible();

    // All six original zone names must be visible; no franchise names
    for (const originalZone of ['Forge', 'Sanctum', 'Arena', 'Foundry', 'Citadel', 'Bazaar']) {
      await expect(page.getByRole('heading', { name: originalZone })).toBeVisible();
    }

    const bodyText = await page.locator('body').innerText();
    for (const term of FORBIDDEN_FRANCHISE_TERMS) {
      expect(bodyText).not.toContain(term);
    }

    // Disclaimer and organiser badge present
    await expect(
      page.getByText(/An independent festival by SIN School of AI\. Not affiliated with Marvel/),
    ).toBeVisible();

    await context.close();
  });

  test('passes axe WCAG 2.2 AA with 0 serious or critical issues', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    const seriousOrCritical = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(seriousOrCritical).toEqual([]);
  });

  test('keyboard reaches every primary nav item and EN/HI toggle switches locale', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Tab through skip link and header controls until every primary nav item has been focused
    const expectedNavLabels = ['Events', 'Schedule', 'Passes', 'Institutions'];
    const reachedLabels = new Set<string>();

    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const activeText = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
      if (expectedNavLabels.includes(activeText)) {
        reachedLabels.add(activeText);
      }
      if (reachedLabels.size === expectedNavLabels.length) break;
    }

    expect(Array.from(reachedLabels)).toEqual(expect.arrayContaining(expectedNavLabels));

    // Toggle to Hindi
    await page.getByRole('button', { name: 'हिं' }).click();
    await expect(page.getByText('ब्लैकआउट से पहले बनाओ। अपनी दुनिया की रक्षा करो।')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

    // Toggle back to English
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByText('Build the future. Defend your world.')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
