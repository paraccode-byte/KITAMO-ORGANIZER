# KITAMO ORGANIZER
## Wedding & Event Organizer Management Dashboard

Aplikasi web demo **frontend-only** untuk manajemen operasional Wedding Organizer (WO) dan Event Organizer (EO) secara terintegrasi, responsif, dan siap dipresentasikan.

---

## 1. Deskripsi Aplikasi
**KITAMO ORGANIZER** mengelola seluruh siklus operasional WO/EO:
- Dashboard analitik operasional & keuangan real-time.
- Manajemen event, multi-prosesi (Lamaran, Akad Nikah, Resepsi, dll), prioritas, dan kalender (Monthly, Weekly, List).
- Database master klien dengan kalkulasi nilai kontrak dan piutang otomatis.
- Keuangan lengkap: pembayaran klien (DP, cicilan, pelunasan), pengeluaran, estimasi vs profit aktual tanpa penghitungan ganda.
- Manajemen vendor partner, penugasan per event (Include/Exclude/Add-on), margin vendor, dan pembayaran vendor.
- Manajemen crew, jadwal bulanan, **deteksi bentrok jadwal otomatis**, honor crew, dan absensi.
- Global Search (`Ctrl + K`), Laporan & Export (CSV, Excel `.xlsx`, PDF), Backup/Restore JSON, Activity Log, dan Trash (Soft Delete).

---

## 2. Teknologi
| Teknologi | Penggunaan |
|---|---|
| Next.js 14 (App Router) | Framework utama |
| TypeScript | Type-safety & model data |
| Tailwind CSS | Styling & Design Tokens (Sage Green, Ivory, Cream, Light/Dark Mode) |
| Lucide React | Ikon antarmuka |
| Recharts | Visualisasi grafik interaktif + toggle tampilan tabel |
| date-fns | Pengelolaan kalender & tanggal |
| SheetJS (`xlsx`) | Export Excel `.xlsx` |
| jsPDF + jspdf-autotable | Export PDF profesional |
| Sonner | Notifikasi Toast |
| `localStorage` | Penyimpanan data demo lokal di browser |

---

## 3. Persyaratan Instalasi & Cara Menjalankan
Pastikan **Node.js 18+** dan **npm** telah terpasang.

```bash
# 1. Install dependencies
npm install

# 2. Jalankan mode development
npm run dev
```
Buka `http://localhost:3000` di browser.

---

## 4. Cara Build & Quality Check
```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

---

## 5. Deployment ke Vercel
Aplikasi ini 100% *frontend-only* (tanpa server database runtime), sehingga dapat langsung di-deploy ke Vercel:
1. Push repository ke GitHub/GitLab.
2. Import project di [vercel.com](https://vercel.com).
3. Build command: `npm run build`, Output directory: `.next` (default Next.js).
4. Klik **Deploy**.

---

## 6. Struktur Folder
```text
src/
├── app/                 # Routing Next.js App Router (/login, /dashboard, /events, /clients, /calendar, /finance, /vendors, /crew, /reports, /activity, /settings)
├── components/
│   ├── ui/              # Komponen dasar reusable (Button, Card, Input, Select, Modal, Badge, ConfirmDialog, EmptyState, Skeleton)
│   ├── layout/          # AppShell (Sidebar collapsible, Drawer mobile, Topbar, GlobalSearchModal)
│   ├── shared/          # BrandLogo, StatCard, Pagination
│   └── charts/          # ChartContainer & DashboardCharts (Recharts + table toggle)
├── features/            # Context state & modul fitur (KitamoContext, EventForm, FinanceSubNav, CrewSubNav, SettingsSubNav)
├── repositories/        # Abstraksi penyimpanan (StorageAdapter & kitamoRepository)
├── services/            # Business logic (financeService, crewConflictService, exportService, backupService)
├── data/                # Seed data realistis (18 event wilayah Makassar, Gowa, Maros, Takalar)
├── config/              # Konstanta brand, kategori, dan matrix permission default
├── types/               # Definisi TypeScript interfaces
└── utils/               # Formatter Rupiah, tanggal (Asia/Makassar), ID generator
```

---

## 7. Data Storage Lokal & Seed Data
Saat pertama kali dibuka, aplikasi otomatis menginisialisasi data demo ke `localStorage` dengan key `kitamo_organizer_db_v1`:
- **18 Event realistis** (status Inquiry, Deal, Persiapan, Berlangsung, Selesai, Dibatalkan).
- **12 Klien**, **12 Vendor**, **18 Crew**, transaksi pembayaran klien, pengeluaran, pembayaran vendor, honor, absensi, dan contoh **bentrok jadwal crew** pada `10/01/2027` untuk demonstrasi fitur deteksi konflik.
- Untuk mereset ke kondisi awal, buka **Pengaturan → General Settings → Reset Data Demo**.

---

## 8. Akun Demo (Simulasi Multi-User & RBAC)
| Role | Username | Password Demo | Deskripsi |
|---|---|---|---|
| Owner | `owner` | `kitamo123` | Akses penuh seluruh modul & pengaturan |
| Admin | `admin` | `admin123` | Manajemen event, klien, vendor, dan penugasan crew |
| Finance | `finance` | `finance123` | Keuangan, pembayaran klien/vendor, laporan & export |
| Crew Coordinator | `crew` | `crew123` | Master crew, jadwal, deteksi bentrok, dan absensi |

> **Catatan Keterbatasan Frontend-Only:** Login dan pengaturan hak akses pada aplikasi ini adalah simulasi di sisi browser (*client-side*) untuk kebutuhan demo produk. Aplikasi ini tidak menggunakan autentikasi server atau enkripsi produksi.

---

## 9. Backup & Restore
Buka `/settings/backup`:
- **Download Backup JSON:** Mengunduh seluruh database lokal termasuk relasi ID ke file `.json`.
- **Restore JSON:** Mengunggah file backup `.json`, memvalidasi struktur dan jumlah data sebelum menimpa database lokal.

---

## 10. Panduan Migrasi ke Backend & SQLite
Arsitektur aplikasi memisahkan UI dari penyimpanan melalui `StorageAdapter` (`src/repositories/storageAdapter.ts`) dan `kitamoRepository` (`src/repositories/kitamoRepository.ts`).
Untuk bermigrasi ke backend nyata dengan **SQLite** (mis. Prisma/Drizzle + SQLite/Turso atau API REST/Next.js Route Handlers):
1. Buat skema tabel SQLite sesuai entity di `src/types/index.ts` (`users`, `roles`, `clients`, `events`, `event_ceremonies`, `client_payments`, `expenses`, `vendors`, `event_vendors`, `vendor_payments`, `crew`, `crew_assignments`, `crew_payments`, `attendance`, `activity_logs`, `app_settings`).
2. Buat API Route Handlers atau Server Actions yang terhubung ke SQLite.
3. Ganti implementasi `LocalStorageAdapter` dengan `ApiStorageAdapter` yang memanggil endpoint backend tersebut, tanpa perlu mengubah komponen UI atau logic kalkulasi di `src/services/`.
