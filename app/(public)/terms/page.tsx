import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { LegalDocView } from '@/components/public/LegalDocView';
import { getLegalDocData } from '@/lib/server/data/public';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Terms & Pass Inclusions | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Proposed terms of participation, pass inclusions, roster lock deadlines (20 Dec 2026), and independence disclosure.',
  alternates: { canonical: '/terms' },
};

export default async function TermsPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const doc = await getLegalDocData('terms');

  return (
    <LegalDocView
      locale={locale}
      title={isHi ? doc.titleHi : doc.titleEn}
      version={doc.version}
      status={doc.status}
      sections={isHi ? doc.sectionsHi : doc.sectionsEn}
      extraLinks={[
        { href: '/privacy', label: isHi ? 'गोपनीयता नीति' : 'Privacy Policy' },
        { href: '/refunds', label: isHi ? 'रिफंड नीति' : 'Refund Policy' },
        { href: '/passes', label: isHi ? 'पास देखें' : 'View Passes' },
      ]}
    />
  );
}
