import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { HelpCircle } from 'lucide-react';
import { getFaqData } from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Answers on dates, Jodhpur venue confirmation, esports permissions, institution passes, refunds, and student safety.',
  alternates: { canonical: '/faq' },
};

export default async function FaqPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const faqs = await getFaqData();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <StatusPill tone="success">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {isHi ? 'सहायता व प्रश्नोत्तर' : 'Help & FAQ'}
        </StatusPill>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
          {isHi ? 'सामान्य प्रश्न (FAQ)' : 'Frequently Asked Questions'}
        </h1>
        <p className="mt-2 text-sm text-gold-400">
          {isHi
            ? 'तिथियों, पास, संस्थागत छूट, सुरक्षा नियमों और ई-स्पोर्ट्स अनुमतियों से जुड़े स्पष्ट उत्तर।'
            : 'Clear operational answers aligned with the Edition Protocol Guide and proposed policies.'}
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((item) => (
          <GlassPanel key={item.id}>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              {item.category}
            </span>
            <h2 className="mt-1 text-base font-semibold text-white">
              {isHi ? item.questionHi : item.questionEn}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gold-400">
              {isHi ? item.answerHi : item.answerEn}
            </p>
          </GlassPanel>
        ))}
      </div>

      <GlassPanel className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-gold-500 uppercase">
            {isHi ? 'क्या आपका प्रश्न शेष है?' : 'Still have a specific question?'}
          </h2>
          <p className="mt-1 text-xs text-gold-400">
            {isHi
              ? 'हमारे सहायता फ़ॉर्म के माध्यम से सीधे टीम से पूछें।'
              : 'Reach our support team directly with category, refund, or institution enquiries.'}
          </p>
        </div>
        <ButtonLink href="/contact" variant="primary">
          {isHi ? 'संपर्क करें' : 'Contact Support'}
        </ButtonLink>
      </GlassPanel>
    </div>
  );
}
