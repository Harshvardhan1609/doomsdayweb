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

test.describe('Prompt 9 Doom Army, Marketplace 24 Bays & Sponsors CRM E2E', () => {
  test('enforces Doom Army email gate -> web intake, shift coverage, certificate verification, 24-bay marketplace, and published sponsor wall', async ({
    page,
    context,
    request,
  }) => {
    const suffix = Date.now();

    // 1. Doom Army: while volunteer_web_intake_enabled=false, /doom-army/apply shows official email-only route
    await setHarnessSession(context, request, {
      id: 'vol-e2e-u1',
      email: `vol.${suffix}@jodhpur.edu.in`,
      fullName: 'Riya Rathore',
      roles: [],
      aal: 'aal1',
      accountTypes: ['volunteer'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      volunteerWebIntakeEnabled: false,
    });
    await page.goto('/doom-army/apply', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('volunteer-email-only-notice')).toContainText('ceo@sintechnologies.in');

    // Enable web intake -> submit under-18 volunteer
    await setHarnessSession(context, request, {
      id: 'vol-e2e-u1',
      email: `vol.${suffix}@jodhpur.edu.in`,
      fullName: 'Riya Rathore',
      roles: [],
      aal: 'aal1',
      accountTypes: ['volunteer'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
      volunteerWebIntakeEnabled: true,
    });
    await page.goto('/doom-army/apply', { waitUntil: 'networkidle' });
    await page.getByLabel(/Full Name/i).fill('Riya Rathore');
    await page.getByLabel(/^Email/i).fill(`riya.vol.${suffix}@school.in`);
    await page.getByLabel(/Mobile Number/i).fill(`98290${String(suffix).slice(-5)}`);
    await page.getByLabel(/Institution/i).fill('DPS Jodhpur Class 11');
    await page.getByLabel(/Age 18\+/i).selectOption('no');
    await page.getByRole('button', { name: 'Submit Volunteer Application' }).click();
    await expect(page.getByTestId('volunteer-apply-status')).toContainText('submitted');

    // Volunteer Lead opens /admin/volunteers -> assigns shift, logs hours, issues cert -> public verify works
    await setHarnessSession(context, request, {
      id: 'lead-e2e-1',
      email: 'vol.lead@sinverse.in',
      fullName: 'Captain Aarav Lead',
      roles: ['volunteer_lead'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/admin/volunteers', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid^="vol-row-"]', { hasText: 'Riya Rathore' }).first()).toBeVisible();
    await expect(page.getByText('UNDER-18 RESTRICTED').first()).toBeVisible();

    const volAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(volAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.getByRole('button', { name: 'Assign Volunteer to Post × Shift' }).click();
    await expect(page.getByTestId('volunteer-ops-feedback')).toContainText('Shift assignment saved');

    await page.getByRole('button', { name: 'Log 6h Service + Drills' }).first().click();
    await expect(page.getByTestId('volunteer-ops-feedback')).toContainText('handover log updated');

    await page.getByRole('button', { name: 'Issue Certificate' }).first().click();
    const certLink = page.locator('a[href^="/verify/SINV-VOL-2026-"]').first();
    await expect(certLink).toBeVisible();
    const certHref = await certLink.getAttribute('href');

    await page.goto(certHref!, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('certificate-verify-card')).toContainText('Riya Rathore');

    // 2. Marketplace: submit vendor -> verify hidden publicly until approved & allocated on Creator Bay (sponsor bay locked!)
    await page.goto('/marketplace', { waitUntil: 'networkidle' });
    const mktBiz = `Marwar Makers ${suffix}`;
    await page.getByLabel(/Organisation \/ Brand Name/i).fill(mktBiz);
    await page.getByLabel(/Contact Person/i).fill('Devraj Solanki');
    await page.getByLabel(/^Email/i).fill(`devraj.${suffix}@makers.in`);
    await page.getByLabel(/Mobile Phone/i).fill(`98100${String(suffix).slice(-5)}`);
    await page.getByLabel(/Products \/ Menu Summary/i).fill('Original sci-fi art zines and metal pins');
    await page.getByLabel(/Named Staff Credential #1/i).fill('Devraj Solanki');
    await page.getByLabel(/I confirm zero prohibited goods/i).check();
    await page.getByRole('button', { name: 'Submit Exhibitor Application' }).click();
    await expect(page.getByTestId('vendor-apply-status')).toContainText('submitted');

    // Before approval, business name MUST NOT appear in public exhibitors directory
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('public-exhibitors-directory')).not.toContainText(mktBiz);

    await setHarnessSession(context, request, {
      id: 'svm-e2e-1',
      email: 'svm@sinverse.in',
      fullName: 'Sponsor Vendor Mgr',
      roles: ['sponsor_vendor_manager'],
      aal: 'aal2',
      accountTypes: ['visitor'],
      onboardingCompletedAt: '2026-11-26T00:00:00.000Z',
    });
    await page.goto('/admin/marketplace', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('bay-tile-sponsor-01')).toContainText('NOT FOR PAID SALE');

    const mktAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(mktAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.getByRole('button', { name: 'Approve Vendor' }).first().click();
    await expect(page.getByTestId('marketplace-ops-feedback')).toContainText('approved');
    await page.locator('[data-testid="bay-tile-creator-01"]').getByRole('button', { name: 'Allocate Bay' }).click();
    await expect(page.getByTestId('marketplace-ops-feedback')).toContainText('deposit liability recorded');

    await page.goto('/marketplace', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('public-exhibitors-directory')).toContainText(mktBiz);
    await expect(page.getByTestId('public-exhibitors-directory')).not.toContainText(`devraj.${suffix}@makers.in`);

    // 3. Sponsors CRM -> create Zone Sponsor -> stays hidden until published -> appears cleanly on /sponsors without legal/contract data
    await page.goto('/admin/sponsors', { waitUntil: 'networkidle' });
    const spDisplay = `Desert Tech Partner ${suffix}`;
    await page.getByLabel(/Display Name/i).fill(spDisplay);
    await page.getByLabel(/Legal Entity Name/i).fill('Desert Tech Private Secret Entity');
    await page.getByLabel(/Verified HTTPS Website/i).fill('https://deserttech.example.in');
    await page.getByLabel(/Rights & Contract Evidence/i).fill('Signed MoU 2026');
    await page.getByRole('button', { name: 'Save Sponsor Record' }).click();
    await expect(page.getByTestId('sponsor-ops-feedback')).toContainText('Sponsor added');

    await page.goto('/sponsors', { waitUntil: 'networkidle' });
    await expect(page.getByText(spDisplay)).toHaveCount(0);

    await page.goto('/admin/sponsors', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Approve Asset' }).first().click();
    await page.getByRole('button', { name: 'Publish Logo' }).first().click();

    await page.goto('/sponsors', { waitUntil: 'networkidle' });
    await expect(page.getByText(spDisplay, { exact: true })).toBeVisible();
    await expect(page.getByText('Desert Tech Private Secret Entity')).toHaveCount(0);

    const sponsorsAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(sponsorsAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  });
});
