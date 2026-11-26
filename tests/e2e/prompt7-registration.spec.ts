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

test.describe('Prompt 7 Registration Flows, Clash Engine, Hold & Scoping', () => {
  test('student flow enforces live clash rules, versions drafts, isolates user B, and creates admin hold', async ({
    page,
    context,
    request,
  }) => {
    const userAId = 'aaaa1111-1111-4111-8111-111111110001';
    const userAEmail = `student.reg.${Date.now()}@jodhpur.edu.in`;
    await setHarnessSession(context, request, {
      id: userAId,
      email: userAEmail,
      fullName: 'Aarav Rathore',
      roles: [],
      aal: 'aal1',
      accountTypes: ['student'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });

    await page.goto('/register?flow=application', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Festival Pass Application & Roster' })).toBeVisible();

    // Axe check on full 2D application page
    const regAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      regAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    // Choose Day Access + Ideathon -> instant clash engine denies it before submission!
    await page.getByRole('button', { name: /^Day Access/i }).click();
    await page.getByLabel(/Ideathon/i).check();
    await expect(page.getByTestId('clash-engine-status')).toContainText('requires attendance on both days');
    await expect(page.getByRole('button', { name: 'Submit Application' })).toBeDisabled();

    // Switch cleanly to Competitor + mark 18+ + Robotics + common Painting
    await page.getByLabel(/Ideathon/i).uncheck();
    await page.getByRole('button', { name: /Competitor/i }).click();
    await page.getByLabel(/Confirmed 18\+ years/i).check();
    await page.getByLabel(/Robotics/i).check();
    await page.getByLabel(/Painting/i).check();
    await expect(page.getByTestId('clash-engine-status')).toContainText('Schedule & eligibility check passed');

    // Save resumable draft v1
    await page.getByRole('button', { name: 'Save Draft' }).click();
    await expect(page.getByTestId('application-save-status')).toContainText('draft v1', { timeout: 15_000 });

    // Accept plain terms & submit -> bumps to v2 & queues outbox email
    await page.getByLabel(/I have reviewed the/i).check();
    await page.getByRole('button', { name: 'Submit Application' }).click();
    await expect(page.getByTestId('application-save-status')).toContainText('draft v2', { timeout: 15_000 });

    // Reload /dashboard as User B -> User B MUST NOT see User A's application
    await setHarnessSession(context, request, {
      id: 'bbbb2222-2222-4222-8222-222222220002',
      email: 'other.user@jodhpur.edu.in',
      fullName: 'Other User',
      roles: [],
      aal: 'aal1',
      accountTypes: ['student'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/dashboard');
    await expect(page.getByText(userAEmail)).toHaveCount(0);

    // Log in as Registration / Director staff (AAL2) -> see submission in /admin/registrations & create 24h Hold
    await setHarnessSession(context, request, {
      id: 'dddd3333-3333-4333-8333-333333330003',
      email: 'reg.officer@sinverse.in',
      fullName: 'Reg Officer',
      roles: ['registration', 'director'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/admin/registrations', { waitUntil: 'networkidle' });
    await expect(page.getByText(userAEmail)).toBeVisible();

    const adminAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      adminAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    // Approve & create hold
    await page.getByRole('button', { name: /Approve & Create Hold/i }).first().click();
    await expect(page.getByTestId('admin-reg-feedback')).toContainText('status "held"');

    // Return to User A's /dashboard -> verify held status shows launch-gate message while paid_sales_enabled=false
    await setHarnessSession(context, request, {
      id: userAId,
      email: userAEmail,
      fullName: 'Aarav Rathore',
      roles: [],
      aal: 'aal1',
      accountTypes: ['student'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/dashboard');
    await expect(page.getByText('Approved — payment opens after launch approval')).toBeVisible();
  });
});
