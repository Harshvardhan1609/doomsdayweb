import { getTranslations } from 'next-intl/server';
import { ButtonLink, GlassPanel, Logo, StatusPill } from '@/components/ui';

export default async function ForbiddenPage() {
  const t = await getTranslations('auth');

  return (
    <div className="protocol-container py-16 md:py-24">
      <GlassPanel ornate className="mx-auto max-w-xl space-y-6 text-center">
        <div className="flex justify-center">
          <StatusPill tone="danger">403 · RESTRICTED SECTOR</StatusPill>
        </div>
        <h1 className="type-h1">{t('forbiddenTitle')}</h1>
        <p className="type-body text-gold-400">{t('forbiddenLead')}</p>
        <div className="flex justify-center">
          <Logo variant="school" widthPx={120} withClearSpace={false} />
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <ButtonLink href="/dashboard" variant="primary">
            Participant Dashboard
          </ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Return Home
          </ButtonLink>
        </div>
      </GlassPanel>
    </div>
  );
}
