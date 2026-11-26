import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { Award, ShieldCheck } from 'lucide-react';
import { getPublishedSponsorsData } from '@/lib/server/data/public';
import { ContactForm } from '@/components/public/ContactForm';
import { EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sponsors & Patron Packages | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Published signed sponsors (never unapproved or placeholder logos) plus Presenting, Zone, and Community patronage packages.',
  alternates: { canonical: '/sponsors' },
};

const TIER_ORDER = ['presenting', 'zone', 'community', 'in_kind', 'host'] as const;

export default async function SponsorsPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const sponsors = await getPublishedSponsorsData();

  const tierLabels: Record<string, string> = {
    presenting: isHi ? 'प्रस्तुतकर्ता संरक्षक' : 'Presenting Patron',
    zone: isHi ? 'प्रणाली / ज़ोन संरक्षक' : 'System / Zone Patrons',
    community: isHi ? 'सामुदायिक व हैकाथॉन संरक्षक' : 'Community & Hackathon Patrons',
    in_kind: isHi ? 'सामग्री सहयोगी' : 'In-Kind Supporters',
    host: isHi ? 'आयोजक संस्थान' : 'Organising Host',
  };

  const packages = [
    {
      name: isHi ? 'प्रस्तुतकर्ता संरक्षक (Presenting Patron)' : 'Presenting Patron',
      slots: '1 slot',
      amount: '₹1,50,000',
      desc: isHi
        ? 'मुख्य मंच व समग्र आयोजन पर प्रमुख ब्रांड उपस्थिति + 1 प्रायोजक सक्रियण बे (निर्णय प्रक्रिया से पूर्णतः पृथक)।'
        : 'Lead brand visibility across main stage & print backdrops plus a dedicated 3×3 m activation bay. Zero judging or scoring access.',
    },
    {
      name: isHi ? 'प्रणाली संरक्षक (Zone Patron)' : 'System / Zone Patron',
      slots: '4 slots',
      amount: '₹1,00,000',
      desc: isHi
        ? '4 तकनीकी/रचनात्मक प्रणालियों में से किसी एक पर विशिष्ट ब्रांड उपस्थिति व सक्रियण क्षेत्र।'
        : 'Dedicated branding within one approved non-exclusive system plus a campus activation bay.',
    },
    {
      name: isHi ? 'सामुदायिक / हैकाथॉन संरक्षक' : 'Community / Hackathon Patron',
      slots: '6 slots',
      amount: '₹25,000',
      desc: isHi
        ? 'हैकाथॉन, छात्र क्रिएटर या प्रतिभागी स्वागत किट में सामुदायिक ब्रांड सहयोग।'
        : 'Community partner attribution across hackathon briefing boards and digital programme listings.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <StatusPill tone="proposed">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          {isHi ? 'प्रायोजक एवं संरक्षक' : 'Sponsors & Patronage'}
        </StatusPill>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
          {isHi ? 'प्रायोजक व साझेदारी' : 'Sponsors & Patron Packages'}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gold-400">
          {isHi
            ? 'यहाँ केवल अनुमोदित एवं हस्ताक्षरित प्रायोजकों को ही दर्शाया जाता है। किसी भी प्रायोजक को निर्णायक मंडल या छात्र डेटा तक पहुँच नहीं मिलती।'
            : 'Only signed, asset-approved sponsors are published below. Sponsors never access minor data, opt-out emails, or competition judging scores.'}
        </p>
      </div>

      {/* Live Published Sponsors (omit empty tiers) */}
      <section aria-labelledby="confirmed-sponsors" className="mb-10">
        <h2 id="confirmed-sponsors" className="font-display text-xl font-semibold text-gold-500 uppercase">
          {isHi ? 'अनुमोदित साझेदार' : 'Confirmed Partners'}
        </h2>
        {sponsors.length === 0 ? (
          <EmptyState
            className="mt-4"
            title={isHi ? 'प्रायोजक स्वीकृति प्रगति पर है' : 'Official Sponsors Pending Contract Sign-Off'}
            description={
              isHi
                ? 'अनुबंध और ब्रांड परिसंपत्तियों के अनुमोदन के बाद स्वीकृत साझेदारों के नाम यहाँ प्रदर्शित होंगे। कोई भी प्लेसहोल्डर लोगो नहीं लगाया गया है।'
                : 'Confirmed partners will appear here only after signed agreements and brand asset approval. No placeholder logos or unapproved partner names are displayed.'
            }
          />
        ) : (
          <div className="mt-4 space-y-6">
            {TIER_ORDER.map((tier) => {
              const items = sponsors.filter((s) => s.tier === tier);
              if (items.length === 0) return null;
              return (
                <GlassPanel key={tier}>
                  <h3 className="font-display text-base font-semibold text-gold-500 uppercase">
                    {tierLabels[tier]}
                  </h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        data-testid={`published-sponsor-card-${item.id}`}
                        className="flex flex-col justify-between rounded-[4px] border border-gold-500/20 bg-obsidian-950/60 p-4"
                      >
                        <div>
                          {(item.lightLogoSrc || item.darkLogoSrc) && (
                            <div className="mb-3 flex h-16 items-center justify-center rounded-[2px] border border-obsidian-700 bg-obsidian-900 p-2">
                              {/* Consistent optical sizing, object-fit contain, no crop or recolour */}
                              <img
                                src={item.lightLogoSrc || item.darkLogoSrc || ''}
                                alt={item.altText}
                                className="max-h-12 max-w-[160px] object-contain"
                              />
                            </div>
                          )}
                          <div className="font-semibold text-white">{item.displayName}</div>
                          <p className="mt-1 text-xs text-gold-400">{item.altText}</p>
                        </div>
                        {item.websiteUrl && (
                          <a
                            href={item.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-block text-xs text-emerald-400 underline"
                          >
                            {item.websiteUrl}
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </GlassPanel>
              );
            })}
          </div>
        )}
      </section>

      {/* Packages */}
      <section aria-labelledby="sponsor-packages" className="mb-10">
        <h2 id="sponsor-packages" className="font-display text-xl font-semibold text-gold-500 uppercase">
          {isHi ? 'प्रस्तावित प्रायोजन पैकेज' : 'Proposed Sponsorship Tiers'}
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {packages.map((pkg) => (
            <GlassPanel key={pkg.name} className="flex flex-col justify-between">
              <div>
                <span className="text-xs font-medium text-emerald-400">{pkg.slots}</span>
                <h3 className="mt-1 font-display text-lg font-semibold text-white uppercase">
                  {pkg.name}
                </h3>
                <div className="mt-2 text-2xl font-bold text-gold-300">{pkg.amount}</div>
                <p className="mt-3 text-xs leading-relaxed text-gold-400">{pkg.desc}</p>
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isHi ? 'निर्णय-प्रक्रिया से स्वतंत्र' : 'Editorial & judging firewall enforced'}</span>
              </div>
            </GlassPanel>
          ))}
        </div>
      </section>

      {/* Prospect Sponsor Inquiry Form */}
      <GlassPanel>
        <h2 className="font-display text-xl font-semibold text-gold-500 uppercase">
          {isHi ? 'संभावित प्रायोजक पूछताछ फ़ॉर्म' : 'Sponsor Prospect Enquiry'}
        </h2>
        <p className="mt-1 mb-5 text-sm text-gold-400">
          {isHi
            ? 'संस्थागत साझेदारी डेस्क से जुड़ने के लिए अपना विवरण भेजें। किसी भी छात्र संपर्क डेटा का आदान-प्रदान नहीं किया जाता।'
            : 'Submit an enquiry directly to the festival partnership desk. All proposals undergo legal & brand review.'}
        </p>
        <ContactForm
          locale={locale}
          defaultTopic="sponsorship"
          topics={[
            { value: 'sponsorship', label: isHi ? 'प्रायोजन / कॉर्पोरेट साझेदारी' : 'Sponsorship / Patron Package' },
            { value: 'in_kind', label: isHi ? 'उपकरण / इन-काइंड सहयोग' : 'In-Kind / Hardware Support' },
          ]}
          submitLabel={isHi ? 'प्रायोजन पूछताछ भेजें' : 'Submit Sponsor Enquiry'}
        />
      </GlassPanel>
    </div>
  );
}
