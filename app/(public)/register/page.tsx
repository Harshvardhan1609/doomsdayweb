import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { BellRing, ClipboardCheck } from 'lucide-react';
import type { PassId } from '@/lib/config/passes';
import { getAuthenticatedActor } from '@/lib/server/authz';
import { getActiveFeatureFlags, getAllEventsData, getPassOffersData } from '@/lib/server/data/public';
import { getParticipantRegistrationContext } from '@/lib/server/data/registration';
import { InterestForm } from '@/components/registration/InterestForm';
import { RegistrationApplicationForm } from '@/components/registration/RegistrationApplicationForm';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Register & Pass Applications | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Resumable individual, student, and institution delegation registrations (plus quick interest notifications) for 24–25 December 2026, Jodhpur.',
  alternates: { canonical: '/register' },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{
    role?: string;
    event?: string;
    category?: string;
    pass?: string;
    flow?: string;
  }>;
}) {
  const params = await searchParams;
  const [localeRaw, actor, flags, events, passOffers] = await Promise.all([
    getLocale(),
    getAuthenticatedActor(),
    getActiveFeatureFlags(),
    getAllEventsData(),
    getPassOffersData(),
  ]);

  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  const regContext = actor ? await getParticipantRegistrationContext(actor) : null;
  const existingDraft = regContext?.ownApplications[0] ?? null;

  const isInterestExplicit = Boolean(params.event || params.category || params.role);
  const showApplicationFlow =
    params.flow === 'application' || (Boolean(params.pass) && Boolean(actor)) || (!isInterestExplicit && Boolean(actor));

  const validRoles = ['visitor', 'student', 'captain', 'faculty', 'vendor', 'sponsor'] as const;
  const defaultRole = validRoles.find((r) => r === params.role) ?? 'visitor';
  const defaultEventSlug = params.event ?? params.category ?? '';
  const defaultPassId = (['day', 'two_day', 'competitor', 'multi'].includes(params.pass ?? '')
    ? params.pass
    : 'two_day') as PassId;

  const categories = events.map((ev) => ({
    id: ev.id,
    label: isHi ? ev.titleHi : ev.title,
    permissionHold: ev.permissionStatus === 'hold',
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <StatusPill tone="proposed">
            {showApplicationFlow ? (
              <>
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {isHi ? 'पंजीकरण आवेदन मसौदा' : 'Resumable Pass Application'}
              </>
            ) : (
              <>
                <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                {isHi ? 'प्राथमिकता रुचि पंजीकरण' : 'Pre-Release Interest Registration'}
              </>
            )}
          </StatusPill>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
            {showApplicationFlow
              ? isHi
                ? 'महोत्सव आवेदन एवं प्रतिनिधिमंडल'
                : 'Festival Pass Application & Roster'
              : isHi
                ? 'अपनी रुचि दर्ज करें'
                : 'Register Festival Interest'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gold-400">
            {showApplicationFlow
              ? isHi
                ? '24–25 दिसंबर 2026 के लिए अपना पास, श्रेणियाँ, अभिभावक सहमति और संस्थान दल सहेजें।'
                : 'Complete a resumable individual, student, or min-5 institution delegation application with instant schedule clash verification.'
              : isHi
                ? 'सशुल्क टिकट व ई-स्पोर्ट्स अनुमति खुलने की अधिसूचना पाने के लिए न्यूनतम विवरण दर्ज करें।'
                : 'Log your interest for paid pass drops, delegations, or publisher-cleared esports updates without signing in.'}
          </p>
        </div>

        {/* Clean mode switcher preserving anonymous interest flow & authenticated draft flow */}
        <div className="flex flex-wrap gap-2">
          <Link
            href="/register?flow=interest"
            className={`rounded-[4px] border px-3 py-1.5 text-xs font-medium ${
              !showApplicationFlow
                ? 'border-emerald-400 bg-emerald-900/40 text-white'
                : 'border-obsidian-600 bg-obsidian-950 text-gold-400 hover:text-white'
            }`}
          >
            {isHi ? 'त्वरित रुचि फ़ॉर्म' : 'Quick Interest Alert'}
          </Link>
          <Link
            href="/register?flow=application"
            className={`rounded-[4px] border px-3 py-1.5 text-xs font-medium ${
              showApplicationFlow
                ? 'border-emerald-400 bg-emerald-900/40 text-white'
                : 'border-obsidian-600 bg-obsidian-950 text-gold-400 hover:text-white'
            }`}
          >
            {isHi ? 'पूर्ण पास आवेदन' : 'Full Pass Application'}
          </Link>
        </div>
      </div>

      {showApplicationFlow ? (
        actor ? (
          <RegistrationApplicationForm
            locale={locale}
            actorEmail={actor.email}
            passOffers={passOffers}
            esportsSalesEnabled={flags.esports_sales_enabled}
            existingApplication={existingDraft}
            defaultPassId={defaultPassId}
            defaultFlow={actor.accountTypes.includes('captain') ? 'delegation' : 'student'}
          />
        ) : (
          <GlassPanel className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-gold-300 uppercase">
              {isHi ? 'पूर्ण आवेदन हेतु साइन इन आवश्यक' : 'Sign In Required for Resumable Applications'}
            </h2>
            <p className="text-sm text-gold-400">
              {isHi
                ? 'ड्राफ़्ट सहेजने, अभिभावक सहमति जोड़ने और संस्थान दल बनाने के लिए अपने ईमेल OTP से साइन इन करें।'
                : 'Sign in with a one-time email code to save application drafts, upload private guardian consents, or manage a 5+ student delegation.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/login?next=/register?flow=application" variant="primary">
                {isHi ? 'ईमेल OTP से साइन इन करें' : 'Sign in to Start Application'}
              </ButtonLink>
              <ButtonLink href="/register?flow=interest" variant="secondary">
                {isHi ? 'केवल त्वरित रुचि दर्ज करें' : 'Use Quick Interest Form Instead'}
              </ButtonLink>
            </div>
          </GlassPanel>
        )
      ) : (
        <GlassPanel>
          <InterestForm
            locale={locale}
            categories={categories}
            defaultRole={defaultRole}
            defaultEventSlug={defaultEventSlug}
          />
        </GlassPanel>
      )}
    </div>
  );
}
