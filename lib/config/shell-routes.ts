import type { RoutePreviewShellProps } from '@/components/layout/RoutePreviewShell';

export const SHELL_ROUTE_COPY: Record<string, RoutePreviewShellProps> = {
  events: {
    title: 'EVENTS DIRECTORY',
    titleHi: 'इवेंट्स निर्देशिका',
    description:
      'All proposed disciplines across Invention, Ideas, Gaming, Machines, Culture, and Fandom for 24–25 December 2026 in Jodhpur.',
    descriptionHi:
      '24–25 दिसंबर 2026 को जोधपुर में आविष्कार, विचार, गेमिंग, मशीनें, संस्कृति और फैंडम की प्रस्तावित प्रतियोगिताएँ।',
    phaseNote: 'Full database-backed directory with filters and live remaining capacity launches in Prompt 4.',
    phaseNoteHi: 'फ़िल्टर और लाइव शेष क्षमता वाली डेटाबेस निर्देशिका अगले चरण में खुलेगी।',
  },
  schedule: {
    title: 'PROPOSED PROGRAMME SCHEDULE',
    titleHi: 'प्रस्तावित कार्यक्रम समय-सारिणी',
    description:
      'Day 1 (24 Dec 2026) and Day 2 (25 Dec 2026) IST programme grids across the main stage and parallel competition rooms.',
    descriptionHi:
      '24 व 25 दिसंबर 2026 (IST) के लिए मुख्य मंच और समानांतर प्रतियोगिता कक्षों का प्रस्तावित कार्यक्रम।',
    phaseNote: 'Confirmed after host campus approval. Full parallel lane view and ICS export arrive in Prompt 4.',
    phaseNoteHi: 'परिसर स्वीकृति के बाद अंतिम समय-सारिणी और ICS एक्सपोर्ट उपलब्ध होगा।',
  },
  passes: {
    title: 'SAGA PASSES & ENTITLEMENTS',
    titleHi: 'पास और पात्रता विवरण',
    description:
      'Proposed tiers: Day Access (₹199), Two-Day Access (₹329 / ₹279 institution), Competitor (₹399 / ₹349), and Multi-Event (₹499 / ₹449).',
    descriptionHi:
      'प्रस्तावित श्रेणियाँ: एक दिवसीय (₹199), दो दिवसीय (₹329 / ₹279 संस्थान), प्रतियोगी (₹399 / ₹349) और मल्टी-इवेंट (₹499 / ₹449)।',
    phaseNote: 'Paid sales remain closed until venue, legal, and funding launch gates pass.',
    phaseNoteHi: 'परिसर, विधिक और फंडिंग स्वीकृति मिलने तक सशुल्क बिक्री बंद है।',
  },
  institutions: {
    title: 'INSTITUTIONS & DELEGATIONS',
    titleHi: 'संस्थान और प्रतिनिधिमंडल',
    description:
      'Schools (classes 6–12) and colleges may nominate delegations of at least five unique verified students with a captain and faculty contact.',
    descriptionHi:
      'विद्यालय (कक्षा 6–12) और महाविद्यालय कम से कम पाँच सत्यापित छात्रों के प्रतिनिधिमंडल का नामांकन कर सकते हैं।',
    phaseNote: 'Delegation onboarding, escort ratios (1:15 for minors), and guardian consents open in Prompts 3–7.',
    phaseNoteHi: 'प्रतिनिधिमंडल पंजीकरण और अभिभावक सहमति अगले चरणों में सक्रिय होंगे।',
  },
  register: {
    title: 'REGISTER INTEREST',
    titleHi: 'रुचि दर्ज करें',
    description:
      'Paid registration is currently closed while venue, permissions, and launch gates are finalized. Interest intake opens with database storage in Prompt 4.',
    descriptionHi:
      'परिसर और अनुमतियों की पुष्टि तक सशुल्क पंजीकरण बंद है। रुचि पंजीकरण फ़ॉर्म अगले चरण में सक्रिय होगा।',
    phaseNote: 'Proposed dates: 24–25 December 2026 · Jodhpur · Venue to be announced.',
    phaseNoteHi: 'प्रस्तावित तिथियाँ: 24–25 दिसंबर 2026 · जोधपुर · स्थान की घोषणा शीघ्र।',
  },
  login: {
    title: 'SIGN IN',
    titleHi: 'साइन इन',
    description:
      'Participant, captain, faculty, and staff authentication via Supabase Auth launches in Prompt 3.',
    descriptionHi: 'प्रतिभागी, कप्तान, संकाय और स्टाफ़ लॉगिन अगले चरण में उपलब्ध होगा।',
    phaseNote: 'No account creation or credential handling is active in this v0 shell.',
    phaseNoteHi: 'इस प्रारंभिक संस्करण में लॉगिन सेवा अभी सक्रिय नहीं है।',
  },
  about: {
    title: 'ABOUT THE LAST PROTOCOL',
    titleHi: 'द लास्ट प्रोटोकॉल के बारे में',
    description:
      'SINVERSE DOOMSDAY is an independent inter-school and inter-college technology, gaming, performance, art, and pop-culture festival organised by SIN School of AI in Jodhpur.',
    descriptionHi:
      'SINVERSE DOOMSDAY, SIN School of AI द्वारा जोधपुर में आयोजित एक स्वतंत्र अंतर-विद्यालय व अंतर-महाविद्यालय महोत्सव है।',
    phaseNote:
      'Not affiliated with Marvel, Disney, Comic Con India or any game publisher.',
    phaseNoteHi: 'यह Marvel, Disney, Comic Con India या किसी भी गेम प्रकाशक से संबद्ध नहीं है।',
  },
  faq: {
    title: 'FREQUENTLY ASKED QUESTIONS',
    titleHi: 'अक्सर पूछे जाने वाले प्रश्न',
    description:
      'Answers on proposed dates, passes, institutional minimum-five delegations, safety, and permissions.',
    descriptionHi: 'प्रस्तावित तिथियों, पास, न्यूनतम पाँच छात्र नियम, सुरक्षा और अनुमतियों से जुड़े प्रश्न।',
    phaseNote: 'Database-managed bilingual FAQ launches in Prompt 4.',
    phaseNoteHi: 'विस्तृत द्विभाषी प्रश्नोत्तरी अगले चरण में उपलब्ध होगी।',
  },
  accessibility: {
    title: 'ACCESSIBILITY COMMITMENTS',
    titleHi: 'सुगम्यता प्रतिबद्धताएँ',
    description:
      'Built to WCAG 2.2 AA with full 2D parity, keyboard navigation, reduced-motion support, muted audio by default, and a Lite visual quality mode.',
    descriptionHi:
      'WCAG 2.2 AA मानकों, पूर्ण 2D समर्थन, कीबोर्ड नेविगेशन, रिड्यूस्ड-मोशन और लाइट मोड के साथ निर्मित।',
    phaseNote: 'Physical campus accessibility details will be published only after verified host site inspection.',
    phaseNoteHi: 'भौतिक परिसर सुगम्यता विवरण स्थल निरीक्षण और पुष्टि के बाद ही प्रकाशित होंगे।',
  },
  rules: {
    title: 'FESTIVAL RULES (PROPOSED)',
    titleHi: 'महोत्सव नियम (प्रस्तावित)',
    description:
      'Proposed category rules, judging rubrics, eligibility, and safety code of conduct.',
    descriptionHi: 'प्रस्तावित प्रतियोगिता नियम, मूल्यांकन मानदंड, पात्रता और आचार संहिता।',
    phaseNote: 'Proposed — pending legal, competition-lead, and host approval.',
    phaseNoteHi: 'प्रस्तावित — विधिक और आयोजक स्वीकृति लंबित।',
  },
  privacy: {
    title: 'PRIVACY NOTICE (PROPOSED)',
    titleHi: 'गोपनीयता सूचना (प्रस्तावित)',
    description:
      'Minimal data collection policy: no Aadhaar or payment credentials stored; guardian consent and emergency contacts restricted.',
    descriptionHi: 'न्यूनतम डेटा संग्रह नीति: आधार या भुगतान विवरण संग्रहीत नहीं किए जाते।',
    phaseNote: 'Proposed — pending legal review before live registration opens.',
    phaseNoteHi: 'प्रस्तावित — पंजीकरण खुलने से पहले विधिक समीक्षा लंबित।',
  },
  terms: {
    title: 'TERMS OF PARTICIPATION (PROPOSED)',
    titleHi: 'सहभागिता की शर्तें (प्रस्तावित)',
    description:
      'Proposed terms covering pass validity, institutional delegations, code of conduct, and category adjustments.',
    descriptionHi: 'पास वैधता, संस्थान प्रतिनिधिमंडल और आचार संहिता से संबंधित प्रस्तावित शर्तें।',
    phaseNote: 'Proposed — pending legal and finance approval.',
    phaseNoteHi: 'प्रस्तावित — विधिक और वित्तीय स्वीकृति लंबित।',
  },
  refunds: {
    title: 'REFUND & TRANSFER POLICY (PROPOSED)',
    titleHi: 'रिफंड एवं स्थानांतरण नीति (प्रस्तावित)',
    description:
      'Proposed deadlines: voluntary full refund through 10 December 18:00 IST; named transfers through 20 December 18:00 IST.',
    descriptionHi: 'प्रस्तावित समय-सीमा: 10 दिसंबर 18:00 IST तक पूर्ण रिफंड; 20 दिसंबर 18:00 IST तक नाम स्थानांतरण।',
    phaseNote: 'Proposed — pending finance approval before paid checkout opens.',
    phaseNoteHi: 'प्रस्तावित — सशुल्क बिक्री से पहले वित्तीय स्वीकृति लंबित।',
  },
  contact: {
    title: 'CONTACT ORGANISERS',
    titleHi: 'आयोजकों से संपर्क करें',
    description:
      'Reach SIN School of AI regarding institutional participation, Doom Army volunteering, marketplace stalls, or accessibility requests.',
    descriptionHi: 'संस्थान सहभागिता, डूम आर्मी स्वयंसेवा, स्टॉल या सुगम्यता सहायता के लिए संपर्क करें।',
    phaseNote: 'Support ticket submission backed by Supabase launches in Prompt 4.',
    phaseNoteHi: 'डेटाबेस-समर्थित सहायता फॉर्म अगले चरण में उपलब्ध होगा।',
  },
};
