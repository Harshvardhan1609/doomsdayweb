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

const ALL_PUBLIC_ROUTES = [
  '/events',
  '/events/hackathon',
  '/worlds/invention',
  '/schedule',
  '/passes',
  '/institutions',
  '/doom-army',
  '/marketplace',
  '/sponsors',
  '/about',
  '/faq',
  '/contact',
  '/accessibility',
  '/rules',
  '/rules/hackathon',
  '/privacy',
  '/terms',
  '/refunds',
  '/register',
];

test.describe('Prompt 4 Public Routes, CMS & Interest Flow', () => {
  test('events directory lists all 19 categories, keeps esports on permission hold, and /results is 404', async ({
    page,
  }) => {
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: /EVENTS DIRECTORY/i })).toBeVisible();

    // All 19 source events appear
    await expect(page.locator('article')).toHaveCount(19);
    await expect(page.getByRole('heading', { name: 'Hackathon' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'BGMI Tournament' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'VALORANT Tournament' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Robotics (Line Follower / Obstacle Rescue)' }),
    ).toBeVisible();

    // Esports shows Permission pending — register interest and NO buy button
    const permissionNotices = page.getByText('Permission pending — register interest');
    await expect(permissionNotices.first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Buy|Checkout/i })).toHaveCount(0);

    // Event detail shows To be announced for unconfirmed prize and rubric
    await page.goto('/events/hackathon');
    await expect(page.getByRole('heading', { name: 'Hackathon' })).toBeVisible();
    await expect(page.getByText('To be announced').first()).toBeVisible();
    await expect(page.getByText(/Scoring Rubric/i)).toBeVisible();

    // /results is hidden (404) when public_results_enabled is false
    const resultsRes = await page.goto('/results');
    expect(resultsRes?.status()).toBe(404);
  });

  test('passes WCAG 2.2 AA (0 serious/critical) across key public routes and supports Hindi toggle', async ({
    page,
  }) => {
    // Representative check across light legal surface, dark filterable directory, schedule, passes, registration
    for (const route of ['/events', '/passes', '/schedule', '/institutions', '/doom-army', '/marketplace', '/sponsors', '/rules', '/privacy', '/register']) {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(severe, `Axe violations on ${route}`).toEqual([]);
    }

    // Check remaining public routes render non-500 without errors
    for (const route of ALL_PUBLIC_ROUTES) {
      const res = await page.goto(route);
      expect(res?.status(), `HTTP status on ${route}`).toBeLessThan(400);
    }

    // Hindi toggle renders Hindi copy cleanly on /events and /rules
    await page.goto('/events');
    await page.getByRole('button', { name: 'हिं', exact: true }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /इवेंट्स निर्देशिका/ })).toBeVisible();

    // Reset locale to English
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await page.waitForLoadState('networkidle');
  });

  test('interest form saves idempotently with queued outbox and shows in /admin/interest', async ({
    page,
    context,
    request,
  }) => {
    const email = `e2e.interest.${Date.now()}@jodhpur.edu.in`;
    await page.goto('/register?event=hackathon');

    await page.getByLabel(/Full Name/i).fill('Vikram Solanki');
    await page.getByLabel(/Email Address/i).fill(email);
    await page.getByLabel(/Required: I agree to receive transactional/i).check();
    await page.getByRole('button', { name: 'Register Interest' }).click();

    await expect(page.getByTestId('interest-confirmation')).toBeVisible();
    await expect(page.getByText('queued', { exact: true })).toBeVisible();

    // Duplicate email submission updates same record rather than duplicating
    await page.getByRole('button', { name: /Edit \/ Resubmit Details/i }).click();
    await page.getByLabel(/Full Name/i).fill('Vikram S. Rathore');
    await page.getByRole('button', { name: 'Register Interest' }).click();
    await expect(page.getByRole('heading', { name: 'Interest Registration Updated' })).toBeVisible();

    // Verify in /admin/interest as authenticated director/registration staff
    await setHarnessSession(context, request, {
      id: '22222222-2222-4222-8222-222222220001',
      email: 'director.e2e@sinverse.in',
      fullName: 'Director E2E',
      roles: ['director', 'content_editor', 'registration'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });

    await page.goto('/admin/interest');
    await expect(page.getByText('Vikram S. Rathore')).toHaveCount(1);
    await expect(page.getByText(email)).toHaveCount(1);
  });

  test('CMS price update and publish reflects immediately on /passes', async ({
    page,
    context,
    request,
  }) => {
    await setHarnessSession(context, request, {
      id: '22222222-2222-4222-8222-222222220001',
      email: 'director.e2e@sinverse.in',
      fullName: 'Director E2E',
      roles: ['director', 'content_editor', 'finance'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });

    await page.goto('/admin/cms');
    await expect(page.getByRole('heading', { name: /Staff CMS/i })).toBeVisible();

    await page.getByLabel('Pass Type').selectOption('day');
    await page.getByLabel('Public Rate (₹ INR)').fill('349');
    await page.getByLabel('Institution Rate (₹ INR)').fill('319');
    await page.getByTestId('cms-save-price-btn').click();
    await expect(page.getByTestId('cms-feedback')).toContainText('Public /passes updated');

    await page.goto('/passes');
    await expect(page.getByText('₹349').first()).toBeVisible();
    await expect(page.getByText('₹319').first()).toBeVisible();
  });
});
