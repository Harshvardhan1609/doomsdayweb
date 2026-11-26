'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { Button, StatusPill } from '@/components/ui';

interface OfflineSnapshotPayload {
  profileId: string;
  syncedAtUtc: string;
  syncedAtIst: string;
  tickets: Array<{ id: string; ticketCode: string; status: string }>;
}

export function OfflineSyncBanner({ userId }: { userId: string }) {
  const [lastSyncedIst, setLastSyncedIst] = useState<string | null>(null);
  const [ticketCount, setTicketCount] = useState<number>(0);
  const [syncing, setSyncing] = useState(false);

  const storageKey = `sinverse_offline_pass_${userId}`;

  useEffect(() => {
    // Purge offline snapshots belonging to any other profileId cleanly
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('sinverse_offline_pass_') && k !== storageKey) {
          localStorage.removeItem(k);
        }
      }
      const existing = localStorage.getItem(storageKey);
      if (existing) {
        const parsed = JSON.parse(existing) as OfflineSnapshotPayload;
        if (parsed.profileId === userId) {
          queueMicrotask(() => {
            setLastSyncedIst(parsed.syncedAtIst);
            setTicketCount(parsed.tickets.length);
          });
        }
      }
    } catch {
      // Ignore storage quota errors
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // SW unsupported or blocked in private browsing
      });
    }
  }, [storageKey, userId]);

  async function handleSyncNow() {
    setSyncing(true);
    try {
      const res = await fetch('/api/dashboard/offline-snapshot', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as OfflineSnapshotPayload;
      if (data.profileId === userId) {
        localStorage.setItem(storageKey, JSON.stringify(data));
        setLastSyncedIst(data.syncedAtIst);
        setTicketCount(data.tickets.length);
      }
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div
      data-testid="offline-sync-banner"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3 text-xs"
    >
      <div className="flex items-center gap-2.5">
        <WifiOff className="h-4 w-4 text-emerald-400" aria-hidden="true" />
        <div>
          <p className="font-semibold text-white">
            Offline Gate Pass Cache (Signed-in User Only)
          </p>
          <p className="text-gold-400">
            {lastSyncedIst
              ? `Last synced: ${lastSyncedIst} · ${ticketCount} pass(es) & personal timetable cached`
              : 'Not synced yet — sync once before arriving at the venue gate.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <StatusPill tone={lastSyncedIst ? 'success' : 'neutral'}>
          {lastSyncedIst ? 'CACHED LOCALLY' : 'ONLINE ONLY'}
        </StatusPill>
        <Button
          type="button"
          variant="secondary"
          className="min-h-[38px] px-3 text-xs"
          onClick={handleSyncNow}
          disabled={syncing}
        >
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {syncing ? 'Syncing…' : 'Sync Offline Pass'}
        </Button>
      </div>
    </div>
  );
}
