export const FESTIVAL_TIMEZONE = 'Asia/Kolkata' as const;

/**
 * Festival opening moment: 24 Dec 2026 09:00:00 IST (UTC+05:30)
 * Stored strictly in UTC ISO-8601 format.
 */
export const FESTIVAL_START_UTC = '2026-12-24T03:30:00.000Z';
export const FESTIVAL_END_UTC = '2026-12-25T13:30:00.000Z';

export type IstFormatStyle = 'date' | 'time' | 'datetime' | 'full';

/**
 * Formats any UTC Date / ISO timestamp into Asia/Kolkata (IST) for display.
 * All database storage and calculations remain in UTC.
 */
export function formatIST(
  input: Date | string | number,
  style: IstFormatStyle = 'datetime',
  locale: 'en' | 'hi' = 'en',
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid date supplied to formatIST');
  }

  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';

  const optionsMap: Record<IstFormatStyle, Intl.DateTimeFormatOptions> = {
    date: {
      timeZone: FESTIVAL_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    },
    time: {
      timeZone: FESTIVAL_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    },
    datetime: {
      timeZone: FESTIVAL_TIMEZONE,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    },
    full: {
      timeZone: FESTIVAL_TIMEZONE,
      weekday: 'short',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    },
  };

  const formatted = new Intl.DateTimeFormat(intlLocale, optionsMap[style]).format(date);
  return style === 'date' ? formatted : `${formatted} IST`;
}

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLiveOrPast: boolean;
}

export function getServerNowMs(): number {
  return Date.now();
}

export function getCountdownToFestival(nowMs: number = Date.now()): CountdownParts {
  const targetMs = Date.parse(FESTIVAL_START_UTC);
  const diff = Math.max(0, targetMs - nowMs);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    isLiveOrPast: diff === 0,
  };
}
