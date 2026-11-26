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

test.describe('Prompt 3 Auth, Onboarding, Role Matrix & Axe Acceptance', () => {
  test('login page renders cleanly and passes axe WCAG 2.2 AA', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'SIGN IN TO SINVERSE' })).toBeVisible();
    // Phone OTP hidden when provider not configured
    await expect(page.getByText('Send SMS code')).toHaveCount(0);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);
  });

  test('onboarding -> dashboard works for student/captain account types with under-18 notice and passes axe', async ({
    page,
    context,
    request,
  }) => {
    await setHarnessSession(context, request, {
      id: '11111111-1111-4111-8111-111111110001',
      email: 'student.alpha@jodhpur.edu.in',
      fullName: '',
      roles: [],
      aal: 'aal1',
      accountTypes: [],
      onboardingCompletedAt: null,
    });

    await page.goto('/onboarding');
    await expect(page.getByRole('heading', { name: 'COMPLETE YOUR PROTOCOL PROFILE' })).toBeVisible();

    // Axe on onboarding
    const onbAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      onbAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    // Select Student + Institution Captain, fill details, leave under-18 to verify guardian notice
    await page.getByRole('button', { name: /Institution Captain/i }).click();
    await page.getByLabel(/Full name/i).fill('Ananya Rathore');
    await page.getByLabel(/Request new institution/i).fill('Jodhpur Model School');
    await expect(
      page.getByText(/Guardian consent & faculty escort required for under-18 participants/i),
    ).toBeVisible();

    await page.getByRole('button', { name: /Save & continue to dashboard/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: 'PARTICIPANT COMMAND CENTER' })).toBeVisible();
    await expect(page.getByText(/Under-18 Guardian Consent & Faculty Escort Flag Active/i)).toBeVisible();

    // True empty state on Tickets tab
    await page.getByRole('tab', { name: 'Tickets' }).click();
    await expect(page.getByText('No tickets yet — sales open after approval.')).toBeVisible();

    // Axe on dashboard
    const dashAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      dashAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);
  });

  test('staff AAL1 session is refused on /admin and routed to /mfa; AAL2 role matrix and audit work', async ({
    page,
    context,
    request,
  }) => {
    // 1. AAL1 staff session must be refused on /admin and redirected to /mfa
    await setHarnessSession(context, request, {
      id: '22222222-2222-4222-8222-222222220001',
      email: 'director@sinverse.in',
      fullName: 'Festival Director',
      roles: ['super_admin'],
      aal: 'aal1',
      accountTypes: ['faculty'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/mfa/);
    await expect(page.getByRole('heading', { name: 'STAFF MULTI-FACTOR AUTHENTICATION' })).toBeVisible();

    // 2. Judge (AAL2) can reach /judge, but gets /forbidden on /admin/flags and /check-in
    await setHarnessSession(context, request, {
      id: '22222222-2222-4222-8222-222222220002',
      email: 'judge@sinverse.in',
      fullName: 'Panel Judge',
      roles: ['judge'],
      aal: 'aal2',
      accountTypes: [],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });

    await page.goto('/judge');
    await expect(page.getByRole('heading', { name: 'COMPETITION SCORING DESK' })).toBeVisible();

    await page.goto('/admin/flags');
    await expect(page).toHaveURL(/\/forbidden$/);

    await page.goto('/check-in');
    await expect(page).toHaveURL(/\/forbidden$/);

    // 3. super_admin (AAL2) accesses /admin, grants role & toggles flag -> writes audit_log, passes axe
    await setHarnessSession(context, request, {
      id: '22222222-2222-4222-8222-222222220001',
      email: 'director@sinverse.in',
      fullName: 'Festival Director',
      roles: ['super_admin'],
      aal: 'aal2',
      accountTypes: ['faculty'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'ADMIN OVERVIEW' })).toBeVisible();

    const adminAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      adminAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    // Grant role and verify audit row
    await page.goto('/admin/users');
    await page.getByRole('button', { name: 'Grant role' }).nth(1).click();
    await page.getByLabel(/Audit reason/i).fill('Verified registration desk coordinator');
    await page.getByRole('button', { name: 'Confirm grant' }).click();
    await expect(page.getByText('registration').first()).toBeVisible();

    // Toggle flag with reason and verify audit log
    await page.goto('/admin/flags');
    await page.getByRole('button', { name: 'Enable flag' }).first().click();
    await page.getByLabel(/Reason for change/i).fill('E2E verified audit flag toggle');
    await page.getByRole('button', { name: /Apply & write audit/i }).click();

    await page.goto('/admin/audit');
    await expect(page.getByText('feature_flags').first()).toBeVisible();
    await expect(page.getByText('role_assignments').first()).toBeVisible();
  });
});
