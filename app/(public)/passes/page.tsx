import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { getPassDisplayName } from '@/lib/config/passes';
import { getActiveFeatureFlags, getPassOffersData } from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, PriceTag, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Saga Passes & Pricing | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Compare proposed festival passes, institutional minimum-five delegation rates, entitlements, and refund deadlines.',
  alternates: { canonical: '/passes' },
};

export default async function PassesPage() {
  const [localeRaw, flags, passes] = await Promise.all([
    getLocale(),
    getActiveFeatureFlags(),
    getPassOffersData(),
  ]);

  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  const twoDay = passes.find((p) => p.id === 'two_day');
  const competitor = passes.find((p) => p.id === 'competitor');
  const multi = passes.find((p) => p.id === 'multi');

  return (
    <div className="protocol-container space-y-10 py-12">
      <header className="space-y-3 border-b border-obsidian-600 pb-6">
        <StatusPill tone="proposed">
          {isHi ? 'प्रस्तावित पास व शुल्क (INR)' : 'PROPOSED PASS TIERS · DB-PRICED'}
        </StatusPill>
        <h1 className="type-h1">{isHi ? 'सागा पास एवं पात्रता' : 'SAGA PASSES & ENTITLEMENTS'}</h1>
        <p className="type-body max-w-3xl text-gold-400">
          {isHi
            ? 'हर वैध पास में मंच दर्शक प्रवेश, क्रिएटर क्षेत्र, कैज़ुअल परेड और आरक्षित सामान्य गतिविधियाँ शामिल हैं। भोजन, खरीदारी और यात्रा अलग हैं।'
            : 'Every valid pass includes stage audiences, creator browsing, the casual cosplay parade, and reserved common activities on valid dates. Food, retail purchases, travel, and accommodation are extra.'}
        </p>
      </header>

      {/* Pass Comparison Table */}
      <div className="overflow-x-auto rounded-[4px] border border-obsidian-600 bg-obsidian-950">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead className="border-b border-obsidian-600 bg-emerald-900/50 font-mono text-[12px] tracking-[0.06em] text-gold-300 uppercase">
            <tr>
              <th className="px-4 py-3">{isHi ? 'पास श्रेणी' : 'Pass Tier'}</th>
              <th className="px-4 py-3">{isHi ? 'वैधता' : 'Validity'}</th>
              <th className="px-4 py-3">{isHi ? 'प्रतियोगिता विकल्प' : 'Competitive Choices'}</th>
              <th className="px-4 py-3">{isHi ? 'सार्वजनिक मूल्य' : 'Public Price'}</th>
              <th className="px-4 py-3">{isHi ? 'संस्थान मूल्य (5+)' : 'Institution Price (5+)'}</th>
              <th className="px-4 py-3">{isHi ? 'क्रिया' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-obsidian-600">
            {passes.map((pass) => {
              const name = getPassDisplayName(pass, flags.franchise_names_enabled, locale);
              return (
                <tr key={pass.id} className="hover:bg-obsidian-800/50">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-white">{name}</p>
                    <p className="mt-1 text-[13px] text-gold-400">
                      {isHi ? pass.summaryHi : pass.summary}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-gold-300">
                    {pass.validityDays === 1
                      ? isHi
                        ? '1 चयनित तिथि'
                        : '1 chosen date'
                      : isHi
                        ? 'दोनों तिथियाँ (24–25 Dec)'
                        : 'Both days (24–25 Dec)'}
                  </td>
                  <td className="px-4 py-4 font-mono text-white">{pass.competitiveChoices}</td>
                  <td className="px-4 py-4">
                    <PriceTag paise={pass.publicPricePaise} className="text-[18px] text-white" />
                  </td>
                  <td className="px-4 py-4">
                    <PriceTag
                      paise={pass.institutionPricePaise}
                      className="text-[18px] text-emerald-200"
                    />
                  </td>
                  <td className="px-4 py-4">
                    <ButtonLink
                      href={`/register?pass=${pass.id}`}
                      variant={flags.paid_sales_enabled ? 'primary' : 'secondary'}
                    >
                      {flags.paid_sales_enabled
                        ? isHi
                          ? 'अभी खरीदें'
                          : 'Select pass'
                        : isHi
                          ? 'रुचि दर्ज करें'
                          : 'Register interest'}
                    </ButtonLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Institutional 5-pack Totals (computed dynamically from DB paise) */}
      <div className="grid gap-6 md:grid-cols-2">
        <GlassPanel ornate className="space-y-4">
          <h2 className="type-h3 text-gold-300">
            {isHi ? 'संस्थान 5-सदस्य प्रतिनिधिमंडल योग' : 'Five-Pack Institutional Totals (Min 5 Unique Students)'}
          </h2>
          <p className="type-small text-gold-400">
            {isHi
              ? 'एक ही संस्थान के कम से कम पाँच नामित छात्रों का दल तीनों दो-दिवसीय श्रेणियों को मिला सकता है।'
              : 'Verified delegations of at least 5 unique students may mix the three two-day tiers.'}
          </p>
          <dl className="space-y-2 border-t border-obsidian-600 pt-3">
            {twoDay && (
              <div className="flex justify-between">
                <dt className="text-white">5 × {getPassDisplayName(twoDay, flags.franchise_names_enabled, locale)}</dt>
                <dd>
                  <PriceTag paise={twoDay.institutionPricePaise * 5} className="text-gold-300" />
                </dd>
              </div>
            )}
            {competitor && (
              <div className="flex justify-between">
                <dt className="text-white">5 × {getPassDisplayName(competitor, flags.franchise_names_enabled, locale)}</dt>
                <dd>
                  <PriceTag paise={competitor.institutionPricePaise * 5} className="text-gold-300" />
                </dd>
              </div>
            )}
            {multi && (
              <div className="flex justify-between">
                <dt className="text-white">5 × {getPassDisplayName(multi, flags.franchise_names_enabled, locale)}</dt>
                <dd>
                  <PriceTag paise={multi.institutionPricePaise * 5} className="text-gold-300" />
                </dd>
              </div>
            )}
          </dl>
        </GlassPanel>

        <GlassPanel className="space-y-4">
          <h2 className="type-h3 text-gold-300">
            {isHi ? 'क्या अतिरिक्त है एवं रिफंड शर्तें' : 'What Is Extra & Policy Summary'}
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[14px] text-gold-400">
            <li>Food, beverages, retail merchandise, travel, and accommodation are separate.</li>
            <li>Ideathon requires valid access across both dates.</li>
            <li>Multi-Event requires two compatible, non-overlapping categories checked with 10-minute buffers.</li>
            <li>Voluntary full refund cutoff: 10 Dec 2026 18:00 IST; named transfers until 20 Dec 18:00 IST.</li>
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/refunds" className="text-[14px] font-medium text-emerald-400 hover:underline">
              Read full refund policy
            </Link>
            <Link href="/terms" className="text-[14px] font-medium text-gold-300 hover:underline">
              Read terms of participation
            </Link>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
