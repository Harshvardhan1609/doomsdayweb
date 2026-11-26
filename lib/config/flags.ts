export interface FeatureFlags {
  immersive_enabled: boolean;
  paid_sales_enabled: boolean;
  volunteer_web_intake_enabled: boolean;
  esports_sales_enabled: boolean;
  public_results_enabled: boolean;
  franchise_names_enabled: boolean;
}

/**
 * Fail-closed default feature flags.
 * Commercial, unapproved, and clearance-pending flags default to false.
 * Database overrides replace these defaults once the edition tables are active.
 */
export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  immersive_enabled: true,
  paid_sales_enabled: false,
  volunteer_web_intake_enabled: false,
  esports_sales_enabled: false,
  public_results_enabled: false,
  franchise_names_enabled: false,
};

function readBoolEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  return raw.toLowerCase() === 'true';
}

export function getFeatureFlags(): FeatureFlags {
  return {
    immersive_enabled: readBoolEnv(
      'NEXT_PUBLIC_IMMERSIVE_ENABLED',
      DEFAULT_FEATURE_FLAGS.immersive_enabled,
    ),
    paid_sales_enabled: readBoolEnv(
      'NEXT_PUBLIC_PAID_SALES_ENABLED',
      DEFAULT_FEATURE_FLAGS.paid_sales_enabled,
    ),
    volunteer_web_intake_enabled: readBoolEnv(
      'NEXT_PUBLIC_VOLUNTEER_WEB_INTAKE_ENABLED',
      DEFAULT_FEATURE_FLAGS.volunteer_web_intake_enabled,
    ),
    esports_sales_enabled: readBoolEnv(
      'NEXT_PUBLIC_ESPORTS_SALES_ENABLED',
      DEFAULT_FEATURE_FLAGS.esports_sales_enabled,
    ),
    public_results_enabled: readBoolEnv(
      'NEXT_PUBLIC_PUBLIC_RESULTS_ENABLED',
      DEFAULT_FEATURE_FLAGS.public_results_enabled,
    ),
    franchise_names_enabled: readBoolEnv(
      'NEXT_PUBLIC_FRANCHISE_NAMES_ENABLED',
      DEFAULT_FEATURE_FLAGS.franchise_names_enabled,
    ),
  };
}
