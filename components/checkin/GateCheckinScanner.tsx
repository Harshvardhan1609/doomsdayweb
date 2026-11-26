'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Camera, Download, Printer, QrCode, ShieldAlert, WifiOff } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import type { CheckinLane, OfflineSyncConflict } from '@/lib/server/event-day-store';
import {
  exportEncryptedOfflineRosterAction,
  generateManualFallbackChecklistCsvAction,
  performCheckinScanAction,
  resolveOfflineConflictAction,
  syncOfflineCheckinBatchAction,
} from '@/lib/server/actions/event-day';

const DB_NAME = 'sinverse_checkin_offline_v1';

async function idbPutRoster(payload: unknown): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('roster')) {
        req.result.createObjectStore('roster');
      }
      if (!req.result.objectStoreNames.contains('queue')) {
        req.result.createObjectStore('queue', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      const tx = req.result.transaction('roster', 'readwrite');
      tx.objectStore('roster').put(payload, 'active_roster');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

async function idbEnqueueOfflineScan(item: Record<string, unknown>): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('roster')) {
        req.result.createObjectStore('roster');
      }
      if (!req.result.objectStoreNames.contains('queue')) {
        req.result.createObjectStore('queue', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      const tx = req.result.transaction('queue', 'readwrite');
      tx.objectStore('queue').put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
}

export function GateCheckinScanner({
  canExportRoster,
  initialOccupancy,
  initialConflicts,
}: {
  canExportRoster: boolean;
  initialOccupancy: {
    scanDate: '2026-12-24' | '2026-12-25';
    dayCap: number;
    insideCount: number;
    roomCaps: Record<string, number>;
    roomInsideCounts: Record<string, number>;
  };
  initialConflicts: OfflineSyncConflict[];
}) {
  const [scanDate, setScanDate] = useState<'2026-12-24' | '2026-12-25'>('2026-12-24');
  const [lane, setLane] = useState<CheckinLane>('lane_1');
  const [eventKind, setEventKind] = useState<'entry' | 'exit' | 're_entry' | 'room_entry'>('entry');
  const [roomId, setRoomId] = useState<string>('main-hall');
  const [reason, setReason] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [offlineMode, setOfflineMode] = useState(false);
  const [rosterMeta, setRosterMeta] = useState<string | null>(null);
  const [queuedOfflineCount, setQueuedOfflineCount] = useState(0);
  const [queuedItems, setQueuedItems] = useState<
    Array<{
      id: string;
      tokenHash: string;
      ticketCode: string;
      scanDate: '2026-12-24' | '2026-12-25';
      eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry';
      laneCode: CheckinLane;
      reason?: string;
      scannedAt: string;
    }>
  >([]);
  const [conflicts, setConflicts] = useState(initialConflicts);
  const [occupancy, setOccupancy] = useState(initialOccupancy);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    ticketCode?: string;
    accessClass?: string;
    validityDates?: string[];
    status?: string;
    denialReason?: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let controlsStop: (() => void) | null = null;

    async function startCamera() {
      try {
        // Prefer native BarcodeDetector when available; fall back cleanly to @zxing/browser
        if ('BarcodeDetector' in window && navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
          }
          const DetectorCtor = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => { detect: (img: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
          const detector = new DetectorCtor({ formats: ['qr_code'] });
          const timer = setInterval(async () => {
            if (!videoRef.current || cancelled) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes[0]?.rawValue) {
                setManualInput(codes[0].rawValue);
                setCameraActive(false);
              }
            } catch {
              // Ignore per-frame detector errors
            }
          }, 400);
          controlsStop = () => {
            clearInterval(timer);
            stream.getTracks().forEach((t) => t.stop());
          };
          setCameraNote('Camera scanning active via native BarcodeDetector.');
          return;
        }

        const { BrowserQRCodeReader } = await import('@zxing/browser');
        const reader = new BrowserQRCodeReader();
        if (!videoRef.current) return;
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current,
          (result) => {
            if (result && !cancelled) {
              setManualInput(result.getText());
              setCameraActive(false);
            }
          },
        );
        controlsStop = () => controls.stop();
        setCameraNote('Camera scanning active via ZXing browser fallback.');
      } catch {
        setCameraNote('Camera unavailable or permission denied — use manual lookup below.');
        setCameraActive(false);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      controlsStop?.();
    };
  }, [cameraActive]);

  function handleValidateScan(e: React.FormEvent) {
    e.preventDefault();
    if (!manualInput.trim()) return;

    if (offlineMode) {
      const item = {
        id: crypto.randomUUID(),
        tokenHash: manualInput.trim(),
        ticketCode: manualInput.trim().slice(0, 18),
        scanDate,
        eventKind,
        laneCode: lane,
        reason: reason || 'Offline lane queue',
        scannedAt: new Date().toISOString(),
      };
      void idbEnqueueOfflineScan(item);
      setQueuedItems((prev) => [item, ...prev]);
      setQueuedOfflineCount((c) => c + 1);
      setScanResult({
        ok: true,
        ticketCode: item.ticketCode,
        accessClass: 'Offline Queued Credential',
        validityDates: [scanDate],
        status: 'queued_offline',
      });
      setManualInput('');
      return;
    }

    startTransition(async () => {
      const res = await performCheckinScanAction({
        rawTokenOrCode: manualInput,
        scanDate,
        eventKind,
        roomId: eventKind === 'room_entry' ? roomId : null,
        laneCode: lane,
        reason,
      });
      setScanResult(res.result);
      setOccupancy(res.occupancy);
      setManualInput('');
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <StatusPill tone={offlineMode ? 'warning' : 'success'}>
            {offlineMode ? 'OFFLINE QUEUE MODE (INDEXEDDB)' : 'LIVE GATE SCANNER · MFA AAL2'}
          </StatusPill>
          <h1 className="type-h1 mt-2">Gate &amp; Room Check-In Console</h1>
          <p className="type-small text-gold-400">
            Target throughput benchmark: 4 lanes × ~20 s/scan · Minimal PII response screen (date, class &amp; status only).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={cameraActive ? 'destructive' : 'secondary'}
            onClick={() => setCameraActive((p) => !p)}
          >
            <Camera className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {cameraActive ? 'Stop QR Camera' : 'Open QR Camera'}
          </Button>
          <Button
            type="button"
            variant={offlineMode ? 'primary' : 'ghost'}
            onClick={() => setOfflineMode((p) => !p)}
          >
            <WifiOff className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {offlineMode ? 'Switch Online' : 'Simulate Offline Mode'}
          </Button>
        </div>
      </div>

      {/* Occupancy Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <GlassPanel>
          <p className="text-xs text-gold-400">Day Inside Occupancy ({scanDate})</p>
          <p data-testid="day-occupancy-count" className="mt-1 text-2xl font-bold text-white tabular-nums">
            {occupancy.insideCount} / {occupancy.dayCap}
          </p>
        </GlassPanel>
        <GlassPanel>
          <p className="text-xs text-gold-400">Main Hall Occupancy</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums">
            {occupancy.roomInsideCounts['main-hall'] ?? 0} / {occupancy.roomCaps['main-hall'] ?? 400}
          </p>
        </GlassPanel>
        <GlassPanel>
          <p className="text-xs text-gold-400">Offline Queue / Conflicts</p>
          <p className="mt-1 text-2xl font-bold text-gold-300 tabular-nums">
            {queuedOfflineCount} queued · {conflicts.filter((c) => !c.resolved).length} open
          </p>
        </GlassPanel>
      </div>

      {cameraActive && (
        <GlassPanel className="space-y-2">
          <video ref={videoRef} muted playsInline className="h-56 w-full rounded-[4px] bg-black object-cover" />
          {cameraNote && <p className="text-xs text-gold-300">{cameraNote}</p>}
        </GlassPanel>
      )}

      {/* Lane & Manual / Scanned Token Form */}
      <form onSubmit={handleValidateScan}>
        <GlassPanel className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="chk-date" className="mb-1 block text-xs text-gold-300">Festival Date</label>
              <select
                id="chk-date"
                value={scanDate}
                onChange={(e) => setScanDate(e.target.value as '2026-12-24' | '2026-12-25')}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                <option value="2026-12-24">Day 1 — 24 Dec 2026</option>
                <option value="2026-12-25">Day 2 — 25 Dec 2026</option>
              </select>
            </div>
            <div>
              <label htmlFor="chk-lane" className="mb-1 block text-xs text-gold-300">Scanner Lane</label>
              <select
                id="chk-lane"
                value={lane}
                onChange={(e) => setLane(e.target.value as CheckinLane)}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                <option value="lane_1">Gate Lane 1</option>
                <option value="lane_2">Gate Lane 2</option>
                <option value="lane_3">Gate Lane 3</option>
                <option value="lane_4">Gate Lane 4</option>
                <option value="exceptions">Exceptions Desk</option>
                <option value="accessibility_faculty">Accessibility &amp; Faculty Lane</option>
              </select>
            </div>
            <div>
              <label htmlFor="chk-kind" className="mb-1 block text-xs text-gold-300">Scan Action</label>
              <select
                id="chk-kind"
                value={eventKind}
                onChange={(e) => setEventKind(e.target.value as 'entry' | 'exit' | 're_entry' | 'room_entry')}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                <option value="entry">Primary Entry</option>
                <option value="exit">Gate Exit</option>
                <option value="re_entry">Supervised Re-Entry (reason req.)</option>
                <option value="room_entry">Competition Room Entry</option>
              </select>
            </div>
            <div>
              <label htmlFor="chk-room" className="mb-1 block text-xs text-gold-300">Room (if Room Scan)</label>
              <select
                id="chk-room"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                disabled={eventKind !== 'room_entry'}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white disabled:opacity-50"
              >
                <option value="main-hall">Main Hall (cap 400)</option>
                <option value="hackathon-lab">Hackathon Lab (cap 120)</option>
                <option value="esports-arena-a">Esports Room A (cap 80)</option>
                <option value="esports-arena-b">Esports Room B (cap 80)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="chk-token" className="mb-1 block text-xs text-gold-300">
                Opaque QR Payload (`sinv1:...`), Token Hash, or Ticket Code *
              </label>
              <Input
                id="chk-token"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="SINV-2026-XXXXXXXX or sinv1:..."
                className="font-mono"
              />
            </div>
            <div>
              <label htmlFor="chk-reason" className="mb-1 block text-xs text-gold-300">
                Reason (required for supervised re-entry)
              </label>
              <Input
                id="chk-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Medical break / escorted re-entry"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" disabled={isPending}>
            <QrCode className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Validate &amp; Record Scan
          </Button>
        </GlassPanel>
      </form>

      {/* Minimal-PII Scan Result */}
      {scanResult && (
        <GlassPanel
          data-testid="checkin-scan-result"
          className={`space-y-2 ${scanResult.ok ? 'border-emerald-500/60' : 'border-sin-red-500'}`}
        >
          <div className="flex items-center justify-between">
            <StatusPill tone={scanResult.ok ? 'success' : 'danger'}>
              {scanResult.ok ? 'ADMITTED / RECORDED' : 'DENIED'}
            </StatusPill>
            <span className="font-mono text-xs text-gold-300">{scanResult.ticketCode ?? 'UNKNOWN'}</span>
          </div>
          <p className="text-sm font-semibold text-white">
            Access Class: {scanResult.accessClass ?? '—'} · Valid Dates:{' '}
            {scanResult.validityDates?.join(', ') ?? '—'} · State: {scanResult.status}
          </p>
          {scanResult.denialReason && (
            <p className="inline-block rounded-[2px] bg-sin-red-700 px-2.5 py-1 font-mono text-xs text-white">
              <ShieldAlert className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
              Denial Reason: {scanResult.denialReason}
            </p>
          )}
        </GlassPanel>
      )}

      {/* Offline Encrypted Roster Controls & Printed Fallback */}
      <GlassPanel className="space-y-3 text-xs">
        <h2 className="type-h3 text-gold-300">Offline Roster Control, Sync &amp; Printed Fallback</h2>
        <div className="flex flex-wrap gap-2">
          {canExportRoster && (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                startTransition(async () => {
                  const bundle = await exportEncryptedOfflineRosterAction();
                  await idbPutRoster(bundle);
                  setRosterMeta(
                    `Encrypted & HMAC-signed minimal roster (${bundle.entryCount} credentials) stored in IndexedDB until ${bundle.expiresAtUtc}`,
                  );
                })
              }
            >
              Sync Encrypted Offline Roster
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            disabled={queuedItems.length === 0 || isPending}
            onClick={() =>
              startTransition(async () => {
                const res = await syncOfflineCheckinBatchAction(queuedItems);
                setQueuedItems([]);
                setQueuedOfflineCount(0);
                setRosterMeta(`Reconciled batch: ${res.applied} applied, ${res.conflicts} conflict(s) flagged.`);
              })
            }
          >
            Reconcile Queued Scans ({queuedItems.length})
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={async () => {
              const res = await generateManualFallbackChecklistCsvAction();
              const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'sinverse-manual-gate-fallback.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Export Printed Fallback CSV
          </Button>
          <Button type="button" variant="ghost" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Print Manual Sheet
          </Button>
        </div>

        {rosterMeta && <p className="font-mono text-emerald-300">{rosterMeta}</p>}

        {conflicts.filter((c) => !c.resolved).length > 0 && (
          <div className="space-y-2 border-t border-obsidian-700 pt-3">
            <p className="font-semibold text-warning">Offline Sync Conflict Review Queue</p>
            {conflicts
              .filter((c) => !c.resolved)
              .map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-warning/50 bg-obsidian-950 p-2"
                >
                  <span>
                    {c.ticketCode} · {c.reason} ({c.scanDate})
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    className="min-h-[32px] px-2 text-[11px]"
                    onClick={() =>
                      startTransition(async () => {
                        await resolveOfflineConflictAction({
                          conflictId: c.id,
                          resolutionNotes: 'Verified manual gate override',
                        });
                        setConflicts((prev) =>
                          prev.map((x) => (x.id === c.id ? { ...x, resolved: true } : x)),
                        );
                      })
                    }
                  >
                    Mark Resolved
                  </Button>
                </div>
              ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
