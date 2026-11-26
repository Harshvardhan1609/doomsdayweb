import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface ErrorStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({ title, description, action, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-[4px] border border-sin-red-500 bg-obsidian-950 p-6 text-white',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="h-5 w-5 text-sin-red-500" strokeWidth={1.5} aria-hidden="true" />
        <h3 className="type-h3 text-white">{title}</h3>
      </div>
      <p className="text-[14px] text-gold-300">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
