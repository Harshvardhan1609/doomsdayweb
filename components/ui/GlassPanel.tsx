import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface GlassPanelProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  ornate?: boolean;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'aside';
}

function CornerTracery({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const posClass = {
    tl: 'top-1.5 left-1.5',
    tr: 'top-1.5 right-1.5 -scale-x-100',
    bl: 'bottom-1.5 left-1.5 -scale-y-100',
    br: 'bottom-1.5 right-1.5 -scale-100',
  }[position];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn('pointer-events-none absolute h-5 w-5 text-gold-500/70', posClass)}
      fill="none"
    >
      <path d="M1 23V6L6 1H23" stroke="currentColor" strokeWidth="1.25" />
      <path d="M5 17V9L9 5H17" stroke="#2EE06F" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

export function GlassPanel({
  children,
  ornate = false,
  className,
  as: Tag = 'div',
  ...rest
}: GlassPanelProps) {
  return (
    <Tag {...rest} className={cn('glass-surface relative rounded-[4px] p-6', className)}>
      {ornate && (
        <>
          <CornerTracery position="tl" />
          <CornerTracery position="tr" />
          <CornerTracery position="bl" />
          <CornerTracery position="br" />
        </>
      )}
      {children}
    </Tag>
  );
}
