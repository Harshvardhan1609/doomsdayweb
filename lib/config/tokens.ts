export const CORE_COLORS = {
  'obsidian-950': '#030806',
  'obsidian-900': '#07120E',
  'obsidian-800': '#0B1F17',
  'obsidian-700': '#102B22',
  'obsidian-600': '#173A2E',

  'emerald-900': '#0B4936',
  'emerald-700': '#0E7A45',
  'emerald-500': '#1FB85A',
  'emerald-400': '#2EE06F',
  'emerald-200': '#A8F5C4',

  'gold-500': '#C7B484',
  'gold-400': '#C9C4AD',
  'gold-300': '#F3E6C7',
  'bronze-600': '#69503A',

  'sin-red-700': '#8B0000',
  'sin-red-500': '#C8102E',

  'parchment-50': '#F6F5EF',
  'sage-100': '#E3EDE3',
  'ink-900': '#0A0F0D',
  white: '#FFFFFF',
} as const;

export const SEMANTIC_TOKENS = {
  bg: CORE_COLORS['obsidian-900'],
  surface: CORE_COLORS['obsidian-800'],
  textPrimary: CORE_COLORS.white,
  textSecondary: CORE_COLORS['gold-400'],
  title: CORE_COLORS['gold-500'],
  action: CORE_COLORS['emerald-500'],
  actionText: CORE_COLORS['obsidian-950'],
  focus: CORE_COLORS['emerald-400'],
  success: CORE_COLORS['emerald-400'],
  warning: '#E0A43A',
  danger: CORE_COLORS['sin-red-500'],
} as const;

export interface ContrastPair {
  name: string;
  fg: string;
  bg: string;
  level: 'normal-text' | 'large-text' | 'ui-component';
}

/**
 * Every text/background and UI-indicator pair used across the application.
 * Note: sin-red-500 (#C8102E) meets 3:1 UI component contrast on obsidian-950 (#030806)
 * and obsidian-900 (#07120E), and 4.5:1 text contrast on parchment-50 (#F6F5EF).
 * Dark-mode inline error text uses white (#FFFFFF) on sin-red-700 (#8B0000) or obsidian-950
 * paired with a sin-red-500 border/icon.
 */
export const USED_CONTRAST_PAIRS: ContrastPair[] = [
  { name: 'Primary text on page bg', fg: CORE_COLORS.white, bg: CORE_COLORS['obsidian-900'], level: 'normal-text' },
  { name: 'Primary text on obsidian-950', fg: CORE_COLORS.white, bg: CORE_COLORS['obsidian-950'], level: 'normal-text' },
  { name: 'Primary text on surface (obsidian-800)', fg: CORE_COLORS.white, bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Primary text on raised card (obsidian-700)', fg: CORE_COLORS.white, bg: CORE_COLORS['obsidian-700'], level: 'normal-text' },
  { name: 'Secondary gold-400 on obsidian-900', fg: CORE_COLORS['gold-400'], bg: CORE_COLORS['obsidian-900'], level: 'normal-text' },
  { name: 'Secondary gold-400 on obsidian-800', fg: CORE_COLORS['gold-400'], bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Secondary gold-400 on obsidian-700', fg: CORE_COLORS['gold-400'], bg: CORE_COLORS['obsidian-700'], level: 'normal-text' },
  { name: 'Specular gold-300 on obsidian-900', fg: CORE_COLORS['gold-300'], bg: CORE_COLORS['obsidian-900'], level: 'normal-text' },
  { name: 'Specular gold-300 on obsidian-800', fg: CORE_COLORS['gold-300'], bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Title gold-500 on obsidian-900 (>=24px)', fg: CORE_COLORS['gold-500'], bg: CORE_COLORS['obsidian-900'], level: 'large-text' },
  { name: 'Title gold-500 on obsidian-800 (>=24px)', fg: CORE_COLORS['gold-500'], bg: CORE_COLORS['obsidian-800'], level: 'large-text' },
  { name: 'Primary CTA button text on emerald-500', fg: CORE_COLORS['obsidian-950'], bg: CORE_COLORS['emerald-500'], level: 'normal-text' },
  { name: 'Active emerald-400 on obsidian-900 (>=16px/UI)', fg: CORE_COLORS['emerald-400'], bg: CORE_COLORS['obsidian-900'], level: 'normal-text' },
  { name: 'Active emerald-400 on obsidian-800 (>=16px/UI)', fg: CORE_COLORS['emerald-400'], bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Glint emerald-200 on obsidian-900', fg: CORE_COLORS['emerald-200'], bg: CORE_COLORS['obsidian-900'], level: 'normal-text' },
  { name: 'White on emerald-900 badge/header', fg: CORE_COLORS.white, bg: CORE_COLORS['emerald-900'], level: 'normal-text' },
  { name: 'Warning #E0A43A on obsidian-900', fg: SEMANTIC_TOKENS.warning, bg: CORE_COLORS['obsidian-900'], level: 'normal-text' },
  { name: 'Warning #E0A43A on obsidian-800', fg: SEMANTIC_TOKENS.warning, bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'White on SIN red-700 badge/error fill', fg: CORE_COLORS.white, bg: CORE_COLORS['sin-red-700'], level: 'normal-text' },
  { name: 'SIN red-500 UI border/icon on obsidian-950', fg: CORE_COLORS['sin-red-500'], bg: CORE_COLORS['obsidian-950'], level: 'ui-component' },
  { name: 'SIN red-500 UI border/icon on obsidian-900', fg: CORE_COLORS['sin-red-500'], bg: CORE_COLORS['obsidian-900'], level: 'ui-component' },
  { name: 'SIN red-500 inline error on parchment-50', fg: CORE_COLORS['sin-red-500'], bg: CORE_COLORS['parchment-50'], level: 'normal-text' },
  { name: 'Light-mode ink-900 on parchment-50', fg: CORE_COLORS['ink-900'], bg: CORE_COLORS['parchment-50'], level: 'normal-text' },
  { name: 'Light-mode ink-900 on sage-100', fg: CORE_COLORS['ink-900'], bg: CORE_COLORS['sage-100'], level: 'normal-text' },
  { name: 'Light-mode emerald-900 header on parchment-50', fg: CORE_COLORS['emerald-900'], bg: CORE_COLORS['parchment-50'], level: 'normal-text' },
  // Zone accents on obsidian surfaces
  { name: 'Zone Forge (#2EE06F) on obsidian-800', fg: '#2EE06F', bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Zone Sanctum (#7FD3C8) on obsidian-800', fg: '#7FD3C8', bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Zone Arena (#E0A43A) on obsidian-800', fg: '#E0A43A', bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Zone Foundry (#E2733A) on obsidian-800', fg: '#E2733A', bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Zone Citadel (#F3E6C7) on obsidian-800', fg: '#F3E6C7', bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
  { name: 'Zone Bazaar (#B48CF0) on obsidian-800', fg: '#B48CF0', bg: CORE_COLORS['obsidian-800'], level: 'normal-text' },
];
