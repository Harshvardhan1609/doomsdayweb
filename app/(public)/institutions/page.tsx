import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { Building2, CheckCircle2, QrCode, ShieldCheck, Trophy, Users } from 'lucide-react';
import { getPassOffersData } from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Schools & Colleges | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Institution delegation flow, discounted institutional passes (min 5 unique students), 1:15 faculty escort rule, guardian consent, and Overall Protocol Trophy rules.',
  alternates: { canonical: '/institutions' },
};

function formatInr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

export default async function InstitutionsPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const passes = await getPassOffersData();

  const steps = [
    {
      num: '01',
      title: isHi ? 'कप्तान एवं संस्थान पंजीकरण' : 'Captain + Institution Registration',
      desc: isHi
        ? 'एक नामित छात्र कप्तान या संकाय समन्वयक संस्थान की जानकारी और संकाय एस्कॉर्ट संपर्क दर्ज करता है।'
        : 'A designated student captain or faculty coordinator registers the school/college and named faculty escort contact.',
    },
    {
      num: '02',
      title: isHi ? 'न्यूनतम 5 विशिष्ट छात्र रोस्टर' : 'Minimum 5 Unique Student Roster',
      desc: isHi
        ? 'संस्थागत मूल्य लागू होने से पहले कम से कम 5 विशिष्ट प्रतिभागियों के नाम और आयु वर्ग जोड़ें।'
        : 'Add at least 5 unique named students (unique email/phone or guardian identifier) to unlock institutional pricing.',
    },
    {
      num: '03',
      title: isHi ? 'पास और संगत श्रेणियाँ चुनें' : 'Select Pass Tiers & Non-Clashing Categories',
      desc: isHi
        ? 'अधिकतम 2 संगत श्रेणियाँ चुनें (कोई समय टकराव नहीं); 18+ श्रेणियों की स्वचालित जाँच होती है।'
        : 'Allocate each member’s pass tier and eligible categories with clash checks and 18+ age verification.',
    },
    {
      num: '04',
      title: isHi ? 'संरक्षक सहमति एवं व्यक्तिगत QR' : 'Guardian Consent & Individual Named QR',
      desc: isHi
        ? '18 वर्ष से कम आयु के प्रत्येक छात्र के लिए अभिभावक सहमति और प्रवेश हेतु अलग-अलग नामित QR टिकट जारी होता है।'
        : 'Under-18 students require guardian consent prior to issue; every student receives an individual named QR pass.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <StatusPill tone="success">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            {isHi ? 'स्कूल और कॉलेज प्रतिनिधिमंडल' : 'Institutional Delegations'}
          </StatusPill>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
            {isHi ? 'संस्थागत सहभागिता मार्गदर्शिका' : 'Schools, Colleges & Overall Trophy'}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gold-400">
            {isHi
              ? 'न्यूनतम 5 विशिष्ट छात्रों से शुरू होने वाले संस्थागत पास, 1:15 संकाय एस्कॉर्ट अनुपात और ओवरऑल प्रोटोकॉल ट्रॉफी नियम।'
              : 'Minimum 5 unique students per delegation, 1:15 faculty escort policy, guardian consent verification for under-18 students, and single-seat institutional rates.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/register?role=captain" variant="primary">
            {isHi ? 'प्रतिनिधिमंडल रुचि दर्ज करें' : 'Register Institution Interest'}
          </ButtonLink>
          <ButtonLink href="/onboarding" variant="secondary">
            {isHi ? 'ऑनबोर्डिंग शुरू करें' : 'Start Captain Onboarding'}
          </ButtonLink>
        </div>
      </div>

      {/* 4-step workflow */}
      <section aria-labelledby="delegation-flow" className="mb-10">
        <h2 id="delegation-flow" className="font-display text-xl font-semibold text-gold-500 uppercase">
          {isHi ? '4-चरणीय पंजीकरण प्रक्रिया' : 'Step-by-Step Delegation Workflow'}
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <GlassPanel key={s.num} className="flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs font-semibold text-emerald-400">{s.num}</span>
                <h3 className="mt-1 text-base font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-gold-400">{s.desc}</p>
              </div>
              <CheckCircle2 className="mt-4 h-4 w-4 text-emerald-400" aria-hidden="true" />
            </GlassPanel>
          ))}
        </div>
      </section>

      {/* Institutional pass pricing from DB/CMS */}
      <section aria-labelledby="inst-pricing" className="mb-10">
        <GlassPanel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="inst-pricing" className="font-display text-xl font-semibold text-gold-500 uppercase">
              {isHi ? 'संस्थागत पास दरें (न्यूनतम 5 सदस्य)' : 'Institutional Tier Comparison (Min 5 Students)'}
            </h2>
            <span className="text-xs text-gold-400">
              {isHi ? 'अंतिम मूल्य भुगतान लॉन्च से पहले लॉक होंगे' : 'Draft pricing subject to release sign-off'}
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gold-500/20 text-xs uppercase text-gold-400">
                  <th className="py-2 pr-4">{isHi ? 'पास प्रकार' : 'Pass Tier'}</th>
                  <th className="py-2 pr-4">{isHi ? 'सार्वजनिक दर' : 'Public Rate'}</th>
                  <th className="py-2 pr-4">{isHi ? 'संस्थागत / छात्र' : 'Institution / Student'}</th>
                  <th className="py-2">{isHi ? '5-पैक आधार कुल' : '5-Member Floor Total'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-500/10 text-white">
                {passes.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-medium">{isHi ? p.publicNameHi : p.publicName}</td>
                    <td className="py-3 pr-4 text-gold-400">{formatInr(p.publicPricePaise)}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-400">
                      {formatInr(p.institutionPricePaise)}
                    </td>
                    <td className="py-3 font-medium">
                      {formatInr(p.institutionPricePaise * p.institutionMinMembers)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      </section>

      {/* Escort + Welfare + Overall Trophy Rules */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassPanel>
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'संकाय एस्कॉर्ट एवं कल्याण सुरक्षा' : 'Faculty Escort & Minor Welfare Policy'}
            </h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-gold-400">
            <li className="flex items-start gap-2">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                {isHi
                  ? 'प्रत्येक 15 छात्रों (या 18 वर्ष से कम के प्रतिभागियों) पर कम से कम 1 नामित संकाय एस्कॉर्ट अनिवार्य है (1:15 अनुपात)।'
                  : '1:15 Faculty Escort Ratio: at least 1 named faculty or authorised staff escort for up to 15 students under 18.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                {isHi
                  ? 'सभी छात्रों के लिए अलग व्यक्तिगत QR पास जारी किए जाएंगे; रोस्टर संशोधन 20 दिसंबर 2026 (18:00 IST) तक खुला है।'
                  : 'Named individual QR credentials per student; roster lock and eligible transfers close 20 December 2026 at 18:00 IST.'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                {isHi
                  ? 'ई-स्पोर्ट्स व अन्य 18+ श्रेणियों में स्कूल विभाजन से प्रविष्टि सख्ती से प्रतिबंधित है।'
                  : 'Strictly 18+ competitions (Esports / 18+ volunteer posts) enforce DOB verification regardless of institution type.'}
              </span>
            </li>
          </ul>
        </GlassPanel>

        <GlassPanel>
          <div className="flex items-center gap-2 text-gold-500">
            <Trophy className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'ओवरऑल प्रोटोकॉल ट्रॉफी नियम' : 'Overall Protocol Trophy Scoring'}
            </h2>
          </div>
          <p className="mt-3 text-sm text-gold-400">
            {isHi
              ? 'संस्थान के कुल अंक उसकी सभी प्रतिस्पर्धी श्रेणियों के स्थान पर आधारित होंगे:'
              : 'Institutions compete for the Overall Protocol Trophy based on podium finishes across distinct disciplines:'}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-[4px] border border-gold-500/30 bg-obsidian-950/60 p-3">
              <div className="font-display text-xl font-bold text-gold-300">10 pts</div>
              <div className="text-xs text-gold-400">{isHi ? 'प्रथम स्थान (स्वर्ण)' : '1st Place (Gold)'}</div>
            </div>
            <div className="rounded-[4px] border border-gold-500/20 bg-obsidian-950/60 p-3">
              <div className="font-display text-xl font-bold text-white">6 pts</div>
              <div className="text-xs text-gold-400">{isHi ? 'द्वितीय (रजत)' : '2nd Place (Silver)'}</div>
            </div>
            <div className="rounded-[4px] border border-bronze-600/40 bg-obsidian-950/60 p-3">
              <div className="font-display text-xl font-bold text-emerald-400">3 pts</div>
              <div className="text-xs text-gold-400">{isHi ? 'तृतीय (कांस्य)' : '3rd Place (Bronze)'}</div>
            </div>
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-gold-400">
            <li>
              •{' '}
              {isHi
                ? 'ट्रॉफी पात्रता के लिए कम से कम 2 अलग-अलग प्रणालियों/विधाओं में अंक अर्जित करना अनिवार्य है।'
                : 'Eligibility rule: institution must score points in at least 2 different festival disciplines.'}
            </li>
            <li>
              •{' '}
              {isHi
                ? 'अंक बराबर होने पर सर्वाधिक स्वर्ण पदक संख्या से विजेता तय होगा; इसके बाद रजत व कांस्य गिने जाएंगे।'
                : 'Tie-breaker: highest count of 1st-place golds, then 2nd-place silvers, then unique scoring events.'}
            </li>
          </ul>
        </GlassPanel>
      </div>
    </div>
  );
}
