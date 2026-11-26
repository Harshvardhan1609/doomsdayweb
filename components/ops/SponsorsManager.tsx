'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Award, CheckCircle2, FileCheck2 } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { ZONES } from '@/lib/config/zones';
import { formatInrFromPaise } from '@/lib/domain/tickets';
import type { SponsorRecord, SponsorStatus, SponsorTier } from '@/lib/server/ops-store';
import { saveSponsorCrmAction, transitionSponsorStatusAction } from '@/lib/server/actions/ops';

export function SponsorsManager({ sponsors }: { sponsors: SponsorRecord[] }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [tier, setTier] = useState<SponsorTier>('zone');
  const [approvedZoneId, setApprovedZoneId] = useState<string>('tacticians-vault');
  const [websiteUrl, setWebsiteUrl] = useState('https://');
  const [altText, setAltText] = useState('');
  const [contractPaise, setContractPaise] = useState('10000000');
  const [clearedPaise, setClearedPaise] = useState('5000000');
  const [dailyGuestCap, setDailyGuestCap] = useState('4');
  const [rightsEvidence, setRightsEvidence] = useState('');
  const [heroAgreed, setHeroAgreed] = useState(false);
  const [visibilityEndsAt, setVisibilityEndsAt] = useState('');
  const [lightLogoInput, setLightLogoInput] = useState(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 48"><rect width="180" height="48" rx="4" fill="#ffffff"/><text x="90" y="30" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="16" fill="#0A0D0C">PARTNER</text></svg>',
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalCleared = sponsors.reduce((s, sp) => s + sp.clearedAmountPaise, 0);
  const totalGuests = sponsors.reduce((s, sp) => s + sp.dailyGuestCompCap, 0);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveSponsorCrmAction({
        displayName,
        legalName: legalName || displayName,
        tier,
        approvedZoneId: tier === 'zone' ? approvedZoneId : null,
        websiteUrl,
        altText: altText || `${displayName} official logo`,
        contractAmountPaise: Number(contractPaise) || 0,
        clearedAmountPaise: Number(clearedPaise) || 0,
        dailyGuestCompCap: Number(dailyGuestCap) || 0,
        activationBays: tier === 'presenting' ? ['sponsor-01', 'sponsor-02'] : tier === 'zone' ? ['sponsor-03'] : [],
        benefitsSummary: `${tier} package`,
        ownerName: 'Sponsor Desk',
        rightsEvidence,
        heroPlacementAgreed: tier === 'presenting' && heroAgreed,
        visibilityStartsAt: null,
        visibilityEndsAt: visibilityEndsAt ? new Date(visibilityEndsAt).toISOString() : null,
        lightLogoInput,
        darkLogoInput: lightLogoInput,
      });
      setFeedback(res.message);
      if (res.ok) {
        setDisplayName('');
        setLegalName('');
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="type-h1">Sponsors CRM &amp; Logo Governance</h1>
          <p className="type-small text-gold-400">
            Pipeline: prospect → negotiation → signed → asset_approved → published → expired · Cleared cash:{' '}
            <span className="font-mono text-emerald-300">{formatInrFromPaise(totalCleared)}</span> · Daily sponsor guests:{' '}
            <span className="font-mono text-white">{totalGuests}/10</span>
          </p>
        </div>
      </div>

      {feedback && (
        <div role="status" data-testid="sponsor-ops-feedback" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* 1. Create Sponsor Record */}
      <form onSubmit={handleSave}>
        <GlassPanel className="space-y-4">
          <div className="flex items-center gap-2 text-gold-300">
            <Award className="h-4 w-4" aria-hidden="true" />
            <h2 className="type-h3">Add Sponsor Agreement &amp; Sanitized Assets</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sp-display" className="mb-1 block text-xs text-gold-300">Display Name *</label>
              <Input id="sp-display" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required placeholder="Acme Robotics India" />
            </div>
            <div>
              <label htmlFor="sp-legal" className="mb-1 block text-xs text-gold-300">Legal Entity Name (Private) *</label>
              <Input id="sp-legal" value={legalName} onChange={(e) => setLegalName(e.target.value)} required placeholder="Acme Robotics Pvt Ltd" />
            </div>
            <div>
              <label htmlFor="sp-url" className="mb-1 block text-xs text-gold-300">Verified HTTPS Website *</label>
              <Input id="sp-url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} required placeholder="https://acmerobotics.in" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="sp-tier" className="mb-1 block text-xs text-gold-300">Tier</label>
              <select
                id="sp-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as SponsorTier)}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                <option value="presenting">Presenting (₹1,50,000 ×1)</option>
                <option value="zone">Zone (₹1,00,000 ×2)</option>
                <option value="community">Community (₹25,000 ×2)</option>
                <option value="in_kind">In-Kind</option>
                <option value="host">Organising Host</option>
              </select>
            </div>
            <div>
              <label htmlFor="sp-zone" className="mb-1 block text-xs text-gold-300">Non-Game Zone (if Zone tier)</label>
              <select
                id="sp-zone"
                value={approvedZoneId}
                onChange={(e) => setApprovedZoneId(e.target.value)}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                {Object.values(ZONES).map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.publicName} ({z.discipline})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sp-contract" className="mb-1 block text-xs text-gold-300">Contract Paise (INR)</label>
              <Input id="sp-contract" type="number" value={contractPaise} onChange={(e) => setContractPaise(e.target.value)} />
            </div>
            <div>
              <label htmlFor="sp-cleared" className="mb-1 block text-xs text-gold-300">Cleared Receipts Paise</label>
              <Input id="sp-cleared" type="number" value={clearedPaise} onChange={(e) => setClearedPaise(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sp-guests" className="mb-1 block text-xs text-gold-300">Daily Guest Comps (total &lt;= 10)</label>
              <Input id="sp-guests" type="number" min={0} max={10} value={dailyGuestCap} onChange={(e) => setDailyGuestCap(e.target.value)} />
            </div>
            <div>
              <label htmlFor="sp-rights" className="mb-1 block text-xs text-gold-300">Rights &amp; Contract Evidence *</label>
              <Input id="sp-rights" value={rightsEvidence} onChange={(e) => setRightsEvidence(e.target.value)} placeholder="Signed MoU Ref #SP-2026-01" />
            </div>
            <div>
              <label htmlFor="sp-alt" className="mb-1 block text-xs text-gold-300">Accessible Alt Text</label>
              <Input id="sp-alt" value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Acme Robotics official wordmark" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sp-exp" className="mb-1 block text-xs text-gold-300">Visibility Expiry (Optional ISO / Date)</label>
              <Input id="sp-exp" type="date" value={visibilityEndsAt} onChange={(e) => setVisibilityEndsAt(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 self-end rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-2.5 text-xs text-gold-300">
              <input type="checkbox" checked={heroAgreed} onChange={(e) => setHeroAgreed(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
              <span>Hero placement explicitly agreed in Presenting contract</span>
            </label>
          </div>

          <div>
            <label htmlFor="sp-svg" className="mb-1 block text-xs text-gold-300">Sanitized SVG Markup or Approved HTTPS Logo URL</label>
            <textarea
              id="sp-svg"
              rows={2}
              value={lightLogoInput}
              onChange={(e) => setLightLogoInput(e.target.value)}
              className="w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-2 font-mono text-xs text-white"
            />
          </div>

          <Button type="submit" variant="primary" disabled={isPending}>
            Save Sponsor Record
          </Button>
        </GlassPanel>
      </form>

      {/* 2. Sponsor Pipeline & Asset Sign-Off */}
      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">Sponsor Pipeline &amp; Publishing Controls ({sponsors.length})</h2>
        {sponsors.length === 0 ? (
          <p className="text-xs text-gold-400">No sponsor CRM entries yet.</p>
        ) : (
          <div className="space-y-3">
            {sponsors.map((sp) => (
              <div
                key={sp.id}
                data-testid={`sponsor-crm-row-${sp.id}`}
                className="space-y-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">{sp.displayName}</span>
                      <StatusPill tone={sp.status === 'published' ? 'success' : sp.status === 'expired' ? 'danger' : 'proposed'}>
                        {sp.tier} · {sp.status}
                      </StatusPill>
                    </div>
                    <p className="text-gold-400">
                      Legal (private): {sp.legalName} · Contract: {formatInrFromPaise(sp.contractAmountPaise)} · Cleared:{' '}
                      {formatInrFromPaise(sp.clearedAmountPaise)} · Evidence: {sp.rightsEvidence || 'Missing'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(['asset_approved', 'published', 'expired'] as SponsorStatus[]).map((nextSt) => (
                      <Button
                        key={nextSt}
                        type="button"
                        variant={nextSt === 'published' ? 'primary' : nextSt === 'expired' ? 'destructive' : 'secondary'}
                        className="min-h-[34px] px-2.5 text-[11px]"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await transitionSponsorStatusAction({
                              sponsorId: sp.id,
                              nextStatus: nextSt,
                            });
                            setFeedback(res.message);
                            router.refresh();
                          })
                        }
                      >
                        <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                        {nextSt === 'asset_approved'
                          ? 'Approve Asset'
                          : nextSt === 'published'
                            ? 'Publish Logo'
                            : 'Expire / Hide'}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-emerald-300">
                  <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Privacy firewall: ZERO attendee PII shared · Deliverables: {sp.deliverables.length} tracked
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
