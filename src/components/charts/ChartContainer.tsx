'use client';

import React, { useState } from 'react';
import { Table, BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  legend?: React.ReactNode;
  children: React.ReactNode;
  tableView: React.ReactNode;
  className?: string;
}

export function ChartContainer({
  title,
  subtitle,
  legend,
  children,
  tableView,
  className = '',
}: ChartContainerProps) {
  const [showTable, setShowTable] = useState(false);

  return (
    <Card className={`flex flex-col ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          aria-pressed={showTable}
          title={showTable ? 'Tampilkan Grafik' : 'Tampilkan Tabel Data'}
        >
          {showTable ? (
            <>
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Grafik</span>
            </>
          ) : (
            <>
              <Table className="h-3.5 w-3.5" />
              <span>Tabel</span>
            </>
          )}
        </button>
      </div>

      {!showTable && legend && (
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          {legend}
        </div>
      )}

      {showTable ? (
        <div className="overflow-x-auto max-h-72 overflow-y-auto border border-border rounded-xl">
          {tableView}
        </div>
      ) : (
        <div className="w-full min-h-[260px]">{children}</div>
      )}
    </Card>
  );
}
