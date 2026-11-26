'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, KeyRound, ShieldCheck } from 'lucide-react';
import { sendEmailOtpAction, verifyEmailOtpAction } from '@/lib/server/actions/auth';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button, Field, FieldError, GlassPanel, Input, Label, StatusPill } from '@/components/ui';

export interface LoginCopy {
  title: string;
  lead: string;
  emailLabel: string;
  emailPlaceholder: string;
  sendOtpButton: string;
  otpLabel: string;
  verifyOtpButton: string;
  googleButton: string;
  phoneLabel: string;
  phoneOtpButton: string;
}

export function LoginForm({
  copy,
  googleEnabled,
  phoneEnabled,
  nextPath,
}: {
  copy: LoginCopy;
  googleEnabled: boolean;
  phoneEnabled: boolean;
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setFieldErrors({});

    const res = await sendEmailOtpAction({ email });
    setLoading(false);

    if (!res.ok) {
      setError(`${res.error} (Ref: ${res.correlationId.slice(0, 8)})`);
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return;
    }

    setNotice(res.data.message);
    setStep('verify');
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    const res = await verifyEmailOtpAction({ email, token: otp });
    setLoading(false);

    if (!res.ok) {
      setError(`${res.error} (Ref: ${res.correlationId.slice(0, 8)})`);
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return;
    }

    const destination = nextPath && nextPath.startsWith('/') ? nextPath : res.data.redirectTo;
    router.push(destination);
    router.refresh();
  }

  async function handleGoogleOAuth() {
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const origin = window.location.origin;
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/auth/callback`,
      },
    });
    if (oauthErr) {
      setError('Unable to start Google sign-in right now.');
    }
  }

  return (
    <GlassPanel ornate className="mx-auto max-w-lg space-y-6">
      <div className="space-y-2">
        <StatusPill tone="proposed">PASSWORDLESS AUTH</StatusPill>
        <h1 className="type-h1">{copy.title}</h1>
        <p className="type-body text-gold-400">{copy.lead}</p>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[4px] border border-emerald-400/50 bg-emerald-900/40 p-3 text-[14px] text-emerald-200"
        >
          {notice}
        </div>
      )}

      {error && <FieldError id="login-form-error" message={error} />}

      {step === 'request' ? (
        <form onSubmit={handleSendOtp} className="space-y-4" noValidate>
          <Field>
            <Label htmlFor="login-email" requiredMark>
              {copy.emailLabel}
            </Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={copy.emailPlaceholder}
              hasError={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-err' : undefined}
            />
            <FieldError id="login-email-err" message={fieldErrors.email} />
          </Field>

          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            <Mail className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
            {copy.sendOtpButton}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
          <Field>
            <Label htmlFor="login-email-readonly">{copy.emailLabel}</Label>
            <Input
              id="login-email-readonly"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <Field>
            <Label htmlFor="login-otp" requiredMark>
              {copy.otpLabel}
            </Label>
            <Input
              id="login-otp"
              name="token"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              hasError={Boolean(fieldErrors.token)}
              aria-describedby={fieldErrors.token ? 'login-otp-err' : undefined}
            />
            <FieldError id="login-otp-err" message={fieldErrors.token} />
          </Field>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" className="flex-1" disabled={loading}>
              <KeyRound className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
              {copy.verifyOtpButton}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setStep('request');
                setOtp('');
                setError(null);
              }}
            >
              Change email
            </Button>
          </div>
        </form>
      )}

      {googleEnabled && (
        <div className="border-t border-obsidian-600 pt-4">
          <Button type="button" variant="secondary" className="w-full" onClick={handleGoogleOAuth}>
            <ShieldCheck className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            {copy.googleButton}
          </Button>
        </div>
      )}

      {phoneEnabled && (
        <div className="border-t border-obsidian-600 pt-4 text-[13px] text-gold-400">
          {copy.phoneLabel}: SMS login provider enabled.
        </div>
      )}
    </GlassPanel>
  );
}
