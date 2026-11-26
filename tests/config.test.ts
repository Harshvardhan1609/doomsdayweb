import { describe, expect, it } from 'vitest';
import { DEFAULT_FEATURE_FLAGS, getFeatureFlags } from '@/lib/config/flags';
import { ZONE_LIST, getZoneDisplayName } from '@/lib/config/zones';
import { PASS_LIST, getPassDisplayName } from '@/lib/config/passes';
import { FESTIVAL_START_UTC, formatIST, getCountdownToFestival } from '@/lib/config/time';

describe('Config and Fail-Closed Flags', () => {
  it('defaults commercial, esports, results, and franchise flags to false', () => {
    expect(DEFAULT_FEATURE_FLAGS).toEqual({
      immersive_enabled: true,
      paid_sales_enabled: false,
      volunteer_web_intake_enabled: false,
      esports_sales_enabled: false,
      public_results_enabled: false,
      franchise_names_enabled: false,
    });
    expect(getFeatureFlags().franchise_names_enabled).toBe(false);
    expect(getFeatureFlags().paid_sales_enabled).toBe(false);
  });

  it('uses original public zone names by default and internal aliases only when enabled', () => {
    expect(ZONE_LIST).toHaveLength(6);
    for (const zone of ZONE_LIST) {
      expect(getZoneDisplayName(zone, false, 'en')).toBe(zone.publicName);
      expect(getZoneDisplayName(zone, true, 'en')).toBe(zone.internalAlias);
      expect(zone.discipline.length).toBeGreaterThan(0);
    }
  });

  it('uses original public pass names by default and integer paise prices', () => {
    expect(PASS_LIST).toHaveLength(4);
    for (const pass of PASS_LIST) {
      expect(getPassDisplayName(pass, false, 'en')).toBe(pass.publicName);
      expect(getPassDisplayName(pass, true, 'en')).toBe(pass.internalAlias);
      expect(Number.isInteger(pass.publicPricePaise)).toBe(true);
      expect(Number.isInteger(pass.institutionPricePaise)).toBe(true);
    }
  });

  it('formats UTC timestamps in Asia/Kolkata IST', () => {
    const formatted = formatIST(FESTIVAL_START_UTC, 'datetime', 'en');
    expect(formatted).toContain('24 Dec 2026');
    expect(formatted).toContain('09:00');
    expect(formatted).toContain('IST');

    const countdown = getCountdownToFestival(Date.parse('2026-12-23T03:30:00.000Z'));
    expect(countdown.days).toBe(1);
    expect(countdown.hours).toBe(0);
    expect(countdown.isLiveOrPast).toBe(false);
  });
});
