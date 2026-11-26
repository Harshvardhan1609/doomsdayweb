'use client';

import { useEffect, useState } from 'react';
import { getCountdownToFestival, type CountdownParts } from '@/lib/config/time';
import { cn } from '@/lib/utils/cn';

export interface CountdownMonoProps {
  initialNowMs: number;
  labels: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    live: string;
    ariaLabel: string;
  };
  className?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownMono({ initialNowMs, labels, className }: CountdownMonoProps) {
  const [parts, setParts] = useState<CountdownParts>(() => getCountdownToFestival(initialNowMs));

  useEffect(() => {
    const update = () => setParts(getCountdownToFestival(Date.now()));
    const initTimer = window.setTimeout(update, 0);
    const id = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(id);
    };
  }, []);

  if (parts.isLiveOrPast) {
    return (
      <span
        aria-label={labels.ariaLabel}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[2px] border border-emerald-400/50 bg-obsidian-800 px-2.5 py-1 font-mono text-[12px] font-medium tracking-[0.08em] text-emerald-400 uppercase',
          className,
        )}
      >
        <span aria-hidden="true" className="h-2 w-2 rounded-[2px] bg-emerald-400" />
        {labels.live}
      </span>
    );
  }

  return (
    <time
      dateTime="2026-12-24T09:00:00+05:30"
      aria-label={labels.ariaLabel}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] border border-obsidian-600 bg-obsidian-800/90 px-2.5 py-1 font-mono text-[12px] font-medium tracking-[0.08em] text-gold-300 tabular-nums uppercase',
        className,
      )}
    >
      <span>
        {pad2(parts.days)}
        {labels.days}
      </span>
      <span aria-hidden="true" className="text-gold-500/60">
        :
      </span>
      <span>
        {pad2(parts.hours)}
        {labels.hours}
      </span>
      <span aria-hidden="true" className="text-gold-500/60">
        :
      </span>
      <span>
        {pad2(parts.minutes)}
        {labels.minutes}
      </span>
      <span aria-hidden="true" className="text-gold-500/60">
        :
      </span>
      <span className="text-emerald-400">
        {pad2(parts.seconds)}
        {labels.seconds}
      </span>
    </time>
  );
}
