# Project Showcase CSSE — Prototype Notes (Modern)

Source of truth: [Project Showcase CSSE — Modern.figcraft](Project%20Showcase%20CSSE%20—%20Modern.figcraft). Rendered reference images for every flow: [prototype-modern/](prototype-modern/). The previous “v2 BINUS look” notes and old prototype sheet are superseded by this modern design.

## Visual direction

Modern BINUS CSSE identity with soft elevation, rounded cards (10–16 px), and a navy/royal-blue + cerulean + gold palette.

- **Palette:** navy `#0B2545` / `#082545`, royal `#0F4C81`, cerulean `#1C94C7`, electric sky `#0EA5E9`, sky `#38BDF8`/`#7DD3FC`, BINUS gold `#E48118`/`#F59E0B`; light canvas `#F8FAFC`, cards `#FFFFFF`, alt `#F1F5F9`, border `#E2E8F0`, ink `#0F172A`, muted `#64748B`; dark midnight `#070E1A`, card `#0D1629`, raised `#132238`, border `#1E324D`, ink `#F1F5F9`. Semantic: green Approved/Completed/Terverifikasi, amber Pending/In Progress, red Rejected/Revisi.
- **Type:** Red Hat Display (800 headings), Red Hat Text (body/UI), Red Hat Mono (meta, NIM, dates, labels).
- **Layout:** 1440 canvas, 1160 content, 3-column grid with 26–28 px gaps. Sticky header with 3 px blue→gold top rule; hero with radial sky orb and dual-triangle motif; elevated discovery bar; card grid; pagination; navy CTA band.
- **Motifs:** dual-triangle stack (solid blue + outlined gold), slanted brand slash, soft glow nodes on the auth panel and login page sides.

## Figcraft flows

| Page | Flows |
|---|---|
| Public | 01 Beranda (light) · 02 Detail Proyek · 03 Masuk & Daftar · 04 Beranda (Dark) · 05 Beranda (Mobile) |
| Student | 01 Beranda (Student) · 02 Detail Proyek · 03 Profil Mahasiswa · 04 Kirim Proyek Baru · 05 Proyek Saya |
| Admin | 01 Beranda (Admin) · 02 Antrean Tinjauan · 03 Pratinjau Moderasi · 04 Semua Proyek & Log |
| System & Workflow | 01 Design System · 02 Color Palette & Access Matrix · Interactive Workflow Hub |

## Implementation notes

- Catalog, detail, login, profile, submit/edit, dashboard, admin queue, and admin projects/log are implemented as a vanilla JS SPA (`src/pages/`), styled from the tokens in `src/styles.css`; see `DESIGN.md`.
- Seed artwork for the 10 demo projects is generated as static SVG in `public/thumbs/` (`scripts/gen_thumbs.py`) to match the figcraft card illustrations (CampusLoop, Selarasa, Lumen, RuangAkses, Shortcut, TrashTalk, LabSlot, StudioMap, EcoPulse, KodeKita).
- **Deliberate PRD deviations from the mockups:** no view counters/eye icons or “Total Dilihat” rows (views are a confirmed non-goal in `PRD.md` §3/amendment), no Featured/popular sort, and no like/comment/share affordances. Tech-tag filtering is added through the “Teknologi” select in the discovery bar.
- **Data variations from mockups:** real counts and dates come from seed content (6 approved, 3 pending, 1 rejected). Names in mockup cards not backed by accounts are shown as team members; project ownership uses the two demo accounts (`student@binus.ac.id`, `admin@binus.ac.id`).
- Form media supports both Supabase Storage uploads and public Google Drive links; video priority matches the PRD: YouTube → uploaded MP4/WebM → Drive preview. The mockup's generic “Google Drive (Berkas / Dokumen Proyek)” folder link is **not** part of the PRD template and was removed; only `drive_thumbnail_url`, `drive_video_url`, and `drive_screenshot_urls` exist in the schema.
- The login tab's Google button reads “Masuk dengan Google” to match PRD §7 (the mockup's “Lanjutkan dengan Google” copy was adjusted).

## Independent review follow-ups

- Seed content: removed all fake `example.com` / `github.com/example` links and unrelated third-party YouTube placeholders. Each seed project now carries a relevant local MP4 walkthrough generated from its own artwork (`public/videos/`, `scripts/gen_videos.py`), and the six approved seeds are split 3/3 between the demo student and demo admin accounts.
- YouTube embeds use a click-to-load poster facade (project artwork + Putar Video button); the `youtube-nocookie.com` iframe loads only on click.
- Mobile: category pills wrap instead of clipping; discovery selects fill their 48 px wrapper; primary buttons, pills, header icon buttons, menu rows, pagination, and admin table actions are ≥44 px touch targets at ≤720 px.
- Performance: composite partial index for the approved catalog + stale-while-revalidate `localStorage` cache so the homepage paints cached projects immediately while Supabase refreshes in the background.
- Known GitHub Pages limitation: clean deep-link loads still receive HTTP 404 with the client-rendered `404.html` body.
