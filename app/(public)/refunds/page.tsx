import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { LegalDocView } from '@/components/public/LegalDocView';
import { getLegalDocData } from '@/lib/server/data/public';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Refund & Transfer Policy | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Voluntary cancellation deadline (10 Dec 2026), named transfer cutoff (20 Dec 2026), and 7-day refund processing.',
  alternates: { canonical: '/refunds' },
};

export default async function RefundsPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const doc = await getLegalDocData('refunds');

  return (
    <LegalDocView
      locale={locale}
      title={isHi ? doc.titleHi : doc.titleEn}
      version={doc.version}
      status={doc.status}
      sections={isHi ? doc.sectionsHi : doc.sectionsEn}
      extraLinks={[
        { href: '/terms', label: isHi ? 'सहभागिता शर्तें' : 'Terms & Inclusions' },
        { href: '/privacy', label: isHi ? 'गोपनीयता नीति' : 'Privacy Policy' },
        { href: '/passes', label: isHi ? 'पास देखें' : 'View Passes' },
      ]}
    />
  );
}
