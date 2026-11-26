import type { AppRole } from '@/lib/database.types';
import type { FeatureFlags } from '@/lib/config/flags';

export type AssuranceLevel = 'aal1' | 'aal2';

export interface AuthenticatedActor {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  preferredLocale: 'en' | 'hi';
  accountTypes: string[];
  marketingOptIn: boolean;
  transactionalConsentAt: string | null;
  onboardingCompletedAt: string | null;
  onboardingStep: number;
  under18Flagged: boolean;
  roles: AppRole[];
  aal: AssuranceLevel;
  isStaff: boolean;
  isTestHarness?: boolean;
}

export interface ParticipantDashboardData {
  applications: Array<{ id: string; pass_type_id: string; status: string; created_at: string }>;
  tickets: Array<{ id: string; ticket_code: string; pass_type_id: string; status: string }>;
  delegations: Array<{ id: string; delegation_code: string; status: string }>;
  itinerarySessions: Array<{ id: string; title: string; starts_at: string; ends_at: string }>;
  submissions: Array<{ id: string; title: string; event_id: string; status: string }>;
  supportCases: Array<{ id: string; topic: string; status: string; created_at: string }>;
}

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  accountTypes: string[];
  roles: Array<{
    assignmentId: string;
    role: AppRole;
    reason: string;
    expiresAt: string | null;
  }>;
  createdAt: string;
}

export interface AdminAuditRow {
  id: string;
  tableName: string;
  recordId: string | null;
  action: string;
  actorId: string | null;
  correlationId: string;
  summary: string;
  createdAt: string;
}

export interface AdminFlagRow {
  key: keyof FeatureFlags;
  enabled: boolean;
  description: string;
  updatedReason: string | null;
  updatedAt: string;
}
