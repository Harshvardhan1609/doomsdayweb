import type { AppRole } from '@/lib/database.types';

export const STAFF_ROLES: readonly AppRole[] = [
  'super_admin',
  'director',
  'finance',
  'registration',
  'institution_coordinator',
  'competition_lead',
  'judge',
  'checkin_staff',
  'zone_staff',
  'volunteer_lead',
  'sponsor_vendor_manager',
  'content_editor',
  'welfare_officer',
] as const;

export type AccountType =
  | 'visitor'
  | 'student'
  | 'captain'
  | 'faculty'
  | 'volunteer'
  | 'vendor'
  | 'sponsor';

export const ACCOUNT_TYPE_OPTIONS: {
  id: AccountType;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
}[] = [
  {
    id: 'visitor',
    labelEn: 'Visitor / Audience',
    labelHi: 'दर्शक / आगंतुक',
    descEn: 'Attend stage programmes, creator area, and stalls.',
    descHi: 'मंच कार्यक्रम, क्रिएटर क्षेत्र और स्टॉल देखने के लिए।',
  },
  {
    id: 'student',
    labelEn: 'Student (School 6–12 or College/Open)',
    labelHi: 'छात्र (विद्यालय 6–12 या महाविद्यालय/मुक्त)',
    descEn: 'Participate individually or as part of a delegation.',
    descHi: 'व्यक्तिगत रूप से या संस्थान प्रतिनिधिमंडल में भाग लें।',
  },
  {
    id: 'captain',
    labelEn: 'Institution Captain',
    labelHi: 'संस्थान कप्तान',
    descEn: 'Coordinate a 5+ student delegation from your school or college.',
    descHi: 'अपने विद्यालय या कॉलेज के 5+ छात्रों के दल का समन्वय करें।',
  },
  {
    id: 'faculty',
    labelEn: 'Faculty Coordinator / Escort',
    labelHi: 'संकाय समन्वयक / एस्कॉर्ट',
    descEn: 'Verify student delegations and serve as adult escort.',
    descHi: 'छात्र प्रतिनिधिमंडल की पुष्टि और वयस्क एस्कॉर्ट भूमिका।',
  },
  {
    id: 'volunteer',
    labelEn: 'Doom Army Volunteer Applicant',
    labelHi: 'डूम आर्मी स्वयंसेवक आवेदक',
    descEn: 'Apply for festival shifts (official email route remains active).',
    descHi: 'महोत्सव शिफ्ट के लिए आवेदन (आधिकारिक ईमेल मार्ग सक्रिय)।',
  },
  {
    id: 'vendor',
    labelEn: 'Vendor / Stall Applicant',
    labelHi: 'विक्रेता / स्टॉल आवेदक',
    descEn: 'Apply for food, retail, or creator marketplace stalls.',
    descHi: 'भोजन, खुदरा या क्रिएटर स्टॉल के लिए आवेदन।',
  },
  {
    id: 'sponsor',
    labelEn: 'Sponsor Contact',
    labelHi: 'प्रायोजक संपर्क',
    descEn: 'Enquire about presenting, zone, or community sponsorship.',
    descHi: 'प्रस्तुतकर्ता, ज़ोन या सामुदायिक प्रायोजन के लिए संपर्क।',
  },
];

export type AdminModuleKey =
  | 'overview'
  | 'users'
  | 'registrations'
  | 'finance'
  | 'volunteers'
  | 'marketplace'
  | 'sponsors'
  | 'competition'
  | 'welfare'
  | 'flags'
  | 'audit'
  | 'edition'
  | 'cms'
  | 'interest';

export const ADMIN_MODULE_ROLES: Record<AdminModuleKey, readonly AppRole[]> = {
  overview: STAFF_ROLES,
  users: ['super_admin', 'director', 'registration', 'institution_coordinator'],
  registrations: ['super_admin', 'director', 'registration', 'institution_coordinator'],
  finance: ['super_admin', 'director', 'finance'],
  volunteers: ['super_admin', 'director', 'volunteer_lead', 'welfare_officer'],
  marketplace: ['super_admin', 'director', 'sponsor_vendor_manager', 'finance'],
  sponsors: ['super_admin', 'director', 'sponsor_vendor_manager', 'finance', 'content_editor'],
  competition: ['super_admin', 'director', 'competition_lead'],
  welfare: ['super_admin', 'director', 'welfare_officer'],
  flags: ['super_admin', 'director'],
  audit: ['super_admin', 'director', 'finance', 'welfare_officer'],
  edition: ['super_admin', 'director', 'finance', 'competition_lead', 'content_editor'],
  cms: ['super_admin', 'director', 'content_editor'],
  interest: ['super_admin', 'director', 'registration'],
};

export const ROUTE_ALLOWED_ROLES: Record<'admin' | 'checkin' | 'judge', readonly AppRole[]> = {
  admin: STAFF_ROLES,
  checkin: ['super_admin', 'director', 'checkin_staff', 'zone_staff', 'registration'],
  judge: ['super_admin', 'director', 'judge', 'competition_lead'],
};

export function hasAnyAllowedRole(
  userRoles: readonly AppRole[],
  allowedRoles: readonly AppRole[],
): boolean {
  return userRoles.some((r) => allowedRoles.includes(r));
}

export function getAllowedAdminModules(userRoles: readonly AppRole[]): AdminModuleKey[] {
  return (Object.keys(ADMIN_MODULE_ROLES) as AdminModuleKey[]).filter((key) =>
    hasAnyAllowedRole(userRoles, ADMIN_MODULE_ROLES[key]),
  );
}

export function getPrimaryDestinationForUser(params: {
  roles: readonly AppRole[];
  onboardingCompleted: boolean;
}): string {
  const { roles, onboardingCompleted } = params;
  if (roles.length > 0) {
    if (
      roles.some((r) =>
        ['super_admin', 'director', 'finance', 'registration', 'institution_coordinator', 'content_editor', 'welfare_officer', 'volunteer_lead', 'sponsor_vendor_manager'].includes(r),
      )
    ) {
      return '/admin';
    }
    if (roles.some((r) => ['checkin_staff', 'zone_staff'].includes(r))) {
      return '/check-in';
    }
    if (roles.some((r) => ['judge', 'competition_lead'].includes(r))) {
      return '/judge';
    }
    return '/admin';
  }
  return onboardingCompleted ? '/dashboard' : '/onboarding';
}
