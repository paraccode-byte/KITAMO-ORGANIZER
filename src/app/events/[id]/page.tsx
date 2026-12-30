'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Edit3,
  Pin,
  ExternalLink,
  Plus,
  Trash2,
  AlertTriangle,
  Wallet,
  Store,
  UserCheck,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Badge,
  EventPriorityBadge,
  EventStatusBadge,
  PaymentStatusBadge,
} from '@/components/ui/Badge';
import { useKitamo } from '@/features/auth/KitamoContext';
import {
  ATTENDANCE_STATUSES,
  CREW_ROLES,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  PAYMENT_TYPES,
  VENDOR_USAGE_TYPES,
} from '@/config/constants';
import {
  calculateEventFinance,
  getVendorPaymentStatus,
} from '@/services/financeService';
import {
  detectAllCrewConflicts,
  detectCandidateConflicts,
} from '@/services/crewConflictService';
import { formatDateID, formatPercent, formatRupiah } from '@/utils/format';
import type {
  AttendanceStatus,
  CrewRole,
  ExpenseCategory,
  PaymentMethod,
  PaymentType,
  VendorUsageType,
} from '@/types';

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    db,
    hasPermission,
    togglePinEvent,
    addClientPayment,
    cancelClientPayment,
    addExpense,
    assignVendorToEvent,
    removeEventVendor,
    addVendorPayment,
    assignCrewToEvent,
    removeCrewAssignment,
    addCrewPayment,
    recordAttendance,
    createCrew,
  } = useKitamo();

  const event = db.events.find((e) => e.id === params.id && !e.deletedAt);
  const client = event
    ? db.clients.find((c) => c.id === event.clientId)
    : undefined;

  const [activeTab, setActiveTab] = useState<
    'overview' | 'finance' | 'vendors' | 'crew'
  >('overview');

  // Client Payment Modal
  const [cpOpen, setCpOpen] = useState(false);
  const [cpAmount, setCpAmount] = useState('');
  const [cpDate, setCpDate] = useState('2026-12-30');
  const [cpType, setCpType] = useState<PaymentType>('DP');
  const [cpMethod, setCpMethod] = useState<PaymentMethod>('Transfer Bank');
  const [cpRef, setCpRef] = useState('');
  const [cpNotes, setCpNotes] = useState('');

  // Expense Modal
  const [expOpen, setExpOpen] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] =
    useState<ExpenseCategory>('Operasional');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState('2026-12-30');
  const [expRecipient, setExpRecipient] = useState('');
  const [expMethod, setExpMethod] = useState<PaymentMethod>('Transfer Bank');
  const [expNotes, setExpNotes] = useState('');

  // Assign Vendor Modal
  const [avOpen, setAvOpen] = useState(false);
  const [avVendorId, setAvVendorId] = useState(
    db.vendors.find((v) => !v.deletedAt && v.isActive)?.id ?? ''
  );
  const [avUsage, setAvUsage] = useState<VendorUsageType>('Include');
  const [avCost, setAvCost] = useState('10000000');
  const [avSell, setAvSell] = useState('14000000');
  const [avNotes, setAvNotes] = useState('');

  // Pay Vendor Modal
  const [vpTargetId, setVpTargetId] = useState<string | null>(null);
  const [vpAmount, setVpAmount] = useState('');
  const [vpDate, setVpDate] = useState('2026-12-30');
  const [vpType, setVpType] = useState<PaymentType>('DP');
  const [vpMethod, setVpMethod] = useState<PaymentMethod>('Transfer Bank');
  const [vpRef, setVpRef] = useState('');

  // Assign Crew Modal
  const [acOpen, setAcOpen] = useState(false);
  const [acCrewId, setAcCrewId] = useState(
    db.crew.find((c) => !c.deletedAt && c.isActive)?.id ?? ''
  );
  const [acRole, setAcRole] = useState<CrewRole>('Wedding Organizer');
  const [acDate, setAcDate] = useState(event?.eventDate ?? '2026-12-30');
  const [acStart, setAcStart] = useState(event?.startTime ?? '08:00');
  const [acEnd, setAcEnd] = useState(event?.endTime ?? '16:00');
  const [acHonor, setAcHonor] = useState('800000');
  const [acNotes, setAcNotes] = useState('');

  // Quick Add Crew inside modal
  const [quickCrewMode, setQuickCrewMode] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcRole, setQcRole] = useState<CrewRole>('Runner');

  // Pay Crew Modal
  const [crpTargetId, setCrpTargetId] = useState<string | null>(null);
  const [crpAmount, setCrpAmount] = useState('');
  const [crpDate, setCrpDate] = useState('2026-12-30');
  const [crpMethod, setCrpMethod] = useState<PaymentMethod>('Transfer Bank');

  // Attendance Modal
  const [attTargetId, setAttTargetId] = useState<string | null>(null);
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('Hadir');
  const [attIn, setAttIn] = useState('08:00');
  const [attOut, setAttOut] = useState('16:00');
  const [attNotes, setAttNotes] = useState('');

  const finance = useMemo(() => {
    if (!event) return null;
    return calculateEventFinance(
      event,
      db.clientPayments,
      db.expenses,
      db.eventVendors,
      db.vendorPayments,
      db.crewAssignments,
      db.crewPayments
    );
  }, [event, db]);

  const eventClientPayments = useMemo(
    () =>
      db.clientPayments
        .filter((p) => !p.deletedAt && p.eventId === params.id)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [db.clientPayments, params.id]
  );

  const eventExpenses = useMemo(
    () =>
      db.expenses
        .filter((ex) => !ex.deletedAt && ex.eventId === params.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.expenses, params.id]
  );

  const eventVendors = useMemo(
    () =>
      db.eventVendors.filter(
        (ev) => !ev.deletedAt && ev.eventId === params.id
      ),
    [db.eventVendors, params.id]
  );

  const eventCrew = useMemo(
    () =>
      db.crewAssignments.filter(
        (ca) => !ca.deletedAt && ca.eventId === params.id
      ),
    [db.crewAssignments, params.id]
  );

  const eventConflicts = useMemo(() => {
    const all = detectAllCrewConflicts(db.crewAssignments, db.events, db.crew);
    return all.filter(
      (c) => c.eventAId === params.id || c.eventBId === params.id
    );
  }, [db.crewAssignments, db.events, db.crew, params.id]);

  const candidateConflicts = useMemo(() => {
    if (!event || !acOpen || !acCrewId || !acDate || !acStart || !acEnd)
      return [];
    return detectCandidateConflicts(
      {
        crewId: acCrewId,
        eventId: event.id,
        date: acDate,
        startTime: acStart,
        endTime: acEnd,
      },
      db.crewAssignments,
      db.events,
      db.crew
    );
  }, [event, acOpen, acCrewId, acDate, acStart, acEnd, db]);

  if (!event || !finance) {
    return (
      <AppShell
        title="Event Tidak Ditemukan"
        breadcrumbs={[
          { label: 'Manajemen Event', href: '/events' },
          { label: 'Tidak Ditemukan' },
        ]}
      >
        <EmptyState
          title="Event tidak ditemukan"
          description="Data event tidak tersedia atau telah dipindahkan ke Trash."
          actionLabel="Kembali ke Daftar Event"
          onAction={() => router.push('/events')}
        />
      </AppShell>
    );
  }

  const handleSaveClientPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(cpAmount);
    if (!amt || amt <= 0) {
      toast.error('Nominal pembayaran harus lebih besar dari nol.');
      return;
    }
    addClientPayment({
      eventId: event.id,
      clientId: event.clientId,
      paymentDate: cpDate,
      amount: amt,
      method: cpMethod,
      paymentType: cpType,
      reference: cpRef.trim() || `TRF-${Date.now().toString().slice(-6)}`,
      notes: cpNotes.trim() || undefined,
    });
    setCpOpen(false);
    setCpAmount('');
    setCpRef('');
    setCpNotes('');
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !expRecipient.trim()) {
      toast.error('Nama pengeluaran dan penerima wajib diisi.');
      return;
    }
    if (Number.isNaN(amt) || amt <= 0) {
      toast.error('Nominal pengeluaran harus lebih besar dari nol.');
      return;
    }
    addExpense({
      date: expDate,
      title: expTitle.trim(),
      category: expCategory,
      amount: amt,
      eventId: event.id,
      recipient: expRecipient.trim(),
      method: expMethod,
      notes: expNotes.trim() || undefined,
    });
    setExpOpen(false);
    setExpTitle('');
    setExpAmount('');
    setExpRecipient('');
    setExpNotes('');
  };

  const handleAssignVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!avVendorId) {
      toast.error('Pilih vendor terlebih dahulu.');
      return;
    }
    const cost = Number(avCost);
    const sell = Number(avSell);
    if (cost < 0 || sell < 0) {
      toast.error('Harga modal dan harga jual tidak boleh negatif.');
      return;
    }
    assignVendorToEvent({
      eventId: event.id,
      vendorId: avVendorId,
      usageType: avUsage,
      costPrice: cost,
      sellPrice: sell,
      notes: avNotes.trim() || undefined,
    });
    setAvOpen(false);
    setAvNotes('');
  };

  const handleSaveVendorPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const evVendor = eventVendors.find((x) => x.id === vpTargetId);
    if (!evVendor) return;
    const amt = Number(vpAmount);
    if (!amt || amt <= 0) {
      toast.error('Nominal pembayaran vendor harus lebih besar dari nol.');
      return;
    }
    addVendorPayment({
      eventVendorId: evVendor.id,
      eventId: event.id,
      vendorId: evVendor.vendorId,
      paymentDate: vpDate,
      amount: amt,
      paymentType: vpType,
      method: vpMethod,
      reference: vpRef.trim() || `VP-${Date.now().toString().slice(-6)}`,
    });
    setVpTargetId(null);
    setVpAmount('');
    setVpRef('');
  };

  const handleAssignCrew = (e: React.FormEvent) => {
    e.preventDefault();
    let targetCrewId = acCrewId;
    if (quickCrewMode) {
      if (!qcName.trim() || !qcPhone.trim()) {
        toast.error('Nama dan telepon crew baru wajib diisi.');
        return;
      }
      const created = createCrew({
        name: qcName.trim(),
        phone: qcPhone.trim(),
        role: qcRole,
        address: 'Makassar',
        bankName: 'BCA',
        bankAccount: '-',
        isActive: true,
      });
      targetCrewId = created.id;
      setQuickCrewMode(false);
      setQcName('');
      setQcPhone('');
    }
    if (!targetCrewId) {
      toast.error('Pilih crew terlebih dahulu.');
      return;
    }
    if (acEnd <= acStart) {
      toast.error('Jam selesai penugasan harus setelah jam mulai.');
      return;
    }
    const honorNum = Number(acHonor);
    if (Number.isNaN(honorNum) || honorNum < 0) {
      toast.error('Honor crew tidak boleh negatif.');
      return;
    }
    assignCrewToEvent({
      crewId: targetCrewId,
      eventId: event.id,
      roleOnEvent: acRole,
      date: acDate,
      startTime: acStart,
      endTime: acEnd,
      honor: honorNum,
      notes: acNotes.trim() || undefined,
    });
    setAcOpen(false);
    setAcNotes('');
  };

  const handleSaveCrewPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const ca = eventCrew.find((x) => x.id === crpTargetId);
    if (!ca) return;
    const amt = Number(crpAmount);
    if (!amt || amt <= 0) {
      toast.error('Nominal pembayaran honor harus lebih besar dari nol.');
      return;
    }
    addCrewPayment({
      crewAssignmentId: ca.id,
      crewId: ca.crewId,
      eventId: event.id,
      paymentDate: crpDate,
      amount: amt,
      method: crpMethod,
    });
    setCrpTargetId(null);
    setCrpAmount('');
  };

  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const ca = eventCrew.find((x) => x.id === attTargetId);
    if (!ca) return;
    recordAttendance({
      crewAssignmentId: ca.id,
      crewId: ca.crewId,
      eventId: event.id,
      date: ca.date,
      status: attStatus,
      checkInTime: attStatus === 'Hadir' ? attIn : undefined,
      checkOutTime: attStatus === 'Hadir' ? attOut : undefined,
      notes: attNotes.trim() || undefined,
    });
    setAttTargetId(null);
    setAttNotes('');
  };

  return (
    <AppShell
      title={event.name}
      subtitle={`${event.category} • ${client?.name ?? 'Klien'}`}
      requiredPermission="events.view"
      breadcrumbs={[
        { label: 'Manajemen Event', href: '/events' },
        { label: event.name },
      ]}
      actions={
        <>
          <Button
            variant="outline"
            onClick={() => togglePinEvent(event.id)}
            leftIcon={<Pin className="h-4 w-4" />}
          >
            {event.isPinned ? 'Unpin' : 'Pin Prioritas'}
          </Button>
          {hasPermission('events.edit') && (
            <Link href={`/events/${event.id}/edit`}>
              <Button variant="sage" leftIcon={<Edit3 className="h-4 w-4" />}>
                Edit Event
              </Button>
            </Link>
          )}
        </>
      }
    >
      {/* Top Status & Quick Metrics */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <EventStatusBadge status={event.status} />
        <EventPriorityBadge priority={event.priority} />
        <PaymentStatusBadge status={finance.paymentStatus} />
        {event.isPinned && <Badge variant="sage">Pinned di Dashboard</Badge>}
      </div>

      {/* Conflict Alert inside Event */}
      {eventConflicts.length > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Peringatan Jadwal Crew Bentrok ({eventConflicts.length})
          </div>
          {eventConflicts.map((c, idx) => (
            <p key={idx} className="text-xs text-amber-800 dark:text-amber-300">
              <strong>{c.crewName}</strong> bertabrakan pada{' '}
              {formatDateID(c.date)} antara{' '}
              <Link href={`/events/${c.eventAId}`} className="underline font-medium">
                {c.eventAName}
              </Link>{' '}
              ({c.timeA}) dan{' '}
              <Link href={`/events/${c.eventBId}`} className="underline font-medium">
                {c.eventBName}
              </Link>{' '}
              ({c.timeB}).
            </p>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3 mb-5">
        {[
          { id: 'overview', label: 'Ringkasan & Prosesi' },
          { id: 'finance', label: 'Keuangan Event' },
          { id: 'vendors', label: `Vendor (${eventVendors.length})` },
          { id: 'crew', label: `Crew & Absensi (${eventCrew.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setActiveTab(
                tab.id as 'overview' | 'finance' | 'vendors' | 'crew'
              )
            }
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-foreground mb-3">
                Detail Pelaksanaan & Lokasi
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <CalendarDays className="h-4 w-4 text-primary mt-0.5" />
                  <div>
                    <div className="text-xs text-muted-foreground">Tanggal</div>
                    <div className="font-medium">
                      {formatDateID(event.eventDate)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-primary mt-0.5" />
                  <div>
                    <div className="text-xs text-muted-foreground">Waktu</div>
                    <div className="font-medium">
                      {event.startTime} – {event.endTime} WITA
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground">Venue & Alamat</div>
                    <div className="font-medium">{event.venue}</div>
                    <div className="text-xs text-muted-foreground">
                      {event.address}
                    </div>
                    {event.mapsUrl && (
                      <a
                        href={event.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
                      >
                        Buka Google Maps <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="h-4 w-4 text-primary mt-0.5" />
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Estimasi Tamu & Lead
                    </div>
                    <div className="font-medium">
                      {event.guestCount} tamu • Lead: {event.leadSource}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {(event.notes || event.specialRequirements) && (
              <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {event.notes && (
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-1">
                      Catatan Umum
                    </div>
                    <p className="text-foreground text-xs leading-relaxed">
                      {event.notes}
                    </p>
                  </div>
                )}
                {event.specialRequirements && (
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-1">
                      Kebutuhan Khusus
                    </div>
                    <p className="text-foreground text-xs leading-relaxed">
                      {event.specialRequirements}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-border">
              <h3 className="text-base font-semibold text-foreground mb-3">
                Jadwal Prosesi ({event.ceremonies.length})
              </h3>
              {event.ceremonies.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Tidak ada prosesi terpisah pada event ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {event.ceremonies.map((cer) => (
                    <div
                      key={cer.id}
                      className="p-3.5 rounded-xl border border-border bg-cream/30 dark:bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-sm font-semibold text-foreground">
                          {cer.name}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {cer.location}
                          {cer.notes ? ` • ${cer.notes}` : ''}
                        </div>
                      </div>
                      <div className="text-xs font-medium text-foreground whitespace-nowrap">
                        {formatDateID(cer.date)} • {cer.startTime}–{cer.endTime}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader title="Informasi Klien" />
              {client ? (
                <div className="space-y-2 text-sm">
                  <Link
                    href={`/clients/${client.id}`}
                    className="font-semibold text-primary hover:underline block"
                  >
                    {client.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    Telp: {client.phone}
                  </div>
                  {client.email && (
                    <div className="text-xs text-muted-foreground">
                      Email: {client.email}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">
                    Alamat: {client.address}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Klien tidak ditemukan.
                </p>
              )}
            </Card>

            <Card>
              <CardHeader title="Ringkasan Keuangan Event" />
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Harga Kontrak</span>
                  <span className="font-semibold text-foreground">
                    {formatRupiah(finance.contractPrice)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sudah Dibayar</span>
                  <span className="font-semibold text-status-good">
                    {formatRupiah(finance.totalClientPaid)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sisa Tagihan</span>
                  <span className="font-semibold text-status-critical">
                    {formatRupiah(finance.remainingReceivable)}
                  </span>
                </div>
                <div className="pt-2 border-t border-border flex justify-between">
                  <span className="text-muted-foreground">Estimasi Profit</span>
                  <span className="font-semibold text-foreground">
                    {formatRupiah(finance.estimatedProfit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Profit Aktual</span>
                  <span className="font-bold text-primary">
                    {formatRupiah(finance.actualProfit)}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB: FINANCE */}
      {activeTab === 'finance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-4">
              <div className="text-xs text-muted-foreground">Harga Kontrak</div>
              <div className="text-lg font-bold mt-1">
                {formatRupiah(finance.contractPrice)}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted-foreground">
                Total Pembayaran Masuk
              </div>
              <div className="text-lg font-bold text-status-good mt-1">
                {formatRupiah(finance.totalClientPaid)}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted-foreground">Sisa Tagihan</div>
              <div className="text-lg font-bold text-status-critical mt-1">
                {formatRupiah(finance.remainingReceivable)}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted-foreground">
                Profit Aktual (Masuk - Keluar)
              </div>
              <div className="text-lg font-bold text-primary mt-1">
                {formatRupiah(finance.actualProfit)}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Client Payments */}
            <Card>
              <CardHeader
                title="Riwayat Pembayaran Klien"
                subtitle="DP, Cicilan, dan Pelunasan"
                action={
                  hasPermission('finance.create') && (
                    <Button
                      size="sm"
                      variant="sage"
                      onClick={() => setCpOpen(true)}
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                    >
                      Catat Pembayaran
                    </Button>
                  )
                }
              />
              {eventClientPayments.length === 0 ? (
                <EmptyState
                  title="Belum ada pembayaran"
                  description="Catat DP atau cicilan klien di sini."
                />
              ) : (
                <div className="space-y-2.5">
                  {eventClientPayments.map((p) => (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border border-border flex items-start justify-between gap-3 ${
                        p.status === 'cancelled' ? 'opacity-50' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">
                            {formatRupiah(p.amount)}
                          </span>
                          <Badge
                            size="sm"
                            variant={
                              p.status === 'cancelled' ? 'danger' : 'sage'
                            }
                          >
                            {p.status === 'cancelled'
                              ? 'Dibatalkan'
                              : p.paymentType}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {formatDateID(p.paymentDate)} • {p.method} • Ref:{' '}
                          {p.reference}
                        </div>
                        {p.notes && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {p.notes}
                          </div>
                        )}
                      </div>
                      {p.status === 'active' &&
                        hasPermission('finance.edit') && (
                          <button
                            type="button"
                            onClick={() => cancelClientPayment(p.id)}
                            className="text-xs text-status-critical hover:underline shrink-0"
                          >
                            Batalkan
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Direct Expenses */}
            <Card>
              <CardHeader
                title="Pengeluaran Langsung Event"
                subtitle="Biaya operasional, transportasi, consumables event ini"
                action={
                  hasPermission('finance.create') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setExpOpen(true)}
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                    >
                      Catat Pengeluaran
                    </Button>
                  )
                }
              />
              {eventExpenses.length === 0 ? (
                <EmptyState
                  title="Belum ada pengeluaran langsung"
                  description="Pembayaran vendor & honor crew dicatat di tab masing-masing agar tidak terhitung dua kali."
                />
              ) : (
                <div className="space-y-2.5">
                  {eventExpenses.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-3 rounded-xl border border-border flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-foreground">
                          {ex.title}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {formatDateID(ex.date)} • {ex.category} • Penerima:{' '}
                          {ex.recipient}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-foreground whitespace-nowrap">
                        {formatRupiah(ex.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB: VENDORS */}
      {activeTab === 'vendors' && (
        <Card>
          <CardHeader
            title="Vendor Management Event"
            subtitle="Kelola Include / Exclude / Add-on vendor, margin, dan pembayaran ke vendor."
            action={
              hasPermission('vendors.edit') && (
                <Button
                  size="sm"
                  variant="sage"
                  onClick={() => setAvOpen(true)}
                  leftIcon={<Store className="h-4 w-4" />}
                >
                  Tambah Vendor ke Event
                </Button>
              )
            }
          />
          {eventVendors.length === 0 ? (
            <EmptyState
              title="Belum ada vendor di event ini"
              description="Tambahkan vendor dari master database untuk melacak harga modal, jual, dan pelunasan."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-3 py-2.5">Vendor</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Harga Modal</th>
                    <th className="px-3 py-2.5 text-right">Harga Jual</th>
                    <th className="px-3 py-2.5 text-right">Margin</th>
                    <th className="px-3 py-2.5 text-right">Terbayar</th>
                    <th className="px-3 py-2.5">Pelunasan</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {eventVendors.map((evVendor) => {
                    const v = db.vendors.find((x) => x.id === evVendor.vendorId);
                    const payments = db.vendorPayments.filter(
                      (vp) =>
                        !vp.deletedAt &&
                        vp.status === 'active' &&
                        vp.eventVendorId === evVendor.id
                    );
                    const paid = payments.reduce((s, p) => s + p.amount, 0);
                    const margin = evVendor.sellPrice - evVendor.costPrice;
                    const marginPct =
                      evVendor.costPrice > 0
                        ? (margin / evVendor.costPrice) * 100
                        : 0;
                    const payStatus = getVendorPaymentStatus(
                      evVendor.costPrice,
                      paid,
                      payments.length
                    );
                    return (
                      <tr key={evVendor.id}>
                        <td className="px-3 py-3">
                          <Link
                            href={`/vendors/${evVendor.vendorId}`}
                            className="font-semibold text-foreground hover:text-primary"
                          >
                            {v?.name ?? evVendor.vendorId}
                          </Link>
                          <div className="text-xs text-muted-foreground">
                            {v?.category}
                            {evVendor.notes ? ` • ${evVendor.notes}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="neutral" size="sm">
                            {evVendor.usageType}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatRupiah(evVendor.costPrice)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatRupiah(evVendor.sellPrice)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          <div className="font-semibold text-primary">
                            {formatRupiah(margin)}
                          </div>
                          {evVendor.costPrice > 0 && (
                            <div className="text-[11px] text-muted-foreground">
                              {formatPercent(marginPct)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatRupiah(paid)}
                        </td>
                        <td className="px-3 py-3">
                          <PaymentStatusBadge status={payStatus} />
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {hasPermission('vendors.edit') &&
                              evVendor.usageType !== 'Exclude' &&
                              paid < evVendor.costPrice && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setVpTargetId(evVendor.id);
                                    setVpAmount(
                                      String(
                                        Math.max(0, evVendor.costPrice - paid)
                                      )
                                    );
                                  }}
                                >
                                  Bayar
                                </Button>
                              )}
                            {hasPermission('vendors.edit') && (
                              <button
                                type="button"
                                onClick={() => removeEventVendor(evVendor.id)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical"
                                title="Hapus vendor dari event"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB: CREW */}
      {activeTab === 'crew' && (
        <Card>
          <CardHeader
            title="Penugasan Crew, Honor & Absensi"
            subtitle="Sistem mendeteksi jadwal bentrok otomatis tanpa memblokir penugasan."
            action={
              hasPermission('crew.assign') && (
                <Button
                  size="sm"
                  variant="sage"
                  onClick={() => {
                    setAcDate(event.eventDate);
                    setAcStart(event.startTime);
                    setAcEnd(event.endTime);
                    setAcOpen(true);
                  }}
                  leftIcon={<UserCheck className="h-4 w-4" />}
                >
                  Tugaskan Crew
                </Button>
              )
            }
          />
          {eventCrew.length === 0 ? (
            <EmptyState
              title="Belum ada crew ditugaskan"
              description="Tambahkan penugasan crew untuk event ini."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-3 py-2.5">Nama Crew</th>
                    <th className="px-3 py-2.5">Role di Event</th>
                    <th className="px-3 py-2.5">Jadwal</th>
                    <th className="px-3 py-2.5 text-right">Honor</th>
                    <th className="px-3 py-2.5 text-right">Dibayar</th>
                    <th className="px-3 py-2.5">Absensi</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {eventCrew.map((ca) => {
                    const member = db.crew.find((c) => c.id === ca.crewId);
                    const paid = db.crewPayments
                      .filter(
                        (cp) =>
                          !cp.deletedAt &&
                          cp.status === 'active' &&
                          cp.crewAssignmentId === ca.id
                      )
                      .reduce((s, cp) => s + cp.amount, 0);
                    const att = db.attendance.find(
                      (a) => !a.deletedAt && a.crewAssignmentId === ca.id
                    );
                    const hasConflict = eventConflicts.some(
                      (c) =>
                        c.assignmentId === ca.id ||
                        c.conflictingAssignmentId === ca.id
                    );

                    return (
                      <tr key={ca.id}>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/crew/${ca.crewId}`}
                              className="font-semibold text-foreground hover:text-primary"
                            >
                              {member?.name ?? ca.crewId}
                            </Link>
                            {hasConflict && (
                              <Badge variant="warning" size="sm">
                                Bentrok
                              </Badge>
                            )}
                          </div>
                          {ca.notes && (
                            <div className="text-xs text-muted-foreground">
                              {ca.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs">{ca.roleOnEvent}</td>
                        <td className="px-3 py-3 text-xs whitespace-nowrap tabular-nums">
                          {formatDateID(ca.date)} • {ca.startTime}–{ca.endTime}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          {formatRupiah(ca.honor)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">
                          <span
                            className={
                              paid >= ca.honor
                                ? 'text-status-good font-semibold'
                                : 'text-foreground'
                            }
                          >
                            {formatRupiah(paid)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {att ? (
                            <Badge
                              size="sm"
                              variant={
                                att.status === 'Hadir'
                                  ? 'success'
                                  : att.status === 'Tidak Hadir'
                                  ? 'danger'
                                  : 'warning'
                              }
                            >
                              {att.status}
                              {att.checkInTime ? ` (${att.checkInTime})` : ''}
                            </Badge>
                          ) : (
                            <Badge size="sm" variant="neutral">
                              Belum Absen
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {hasPermission('crew.edit') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setAttTargetId(ca.id);
                                  setAttStatus(att?.status ?? 'Hadir');
                                  setAttIn(att?.checkInTime ?? ca.startTime);
                                  setAttOut(att?.checkOutTime ?? ca.endTime);
                                  setAttNotes(att?.notes ?? '');
                                }}
                              >
                                Absensi
                              </Button>
                            )}
                            {hasPermission('crew.assign') &&
                              paid < ca.honor && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setCrpTargetId(ca.id);
                                    setCrpAmount(
                                      String(Math.max(0, ca.honor - paid))
                                    );
                                  }}
                                >
                                  Bayar Honor
                                </Button>
                              )}
                            {hasPermission('crew.assign') && (
                              <button
                                type="button"
                                onClick={() => removeCrewAssignment(ca.id)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical"
                                title="Hapus penugasan"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Modal: Client Payment */}
      <Modal
        isOpen={cpOpen}
        onClose={() => setCpOpen(false)}
        title="Catat Pembayaran Klien"
        subtitle={`Sisa tagihan saat ini: ${formatRupiah(finance.remainingReceivable)}`}
        maxWidth="md"
      >
        <form onSubmit={handleSaveClientPayment} className="space-y-3">
          <Input
            label="Tanggal Pembayaran"
            type="date"
            value={cpDate}
            onChange={(e) => setCpDate(e.target.value)}
            required
          />
          <Input
            label="Nominal (Rp)"
            type="number"
            min={1}
            value={cpAmount}
            onChange={(e) => setCpAmount(e.target.value)}
            placeholder="Contoh: 15000000"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Jenis Pembayaran"
              value={cpType}
              onChange={(e) => setCpType(e.target.value as PaymentType)}
              options={PAYMENT_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <Select
              label="Metode"
              value={cpMethod}
              onChange={(e) => setCpMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>
          <Input
            label="Referensi Transaksi"
            value={cpRef}
            onChange={(e) => setCpRef(e.target.value)}
            placeholder="TRF-20261230-01"
          />
          <Textarea
            label="Catatan"
            value={cpNotes}
            onChange={(e) => setCpNotes(e.target.value)}
            placeholder="Keterangan termin pembayaran..."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCpOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage" leftIcon={<Wallet className="h-4 w-4" />}>
              Simpan Pembayaran
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Expense */}
      <Modal
        isOpen={expOpen}
        onClose={() => setExpOpen(false)}
        title="Catat Pengeluaran Event"
        maxWidth="md"
      >
        <form onSubmit={handleSaveExpense} className="space-y-3">
          <Input
            label="Nama Pengeluaran"
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="Contoh: Konsumsi Crew & Snack"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Tanggal"
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              required
            />
            <Select
              label="Kategori"
              value={expCategory}
              onChange={(e) =>
                setExpCategory(e.target.value as ExpenseCategory)
              }
              options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <Input
            label="Nominal (Rp)"
            type="number"
            min={1}
            value={expAmount}
            onChange={(e) => setExpAmount(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Penerima"
              value={expRecipient}
              onChange={(e) => setExpRecipient(e.target.value)}
              required
            />
            <Select
              label="Metode"
              value={expMethod}
              onChange={(e) => setExpMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>
          <Textarea
            label="Catatan"
            value={expNotes}
            onChange={(e) => setExpNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setExpOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan Pengeluaran
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign Vendor */}
      <Modal
        isOpen={avOpen}
        onClose={() => setAvOpen(false)}
        title="Tambahkan Vendor ke Event"
        maxWidth="md"
      >
        <form onSubmit={handleAssignVendor} className="space-y-3">
          <Select
            label="Pilih Vendor"
            value={avVendorId}
            onChange={(e) => setAvVendorId(e.target.value)}
            options={db.vendors
              .filter((v) => !v.deletedAt && v.isActive)
              .map((v) => ({ value: v.id, label: `${v.name} (${v.category})` }))}
            required
          />
          <Select
            label="Status Penggunaan"
            value={avUsage}
            onChange={(e) => setAvUsage(e.target.value as VendorUsageType)}
            options={VENDOR_USAGE_TYPES.map((u) => ({ value: u, label: u }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Harga Modal Vendor (Rp)"
              type="number"
              min={0}
              value={avCost}
              onChange={(e) => setAvCost(e.target.value)}
              required
            />
            <Input
              label="Harga Jual ke Klien (Rp)"
              type="number"
              min={0}
              value={avSell}
              onChange={(e) => setAvSell(e.target.value)}
              required
            />
          </div>
          <Textarea
            label="Catatan Vendor"
            value={avNotes}
            onChange={(e) => setAvNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAvOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan Vendor Event
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Pay Vendor */}
      <Modal
        isOpen={Boolean(vpTargetId)}
        onClose={() => setVpTargetId(null)}
        title="Catat Pembayaran Vendor"
        maxWidth="md"
      >
        <form onSubmit={handleSaveVendorPayment} className="space-y-3">
          <Input
            label="Tanggal Pembayaran"
            type="date"
            value={vpDate}
            onChange={(e) => setVpDate(e.target.value)}
            required
          />
          <Input
            label="Nominal (Rp)"
            type="number"
            min={1}
            value={vpAmount}
            onChange={(e) => setVpAmount(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Jenis Pembayaran"
              value={vpType}
              onChange={(e) => setVpType(e.target.value as PaymentType)}
              options={PAYMENT_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <Select
              label="Metode"
              value={vpMethod}
              onChange={(e) => setVpMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>
          <Input
            label="Referensi"
            value={vpRef}
            onChange={(e) => setVpRef(e.target.value)}
            placeholder="VP-20261230"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setVpTargetId(null)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan Pembayaran Vendor
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign Crew (with live conflict warning + quick add crew) */}
      <Modal
        isOpen={acOpen}
        onClose={() => setAcOpen(false)}
        title="Tugaskan Crew ke Event"
        maxWidth="lg"
      >
        <form onSubmit={handleAssignCrew} className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pilih crew dari database atau buat cepat:
            </span>
            <button
              type="button"
              onClick={() => setQuickCrewMode((v) => !v)}
              className="text-xs text-primary font-medium hover:underline"
            >
              {quickCrewMode ? 'Pilih dari Master Crew' : '+ Quick Add Crew Baru'}
            </button>
          </div>

          {quickCrewMode ? (
            <div className="p-3 rounded-xl border border-border bg-cream/30 dark:bg-muted/20 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Nama Crew Baru"
                value={qcName}
                onChange={(e) => setQcName(e.target.value)}
                required
              />
              <Input
                label="No. Telepon"
                value={qcPhone}
                onChange={(e) => setQcPhone(e.target.value)}
                required
              />
              <Select
                label="Role Default"
                value={qcRole}
                onChange={(e) => setQcRole(e.target.value as CrewRole)}
                options={CREW_ROLES.map((r) => ({ value: r, label: r }))}
              />
            </div>
          ) : (
            <Select
              label="Crew"
              value={acCrewId}
              onChange={(e) => setAcCrewId(e.target.value)}
              options={db.crew
                .filter((c) => !c.deletedAt && c.isActive)
                .map((c) => ({ value: c.id, label: `${c.name} (${c.role})` }))}
              required
            />
          )}

          {candidateConflicts.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Peringatan Bentrok Jadwal:</strong> Crew ini sudah bertugas di{' '}
                <strong>{candidateConflicts[0].eventBName}</strong> pada{' '}
                {formatDateID(candidateConflicts[0].date)} ({candidateConflicts[0].timeB}). Penugasan tetap dapat disimpan jika diperlukan.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Role pada Event"
              value={acRole}
              onChange={(e) => setAcRole(e.target.value as CrewRole)}
              options={CREW_ROLES.map((r) => ({ value: r, label: r }))}
            />
            <Input
              label="Honor Crew (Rp)"
              type="number"
              min={0}
              value={acHonor}
              onChange={(e) => setAcHonor(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Tanggal Tugas"
              type="date"
              value={acDate}
              onChange={(e) => setAcDate(e.target.value)}
              required
            />
            <Input
              label="Jam Mulai"
              type="time"
              value={acStart}
              onChange={(e) => setAcStart(e.target.value)}
              required
            />
            <Input
              label="Jam Selesai"
              type="time"
              value={acEnd}
              onChange={(e) => setAcEnd(e.target.value)}
              required
            />
          </div>

          <Textarea
            label="Catatan Penugasan"
            value={acNotes}
            onChange={(e) => setAcNotes(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAcOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan Penugasan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Pay Crew */}
      <Modal
        isOpen={Boolean(crpTargetId)}
        onClose={() => setCrpTargetId(null)}
        title="Bayar Honor Crew"
        maxWidth="md"
      >
        <form onSubmit={handleSaveCrewPayment} className="space-y-3">
          <Input
            label="Tanggal Pembayaran"
            type="date"
            value={crpDate}
            onChange={(e) => setCrpDate(e.target.value)}
            required
          />
          <Input
            label="Nominal Honor Dibayar (Rp)"
            type="number"
            min={1}
            value={crpAmount}
            onChange={(e) => setCrpAmount(e.target.value)}
            required
          />
          <Select
            label="Metode"
            value={crpMethod}
            onChange={(e) => setCrpMethod(e.target.value as PaymentMethod)}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCrpTargetId(null)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan Pembayaran Honor
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Attendance */}
      <Modal
        isOpen={Boolean(attTargetId)}
        onClose={() => setAttTargetId(null)}
        title="Catat Absensi Crew"
        maxWidth="md"
      >
        <form onSubmit={handleSaveAttendance} className="space-y-3">
          <Select
            label="Status Kehadiran"
            value={attStatus}
            onChange={(e) => setAttStatus(e.target.value as AttendanceStatus)}
            options={ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          {attStatus === 'Hadir' && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Check-in"
                type="time"
                value={attIn}
                onChange={(e) => setAttIn(e.target.value)}
              />
              <Input
                label="Check-out"
                type="time"
                value={attOut}
                onChange={(e) => setAttOut(e.target.value)}
              />
            </div>
          )}
          <Textarea
            label="Catatan Absensi"
            value={attNotes}
            onChange={(e) => setAttNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setAttTargetId(null)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="sage"
              leftIcon={
                attStatus === 'Hadir' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )
              }
            >
              Simpan Absensi
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
