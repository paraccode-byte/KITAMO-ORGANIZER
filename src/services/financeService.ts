import type {
  ClientPayment,
  CrewAssignment,
  CrewPayment,
  Event,
  EventVendor,
  Expense,
  KitamoDatabase,
  VendorPayment,
} from '@/types';
import { formatMonthLabel, getMonthKey } from '@/utils/date';

export type ClientPaymentStatusLabel =
  | 'Belum Bayar'
  | 'Baru DP'
  | 'Dicicil'
  | 'Lunas'
  | 'Kelebihan Bayar';

export type VendorPaymentStatusLabel =
  | 'Belum Dibayar'
  | 'Baru DP'
  | 'Dicicil'
  | 'Lunas';

export interface EventFinanceSummary {
  contractPrice: number;
  totalClientPaid: number;
  remainingReceivable: number;
  overpayment: number;
  paymentStatus: ClientPaymentStatusLabel;
  estimatedVendorCost: number;
  estimatedCrewHonor: number;
  estimatedCost: number;
  estimatedProfit: number;
  actualVendorPaid: number;
  actualCrewPaid: number;
  directExpenses: number;
  actualExpenses: number;
  actualProfit: number;
}

export function isActiveRecord<T extends { deletedAt?: string }>(item: T): boolean {
  return !item.deletedAt;
}

export function getClientPaymentStatus(
  contractPrice: number,
  totalPaid: number,
  activePaymentCount: number
): ClientPaymentStatusLabel {
  if (totalPaid <= 0) return 'Belum Bayar';
  if (totalPaid > contractPrice && contractPrice > 0) return 'Kelebihan Bayar';
  if (totalPaid >= contractPrice && contractPrice > 0) return 'Lunas';
  if (activePaymentCount <= 1) return 'Baru DP';
  return 'Dicicil';
}

export function getVendorPaymentStatus(
  costPrice: number,
  totalPaid: number,
  activePaymentCount: number
): VendorPaymentStatusLabel {
  if (costPrice <= 0) return totalPaid > 0 ? 'Lunas' : 'Lunas';
  if (totalPaid <= 0) return 'Belum Dibayar';
  if (totalPaid >= costPrice) return 'Lunas';
  if (activePaymentCount <= 1) return 'Baru DP';
  return 'Dicicil';
}

