'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useWorldStore } from '@/lib/world/store';

export function WorldArrivalBridge({
  zoneName,
  isPortalArrival,
  locale,
}: {
  zoneName: string;
  isPortalArrival: boolean;
  locale: 'en' | 'hi';
}) {
  const isHi = locale === 'hi';
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const [arrived, setArrived] = useState(!isPortalArrival);

  useEffect(() => {
    if (!isPortalArrival) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || resolvedTier === 'lite') {
      const id = window.requestAnimationFrame(() => setArrived(true));
      return () => window.cancelAnimationFrame(id);
    }
    const timer = window.setTimeout(() => setArrived(true), 600);
    return () => window.clearTimeout(timer);
  }, [isPortalArrival, resolvedTier]);

  if (!isPortalArrival || arrived) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex items-center gap-2 rounded-[4px] border border-emerald-400/45 bg-emerald-900/35 px-4 py-2.5 text-xs text-emerald-200 animate-protocol-scan"
    >
      <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />
      <span>
        {isHi
          ? `${zoneName} अभयारण्य में प्रवेश पूर्ण हुआ।`
          : `Portal arrival complete — ${zoneName} sanctuary ready.`}
      </span>
    </div>
  );
}
