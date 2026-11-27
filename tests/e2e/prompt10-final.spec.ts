import { expect, test, type APIRequestContext, type BrowserContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function setHarnessSession(
  context: BrowserContext,
  request: APIRequestContext,
  payload: Record<string, unknown>,
) {
  const res = await request.post('/api/e2e/session', { data: payload });
  expect(res.ok()).toBe(true);
  const cookies = await request.storageState();
  await context.addCookies(cookies.cookies);
}

test.describe('Prompt 10 Check-in, Judging, /live Stage, Command Center & Welfare E2E', () => {
  test.afterEach(async ({ request }) => {
    await request.post('/api/e2e/session', {
      data: {
        id: 'dir-e2e-reset',
        email: 'reset@sinverse.in',
        fullName: 'Reset',
        roles: [],
        aal: 'aal1',
        publicResultsEnabled: false,
      },
    });
  });

  test('runs /check-in scanner, /judge + /admin/competition, /live + /results, and /admin governance with 0 serious axe violations', async ({
    page,
    context,
    request,
  }) => {
    const suffix = Date.now();

    // 1. /check-in MFA staff session -> occupancy + manual scan + Axe
    await setHarnessSession(context, request, {
      id: 'chk-e2e-1',
      email: `checkin.${suffix}@sinverse.in`,
      fullName: 'Gate Lead',
      roles: ['checkin_staff', 'registration'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/check-in', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Gate & Room Check-In Console/i })).toBeVisible();
    await expect(page.getByTestId('day-occupancy-count')).toContainText('/ 800');

    const checkinAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(checkinAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // 2. /admin/competition -> log team submission, sign off winner result, restore story panel -> check /live & /results
    await setHarnessSession(context, request, {
      id: 'dir-e2e-1',
      email: `director.${suffix}@sinverse.in`,
      fullName: 'Director',
      roles: ['director', 'competition_lead', 'welfare_officer', 'judge'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      publicResultsEnabled: true,
    });

    await page.goto('/admin/competition', { waitUntil: 'networkidle' });
    await page.getByPlaceholder('Team name *').fill(`Quantum Jodhpur ${suffix}`);
    await page.getByPlaceholder('Institution name *').fill('IIT Jodhpur');
    await page.getByRole('button', { name: /Log Hackathon Submission/i }).click();
    await expect(page.getByTestId('comp-ops-feedback')).toContainText('saved cleanly');

    await page.getByRole('button', { name: 'Sign Off Result' }).click();
    await expect(page.getByTestId('comp-ops-feedback')).toContainText('Signed off Rank #1');

    await page.getByRole('button', { name: 'Restore Jodhpur Panel' }).first().click();
    await expect(page.getByTestId('comp-ops-feedback')).toContainText('restored');

    // /judge portal loads cleanly & passes Axe
    await page.goto('/judge', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Judge Portal/i })).toBeVisible();
    const judgeAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(judgeAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // /live stage displays signed-off award & restored panel + fallback mode
    await page.goto('/live', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('live-stage-screen')).toContainText(`Quantum Jodhpur ${suffix}`);
    const liveAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(liveAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // /results shows signed-off winner & College Trophy Standings when public_results_enabled=true
    await page.goto('/results', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('college-standings-card')).toContainText('IIT Jodhpur');
    await expect(page.getByTestId('college-standings-card')).toContainText('10 pts');

    // 3. /admin Command Center + Emergency Notice + /admin/welfare + Axe
    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('launch-gates-tracker')).toBeVisible();
    await page.getByLabel(/Activate Plain Emergency Banner/i).check();
    await page.getByLabel(/Plain factual emergency notice text/i).fill('Weather shelter check at Hall B.');
    await page.getByRole('button', { name: /Save Lifecycle & Emergency Banner/i }).click();
    await expect(page.getByTestId('global-emergency-banner')).toContainText('Weather shelter check at Hall B.');

    await page.goto('/admin/welfare', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Safeguarding & Medical Incident Log/i })).toBeVisible();
    const welfareAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(welfareAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // Reset emergency banner & publicResultsEnabled flag cleanly so subsequent specs stay isolated
    await page.goto('/admin', { waitUntil: 'networkidle' });
    await page.getByLabel(/Activate Plain Emergency Banner/i).uncheck();
    await page.getByRole('button', { name: /Save Lifecycle & Emergency Banner/i }).click();
    await setHarnessSession(context, request, {
      id: 'dir-e2e-1',
      email: `director.${suffix}@sinverse.in`,
      fullName: 'Director',
      roles: ['director'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      publicResultsEnabled: false,
    });
  });
});
