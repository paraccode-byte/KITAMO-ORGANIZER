import React from 'react';
import { Card } from '@/components/ui/Card';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  tone?: 'default' | 'good' | 'warning' | 'critical' | 'sage';
}

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  tone = 'default',
}: StatCardProps) {
  const toneStyles = {
    default: 'bg-cream text-foreground dark:bg-muted',
    sage: 'bg-primary/15 text-primary',
    good: 'bg-status-good/15 text-status-good',
    warning: 'bg-status-warning/20 text-amber-700 dark:text-amber-300',
    critical: 'bg-status-critical/15 text-status-critical',
  };

  return (
    <Card className="p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground leading-snug">
          {label}
        </span>
        <div className={`p-2 rounded-xl shrink-0 ${toneStyles[tone]}`}>
          {icon}
        </div>
      </div>
      <div>
        <div className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {subtitle}
          </p>
        )}
      </div>
    </Card>
  );
}
