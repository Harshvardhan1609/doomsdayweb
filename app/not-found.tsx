import { ButtonLink, GlassPanel, Logo, StatusPill } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <div className="protocol-container py-16 md:py-24">
      <GlassPanel ornate className="mx-auto max-w-xl space-y-6 text-center">
        <div className="flex justify-center">
          <StatusPill tone="warning">404 · SECTOR NOT FOUND</StatusPill>
        </div>
        <h1 className="type-h1">SIGNAL LOST</h1>
        <p className="type-body text-gold-400">
          The requested coordinate does not exist in the Jodhpur protocol index.
        </p>
        <div className="flex justify-center pt-2">
          <Logo variant="school" widthPx={120} withClearSpace={false} />
        </div>
        <div className="flex justify-center pt-2">
          <ButtonLink href="/" variant="primary">
            Return to Hall
          </ButtonLink>
        </div>
      </GlassPanel>
    </div>
  );
}
