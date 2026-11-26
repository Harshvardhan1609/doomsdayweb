import type { ReactNode } from 'react';
import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES } from '@/lib/domain/roles';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.admin, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin',
  });

  return <AdminShell actor={actor}>{children}</AdminShell>;
}
