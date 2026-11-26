import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { Calendar, Clock, Mail, ShieldAlert, Users } from 'lucide-react';
import { SEED_VOLUNTEER_POSTS } from '@/lib/domain/seed-catalogue';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Doom Army Volunteers | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Student volunteer programme: 40 posts across 12 roles, Shift A & Shift B schedules, 28 November 2026 deadline via ceo@sintechnologies.in.',
  alternates: { canonical: '/doom-army' },
};

export default async function DoomArmyPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const flags = await getActiveFeatureFlags();

  const totalPostsPerShift = SEED_VOLUNTEER_POSTS.reduce((acc, p) => acc + p.count, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <StatusPill tone="proposed">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {isHi ? 'स्वयंसेवक कोर · 40 पद' : 'Doom Army Student Volunteers · 40 Posts per Shift'}
          </StatusPill>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
            {isHi ? 'डूम आर्मी स्वयंसेवक भर्ती' : 'Doom Army Volunteer Programme'}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gold-400">
            {isHi
              ? '12 परिचालन भूमिकाओं में अवैतनिक छात्र स्वयंसेवक सेवा (रोल व प्रमाणपत्र सहित)। अंतिम तिथि: 28 नवंबर 2026।'
              : 'Structured unpaid student volunteer crew across 12 operational roles for 24–25 December 2026, Jodhpur. Application deadline: 28 November 2026.'}
          </p>
        </div>
        <ButtonLink href="/faq" variant="secondary">
          {isHi ? 'सामान्य प्रश्न पढ़ें' : 'Volunteer FAQ'}
        </ButtonLink>
      </div>

      {/* Official Email Route & Safeguards */}
      <div className="mb-8 grid gap-6 lg:grid-cols-3">
        <GlassPanel className="lg:col-span-2">
          <div className="flex items-center gap-2 text-emerald-400">
            <Mail className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'आधिकारिक आवेदन प्रक्रिया (ईमेल द्वारा)' : 'Official Application Route (Email Intake)'}
            </h2>
          </div>
          <p className="mt-3 text-sm text-white">
            {isHi ? 'अपना संक्षिप्त बायोडाटा / परिचय इस पते पर भेजें:' : 'Send your one-page resume or note to:'}{' '}
            <a
              href="mailto:ceo@sintechnologies.in?subject=Doom%20Army%20Volunteer%20-%20Full%20Name%20-%20Preferred%20Role"
              className="font-semibold text-emerald-400 underline underline-offset-2"
            >
              ceo@sintechnologies.in
            </a>
          </p>
          <div className="mt-3 rounded-[4px] border border-gold-500/30 bg-obsidian-950/70 px-3 py-2 font-mono text-xs text-gold-300">
            Subject: Doom Army Volunteer - Full Name - Preferred Role
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs text-gold-400">
            <div className="rounded-[4px] border border-gold-500/15 bg-obsidian-900/60 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Clock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                {isHi ? 'शिफ्ट प्रणाली' : 'Two Shifts (1h Handover Overlap)'}
              </div>
              <p className="mt-1">Shift A: 07:30–14:30 IST · Shift B: 13:30–20:30 IST</p>
            </div>
            <div className="rounded-[4px] border border-gold-500/15 bg-obsidian-900/60 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Calendar className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                {isHi ? 'प्रमुख तिथियाँ' : 'Selection Milestones'}
              </div>
              <p className="mt-1">
                28 Nov Close · 12 Dec Review · 18 Dec Shortlist · 23 Dec Walk-through
              </p>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel>
          <div className="flex items-center gap-2 text-sin-red-500">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'स्पष्ट शर्तें व सुरक्षा' : 'Disclosures & Privacy'}
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-gold-400">
            <li>• {isHi ? 'अवैतनिक छात्र स्वयंसेवक भूमिका — कोई नकद पारिश्रमिक नहीं।' : 'Unpaid student volunteer roles (service letter + meals on duty; no cash stipend).'}</li>
            <li>• {isHi ? 'आवेदन करने मात्र से चयन की गारंटी नहीं है।' : 'Submission does not guarantee selection or final post allocation.'}</li>
            <li>• {isHi ? 'आधार, पैन, या बैंक खाता विवरण न भेजें।' : 'Do NOT submit Aadhaar, PAN, passport numbers, or bank details.'}</li>
            <li>• {isHi ? 'ई-स्पोर्ट्स, कल्याण व लॉजिस्टिक्स भूमिकाओं के लिए 18+ आयु अनिवार्य।' : 'Esports, hospitality/stalls, logistics, and welfare support roles are 18+ only.'}</li>
          </ul>
        </GlassPanel>
      </div>

      {/* Conditional Web Intake Slot */}
      {flags.volunteer_web_intake_enabled && (
        <GlassPanel className="mb-8 border-emerald-500/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-emerald-400 uppercase">
                {isHi ? 'वेब स्वयंसेवक रुचि पोर्टल सक्रिय' : 'Web Volunteer Interest Portal Active'}
              </h2>
              <p className="mt-1 text-sm text-gold-400">
                {isHi
                  ? 'ईमेल के अतिरिक्त आप अपनी भूमिका वरीयता ऑनलाइन भी दर्ज कर सकते हैं।'
                  : 'Alongside ceo@sintechnologies.in, you may submit your contact details and preferred volunteer shift below.'}
              </p>
            </div>
            <ButtonLink href="/doom-army/apply" variant="primary">
              {isHi ? 'ऑनलाइन आवेदन फॉर्म खोलें' : 'Open Web Application Form'}
            </ButtonLink>
          </div>
        </GlassPanel>
      )}

      {/* 12 Roles / 40 Posts Table */}
      <GlassPanel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-gold-500 uppercase">
            {isHi
              ? `12 स्वयंसेवक भूमिकाएँ (${totalPostsPerShift} पद / शिफ्ट)`
              : `All 12 Operational Roles (${totalPostsPerShift} Posts per Shift)`}
          </h2>
          <span className="text-xs text-gold-400">
            {isHi ? 'रोटेशन और विश्राम समय शामिल' : 'Includes hydration & meal rotation relief'}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SEED_VOLUNTEER_POSTS.map((post) => (
            <div
              key={post.id}
              className="flex items-center justify-between rounded-[4px] border border-gold-500/20 bg-obsidian-950/50 p-3.5"
            >
              <span className="pr-3 text-sm font-medium text-white">
                {isHi ? post.titleHi : post.titleEn}
              </span>
              <span className="shrink-0 rounded-[2px] bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-400">
                {post.count} {isHi ? 'पद' : 'posts'}
              </span>
            </div>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
}
