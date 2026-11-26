'use client';

import { useState, useTransition } from 'react';
import { Button, GlassPanel, Input } from '@/components/ui';
import { PROHIBITED_MARKETPLACE_GOODS } from '@/lib/domain/ops-rules';
import { submitVendorApplicationAction } from '@/lib/server/actions/ops';

export function MarketplaceVendorForm() {
  const [stallType, setStallType] = useState<'food' | 'retail' | 'creator'>('creator');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await submitVendorApplicationAction(fd);
      setFeedback({ ok: res.ok, msg: res.message });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <GlassPanel className="space-y-4">
        <h2 className="type-h3 text-gold-300">Apply for a Marketplace Stall (20 Paid Bays · 4 Sponsor Reserved Separately)</h2>

        {feedback && (
          <div
            role="status"
            data-testid="vendor-apply-status"
            className={`rounded-[4px] border p-3 text-sm ${
              feedback.ok
                ? 'border-emerald-500/50 bg-obsidian-950 text-emerald-200'
                : 'border-sin-red-500 bg-obsidian-950 text-white'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="v-biz" className="mb-1 block text-xs text-gold-300">Organisation / Brand Name *</label>
            <Input id="v-biz" name="businessName" required placeholder="e.g. Thar Pixel Crafts" />
          </div>
          <div>
            <label htmlFor="v-contact" className="mb-1 block text-xs text-gold-300">Contact Person *</label>
            <Input id="v-contact" name="contactName" required placeholder="Primary contact name" />
          </div>
          <div>
            <label htmlFor="v-email" className="mb-1 block text-xs text-gold-300">Email *</label>
            <Input id="v-email" name="contactEmail" type="email" required placeholder="vendor@example.in" />
          </div>
          <div>
            <label htmlFor="v-phone" className="mb-1 block text-xs text-gold-300">Mobile Phone *</label>
            <Input id="v-phone" name="contactPhone" required placeholder="10-digit mobile" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="v-type" className="mb-1 block text-xs text-gold-300">Stall Type (₹1,000 refundable deposit extra)</label>
            <select
              id="v-type"
              name="stallType"
              value={stallType}
              onChange={(e) => setStallType(e.target.value as 'food' | 'retail' | 'creator')}
              className="min-h-[44px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-3 text-sm text-white"
            >
              <option value="creator">Student Creator / Startup (2×2 m · ₹2,000)</option>
              <option value="retail">Retail &amp; Merchandise (3×2 m · ₹5,000)</option>
              <option value="food">Food &amp; Beverage (3×3 m · ₹8,000)</option>
            </select>
          </div>
          <div>
            <label htmlFor="v-power" className="mb-1 block text-xs text-gold-300">Power Load Need</label>
            <Input id="v-power" name="powerRequirement" placeholder="Standard 5A / 15A heater / none" />
          </div>
        </div>

        {stallType === 'food' && (
          <div>
            <label htmlFor="v-fssai" className="mb-1 block text-xs text-gold-300">FSSAI Registration Number *</label>
            <Input id="v-fssai" name="fssaiLicenseNo" required placeholder="14-digit FSSAI registration number" />
          </div>
        )}

        <div>
          <label htmlFor="v-products" className="mb-1 block text-xs text-gold-300">Products / Menu Summary *</label>
          <Input id="v-products" name="productsSummary" required placeholder="Original prints, art books, electronics kits..." />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="v-s1" className="mb-1 block text-xs text-gold-300">Named Staff Credential #1 *</label>
            <Input id="v-s1" name="staff1" required placeholder="Full name for QR badge" />
          </div>
          <div>
            <label htmlFor="v-s2" className="mb-1 block text-xs text-gold-300">Named Staff Credential #2</label>
            <Input id="v-s2" name="staff2" placeholder="Second staff full name" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="v-acc" className="mb-1 block text-xs text-gold-300">Accessibility &amp; Load-in Needs</label>
            <Input id="v-acc" name="accessibilityNeeds" placeholder="Step-free trolley ramp, vehicle pass" />
          </div>
          <div>
            <label htmlFor="v-doc" className="mb-1 block text-xs text-gold-300">License / Merchandise Rights PDF (Private Bucket)</label>
            <input
              id="v-doc"
              name="vendorDoc"
              type="file"
              accept="application/pdf,.pdf"
              className="block w-full text-xs text-gold-300 file:mr-3 file:rounded-[2px] file:border file:border-gold-500/40 file:bg-obsidian-900 file:px-3 file:py-2 file:text-xs file:text-white"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs text-gold-300">
          <input type="checkbox" name="prohibitedAccepted" required className="mt-0.5 h-4 w-4 accent-emerald-500" />
          <span>
            I confirm zero prohibited goods ({PROHIBITED_MARKETPLACE_GOODS.join('; ')}), accept 50% advance on allocation + balance &amp; ₹1,000 refundable cleanup deposit by 15 Dec 2026, and understand no footfall or sales volume is promised.
          </span>
        </label>

        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? 'Submitting…' : 'Submit Exhibitor Application'}
        </Button>
      </GlassPanel>
    </form>
  );
}
