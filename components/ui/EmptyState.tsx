import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[4px] border border-obsidian-600 bg-obsidian-800/60 px-6 py-12 text-center',
        className,
      )}
    >
      <Inbox className="h-8 w-8 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
      <h3 className="type-h3 mt-4 text-white">{title}</h3>
      <p className="mt-2 max-w-md text-[14px] text-gold-400">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
