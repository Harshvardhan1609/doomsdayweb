'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, KeyRound } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button, Field, FieldError, GlassPanel, Input, Label, StatusPill } from '@/components/ui';

export function MfaSetupClient({
  title,
  lead,
  nextPath,
  currentAal,
}: {
  title: string;
  lead: string;
  nextPath: string;
  currentAal: 'aal1' | 'aal2';
}) {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrSvgDataUri, setQrSvgDataUri] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startEnrollment() {
    setLoading(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = factors?.totp?.find((f) => f.status === 'verified');
      if (verifiedTotp) {
        setFactorId(verifiedTotp.id);
        setLoading(false);
        return;
      }

      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'SINVERSE Staff Authenticator',
      });

      if (enrollErr || !data) {
        setError(enrollErr?.message ?? 'Unable to initiate TOTP enrollment.');
        setLoading(false);
        return;
      }

      setFactorId(data.id);
      setQrSvgDataUri(data.totp.qr_code);
      setSecret(data.totp.secret);
    } catch {
      setError('MFA enrollment failed.');
    }
    setLoading(false);
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setLoading(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data: challengeData, error: chErr } = await supabase.auth.mfa.challenge({
        factorId,
      });
      if (chErr || !challengeData) {
        setError(chErr?.message ?? 'Unable to create MFA challenge.');
        setLoading(false);
        return;
      }

      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: code.trim(),
      });

      if (verErr) {
        setError('Invalid TOTP code. Check your authenticator app and try again.');
        setLoading(false);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Verification failed.');
    }
    setLoading(false);
  }

  return (
    <GlassPanel ornate className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <StatusPill tone={currentAal === 'aal2' ? 'success' : 'warning'}>
          CURRENT ASSURANCE: {currentAal.toUpperCase()} · REQUIRED: AAL2
        </StatusPill>
        <h1 className="type-h1">{title}</h1>
        <p className="type-body text-gold-400">{lead}</p>
      </div>

      {error && <FieldError id="mfa-error" message={error} />}

      {!factorId ? (
        <Button type="button" variant="primary" onClick={startEnrollment} disabled={loading}>
          <ShieldCheck className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
          Set up or verify TOTP authenticator
        </Button>
      ) : (
        <form onSubmit={handleVerify} className="space-y-5">
          {qrSvgDataUri && (
            <div className="space-y-3 rounded-[4px] border border-gold-500/30 bg-obsidian-950 p-4">
              <p className="type-small text-gold-300">
                Scan this QR code in your authenticator app (Google Authenticator, 1Password, or Bitwarden):
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSvgDataUri}
                alt="TOTP authenticator QR code"
                width={180}
                height={180}
                className="rounded-[2px] bg-white p-2"
              />
              {secret && (
                <p className="font-mono text-[12px] break-all text-gold-400">
                  Manual key: {secret}
                </p>
              )}
            </div>
          )}

          <Field>
            <Label htmlFor="mfa-totp-code" requiredMark>
              6-digit authenticator code
            </Label>
            <Input
              id="mfa-totp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="000000"
            />
          </Field>

          <Button type="submit" variant="primary" disabled={loading}>
            <KeyRound className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
            Verify TOTP &amp; elevate to AAL2
          </Button>
        </form>
      )}
    </GlassPanel>
  );
}
