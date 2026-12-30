'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { label: 'Overview & Profit', href: '/finance' },
  { label: 'Pembayaran Klien', href: '/finance/payments' },
  { label: 'Pengeluaran', href: '/finance/expenses' },
  { label: 'Laporan Keuangan', href: '/reports' },
];

export function FinanceSubNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-2 border-b border-border pb-3 mb-5">
      {TABS.map((t) => {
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
