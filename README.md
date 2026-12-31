# Project Showcase CSSE

Katalog karya mahasiswa **Computer Science & Software Engineering, BINUS University**. Publik menjelajahi proyek yang sudah ditinjau; mahasiswa mengirim dan mengelola proyeknya; satu admin meninjau, menerbitkan, atau menolak dengan alasan tertulis.

Tampilan mengikuti desain **Project Showcase CSSE — Modern**, dengan mode terang/gelap dan layout responsif.

**Production:** https://creaxide.github.io/project-showcase/ (GitHub Pages, deploy dari branch `gh-pages` lewat `npm run deploy:pages`). E2E live terhadap URL produksi lulus 63 assertion.

## Fitur

- **Katalog publik (`/`)** — hanya proyek `approved`; pencarian judul/deskripsi/tech, filter kategori, status pengerjaan, dan teknologi, urutan Terbaru/Terlama/Judul A–Z, paginasi 6 kartu per halaman. Tanpa like, komentar, atau view count.
- **Detail proyek (`/projects/:id`)** — video showcase dengan prioritas **YouTube → unggahan langsung → Google Drive**, galeri screenshot, deskripsi + blok `Fitur Utama:`, tech stack, tim, tautan proyek. Proyek pending/rejected hanya terlihat oleh pemilik dan admin.
- **Autentikasi (`/login`)** — email/kata sandi, daftar akun, dan tombol Google OAuth. Reset kata sandi lewat email. Mode demo lokal tersedia bila env Supabase kosong.
- **Profil mahasiswa (`/profile`)** — Nama Lengkap, NIM, Angkatan (opsional), GitHub, LinkedIn; wajib dilengkapi sebelum mengirim proyek pertama.
- **Kirim / edit proyek (`/submit`, `/projects/:id/edit`)** — template seragam, unggah thumbnail/galeri/video ke Supabase Storage atau tautkan file Google Drive, tech tag bebas, anggota tim, pratinjau kartu live, dan checklist kelengkapan. Edit proyek `approved` langsung tayang; edit proyek `rejected` mengajukan ulang (`pending`).
- **Proyek Saya (`/dashboard`)** — statistik status, daftar pengajuan, alasan penolakan admin, edit, hapus, dan ajukan ulang.
- **Admin (`/admin`, `/admin/projects`)** — antrean tinjauan dengan panel verifikasi media, setujui, tolak dengan alasan wajib; kelola semua proyek; riwayat moderasi otomatis (`moderation_logs`).
- **Keamanan** — RLS Postgres untuk peran publik, mahasiswa, dan admin; bucket publik dengan batas tipe/ukuran file; rendering teks aman (`textContent`), validasi URL, dan pembersihan file storage saat proyek dihapus.
- **Mode gelap/terang** dan tampilan mobile responsif.

## Stack

- **Frontend:** HTML, CSS, JavaScript vanilla (ES modules) dibundel dengan Vite; font Red Hat Display/Text/Mono di-bundle lokal.
- **Backend:** Supabase — Postgres + RLS, Auth (email/password + Google OAuth), Storage (`project-images`, `project-videos`).
- **Hosting:** GitHub Pages (static deploy dari branch `gh-pages`; `404.html` SPA fallback; base path `/project-showcase/`).

## Akun demo

| Peran | Email | Kata sandi |
|---|---|---|
| Admin / moderator | `admin@binus.ac.id` | `123456` |
| Mahasiswa | `student@binus.ac.id` | `123456` |

> Kredensial lemah ini hanya untuk demo. Ganti sebelum publikasi/non-demo.

Data seed: 6 proyek `approved`, 3 `pending`, 1 `rejected`; semuanya dapat dihapus admin. Dibagi merata antara dua akun demo (3 proyek approved per akun). Seed memakai artwork SVG ilustratif dan klip walkthrough MP4 lokal di `public/videos/` (dibuat dari artwork yang sama) — **tanpa tautan eksternal palsu** (`example.com`/`github.com/example` sudah dihapus); field GitHub/Live Demo sengaja kosong sampai ada URL nyata.

## Menjalankan lokal

Prasyarat: Node.js 20.19+ (atau 22.12+) dan npm.

