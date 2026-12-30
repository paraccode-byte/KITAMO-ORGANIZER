'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useKitamo } from '@/features/auth/KitamoContext';

export function SettingsSubNav() {
  const pathname = usePathname();
  const { hasPermission } = useKitamo();

  const tabs = [
    { label: 'General & Profile', href: '/settings', show: true },
    {
      label: 'Tampilan (Appearance)',
      href: '/settings/appearance',
      show: true,
    },
    {
      label: 'Pengguna Demo',
      href: '/settings/users',
      show: hasPermission('users.manage'),
    },
    {
      label: 'Role & Permissions',
      href: '/settings/permissions',
      show: hasPermission('users.manage'),
    },
    {
      label: 'Backup & Restore',
      href: '/settings/backup',
      show: hasPermission('settings.manage'),
    },
  ].filter((t) => t.show);

  return (
    <div className="flex flex-wrap gap-2 border-b border-border pb-3 mb-5">
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
