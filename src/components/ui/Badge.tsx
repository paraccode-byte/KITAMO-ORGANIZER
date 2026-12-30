import React from 'react';
import type { EventPriority, EventStatus } from '@/types';

interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | 'default'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'neutral'
    | 'sage';
  size?: 'sm' | 'md';
  className?: string;
}

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}: BadgeProps) {
  const base =
    'inline-flex items-center font-medium rounded-full tracking-wide';

  const variants = {
    default: 'bg-muted text-foreground',
    sage: 'bg-primary/15 text-primary dark:bg-primary/25',
    success:
      'bg-status-good/15 text-status-good dark:bg-status-good/25 dark:text-emerald-400',
    warning:
      'bg-status-warning/20 text-amber-800 dark:bg-status-warning/25 dark:text-amber-300',
    danger:
      'bg-status-critical/15 text-status-critical dark:bg-status-critical/25 dark:text-rose-400',
    info: 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/25 dark:text-sky-300',
    neutral: 'bg-muted text-muted-foreground',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
  };

  return (
    <span className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  switch (status) {
    case 'Inquiry':
      return <Badge variant="neutral">Inquiry</Badge>;
    case 'Deal':
      return <Badge variant="info">Deal</Badge>;
    case 'Persiapan':
      return <Badge variant="warning">Persiapan</Badge>;
    case 'Berlangsung':
      return <Badge variant="sage">Berlangsung</Badge>;
    case 'Selesai':
      return <Badge variant="success">Selesai</Badge>;
    case 'Dibatalkan':
      return <Badge variant="danger">Dibatalkan</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function EventPriorityBadge({ priority }: { priority: EventPriority }) {
  switch (priority) {
    case 'High':
      return <Badge variant="danger">High</Badge>;
    case 'Medium':
      return <Badge variant="warning">Medium</Badge>;
    case 'Low':
      return <Badge variant="neutral">Low</Badge>;
    default:
      return <Badge variant="neutral">{priority}</Badge>;
  }
}

export function PaymentStatusBadge({
  status,
}: {
  status:
    | 'Belum Bayar'
    | 'Baru DP'
    | 'Dicicil'
    | 'Lunas'
    | 'Kelebihan Bayar'
    | 'Belum Dibayar';
}) {
  switch (status) {
    case 'Lunas':
      return <Badge variant="success">Lunas</Badge>;
    case 'Dicicil':
      return <Badge variant="info">Dicicil</Badge>;
    case 'Baru DP':
      return <Badge variant="warning">Baru DP</Badge>;
    case 'Belum Bayar':
    case 'Belum Dibayar':
      return <Badge variant="danger">Belum Dibayar</Badge>;
    case 'Kelebihan Bayar':
      return <Badge variant="sage">Kelebihan Bayar</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}
