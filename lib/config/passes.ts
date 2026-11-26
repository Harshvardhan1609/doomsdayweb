export type PassId = 'day' | 'two_day' | 'competitor' | 'multi';

export interface PassConfig {
  id: PassId;
  publicName: string;
  publicNameHi: string;
  internalAlias: string;
  publicPricePaise: number;
  institutionPricePaise: number;
  validityDays: 1 | 2;
  competitiveChoices: 0 | 1 | 2;
  summary: string;
  summaryHi: string;
}

export const PASSES: Record<PassId, PassConfig> = {
  day: {
    id: 'day',
    publicName: 'Day Access',
    publicNameHi: 'एक दिवसीय पास',
    internalAlias: 'S.H.I.E.L.D. Day',
    publicPricePaise: 19900,
    institutionPricePaise: 19900,
    validityDays: 1,
    competitiveChoices: 0,
    summary: 'One chosen date, stage audiences, stalls and reserved common activities.',
    summaryHi: 'एक चयनित तिथि, मंच दर्शक, स्टॉल और आरक्षित सामान्य गतिविधियाँ।',
  },
  two_day: {
    id: 'two_day',
    publicName: 'Two-Day Access',
    publicNameHi: 'दो दिवसीय पास',
    internalAlias: 'Bifrost Two-Day',
    publicPricePaise: 32900,
    institutionPricePaise: 27900,
    validityDays: 2,
    competitiveChoices: 0,
    summary: 'Both dates, stage audiences, stalls and reserved common activities.',
    summaryHi: 'दोनों तिथियाँ, मंच दर्शक, स्टॉल और आरक्षित सामान्य गतिविधियाँ।',
  },
  competitor: {
    id: 'competitor',
    publicName: 'Competitor',
    publicNameHi: 'प्रतियोगी पास',
    internalAlias: 'Avenger Competitor',
    publicPricePaise: 39900,
    institutionPricePaise: 34900,
    validityDays: 2,
    competitiveChoices: 1,
    summary: 'Both dates plus one reserved competition category.',
    summaryHi: 'दोनों तिथियाँ और एक आरक्षित प्रतियोगिता श्रेणी।',
  },
  multi: {
    id: 'multi',
    publicName: 'Multi-Event',
    publicNameHi: 'मल्टी-इवेंट पास',
    internalAlias: 'Infinity Multi-Event',
    publicPricePaise: 49900,
    institutionPricePaise: 44900,
    validityDays: 2,
    competitiveChoices: 2,
    summary: 'Both dates plus two compatible reserved competition categories.',
    summaryHi: 'दोनों तिथियाँ और दो संगत आरक्षित प्रतियोगिता श्रेणियाँ।',
  },
};

export const PASS_LIST: PassConfig[] = [
  PASSES.day,
  PASSES.two_day,
  PASSES.competitor,
  PASSES.multi,
];

export function getPassDisplayName(
  pass: PassConfig,
  franchiseNamesEnabled: boolean,
  locale: string = 'en',
): string {
  if (franchiseNamesEnabled) {
    return pass.internalAlias;
  }
  return locale === 'hi' ? pass.publicNameHi : pass.publicName;
}
