import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type StatusTone = 'neutral' | 'proposed' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'border-obsidian-600 bg-obsidian-800 text-gold-300',
  proposed: 'border-gold-500/50 bg-obsidian-800 text-gold-300',
  success: 'border-emerald-400/60 bg-emerald-900/70 text-emerald-200',
  warning: 'border-warning/60 bg-obsidian-800 text-warning',
  danger: 'border-sin-red-500 bg-sin-red-700 text-white',
};

export interface StatusPillProps {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}

export function StatusPill({ tone = 'neutral', children, className }: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.08em] uppercase',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
