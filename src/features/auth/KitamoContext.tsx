'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { toast } from 'sonner';
import { DEFAULT_ROLE_PERMISSIONS, ROLE_LABELS } from '@/config/constants';
import { kitamoRepository } from '@/repositories/kitamoRepository';
import type {
  ActivityAction,
  ActivityLog,
  ActivityModule,
  AppSettings,
  Attendance,
  BackupFileSchema,
  Client,
  ClientPayment,
  Crew,
  CrewAssignment,
  CrewPayment,
  Event,
  EventVendor,
  Expense,
  KitamoDatabase,
  PermissionKey,
  RoleId,
  User,
  Vendor,
  VendorPayment,
} from '@/types';
import { applyBackupToDatabase } from '@/services/backupService';
import { generateId } from '@/utils/id';

interface KitamoContextValue {
  db: KitamoDatabase;
  isHydrated: boolean;
  currentUser: User | null;
  currentPermissions: PermissionKey[];
  hasPermission: (perm: PermissionKey) => boolean;
  loginDemo: (username: string, passwordDemo: string) => boolean;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetDemoData: () => void;
  restoreBackup: (backup: BackupFileSchema) => void;

  // Event CRUD
  createEvent: (
    data: Omit<Event, 'id' | 'createdAt' | 'updatedAt'>
  ) => Event;
  updateEvent: (
    id: string,
    partial: Partial<Omit<Event, 'id' | 'createdAt'>>
  ) => void;
  togglePinEvent: (id: string) => void;
  softDeleteEvent: (id: string) => void;

  // Client CRUD
  createClient: (
    data: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>
  ) => Client;
  updateClient: (
    id: string,
    partial: Partial<Omit<Client, 'id' | 'createdAt'>>
  ) => void;
  softDeleteClient: (id: string) => { ok: boolean; reason?: string };

  // Finance CRUD
  addClientPayment: (
    data: Omit<ClientPayment, 'id' | 'createdAt' | 'updatedAt' | 'status'>
  ) => ClientPayment;
  cancelClientPayment: (id: string) => void;
  addExpense: (
    data: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>
  ) => Expense;
  softDeleteExpense: (id: string) => void;

  // Vendor CRUD
  createVendor: (
    data: Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>
  ) => Vendor;
  updateVendor: (
    id: string,
    partial: Partial<Omit<Vendor, 'id' | 'createdAt'>>
  ) => void;
  softDeleteVendor: (id: string) => { ok: boolean; reason?: string };
  assignVendorToEvent: (
    data: Omit<EventVendor, 'id' | 'createdAt' | 'updatedAt'>
  ) => EventVendor;
  updateEventVendor: (
    id: string,
    partial: Partial<Omit<EventVendor, 'id' | 'createdAt'>>
  ) => void;
  removeEventVendor: (id: string) => void;
  addVendorPayment: (
    data: Omit<VendorPayment, 'id' | 'createdAt' | 'updatedAt' | 'status'>
  ) => VendorPayment;
  cancelVendorPayment: (id: string) => void;

  // Crew CRUD
  createCrew: (data: Omit<Crew, 'id' | 'createdAt' | 'updatedAt'>) => Crew;
  updateCrew: (
    id: string,
    partial: Partial<Omit<Crew, 'id' | 'createdAt'>>
  ) => void;
  softDeleteCrew: (id: string) => { ok: boolean; reason?: string };
  assignCrewToEvent: (
    data: Omit<CrewAssignment, 'id' | 'createdAt' | 'updatedAt'>
  ) => CrewAssignment;
  updateCrewAssignment: (
    id: string,
    partial: Partial<Omit<CrewAssignment, 'id' | 'createdAt'>>
  ) => void;
  removeCrewAssignment: (id: string) => void;
  addCrewPayment: (
    data: Omit<CrewPayment, 'id' | 'createdAt' | 'updatedAt' | 'status'>
  ) => CrewPayment;
  cancelCrewPayment: (id: string) => void;
  recordAttendance: (
    data: Omit<Attendance, 'id' | 'createdAt' | 'updatedAt'>
  ) => Attendance;

