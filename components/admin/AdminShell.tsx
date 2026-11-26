import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  Award,
  Banknote,
  ClipboardList,
  FileEdit,
  Flag,
  LayoutDashboard,
  ScrollText,
  Settings,
  Shield,
  ShieldAlert,
  Store,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AuthenticatedActor } from '@/lib/domain/types';
import { getAllowedAdminModules, type AdminModuleKey } from '@/lib/domain/roles';
import { StatusPill } from '@/components/ui';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';

const NAV_META: Record<
  AdminModuleKey,
  { href: string; label: string; icon: typeof LayoutDashboard }
> = {
  overview: { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  registrations: { href: '/admin/registrations', label: 'Registrations', icon: ClipboardList },
  finance: { href: '/admin/finance', label: 'Finance & Refunds', icon: Banknote },
  volunteers: { href: '/admin/volunteers', label: 'Doom Army Ops', icon: Shield },
  marketplace: { href: '/admin/marketplace', label: 'Marketplace Bays', icon: Store },
  sponsors: { href: '/admin/sponsors', label: 'Sponsors CRM', icon: Award },
  competition: { href: '/admin/competition', label: 'Competition & Story', icon: Trophy },
  welfare: { href: '/admin/welfare', label: 'Welfare Register', icon: ShieldAlert },
  users: { href: '/admin/users', label: 'Users & roles', icon: Users },
  cms: { href: '/admin/cms', label: 'CMS & Pricing', icon: FileEdit },
  interest: { href: '/admin/interest', label: 'Interest List', icon: UserPlus },
  flags: { href: '/admin/flags', label: 'Feature flags', icon: Flag },
  audit: { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
  edition: { href: '/admin/edition', label: 'Edition settings', icon: Settings },
};

export function AdminShell({
  actor,
  children,
}: {
  actor: AuthenticatedActor;
  children: ReactNode;
}) {
  const allowedModules = getAllowedAdminModules(actor.roles);

  return (
    <div className="protocol-container py-8">
      <CapabilitySwitcher roles={actor.roles} currentPath="/admin" />

      <div className="grid gap-8 lg:grid-cols-12">
        <aside
          aria-label="Admin sidebar navigation"
          className="space-y-4 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4 lg:col-span-3"
        >
          <div className="space-y-2 border-b border-obsidian-600 pb-4">
            <StatusPill tone="success">MFA AAL2 VERIFIED</StatusPill>
            <p className="type-small font-semibold text-white">{actor.fullName || actor.email}</p>
            <p className="font-mono text-[11px] text-gold-400">
              Roles: {actor.roles.join(', ')}
            </p>
          </div>

          <nav className="flex flex-col gap-1">
            {allowedModules.map((key) => {
              const item = NAV_META[key];
              const Icon = item.icon;
              return (
                <Link
                  key={key}
                  href={item.href}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-[2px] border border-transparent px-3 text-[14px] font-medium text-gold-300 hover:border-obsidian-600 hover:bg-obsidian-800 hover:text-emerald-200"
                >
                  <Icon className="h-4 w-4 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0 lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}
