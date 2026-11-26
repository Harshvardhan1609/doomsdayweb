'use client';

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  defaultId?: string;
  ariaLabel: string;
  className?: string;
}

export function Tabs({ items, defaultId, ariaLabel, className }: TabsProps) {
  const baseId = useId();
  const [activeId, setActiveId] = useState<string>(() => defaultId ?? items[0]?.id ?? '');

  if (items.length === 0) return null;

  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex = index;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % items.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + items.length) % items.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = items.length - 1;
    else return;

    e.preventDefault();
    const next = items[nextIndex];
    if (next) {
      setActiveId(next.id);
      const target = document.getElementById(`${baseId}-tab-${next.id}`);
      target?.focus();
    }
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-2 border-b border-obsidian-600 pb-2"
      >
        {items.map((item, idx) => {
          const isSelected = item.id === activeItem?.id;
          return (
            <button
              key={item.id}
              id={`${baseId}-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveId(item.id)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className={cn(
                'min-h-[44px] cursor-pointer rounded-[2px] border px-4 py-2 text-[14px] font-medium transition-colors duration-[var(--motion-ui)] ease-[var(--ease-ui)]',
                isSelected
                  ? 'border-emerald-400 bg-obsidian-700 text-white shadow-[inset_0_-2px_0_#2EE06F]'
                  : 'border-transparent bg-transparent text-gold-400 hover:border-obsidian-600 hover:text-gold-300',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {items.map((item) => {
        const isSelected = item.id === activeItem?.id;
        return (
          <div
            key={item.id}
            id={`${baseId}-panel-${item.id}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${item.id}`}
            hidden={!isSelected}
            tabIndex={0}
            className="pt-4"
          >
            {isSelected ? item.content : null}
          </div>
        );
      })}
    </div>
  );
}
