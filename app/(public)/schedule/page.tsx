import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { getAuthenticatedActor } from '@/lib/server/authz';
import { getAllSessionsData, getUserItinerarySessionIds } from '@/lib/server/data/public';
import { ScheduleBoard } from '@/components/public/ScheduleBoard';
import { StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Schedule (IST) | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Proposed Day 1 and Day 2 programme schedule in Asia/Kolkata (IST) with room allocations and 10-minute movement buffers.',
  alternates: { canonical: '/schedule' },
};

export default async function SchedulePage() {
  const [localeRaw, actor, sessions] = await Promise.all([
    getLocale(),
    getAuthenticatedActor(),
    getAllSessionsData(),
  ]);
  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const savedIds = await getUserItinerarySessionIds(actor?.id ?? null);

  return (
    <div className="protocol-container space-y-8 py-12">
      <header className="space-y-3 border-b border-obsidian-600 pb-6">
        <StatusPill tone="warning">
          {isHi
            ? 'प्रस्तावित कार्यक्रम — परिसर स्वीकृति के बाद अंतिम होगा।'
            : 'Proposed programme — confirmed after venue approval.'}
        </StatusPill>
        <h1 className="type-h1">{isHi ? 'प्रस्तावित कार्यक्रम समय-सारिणी' : 'PROPOSED PROGRAMME SCHEDULE'}</h1>
        <p className="type-body max-w-3xl text-gold-400">
          {isHi
            ? 'सभी समय IST (Asia/Kolkata) में हैं। मंच प्रस्तुतियों के लिए 20 मिनट पूर्व रिपोर्टिंग और कक्षों के बीच 10 मिनट का अंतराल रखा गया है।'
            : 'All times displayed in IST (Asia/Kolkata). Stage events require 20-minute early reporting; 10-minute movement buffers apply between rooms.'}
        </p>
      </header>

      <ScheduleBoard
        sessions={sessions}
        locale={locale}
        isSignedIn={Boolean(actor)}
        savedSessionIds={savedIds}
      />
    </div>
  );
}
