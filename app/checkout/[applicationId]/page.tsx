import { notFound } from 'next/navigation';
import { PASSES } from '@/lib/config/passes';
import { formatIST } from '@/lib/config/time';
import { getPaidLaunchGateState } from '@/lib/payments/gates';
import { razorpayAdapter } from '@/lib/payments/razorpay';
import { requireUser } from '@/lib/server/authz';
import { getPaymentsHarnessStore } from '@/lib/server/payments-store';
import { computeServerApplicationTotalPaise, getRegistrationHarnessStore } from '@/lib/server/registration-store';
import { CheckoutView, type CheckoutLineItem } from '@/components/payments/CheckoutView';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const actor = await requireUser({ redirectToLogin: true });
  const { applicationId } = await params;

  const regStore = getRegistrationHarnessStore();
  const app = regStore.applications.find(
    (a) => a.id === applicationId && a.applicantProfileId === actor.id,
  );
  if (!app) {
    notFound();
  }

  const priceLookup = new Map(
    Object.values(PASSES).map((p) => [
      p.id,
      { publicPricePaise: p.publicPricePaise, institutionPricePaise: p.institutionPricePaise },
    ]),
  );

  const serverTotalPaise = computeServerApplicationTotalPaise({
    passTypeId: app.passTypeId,
    delegationMembers: app.delegationMembers,
    flowType: app.flowType,
    priceLookup,
  });

  const eligibleForInstRate =
    app.flowType === 'delegation' &&
    app.delegationMembers.filter((m) => m.memberStatus === 'accepted' || m.memberStatus === 'verified')
      .length >= 5;

  const lineItems: CheckoutLineItem[] =
    app.flowType === 'delegation' && app.delegationMembers.length > 0
      ? app.delegationMembers
          .filter((m) => m.memberStatus !== 'removed')
          .map((m) => {
            const p = PASSES[m.passTypeId];
            const unit = eligibleForInstRate ? p.institutionPricePaise : p.publicPricePaise;
            return {
              label: `${m.fullName} (${m.email})`,
              passTitle: p.publicName,
              quantity: 1,
              unitPaise: unit,
              lineTotalPaise: unit,
            };
          })
      : [
          {
            label: actor.fullName || actor.email,
            passTitle: PASSES[app.passTypeId].publicName,
            quantity: 1,
            unitPaise: serverTotalPaise,
            lineTotalPaise: serverTotalPaise,
          },
        ];

  const [gateEvaluation, payStore] = await Promise.all([
    getPaidLaunchGateState(),
    Promise.resolve(getPaymentsHarnessStore()),
  ]);

  const initialOrder =
    payStore.orders.find((o) => o.applicationId === applicationId && o.buyerProfileId === actor.id) ??
    null;

  return (
    <CheckoutView
      applicationId={app.id}
      applicantEmail={actor.email}
      applicantName={actor.fullName || actor.email}
      passTitle={PASSES[app.passTypeId].publicName}
      serverTotalPaise={serverTotalPaise}
      termsVersion={app.termsVersion}
      lineItems={lineItems}
      reservationExpiresAt={
        app.reservationExpiresAt ? formatIST(app.reservationExpiresAt, 'datetime') : null
      }
      gateEvaluation={gateEvaluation}
      runtimeMode={razorpayAdapter.getMode()}
      initialOrder={initialOrder}
    />
  );
}
