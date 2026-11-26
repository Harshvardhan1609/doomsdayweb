'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Printer } from 'lucide-react';
import { Button, StatusPill } from '@/components/ui';
import { formatInrFromPaise } from '@/lib/domain/tickets';

export interface PassTicketCardProps {
  ticket: {
    id: string;
    ticketCode: string;
    passTitleEn: string;
    passTitleHi: string;
    pricePaidPaise: number;
    holderName: string;
    validityDates: string[];
    bookedEventTitles: string[];
    qrSvg: string;
    status: string;
    revokedAt?: string | null;
    revokeReason?: string | null;
  };
}

export function PassTicketCard({ ticket }: PassTicketCardProps) {
  const [printLightSheet, setPrintLightSheet] = useState(false);
  const isActive = ticket.status === 'issued' || ticket.status === 'active';

  return (
    <article
      data-testid={`pass-ticket-card-${ticket.ticketCode}`}
      className={[
        'mx-auto flex w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-[6px] border p-5 transition-colors',
        'aspect-[2/3]',
        printLightSheet
          ? 'border-obsidian-900 bg-white text-obsidian-950 shadow-md print:border-black print:bg-white print:text-black'
          : 'border-gold-500/50 bg-gradient-to-b from-obsidian-950 via-obsidian-900 to-obsidian-950 text-white shadow-lg print:border-black print:bg-white print:text-black',
      ].join(' ')}
      style={{
        boxShadow: printLightSheet
          ? undefined
          : 'inset 0 0 0 1px rgba(199,180,132,0.22), 0 16px 36px rgba(0,0,0,0.55)',
      }}
    >
      {/* Top Lockup & Brand Bevel */}
      <div className="space-y-3">
        <div
          className={[
            'flex items-center justify-center rounded-[4px] border px-3 py-2.5',
            printLightSheet
              ? 'border-obsidian-800 bg-obsidian-950'
              : 'border-obsidian-600 bg-obsidian-950/90',
          ].join(' ')}
        >
          {/* Preserve supplied brand lockup intact on dark plate */}
          <Image
            src="/brand/sinverse-lockup.png"
            alt="SINVERSE DOOMSDAY — The Last Protocol"
            width={184}
            height={46}
            className="h-auto w-[184px] min-w-[160px] select-none"
          />
        </div>

        <div className="flex items-start justify-between gap-2">
          <div>
            <h3
              className={[
                'font-display text-[17px] tracking-[0.18em] uppercase',
                printLightSheet ? 'text-obsidian-950' : 'text-gold-300',
              ].join(' ')}
            >
              {ticket.passTitleEn}
            </h3>
            <p className="text-[11px] font-medium text-emerald-400">
              {ticket.passTitleHi} · 24–25 DEC 2026
            </p>
          </div>
          <span
            className={[
              'text-[16px] font-semibold tabular-nums',
              printLightSheet ? 'text-obsidian-950' : 'text-white',
            ].join(' ')}
          >
            {formatInrFromPaise(ticket.pricePaidPaise)}
          </span>
        </div>

        {/* Foil Date Strip */}
        <div className="rounded-[2px] border border-gold-500/50 bg-gradient-to-r from-obsidian-800 via-emerald-950 to-obsidian-800 px-3 py-1.5 text-center font-mono text-[11px] tracking-[0.14em] text-gold-300 uppercase">
          VALID: {ticket.validityDates.join(' & ')} · JODHPUR
        </div>
      </div>

      {/* Middle Holder & Categories */}
      <div className="my-3 space-y-2 border-y border-obsidian-700/70 py-3 text-[12px]">
        <div className="flex items-center justify-between gap-2">
          <span className={printLightSheet ? 'text-obsidian-700' : 'text-gold-400'}>PASS HOLDER</span>
          <StatusPill tone={isActive ? 'success' : 'danger'}>{ticket.status}</StatusPill>
        </div>
        <p className="text-[14px] font-semibold">{ticket.holderName}</p>
        <div>
          <span className={printLightSheet ? 'text-obsidian-700' : 'text-gold-400'}>
            Booked Categories:
          </span>{' '}
          <span>
            {ticket.bookedEventTitles.length > 0
              ? ticket.bookedEventTitles.join(', ')
              : 'General Festival Grounds & Stage'}
          </span>
        </div>
        {!isActive && (
          <p className="font-mono text-[11px] text-error">
            REVOKED ({ticket.revokeReason ?? ticket.status}) — Do not present at gate.
          </p>
        )}
      </div>

      {/* Bottom QR Code & Monospaced Ticket Code + Controls */}
      <div className="space-y-2.5 text-center">
        {isActive ? (
          <div className="mx-auto inline-block rounded-[4px] border border-gold-500/40 bg-white p-2">
            {/* Safe server-rendered SVG generated strictly from opaque token sinv1:<token> */}
            <div
              className="h-[116px] w-[116px] [&>svg]:h-full [&>svg]:w-full"
              aria-label={`Opaque gate QR pass for ${ticket.ticketCode}`}
              dangerouslySetInnerHTML={{ __html: ticket.qrSvg }}
            />
          </div>
        ) : (
          <div className="mx-auto flex h-[116px] w-[116px] items-center justify-center rounded-[4px] border border-error/50 bg-obsidian-950 text-[11px] font-mono text-error">
            QR REVOKED
          </div>
        )}

        <p className="font-mono text-[12px] font-semibold tracking-[0.12em]">
          {ticket.ticketCode}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 print:hidden">
          <Button
            type="button"
            variant="ghost"
            className="min-h-[36px] px-2.5 text-[11px]"
            onClick={() => setPrintLightSheet((prev) => !prev)}
          >
            {printLightSheet ? 'Obsidian card' : 'Print sheet mode'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="min-h-[36px] px-2.5 text-[11px]"
            onClick={() => window.print()}
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Print / PDF Pass
          </Button>
        </div>
      </div>
    </article>
  );
}
