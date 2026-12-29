# SI-KEMARI — Portal Akademik & Manajemen Kelas

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=vigarp_si-kemari&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=vigarp_si-kemari)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=vigarp_si-kemari&metric=coverage)](https://sonarcloud.io/summary/new_code?id=vigarp_si-kemari)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=vigarp_si-kemari&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=vigarp_si-kemari)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=vigarp_si-kemari&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=vigarp_si-kemari)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=vigarp_si-kemari&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=vigarp_si-kemari)
[![Duplicated Lines (%)](https://sonarcloud.io/api/project_badges/measure?project=vigarp_si-kemari&metric=duplicated_lines_density)](https://sonarcloud.io/summary/new_code?id=vigarp_si-kemari)

**Live Demo:** https://sife003.vercel.app

Aplikasi web **SI-KEMARI** (*"Sistem Informasi Kelas: Biar Ga Usah Kesana-Kemari"*) untuk portal akademik & manajemen kelas **multi-semester dan multi-kelas** — hasil migrasi dari `sife003` ke **Nuxt (compatibilityVersion 4) + TypeScript strict + Nuxt UI v3 + Drizzle ORM (Turso/libSQL) + PWA**.

---

## Tech Stack

- **Framework:** Nuxt 3 (`compatibilityVersion: 4`), Nitro, Vue 3, TypeScript strict
- **UI & Styling:** `@nuxt/ui` v3, Tailwind CSS v4 (tema biru `primary: 'blue'`, neutral `slate`, dark & light mode)
- **Database:** Drizzle ORM + `@libsql/client` (Turso Cloud di produksi, fallback SQLite lokal `data/sikemari.db`)
- **Kalender & PWA:** FullCalendar 6 (`@fullcalendar/vue3`, `daygrid`, `interaction`), `@vite-pwa/nuxt` (`NetworkFirst` runtime caching)
- **Autentikasi & Keamanan:** JWT HTTP-only cookie (`jose` `HS256`), `bcryptjs`, enkripsi token **AES-256-GCM**, validasi **Zod**, optional Cloudflare Turnstile, SSRF path allowlist
- **Observability, Kualitas & Testing:** `@vercel/speed-insights/nuxt`, Vitest + `@vitest/coverage-v8`, ESLint (`@nuxt/eslint` v10), SonarQube Cloud (`sonar-project.properties`)

---

## Fitur Utama

### 1. Portal Publik (`/`)
- **Navbar & Konteks Dinamis:** Brand kelas dinamis, dropdown tautan LMS/Prodi/Kampus, pemilih semester & kelas, serta toggle tema gelap/terang.
- **Title & Footer Dinamis:** Judul tab browser otomatis mengikuti kode kelas aktif (`04SIFE003 — Portal Akademik`).
- **Jadwal Perkuliahan 2 Kolom:** Kolom kiri **MENTARI (ONLINE)** dan kolom kanan **TATAP MUKA DI KELAS** lengkap dengan chip `Pertemuan`, `SKS`, ruang kelas (`V.931`), dosen, jam, tautan langsung Mentari/Presensi, serta highlight *last visited* yang hilang saat klik luar.
- **Agenda & Tugas Kelas:** Filter pekan aktif / semua pekan, badge ukuran nyaman, tenggat waktu, serta **smart clipboard copy** (blok kartu lalu `Ctrl+C` otomatis menghasilkan teks terstruktur).
- **Kalender Akademik (FullCalendar 6):** Tema gelap/terang konsisten, filter kategori (`Event`, `Prodi`, `Kampus`, `Nasional`), dan modal rincian event.
- **Navigasi Nyaman:** Tombol mengambang **Back-to-Top** di seluruh halaman dan favicon toga biru.

### 2. Telemetri Mentari (`/telemetri`)
- **Koneksi Token Aman:** Mendukung raw JWT, Bearer token, maupun JSON array `localStorage.getItem("access")` (opsional disimpan terenkripsi **AES-256-GCM** di akun).
- **Auto-Scan & 4 Tab Modul:** Memindai otomatis saat ganti mata kuliah/pertemuan (dilengkapi cache & *race-condition guard*), tab interaktif **Pre-Test / Forum Diskusi / Post-Test / Kuesioner**, serta tautan langsung ke topik LMS.
- **Radar Pribadi & Mode Cek NIM:** Ringkasan kelayakan (`Memenuhi Syarat`, `Pertemuan Selesai` saat Post-Test & Kuesioner tuntas walau forum dikunci, `Forum Terkunci`, atau `Belum Memenuhi`), progress bar target `2x`, filter topik, dan riwayat balasan bersarang (termasuk umpan balik dosen).
- **Grafik Aktivitas & Tabel Keaktifan Kelas:** Stacked bar chart harian (Mahasiswa vs Dosen), 4 kartu KPI kelas, filter `Semua / Perlu Diingatkan / Lengkap`, pencarian nama/NIM, serta pesan informatif saat forum sudah dikunci oleh dosen.

### 3. Portal Mahasiswa (`/mahasiswa`)
- Rekap presensi pribadi per mata kuliah, pengelolaan profil, ganti password, dan penyimpanan token Mentari terenkripsi.

### 4. Zona Pengurus (`/pengurus`) & m-Hadir (`/pengurus/presensi`)
- **Agenda:** CRUD agenda per kelas dan pekan.
- **Mahasiswa:** Smart Paste dari Excel/CSV/TSV, pencarian nama/NIM, tombol edit/hapus, serta pemetaan **mata kuliah untuk mahasiswa revisi/tamu** (`guestCourseIds`) yang otomatis memfilter daftar di **m-Hadir**.
- **MK & Dosen:** CRUD dosen & mata kuliah lengkap dengan kolom **ruang (`room`)**.
- **Kalender:** Daftar event dikelompokkan per bulan dengan urutan **terbaru paling atas**.
- **Semester & Kelas:** Manajemen multi-semester, multi-kelas, dan salin anggota kelas antar semester.
- **m-Hadir Offline-First:** Pencatatan presensi per pertemuan dengan dukungan offline queue, sinkronisasi otomatis saat kembali online, dan generator laporan WhatsApp.

### 5. Keamanan & Kualitas (Aikido-style)
- JWT disimpan di **HTTP-only cookie** (`SameSite=Lax`, `Secure` di produksi) tanpa hardcoded secret produksi.
- Token Mentari opsional dienkripsi **AES-256-GCM** dengan random IV.
- Proxy `/api/mentari` menerapkan **SSRF path allowlist** ketat (`server/utils/mentari-allowlist.ts`) dan timeout 15 detik.
- Validasi seluruh input API dengan **Zod** dan proteksi header keamanan (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) via `server/middleware/security-headers.ts` & `vercel.json`.
- Upsert mahasiswa di `admin.repo.ts` **tidak pernah menimpa `passwordHash` atau `encryptedMentariToken`** milik akun yang sudah ada.
- Zero `v-html` pada seluruh komponen Vue (output teks HTML disanitasi via `stripHtmlToPlainText()`).

---

## Arsitektur Proyek (Clean Architecture & Modular)

```text
app/
  assets/css/       # Tailwind v4 + global FullCalendar dark/light theme overrides
  components/       # Komponen modular (layout/, portal/, telemetri/, admin/)
  composables/      # State & orchestration layer (useAuth, useAcademicContext, usePortalData, useTelemetri, useAttendance, useLastVisited)
  layouts/          # Layout default dengan dynamic titleTemplate, navbar, footer & BackToTop
  middleware/       # Route guards (auth, admin)
  pages/            # /, /telemetri, /mahasiswa, /login, /pengurus, /pengurus/presensi
shared/
  schemas/          # Skema validasi Zod bersama client & server
  types/            # Kontrak tipe domain & API
  utils/            # Utilitas deterministik murni (week, mentari-parser, telemetri-analytics, agenda-copy, html-text, smart-paste, phone, whatsapp-formatter)
server/
  api/              # Thin Nitro route handlers
  services/         # Business logic (auth, enkripsi token Mentari)
  repositories/     # Data access layer (Drizzle ORM)
  database/         # Schema (12 tabel), client singleton, auto-migrasi aman, seeder sife003 & demo
  middleware/       # Security headers global
  utils/            # Crypto, JWT, bcrypt, SSRF allowlist, Turnstile, Zod HTTP parser
scripts/
  db-cli.mjs        # CLI aman untuk check, reset, seed sife003, seed-demo & clean-demo
tests/unit/         # Unit tests Vitest + v8 coverage
```

---

## Struktur Database

Skema database (`server/database/schema.ts`) terdiri dari **12 tabel** yang mendukung banyak semester dan banyak kelas secara relasional:

```mermaid
erDiagram
    semesters ||--o{ classes : "memiliki"
    semesters ||--o{ academic_calendar : "mencatat"
    classes ||--o{ academic_calendar : "opsional scope"
    classes ||--o{ class_members : "beranggotakan"
    users ||--o{ class_members : "terdaftar di"
    lecturers ||--o{ courses : "mengampu"
    classes ||--o{ courses : "memiliki"
    classes ||--o{ schedule_weeks : "memiliki"
    schedule_weeks ||--o{ schedule_items : "berisi"
    courses ||--o{ schedule_items : "dijadwalkan"
    classes ||--o{ agendas : "memiliki"
    courses ||--o{ agendas : "terkait"
    classes ||--o{ attendance_sessions : "membuka"
    courses ||--o{ attendance_sessions : "presensi"
    attendance_sessions ||--o{ attendance_records : "mencatat"
    users ||--o{ attendance_records : "hadir"

    semesters {
        text id PK
        text code UK
        text name
        boolean is_active
    }
    classes {
        text id PK
        text code UK
        text name
        text semester_id FK
        boolean is_default
    }
    users {
        text id PK
        text username UK
        text nim UK
        text full_name
        text role
        text encrypted_mentari_token
    }
    class_members {
        text id PK
        text class_id FK
        text user_id FK
        text member_role
        boolean is_guest
        text guest_course_ids
    }
    lecturers {
        text id PK
        text name
        text phone
        text email
    }
    courses {
        text id PK
        text class_id FK
        text code
        text name
        int sks
        text time_slot
        text room
        text lecturer_id FK
    }
    schedule_weeks {
        text id PK
        text class_id FK
        text week_code
        real sort_order
        text label
        text daring_start_date
        text daring_end_date
        text luring_date
    }
    schedule_items {
        text id PK
        text week_id FK
        text course_id FK
        text mode
        text meetings_json
        text time_override
    }
    agendas {
        int id PK
        text class_id FK
        text course_id FK
        text week_code
        int meeting_no
        text title
        text deadline_type
        text deadline_date
        boolean is_completed
    }
    attendance_sessions {
        text id PK
        text class_id FK
        text course_id FK
        text date
        int meeting_no
    }
    attendance_records {
        int id PK
        text session_id FK
        text user_id FK
        text status
        text note
    }
    academic_calendar {
        int id PK
        text semester_id FK
        text class_id FK
        text title
        text category
        text start_date
        text end_date
        text color
    }
```

> Kolom baru seperti `courses.room` akan otomatis ditambahkan via auto-migrasi aman di `server/database/bootstrap.ts` (`ensureDatabaseTables`) tanpa perlu menghapus data eksisting.

---

## Panduan Instalasi & CLI Database

### 1. Setup Lokal

```bash
npm install
cp .env.example .env
npm run dev            # Dev server lokal (fallback SQLite: data/sikemari.db)
```

### 2. Perintah Database (`scripts/db-cli.mjs`)

```bash
npm run db:check                                     # Cek koneksi DB & jumlah baris semua tabel
npm run db:seed                                      # Buat skema, admin default & impor JSON sife003
npm run db:reset -- --confirm-reset                  # Reset tabel lokal & buat ulang skema
npm run db:reset -- --confirm-reset --force-remote   # Reset tabel Turso remote (eksplisit)
```

### 3. Seeder Simulasi Padat (Opsional & Reversible)

Untuk menguji UX dengan data padat (2 semester, 3 kelas, 8 dosen, 16 mata kuliah ber-ruang, 15 pekan, 80 jadwal, 20 agenda, 22 event kalender, 20 akun demo, 10 sesi & 180 record presensi — seluruh ID berprefix `demo-`):

```bash
# Database lokal (SQLite)
npm run db:seed:demo
npm run db:clean:demo                                # Hapus hanya data demo-*, akun admin tetap aman

# Turso Cloud (sesuai .env)
npm run db:seed:demo -- --force-remote
npm run db:clean:demo -- --force-remote
```

**Akun uji simulasi** (password: `demo1234`):
- Pengurus: `pengurus_demo` / `sekretaris_demo`
- Mahasiswa: `241011700001` s.d. `241011700018`

---

## Arsitektur CI/CD & Auto-Deployment

```mermaid
flowchart LR
    A["Local (git push main)"] --> B["GitHub Repo (vigarp/si-kemari)"]
    B --> C["GitHub Actions (sonar.yml)"]
    C -->|"Test + Coverage + Scan"| D["SonarQube Cloud"]
    B --> E["Vercel (region sin1)"]
    E -->|"Nuxt Build + Speed Insights"| F["https://sife003.vercel.app"]
    F -->|"libSQL HTTP"| G["Turso Cloud"]
```

| Komponen | Kapan Berjalan | Fungsi Utama |
| :--- | :--- | :--- |
| **`.github/workflows/sonar.yml`** | Setiap push / PR ke `main` | Menjalankan `npm ci` (Node 24), `typecheck`, `lint`, `test:coverage`, dan upload laporan `lcov.info` ke SonarQube Cloud. |
| **SonarQube Cloud** | Setelah CI selesai | Menjaga Quality Gate, coverage, duplikasi, maintainability, reliability, dan security rating. |
| **Vercel (`vercel.json`)** | Otomatis saat push `main` | Build & deploy Nuxt di region `sin1`, memasang security headers & mengumpulkan metrik **Speed Insights**. |
| **Turso Cloud** | *Runtime* produksi | Menyimpan 12 tabel relasional via `@libsql/client` (auto-bootstrap & single-stream reset). |

---

## Pengujian & Kualitas Kode

```bash
npm run typecheck      # Pemeriksaan TypeScript strict (nuxt typecheck)
npm run lint           # Pemeriksaan ESLint (@nuxt/eslint v10)
npm run test:coverage  # Unit test Vitest + v8 coverage report
npm run build          # Build produksi + PWA service worker
```
