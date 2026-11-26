import { notFound } from 'next/navigation';
import { DevKitShowcase } from '@/components/ui/DevKitShowcase';
import { getServerNowMs } from '@/lib/config/time';

export const dynamic = 'force-dynamic';

export default function DevKitPage() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEV_KIT !== 'true') {
    notFound();
  }

  return <DevKitShowcase initialNowMs={getServerNowMs()} />;
}
