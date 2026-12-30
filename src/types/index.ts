export type RoleId = 'owner' | 'admin' | 'finance' | 'crew_coordinator';

export type PermissionKey =
  | 'dashboard.view'
  | 'events.view'
  | 'events.create'
  | 'events.edit'
  | 'events.delete'
  | 'clients.view'
  | 'clients.create'
  | 'clients.edit'
  | 'clients.delete'
  | 'finance.view'
  | 'finance.create'
  | 'finance.edit'
  | 'finance.export'
  | 'vendors.view'
  | 'vendors.create'
  | 'vendors.edit'
  | 'vendors.delete'
  | 'crew.view'
  | 'crew.create'
  | 'crew.edit'
  | 'crew.delete'
  | 'crew.assign'
  | 'reports.view'
  | 'reports.export'
  | 'activity.view'
  | 'users.manage'
  | 'settings.manage';

export interface Role {
  id: RoleId;
  name: string;
  description: string;
  permissions: PermissionKey[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  passwordDemo: string;
  roleId: RoleId;
  customPermissions?: PermissionKey[];
  isActive: boolean;
  phone?: string;
  avatarInitials?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SoftDeletable {
  deletedAt?: string;
  deletedBy?: string;
}

export interface Client extends SoftDeletable {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  instagram?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type EventCategory =
  | 'Wedding'
  | 'Birthday'
  | 'Bukber'
  | 'Gathering'
  | 'Engagement/Lamaran'
  | 'Corporate Event'
  | 'Anniversary'
  | 'Graduation'
  | 'Lainnya';

export type EventStatus =
  | 'Inquiry'
  | 'Deal'
  | 'Persiapan'
  | 'Berlangsung'
  | 'Selesai'
  | 'Dibatalkan';

export type EventPriority = 'High' | 'Medium' | 'Low';

export interface EventCeremony {
  id: string;
  eventId: string;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location: string;
  notes?: string;
}

export interface Event extends SoftDeletable {
  id: string;
  name: string;
  category: EventCategory;
  clientId: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  venue: string;
  address: string;
  mapsUrl?: string;
  guestCount: number;
  budget: number;
  contractPrice: number;
  leadSource: string;
  status: EventStatus;
  priority: EventPriority;
  isPinned: boolean;
  notes?: string;
  specialRequirements?: string;
  ceremonies: EventCeremony[];
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod =
  | 'Transfer Bank'
  | 'Cash'
  | 'QRIS'
  | 'E-Wallet'
  | 'Debit Card'
  | 'Lainnya';

export type PaymentType =
  | 'DP'
  | 'Cicilan'
  | 'Pelunasan'
  | 'Pembayaran Lainnya';

export type TransactionStatus = 'active' | 'cancelled';

export interface ClientPayment extends SoftDeletable {
  id: string;
  eventId: string;
  clientId: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  paymentType: PaymentType;
  reference: string;
  notes?: string;
  proofLabel?: string;
  status: TransactionStatus;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory =
  | 'Vendor'
  | 'Crew'
  | 'Transportasi'
  | 'Consumables'
  | 'Operasional'
  | 'Lainnya';

export interface Expense extends SoftDeletable {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: ExpenseCategory;
  amount: number;
  eventId?: string;
  recipient: string;
  method: PaymentMethod;
  notes?: string;
  linkedSourceType?: 'vendor_payment' | 'crew_payment';
  linkedSourceId?: string;
  createdAt: string;
  updatedAt: string;
}

export type VendorCategory =
  | 'Sanggar'
  | 'MC'
  | 'Qori'
  | 'Dekorasi'
  | 'Catering'
  | 'Dokumentasi Foto'
  | 'Videografi'
  | 'MUA'
  | 'Entertainment'
  | 'Venue/Gedung'
  | 'Transportasi'
  | 'Sound System'
  | 'Lighting'
  | 'Busana/Pakaian'
  | 'Lainnya';

export interface Vendor extends SoftDeletable {
  id: string;
  name: string;
  phone: string;
  category: VendorCategory;
  bankName: string;
  bankAccount: string;
  bankAccountHolder: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type VendorUsageType = 'Include' | 'Exclude' | 'Add-on';

export interface EventVendor extends SoftDeletable {
  id: string;
  eventId: string;
  vendorId: string;
  usageType: VendorUsageType;
  costPrice: number; // Harga modal
  sellPrice: number; // Harga jual ke klien
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VendorPayment extends SoftDeletable {
  id: string;
  eventVendorId: string;
  eventId: string;
  vendorId: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  paymentType: PaymentType;
  method: PaymentMethod;
  reference: string;
  notes?: string;
  status: TransactionStatus;
  createdAt: string;
  updatedAt: string;
}

export type CrewRole =
  | 'Leader/Koordinator'
  | 'Wedding Organizer'
  | 'Event Coordinator'
  | 'Runner'
  | 'Usher/Penerima Tamu'
  | 'Dokumentasi'
  | 'Logistik'
  | 'Lainnya';

export interface Crew extends SoftDeletable {
  id: string;
  name: string;
  phone: string;
  role: CrewRole;
  address: string;
  bankName: string;
  bankAccount: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrewAssignment extends SoftDeletable {
  id: string;
  crewId: string;
  eventId: string;
  roleOnEvent: CrewRole;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  honor: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrewPayment extends SoftDeletable {
  id: string;
  crewAssignmentId: string;
  crewId: string;
  eventId: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  notes?: string;
  status: TransactionStatus;
  createdAt: string;
  updatedAt: string;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Tidak Hadir';

export interface Attendance extends SoftDeletable {
  id: string;
  crewAssignmentId: string;
  crewId: string;
  eventId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'restore'
  | 'permanent_delete'
  | 'payment'
  | 'status_change'
  | 'assignment'
  | 'attendance'
  | 'login'
  | 'logout'
  | 'backup'
  | 'reset';

export type ActivityModule =
  | 'auth'
  | 'events'
  | 'clients'
  | 'finance'
  | 'vendors'
  | 'crew'
  | 'users'
  | 'settings'
  | 'trash';

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: ActivityAction;
  module: ActivityModule;
  recordId: string;
  description: string;
  timestamp: string;
}

export interface AppSettings {
  appName: string;
  logoUrl: string;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD';
  currency: 'IDR';
  timezone: string;
  sessionTimeoutMinutes: number;
  theme: 'light' | 'dark';
}

export interface KitamoDatabase {
  version: number;
  application: string;
  seededAt: string;
  users: User[];
  roles: Role[];
  clients: Client[];
  events: Event[];
  clientPayments: ClientPayment[];
  expenses: Expense[];
  vendors: Vendor[];
  eventVendors: EventVendor[];
  vendorPayments: VendorPayment[];
  crew: Crew[];
  crewAssignments: CrewAssignment[];
  crewPayments: CrewPayment[];
  attendance: Attendance[];
  activities: ActivityLog[];
  settings: AppSettings;
}

export interface BackupFileSchema {
  version: number;
  application: string;
  exportedAt: string;
  data: {
    users: User[];
    roles?: Role[];
    events: Event[];
    clients: Client[];
    transactions: ClientPayment[];
    expenses: Expense[];
    vendors: Vendor[];
    vendorAssignments: EventVendor[];
    vendorPayments: VendorPayment[];
    crew: Crew[];
    crewAssignments: CrewAssignment[];
    crewPayments: CrewPayment[];
    attendance: Attendance[];
    activities: ActivityLog[];
    settings?: AppSettings;
  };
}

export interface CrewConflict {
  assignmentId: string;
  conflictingAssignmentId: string;
  crewId: string;
  crewName: string;
  date: string;
  eventAId: string;
  eventAName: string;
  timeA: string;
  eventBId: string;
  eventBName: string;
  timeB: string;
}