```bash
npm install
cp .env.example .env.local   # isi URL + publishable/anon key Supabase
npm run dev                  # http://localhost:5173
```

Tanpa `.env.local` (atau dengan `VITE_DEMO=1`), aplikasi berjalan di **mode demo lokal** memakai `localStorage`: data seed yang sama dimuat di browser, unggahan gambar disimpan sebagai data URL (maks 2 MB), dan unggahan video dinonaktifkan — gunakan tautan YouTube/Drive.

### Environment variables

| Variable | Wajib | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | Ya (live) | URL project Supabase, mis. `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Ya (live) | Publishable key atau legacy anon key (aman di browser; dilindungi RLS) |
| `ADMIN_EMAIL` | Tidak | Email admin untuk **mode demo lokal** dan fallback jika RPC `is_admin()` tidak dapat dijangkau. Di mode live, peran admin diambil dari database (`is_admin()`), jadi mengganti admin cukup mengubah `private.app_settings`. Alias lama `VITE_ADMIN_EMAIL` masih didukung. |
| `VITE_DEMO` | Tidak | Isi `1` untuk memaksa mode demo lokal (dev). Build produksi menolak mode demo kecuali `ALLOW_DEMO_BUILD=1` di-set sengaja. |

### Scripts

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Menyajikan hasil build di `http://localhost:4173` |
| `npm run test:unit` | Test unit helper murni (parser URL, tanggal WIB, deskripsi) |
| `npm run test:security` | Cek aturan akses database/RLS terhadap Supabase (membuat lalu menghapus 2 proyek sementara) |
| `npm run test:e2e` | Smoke test Playwright end-to-end (lihat di bawah) |
| `npm run cleanup:e2e` | Hapus proyek sisa test berjudul `E2E ...` dan file storage-nya |
| `npm run seed:build` | Regenerasi `supabase/seed.sql` + `src/data/demo-seed.json` dari `seed/data.json` |
| `python3 scripts/gen_videos.py` | Regenerasi klip walkthrough seed di `public/videos/` (butuh `rsvg-convert` + `ffmpeg`) |

## Supabase setup

Project demo yang dipakai: `mzmgngaabsowswwvgbdr` (sudah termigrasi + ter-seed). Untuk project baru:

1. Buat project Supabase (free tier cukup) atau jalankan `supabase start`.
2. Jalankan migrasi berurutan di SQL Editor / CLI:
   - `supabase/migrations/000001_init.sql` — skema dasar, RLS, storage bucket.
   - `supabase/migrations/000002_hybrid_modern.sql` — profil singkat (`nim`, `angkatan`, GitHub, LinkedIn), kolom Google Drive untuk thumbnail/video/screenshot, `moderation_logs`, helper admin, RLS hybrid.
   - `supabase/migrations/000003_admin_storage_cleanup.sql` — izin admin menghapus file storage proyek mana pun.
   - `supabase/migrations/000004_prd_alignment.sql` — pembersihan idempoten untuk project yang sempat menjalankan draf awal (menghapus kolom non-PRD `projects.drive_url` dan `profiles.updated_at`). Project baru tetap aman menjalankannya.
   - `supabase/migrations/000005_catalog_index.sql` — partial index `projects_catalog_approved_idx (created_at desc) where review_status = 'approved'` untuk katalog publik.
   - `supabase/migrations/000006_catalog_rpc.sql` — RPC `get_public_catalog(...)`: pencarian, filter, urutan, dan paginasi katalog dijalankan di Postgres (browser hanya mengunduh satu halaman kartu).
   - `supabase/migrations/000007_storage_quota.sql` — trigger kuota upload: gambar 25 MB/akun (150 MB total), video 250 MB/akun (800 MB total); profil (NIM) wajib lengkap sebelum upload langsung.
   - `supabase/migrations/000008_public_profiles_rpc.sql` — mengganti view `public_profiles` (security definer) dengan RPC `get_public_profiles(uuid[])` yang hanya mengembalikan `id`, `display_name`, `avatar_url`.
   
   Project demo `mzmgngaabsowswwvgbdr` sudah menerapkan seluruh migrasi di atas (ditambah fix `profiles_updated_at_fix` saat pengembangan); skema akhirnya sama dengan PRD §8.