  // Users & Roles
  createUser: (data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => User;
  updateUser: (
    id: string,
    partial: Partial<Omit<User, 'id' | 'createdAt'>>
  ) => void;
  deleteUser: (id: string) => { ok: boolean; reason?: string };
  updateRolePermissions: (roleId: RoleId, permissions: PermissionKey[]) => void;

  // Trash
  restoreTrashedItem: (
    entity: 'events' | 'clients' | 'vendors' | 'crew' | 'expenses',
    id: string
  ) => void;
  permanentDeleteTrashedItem: (
    entity: 'events' | 'clients' | 'vendors' | 'crew' | 'expenses',
    id: string
  ) => void;
  logActivity: (
    action: ActivityAction,
    module: ActivityModule,
    recordId: string,
    description: string
  ) => void;
}

const KitamoContext = createContext<KitamoContextValue | null>(null);

function makeActivity(
  user: User | null,
  action: ActivityAction,
  module: ActivityModule,
  recordId: string,
  description: string
): ActivityLog {
  return {
    id: generateId('act'),
    userId: user?.id ?? 'system',
    userName: user?.name ?? 'Sistem',
    userRole: user ? ROLE_LABELS[user.roleId] : 'Sistem',
    action,
    module,
    recordId,
    description,
    timestamp: new Date().toISOString(),
  };
}

export function KitamoProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<KitamoDatabase>(() => kitamoRepository.readAll());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const loadedDb = kitamoRepository.readAll();
    setDb(loadedDb);

    const session = kitamoRepository.getSession();
    if (session) {
      const validUser = loadedDb.users.find(
        (u) => u.id === session.userId && u.isActive
      );
      if (validUser) {
        setCurrentUserId(validUser.id);
      } else {
        kitamoRepository.clearSession();
      }
    }

