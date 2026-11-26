import Link from 'next/link';
import type { AppRole } from '@/lib/database.types';
import { ROUTE_ALLOWED_ROLES, hasAnyAllowedRole } from '@/lib/domain/roles';
import { cn } from '@/lib/utils/cn';

export function CapabilitySwitcher({
  roles,
  currentPath,
}: {
  roles: readonly AppRole[];
  currentPath: '/dashboard' | '/admin' | '/check-in' | '/judge';
}) {
  const links: Array<{ href: '/dashboard' | '/admin' | '/check-in' | '/judge'; label: string }> = [
    { href: '/dashboard', label: 'Participant Dashboard' },
  ];

  if (hasAnyAllowedRole(roles, ROUTE_ALLOWED_ROLES.admin)) {
    links.push({ href: '/admin', label: 'Admin Command Center' });
  }
  if (hasAnyAllowedRole(roles, ROUTE_ALLOWED_ROLES.checkin)) {
    links.push({ href: '/check-in', label: 'Check-In Scanner' });
  }
  if (hasAnyAllowedRole(roles, ROUTE_ALLOWED_ROLES.judge)) {
    links.push({ href: '/judge', label: 'Judging Desk' });
  }

  if (links.length <= 1) return null;

  return (
    <nav
      aria-label="Workspace switcher"
      className="mb-6 flex flex-wrap items-center gap-2 rounded-[4px] border border-gold-500/30 bg-obsidian-950 p-2"
    >
      <span className="px-2 font-mono text-[11px] text-gold-400 uppercase">Workspace:</span>
      {links.map((item) => {
        const active = currentPath === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-[44px] items-center rounded-[2px] border px-3 text-[13px] font-medium transition-colors',
              active
                ? 'border-emerald-400 bg-emerald-900/60 text-emerald-200'
                : 'border-obsidian-600 bg-obsidian-800 text-gold-300 hover:border-gold-500',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