export function calculateEventFinance(
  event: Event,
  clientPayments: ClientPayment[],
  expenses: Expense[],
  eventVendors: EventVendor[],
  vendorPayments: VendorPayment[],
  crewAssignments: CrewAssignment[],
  crewPayments: CrewPayment[]
): EventFinanceSummary {
  const activeClientPayments = clientPayments.filter(
    (p) => !p.deletedAt && p.status === 'active' && p.eventId === event.id
  );
  const totalClientPaid = activeClientPayments.reduce((sum, p) => sum + p.amount, 0);

  const isCancelled = event.status === 'Dibatalkan';
  const contractPrice = event.contractPrice;
  const remainingReceivable = isCancelled
    ? 0
    : Math.max(0, contractPrice - totalClientPaid);
  const overpayment = isCancelled
    ? 0
    : Math.max(0, totalClientPaid - contractPrice);

  const paymentStatus = getClientPaymentStatus(
    contractPrice,
    totalClientPaid,
    activeClientPayments.length
  );

  const activeVendors = eventVendors.filter(
    (ev) => !ev.deletedAt && ev.eventId === event.id && ev.usageType !== 'Exclude'
  );
  const estimatedVendorCost = activeVendors.reduce((sum, ev) => sum + ev.costPrice, 0);

  const activeCrew = crewAssignments.filter(
    (ca) => !ca.deletedAt && ca.eventId === event.id
  );
  const estimatedCrewHonor = activeCrew.reduce((sum, ca) => sum + ca.honor, 0);

  const breakdownCost = estimatedVendorCost + estimatedCrewHonor;
  const estimatedCost = breakdownCost > 0 ? breakdownCost : event.budget;
  const estimatedProfit = isCancelled ? 0 : contractPrice - estimatedCost;

  // Actual outflow: avoid double counting between Expense & VendorPayment / CrewPayment
  const activeExpenses = expenses.filter(
    (ex) => !ex.deletedAt && ex.eventId === event.id
  );
  const linkedVendorPaymentIds = new Set(
    activeExpenses
      .filter((ex) => ex.linkedSourceType === 'vendor_payment' && ex.linkedSourceId)
      .map((ex) => ex.linkedSourceId as string)
  );
  const linkedCrewPaymentIds = new Set(
    activeExpenses
      .filter((ex) => ex.linkedSourceType === 'crew_payment' && ex.linkedSourceId)
      .map((ex) => ex.linkedSourceId as string)
  );

  const activeVendorPayments = vendorPayments.filter(
    (vp) => !vp.deletedAt && vp.status === 'active' && vp.eventId === event.id
  );
  const activeCrewPayments = crewPayments.filter(
    (cp) => !cp.deletedAt && cp.status === 'active' && cp.eventId === event.id
  );

  const actualVendorPaid = activeVendorPayments.reduce((sum, vp) => sum + vp.amount, 0);
  const actualCrewPaid = activeCrewPayments.reduce((sum, cp) => sum + cp.amount, 0);
  const directExpenses = activeExpenses.reduce((sum, ex) => sum + ex.amount, 0);

  const unlinkedVendorPaid = activeVendorPayments
    .filter((vp) => !linkedVendorPaymentIds.has(vp.id))
    .reduce((sum, vp) => sum + vp.amount, 0);
  const unlinkedCrewPaid = activeCrewPayments
    .filter((cp) => !linkedCrewPaymentIds.has(cp.id))
    .reduce((sum, cp) => sum + cp.amount, 0);

  const actualExpenses = directExpenses + unlinkedVendorPaid + unlinkedCrewPaid;
  const actualProfit = isCancelled ? 0 : totalClientPaid - actualExpenses;

  return {
    contractPrice,
    totalClientPaid,
    remainingReceivable,
    overpayment,
    paymentStatus,
    estimatedVendorCost,
    estimatedCrewHonor,
    estimatedCost,
    estimatedProfit,
    actualVendorPaid,
    actualCrewPaid,
    directExpenses,
    actualExpenses,
    actualProfit,
  };
}

export interface GlobalFinanceOverview {
  totalIncome: number;
  totalExpenses: number;
  actualProfit: number;
  estimatedProfit: number;
  totalReceivables: number;
  totalUnpaidVendors: number;
  totalUnpaidCrewHonor: number;
  monthlySeries: {
    monthKey: string;
    label: string;
    income: number;
    expense: number;
    profit: number;
  }[];
  paymentStatusBreakdown: {
    status: ClientPaymentStatusLabel;
    count: number;
    amount: number;
  }[];
  categoryBreakdown: {
    category: string;
    count: number;
    contractTotal: number;
  }[];
}

