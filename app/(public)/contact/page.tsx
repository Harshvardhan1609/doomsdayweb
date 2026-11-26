import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { Mail, MapPin, ShieldAlert } from 'lucide-react';
import { ContactForm } from '@/components/public/ContactForm';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact & Support | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Contact SIN School of AI for festival enquiries, institution delegations, accessibility requests, vendor applications, or sponsorships.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const params = await searchParams;
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  const topics = [
    { value: 'general', label: isHi ? 'सामान्य जानकारी / प्रतिभागी सहायता' : 'General / Participant Support' },
    { value: 'institution', label: isHi ? 'स्कूल व कॉलेज प्रतिनिधिमंडल' : 'School & College Delegation' },
    { value: 'accessibility', label: isHi ? 'सुगम्यता व विशेष सहायता' : 'Accessibility & Reasonable Adjustments' },
    { value: 'vendor', label: isHi ? 'मार्केटप्लेस / स्टॉल पूछताछ' : 'Marketplace / Stall Enquiry' },
    { value: 'sponsorship', label: isHi ? 'प्रायोजन / साझेदारी' : 'Sponsorship & Patronage' },
    { value: 'welfare', label: isHi ? 'कल्याण / अभिभावक सहमति सहायता' : 'Welfare & Guardian Consent Support' },
  ];

  const defaultTopic = topics.some((t) => t.value === params.topic) ? params.topic : 'general';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <StatusPill tone="success">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          {isHi ? 'संपर्क एवं सहायता डेस्क' : 'Support & Enquiries'}
        </StatusPill>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
          {isHi ? 'सहायता केंद्र से संपर्क करें' : 'Contact & Help Desk'}
        </h1>
        <p className="mt-2 text-sm text-gold-400">
          {isHi
            ? 'आपका संदेश हमारे समर्थन डेटाबेस में सुरक्षित रूप से दर्ज होता है और संबंधित विभाग को भेजा जाता है।'
            : 'All submissions write to our festival support queue with audit-tracked status and privacy protections.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <GlassPanel>
            <div className="flex items-center gap-2 text-gold-300">
              <MapPin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase">
                {isHi ? 'आयोजन स्थल व तिथियाँ' : 'Dates & City'}
              </h2>
            </div>
            <p className="mt-2 text-sm text-white">24–25 December 2026 (IST)</p>
            <p className="mt-1 text-xs text-gold-400">
              {isHi
                ? 'जोधपुर, राजस्थान — परिसर स्थान शीघ्र घोषित किया जाएगा।'
                : 'Jodhpur, Rajasthan — Jodhpur campus to be announced.'}
            </p>
          </GlassPanel>

          <GlassPanel>
            <div className="flex items-center gap-2 text-gold-300">
              <Mail className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase">
                {isHi ? 'स्वयंसेवक ईमेल (डूम आर्मी)' : 'Volunteer Intake Email'}
              </h2>
            </div>
            <p className="mt-2 text-xs text-gold-400">
              {isHi
                ? 'केवल डूम आर्मी छात्र स्वयंसेवक आवेदन हेतु (अंतिम तिथि 28 नवम्बर 2026):'
                : 'Dedicated email route for Doom Army student volunteer applications (closes 28 Nov 2026):'}
            </p>
            <a
              href="mailto:ceo@sintechnologies.in?subject=Doom%20Army%20Volunteer%20-%20Full%20Name%20-%20Preferred%20Role"
              className="mt-2 inline-block text-sm font-semibold text-emerald-400 underline"
            >
              ceo@sintechnologies.in
            </a>
          </GlassPanel>

          <GlassPanel>
            <div className="flex items-center gap-2 text-sin-red-500">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase text-gold-300">
                {isHi ? 'सुगम्यता व नीतियाँ' : 'Policies & Escalation'}
              </h2>
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <ButtonLink href="/accessibility" variant="ghost" className="justify-start px-2">
                {isHi ? 'सुगम्यता सहायता →' : 'Accessibility Guide →'}
              </ButtonLink>
              <ButtonLink href="/refunds" variant="ghost" className="justify-start px-2">
                {isHi ? 'रिफंड व स्थानांतरण →' : 'Refund & Transfer Policy →'}
              </ButtonLink>
            </div>
          </GlassPanel>
        </div>

        <GlassPanel className="lg:col-span-2">
          <h2 className="mb-4 font-display text-lg font-semibold text-gold-500 uppercase">
            {isHi ? 'ऑनलाइन सहायता टिकट दर्ज करें' : 'Send Support Ticket'}
          </h2>
          <ContactForm locale={locale} topics={topics} defaultTopic={defaultTopic} />
        </GlassPanel>
      </div>
    </div>
  );
}
