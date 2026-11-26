import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADMIN_MODULE_ROLES,
  ROUTE_ALLOWED_ROLES,
  STAFF_ROLES,
  getAllowedAdminModules,
  getPrimaryDestinationForUser,
  hasAnyAllowedRole,
} from '@/lib/domain/roles';
import { AuthzError, requireOwnership } from '@/lib/server/authz';
import { maskEmail, maskPhone, sanitizeForLog } from '@/lib/server/logger';
import { enforceRateLimit, resetFallbackRateLimiterForTests } from '@/lib/server/rate-limit';

function collectFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('Authz Role Matrix & Security Boundaries', () => {
  it('enforces scoped routes and admin modules per staff role', () => {
    expect(STAFF_ROLES).toHaveLength(13);

    // judge can reach /judge and /admin overview, but not flags or users or /check-in
    expect(hasAnyAllowedRole(['judge'], ROUTE_ALLOWED_ROLES.judge)).toBe(true);
    expect(hasAnyAllowedRole(['judge'], ROUTE_ALLOWED_ROLES.checkin)).toBe(false);
    expect(getAllowedAdminModules(['judge'])).toEqual(['overview']);

    // checkin_staff can reach /check-in, not /judge or /admin/flags
    expect(hasAnyAllowedRole(['checkin_staff'], ROUTE_ALLOWED_ROLES.checkin)).toBe(true);
    expect(hasAnyAllowedRole(['checkin_staff'], ROUTE_ALLOWED_ROLES.judge)).toBe(false);
    expect(hasAnyAllowedRole(['checkin_staff'], ADMIN_MODULE_ROLES.flags)).toBe(false);

    // finance sees overview, finance, marketplace, sponsors, audit, edition; not flags or users
    expect(getAllowedAdminModules(['finance'])).toEqual([
      'overview',
      'finance',
      'marketplace',
      'sponsors',
      'audit',
      'edition',
    ]);

    // content_editor sees overview, sponsors, edition, cms; registration sees overview, users, registrations, interest
    expect(getAllowedAdminModules(['content_editor'])).toEqual([
      'overview',
      'sponsors',
      'edition',
      'cms',
    ]);
    expect(getAllowedAdminModules(['registration'])).toEqual([
      'overview',
      'users',
      'registrations',
      'interest',
    ]);

    // super_admin sees all 14 admin modules
    expect(getAllowedAdminModules(['super_admin'])).toEqual([
      'overview',
      'users',
      'registrations',
      'finance',
      'volunteers',
      'marketplace',
      'sponsors',
      'competition',
      'welfare',
      'flags',
      'audit',
      'edition',
      'cms',
      'interest',
    ]);

    expect(getPrimaryDestinationForUser({ roles: [], onboardingCompleted: false })).toBe('/onboarding');
    expect(getPrimaryDestinationForUser({ roles: [], onboardingCompleted: true })).toBe('/dashboard');
    expect(getPrimaryDestinationForUser({ roles: ['checkin_staff'], onboardingCompleted: true })).toBe('/check-in');
    expect(getPrimaryDestinationForUser({ roles: ['judge'], onboardingCompleted: true })).toBe('/judge');
  });

  it('enforces resource ownership for user A vs user B', () => {
    const userA = {
      id: 'user-a',
      email: 'a@example.com',
      fullName: 'User A',
      phone: null,
      preferredLocale: 'en' as const,
      accountTypes: ['student'],
      marketingOptIn: false,
      transactionalConsentAt: null,
      onboardingCompletedAt: null,
      onboardingStep: 1,
      under18Flagged: false,
      roles: [],
      aal: 'aal1' as const,
      isStaff: false,
    };

    expect(() => requireOwnership(userA, 'user-a')).not.toThrow();
    expect(() => requireOwnership(userA, 'user-b')).toThrow(AuthzError);
  });

  it('masks PII and redacts secrets in server logs', () => {
    expect(maskEmail('aarav.sharma@jodhpur.edu.in')).toBe('aa***@jodhpur.edu.in');
    expect(maskPhone('+91 9876543210')).toMatch(/\*+3210$/);
    const cleaned = sanitizeForLog({
      email: 'student@school.org',
      phone: '9876543210',
      serviceKeyToken: 'super-secret-value',
    });
    expect(cleaned.email).toBe('st***@school.org');
    expect(cleaned.phone).toBe('******3210');
    expect(cleaned.serviceKeyToken).toBe('[REDACTED]');
  });

  it('blocks client components and browser helpers from importing server modules or service key', () => {
    const files = [
      ...collectFiles(path.resolve(process.cwd(), 'components')),
      ...collectFiles(path.resolve(process.cwd(), 'lib/supabase')),
    ];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `${file} must not reference SUPABASE_SERVICE_ROLE_KEY`).not.toContain(
        'SUPABASE_SERVICE_ROLE_KEY',
      );
      if (content.includes("'use client'") || content.includes('"use client"')) {
        expect(content, `${file} must not import @/lib/server/supabase`).not.toContain(
          '@/lib/server/supabase',
        );
        expect(content, `${file} must not import @/lib/server/authz`).not.toContain(
          '@/lib/server/authz',
        );
      }
    }
  });

  it('rate-limits repeated attempts within the window', async () => {
    resetFallbackRateLimiterForTests();
    const key = `test-bucket-${Date.now()}`;
    const r1 = await enforceRateLimit(key, 2, 60, 'corr-1');
    const r2 = await enforceRateLimit(key, 2, 60, 'corr-2');
    const r3 = await enforceRateLimit(key, 2, 60, 'corr-3');
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });
});
