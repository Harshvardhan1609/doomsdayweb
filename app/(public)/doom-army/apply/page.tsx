import type { Metadata } from 'next';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';
import { VolunteerApplyForm } from '@/components/ops/VolunteerApplyForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Doom Army Web Intake | SINVERSE DOOMSDAY',
  alternates: { canonical: '/doom-army/apply' },
};

export default async function DoomArmyApplyPage() {
  const flags = await getActiveFeatureFlags();

  return (
    <div className="protocol-container max-w-4xl space-y-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-obsidian-600 pb-4">
        <div>
          <StatusPill tone={flags.volunteer_web_intake_enabled ? 'success' : 'warning'}>
            {flags.volunteer_web_intake_enabled ? 'WEB INTAKE ACTIVE' : 'EMAIL INTAKE OFFICIAL'}
          </StatusPill>
          <h1 className="type-h1 mt-2">Doom Army Volunteer Application</h1>
          <p className="type-small text-gold-400">
            40 posts per shift · Shift A (08:30–14:30) / Shift B (14:00–20:00 IST) · Application deadline 28 Nov 2026.
          </p>
        </div>
        <ButtonLink href="/doom-army" variant="secondary">
          Back to Doom Army Brief
        </ButtonLink>
      </div>

      {!flags.volunteer_web_intake_enabled ? (
        <GlassPanel className="space-y-3" data-testid="volunteer-email-only-notice">
          <h2 className="type-h3 text-gold-300">Official Application Route: Email Only</h2>
          <p className="text-sm text-white">
            Web form intake (`volunteer_web_intake_enabled`) is currently closed pending organiser approval. Send your one-page PDF resume directly to{' '}
            <a
              href="mailto:ceo@sintechnologies.in?subject=Doom%20Army%20Volunteer%20-%20Full%20Name%20-%20Preferred%20Role"
              className="font-semibold text-emerald-300 underline"
            >
              ceo@sintechnologies.in
            </a>{' '}
            with subject <span className="font-mono text-gold-300">Doom Army Volunteer - Full Name - Preferred Role</span> before 28 November 2026.
          </p>
        </GlassPanel>
      ) : (
        <VolunteerApplyForm />
      )}
    </div>
  );
}
