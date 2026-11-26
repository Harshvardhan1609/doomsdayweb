'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, FileEdit, ImagePlus, IndianRupee, ShieldAlert } from 'lucide-react';
import type { PassId } from '@/lib/config/passes';
import type { CmsDashboardData } from '@/lib/domain/types';
import {
  registerBrandAssetAction,
  saveAndPublishPassPriceAction,
  saveCmsContentBlockAction,
  updateEventWithImpactAction,
} from '@/lib/server/actions/cms';
import { Button, GlassPanel, StatusPill } from '@/components/ui';

export function CmsManager({ initialData }: { initialData: CmsDashboardData }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; message: string } | null>(null);

  // Content block state
  const [blockKey, setBlockKey] = useState('home.announcement');
  const [blockLocale, setBlockLocale] = useState<'en' | 'hi'>('en');
  const [blockTitle, setBlockTitle] = useState(
    initialData.contentBlocks[0]?.title ?? 'Edition Notice',
  );
  const [blockBody, setBlockBody] = useState(
    initialData.contentBlocks[0]?.body ??
      'Proposed dates: 24–25 December 2026 in Jodhpur. Venue campus to be announced.',
  );
  const [blockStatus, setBlockStatus] = useState<'draft' | 'in_review' | 'published'>('published');

  // Pass pricing state
  const [passTypeId, setPassTypeId] = useState<PassId>('day');
  const [publicRupees, setPublicRupees] = useState('299');
  const [instRupees, setInstRupees] = useState('279');
  const [publishNow, setPublishNow] = useState(initialData.canPublishMaterial);
  const [priceReason, setPriceReason] = useState('Finance-reviewed pass rate schedule update');

  // Event material edit state
  const [selectedEventId, setSelectedEventId] = useState(initialData.events[0]?.id ?? 'hackathon');
  const selectedEvent =
    initialData.events.find((e) => e.id === selectedEventId) ?? initialData.events[0];
  const [evSummary, setEvSummary] = useState(selectedEvent?.summary ?? '');
  const [evSummaryHi, setEvSummaryHi] = useState(selectedEvent?.summaryHi ?? '');
  const [evCap, setEvCap] = useState(
    selectedEvent?.capTotal !== null && selectedEvent?.capTotal !== undefined
      ? String(selectedEvent.capTotal)
      : '',
  );
  const [directorApprovalConfirmed, setDirectorApprovalConfirmed] = useState(false);

  // Asset registry state
  const [storagePath, setStoragePath] = useState('zones/invention-concept.webp');
  const [altText, setAltText] = useState('Concept illustration of the Invention Lab in emerald brass light');
  const [assetSource, setAssetSource] = useState('SIN School of AI Creative Studio');
  const [assetLicence, setAssetLicence] = useState('Original Owned IP (SIN Technologies)');

  function handleSelectPass(id: PassId) {
    setPassTypeId(id);
    const latest = initialData.passVersions.find((p) => p.passTypeId === id);
    if (latest) {
      setPublicRupees(String(Math.round(latest.publicPricePaise / 100)));
      setInstRupees(String(Math.round(latest.institutionPricePaise / 100)));
    }
  }

  function handleSelectEvent(id: string) {
    setSelectedEventId(id);
    const ev = initialData.events.find((item) => item.id === id);
    if (ev) {
      setEvSummary(ev.summary);
      setEvSummaryHi(ev.summaryHi);
      setEvCap(ev.capTotal !== null ? String(ev.capTotal) : '');
    }
  }

  async function submitBlock(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await saveCmsContentBlockAction({
      blockKey,
      locale: blockLocale,
      title: blockTitle,
      body: blockBody,
      status: blockStatus,
    });
    if (!res.ok) {
      setFeedback({ tone: 'err', message: res.error });
      return;
    }
    setFeedback({
      tone: 'ok',
      message: `Saved ${blockKey} (${blockLocale}) v${res.data.version} [${blockStatus}].`,
    });
    router.refresh();
  }

  async function submitPassPrice(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await saveAndPublishPassPriceAction({
      passTypeId,
      publicPricePaise: Math.round(Number(publicRupees) * 100),
      institutionPricePaise: Math.round(Number(instRupees) * 100),
      publishNow,
      reason: priceReason,
    });
    if (!res.ok) {
      setFeedback({ tone: 'err', message: res.error });
      return;
    }
    setFeedback({
      tone: 'ok',
      message: `Saved pass price "${passTypeId}" v${res.data.version} (${res.data.status}). Public /passes updated.`,
    });
    router.refresh();
  }

  async function submitEventEdit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const parsedCap = evCap.trim() ? Number(evCap) : null;
    const res = await updateEventWithImpactAction({
      eventId: selectedEventId,
      summary: evSummary,
      summaryHi: evSummaryHi,
      capTotal: parsedCap,
      directorApprovalConfirmed,
    });
    if (!res.ok) {
      setFeedback({ tone: 'err', message: res.error });
      return;
    }
    setFeedback({
      tone: 'ok',
      message: `Updated "${selectedEventId}" (active booking impact count: ${res.data.impactCount}).`,
    });
    router.refresh();
  }

  async function submitAsset(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await registerBrandAssetAction({
      storagePath,
      altText,
      source: assetSource,
      licence: assetLicence,
    });
    if (!res.ok) {
      setFeedback({ tone: 'err', message: res.error });
      return;
    }
    setFeedback({
      tone: 'ok',
      message: `Registered asset "${storagePath}" (id: ${res.data.assetId.slice(0, 8)}).`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-wide text-gold-500 uppercase">
          Staff CMS, Bilingual Blocks & Pricing
        </h1>
        <p className="mt-1 text-sm text-gold-400">
          Manage bilingual public copy, versioned pass pricing, material event adjustments, and approved brand assets.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          data-testid="cms-feedback"
          className={`flex items-center gap-2 rounded-[4px] border px-4 py-3 text-sm ${
            feedback.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-900/30 text-emerald-200'
              : 'border-sin-red-500/60 bg-sin-red-700/20 text-white'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* 1. Pass Pricing Versions */}
      <GlassPanel>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              Pass Pricing Versions (INR)
            </h2>
          </div>
          <StatusPill tone={initialData.canPublishMaterial ? 'success' : 'proposed'}>
            {initialData.canPublishMaterial ? 'Director Publish Enabled' : 'Editor Draft Only'}
          </StatusPill>
        </div>

        <form onSubmit={submitPassPrice} className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="cms-pass-type" className="block text-xs text-gold-400">
              Pass Type
            </label>
            <select
              id="cms-pass-type"
              value={passTypeId}
              onChange={(e) => handleSelectPass(e.target.value as PassId)}
              className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
            >
              <option value="day">Day Pass</option>
              <option value="two_day">Two-Day Pass</option>
              <option value="competitor">Single-Event Competitor Pass</option>
              <option value="multi">Multi-Event Pass</option>
            </select>
          </div>

          <div>
            <label htmlFor="cms-public-inr" className="block text-xs text-gold-400">
              Public Rate (₹ INR)
            </label>
            <input
              id="cms-public-inr"
              type="number"
              min={0}
              required
              value={publicRupees}
              onChange={(e) => setPublicRupees(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="cms-inst-inr" className="block text-xs text-gold-400">
              Institution Rate (₹ INR)
            </label>
            <input
              id="cms-inst-inr"
              type="number"
              min={0}
              required
              value={instRupees}
              onChange={(e) => setInstRupees(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="cms-price-reason" className="block text-xs text-gold-400">
              Audit Reason *
            </label>
            <input
              id="cms-price-reason"
              type="text"
              required
              minLength={5}
              value={priceReason}
              onChange={(e) => setPriceReason(e.target.value)}
              className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-2 lg:col-span-4">
            <label className="flex items-center gap-2 text-xs text-white">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(e) => setPublishNow(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>Publish immediately (requires Director / Super Admin approval)</span>
            </label>
            <Button type="submit" variant="primary" data-testid="cms-save-price-btn">
              Save Price Version
            </Button>
          </div>
        </form>
      </GlassPanel>

      {/* 2. Bilingual Content Blocks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassPanel>
          <div className="mb-4 flex items-center gap-2">
            <FileEdit className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              Bilingual Content Blocks
            </h2>
          </div>
          <form onSubmit={submitBlock} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="cms-block-key" className="block text-xs text-gold-400">
                  Block Key
                </label>
                <input
                  id="cms-block-key"
                  type="text"
                  required
                  value={blockKey}
                  onChange={(e) => setBlockKey(e.target.value)}
                  className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="cms-block-locale" className="block text-xs text-gold-400">
                  Locale
                </label>
                <select
                  id="cms-block-locale"
                  value={blockLocale}
                  onChange={(e) => setBlockLocale(e.target.value as 'en' | 'hi')}
                  className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-1.5 text-xs text-white"
                >
                  <option value="en">English (en)</option>
                  <option value="hi">Hindi (hi)</option>
                </select>
              </div>
              <div>
                <label htmlFor="cms-block-status" className="block text-xs text-gold-400">
                  Workflow Status
                </label>
                <select
                  id="cms-block-status"
                  value={blockStatus}
                  onChange={(e) => setBlockStatus(e.target.value as typeof blockStatus)}
                  className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-1.5 text-xs text-white"
                >
                  <option value="draft">Draft</option>
                  <option value="in_review">In Review</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="cms-block-title" className="block text-xs text-gold-400">
                Heading / Title
              </label>
              <input
                id="cms-block-title"
                type="text"
                required
                value={blockTitle}
                onChange={(e) => setBlockTitle(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="cms-block-body" className="block text-xs text-gold-400">
                Body Copy
              </label>
              <textarea
                id="cms-block-body"
                rows={3}
                required
                value={blockBody}
                onChange={(e) => setBlockBody(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
              />
            </div>
            <Button type="submit" variant="secondary">
              Save Content Revision
            </Button>
          </form>
        </GlassPanel>

        {/* 3. Material Event Edit + Impact Preview */}
        <GlassPanel>
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-gold-500" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
              Event Copy & Cap Impact Guard
            </h2>
          </div>
          <form onSubmit={submitEventEdit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cms-ev-select" className="block text-xs text-gold-400">
                  Category
                </label>
                <select
                  id="cms-ev-select"
                  value={selectedEventId}
                  onChange={(e) => handleSelectEvent(e.target.value)}
                  className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
                >
                  {initialData.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.committedCount}/{ev.capTotal ?? '∞'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cms-ev-cap" className="block text-xs text-gold-400">
                  Capacity Cap (blank = uncapped)
                </label>
                <input
                  id="cms-ev-cap"
                  type="number"
                  min={1}
                  value={evCap}
                  onChange={(e) => setEvCap(e.target.value)}
                  className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cms-ev-summary" className="block text-xs text-gold-400">
                English Summary
              </label>
              <input
                id="cms-ev-summary"
                type="text"
                required
                value={evSummary}
                onChange={(e) => setEvSummary(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="cms-ev-summary-hi" className="block text-xs text-gold-400">
                Hindi Summary
              </label>
              <input
                id="cms-ev-summary-hi"
                type="text"
                required
                value={evSummaryHi}
                onChange={(e) => setEvSummaryHi(e.target.value)}
                className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-gold-400">
              <input
                type="checkbox"
                checked={directorApprovalConfirmed}
                onChange={(e) => setDirectorApprovalConfirmed(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>
                Confirm director sign-off (active bookings impacted: {selectedEvent?.committedCount ?? 0})
              </span>
            </label>
            <Button type="submit" variant="secondary">
              Apply Event Update
            </Button>
          </form>
        </GlassPanel>
      </div>

      {/* 4. Asset Registry (brand-public bucket) */}
      <GlassPanel>
        <div className="mb-4 flex items-center gap-2">
          <ImagePlus className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
            Public Media Asset Registry (`brand-public`)
          </h2>
        </div>
        <form onSubmit={submitAsset} className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <input
            aria-label="Storage path in brand-public bucket"
            type="text"
            required
            value={storagePath}
            onChange={(e) => setStoragePath(e.target.value)}
            placeholder="zones/path.webp"
            className="rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-xs text-white"
          />
          <input
            aria-label="Accessible Alt Text"
            type="text"
            required
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Descriptive alt text"
            className="rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-xs text-white"
          />
          <input
            aria-label="Asset Source"
            type="text"
            required
            value={assetSource}
            onChange={(e) => setAssetSource(e.target.value)}
            placeholder="Source"
            className="rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              aria-label="Asset Licence"
              type="text"
              required
              value={assetLicence}
              onChange={(e) => setAssetLicence(e.target.value)}
              placeholder="Licence"
              className="w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-xs text-white"
            />
            <Button type="submit" variant="secondary" className="shrink-0">
              Register
            </Button>
          </div>
        </form>
        {initialData.assets.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-xs text-gold-400">
            {initialData.assets.slice(0, 6).map((a) => (
              <li key={a.id} className="flex items-center justify-between border-t border-gold-500/10 pt-1.5">
                <span className="font-mono text-white">{a.storagePath}</span>
                <span>
                  {a.licence} · <strong>{a.approvalStatus}</strong>
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>
    </div>
  );
}
