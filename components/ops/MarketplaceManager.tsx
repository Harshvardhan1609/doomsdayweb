'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Store } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { formatInrFromPaise } from '@/lib/domain/tickets';
import type {
  StallAllocationRecord,
  StallBayRecord,
  VendorApplicationRecord,
} from '@/lib/server/ops-store';
import {
  allocateMarketplaceBayAction,
  refundVendorDepositAction,
  reviewVendorApplicationAction,
} from '@/lib/server/actions/ops';

export function MarketplaceManager({
  bays,
  vendors,
  allocations,
}: {
  bays: StallBayRecord[];
  vendors: VendorApplicationRecord[];
  allocations: StallAllocationRecord[];
}) {
  const router = useRouter();
  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    vendors.find((v) => v.status === 'approved')?.id ?? '',
  );
  const [loadInSlot, setLoadInSlot] = useState('23 Dec · 16:00–19:00 IST');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h1">Marketplace Bays &amp; Exhibitor Operations</h1>
        <p className="type-small text-gold-400">
          24 Site-Plan Bays (6 Food ₹8k, 8 Retail ₹5k, 6 Creator ₹2k, 4 Sponsor Reserved — never double-sold). ₹1,000 deposits tracked as restricted liability.
        </p>
      </div>

      {feedback && (
        <div role="status" data-testid="marketplace-ops-feedback" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* 1. Vendor Review Queue */}
      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">Exhibitor Applications ({vendors.length})</h2>
        {vendors.length === 0 ? (
          <p className="text-xs text-gold-400">No exhibitor applications submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {vendors.map((v) => (
              <div
                key={v.id}
                data-testid={`vendor-row-${v.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{v.businessName}</span>
                    <StatusPill tone={v.status === 'allocated' || v.status === 'approved' ? 'success' : 'proposed'}>
                      {v.stallType} · {v.status}
                    </StatusPill>
                  </div>
                  <p className="text-gold-400">
                    {v.contactName} ({v.contactEmail}) · Staff: {v.staffNames.filter(Boolean).join(', ')}
                    {v.fssaiLicenseNo ? ` · FSSAI: ${v.fssaiLicenseNo}` : ''}
                  </p>
                </div>

                <div className="flex gap-2">
                  {v.status === 'submitted' && (
                    <>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await reviewVendorApplicationAction({
                              vendorId: v.id,
                              decision: 'approved',
                            });
                            setSelectedVendorId(v.id);
                            setFeedback(res.message);
                            router.refresh();
                          })
                        }
                      >
                        Approve Vendor
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await reviewVendorApplicationAction({
                              vendorId: v.id,
                              decision: 'declined',
                              declineReason: 'Incomplete documentation or safety policy conflict',
                            });
                            setFeedback(res.message);
                            router.refresh();
                          })
                        }
                      >
                        Decline
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* 2. 24-Bay Visual Site-Plan Grid */}
      <GlassPanel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-gold-300">
            <Store className="h-4 w-4" aria-hidden="true" />
            <h2 className="type-h3">24-Bay Site Plan Grid</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Approved vendor to allocate"
              value={selectedVendorId || vendors.find((v) => v.status === 'approved')?.id || ''}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className="min-h-[40px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
            >
              <option value="">Select approved vendor…</option>
              {vendors
                .filter((v) => v.status === 'approved')
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.businessName} ({v.stallType})
                  </option>
                ))}
            </select>
            <Input
              aria-label="Load-in slot"
              value={loadInSlot}
              onChange={(e) => setLoadInSlot(e.target.value)}
              className="min-h-[40px] w-48 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {bays.map((bay) => {
            const isSponsorBay = bay.stallType === 'sponsor_bay';
            const alloc = allocations.find((a) => a.stallId === bay.id);
            return (
              <div
                key={bay.id}
                data-testid={`bay-tile-${bay.id}`}
                className={`flex flex-col justify-between rounded-[4px] border p-3 text-xs ${
                  isSponsorBay
                    ? 'border-gold-500/50 bg-obsidian-900'
                    : bay.status === 'allocated'
                      ? 'border-emerald-500/50 bg-emerald-950/30'
                      : 'border-obsidian-700 bg-obsidian-950'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between font-mono font-bold text-white">
                    <span>{bay.stallCode}</span>
                    {isSponsorBay && <Lock className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />}
                  </div>
                  <p className="mt-0.5 text-[11px] text-gold-400">
                    {bay.stallType.replace('_', ' ')} · {bay.sizeLabel}
                  </p>
                  <p className="font-mono text-[11px] text-emerald-300">
                    {isSponsorBay ? 'Sponsor Reserved' : formatInrFromPaise(bay.twoDayFeePaise)}
                  </p>
                </div>

                <div className="mt-2">
                  {alloc ? (
                    <span className="font-mono text-[10px] text-emerald-300">
                      ALLOCATED ({alloc.credentials.length} QR)
                    </span>
                  ) : isSponsorBay ? (
                    <span className="font-mono text-[10px] text-gold-400">NOT FOR PAID SALE</span>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      className="min-h-[30px] w-full px-2 text-[11px]"
                      disabled={isPending || (!selectedVendorId && !vendors.some((v) => v.status === 'approved'))}
                      onClick={() =>
                        startTransition(async () => {
                          const targetId =
                            selectedVendorId || vendors.find((v) => v.status === 'approved')?.id;
                          const res = await allocateMarketplaceBayAction({
                            stallId: bay.id,
                            vendorApplicationId: targetId,
                            loadInSlot,
                            handoverSlot: '26 Dec · 10:00–13:00 IST',
                          });
                          setFeedback(res.message);
                          router.refresh();
                        })
                      }
                    >
                      Allocate Bay
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassPanel>

      {/* 3. Active Allocations, QR Credentials & Deposit Liabilities */}
      {allocations.length > 0 && (
        <GlassPanel className="space-y-3">
          <h2 className="type-h3 text-gold-300">Allocations, Staff Credentials &amp; ₹1,000 Deposit Liabilities</h2>
          {allocations.map((alloc) => (
            <div
              key={alloc.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
            >
              <div>
                <p className="font-semibold text-white">
                  Bay {alloc.stallCode} · Advance due: {formatInrFromPaise(alloc.advancePaiseDue)} · Deposit Liability: {formatInrFromPaise(alloc.depositPaise)} ({alloc.depositLiabilityStatus})
                </p>
                <p className="font-mono text-gold-400">
                  Credentials: {alloc.credentials.map((c) => `${c.staffName} (${c.tokenHash.slice(0, 10)}...)`).join(' · ')}
                </p>
              </div>
              {alloc.depositLiabilityStatus === 'held_liability' && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await refundVendorDepositAction({
                        allocationId: alloc.id,
                        damageNotes: '26 Dec handover spotless — liability refunded',
                      });
                      setFeedback(res.message);
                      router.refresh();
                    })
                  }
                >
                  Refund ₹1,000 Deposit (26 Dec)
                </Button>
              )}
            </div>
          ))}
        </GlassPanel>
      )}
    </div>
  );
}
