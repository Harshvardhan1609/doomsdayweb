'use client';

import { useWorldStore, type ChapterId } from '@/lib/world/store';

const CHAPTERS: Array<{ id: ChapterId; code: string; label: string }> = [
  { id: 'throne', code: '01', label: 'THRONE' },
  { id: 'fracture', code: '02', label: 'FRACTURE' },
  { id: 'worlds', code: '03', label: 'DISTRICTS' },
  { id: 'zones', code: '04', label: 'SYSTEMS' },
  { id: 'passes', code: '05', label: 'PASSES' },
  { id: 'community', code: '06', label: 'COMMUNITY' },
  { id: 'finale', code: '07', label: 'FINALE' },
];

/**
 * Active Theory–inspired minimal vertical chapter HUD indicator for desktop viewports.
 */
export function ChapterHudRail() {
  const activeChapter = useWorldStore((s) => s.activeChapter);
  const scrollProgress = useWorldStore((s) => s.scrollProgress);
  const pct = Math.round(scrollProgress * 100);

  return (
    <div
      className="pointer-events-auto fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-2 rounded-[999px] border border-gold-500/30 bg-obsidian-950/75 px-2.5 py-3 shadow-[0_0_24px_rgba(14,122,69,0.22)] backdrop-blur-md 2xl:flex"
    >
      <span className="font-mono text-[10px] tracking-[0.16em] text-gold-300">
        {String(pct).padStart(2, '0')}%
      </span>
      <div className="h-px w-5 bg-gradient-to-r from-transparent via-gold-500/60 to-transparent" />
      <nav aria-label="Chapter quick markers" className="flex flex-col items-end gap-1">
        {CHAPTERS.map((ch) => {
          const active = activeChapter === ch.id;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              aria-label={`Chapter ${ch.code} ${ch.label}`}
              aria-current={active ? 'location' : undefined}
              className={`group inline-flex min-h-[24px] min-w-[24px] items-center justify-end gap-1.5 rounded-[999px] px-2 py-1 font-mono text-[10px] tracking-[0.12em] transition-colors ${
                active
                  ? 'bg-emerald-900/70 text-emerald-100'
                  : 'text-gold-300 hover:text-white'
              }`}
            >
              <span className={active ? 'inline' : 'hidden group-hover:inline'}>
                {ch.code} {ch.label}
              </span>
              <span
                aria-hidden="true"
                className={`block h-1.5 w-1.5 rounded-full transition-all ${
                  active
                    ? 'scale-125 bg-emerald-400 shadow-[0_0_8px_rgba(31,184,90,0.9)]'
                    : 'bg-gold-500/50 group-hover:bg-gold-300'
                }`}
              />
            </a>
          );
        })}
      </nav>
    </div>
  );
}
