import type {
  AttendanceStatus,
  CrewRole,
  EventCategory,
  EventPriority,
  EventStatus,
  ExpenseCategory,
  PaymentMethod,
  PaymentType,
  PermissionKey,
  RoleId,
  VendorCategory,
  VendorUsageType,
} from '@/types';

export const EVENT_CATEGORIES: EventCategory[] = [
  'Wedding',
  'Birthday',
  'Bukber',
  'Gathering',
  'Engagement/Lamaran',
  'Corporate Event',
  'Anniversary',
  'Graduation',
  'Lainnya',
];

export const EVENT_STATUSES: EventStatus[] = [
  'Inquiry',
  'Deal',
  'Persiapan',
  'Berlangsung',
  'Selesai',
  'Dibatalkan',
];

export const EVENT_PRIORITIES: EventPriority[] = ['High', 'Medium', 'Low'];

export const CEREMONY_PRESETS = [
  'Lamaran',
  'Akad Nikah',
  'Resepsi',
  'Engagement',
  'Intimate Wedding',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Transfer Bank',
  'Cash',
  'QRIS',
  'E-Wallet',
  'Debit Card',
  'Lainnya',
];

export const PAYMENT_TYPES: PaymentType[] = [
  'DP',
  'Cicilan',
  'Pelunasan',
  'Pembayaran Lainnya',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Vendor',
  'Crew',
  'Transportasi',
  'Consumables',
  'Operasional',
  'Lainnya',
];

export const VENDOR_CATEGORIES: VendorCategory[] = [
  'Sanggar',
  'MC',
  'Qori',
  'Dekorasi',
  'Catering',
  'Dokumentasi Foto',
  'Videografi',
  'MUA',
  'Entertainment',
  'Venue/Gedung',
  'Transportasi',
  'Sound System',
  'Lighting',
  'Busana/Pakaian',
  'Lainnya',
];

export const VENDOR_USAGE_TYPES: VendorUsageType[] = [
  'Include',
  'Exclude',
  'Add-on',
];

export const CREW_ROLES: CrewRole[] = [
  'Leader/Koordinator',
  'Wedding Organizer',
  'Event Coordinator',
  'Runner',
  'Usher/Penerima Tamu',
  'Dokumentasi',
  'Logistik',
  'Lainnya',
];

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'Hadir',
  'Izin',
  'Sakit',
  'Tidak Hadir',
];

export const LEAD_SOURCES = [
  'Instagram',
  'TikTok',
  'WhatsApp Direct',
  'Referral Klien',
  'Vendor Partner',
  'Wedding Expo',
  'Website',
  'Lainnya',
];

export const ALL_PERMISSIONS: { key: PermissionKey; label: string; group: string }[] = [
  { key: 'dashboard.view', label: 'Lihat Dashboard', group: 'Dashboard' },
  { key: 'events.view', label: 'Lihat Event & Kalender', group: 'Event' },
  { key: 'events.create', label: 'Tambah Event', group: 'Event' },
  { key: 'events.edit', label: 'Edit Event & Prosesi', group: 'Event' },
  { key: 'events.delete', label: 'Hapus Event', group: 'Event' },
  { key: 'clients.view', label: 'Lihat Klien', group: 'Klien' },
  { key: 'clients.create', label: 'Tambah Klien', group: 'Klien' },
  { key: 'clients.edit', label: 'Edit Klien', group: 'Klien' },
  { key: 'clients.delete', label: 'Hapus Klien', group: 'Klien' },
  { key: 'finance.view', label: 'Lihat Keuangan', group: 'Keuangan' },
  { key: 'finance.create', label: 'Catat Pembayaran & Pengeluaran', group: 'Keuangan' },
  { key: 'finance.edit', label: 'Edit / Batalkan Transaksi', group: 'Keuangan' },
  { key: 'finance.export', label: 'Export Keuangan', group: 'Keuangan' },
  { key: 'vendors.view', label: 'Lihat Vendor', group: 'Vendor' },
  { key: 'vendors.create', label: 'Tambah Vendor', group: 'Vendor' },
  { key: 'vendors.edit', label: 'Edit & Assign Vendor', group: 'Vendor' },
  { key: 'vendors.delete', label: 'Hapus Vendor', group: 'Vendor' },
  { key: 'crew.view', label: 'Lihat Crew & Jadwal', group: 'Crew' },
  { key: 'crew.create', label: 'Tambah Crew', group: 'Crew' },
  { key: 'crew.edit', label: 'Edit Crew & Absensi', group: 'Crew' },
  { key: 'crew.delete', label: 'Hapus Crew', group: 'Crew' },
  { key: 'crew.assign', label: 'Tugaskan Crew & Honor', group: 'Crew' },
  { key: 'reports.view', label: 'Lihat Laporan', group: 'Laporan' },
  { key: 'reports.export', label: 'Export Laporan (CSV/XLSX/PDF)', group: 'Laporan' },
  { key: 'activity.view', label: 'Lihat Riwayat Aktivitas & Trash', group: 'Sistem' },
  { key: 'users.manage', label: 'Kelola Pengguna & Role', group: 'Sistem' },
  { key: 'settings.manage', label: 'Kelola Pengaturan & Backup', group: 'Sistem' },
];

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleId, PermissionKey[]> = {
  owner: ALL_PERMISSIONS.map((p) => p.key),
  admin: [
    'dashboard.view',
    'events.view',
    'events.create',
    'events.edit',
    'events.delete',
    'clients.view',
    'clients.create',
    'clients.edit',
    'clients.delete',
    'finance.view',
    'finance.create',
    'vendors.view',
    'vendors.create',
    'vendors.edit',
    'vendors.delete',
    'crew.view',
    'crew.create',
    'crew.edit',
    'crew.assign',
    'reports.view',
    'reports.export',
    'activity.view',
  ],
  finance: [
    'dashboard.view',
    'events.view',
    'clients.view',
    'finance.view',
    'finance.create',
    'finance.edit',
    'finance.export',
    'vendors.view',
    'vendors.edit',
    'crew.view',
    'reports.view',
    'reports.export',
    'activity.view',
  ],
  crew_coordinator: [
    'dashboard.view',
    'events.view',
    'clients.view',
    'vendors.view',
    'crew.view',
    'crew.create',
    'crew.edit',
    'crew.delete',
    'crew.assign',
    'reports.view',
    'activity.view',
  ],
};

export const ROLE_LABELS: Record<RoleId, string> = {
  owner: 'Owner',
  admin: 'Admin',
  finance: 'Finance',
  crew_coordinator: 'Crew Coordinator',
};
