import { getLocale, getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/authz';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import type { AccountType } from '@/lib/domain/roles';
import { OnboardingWizard, type InstitutionOption } from '@/components/registration/OnboardingWizard';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const actor = await requireUser({ redirectToLogin: true });
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const t = await getTranslations('onboarding');

  let institutions: InstitutionOption[] = [];
  let participantProfile: {
    division?: string;
    class_or_course?: string | null;
    age_band?: string;
    is_18_plus?: boolean;
    institution_id?: string | null;
  } | null = null;

  if (!actor.isTestHarness) {
    try {
      const admin = createSupabaseAdminClient();
      const [instRes, partRes] = await Promise.all([
        admin
          .from('institutions')
          .select('id, name, institution_type, city')
          .eq('verification_status', 'verified')
          .order('name', { ascending: true })
          .limit(100),
        admin
          .from('participant_profiles')
          .select('division, class_or_course, age_band, is_18_plus, institution_id')
          .eq('profile_id', actor.id)
          .maybeSingle(),
      ]);

      institutions = (instRes.data ?? []) as InstitutionOption[];
      participantProfile = partRes.data;
    } catch {
      institutions = [];
    }
  }

  return (
    <div className="protocol-container py-12">
      <OnboardingWizard
        locale={locale}
        institutions={institutions}
        initial={{
          email: actor.email,
          fullName: actor.fullName,
          phone: actor.phone ?? '',
          accountTypes: actor.accountTypes as AccountType[],
          division:
            participantProfile?.division === 'college' || participantProfile?.division === 'open'
              ? participantProfile.division
              : 'school',
          classOrCourse: participantProfile?.class_or_course ?? '',
          ageBand:
            participantProfile?.age_band === 'under_14' || participantProfile?.age_band === '18_plus'
              ? participantProfile.age_band
              : '14_17',
          is18Plus: Boolean(participantProfile?.is_18_plus),
          institutionId: participantProfile?.institution_id ?? '',
          newInstitutionName: '',
        }}
        copy={{
          title: t('title'),
          lead: t('lead'),
          accountTypesLabel: t('accountTypesLabel'),
          fullNameLabel: t('fullNameLabel'),
          phoneLabel: t('phoneLabel'),
          institutionLabel: t('institutionLabel'),
          institutionSearchPlaceholder: t('institutionSearchPlaceholder'),
          divisionLabel: t('divisionLabel'),
          classOrCourseLabel: t('classOrCourseLabel'),
          ageBandLabel: t('ageBandLabel'),
          is18PlusLabel: t('is18PlusLabel'),
          minorNoticeTitle: t('minorNoticeTitle'),
          minorNoticeBody: t('minorNoticeBody'),
          saveDraft: t('saveDraft'),
          completeButton: t('completeButton'),
        }}
      />
    </div>
  );
}
