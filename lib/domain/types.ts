import type { AppRole } from '@/lib/database.types';
import type { FeatureFlags } from '@/lib/config/flags';
import type { PassId } from '@/lib/config/passes';
import type { SeedEventRecord } from '@/lib/domain/seed-catalogue';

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

export interface PublicPassOffer {
  id: PassId;
  publicName: string;
  publicNameHi: string;
  internalAlias: string;
  validityDays: 1 | 2;
  competitiveChoices: 0 | 1 | 2;
  summary: string;
  summaryHi: string;
  publicPricePaise: number;
  institutionPricePaise: number;
  institutionMinMembers: number;
  priceVersion: number;
  priceStatus: string;
}

export interface AdminFlagRow {
  key: keyof FeatureFlags;
  enabled: boolean;
  description: string;
  updatedReason: string | null;
  updatedAt: string;
}

export interface HarnessPassPriceVersion {
  id: string;
  passTypeId: PassId;
  version: number;
  publicPricePaise: number;
  institutionPricePaise: number;
  institutionMinMembers: number;
  status: 'draft' | 'published' | 'archived';
}

export interface HarnessInterestRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  applicantRole: 'visitor' | 'student' | 'captain' | 'faculty' | 'vendor' | 'sponsor';
  institutionName: string | null;
  categoriesOfInterest: string[];
  preferredDates: string[];
  marketingOptIn: boolean;
  sourceLocale: 'en' | 'hi';
  outboxStatus: 'queued' | 'sent';
  createdAt: string;
  updatedAt: string;
}

export interface HarnessContentBlock {
  id: string;
  blockKey: string;
  locale: 'en' | 'hi';
  title: string;
  body: string;
  status: 'draft' | 'in_review' | 'published' | 'archived';
  version: number;
  updatedAt: string;
}

export interface HarnessAssetRecord {
  id: string;
  storagePath: string;
  altText: string;
  source: string;
  licence: string;
  approvalStatus: 'pending' | 'approved';
  createdAt: string;
}

export interface CmsDashboardData {
  contentBlocks: HarnessContentBlock[];
  passVersions: Array<HarnessPassPriceVersion & { label: string }>;
  events: SeedEventRecord[];
  assets: HarnessAssetRecord[];
  canPublishMaterial: boolean;
}

export interface InterestAdminSnapshot {
  records: HarnessInterestRecord[];
  byRole: Array<{ role: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'eligibility_review'
  | 'changes_requested'
  | 'approved'
  | 'waitlisted'
  | 'declined'
  | 'held'
  | 'payment_pending'
  | 'confirmed'
  | 'expired'
  | 'cancelled'
  | 'refund_pending'
  | 'refunded';

export interface DelegationMemberDraft {
  id: string;
  email: string;
  fullName: string;
  passTypeId: 'two_day' | 'competitor' | 'multi';
  memberStatus: 'invited' | 'accepted' | 'verified' | 'removed';
  selectedEvents: string[];
  reserveEvents: string[];
  reservedCommonEvents: string[];
  guardianConsentStatus: 'not_required' | 'missing' | 'submitted' | 'verified';
  is18Plus: boolean;
}

export interface RegistrationApplicationRecord {
  id: string;
  applicantProfileId: string;
  applicantName: string;
  applicantEmail: string;
  flowType: 'visitor' | 'student' | 'delegation';
  passTypeId: 'day' | 'two_day' | 'competitor' | 'multi';
  chosenDates: Array<'2026-12-24' | '2026-12-25'>;
  division: 'school' | 'college' | 'open';
  is18Plus: boolean;
  selectedEvents: string[];
  reserveEvents: string[];
  reservedCommonEvents: string[];
  status: ApplicationStatus;
  draftVersion: number;
  termsVersion: number;
  termsAcceptedAt: string | null;
  computedTotalPaise: number;
  reviewNotes: string | null;
  missingItems: string[];
  guardianConsentStatus: 'not_required' | 'missing' | 'submitted' | 'verified';
  guardianName: string | null;
  guardianPhone: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  auditionPaths: Record<string, string>;
  delegationId: string | null;
  delegationCode: string | null;
  institutionId: string | null;
  institutionName: string | null;
  facultyEscortName: string | null;
  facultyEscortContact: string | null;
  delegationMembers: DelegationMemberDraft[];
  reservationExpiresAt: string | null;
  waitlistRank: number | null;
  idempotencyKey: string | null;
  revisionHistory: Array<{ version: number; updatedAt: string; summary: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRegistrationsSnapshot {
  applications: RegistrationApplicationRecord[];
  paidSalesEnabled: boolean;
  esportsSalesEnabled: boolean;
  bucketRemaining: Record<string, number>;
  duplicateGroups: Array<{ email: string; applicationIds: string[] }>;
}
