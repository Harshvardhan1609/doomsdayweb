import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getAuthenticatedActor } from '@/lib/server/authz';
import { getPrimaryDestinationForUser } from '@/lib/domain/roles';
import { LoginForm } from '@/components/auth/LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const actor = await getAuthenticatedActor();
  if (actor) {
    redirect(
      getPrimaryDestinationForUser({
        roles: actor.roles,
        onboardingCompleted: Boolean(actor.onboardingCompletedAt),
      }),
    );
  }

  const params = await searchParams;
  const t = await getTranslations('auth');

  return (
    <div className="protocol-container py-12 md:py-20">
      <LoginForm
        nextPath={params.next}
        googleEnabled={process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === 'true'}
        phoneEnabled={process.env.NEXT_PUBLIC_AUTH_PHONE_ENABLED === 'true'}
        copy={{
          title: t('loginTitle'),
          lead: t('loginLead'),
          emailLabel: t('emailLabel'),
          emailPlaceholder: t('emailPlaceholder'),
          sendOtpButton: t('sendOtpButton'),
          otpLabel: t('otpLabel'),
          verifyOtpButton: t('verifyOtpButton'),
          googleButton: t('googleButton'),
          phoneLabel: t('phoneLabel'),
          phoneOtpButton: t('phoneOtpButton'),
        }}
      />
    </div>
  );
}