3. Seed konten demo: jalankan `supabase/seed.sql` (idempoten).
4. Buat akun Auth untuk `admin@binus.ac.id` dan `student@binus.ac.id` dengan kata sandi `123456` (email sudah dikonfirmasi). Trigger `handle_new_user` membuat baris `profiles`; seed akan memperbarui nama/NIM-nya.
5. **Auth → URL Configuration:** Site URL dan Redirect URLs harus mencakup `http://localhost:5173/login` dan `https://<domain>/login` (dipakai konfirmasi email, Google OAuth, dan reset kata sandi).
6. **Auth → Providers → Google:** aktifkan Google OAuth dengan Client ID/Secret dari Google Cloud Console. Tombol Google di halaman masuk akan memakai provider ini.
7. Opsional: aktifkan **Leaked Password Protection** di Auth → Passwords.

### Admin dan `is_admin()`

Admin ditentukan oleh email JWT yang cocok dengan `private.app_settings` (`key = 'admin_email'`, default `admin@binus.ac.id`). Fungsi `public.is_admin()` dipakai oleh policy RLS `projects`, `moderation_logs`, dan storage, sehingga aplikasi static tidak memerlukan service-role key di browser.

Untuk mengganti admin di mode live cukup perbarui `private.app_settings` (`key = 'admin_email'`); UI membaca peran dari RPC `is_admin()` saat login, jadi tidak perlu build ulang. `ADMIN_EMAIL` hanya dipakai untuk mode demo lokal/fallback.

### Buckets

| Bucket | Akses | Batas aplikasi | Batas bucket |
|---|---|---|---|
| `project-images` | public read | JPG/PNG/WebP, maks 5 MB; kuota 25 MB/akun, 150 MB total | 5 MB, MIME JPG/PNG/WebP |
| `project-videos` | public read | MP4/WebM, maks 100 MB; kuota 250 MB/akun, 800 MB total | 100 MB, MIME MP4/WebM |

Objek disimpan di `<auth.uid()>/thumbnails/...`, `<auth.uid()>/screenshots/...`, `<auth.uid()>/videos/...`. File baru diunggah **saat tombol simpan/kirim ditekan** (bukan saat dipilih), dan otomatis di-rollback jika unggahan atau penulisan database gagal. Trigger `enforce_storage_upload_quota` menolak upload langsung lewat API jika kuota habis atau profil belum lengkap.

## Rute

| Rute | Akses | Isi |
|---|---|---|
| `/` | Publik | Hero + banner peran, pencarian/filter/urutan, grid 3 kolom, paginasi, CTA |
| `/projects/:id` | Publik (approved) / pemilik / admin | Detail proyek; admin mendapat bar pratinjau moderasi |
| `/login` | Publik | Masuk, daftar akun, Google, reset kata sandi |
| `/profile` | Mahasiswa | Form profil + pratinjau kartu pengirim |
| `/submit` | Mahasiswa (profil lengkap) | Form kirim proyek + pratinjau live + checklist |
| `/projects/:id/edit` | Pemilik proyek | Edit / ajukan ulang |
| `/dashboard` | Mahasiswa | Proyek Saya |
| `/admin` | Admin | Antrean Tinjauan |
| `/admin/projects` | Admin | Semua Proyek & Riwayat Moderasi |

## End-to-end test

Test Playwright di `tests/e2e.mjs` menjalankan alur penuh sesuai acceptance PRD §15: student submit → pending tidak terlihat publik → admin tolak tanpa alasan (diblokir) → tolak dengan alasan → mahasiswa lihat alasan & ajukan ulang → admin setujui → cek 4 transisi `moderation_logs` → edit proyek approved langsung tayang → filter kategori/status/teknologi, sort A–Z, paginasi, pencarian → detail YouTube click-to-play facade + fallback Drive → proyek kedua dengan thumbnail Drive + upload MP4 (live) / Drive video (demo) + prioritas video → admin hapus proyek siapa pun → mahasiswa hapus proyek sendiri. Proyek uji selalu dibersihkan di akhir. Mode live lulus 63 assertion; mode demo lulus 62 assertion (unggahan video dinonaktifkan di demo).

