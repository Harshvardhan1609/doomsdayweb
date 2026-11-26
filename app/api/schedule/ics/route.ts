import { NextResponse } from 'next/server';
import { getAllSessionsData } from '@/lib/server/data/public';

function formatIcsLocalIst(isoUtc: string): string {
  // Convert UTC instant to Asia/Kolkata (+05:30) wall clock YYYYMMDDTHHMMSS
  const dt = new Date(Date.parse(isoUtc) + 5.5 * 60 * 60 * 1000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  const ss = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}`;
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

export async function GET() {
  const sessions = await getAllSessionsData();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SIN School of AI//SINVERSE DOOMSDAY//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:SINVERSE DOOMSDAY (Proposed IST)',
    'X-WR-TIMEZONE:Asia/Kolkata',
  ];

  for (const s of sessions) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${s.id}@sinverse.in`,
      `DTSTART;TZID=Asia/Kolkata:${formatIcsLocalIst(s.startsAtIso)}`,
      `DTEND;TZID=Asia/Kolkata:${formatIcsLocalIst(s.endsAtIso)}`,
      `SUMMARY:${escapeIcs(s.title)}`,
      `LOCATION:${escapeIcs(`${s.roomName} · Jodhpur (Proposed)`)}`,
      `DESCRIPTION:${escapeIcs('Proposed programme — confirmed after venue approval. Reporting buffer: ' + s.reportingBufferMinutes + ' min.')}`,
      'STATUS:TENTATIVE',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');

  return new NextResponse(lines.join('\r\n'), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'attachment; filename="sinverse-doomsday-2026-proposed.ics"',
      'cache-control': 'public, max-age=300',
    },
  });
}
