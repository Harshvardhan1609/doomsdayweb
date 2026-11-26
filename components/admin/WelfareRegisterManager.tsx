'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import type { RestrictedWelfareIncidentRecord } from '@/lib/server/event-day-store';
import { createOrResolveWelfareIncidentAction } from '@/lib/server/actions/event-day';

export function WelfareRegisterManager({
  incidents,
}: {
  incidents: RestrictedWelfareIncidentRecord[];
}) {
  const router = useRouter();
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [category, setCategory] = useState<'medical' | 'safeguarding' | 'conduct' | 'security' | 'accessibility'>('safeguarding');
  const [locationLabel, setLocationLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div>
        <StatusPill tone="danger">RESTRICTED WELFARE REGISTER · DIRECTOR &amp; WELFARE OFFICER ONLY</StatusPill>
        <h1 className="type-h1 mt-2">Safeguarding &amp; Medical Incident Log</h1>
        <p className="type-small text-gold-400">
          Confidential operational register. Never exposed to sponsors, judges, volunteers, or public notices.
        </p>
      </div>

      {feedback && (
        <div role="status" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      <GlassPanel className="space-y-3">
        <div className="flex items-center gap-2 text-sin-red-500">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3 text-gold-300">Log Restricted Incident</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            aria-label="Severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as typeof severity)}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            <option value="safeguarding">Safeguarding / Minor</option>
            <option value="medical">Medical</option>
            <option value="conduct">Code of Conduct</option>
            <option value="security">Security</option>
            <option value="accessibility">Accessibility</option>
          </select>
          <Input placeholder="Location (e.g. Gate 1 / Hall B)" value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} />
        </div>

        <Input placeholder="Factual incident summary (no excess PII)" value={summary} onChange={(e) => setSummary(e.target.value)} />
        <Input placeholder="Immediate response & escort action taken" value={actionTaken} onChange={(e) => setActionTaken(e.target.value)} />

        <Button
          type="button"
          variant="destructive"
          disabled={isPending || !summary || !locationLabel}
          onClick={() =>
            startTransition(async () => {
              const res = await createOrResolveWelfareIncidentAction({
                severity,
                category,
                locationLabel,
                summary,
                actionTaken,
              });
              setFeedback(res.message);
              setSummary('');
              setActionTaken('');
              router.refresh();
            })
          }
        >
          Record Restricted Incident
        </Button>
      </GlassPanel>

      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">Logged Restricted Records ({incidents.length})</h2>
        {incidents.length === 0 ? (
          <p className="text-xs text-gold-400">No restricted welfare incidents recorded.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {incidents.map((inc) => (
              <div key={inc.id} className="rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    [{inc.severity.toUpperCase()}] {inc.category} — {inc.locationLabel}
                  </span>
                  <span className="font-mono text-gold-400">{inc.reportedBy}</span>
                </div>
                <p className="mt-1 text-gold-300">{inc.summary}</p>
                {inc.actionTaken && <p className="mt-1 text-emerald-300">Action: {inc.actionTaken}</p>}
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
