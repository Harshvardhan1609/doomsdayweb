import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { LegalDocView } from '@/components/public/LegalDocView';
import { getLegalDocData } from '@/lib/server/data/public';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Policy | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Data minimisation, welfare privacy, opt-in consent, and 30-day retention policy for SINVERSE DOOMSDAY.',
  alternates: { canonical: '/privacy' },
};

export default async function PrivacyPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const doc = await getLegalDocData('privacy');

  return (
    <LegalDocView
      locale={locale}
      title={isHi ? doc.titleHi : doc.titleEn}
      version={doc.version}
      status={doc.status}
      sections={isHi ? doc.sectionsHi : doc.sectionsEn}
      extraLinks={[
        { href: '/terms', label: isHi ? 'सहभागिता शर्तें' : 'Terms & Inclusions' },
        { href: '/refunds', label: isHi ? 'रिफंड नीति' : 'Refund Policy' },
        { href: '/rules', label: isHi ? 'नियम सूचकांक' : 'Rules Index' },
      ]}
    />
  );
}
