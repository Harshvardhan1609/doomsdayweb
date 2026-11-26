import { notFound } from 'next/navigation';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { EmptyState, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function ResultsPage() {
  const flags = await getActiveFeatureFlags();
  if (!flags.public_results_enabled) {
    notFound();
  }

  return (
    <div className="protocol-container space-y-6 py-12">
      <StatusPill tone="success">VERIFIED COMPETITION RESULTS</StatusPill>
      <h1 className="type-h1">OFFICIAL RESULTS &amp; STANDINGS</h1>
      <EmptyState
        title="No published results yet"
        description="Verified category results and institutional trophy standings will appear here after judge sign-off."
      />
    </div>
  );
}
