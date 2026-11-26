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

test.describe('Prompt 8 Checkout, Signed Webhook, Ticket QR, Offline PWA & Finance Admin', () => {
  test('blocks unpaid/unapproved gates, then completes hosted sandbox checkout, issues opaque QR pass, and renders Finance Admin', async ({
    page,
    context,
    request,
  }) => {
    const buyerId = 'e2e80000-0000-4000-8000-000000000001';
    const buyerEmail = `buyer.p8.${Date.now()}@jodhpur.edu.in`;

    // 1. Ensure launch gates start BLOCKED -> submit & hold application via UI
    await setHarnessSession(context, request, {
      id: buyerId,
      email: buyerEmail,
      fullName: 'Vikram Shekhawat',
      roles: [],
      aal: 'aal1',
      accountTypes: ['student'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      paidLaunchGatesAllowed: false,
    });

    await page.goto('/register?flow=application', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Competitor/i }).click();
    await page.getByLabel(/Confirmed 18\+ years/i).check();
    await page.getByLabel(/Robotics/i).check();
    await page.getByLabel(/I have reviewed the/i).check();
    await page.getByRole('button', { name: 'Submit Application' }).click();
    await expect(page.getByTestId('application-save-status')).toContainText('Application submitted');

    // Admin staff approves + holds seat
    await setHarnessSession(context, request, {
      id: 'reg80000-0000-4000-8000-000000000002',
      email: 'reg.p8@sinverse.in',
      fullName: 'Reg Officer',
      roles: ['registration', 'director'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/admin/registrations', { waitUntil: 'networkidle' });
    const appRow = page.locator('[data-testid^="reg-row-"]', { hasText: buyerEmail }).first();
    const rowTestId = await appRow.getAttribute('data-testid');
    const appId = rowTestId!.replace('reg-row-', '');
    await appRow.getByRole('button', { name: /Approve & Create Hold/i }).click();
    await expect(page.getByTestId('admin-reg-feedback')).toContainText('status "held"');

    // 2. Buyer opens /checkout/[id] while launch gates are UNAPPROVED -> must be blocked cleanly
    await setHarnessSession(context, request, {
      id: buyerId,
      email: buyerEmail,
      fullName: 'Vikram Shekhawat',
      roles: [],
      aal: 'aal1',
      accountTypes: ['student'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      paidLaunchGatesAllowed: false,
    });
    await page.goto(`/checkout/${appId}`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('launch-gates-blocked-banner')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Proceed to Hosted Checkout' })).toBeDisabled();

    // 3. Approve launch gates -> Buyer completes Sandbox Signed Webhook checkout
    await setHarnessSession(context, request, {
      id: buyerId,
      email: buyerEmail,
      fullName: 'Vikram Shekhawat',
      roles: [],
      aal: 'aal1',
      accountTypes: ['student'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      paidLaunchGatesAllowed: true,
    });
    await page.goto(`/checkout/${appId}`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('server-payable-total')).toContainText('399');

    const checkoutAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      checkoutAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);

    await page.getByRole('button', { name: 'Proceed to Hosted Checkout' }).click();
    await expect(page.getByRole('button', { name: 'Simulate Signed Webhook: Paid' })).toBeVisible();
    await page.getByRole('button', { name: 'Simulate Signed Webhook: Paid' }).click();

    await expect(page.getByText('Order Captured & Festival Pass Issued')).toBeVisible();
    await page.getByRole('link', { name: 'View Digital Pass & QR' }).click();
    await page.waitForURL('**/dashboard');

    // 4. Tickets tab renders opaque 2:3 PassTicketCard & Offline PWA sync banner
    await page.getByRole('tab', { name: /Passes|Ticket/i }).click();
    await expect(page.locator('[data-testid^="pass-ticket-card-"]')).toBeVisible();
    await expect(page.getByTestId('offline-sync-banner')).toBeVisible();

    await page.getByRole('button', { name: 'Sync Offline Pass' }).click();
    await expect(page.getByTestId('offline-sync-banner')).toContainText('Last synced:');

    // 5. Switch to Finance Officer -> view /admin/finance, Tax Blocker & Reconciliation
    await setHarnessSession(context, request, {
      id: 'fin80000-0000-4000-8000-000000000003',
      email: 'finance.p8@sinverse.in',
      fullName: 'Priya Finance',
      roles: ['finance'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/admin/finance', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Finance, Ledger & Refunds/i })).toBeVisible();
    await expect(page.getByTestId('tax-invoice-blocker')).toContainText('GST');
    await expect(page.getByText(buyerEmail)).toBeVisible();
    await page.getByRole('button', { name: 'Run Provider Reconciliation' }).click();
    await expect(page.getByText('Latest Reconciliation Report')).toBeVisible();

    const financeAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      financeAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);
  });
});