```bash
# Test unit + aturan akses database (live)
npm run test:unit
npm run test:security

# Build lokal dengan base path GitHub Pages (default BASE test menunjuk ke sini)
npm run build                         # default base: /project-showcase/
npm run preview -- --port 4173        # http://localhost:4173/project-showcase/
npm run test:e2e

# Dev server (base "/" agar URL lokal tetap sederhana)
npm run dev -- --port 4173
BASE=http://127.0.0.1:4173 npm run test:e2e

# Mode demo lokal tanpa Supabase
VITE_DEMO=1 npm run dev -- --port 4174
BASE=http://127.0.0.1:4174 npm run test:e2e

# Opsional: uji produksi secara eksplisit, lalu bersihkan jika terputus
BASE=https://creaxide.github.io/project-showcase npm run test:e2e
npm run cleanup:e2e
```

Test memakai `/usr/bin/chromium` secara default; override dengan `CHROME_PATH=/path/to/chrome`. Jika memakai dev server Vite kedua di project yang sama, tambahkan `--bypass-lock`. `npm run cleanup:e2e` menghapus semua proyek berjudul `E2E ...` beserta file storage-nya memakai akun admin dari `.env.local`.

`npm run build` memakai `base: /project-showcase/` (default GitHub Pages project site). Untuk root domain/custom domain, jalankan `BASE_PATH=/ npm run build`. Build produksi menolak berjalan tanpa `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (kecuali `ALLOW_DEMO_BUILD=1` untuk demo yang disengaja). Dev server selalu memakai `/` kecuali `BASE_PATH` di-set.

## Deploy ke GitHub Pages

Production aktif: **https://creaxide.github.io/project-showcase/** — repository publik `Creaxide/project-showcase`, source code di branch `main`, hasil build di branch `gh-pages`, sumber Pages **Deploy from a branch → `gh-pages` / (root)**.

Deploy dijalankan dari mesin ini (butuh `.env.local` berisi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `ADMIN_EMAIL`):

```bash
npm run deploy:pages
```

`scripts/deploy-pages.sh`:

1. `npm run build` → Vite memakai `base: /project-showcase/` (default build; override `BASE_PATH=/` untuk root/custom domain).
2. Menyalin `dist/index.html` menjadi `dist/404.html` agar deep link SPA (`/projects/:id`, `/admin`, `/login`) tetap memuat aplikasi di GitHub Pages, lalu menambah `.nojekyll`. Router membaca prefix `/project-showcase/` sebelum mencocokkan rute; aset dan tautan internal otomatis memakai base path (`src/lib/base.js`, `vite.config.js`, `src/lib/dom.js`).
3. Mendorong isi `dist/` sebagai commit baru ke branch `gh-pages` (`git push --force origin gh-pages`). GitHub Pages membangun situs dari branch tersebut.

Setup repository (sudah dilakukan untuk repo ini):

```bash
gh repo create Creaxide/project-showcase --public
# Settings → Pages → Source: Deploy from a branch → gh-pages / (root)
# atau via API:
gh api --method POST repos/Creaxide/project-showcase/pages -f build_type=legacy
gh api --method PUT  repos/Creaxide/project-showcase/pages -f 'source[branch]=gh-pages' -f 'source[path]=/'
git push -u origin main
npm run deploy:pages
```

**Manual di dashboard Supabase**
1. **Authentication → URL Configuration:** Site URL `https://creaxide.github.io/project-showcase/`; Redirect URLs wajib memuat `https://creaxide.github.io/project-showcase/login` (konfirmasi email, Google OAuth, reset kata sandi) dan `http://localhost:5173/login` untuk lokal.
2. **Authentication → Providers → Google:** provider Google sudah aktif. Pastikan Client ID/Secret berasal dari OAuth Client yang sama di Google Cloud Console.
3. OAuth callback Google harus diarahkan ke `https://mzmgngaabsowswwvgbdr.supabase.co/auth/v1/callback` (Authorized redirect URI di Google Cloud Console).

