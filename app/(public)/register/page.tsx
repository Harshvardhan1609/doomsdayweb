import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { BellRing } from 'lucide-react';
import { getAllEventsData } from '@/lib/server/data/public';
import { InterestForm } from '@/components/registration/InterestForm';
import { GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Register Interest | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Register early interest for SINVERSE DOOMSDAY — THE LAST PROTOCOL (24–25 Dec 2026, Jodhpur) across passes, institution teams, marketplace stalls, or esports permission updates.',
  alternates: { canonical: '/register' },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; event?: string; category?: string }>;
}) {
  const params = await searchParams;
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const events = await getAllEventsData();

  const validRoles = ['visitor', 'student', 'captain', 'faculty', 'vendor', 'sponsor'] as const;
  const defaultRole = validRoles.find((r) => r === params.role) ?? 'visitor';
  const defaultEventSlug = params.event ?? params.category ?? '';

  const categories = events.map((ev) => ({
    id: ev.id,
    label: isHi ? ev.titleHi : ev.title,
    permissionHold: ev.permissionStatus === 'hold',
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <StatusPill tone="proposed">
          <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
          {isHi ? 'प्राथमिकता रुचि पंजीकरण' : 'Pre-Release Interest Registration'}
        </StatusPill>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
          {isHi ? 'अपनी रुचि दर्ज करें' : 'Register Festival Interest'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-gold-400">
          {isHi
            ? 'सशुल्क टिकट व ई-स्पोर्ट्स अनुमति खुलने की अधिसूचना पाने के लिए न्यूनतम आवश्यक विवरण दर्ज करें। एक ही ईमेल से दोबारा सबमिट करने पर रिकॉर्ड अद्यतन होता है।'
            : 'Log your interest for paid pass drops, school delegations, or publisher-cleared esports updates. Resubmitting with the same email safely updates your existing record.'}
        </p>
      </div>

      <GlassPanel>
        <InterestForm
          locale={locale}
          categories={categories}
          defaultRole={defaultRole}
          defaultEventSlug={defaultEventSlug}
        />
      </GlassPanel>
    </div>
  );
}