export function calculateGlobalFinance(db: KitamoDatabase): GlobalFinanceOverview {
  const activeEvents = db.events.filter((e) => !e.deletedAt);
  const nonCancelledEvents = activeEvents.filter((e) => e.status !== 'Dibatalkan');
  const activeEventIds = new Set(nonCancelledEvents.map((e) => e.id));

  const activeClientPayments = db.clientPayments.filter(
    (p) => !p.deletedAt && p.status === 'active' && activeEventIds.has(p.eventId)
  );
  const activeExpenses = db.expenses.filter((ex) => !ex.deletedAt);
  const activeVendorPayments = db.vendorPayments.filter(
    (vp) => !vp.deletedAt && vp.status === 'active'
  );
  const activeCrewPayments = db.crewPayments.filter(
    (cp) => !cp.deletedAt && cp.status === 'active'
  );

  const linkedVpIds = new Set(
    activeExpenses
      .filter((ex) => ex.linkedSourceType === 'vendor_payment' && ex.linkedSourceId)
      .map((ex) => ex.linkedSourceId as string)
  );
  const linkedCpIds = new Set(
    activeExpenses
      .filter((ex) => ex.linkedSourceType === 'crew_payment' && ex.linkedSourceId)
      .map((ex) => ex.linkedSourceId as string)
  );

  const unlinkedVp = activeVendorPayments.filter((vp) => !linkedVpIds.has(vp.id));
  const unlinkedCp = activeCrewPayments.filter((cp) => !linkedCpIds.has(cp.id));

  const totalIncome = activeClientPayments.reduce((s, p) => s + p.amount, 0);
  const totalExpenses =
    activeExpenses.reduce((s, e) => s + e.amount, 0) +
    unlinkedVp.reduce((s, v) => s + v.amount, 0) +
    unlinkedCp.reduce((s, c) => s + c.amount, 0);

  const actualProfit = totalIncome - totalExpenses;

  let estimatedProfit = 0;
  let totalReceivables = 0;

  const statusMap = new Map<ClientPaymentStatusLabel, { count: number; amount: number }>([
    ['Belum Bayar', { count: 0, amount: 0 }],
    ['Baru DP', { count: 0, amount: 0 }],
    ['Dicicil', { count: 0, amount: 0 }],
    ['Lunas', { count: 0, amount: 0 }],
    ['Kelebihan Bayar', { count: 0, amount: 0 }],
  ]);

  for (const ev of nonCancelledEvents) {
    const summary = calculateEventFinance(
      ev,
      db.clientPayments,
      db.expenses,
      db.eventVendors,
      db.vendorPayments,
      db.crewAssignments,
      db.crewPayments
    );
    estimatedProfit += summary.estimatedProfit;
    totalReceivables += summary.remainingReceivable;

    const entry = statusMap.get(summary.paymentStatus)!;
    entry.count += 1;
    entry.amount += summary.totalClientPaid;
  }

  // Unpaid vendor balance
  let totalUnpaidVendors = 0;
  for (const evVendor of db.eventVendors) {
    if (evVendor.deletedAt || evVendor.usageType === 'Exclude') continue;
    if (!activeEventIds.has(evVendor.eventId)) continue;
    const paid = activeVendorPayments
      .filter((vp) => vp.eventVendorId === evVendor.id)
      .reduce((s, vp) => s + vp.amount, 0);
    totalUnpaidVendors += Math.max(0, evVendor.costPrice - paid);
  }

  // Unpaid crew honor
  let totalUnpaidCrewHonor = 0;
  for (const ca of db.crewAssignments) {
    if (ca.deletedAt || !activeEventIds.has(ca.eventId)) continue;
    const paid = activeCrewPayments
      .filter((cp) => cp.crewAssignmentId === ca.id)
      .reduce((s, cp) => s + cp.amount, 0);
    totalUnpaidCrewHonor += Math.max(0, ca.honor - paid);
  }

  // Monthly aggregation
  const monthMap = new Map<string, { income: number; expense: number }>();
  const ensureMonth = (key: string) => {
    if (!monthMap.has(key)) monthMap.set(key, { income: 0, expense: 0 });
    return monthMap.get(key)!;
  };

  for (const p of activeClientPayments) {
    ensureMonth(getMonthKey(p.paymentDate)).income += p.amount;
  }
  for (const ex of activeExpenses) {
    ensureMonth(getMonthKey(ex.date)).expense += ex.amount;
  }
  for (const vp of unlinkedVp) {
    ensureMonth(getMonthKey(vp.paymentDate)).expense += vp.amount;
  }
  for (const cp of unlinkedCp) {
    ensureMonth(getMonthKey(cp.paymentDate)).expense += cp.amount;
  }

  const monthlySeries = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, val]) => ({
      monthKey,
      label: formatMonthLabel(monthKey),
      income: val.income,
      expense: val.expense,
      profit: val.income - val.expense,
    }));

  // Category breakdown
  const catMap = new Map<string, { count: number; contractTotal: number }>();
  for (const ev of nonCancelledEvents) {
    const existing = catMap.get(ev.category) ?? { count: 0, contractTotal: 0 };
    existing.count += 1;
    existing.contractTotal += ev.contractPrice;
    catMap.set(ev.category, existing);
  }
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.count - a.count);

  const paymentStatusBreakdown = Array.from(statusMap.entries()).map(
    ([status, val]) => ({
      status,
      count: val.count,
      amount: val.amount,
    })
  );

  return {
    totalIncome,
    totalExpenses,
    actualProfit,
    estimatedProfit,
    totalReceivables,
    totalUnpaidVendors,
    totalUnpaidCrewHonor,
    monthlySeries,
    paymentStatusBreakdown,
    categoryBreakdown,
  };
}
