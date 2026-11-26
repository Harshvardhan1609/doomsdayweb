'use client';

import { useState, useTransition } from 'react';
import { Bookmark, BookmarkCheck, Download, LayoutList, Columns } from 'lucide-react';
import type { SeedSessionRecord } from '@/lib/domain/seed-catalogue';
import { toggleItineraryAction } from '@/lib/server/actions/public';
import { formatIST } from '@/lib/config/time';
import { Button, ButtonLink, Chip, GlassPanel, StatusPill } from '@/components/ui';

export function ScheduleBoard({
  sessions,
  locale,
  isSignedIn,
  savedSessionIds,
}: {
  sessions: SeedSessionRecord[];
  locale: 'en' | 'hi';
  isSignedIn: boolean;
  savedSessionIds: string[];
}) {
  const isHi = locale === 'hi';
  const [day, setDay] = useState<'day1' | 'day2' | 'pre'>('day1');
  const [viewMode, setViewMode] = useState<'list' | 'lanes'>('list');
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set(savedSessionIds));
  const [isPending, startTransition] = useTransition();

  const daySessions = sessions.filter((s) => s.dayKey === day);
  const rooms = Array.from(new Set(daySessions.map((s) => s.roomId)));

  function handleToggleSave(sessionId: string) {
    startTransition(async () => {
      const res = await toggleItineraryAction(sessionId);
      if (res.ok) {
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (res.data.saved) next.add(sessionId);
          else next.delete(sessionId);
          return next;
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Festival day selector">
          <Chip active={day === 'day1'} onClick={() => setDay('day1')}>
            Day 1 · 24 Dec 2026
          </Chip>
          <Chip active={day === 'day2'} onClick={() => setDay('day2')}>
            Day 2 · 25 Dec 2026
          </Chip>
          <Chip active={day === 'pre'} onClick={() => setDay('pre')}>
            Online Quarters · 19–20 Dec
          </Chip>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Chip active={viewMode === 'list'} onClick={() => setViewMode('list')}>
            <LayoutList className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {isHi ? 'सूची' : 'List'}
          </Chip>
          <Chip active={viewMode === 'lanes'} onClick={() => setViewMode('lanes')}>
            <Columns className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {isHi ? 'कक्ष लेन' : 'Room Lanes'}
          </Chip>
          <ButtonLink href="/api/schedule/ics" variant="secondary">
            <Download className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            {isHi ? 'ICS कैलेंडर (IST)' : 'Export ICS (IST)'}
          </ButtonLink>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="space-y-3">
          {daySessions.map((s) => {
            const isSaved = savedIds.has(s.id);
            return (
              <GlassPanel key={s.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[13px] font-semibold text-emerald-400">
                      {formatIST(s.startsAtIso, 'time', locale)} – {formatIST(s.endsAtIso, 'time', locale)}
                    </span>
                    <StatusPill tone={s.isPotentialFinal ? 'warning' : 'neutral'}>
                      {isHi ? s.roomNameHi : s.roomName}
                    </StatusPill>
                  </div>
                  <h2 className="type-h3 text-white">{isHi ? s.titleHi : s.title}</h2>
                  <p className="font-mono text-[11px] text-gold-400">
                    Stage report buffer: {s.reportingBufferMinutes}m · Movement buffer: {s.movementBufferMinutes}m
                  </p>
                </div>

                {isSignedIn ? (
                  <Button
                    variant={isSaved ? 'primary' : 'secondary'}
                    disabled={isPending}
                    onClick={() => handleToggleSave(s.id)}
                  >
                    {isSaved ? (
                      <BookmarkCheck className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
                    )}
                    {isSaved ? 'In itinerary' : 'Add to my itinerary'}
                  </Button>
                ) : (
                  <ButtonLink href="/login?next=/schedule" variant="ghost">
                    Sign in to save
                  </ButtonLink>
                )}
              </GlassPanel>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rooms.map((roomId) => {
            const laneSessions = daySessions.filter((s) => s.roomId === roomId);
            const roomLabel = isHi ? laneSessions[0]?.roomNameHi : laneSessions[0]?.roomName;
            return (
              <GlassPanel key={roomId} className="space-y-3 p-4">
                <h2 className="type-h3 border-b border-obsidian-600 pb-2 text-gold-300">
                  {roomLabel}
                </h2>
                <ul className="space-y-2.5">
                  {laneSessions.map((s) => (
                    <li
                      key={s.id}
                      className="rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3 text-[13px]"
                    >
                      <p className="font-mono text-[11px] text-emerald-400">
                        {formatIST(s.startsAtIso, 'time', locale)} – {formatIST(s.endsAtIso, 'time', locale)}
                      </p>
                      <p className="mt-1 font-medium text-white">{isHi ? s.titleHi : s.title}</p>
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            );
          })}
        </div>
      )}
    </div>
  );
}
