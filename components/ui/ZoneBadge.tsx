import type { ZoneConfig } from '@/lib/config/zones';
import { getZoneDisplayName } from '@/lib/config/zones';
import { cn } from '@/lib/utils/cn';

export interface ZoneBadgeProps {
  zone: ZoneConfig;
  franchiseNamesEnabled?: boolean;
  locale?: 'en' | 'hi';
  className?: string;
}

export function ZoneBadge({
  zone,
  franchiseNamesEnabled = false,
  locale = 'en',
  className,
}: ZoneBadgeProps) {
  const displayName = getZoneDisplayName(zone, franchiseNamesEnabled, locale);
  const discipline = locale === 'hi' ? zone.disciplineHi : zone.discipline;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-[4px] border border-obsidian-600 bg-obsidian-800 px-3 py-1.5 text-[13px] text-white',
        className,
      )}
      style={{ borderColor: `${zone.accent}55` }}
    >
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
        style={{ backgroundColor: zone.accent }}
      />
      <span className="font-semibold tracking-[0.04em] text-gold-300">{displayName}</span>
      <span aria-hidden="true" className="text-gold-400/60">
        ·
      </span>
      <span className="text-gold-400">{discipline}</span>
    </span>
  );
}
