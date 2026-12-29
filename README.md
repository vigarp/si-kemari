# SI-KEMARI

Portal Akademik & Manajemen Kelas **Multi-Semester & Multi-Kelas** — hasil migrasi dari `sife003` ke **Nuxt (compatibilityVersion 4) + TypeScript strict + Nuxt UI v3 + Drizzle ORM (Turso/libSQL) + PWA**.

## Arsitektur (Clean Architecture & Modular)

```text
app/                # Presentation layer (pages, layouts, components, composables, middleware)
shared/             # Pure domain layer (types, Zod schemas, deterministic pure utils)
server/
  api/              # Thin Nitro route handlers (auth, context, schedule, agenda, calendar, presensi, mentari, admin)
  services/         # Business logic (auth, Mentari token encryption)
  repositories/     # Data access layer (Drizzle ORM queries)
  database/         # Schema (12 tables), client singleton, idempotent bootstrap & sife003 seeder
  middleware/       # Global security headers
  utils/            # Security primitives (AES-256-GCM, JWT jose, bcrypt, SSRF allowlist, Turnstile, Zod HTTP)
tests/unit/         # Unit tests with Vitest + v8 coverage
```

## Standar Kualitas & Keamanan
- **SonarQube-friendly**: fungsi kecil & terfokus, strict TypeScript (`no-explicit-any`), zero `v-html`, ESLint `@nuxt/eslint`.
- **Aikido Security**:
  - JWT disimpan di **HTTP-only cookie** (`SameSite=Lax`, `Secure` di produksi) via `jose` (`HS256`) tanpa hardcoded secret produksi.
  - Token Mentari opsional di akun mahasiswa dienkripsi **AES-256-GCM** dengan random IV.
  - Proxy `/api/mentari` menerapkan **SSRF path allowlist** ketat (`server/utils/mentari-allowlist.ts`) dan timeout 15 detik.
  - Validasi seluruh input API dengan **Zod**.
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) via `server/middleware/security-headers.ts` dan `vercel.json`.
  - Upsert mahasiswa di `admin.repo.ts` **tidak pernah menimpa `passwordHash` atau `encryptedMentariToken`** milik akun yang sudah ada.
- **PWA & Mobile-First**: `@vite-pwa/nuxt` (autoUpdate, manifest lengkap, runtime caching `NetworkFirst`).

## Perintah Utama

```bash
npm install
cp .env.example .env
npm run dev            # Jalankan dev server lokal (fallback SQLite: data/sikemari.db)
npm run test:coverage  # Jalankan unit test + v8 coverage report
npm run typecheck      # Pemeriksaan TypeScript strict
npm run lint           # Pemeriksaan ESLint
npm run build          # Build produksi + PWA service worker
npm run db:check       # Cek konektivitas DB (Turso / SQLite lokal) & jumlah baris tabel
npm run db:reset -- --confirm-reset                 # Bersihkan tabel lokal & buat ulang skema
npm run db:reset -- --confirm-reset --force-remote  # Bersihkan tabel Turso remote (eksplisit)
npm run db:seed        # Buat skema, admin default & impor JSON sife003 (opsional --source=...)
```

## Migrasi Data Awal dari `sife003`
Fungsi idempoten `seedFromSife003Data(db, { schedule, attendance, holidays })` tersedia di `server/database/bootstrap.ts` untuk mengimpor JSON `sife003` (`schedule.json`, `attendance-initial.json`, `holidays.json`) ke semester `20261` dan kelas `03SIFE003`.
