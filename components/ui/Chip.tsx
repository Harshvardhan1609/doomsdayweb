import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface ChipProps {
  children: ReactNode;
  active?: boolean;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
  className?: string;
}

export function Chip({ children, active = false, onClick, className }: ChipProps) {
  const classes = cn(
    'inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-[13px] font-medium transition-colors duration-[var(--motion-micro)] ease-[var(--ease-micro)]',
    onClick ? 'min-h-[44px] cursor-pointer' : 'min-h-[32px]',
    active
      ? 'border-emerald-400 bg-emerald-900/70 text-emerald-200'
      : 'border-obsidian-600 bg-obsidian-800 text-gold-300 hover:border-gold-500/70',
    className,
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={classes}>
        {children}
      </button>
    );
  }

  return <span className={classes}>{children}</span>;
}
