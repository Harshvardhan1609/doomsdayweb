import crypto from 'node:crypto';
import type { PassId } from '@/lib/config/passes';
import { PASS_LIST } from '@/lib/config/passes';
import {
  SEED_EVENTS,
  SEED_FAQ,
  SEED_LEGAL_DOCS,
  type SeedEventRecord,
} from '@/lib/domain/seed-catalogue';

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

export interface HarnessSupportCase {
  id: string;
  senderName: string;
  senderEmail: string;
  topic: string;
  message: string;
  createdAt: string;
}

const store = {
  events: SEED_EVENTS.map((e) => ({ ...e })),
  passPriceVersions: PASS_LIST.map((p, idx) => ({
    id: `ppv-seed-${idx + 1}`,
    passTypeId: p.id,
    version: 1,
    publicPricePaise: p.publicPricePaise,
    institutionPricePaise: p.institutionPricePaise,
    institutionMinMembers: 5,
    status: 'draft' as 'draft' | 'published' | 'archived',
  })),
  interestRegistrations: [] as HarnessInterestRecord[],
  itineraries: new Map<string, Set<string>>(),
  contentBlocks: [
    {
      id: 'cb-hero-note-en',
      blockKey: 'home.announcement',
      locale: 'en',
      title: 'Edition Notice',
      body: 'Proposed dates: 24–25 December 2026 in Jodhpur. Venue campus to be announced.',
      status: 'published',
      version: 1,
      updatedAt: '2026-11-26T00:00:00.000Z',
    },
    {
      id: 'cb-hero-note-hi',
      blockKey: 'home.announcement',
      locale: 'hi',
      title: 'संस्करण सूचना',
      body: 'प्रस्तावित तिथियाँ: 24–25 दिसंबर 2026, जोधपुर। परिसर की घोषणा शीघ्र।',
      status: 'published',
      version: 1,
      updatedAt: '2026-11-26T00:00:00.000Z',
    },
  ] as HarnessContentBlock[],
  faqs: SEED_FAQ.map((f) => ({ ...f })),
  legalDocs: structuredClone(SEED_LEGAL_DOCS),
  assets: [] as HarnessAssetRecord[],
  supportCases: [] as HarnessSupportCase[],
};

export function getPublicHarnessStore() {
  return store;
}

export function upsertHarnessInterest(input: {
  fullName: string;
  email: string;
  phone: string | null;
  applicantRole: HarnessInterestRecord['applicantRole'];
  institutionName: string | null;
  categoriesOfInterest: string[];
  preferredDates: string[];
  marketingOptIn: boolean;
  sourceLocale: 'en' | 'hi';
}): { record: HarnessInterestRecord; updated: boolean } {
  const emailLower = input.email.toLowerCase();
  const now = new Date().toISOString();
  const existing = store.interestRegistrations.find((r) => r.email === emailLower);

  if (existing) {
    existing.fullName = input.fullName;
    existing.phone = input.phone;
    existing.applicantRole = input.applicantRole;
    existing.institutionName = input.institutionName;
    existing.categoriesOfInterest = input.categoriesOfInterest;
    existing.preferredDates = input.preferredDates;
    existing.marketingOptIn = input.marketingOptIn;
    existing.sourceLocale = input.sourceLocale;
    existing.updatedAt = now;
    return { record: existing, updated: true };
  }

  const created: HarnessInterestRecord = {
    id: crypto.randomUUID(),
    fullName: input.fullName,
    email: emailLower,
    phone: input.phone,
    applicantRole: input.applicantRole,
    institutionName: input.institutionName,
    categoriesOfInterest: input.categoriesOfInterest,
    preferredDates: input.preferredDates,
    marketingOptIn: input.marketingOptIn,
    sourceLocale: input.sourceLocale,
    outboxStatus: 'queued',
    createdAt: now,
    updatedAt: now,
  };
  store.interestRegistrations.unshift(created);
  return { record: created, updated: false };
}

export function updateHarnessEvent(eventId: string, patch: Partial<SeedEventRecord>) {
  const found = store.events.find((e) => e.id === eventId);
  if (found) Object.assign(found, patch);
  return found;
}
