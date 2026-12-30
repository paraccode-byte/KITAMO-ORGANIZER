'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const CREW_TABS = [
  { label: 'Master Crew', href: '/crew' },
  { label: 'Jadwal & Deteksi Bentrok', href: '/crew/schedule' },
  { label: 'Absensi Crew', href: '/crew/attendance' },
];

export function CrewSubNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-2 border-b border-border pb-3 mb-5">
      {CREW_TABS.map((t) => {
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
