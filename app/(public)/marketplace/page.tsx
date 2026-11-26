import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { CalendarClock, ShieldAlert, Store } from 'lucide-react';
import { SEED_STALL_TYPES } from '@/lib/domain/seed-catalogue';
import { getPublicApprovedExhibitors } from '@/lib/server/ops-store';
import { MarketplaceVendorForm } from '@/components/ops/MarketplaceVendorForm';
import { ButtonLink, EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Creator Marketplace & Stalls | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Food, retail, and student creator/startup stalls (12/18/20+4 bays), approved documentation rules, 15 Dec 2026 balance & deposit terms.',
  alternates: { canonical: '/marketplace' },
};

function formatInr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

export default async function MarketplacePage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const approvedExhibitors = getPublicApprovedExhibitors();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <StatusPill tone="success">
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            {isHi ? 'क्रिएटर मार्केटप्लेस व स्टॉल' : 'Marketplace & Exhibitor Bays'}
          </StatusPill>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
            {isHi ? 'मार्केटप्लेस व स्टॉल आवेदन' : 'Creator, Retail & Food Marketplace'}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gold-400">
            {isHi
              ? 'खाद्य, मूल मर्चेंडाइज़ और छात्र स्टार्टअप के लिए 2-दिवसीय स्टॉल। सभी विक्रेता सत्यापन व सुरक्षा नियमों के अधीन।'
              : '2-day exhibitor bays (24–25 Dec 2026) for Food & Beverage, Retail & Merchandise, and Student Creators/Startups. Subject to organiser vetting and campus safety approval.'}
          </p>
        </div>
        <ButtonLink href="/register?role=vendor" variant="primary">
          {isHi ? 'स्टॉल रुचि दर्ज करें' : 'Register Exhibitor Interest'}
        </ButtonLink>
      </div>

      {/* Stall Categories */}
      <div className="mb-8 grid gap-4 md:grid-cols-2">
        {SEED_STALL_TYPES.map((stall) => (
          <GlassPanel key={stall.type} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
                  {isHi ? stall.titleHi : stall.titleEn}
                </h2>
                <StatusPill tone={stall.feePaise > 0 ? 'success' : 'proposed'}>
                  {stall.count} {isHi ? 'स्टॉल' : 'bays'} · {stall.size}
                </StatusPill>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm">
                <div>
                  <span className="text-xs text-gold-400">{isHi ? '2-दिवसीय शुल्क:' : '2-Day Fee:'} </span>
                  <span className="font-semibold text-white">
                    {stall.feePaise > 0
                      ? formatInr(stall.feePaise)
                      : isHi
                        ? 'प्रायोजक अनुबंध में शामिल'
                        : 'Sponsor contract only'}
                  </span>
                </div>
                {stall.depositPaise > 0 && (
                  <div>
                    <span className="text-xs text-gold-400">
                      {isHi ? 'वापसी योग्य जमा:' : 'Refundable Deposit:'}{' '}
                    </span>
                    <span className="font-semibold text-emerald-400">
                      {formatInr(stall.depositPaise)}
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-gold-400">
                <strong className="text-white">{isHi ? 'आवश्यक दस्तावेज़: ' : 'Required documents: '}</strong>
                {stall.docsEn}
              </p>
            </div>
          </GlassPanel>
        ))}
      </div>

      {/* Payment Schedule & Prohibited Items */}
      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <GlassPanel>
          <div className="flex items-center gap-2 text-emerald-400">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'भुगतान व आवंटन समय-सीमा' : 'Allocation & Settlement Schedule'}
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-gold-400">
            <li>• {isHi ? 'आवंटन स्वीकृति पर 50% बुकिंग शुल्क देय होगा।' : '50% stall booking fee due upon allocation confirmation.'}</li>
            <li>
              •{' '}
              {isHi
                ? 'शेष 50% शुल्क + ₹1,000 वापसी योग्य सफाई/अनुपालन जमा 15 दिसंबर 2026 तक।'
                : 'Remaining 50% balance + ₹1,000 refundable cleanup/compliance deposit due by 15 December 2026.'}
            </li>
            <li>• {isHi ? '4 प्रायोजक सक्रियण बे अलग रखे गए हैं और सशुल्क सूची में नहीं गिने जाते।' : '4 sponsor activation bays are contractually reserved and excluded from paid stall inventory.'}</li>
          </ul>
        </GlassPanel>

        <GlassPanel>
          <div className="flex items-center gap-2 text-sin-red-500">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              {isHi ? 'प्रतिबंधित वस्तुएँ व सुरक्षा नियम' : 'Prohibited Goods & Site Rules'}
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-gold-400">
            <li>• {isHi ? 'नकली उत्पाद, अनधिकृत ट्रेडमार्क सामग्री, नुकीले हथियार और मद्यपान पूरी तरह वर्जित हैं।' : 'Strictly prohibited: counterfeit goods, weapon-like replicas/sharp items, alcohol, tobacco, and open flames outside approved food zones.'}</li>
            <li>• {isHi ? 'खाद्य विक्रेताओं के लिए FSSAI पंजीकरण एवं अपशिष्ट प्रबंधन अनिवार्य है।' : 'All food vendors must display FSSAI credentials and use campus-approved power drops.'}</li>
          </ul>
        </GlassPanel>
      </div>

      {/* Approved Exhibitors Directory (ONLY approved + published; zero contacts/private docs) */}
      <section aria-labelledby="approved-exhibitors" className="mb-10" data-testid="public-exhibitors-directory">
        <h2 id="approved-exhibitors" className="mb-4 font-display text-xl font-semibold text-gold-500 uppercase">
          {isHi ? 'अनुमोदित प्रदर्शक निर्देशिका' : 'Approved Exhibitors Directory'}
        </h2>
        {approvedExhibitors.length === 0 ? (
          <EmptyState
            title={isHi ? 'स्वीकृत प्रदर्शक सूची शीघ्र प्रकाशित होगी' : 'Approved Exhibitors Directory Opens After Allocation'}
            description={
              isHi
                ? 'दस्तावेज़ सत्यापन और स्टॉल आवंटन पूर्ण होने के बाद ही अनुमोदित विक्रेताओं के नाम यहाँ प्रदर्शित किए जाएंगे। कोई काल्पनिक नाम नहीं जोड़ा गया है।'
                : 'Verified creators, startups, and food vendors will appear here once FSSAI/ID vetting and bay allocations close (15 Dec 2026). No placeholder brands are listed.'
            }
            action={
              <ButtonLink href="/contact?topic=vendor" variant="secondary">
                {isHi ? 'स्टॉल टीम से संपर्क करें' : 'Contact Marketplace Team'}
              </ButtonLink>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approvedExhibitors.map((ex) => (
              <GlassPanel key={ex.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-white">{ex.businessName}</h3>
                  <StatusPill tone="success">{ex.stallCode}</StatusPill>
                </div>
                <p className="font-mono text-[11px] text-emerald-300 uppercase">
                  {ex.stallType} · {ex.sizeLabel}
                </p>
                <p className="text-xs text-gold-400">{ex.productsSummary}</p>
              </GlassPanel>
            ))}
          </div>
        )}
      </section>

      <section id="apply-stall">
        <MarketplaceVendorForm />
      </section>
    </div>
  );
}
