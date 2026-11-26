import type { ReactNode } from 'react';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { WorldCanvasHost } from '@/components/world/WorldCanvasHost';

export default async function PublicRoutesLayout({ children }: { children: ReactNode }) {
  const flags = await getActiveFeatureFlags();

  return (
    <>
      <WorldCanvasHost immersiveEnabled={flags.immersive_enabled} />
      <div className="relative z-10">{children}</div>
    </>
  );
}
