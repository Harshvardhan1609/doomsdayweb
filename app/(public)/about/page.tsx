import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { Compass, ShieldCheck, Sparkles } from 'lucide-react';
import { ZONE_LIST, ZONES, getZoneDisplayName } from '@/lib/config/zones';
import { ButtonLink, GlassPanel, Logo, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About & Independence | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Learn about SINVERSE DOOMSDAY — THE LAST PROTOCOL (24–25 Dec 2026, Jodhpur), organised independently by SIN School of AI (SIN Technologies).',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <StatusPill tone="proposed">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {isHi ? 'आयोजक परिचय' : 'About The Protocol'}
          </StatusPill>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
            {isHi ? 'सिनवर्स डूम्सडे — अंतिम प्रोटोकॉल' : 'SINVERSE DOOMSDAY — THE LAST PROTOCOL'}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gold-400">
            {isHi
              ? '24–25 दिसंबर 2026 को जोधपुर में आयोजित दो दिवसीय छात्र प्रौद्योगिकी, कला, पॉप-कल्चर, रोबोटिक्स और ई-स्पोर्ट्स महोत्सव। आयोजक: SIN School of AI (SIN Technologies का अंग)।'
              : 'A two-day student technology, robotics, comic and pop-culture, and esports festival on 24–25 December 2026 in Jodhpur (campus venue to be announced). Organised by SIN School of AI, a wing of SIN Technologies.'}
          </p>
        </div>
        <Logo variant="school" widthPx={140} locale={locale} />
      </div>

      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <GlassPanel>
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'स्वतंत्रता और बौद्धिक संपदा घोषणा' : 'Independence & Original IP Commitment'}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-gold-400">
            {isHi
              ? 'SINVERSE DOOMSDAY पूर्णतः स्वतंत्र महोत्सव है। यह Marvel, Disney, Comic Con India या किसी भी गेम प्रकाशक से संबद्ध, प्रायोजित या समर्थित नहीं है।'
              : 'SINVERSE DOOMSDAY is an independent festival. It is not affiliated with, endorsed by, or sponsored by Marvel, Disney, Comic Con India, or any commercial game publisher.'}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-gold-400">
            {isHi
              ? 'प्रोटोकॉल में प्रतिभागी अपनी परियोजनाओं व मूल कलाकृतियों का बौद्धिक स्वामित्व स्वयं रखते हैं।'
              : 'Hackathon, Ideathon, and creator entrants retain full intellectual property over their original submissions.'}
          </p>
        </GlassPanel>

        <GlassPanel>
          <div className="flex items-center gap-2 text-emerald-400">
            <Compass className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'छह प्रणालियाँ · दो दिन' : 'Six Original Systems · Daytime Format'}
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-gold-400">
            {isHi
              ? 'छह प्रणालियाँ (आविष्कार, नीति व पिच, कॉमिक व पॉप-कल्चर, रोबोटिक्स, ई-स्पोर्ट्स और मुख्य मंच) 19 श्रेणियों व गतिविधियों में विभाजित हैं—कोई रात्रि प्रवास नहीं।'
              : 'All competitions run across supervised daytime windows (10:00–19:30 IST, with esports online qualifiers beforehand) with strict age, buffer, and welfare safeguards.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {ZONE_LIST.map((z) => (
              <Link
                key={z.id}
                href={`/worlds/${z.id}`}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-950/60 px-2.5 py-1 text-xs font-medium text-gold-300 hover:border-emerald-400 hover:text-white"
              >
                {getZoneDisplayName(ZONES[z.id], false, locale)}
              </Link>
            ))}
          </div>
        </GlassPanel>
      </div>

      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/events" variant="primary">
          {isHi ? 'सभी 19 इवेंट्स देखें' : 'Browse All 19 Events'}
        </ButtonLink>
        <ButtonLink href="/rules" variant="secondary">
          {isHi ? 'नियम व पारदर्शिता नीतियाँ' : 'Rules & Transparency Docs'}
        </ButtonLink>
        <ButtonLink href="/register" variant="secondary">
          {isHi ? 'रुचि पंजीकरण करें' : 'Register Interest'}
        </ButtonLink>
      </div>
    </div>
  );
}
