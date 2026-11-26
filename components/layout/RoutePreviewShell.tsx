import { getLocale } from 'next-intl/server';
import { ButtonLink, GlassPanel, Logo, StatusPill } from '@/components/ui';

export interface RoutePreviewShellProps {
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
  phaseNote: string;
  phaseNoteHi: string;
}

export async function RoutePreviewShell({
  title,
  titleHi,
  description,
  descriptionHi,
  phaseNote,
  phaseNoteHi,
}: RoutePreviewShellProps) {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  return (
    <div className="protocol-container py-12 md:py-20">
      <GlassPanel ornate className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StatusPill tone="proposed">{isHi ? 'प्रस्तावित मार्ग' : 'PROPOSED MODULE'}</StatusPill>
          <Logo variant="school" widthPx={112} withClearSpace={false} locale={locale} />
        </div>

        <h1 className="type-h1">{isHi ? titleHi : title}</h1>
        <p className="type-body text-gold-300">{isHi ? descriptionHi : description}</p>
        <p className="type-small text-gold-400">{isHi ? phaseNoteHi : phaseNote}</p>

        <div className="flex flex-wrap gap-3 pt-2">
          <ButtonLink href="/" variant="primary">
            {isHi ? 'होम पर वापस जाएँ' : 'Back to home'}
          </ButtonLink>
        </div>
      </GlassPanel>
    </div>
  );
}
