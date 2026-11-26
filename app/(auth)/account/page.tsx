import { requireUser } from '@/lib/server/authz';
import { AccountForm } from '@/components/auth/AccountForm';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const actor = await requireUser({ redirectToLogin: true });

  return (
    <div className="protocol-container max-w-3xl py-12">
      <AccountForm
        initial={{
          email: actor.email,
          fullName: actor.fullName,
          phone: actor.phone ?? '',
          preferredLocale: actor.preferredLocale,
          marketingOptIn: actor.marketingOptIn,
          transactionalConsentAt: actor.transactionalConsentAt,
        }}
      />
    </div>
  );
}
