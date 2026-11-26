'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { AdminFlagRow } from '@/lib/domain/types';
import { toggleFeatureFlagAction } from '@/lib/server/actions/admin';
import { Button, Dialog, Field, FieldError, GlassPanel, Input, Label, StatusPill } from '@/components/ui';

export function FeatureFlagsManager({ flags }: { flags: AdminFlagRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<AdminFlagRow | null>(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirmToggle(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    const res = await toggleFeatureFlagAction({
      key: editing.key,
      enabled: !editing.enabled,
      reason,
    });
    setSaving(false);

    if (!res.ok) {
      setError(`${res.error} (Ref: ${res.correlationId.slice(0, 8)})`);
      return;
    }

    setEditing(null);
    setReason('');
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h2">FEATURE FLAGS</h1>
        <p className="type-small text-gold-400">
          Fail-closed launch gates. Every change requires a documented reason and emits an audit_log entry.
        </p>
      </div>

      <div className="grid gap-4">
        {flags.map((flag) => (
          <GlassPanel key={flag.key} className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[14px] font-semibold text-white">{flag.key}</span>
                <StatusPill tone={flag.enabled ? 'success' : 'neutral'}>
                  {flag.enabled ? 'ENABLED' : 'DISABLED'}
                </StatusPill>
              </div>
              <p className="text-[14px] text-gold-400">{flag.description}</p>
              {flag.updatedReason && (
                <p className="font-mono text-[11px] text-gold-400">
                  Last reason: {flag.updatedReason}
                </p>
              )}
            </div>

            <Button
              variant={flag.enabled ? 'destructive' : 'primary'}
              onClick={() => {
                setEditing(flag);
                setReason('');
                setError(null);
              }}
            >
              {flag.enabled ? 'Disable flag' : 'Enable flag'}
            </Button>
          </GlassPanel>
        ))}
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Change ${editing.key}` : 'Change Feature Flag'}
        description={
          editing
            ? `Current state: ${editing.enabled ? 'ENABLED' : 'DISABLED'} -> New state: ${
                !editing.enabled ? 'ENABLED' : 'DISABLED'
              }`
            : undefined
        }
      >
        <form onSubmit={handleConfirmToggle} className="space-y-4">
          {error && <FieldError message={error} />}
          <Field>
            <Label htmlFor="flag-reason" requiredMark>
              Reason for change (written to audit_log)
            </Label>
            <Input
              id="flag-reason"
              required
              minLength={5}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Gate 7 Dec funding approved by director"
            />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              Apply &amp; write audit
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
