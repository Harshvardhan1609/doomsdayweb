import type { Metadata } from 'next';
import { getOpsHarnessStore } from '@/lib/server/ops-store';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';
import { formatIST } from '@/lib/config/time';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verify Credential / Certificate | SINVERSE DOOMSDAY',
};

export default async function PublicCertificateVerifyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const code = decodeURIComponent(id).trim();

  let record: {
    verificationCode: string;
    recipientName: string;
    certificateType: string;
    verifiedHours?: number;
    status: 'issued' | 'revoked';
    issuedAt: string;
    revokedAt: string | null;
    revokeReason: string | null;
  } | null = null;

  const harnessMatch = getOpsHarnessStore().certificates.find((c) => c.verificationCode === code);
  if (harnessMatch) {
    record = {
      verificationCode: harnessMatch.verificationCode,
      recipientName: harnessMatch.recipientName,
      certificateType: harnessMatch.certificateType,
      verifiedHours: harnessMatch.verifiedHours,
      status: harnessMatch.status,
      issuedAt: harnessMatch.issuedAt,
      revokedAt: harnessMatch.revokedAt,
      revokeReason: harnessMatch.revokeReason,
    };
  } else {
    try {
      const admin = createSupabaseAdminClient();
      const { data } = await admin
        .from('public_certificate_verify_view')
        .select('*')
        .eq('verification_code', code)
        .maybeSingle();
      if (data) {
        record = {
          verificationCode: data.verification_code,
          recipientName: data.recipient_name,
          certificateType: data.certificate_type,
          status: data.status,
          issuedAt: data.issued_at,
          revokedAt: data.revoked_at,
          revokeReason: data.revoke_reason,
        };
      }
    } catch {
      // Fall through cleanly
    }
  }

  return (
    <div className="protocol-container max-w-2xl space-y-6 py-12">
      <div className="border-b border-obsidian-600 pb-4">
        <StatusPill tone={record?.status === 'issued' ? 'success' : 'danger'}>
          {record ? (record.status === 'issued' ? 'VERIFIED ACTIVE' : 'REVOKED') : 'NOT FOUND'}
        </StatusPill>
        <h1 className="type-h1 mt-2">Certificate Verification</h1>
        <p className="font-mono text-xs text-gold-400">Credential ID: {code}</p>
      </div>

      {!record ? (
        <GlassPanel className="space-y-2">
          <p className="font-semibold text-white">No matching certificate found.</p>
          <p className="text-xs text-gold-400">
            Verify the exact ID stamped on the certificate (e.g. SINV-VOL-2026-XXXXXXXX).
          </p>
        </GlassPanel>
      ) : (
        <GlassPanel className="space-y-3" data-testid="certificate-verify-card">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gold-400">Recipient</span>
            <span className="font-semibold text-white">{record.recipientName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gold-400">Programme</span>
            <span className="text-sm text-gold-300 uppercase">{record.certificateType}</span>
          </div>
          {typeof record.verifiedHours === 'number' && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-gold-400">Verified Service Hours</span>
              <span className="font-mono text-sm text-white">{record.verifiedHours} hrs</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs text-gold-400">Issued At</span>
            <span className="font-mono text-xs text-gold-300">
              {formatIST(record.issuedAt, 'datetime')}
            </span>
          </div>
          {record.status === 'revoked' && (
            <div className="rounded-[4px] border border-sin-red-500 bg-obsidian-950 p-3 text-xs text-white">
              <strong>Revoked:</strong> {record.revokeReason ?? 'Credential superseded or revoked'}{' '}
              {record.revokedAt ? `(${formatIST(record.revokedAt, 'datetime')})` : ''}
            </div>
          )}
        </GlassPanel>
      )}

      <ButtonLink href="/doom-army" variant="secondary">
        Return to Doom Army Programme
      </ButtonLink>
    </div>
  );
}
