export type ZoneId = 'invention' | 'ideas' | 'gaming' | 'machines' | 'culture' | 'fandom';

export interface ZoneConfig {
  id: ZoneId;
  publicName: string;
  internalAlias: string;
  discipline: string;
  disciplineHi: string;
  publicNameHi: string;
  storyRole: string;
  storyRoleHi: string;
  accent: string;
  motif: string;
  cityMapPanel: string;
  cityMapPanelHi: string;
}

export const ZONES: Record<ZoneId, ZoneConfig> = {
  invention: {
    id: 'invention',
    publicName: 'Forge',
    publicNameHi: 'फ़ोर्ज',
    internalAlias: 'Wakanda',
    discipline: 'Invention — Hackathon',
    disciplineHi: 'आविष्कार — हैकाथॉन',
    storyRole: 'Restore invention',
    storyRoleHi: 'आविष्कार की पुनर्स्थापना',
    accent: '#2EE06F',
    motif: 'Circuit tracery in emerald stained glass',
    cityMapPanel: 'Water and power lines',
    cityMapPanelHi: 'जल और ऊर्जा नेटवर्क',
  },
  ideas: {
    id: 'ideas',
    publicName: 'Sanctum',
    publicNameHi: 'सैंक्टम',
    internalAlias: 'Kamar-Taj',
    discipline: 'Ideas — Ideathon',
    disciplineHi: 'विचार — आइडियाथॉन',
    storyRole: 'Restore ideas',
    storyRoleHi: 'विचारों की पुनर्स्थापना',
    accent: '#7FD3C8',
    motif: 'Rotating geometric mandala of light',
    cityMapPanel: 'The stepwell of ideas',
    cityMapPanelHi: 'विचारों की बावड़ी',
  },
  gaming: {
    id: 'gaming',
    publicName: 'Arena',
    publicNameHi: 'एरीना',
    internalAlias: 'Sakaar',
    discipline: 'Gaming — BGMI & VALORANT',
    disciplineHi: 'गेमिंग — BGMI और VALORANT',
    storyRole: 'Restore strategy',
    storyRoleHi: 'रणनीति की पुनर्स्थापना',
    accent: '#E0A43A',
    motif: 'Arena rings and scoreboard pillars',
    cityMapPanel: 'The clocktower square',
    cityMapPanelHi: 'घंटाघर चौक',
  },
  machines: {
    id: 'machines',
    publicName: 'Foundry',
    publicNameHi: 'फाउंड्री',
    internalAlias: 'Nidavellir',
    discipline: 'Machines — Robotics',
    disciplineHi: 'मशीनें — रोबोटिक्स',
    storyRole: 'Restore machines',
    storyRoleHi: 'मशीनों की पुनर्स्थापना',
    accent: '#E2733A',
    motif: 'Molten forge and gear rose window',
    cityMapPanel: 'The fort gates',
    cityMapPanelHi: 'किले के द्वार',
  },
  culture: {
    id: 'culture',
    publicName: 'Citadel',
    publicNameHi: 'सिटाडेल',
    internalAlias: 'Asgard',
    discipline: 'Culture — Singing, Dance, Finale',
    disciplineHi: 'संस्कृति — गायन, नृत्य, समापन',
    storyRole: 'Restore expression',
    storyRoleHi: 'अभिव्यक्ति की पुनर्स्थापना',
    accent: '#F3E6C7',
    motif: 'Great hall, empty throne, sound waves',
    cityMapPanel: 'The main stage and palace',
    cityMapPanelHi: 'मुख्य मंच और महल',
  },
  fandom: {
    id: 'fandom',
    publicName: 'Bazaar',
    publicNameHi: 'बाज़ार',
    internalAlias: 'Knowhere',
    discipline: 'Fandom — Cosplay, Comics, Art, Stalls',
    disciplineHi: 'फैंडम — कॉसप्ले, कॉमिक्स, कला, स्टॉल',
    storyRole: 'Restore imagination',
    storyRoleHi: 'कल्पना की पुनर्स्थापना',
    accent: '#B48CF0',
    motif: 'Floating comic panels and ink',
    cityMapPanel: 'The bazaar streets',
    cityMapPanelHi: 'बाज़ार की गलियाँ',
  },
};

export const ZONE_LIST: ZoneConfig[] = [
  ZONES.invention,
  ZONES.ideas,
  ZONES.gaming,
  ZONES.machines,
  ZONES.culture,
  ZONES.fandom,
];

export function getZoneDisplayName(
  zone: ZoneConfig,
  franchiseNamesEnabled: boolean,
  locale: string = 'en',
): string {
  if (franchiseNamesEnabled) {
    return zone.internalAlias;
  }
  return locale === 'hi' ? zone.publicNameHi : zone.publicName;
}
