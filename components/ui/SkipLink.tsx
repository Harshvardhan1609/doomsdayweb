import { cn } from '@/lib/utils/cn';

export interface SkipLinkProps {
  href?: string;
  label: string;
  className?: string;
}

export function SkipLink({ href = '#main-content', label, className }: SkipLinkProps) {
  return (
    <a
      href={href}
      className={cn(
        'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50',
        'inline-flex min-h-[44px] items-center rounded-[2px] border border-emerald-400 bg-obsidian-950 px-4 py-2 text-[14px] font-semibold text-emerald-200',
        className,
      )}
    >
      {label}
    </a>
  );
}
