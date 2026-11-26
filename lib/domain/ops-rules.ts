export const DOOM_ARMY_MILESTONES = [
  { id: 'ms-intake-close', dateLabel: '28 Nov 2026', title: 'Volunteer applications close (email / web intake)', ownerRole: 'volunteer_lead' },
  { id: 'ms-screening', dateLabel: '29–30 Nov 2026', title: 'Shortlist screening & 18+ age verification', ownerRole: 'volunteer_lead' },
  { id: 'ms-calls', dateLabel: '1–3 Dec 2026', title: 'Shortlisted applicant screening calls', ownerRole: 'volunteer_lead' },
  { id: 'ms-decisions', dateLabel: '4–6 Dec 2026', title: 'Decision emails (Selected / Reserve / Declined)', ownerRole: 'volunteer_lead' },
  { id: 'ms-roster-freeze', dateLabel: '7 Dec 2026', title: 'Roster freeze (80 assigned + 8 relief)', ownerRole: 'director' },
  { id: 'ms-training', dateLabel: '12 Dec 2026', title: 'Core briefing & safeguarding training', ownerRole: 'welfare_officer' },
  { id: 'ms-drill', dateLabel: '18 Dec 2026', title: 'Emergency drill & radio check', ownerRole: 'volunteer_lead' },
  { id: 'ms-availability', dateLabel: '20 Dec 2026', title: 'Final shift availability confirmation', ownerRole: 'volunteer_lead' },
  { id: 'ms-rehearsal', dateLabel: '23 Dec 2026', title: 'Full-site walkthrough & rehearsal', ownerRole: 'director' },
  { id: 'ms-recognition', dateLabel: '26 Dec – 5 Jan', title: 'Verified hours audit & certificate issuance', ownerRole: 'volunteer_lead' },
] as const;

export const PROHIBITED_MARKETPLACE_GOODS = [
  'Counterfeit or unlicensed third-party franchise merchandise',
  'Gambling, raffles, wagering, or unlicensed prize games',
  'Alcohol, tobacco, e-cigarettes, vapes, or controlled substances',
  'Real weapons, metal blades, pyrotechnics, or unsafe open flames',
  'Food sold without valid FSSAI registration or safe hygiene plan',
] as const;

export const ADULT_ONLY_VOLUNTEER_POST_IDS = new Set([
  'esports-rooms',
  'stalls-hospitality',
  'runners-logistics',
  'welfare-escort',
]);

export const MAX_SPONSOR_GUEST_COMP_PER_DAY = 10;

export function isValidPdfUpload(bytes: Uint8Array, maxBytes = 5 * 1024 * 1024): {
  ok: boolean;
  reason?: string;
} {
  if (bytes.byteLength === 0) {
    return { ok: false, reason: 'File is empty.' };
  }
  if (bytes.byteLength > maxBytes) {
    return { ok: false, reason: 'File exceeds the 5 MB upload limit.' };
  }
  // %PDF- magic bytes (0x25 0x50 0x44 0x46 0x2D)
  if (
    bytes.byteLength < 5 ||
    bytes[0] !== 0x25 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x44 ||
    bytes[3] !== 0x46 ||
    bytes[4] !== 0x2d
  ) {
    return { ok: false, reason: 'Invalid file signature: only authentic PDF files (%PDF-) are accepted.' };
  }
  return { ok: true };
}

export function isValidHttpsUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function sanitizeSvgMarkup(rawSvg: string): { ok: boolean; sanitized: string; reason?: string } {
  const trimmed = rawSvg.trim();
  if (!trimmed.toLowerCase().includes('<svg')) {
    return { ok: false, sanitized: '', reason: 'SVG must start with a valid <svg> element.' };
  }
  // Reject dangerous active content & external scriptable attributes
  if (/<\s*script\b/i.test(trimmed) || /<\s*foreignObject\b/i.test(trimmed) || /javascript:/i.test(trimmed)) {
    return { ok: false, sanitized: '', reason: 'Unsafe SVG rejected (script/foreignObject/javascript URI detected).' };
  }
  const stripped = trimmed
    .replaceAll(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replaceAll(/\s(xlink:href|href)\s*=\s*("javascript:[^"]*"|'javascript:[^']*')/gi, '');
  return { ok: true, sanitized: stripped };
}
