'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Trash2, Save } from 'lucide-react';
import {
  requestAccountDeletionAction,
  requestDataExportAction,
  updateAccountPreferencesAction,
} from '@/lib/server/actions/auth';
import {
  Button,
  Checkbox,
  Field,
  FieldError,
  GlassPanel,
  Input,
  Label,
  Select,
  StatusPill,
} from '@/components/ui';

export function AccountForm({
  initial,
}: {
  initial: {
    email: string;
    fullName: string;
    phone: string;
    preferredLocale: 'en' | 'hi';
    marketingOptIn: boolean;
    transactionalConsentAt: string | null;
  };
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone);
  const [preferredLocale, setPreferredLocale] = useState<'en' | 'hi'>(initial.preferredLocale);
  const [marketingOptIn, setMarketingOptIn] = useState(initial.marketingOptIn);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [exportJson, setExportJson] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    setFieldErrors({});

    const res = await updateAccountPreferencesAction({
      fullName,
      phone,
      preferredLocale,
      marketingOptIn,
    });
    setSaving(false);

    if (!res.ok) {
      setError(`${res.error} (Ref: ${res.correlationId.slice(0, 8)})`);
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return;
    }

    setStatusMsg('Account preferences updated.');
    router.refresh();
  }

  async function handleExport() {
    setError(null);
    const res = await requestDataExportAction();
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setExportJson(JSON.stringify(res.data.exportPayload, null, 2));
    setStatusMsg('Data export logged and generated below.');
  }

  async function handleDeletionRequest() {
    setError(null);
    const res = await requestAccountDeletionAction();
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setStatusMsg(`Deletion request logged (${res.data.requestedAt}). Financial/audit records are retained as required by law.`);
  }

  return (
    <div className="space-y-8">
      <GlassPanel ornate className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="type-h1">ACCOUNT &amp; PRIVACY</h1>
          <form action="/logout" method="post">
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </div>

        {statusMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[4px] border border-emerald-400/50 bg-emerald-900/40 p-3 text-[14px] text-emerald-200"
          >
            {statusMsg}
          </div>
        )}
        {error && <FieldError message={error} />}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <Field>
            <Label htmlFor="acct-email">Verified email</Label>
            <Input id="acct-email" value={initial.email} readOnly className="opacity-80" />
          </Field>

          <Field>
            <Label htmlFor="acct-name" requiredMark>
              Full name
            </Label>
            <Input
              id="acct-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              hasError={Boolean(fieldErrors.fullName)}
            />
            <FieldError message={fieldErrors.fullName} />
          </Field>

          <Field>
            <Label htmlFor="acct-phone">Phone number (optional)</Label>
            <Input
              id="acct-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              hasError={Boolean(fieldErrors.phone)}
            />
            <FieldError message={fieldErrors.phone} />
          </Field>

          <Field>
            <Label htmlFor="acct-locale">Preferred language</Label>
            <Select
              id="acct-locale"
              value={preferredLocale}
              onChange={(e) => setPreferredLocale(e.target.value === 'hi' ? 'hi' : 'en')}
            >
              <option value="en">English (EN)</option>
              <option value="hi">हिन्दी (HI)</option>
            </Select>
          </Field>

          <div className="space-y-3 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="type-small font-medium text-gold-300">Transactional consent</span>
              <StatusPill tone={initial.transactionalConsentAt ? 'success' : 'neutral'}>
                {initial.transactionalConsentAt ? 'Recorded' : 'Not recorded'}
              </StatusPill>
            </div>
            <p className="text-[13px] text-gold-400">
              Essential registration, ticket, schedule, and safety notices are sent separately from promotional updates.
            </p>
            <Checkbox
              id="acct-marketing"
              label="Opt in to optional SINVERSE festival updates and announcements (separate from transactional emails)"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
            />
          </div>

          <Button type="submit" variant="primary" disabled={saving}>
            <Save className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
            Save preferences
          </Button>
        </form>
      </GlassPanel>

      <GlassPanel className="space-y-4">
        <h2 className="type-h3 text-gold-300">Data Rights (Export &amp; Deletion Request)</h2>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={handleExport}>
            <Download className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            Export my data (JSON)
          </Button>
          <Button type="button" variant="destructive" onClick={handleDeletionRequest}>
            <Trash2 className="h-4 w-4 text-white" strokeWidth={1.5} aria-hidden="true" />
            Request account deletion
          </Button>
        </div>
        {exportJson && (
          <pre className="max-h-64 overflow-auto rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4 font-mono text-[12px] text-emerald-200">
            {exportJson}
          </pre>
        )}
      </GlassPanel>
    </div>
  );
}
