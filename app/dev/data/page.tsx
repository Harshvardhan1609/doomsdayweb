import { notFound } from 'next/navigation';
import { getDevDatabaseSummary } from '@/lib/server/data/catalogue';
import { formatIST } from '@/lib/config/time';
import { GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function DevDataViewerPage() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEV_KIT !== 'true') {
    notFound();
  }

  const summary = await getDevDatabaseSummary();

  return (
    <div className="protocol-container space-y-8 py-12">
      <header className="space-y-2 border-b border-obsidian-600 pb-6">
        <StatusPill tone={summary.source === 'supabase' ? 'success' : 'warning'}>
          DEV-ONLY DATA VIEWER · {summary.source.toUpperCase()}
        </StatusPill>
        <h1 className="type-h1">SUPABASE SCHEMA &amp; SEED VIEWER</h1>
        <p className="type-body text-gold-400">
          Server-only inspection of edition configuration, flags, and seed counts. No PII or secrets exposed.
        </p>
      </header>

      {summary.errorMessage && (
        <GlassPanel className="border-warning/60">
          <p className="type-small text-warning">
            Database note: {summary.errorMessage}. Apply migrations and seed once Docker or remote DB credentials are configured.
          </p>
        </GlassPanel>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <GlassPanel ornate className="space-y-4">
          <h2 className="type-h3 text-gold-300">Feature Flags (Fail-Closed)</h2>
          <dl className="space-y-2 text-[14px]">
            {Object.entries(summary.flags).map(([key, val]) => (
              <div key={key} className="flex items-center justify-between border-b border-obsidian-600 py-1.5">
                <dt className="font-mono text-[12px] text-gold-400">{key}</dt>
                <dd>
                  <StatusPill tone={val ? 'success' : 'neutral'}>{String(val)}</StatusPill>
                </dd>
              </div>
            ))}
          </dl>
        </GlassPanel>

        <GlassPanel className="space-y-4">
          <h2 className="type-h3 text-gold-300">Seed Table Counts</h2>
          <dl className="grid grid-cols-2 gap-3 text-[14px]">
            {Object.entries(summary.counts).map(([table, count]) => (
              <div key={table} className="rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3">
                <dt className="font-mono text-[11px] text-gold-400 uppercase">{table}</dt>
                <dd className="mt-1 text-[20px] font-semibold text-white tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
        </GlassPanel>
      </div>

      {summary.editionPreview && (
        <GlassPanel className="space-y-2">
          <h2 className="type-h3 text-gold-300">Seeded Edition Preview (IST)</h2>
          <p className="type-small text-white">
            Slug: <span className="font-mono">{summary.editionPreview.slug}</span> · Lifecycle:{' '}
            <span className="font-mono">{summary.editionPreview.lifecycle_status}</span> · Venue confirmed:{' '}
            <span className="font-mono">{String(summary.editionPreview.venue_confirmed)}</span>
          </p>
          <p className="type-small text-gold-400">
            Window: {formatIST(summary.editionPreview.starts_at, 'datetime')} →{' '}
            {formatIST(summary.editionPreview.ends_at, 'datetime')}
          </p>
        </GlassPanel>
      )}
    </div>
  );
}