    // Apply theme attribute
    const root = document.documentElement;
    root.setAttribute('data-theme', loadedDb.settings.theme || 'light');
    if (loadedDb.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    setIsHydrated(true);
  }, []);

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    return db.users.find((u) => u.id === currentUserId) ?? null;
  }, [db.users, currentUserId]);

  const currentPermissions = useMemo<PermissionKey[]>(() => {
    if (!currentUser) return [];
    if (currentUser.customPermissions && currentUser.customPermissions.length > 0) {
      return currentUser.customPermissions;
    }
    const role = db.roles.find((r) => r.id === currentUser.roleId);
    return role?.permissions ?? DEFAULT_ROLE_PERMISSIONS[currentUser.roleId] ?? [];
  }, [currentUser, db.roles]);

  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      if (!currentUser) return false;
      if (currentUser.roleId === 'owner' && !currentUser.customPermissions) {
        return true;
      }
      return currentPermissions.includes(perm);
    },
    [currentUser, currentPermissions]
  );

  const commitDb = useCallback(
    (updater: (prev: KitamoDatabase) => KitamoDatabase) => {
      setDb((prev) => {
        const next = updater(prev);
        kitamoRepository.writeAll(next);
        return next;
      });
    },
    []
  );

  const logActivity = useCallback(
    (
      action: ActivityAction,
      module: ActivityModule,
      recordId: string,
      description: string
    ) => {
      commitDb((prev) => ({
        ...prev,
        activities: [
          makeActivity(currentUser, action, module, recordId, description),
          ...prev.activities,
        ].slice(0, 500),
      }));
    },
    [commitDb, currentUser]
  );

  const loginDemo = useCallback(
    (username: string, passwordDemo: string): boolean => {
      const cleanUser = username.trim().toLowerCase();
      const found = db.users.find(
        (u) =>
          (u.username.toLowerCase() === cleanUser ||
            u.email.toLowerCase() === cleanUser) &&
          u.passwordDemo === passwordDemo
      );
      if (!found) {
        toast.error('Username/email atau password demo tidak cocok.');
        return false;
      }
      if (!found.isActive) {
        toast.error('Akun pengguna ini sedang dinonaktifkan.');
        return false;
      }

      const now = new Date().toISOString();
      kitamoRepository.saveSession({
        userId: found.id,
        loggedInAt: now,
        lastActiveAt: now,
      });
      setCurrentUserId(found.id);
      commitDb((prev) => ({
        ...prev,
        activities: [
          makeActivity(
            found,
            'login',
            'auth',
            found.id,
            `${found.name} (${ROLE_LABELS[found.roleId]}) login ke sistem.`
          ),
          ...prev.activities,
        ],
      }));
      toast.success(`Selamat datang, ${found.name}`);
      return true;
    },
    [commitDb, db.users]
  );

  const loginAsUser = useCallback(
    (userId: string) => {
      const found = db.users.find((u) => u.id === userId && u.isActive);
      if (!found) {
        toast.error('Pengguna tidak ditemukan atau tidak aktif.');
        return;
      }
      const now = new Date().toISOString();
      kitamoRepository.saveSession({
        userId: found.id,
        loggedInAt: now,
        lastActiveAt: now,
      });
      setCurrentUserId(found.id);
      commitDb((prev) => ({
        ...prev,
        activities: [
          makeActivity(
            found,
            'login',
            'auth',
            found.id,
            `${found.name} (${ROLE_LABELS[found.roleId]}) masuk via akun demo.`
          ),
          ...prev.activities,
        ],
      }));
      toast.success(`Masuk sebagai ${found.name} (${ROLE_LABELS[found.roleId]})`);
    },
    [commitDb, db.users]
  );

  const logout = useCallback(() => {
    const userSnapshot = currentUser;
    kitamoRepository.clearSession();
    setCurrentUserId(null);
    if (userSnapshot) {
      commitDb((prev) => ({
        ...prev,
        activities: [
          makeActivity(
            userSnapshot,
            'logout',
            'auth',
            userSnapshot.id,
            `${userSnapshot.name} logout dari sistem.`
          ),
          ...prev.activities,
        ],
      }));
    }
    toast.info('Anda telah keluar dari sesi demo.');
  }, [commitDb, currentUser]);

  const setTheme = useCallback(
    (theme: 'light' | 'dark') => {
      const root = document.documentElement;
      root.setAttribute('data-theme', theme);
      if (theme === 'dark') root.classList.add('dark');
      else root.classList.remove('dark');

      commitDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, theme },
      }));
    },
    [commitDb]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = db.settings.theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  }, [db.settings.theme, setTheme]);

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      commitDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
        activities: [
          makeActivity(
            currentUser,
            'update',
            'settings',
            'app-settings',
            'Memperbarui pengaturan aplikasi.'
          ),
          ...prev.activities,
        ],
      }));
      if (partial.theme) {
        const root = document.documentElement;
        root.setAttribute('data-theme', partial.theme);
        if (partial.theme === 'dark') root.classList.add('dark');
        else root.classList.remove('dark');
      }
      toast.success('Pengaturan aplikasi berhasil disimpan.');
    },
    [commitDb, currentUser]
  );

  const resetDemoData = useCallback(() => {
    const resetDb = kitamoRepository.resetToSeed();
    const activeUser =
      resetDb.users.find((u) => u.id === currentUserId) ?? resetDb.users[0];
    resetDb.activities = [
      makeActivity(
        activeUser,
        'reset',
        'settings',
        'seed',
        'Menginisialisasi ulang seluruh data demo KITAMO ORGANIZER.'
      ),
      ...resetDb.activities,
    ];
    kitamoRepository.writeAll(resetDb);
    setDb(resetDb);
    if (activeUser) {
      kitamoRepository.saveSession({
        userId: activeUser.id,
        loggedInAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      });
      setCurrentUserId(activeUser.id);
    }
    toast.success('Data demo berhasil direset ke kondisi awal.');
  }, [currentUserId]);

  const restoreBackup = useCallback(
    (backup: BackupFileSchema) => {
      const next = applyBackupToDatabase(db, backup);
      next.activities = [
        makeActivity(
          currentUser,
          'restore',
          'settings',
          'backup-restore',
          `Memulihkan data dari file backup (exported ${backup.exportedAt}).`
        ),
        ...next.activities,
      ];
      kitamoRepository.writeAll(next);
      setDb(next);
      toast.success('Data berhasil direstore dari file backup JSON.');
    },
    [currentUser, db]
  );

  // --- EVENTS ---
  const createEvent = useCallback(
    (data: Omit<Event, 'id' | 'createdAt' | 'updatedAt'>): Event => {
      const now = new Date().toISOString();
      const id = generateId('evt');
      const newEvent: Event = {
        ...data,
        id,
        ceremonies: (data.ceremonies || []).map((c) => ({
          ...c,
          id: c.id || generateId('cer'),
          eventId: id,
        })),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({
        ...prev,
        events: [newEvent, ...prev.events],
        activities: [
          makeActivity(
            currentUser,
            'create',
            'events',
            id,
            `Membuat event baru "${newEvent.name}".`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Event baru berhasil ditambahkan.');
      return newEvent;
    },
    [commitDb, currentUser]
  );

  const updateEvent = useCallback(
    (id: string, partial: Partial<Omit<Event, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.events.find((e) => e.id === id);
        const statusChanged =
          partial.status && target && partial.status !== target.status;
        return {
          ...prev,
          events: prev.events.map((e) =>
            e.id === id
              ? {
                  ...e,
                  ...partial,
                  ceremonies: partial.ceremonies
                    ? partial.ceremonies.map((c) => ({
                        ...c,
                        id: c.id || generateId('cer'),
                        eventId: id,
                      }))
                    : e.ceremonies,
                  updatedAt: now,
                }
              : e
          ),
          activities: [
            makeActivity(
              currentUser,
              statusChanged ? 'status_change' : 'update',
              'events',
              id,
              statusChanged
                ? `Mengubah status event "${target?.name}" menjadi ${partial.status}.`
                : `Memperbarui detail event "${partial.name ?? target?.name ?? id}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Data event berhasil diperbarui.');
    },
    [commitDb, currentUser]
  );

  const togglePinEvent = useCallback(
    (id: string) => {
      commitDb((prev) => {
        const target = prev.events.find((e) => e.id === id);
        const nextPin = !target?.isPinned;
        return {
          ...prev,
          events: prev.events.map((e) =>
            e.id === id
              ? { ...e, isPinned: nextPin, updatedAt: new Date().toISOString() }
              : e
          ),
          activities: [
            makeActivity(
              currentUser,
              'update',
              'events',
              id,
              `${nextPin ? 'Menyematkan (Pin)' : 'Melepas sematan'} event "${target?.name}".`
            ),
            ...prev.activities,
          ],
        };
      });
    },
    [commitDb, currentUser]
  );

  const softDeleteEvent = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.events.find((e) => e.id === id);
        return {
          ...prev,
          events: prev.events.map((e) =>
            e.id === id
              ? { ...e, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
              : e
          ),
          activities: [
            makeActivity(
              currentUser,
              'delete',
              'events',
              id,
              `Memindahkan event "${target?.name}" ke Trash.`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Event dipindahkan ke Trash.');
    },
    [commitDb, currentUser]
  );

  // --- CLIENTS ---
  const createClient = useCallback(
    (data: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>): Client => {
      const now = new Date().toISOString();
      const newClient: Client = {
        ...data,
        id: generateId('cli'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
        activities: [
          makeActivity(
            currentUser,
            'create',
            'clients',
            newClient.id,
            `Menambahkan klien baru "${newClient.name}".`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Data klien berhasil ditambahkan.');
      return newClient;
    },
    [commitDb, currentUser]
  );

  const updateClient = useCallback(
    (id: string, partial: Partial<Omit<Client, 'id' | 'createdAt'>>) => {
      commitDb((prev) => {
        const target = prev.clients.find((c) => c.id === id);
        return {
          ...prev,
          clients: prev.clients.map((c) =>
            c.id === id
              ? { ...c, ...partial, updatedAt: new Date().toISOString() }
              : c
          ),
          activities: [
            makeActivity(
              currentUser,
              'update',
              'clients',
              id,
              `Memperbarui data klien "${partial.name ?? target?.name ?? id}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Data klien berhasil diperbarui.');
    },
    [commitDb, currentUser]
  );

  const softDeleteClient = useCallback(
    (id: string): { ok: boolean; reason?: string } => {
      const relatedEvents = db.events.filter(
        (e) => !e.deletedAt && e.clientId === id
      );
      if (relatedEvents.length > 0) {
        const reason = `Klien masih terhubung dengan ${relatedEvents.length} event aktif. Hapus atau pindahkan event terlebih dahulu.`;
        toast.error(reason);
        return { ok: false, reason };
      }
      const now = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.clients.find((c) => c.id === id);
        return {
          ...prev,
          clients: prev.clients.map((c) =>
            c.id === id
              ? { ...c, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
              : c
          ),
          activities: [
            makeActivity(
              currentUser,
              'delete',
              'clients',
              id,
              `Memindahkan klien "${target?.name}" ke Trash.`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Klien dipindahkan ke Trash.');
      return { ok: true };
    },
    [commitDb, currentUser, db.events]
  );

  // --- FINANCE ---
  const addClientPayment = useCallback(
    (
      data: Omit<ClientPayment, 'id' | 'createdAt' | 'updatedAt' | 'status'>
    ): ClientPayment => {
      const now = new Date().toISOString();
      const payment: ClientPayment = {
        ...data,
        id: generateId('cp'),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => {
        const ev = prev.events.find((e) => e.id === data.eventId);
        return {
          ...prev,
          clientPayments: [payment, ...prev.clientPayments],
          activities: [
            makeActivity(
              currentUser,
              'payment',
              'finance',
              payment.id,
              `Mencatat pembayaran klien ${data.paymentType} Rp ${new Intl.NumberFormat('id-ID').format(data.amount)} untuk "${ev?.name ?? data.eventId}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Pembayaran klien berhasil dicatat.');
      return payment;
    },
    [commitDb, currentUser]
  );

  const cancelClientPayment = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        clientPayments: prev.clientPayments.map((p) =>
          p.id === id
            ? { ...p, status: 'cancelled', updatedAt: new Date().toISOString() }
            : p
        ),
        activities: [
          makeActivity(
            currentUser,
            'update',
            'finance',
            id,
            `Membatalkan transaksi pembayaran klien (${id}).`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Transaksi pembayaran dibatalkan.');
    },
    [commitDb, currentUser]
  );

  const addExpense = useCallback(
    (data: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Expense => {
      const now = new Date().toISOString();
      const exp: Expense = {
        ...data,
        id: generateId('exp'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({
        ...prev,
        expenses: [exp, ...prev.expenses],
        activities: [
          makeActivity(
            currentUser,
            'create',
            'finance',
            exp.id,
            `Mencatat pengeluaran "${exp.title}" sebesar Rp ${new Intl.NumberFormat('id-ID').format(exp.amount)}.`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Pengeluaran berhasil dicatat.');
      return exp;
    },
    [commitDb, currentUser]
  );

  const softDeleteExpense = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.expenses.find((e) => e.id === id);
        return {
          ...prev,
          expenses: prev.expenses.map((e) =>
            e.id === id
              ? { ...e, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
              : e
          ),
          activities: [
            makeActivity(
              currentUser,
              'delete',
              'finance',
              id,
              `Memindahkan pengeluaran "${target?.title}" ke Trash.`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Pengeluaran dipindahkan ke Trash.');
    },
    [commitDb, currentUser]
  );

  // --- VENDORS ---
  const createVendor = useCallback(
    (data: Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>): Vendor => {
      const now = new Date().toISOString();
      const vendor: Vendor = {
        ...data,
        id: generateId('vnd'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({
        ...prev,
        vendors: [vendor, ...prev.vendors],
        activities: [
          makeActivity(
            currentUser,
            'create',
            'vendors',
            vendor.id,
            `Menambahkan vendor baru "${vendor.name}" (${vendor.category}).`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Vendor baru berhasil ditambahkan.');
      return vendor;
    },
    [commitDb, currentUser]
  );

  const updateVendor = useCallback(
    (id: string, partial: Partial<Omit<Vendor, 'id' | 'createdAt'>>) => {
      commitDb((prev) => {
        const target = prev.vendors.find((v) => v.id === id);
        return {
          ...prev,
          vendors: prev.vendors.map((v) =>
            v.id === id
              ? { ...v, ...partial, updatedAt: new Date().toISOString() }
              : v
          ),
          activities: [
            makeActivity(
              currentUser,
              'update',
              'vendors',
              id,
              `Memperbarui data vendor "${partial.name ?? target?.name ?? id}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Data vendor berhasil diperbarui.');
    },
    [commitDb, currentUser]
  );

  const softDeleteVendor = useCallback(
    (id: string): { ok: boolean; reason?: string } => {
      const linked = db.eventVendors.filter(
        (ev) => !ev.deletedAt && ev.vendorId === id
      );
      if (linked.length > 0) {
        const reason = `Vendor masih digunakan di ${linked.length} penugasan event aktif.`;
        toast.error(reason);
        return { ok: false, reason };
      }
      const now = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.vendors.find((v) => v.id === id);
        return {
          ...prev,
          vendors: prev.vendors.map((v) =>
            v.id === id
              ? { ...v, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
              : v
          ),
          activities: [
            makeActivity(
              currentUser,
              'delete',
              'vendors',
              id,
              `Memindahkan vendor "${target?.name}" ke Trash.`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Vendor dipindahkan ke Trash.');
      return { ok: true };
    },
    [commitDb, currentUser, db.eventVendors]
  );

  const assignVendorToEvent = useCallback(
    (data: Omit<EventVendor, 'id' | 'createdAt' | 'updatedAt'>): EventVendor => {
      const now = new Date().toISOString();
      const evVendor: EventVendor = {
        ...data,
        id: generateId('ev'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => {
        const vendor = prev.vendors.find((v) => v.id === data.vendorId);
        const event = prev.events.find((e) => e.id === data.eventId);
        return {
          ...prev,
          eventVendors: [evVendor, ...prev.eventVendors],
          activities: [
            makeActivity(
              currentUser,
              'assignment',
              'vendors',
              evVendor.id,
              `Menambahkan vendor "${vendor?.name}" ke event "${event?.name}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Vendor berhasil ditambahkan ke event.');
      return evVendor;
    },
    [commitDb, currentUser]
  );

  const updateEventVendor = useCallback(
    (id: string, partial: Partial<Omit<EventVendor, 'id' | 'createdAt'>>) => {
      commitDb((prev) => ({
        ...prev,
        eventVendors: prev.eventVendors.map((ev) =>
          ev.id === id
            ? { ...ev, ...partial, updatedAt: new Date().toISOString() }
            : ev
        ),
      }));
      toast.success('Detail vendor event diperbarui.');
    },
    [commitDb]
  );

  const removeEventVendor = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        eventVendors: prev.eventVendors.map((ev) =>
          ev.id === id
            ? { ...ev, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
            : ev
        ),
      }));
      toast.success('Vendor dihapus dari event.');
    },
    [commitDb, currentUser]
  );

  const addVendorPayment = useCallback(
    (
      data: Omit<VendorPayment, 'id' | 'createdAt' | 'updatedAt' | 'status'>
    ): VendorPayment => {
      const now = new Date().toISOString();
      const vp: VendorPayment = {
        ...data,
        id: generateId('vp'),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => {
        const v = prev.vendors.find((x) => x.id === data.vendorId);
        return {
          ...prev,
          vendorPayments: [vp, ...prev.vendorPayments],
          activities: [
            makeActivity(
              currentUser,
              'payment',
              'vendors',
              vp.id,
              `Mencatat pembayaran vendor ${data.paymentType} Rp ${new Intl.NumberFormat('id-ID').format(data.amount)} ke "${v?.name ?? data.vendorId}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Pembayaran vendor berhasil dicatat.');
      return vp;
    },
    [commitDb, currentUser]
  );

  const cancelVendorPayment = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        vendorPayments: prev.vendorPayments.map((vp) =>
          vp.id === id
            ? { ...vp, status: 'cancelled', updatedAt: new Date().toISOString() }
            : vp
        ),
      }));
      toast.success('Pembayaran vendor dibatalkan.');
    },
    [commitDb]
  );

  // --- CREW ---
  const createCrew = useCallback(
    (data: Omit<Crew, 'id' | 'createdAt' | 'updatedAt'>): Crew => {
      const now = new Date().toISOString();
      const member: Crew = {
        ...data,
        id: generateId('crw'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({
        ...prev,
        crew: [member, ...prev.crew],
        activities: [
          makeActivity(
            currentUser,
            'create',
            'crew',
            member.id,
            `Menambahkan crew baru "${member.name}" (${member.role}).`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Data crew berhasil ditambahkan.');
      return member;
    },
    [commitDb, currentUser]
  );

  const updateCrew = useCallback(
    (id: string, partial: Partial<Omit<Crew, 'id' | 'createdAt'>>) => {
      commitDb((prev) => {
        const target = prev.crew.find((c) => c.id === id);
        return {
          ...prev,
          crew: prev.crew.map((c) =>
            c.id === id
              ? { ...c, ...partial, updatedAt: new Date().toISOString() }
              : c
          ),
          activities: [
            makeActivity(
              currentUser,
              'update',
              'crew',
              id,
              `Memperbarui data crew "${partial.name ?? target?.name ?? id}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Data crew berhasil diperbarui.');
    },
    [commitDb, currentUser]
  );

  const softDeleteCrew = useCallback(
    (id: string): { ok: boolean; reason?: string } => {
      const activeAssignments = db.crewAssignments.filter(
        (ca) => !ca.deletedAt && ca.crewId === id
      );
      if (activeAssignments.length > 0) {
        const reason = `Crew masih memiliki ${activeAssignments.length} penugasan event aktif.`;
        toast.error(reason);
        return { ok: false, reason };
      }
      const now = new Date().toISOString();
      commitDb((prev) => {
        const target = prev.crew.find((c) => c.id === id);
        return {
          ...prev,
          crew: prev.crew.map((c) =>
            c.id === id
              ? { ...c, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
              : c
          ),
          activities: [
            makeActivity(
              currentUser,
              'delete',
              'crew',
              id,
              `Memindahkan crew "${target?.name}" ke Trash.`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Crew dipindahkan ke Trash.');
      return { ok: true };
    },
    [commitDb, currentUser, db.crewAssignments]
  );

  const assignCrewToEvent = useCallback(
    (
      data: Omit<CrewAssignment, 'id' | 'createdAt' | 'updatedAt'>
    ): CrewAssignment => {
      const now = new Date().toISOString();
      const assignment: CrewAssignment = {
        ...data,
        id: generateId('ca'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => {
        const member = prev.crew.find((c) => c.id === data.crewId);
        const event = prev.events.find((e) => e.id === data.eventId);
        return {
          ...prev,
          crewAssignments: [assignment, ...prev.crewAssignments],
          activities: [
            makeActivity(
              currentUser,
              'assignment',
              'crew',
              assignment.id,
              `Menugaskan "${member?.name}" (${data.roleOnEvent}) ke event "${event?.name}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Crew berhasil ditugaskan ke event.');
      return assignment;
    },
    [commitDb, currentUser]
  );

  const updateCrewAssignment = useCallback(
    (id: string, partial: Partial<Omit<CrewAssignment, 'id' | 'createdAt'>>) => {
      commitDb((prev) => ({
        ...prev,
        crewAssignments: prev.crewAssignments.map((ca) =>
          ca.id === id
            ? { ...ca, ...partial, updatedAt: new Date().toISOString() }
            : ca
        ),
      }));
      toast.success('Penugasan crew diperbarui.');
    },
    [commitDb]
  );

  const removeCrewAssignment = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commitDb((prev) => ({
        ...prev,
        crewAssignments: prev.crewAssignments.map((ca) =>
          ca.id === id
            ? { ...ca, deletedAt: now, deletedBy: currentUser?.name ?? 'User' }
            : ca
        ),
      }));
      toast.success('Penugasan crew dihapus.');
    },
    [commitDb, currentUser]
  );

  const addCrewPayment = useCallback(
    (
      data: Omit<CrewPayment, 'id' | 'createdAt' | 'updatedAt' | 'status'>
    ): CrewPayment => {
      const now = new Date().toISOString();
      const cp: CrewPayment = {
        ...data,
        id: generateId('crp'),
        status: 'active',
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => {
        const member = prev.crew.find((c) => c.id === data.crewId);
        return {
          ...prev,
          crewPayments: [cp, ...prev.crewPayments],
          activities: [
            makeActivity(
              currentUser,
              'payment',
              'crew',
              cp.id,
              `Membayar honor Rp ${new Intl.NumberFormat('id-ID').format(data.amount)} untuk crew "${member?.name}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Pembayaran honor crew dicatat.');
      return cp;
    },
    [commitDb, currentUser]
  );

  const cancelCrewPayment = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        crewPayments: prev.crewPayments.map((cp) =>
          cp.id === id
            ? { ...cp, status: 'cancelled', updatedAt: new Date().toISOString() }
            : cp
        ),
      }));
      toast.success('Pembayaran honor crew dibatalkan.');
    },
    [commitDb]
  );

  const recordAttendance = useCallback(
    (data: Omit<Attendance, 'id' | 'createdAt' | 'updatedAt'>): Attendance => {
      const now = new Date().toISOString();
      let resultRecord!: Attendance;
      commitDb((prev) => {
        const existing = prev.attendance.find(
          (a) => !a.deletedAt && a.crewAssignmentId === data.crewAssignmentId
        );
        const member = prev.crew.find((c) => c.id === data.crewId);
        const event = prev.events.find((e) => e.id === data.eventId);

        if (existing) {
          resultRecord = { ...existing, ...data, updatedAt: now };
          return {
            ...prev,
            attendance: prev.attendance.map((a) =>
              a.id === existing.id ? resultRecord : a
            ),
            activities: [
              makeActivity(
                currentUser,
                'attendance',
                'crew',
                existing.id,
                `Memperbarui absensi "${member?.name}" (${data.status}) di "${event?.name}".`
              ),
              ...prev.activities,
            ],
          };
        } else {
          resultRecord = {
            ...data,
            id: generateId('att'),
            createdAt: now,
            updatedAt: now,
          };
          return {
            ...prev,
            attendance: [resultRecord, ...prev.attendance],
            activities: [
              makeActivity(
                currentUser,
                'attendance',
                'crew',
                resultRecord.id,
                `Mencatat absensi "${member?.name}" (${data.status}) di "${event?.name}".`
              ),
              ...prev.activities,
            ],
          };
        }
      });
      toast.success('Absensi crew berhasil disimpan.');
      return resultRecord;
    },
    [commitDb, currentUser]
  );

  // --- USERS & ROLES ---
  const createUser = useCallback(
    (data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): User => {
      const now = new Date().toISOString();
      const initials = data.name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase() ?? '')
        .join('');
      const newUser: User = {
        ...data,
        avatarInitials: initials || 'US',
        id: generateId('usr'),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        activities: [
          makeActivity(
            currentUser,
            'create',
            'users',
            newUser.id,
            `Membuat akun pengguna demo "${newUser.name}" (${ROLE_LABELS[newUser.roleId]}).`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Pengguna demo berhasil ditambahkan.');
      return newUser;
    },
    [commitDb, currentUser]
  );

  const updateUser = useCallback(
    (id: string, partial: Partial<Omit<User, 'id' | 'createdAt'>>) => {
      commitDb((prev) => {
        const target = prev.users.find((u) => u.id === id);
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === id
              ? { ...u, ...partial, updatedAt: new Date().toISOString() }
              : u
          ),
          activities: [
            makeActivity(
              currentUser,
              'update',
              'users',
              id,
              `Memperbarui pengguna "${partial.name ?? target?.name ?? id}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Data pengguna berhasil diperbarui.');
    },
    [commitDb, currentUser]
  );

  const deleteUser = useCallback(
    (id: string): { ok: boolean; reason?: string } => {
      if (currentUser?.id === id) {
        const reason = 'Tidak dapat menghapus akun yang sedang digunakan.';
        toast.error(reason);
        return { ok: false, reason };
      }
      commitDb((prev) => {
        const target = prev.users.find((u) => u.id === id);
        return {
          ...prev,
          users: prev.users.filter((u) => u.id !== id),
          activities: [
            makeActivity(
              currentUser,
              'delete',
              'users',
              id,
              `Menghapus pengguna demo "${target?.name ?? id}".`
            ),
            ...prev.activities,
          ],
        };
      });
      toast.success('Pengguna berhasil dihapus.');
      return { ok: true };
    },
    [commitDb, currentUser]
  );

  const updateRolePermissions = useCallback(
    (roleId: RoleId, permissions: PermissionKey[]) => {
      commitDb((prev) => ({
        ...prev,
        roles: prev.roles.map((r) =>
          r.id === roleId ? { ...r, permissions } : r
        ),
        activities: [
          makeActivity(
            currentUser,
            'update',
            'users',
            roleId,
            `Memperbarui matrix permission untuk role ${ROLE_LABELS[roleId]}.`
          ),
          ...prev.activities,
        ],
      }));
      toast.success(`Permission role ${ROLE_LABELS[roleId]} diperbarui.`);
    },
    [commitDb, currentUser]
  );

  // --- TRASH ---
  const restoreTrashedItem = useCallback(
    (
      entity: 'events' | 'clients' | 'vendors' | 'crew' | 'expenses',
      id: string
    ) => {
      commitDb((prev) => ({
        ...prev,
        [entity]: (prev[entity] as Array<{ id: string; deletedAt?: string; deletedBy?: string }>).map(
          (item) =>
            item.id === id
              ? { ...item, deletedAt: undefined, deletedBy: undefined }
              : item
        ),
        activities: [
          makeActivity(
            currentUser,
            'restore',
            'trash',
            id,
            `Memulihkan data ${entity} (${id}) dari Trash.`
          ),
          ...prev.activities,
        ],
      }));
      toast.success('Data berhasil dipulihkan dari Trash.');
    },
    [commitDb, currentUser]
  );

  const permanentDeleteTrashedItem = useCallback(
    (
      entity: 'events' | 'clients' | 'vendors' | 'crew' | 'expenses',
      id: string
    ) => {
      commitDb((prev) => {
        const next: KitamoDatabase = {
          ...prev,
          [entity]: (prev[entity] as Array<{ id: string }>).filter(
            (item) => item.id !== id
          ),
          activities: [
            makeActivity(
              currentUser,
              'permanent_delete',
              'trash',
              id,
              `Menghapus permanen data ${entity} (${id}).`
            ),
            ...prev.activities,
          ],
        };
        if (entity === 'events') {
          next.clientPayments = prev.clientPayments.filter(
            (p) => p.eventId !== id
          );
          next.eventVendors = prev.eventVendors.filter(
            (ev) => ev.eventId !== id
          );
          next.vendorPayments = prev.vendorPayments.filter(
            (vp) => vp.eventId !== id
          );
          next.crewAssignments = prev.crewAssignments.filter(
            (ca) => ca.eventId !== id
          );
          next.crewPayments = prev.crewPayments.filter(
            (cp) => cp.eventId !== id
          );
          next.attendance = prev.attendance.filter((a) => a.eventId !== id);
        }
        return next;
      });
      toast.success('Data berhasil dihapus secara permanen.');
    },
    [commitDb, currentUser]
  );

  const value: KitamoContextValue = {
    db,
    isHydrated,
    currentUser,
    currentPermissions,
    hasPermission,
    loginDemo,
    loginAsUser,
    logout,
    toggleTheme,
    setTheme,
    updateSettings,
    resetDemoData,
    restoreBackup,
    createEvent,
    updateEvent,
    togglePinEvent,
    softDeleteEvent,
    createClient,
    updateClient,
    softDeleteClient,
    addClientPayment,
    cancelClientPayment,
    addExpense,
    softDeleteExpense,
    createVendor,
    updateVendor,
    softDeleteVendor,
    assignVendorToEvent,
    updateEventVendor,
    removeEventVendor,
    addVendorPayment,
    cancelVendorPayment,
    createCrew,
    updateCrew,
    softDeleteCrew,
    assignCrewToEvent,
    updateCrewAssignment,
    removeCrewAssignment,
    addCrewPayment,
    cancelCrewPayment,
    recordAttendance,
    createUser,
    updateUser,
    deleteUser,
    updateRolePermissions,
    restoreTrashedItem,
    permanentDeleteTrashedItem,
    logActivity,
  };

  return (
    <KitamoContext.Provider value={value}>{children}</KitamoContext.Provider>
  );
}

export function useKitamo(): KitamoContextValue {
  const ctx = useContext(KitamoContext);
  if (!ctx) {
    throw new Error('useKitamo must be used inside KitamoProvider');
  }
  return ctx;
}
