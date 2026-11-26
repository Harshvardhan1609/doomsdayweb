'use client';

import { useState, useTransition } from 'react';
import { Button, Input } from '@/components/ui';
import type { PassId } from '@/lib/config/passes';
import {
  requestRefundAction,
  requestTransferAction,
  requestUpgradeAction,
} from '@/lib/server/actions/payments';

export function ParticipantTicketActions({
  ticketId,
  orderId,
  currentPassTypeId,
  status,
}: {
  ticketId: string;
  orderId: string | null;
  currentPassTypeId: PassId;
  status: string;
}) {
  const [transferEmail, setTransferEmail] = useState('');
  const [transferName, setTransferName] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (status !== 'issued' && status !== 'active') {
    return null;
  }

  const nextUpgradeTier: PassId | null =
    currentPassTypeId === 'day'
      ? 'two_day'
      : currentPassTypeId === 'two_day'
        ? 'competitor'
        : currentPassTypeId === 'competitor'
          ? 'multi'
          : null;

  return (
    <div className="space-y-3 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4 text-xs">
      <p className="font-semibold text-gold-300">Pass Controls (Deadlines: Upgrade 10 Dec · Transfer 20 Dec 18:00 IST)</p>

      {feedback && (
        <div role="status" className="rounded-[2px] border border-emerald-500/40 bg-obsidian-900 p-2 text-emerald-200">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {nextUpgradeTier && (
          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const res = await requestUpgradeAction({ ticketId, targetPassTypeId: nextUpgradeTier });
                setFeedback(res.message);
              })
            }
          >
            Upgrade to {nextUpgradeTier.replace('_', ' ')}
          </Button>
        )}

        {orderId && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Refund reason"
              placeholder="Refund reason (optional)"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="min-h-[38px] w-48"
            />
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await requestRefundAction({
                    orderId,
                    reason: refundReason || 'Participant requested cancellation refund',
                  });
                  setFeedback(res.message);
                })
              }
            >
              Request Refund
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-2 border-t border-obsidian-700 pt-3 sm:grid-cols-3">
        <Input
          aria-label="Recipient email for transfer"
          placeholder="Recipient email"
          value={transferEmail}
          onChange={(e) => setTransferEmail(e.target.value)}
        />
        <Input
          aria-label="Recipient full name for transfer"
          placeholder="Recipient full name"
          value={transferName}
          onChange={(e) => setTransferName(e.target.value)}
        />
        <Button
          type="button"
          variant="ghost"
          disabled={isPending || !transferEmail}
          onClick={() =>
            startTransition(async () => {
              const res = await requestTransferAction({
                ticketId,
                toEmail: transferEmail,
                toName: transferName,
                reason: 'Participant self-service transfer',
              });
              setFeedback(res.message);
            })
          }
        >
          Transfer Pass &amp; Revoke Old QR
        </Button>
      </div>
    </div>
  );
}
