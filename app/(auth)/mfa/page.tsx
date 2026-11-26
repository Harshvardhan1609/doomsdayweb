import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/authz';
import { MfaSetupClient } from '@/components/auth/MfaSetupClient';

export const dynamic = 'force-dynamic';

export default async function MfaPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const actor = await requireUser({ redirectToLogin: true });
  const params = await searchParams;
  const t = await getTranslations('auth');
  const nextPath = params.next && params.next.startsWith('/') ? params.next : '/admin';

  return (
    <div className="protocol-container py-12 md:py-20">
      <MfaSetupClient
        title={t('mfaTitle')}
        lead={t('mfaLead')}
        nextPath={nextPath}
        currentAal={actor.aal}
      />
    </div>
  );
}
