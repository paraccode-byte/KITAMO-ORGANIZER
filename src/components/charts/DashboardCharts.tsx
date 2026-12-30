'use client';

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { ChartContainer } from './ChartContainer';
import { formatCompactRupiah, formatRupiah } from '@/utils/format';

export interface MonthlyChartDatum {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  profit: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    dataKey: string;
  }>;
  label?: string;
}

function FinanceTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-lg text-xs">
      <div className="font-semibold text-foreground mb-1.5">{label}</div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2 text-muted-foreground">
              <span
                className="inline-block h-0.5 w-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </div>
            <span className="font-semibold text-foreground tabular-nums">
              {formatRupiah(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyCashflowChart({ data }: { data: MonthlyChartDatum[] }) {
  return (
    <ChartContainer
      title="Pemasukan & Pengeluaran Bulanan"
      subtitle="Arus kas masuk (pembayaran klien) vs pengeluaran aktual"
      legend={
        <>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-xs inline-block"
              style={{ backgroundColor: 'var(--series-1)' }}
            />
            Pemasukan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-xs inline-block"
              style={{ backgroundColor: 'var(--series-2)' }}
            />
            Pengeluaran
          </span>
        </>
      }
      tableView={
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Bulan</th>
              <th className="px-3 py-2 font-medium text-right">Pemasukan</th>
              <th className="px-3 py-2 font-medium text-right">Pengeluaran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr key={row.monthKey}>
                <td className="px-3 py-2 font-medium text-foreground">
                  {row.label}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {formatRupiah(row.income)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {formatRupiah(row.expense)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 12, left: 0, bottom: 8 }}
            barGap={2}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--chart-grid)"
              strokeWidth={1}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--chart-axis)' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatCompactRupiah(v).replace('Rp ', '')}
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={54}
            />
            <Tooltip content={<FinanceTooltip />} cursor={{ fill: 'var(--bg-muted)', opacity: 0.5 }} />
            <Bar
              dataKey="income"
              name="Pemasukan"
              fill="var(--series-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
            <Bar
              dataKey="expense"
              name="Pengeluaran"
              fill="var(--series-2)"
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartContainer>
  );
}

export function MonthlyProfitLineChart({ data }: { data: MonthlyChartDatum[] }) {
  return (
    <ChartContainer
      title="Tren Keuntungan Bulanan"
      subtitle="Selisih pemasukan diterima dikurangi pengeluaran aktual"
      tableView={
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Bulan</th>
              <th className="px-3 py-2 font-medium text-right">Profit Aktual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr key={row.monthKey}>
                <td className="px-3 py-2 font-medium text-foreground">
                  {row.label}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {formatRupiah(row.profit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--chart-grid)"
              strokeWidth={1}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--chart-axis)' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatCompactRupiah(v).replace('Rp ', '')}
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <ReferenceLine
              y={0}
              stroke="var(--text-secondary)"
              strokeDasharray="6 4"
              strokeWidth={1.5}
            />
            <Tooltip content={<FinanceTooltip />} />
            <Line
              type="monotone"
              dataKey="profit"
              name="Profit Aktual"
              stroke="var(--series-3)"
              strokeWidth={2}
              dot={{
                r: 4,
                fill: 'var(--series-3)',
                stroke: 'var(--bg-surface)',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 6,
                fill: 'var(--series-3)',
                stroke: 'var(--bg-surface)',
                strokeWidth: 2,
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartContainer>
  );
}

export function CategoryBreakdownChart({
  data,
}: {
  data: { category: string; count: number; contractTotal: number }[];
}) {
  return (
    <ChartContainer
      title="Distribusi Kategori Event"
      subtitle="Jumlah event aktif per kategori (diurutkan terbanyak)"
      tableView={
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Kategori</th>
              <th className="px-3 py-2 font-medium text-right">Jumlah</th>
              <th className="px-3 py-2 font-medium text-right">Nilai Kontrak</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr key={row.category}>
                <td className="px-3 py-2 font-medium text-foreground">
                  {row.category}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {row.count}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {formatRupiah(row.contractTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 6, right: 24, left: 8, bottom: 6 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--chart-grid)"
              strokeWidth={1}
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--chart-axis)' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="category"
              width={118}
              tick={{ fill: 'var(--text-primary)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'var(--bg-muted)', opacity: 0.5 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as {
                  category: string;
                  count: number;
                  contractTotal: number;
                };
                return (
                  <div className="rounded-xl border border-border bg-surface px-3 py-2 shadow-lg text-xs">
                    <div className="font-semibold text-foreground">
                      {d.category}
                    </div>
                    <div className="text-muted-foreground mt-1">
                      Jumlah Event:{' '}
                      <span className="font-semibold text-foreground">
                        {d.count}
                      </span>
                    </div>
                    <div className="text-muted-foreground">
                      Total Kontrak:{' '}
                      <span className="font-semibold text-foreground">
                        {formatRupiah(d.contractTotal)}
                      </span>
                    </div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="count"
              name="Jumlah Event"
              fill="var(--series-1)"
              radius={[0, 4, 4, 0]}
              barSize={18}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartContainer>
  );
}

const STATUS_COLOR_MAP: Record<string, string> = {
  Lunas: 'var(--series-6)',
  Dicicil: 'var(--series-1)',
  'Baru DP': 'var(--series-4)',
  'Belum Bayar': 'var(--series-8)',
  'Kelebihan Bayar': 'var(--series-3)',
};

export function PaymentStatusChart({
  data,
}: {
  data: { status: string; count: number; amount: number }[];
}) {
  const nonZero = useMemo(() => data.filter((d) => d.count > 0), [data]);
  const totalEvents = useMemo(
    () => nonZero.reduce((s, d) => s + d.count, 0),
    [nonZero]
  );

  return (
    <ChartContainer
      title="Status Pembayaran Klien"
      subtitle="Proporsi & jumlah event berdasarkan status pelunasan kontrak"
      legend={
        <>
          {nonZero.map((d) => (
            <span key={d.status} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs inline-block"
                style={{
                  backgroundColor: STATUS_COLOR_MAP[d.status] ?? 'var(--series-1)',
                }}
              />
              {d.status} ({d.count})
            </span>
          ))}
        </>
      }
      tableView={
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium text-right">Event</th>
              <th className="px-3 py-2 font-medium text-right">Diterima</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr key={row.status}>
                <td className="px-3 py-2 font-medium text-foreground">
                  {row.status}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {row.count}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-foreground">
                  {formatRupiah(row.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="space-y-5 pt-2">
        {/* Tall segmented bar (28px height, 2px surface gap, 4px corners) */}
        <div>
          <div className="flex w-full h-7 rounded-md overflow-hidden gap-[2px] bg-surface">
            {nonZero.map((d) => {
              const pct = totalEvents > 0 ? (d.count / totalEvents) * 100 : 0;
              const bg = STATUS_COLOR_MAP[d.status] ?? 'var(--series-1)';
              const isDarkText = d.status === 'Baru DP';
              return (
                <div
                  key={d.status}
                  style={{ width: `${pct}%`, backgroundColor: bg }}
                  className={`h-full rounded-[4px] flex items-center px-2 text-xs font-semibold transition-opacity hover:opacity-90 ${
                    isDarkText ? 'text-[#0b0b0b]' : 'text-white'
                  }`}
                  title={`${d.status}: ${d.count} event (${Math.round(pct)}%) — ${formatRupiah(d.amount)}`}
                >
                  {pct >= 14 ? `${Math.round(pct)}%` : ''}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground mt-2">
            Total {totalEvents} event aktif terhitung dalam piutang & pelunasan.
          </p>
        </div>

        {/* Ranked horizontal comparison */}
        <div className="h-[175px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={nonZero}
              margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                horizontal={false}
                stroke="var(--chart-grid)"
                strokeWidth={1}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                axisLine={{ stroke: 'var(--chart-axis)' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="status"
                width={100}
                tick={{ fill: 'var(--text-primary)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--bg-muted)', opacity: 0.5 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as {
                    status: string;
                    count: number;
                    amount: number;
                  };
                  return (
                    <div className="rounded-xl border border-border bg-surface px-3 py-2 shadow-lg text-xs">
                      <div className="font-semibold text-foreground">
                        {d.status}
                      </div>
                      <div className="text-muted-foreground mt-1">
                        Jumlah Event:{' '}
                        <span className="font-semibold text-foreground">
                          {d.count}
                        </span>
                      </div>
                      <div className="text-muted-foreground">
                        Pembayaran Masuk:{' '}
                        <span className="font-semibold text-foreground">
                          {formatRupiah(d.amount)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={16}>
                {nonZero.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLOR_MAP[entry.status] ?? 'var(--series-1)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </ChartContainer>
  );
}