> Deploy Vercel sebelumnya tidak lagi dipakai. `vercel.json` dan `.vercel/` sudah dihapus dari project; project Vercel lama dapat dihapus manual di dashboard Vercel.

## Struktur proyek

```text
index.html                  Shell SPA + pre-paint theme script
src/main.js                 Router, sesi, tema, header, event auth
src/styles.css              Design system Modern + responsif + dark mode
src/pages/                  home, project, login, profile, project-form,
                            dashboard, admin-queue, admin-projects
src/ui/                     layout (header), components, toast, modal
src/lib/                    store (live Supabase + demo), supabase, router,
                            base (GitHub Pages base path), media, format,
                            icons, dom, project-upload (deferred media)
scripts/deploy-pages.sh     Build + push dist/ ke branch gh-pages
scripts/cleanup-e2e.mjs     Hapus proyek sisa test E2E
src/data/demo-seed.json     Seed untuk mode demo lokal (generated)
public/thumbs/*.svg         Artwork 10 proyek seed (generated)
public/videos/*.mp4         Klip walkthrough seed 10 proyek (generated)
public/brand/binus-logo.png Logo BINUS University
supabase/migrations/        Skema, RLS, trigger, storage, catalog index
supabase/seed.sql           Seed demo (generated)
seed/data.json              Sumber data seed
scripts/                    build_seed.py, gen_thumbs.py, gen_videos.py,
                            deploy-pages.sh
tests/unit.mjs              Test unit helper murni
tests/security.mjs          Test aturan akses database/RLS
tests/e2e.mjs               Smoke test end-to-end
DESIGN.md                   Token & komponen desain Modern
```

## Batasan yang diketahui (v1)

- Edit proyek `approved` oleh pemilik langsung tayang tanpa tinjauan ulang (trade-off PRD).
- Satu admin berbasis email; belum ada manajemen peran.
- File baru diunggah saat submit/simpan, bukan saat dipilih; jika upload atau penulisan database gagal, file yang sudah terunggah di-rollback. Kuota storage per akun/total ditegakkan trigger database (gambar 25/150 MB, video 250/800 MB).
- Video Drive diputar lewat iframe `drive.google.com/file/d/<id>/preview`; link folder ditolak sebagai video dan menampilkan fallback.
- **GitHub Pages tidak punya rewrite 200 untuk SPA:** direct load URL bersih seperti `/projects/:id` atau `/admin` dilayani lewat `404.html` sehingga konten benar tetap tampil, tetapi status HTTP-nya 404. Navigasi dari dalam aplikasi tetap memakai URL bersih tanpa reload.
- **YouTube memakai click-to-load facade:** iframe/script YouTube baru dimuat setelah pengunjung menekan tombol Putar Video, sehingga tidak ada request pihak ketiga atau frame hitam saat halaman pertama dibuka.
- **Katalog publik:** query server-side lewat RPC `get_public_catalog` (satu halaman per request) dengan cache `localStorage` per query (stale-while-revalidate). Jika REST gagal, halaman tersimpan tetap tampil dengan peringatan.
- **Seed bukan proyek nyata:** ilustrasi screenshot dan klip video dibuat khusus untuk demo; tautan GitHub/Live Demo dikosongkan alih-alih memakai URL placeholder.
- **Riwayat moderasi:** halaman admin memuat 100 log per halaman dan menyediakan tombol “Muat log lebih lama” sampai total log habis; tidak ada lagi pemotongan diam-diam di 200 baris.
- **Zona waktu:** semua tanggal dan batas bulan ditampilkan dalam Asia/Jakarta (WIB).
- **Login:** checkbox “Ingat saya” memilih `localStorage` (dicentang) atau `sessionStorage` (tidak dicentang). Google OAuth dan reset kata sandi memerlukan konfigurasi Redirect URL di dashboard Supabase.
- **Peran admin:** UI membaca RPC `is_admin()` dari database; `ADMIN_EMAIL` hanya untuk mode demo lokal/fallback.
- Halaman admin memakai `/admin` (antrean tinjauan) dan `/admin/projects` (semua proyek + riwayat moderasi) sesuai pemisahan flow pada desain Modern.
