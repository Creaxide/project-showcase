-- Project Showcase CSSE — demo seed content
-- Generated from seed/data.json by scripts/build_seed.py. Do not edit by hand.
-- Safe to re-run: fixed UUIDs update the demo rows in place.
-- Demo accounts: admin@binus.ac.id / student@binus.ac.id · password 123456

-- 1. Demo profiles (auth users already exist).
insert into public.profiles (id, email, display_name, nim, angkatan, github_url, linkedin_url)
values ('b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'Gilbert Gultom', null, null, 'https://github.com/gilbertgultom', 'https://linkedin.com/in/gilbertgultom')
on conflict (id) do update set
  display_name = excluded.display_name,
  nim = excluded.nim,
  angkatan = excluded.angkatan,
  github_url = excluded.github_url,
  linkedin_url = excluded.linkedin_url;

insert into public.profiles (id, email, display_name, nim, angkatan, github_url, linkedin_url)
values ('b0000000-0000-4000-8000-000000000002', 'student@binus.ac.id', 'Nadia Putri', '2702358874', '2023', 'https://github.com/nadiaputri', 'https://linkedin.com/in/nadiaputri')
on conflict (id) do update set
  display_name = excluded.display_name,
  nim = excluded.nim,
  angkatan = excluded.angkatan,
  github_url = excluded.github_url,
  linkedin_url = excluded.linkedin_url;

-- 2. Demo projects (6 approved, 3 pending, 1 rejected).
insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000002', 'CampusLoop', 'Platform reservasi ruang belajar kampus real-time dengan peta okupansi dan jadwal otomatis tanpa antre.

Fitur Utama:
- Peta ketersediaan ruang belajar real-time per gedung dan lantai
- Reservasi instan dengan batas durasi dan pengingat jadwal otomatis
- Dashboard analitik okupansi mingguan bagi pengelola fasilitas kampus', 'website', 'completed', array['React', 'Supabase', 'Tailwind', 'TypeScript', 'Vite']::text[], array['Reynold Suherman', 'Gilbert Viant T. Gultom']::text[], 'https://github.com/example/campusloop', 'https://example.com/campusloop', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', null, null, '/thumbs/campusloop.svg', null, array['/thumbs/campusloop.svg', '/thumbs/campusloop-2.svg', '/thumbs/campusloop-3.svg']::text[], '{}'::text[], 'approved', null, '2026-11-18T09:00:00+00:00'::timestamptz, '2026-12-14T10:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111112', 'b0000000-0000-4000-8000-000000000001', 'Selarasa', 'Aplikasi pre-order kantin kampus yang menghubungkan mahasiswa dan tenant dengan sistem antrean digital.

Fitur Utama:
- Pre-order menu kantin dengan estimasi waktu siap yang akurat
- Antrean digital dan notifikasi saat pesanan siap diambil
- Dasbor tenant untuk mengelola menu, stok, dan pendapatan harian', 'app', 'in_progress', array['Flutter', 'Firebase', 'Dart']::text[], array['Ayu Larasati']::text[], 'https://github.com/example/selarasa', 'https://example.com/selarasa', null, null, null, '/thumbs/selarasa.svg', null, array['/thumbs/selarasa.svg', '/thumbs/selarasa-2.svg', '/thumbs/selarasa-3.svg']::text[], '{}'::text[], 'approved', null, '2026-12-10T08:00:00+00:00'::timestamptz, '2026-12-11T09:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111113', 'b0000000-0000-4000-8000-000000000001', 'Lumen', 'Puzzle game 2D tentang memantulkan cahaya menembus labirin gelap menggunakan mekanik prisma dan cermin.

Fitur Utama:
- 40 level dengan mekanik prisma, cermin, dan pemecah cahaya
- Skor presisi dan tantangan efisiensi langkah per stage
- Mode foto untuk membagikan solusi favorit pemain', 'game', 'completed', array['Godot', 'GDScript', 'Aseprite']::text[], array['Kevin Halim', 'Salsabila Putri']::text[], 'https://github.com/example/lumen', 'https://example.com/lumen', 'https://www.youtube.com/watch?v=M7lc1UVf-VE', null, null, '/thumbs/lumen.svg', null, array['/thumbs/lumen.svg', '/thumbs/lumen-2.svg', '/thumbs/lumen-3.svg']::text[], '{}'::text[], 'approved', null, '2026-12-08T08:00:00+00:00'::timestamptz, '2026-12-12T09:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111114', 'b0000000-0000-4000-8000-000000000001', 'RuangAkses', 'Panduan rute aksesibilitas gedung kampus dengan status lift, jalur ramp, dan akses difabel.

Fitur Utama:
- Rute aksesibel dari pintu masuk menuju ruang tujuan
- Status lift dan ramp yang diperbarui pengelola gedung
- Info fasilitas prioritas seperti toilet dan parkir difabel', 'app', 'completed', array['React Native', 'Expo', 'Maps']::text[], array['Alya Rahma']::text[], 'https://github.com/example/ruangakses', 'https://example.com/ruangakses', null, null, null, '/thumbs/ruangakses.svg', null, array['/thumbs/ruangakses.svg', '/thumbs/ruangakses-2.svg', '/thumbs/ruangakses-3.svg']::text[], '{}'::text[], 'approved', null, '2026-12-05T08:00:00+00:00'::timestamptz, '2026-12-06T10:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111115', 'b0000000-0000-4000-8000-000000000001', 'Shortcut', 'Game balap arkade neon berkecepatan tinggi karya hackathon dengan lintasan prosedural dan ghost replay.

Fitur Utama:
- Lintasan prosedural dengan kurva dan rintangan acak
- Ghost replay untuk menantang catatan waktu teman
- Kontrol responsif dengan dukungan gamepad', 'game', 'completed', array['Unity', 'C#', 'Shader Graph']::text[], array['Rafi Mahendra', 'Kevin Halim']::text[], 'https://github.com/example/shortcut', 'https://example.com/shortcut', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', null, null, '/thumbs/shortcut.svg', null, array['/thumbs/shortcut.svg', '/thumbs/shortcut-2.svg', '/thumbs/shortcut-3.svg']::text[], '{}'::text[], 'approved', null, '2026-11-28T08:00:00+00:00'::timestamptz, '2026-12-10T10:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111116', 'b0000000-0000-4000-8000-000000000001', 'KodeKita', 'Ruang kelas coding kolaboratif untuk mata kuliah pemrograman dengan editor bersama dan riwayat versi.

Fitur Utama:
- Editor kode kolaboratif real-time untuk kelompok kecil
- Riwayat versi otomatis dan komentar dosen per baris
- Template latihan siap pakai untuk mata kuliah dasar', 'other', 'completed', array['Next.js', 'Supabase', 'CodeMirror']::text[], array['Reynold Suherman']::text[], 'https://github.com/example/kodekita', 'https://example.com/kodekita', null, null, null, '/thumbs/kodekita.svg', null, array['/thumbs/kodekita.svg', '/thumbs/kodekita-2.svg', '/thumbs/kodekita-3.svg']::text[], '{}'::text[], 'approved', null, '2026-11-25T08:00:00+00:00'::timestamptz, '2026-12-06T10:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111117', 'b0000000-0000-4000-8000-000000000002', 'TrashTalk', 'Klasifikasi limbah berbasis kamera AI real-time untuk membantu pemilahan sampah organik dan daur ulang di lingkungan kampus.

Fitur Utama:
- Deteksi objek sampah real-time on-device dengan akurasi >96%
- Panduan pemilahan otomatis untuk plastik PET, kertas, dan organik
- Riwayat pemindaian dan sinkronisasi data via Supabase', 'app', 'in_progress', array['Flutter', 'TFLite', 'Supabase', 'Python', 'OpenCV']::text[], array['Reynold Suherman', 'Kevin Halim', 'Salsabila Putri']::text[], 'https://github.com/example/trashtalk', 'https://example.com/trashtalk', null, null, null, '/thumbs/trashtalk.svg', null, array['/thumbs/trashtalk.svg', '/thumbs/trashtalk-2.svg', '/thumbs/trashtalk-3.svg']::text[], '{}'::text[], 'pending', null, '2026-12-02T08:00:00+00:00'::timestamptz, '2026-12-02T08:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111118', 'b0000000-0000-4000-8000-000000000001', 'LabSlot', 'Sistem pemesanan slot laboratorium komputer untuk praktikum dan kerja kelompok dengan persetujuan dosen.

Fitur Utama:
- Kalender ketersediaan lab yang tersinkron dengan jadwal kuliah
- Alur persetujuan dosen dan notifikasi perubahan jadwal
- Rekap pemakaian lab untuk laporan kepala program studi', 'website', 'in_progress', array['Vue', 'Laravel', 'MySQL']::text[], array['Nadia Putri']::text[], 'https://github.com/example/labslot', 'https://example.com/labslot', null, null, null, '/thumbs/labslot.svg', null, array['/thumbs/labslot.svg', '/thumbs/labslot-2.svg', '/thumbs/labslot-3.svg']::text[], '{}'::text[], 'pending', null, '2026-12-01T08:00:00+00:00'::timestamptz, '2026-12-01T08:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111119', 'b0000000-0000-4000-8000-000000000001', 'EcoPulse', 'Monitor konsumsi listrik laboratorium kampus berbasis sensor IoT untuk mendukung target penghematan energi.

Fitur Utama:
- Pembacaan daya per laboratorium secara langsung setiap 30 detik
- Peringatan anomali lonjakan daya melalui notifikasi Telegram
- Laporan penghematan bulanan untuk pengelola gedung', 'other', 'completed', array['ESP32', 'MQTT', 'Node.js', 'Grafana']::text[], array['Alya Rahma']::text[], 'https://github.com/example/ecopulse', 'https://example.com/ecopulse', null, null, null, '/thumbs/ecopulse.svg', null, array['/thumbs/ecopulse.svg', '/thumbs/ecopulse-2.svg', '/thumbs/ecopulse-3.svg']::text[], '{}'::text[], 'pending', null, '2026-12-16T08:00:00+00:00'::timestamptz, '2026-12-16T08:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

insert into public.projects (id, author_id, title, description, category, project_status, tech_tags, team_members, github_url, demo_url, youtube_url, drive_video_url, video_path, thumbnail_path, drive_thumbnail_url, screenshot_paths, drive_screenshot_urls, review_status, rejection_reason, created_at, updated_at)
values ('11111111-1111-4111-8111-111111111120', 'b0000000-0000-4000-8000-000000000002', 'StudioMap', 'Peta denah studio musik kampus dengan jadwal pemakaian, kapasitas ruang, dan informasi fasilitas rekaman.

Fitur Utama:
- Denah interaktif studio musik beserta ketersediaan ruang
- Informasi kapasitas, peralatan, dan aturan pemakaian
- Formulir pemesanan cepat dengan konfirmasi pengelola', 'website', 'in_progress', array['React', 'Mapbox', 'Tailwind']::text[], array['Kevin Halim', 'Rafi Mahendra']::text[], 'https://github.com/example/studiomap', 'https://example.com/studiomap', null, null, null, '/thumbs/studiomap.svg', null, array['/thumbs/studiomap.svg', '/thumbs/studiomap-2.svg', '/thumbs/studiomap-3.svg']::text[], '{}'::text[], 'rejected', 'Thumbnail beresolusi terlalu rendah dan deskripsi belum menjelaskan peran masing-masing anggota tim. Perbaiki lalu ajukan ulang — status akan kembali menjadi Pending.', '2026-11-30T08:00:00+00:00'::timestamptz, '2026-12-01T11:00:00+00:00'::timestamptz)
on conflict (id) do update set
  author_id = excluded.author_id,
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  project_status = excluded.project_status,
  tech_tags = excluded.tech_tags,
  team_members = excluded.team_members,
  github_url = excluded.github_url,
  demo_url = excluded.demo_url,
  youtube_url = excluded.youtube_url,
  drive_video_url = excluded.drive_video_url,
  video_path = excluded.video_path,
  thumbnail_path = excluded.thumbnail_path,
  drive_thumbnail_url = excluded.drive_thumbnail_url,
  screenshot_paths = excluded.screenshot_paths,
  drive_screenshot_urls = excluded.drive_screenshot_urls,
  review_status = excluded.review_status,
  rejection_reason = excluded.rejection_reason,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

-- 3. Curated moderation history for the demo projects.
delete from public.moderation_logs where project_id in ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111112', '11111111-1111-4111-8111-111111111113', '11111111-1111-4111-8111-111111111114', '11111111-1111-4111-8111-111111111115', '11111111-1111-4111-8111-111111111116', '11111111-1111-4111-8111-111111111117', '11111111-1111-4111-8111-111111111118', '11111111-1111-4111-8111-111111111119', '11111111-1111-4111-8111-111111111120');
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000180', '11111111-1111-4111-8111-111111111119', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-12-16T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000111', '11111111-1111-4111-8111-111111111112', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'approved', 'pending', 'approved', null, '2026-12-10T13:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000141', '11111111-1111-4111-8111-111111111115', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'approved', 'pending', 'approved', null, '2026-12-10T11:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000110', '11111111-1111-4111-8111-111111111112', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-12-10T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000121', '11111111-1111-4111-8111-111111111113', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'approved', 'pending', 'approved', null, '2026-12-08T15:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000120', '11111111-1111-4111-8111-111111111113', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-12-08T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000131', '11111111-1111-4111-8111-111111111114', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'approved', 'pending', 'approved', null, '2026-12-05T14:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000130', '11111111-1111-4111-8111-111111111114', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-12-05T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000160', '11111111-1111-4111-8111-111111111117', 'b0000000-0000-4000-8000-000000000002', 'student@binus.ac.id', 'submitted', null, 'pending', null, '2026-12-02T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000191', '11111111-1111-4111-8111-111111111120', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'rejected', 'pending', 'rejected', 'Thumbnail beresolusi terlalu rendah dan deskripsi belum menjelaskan peran masing-masing anggota tim. Perbaiki lalu ajukan ulang — status akan kembali menjadi Pending.', '2026-12-01T12:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000170', '11111111-1111-4111-8111-111111111118', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-12-01T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000190', '11111111-1111-4111-8111-111111111120', 'b0000000-0000-4000-8000-000000000002', 'student@binus.ac.id', 'submitted', null, 'pending', null, '2026-11-30T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000140', '11111111-1111-4111-8111-111111111115', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-11-28T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000151', '11111111-1111-4111-8111-111111111116', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'approved', 'pending', 'approved', null, '2026-11-26T09:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000150', '11111111-1111-4111-8111-111111111116', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'submitted', null, 'pending', null, '2026-11-25T08:00:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000101', '11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000001', 'admin@binus.ac.id', 'approved', 'pending', 'approved', null, '2026-11-18T10:20:00+00:00'::timestamptz)
on conflict (id) do nothing;
insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)
values ('33333333-3333-4333-8333-000000000100', '11111111-1111-4111-8111-111111111111', 'b0000000-0000-4000-8000-000000000002', 'student@binus.ac.id', 'submitted', null, 'pending', null, '2026-11-18T09:00:00+00:00'::timestamptz)
on conflict (id) do nothing;

-- Keep the private admin setting aligned with the demo deployment.
insert into private.app_settings (key, value) values ('admin_email', 'admin@binus.ac.id')
on conflict (key) do update set value = excluded.value;
