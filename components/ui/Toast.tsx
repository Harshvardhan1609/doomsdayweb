'use client';

import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

export interface ToastProps {
  open: boolean;
  tone?: ToastTone;
  title: string;
  description?: string;
  onClose: () => void;
  durationMs?: number;
}

export function Toast({
  open,
  tone = 'info',
  title,
  description,
  onClose,
  durationMs = 4000,
}: ToastProps) {
  useEffect(() => {
    if (!open || durationMs <= 0) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [open, durationMs, onClose]);

  if (!open) return null;

  const icon = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />,
    warning: <AlertTriangle className="h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden="true" />,
    danger: <AlertCircle className="h-5 w-5 shrink-0 text-sin-red-500" strokeWidth={1.5} aria-hidden="true" />,
    info: <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-400" strokeWidth={1.5} aria-hidden="true" />,
  }[tone];

  const borderClass = {
    success: 'border-emerald-400/60',
    warning: 'border-warning/60',
    danger: 'border-sin-red-500',
    info: 'border-gold-500/50',
  }[tone];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed bottom-4 left-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 overflow-hidden rounded-[4px] border bg-obsidian-950/95 p-4 text-white shadow-2xl backdrop-blur-md',
        'md:top-20 md:right-6 md:bottom-auto md:left-auto md:translate-x-0',
        borderClass,
      )}
    >
      <div
        aria-hidden="true"
        className="animate-protocol-scan pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent"
      />
      <div className="relative flex items-start gap-3">
        {icon}
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-white">{title}</p>
          {description && <p className="mt-0.5 text-[13px] text-gold-400">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="-m-1.5 inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[2px] text-gold-400 hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
