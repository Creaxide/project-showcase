# Design System — Project Showcase CSSE (Modern)

Source of truth: `Project Showcase CSSE — Modern.figcraft` (pages Public, Student, Admin, System & Workflow). Rendered references live in `prototype-modern/`. Tokens are implemented as CSS custom properties in `src/styles.css`.

## Visual direction

Modern BINUS CSSE identity: navy/royal-blue institutional surfaces, cerulean and electric-sky accents, BINUS gold for primary CTA and category labels, soft elevation, 10–16 px radii, and generous white space. The signature motif is the **dual triangle stack** (solid blue triangles paired with outlined gold triangles).

- **Type:** Red Hat Display (ExtraBold headings), Red Hat Text (UI/body), Red Hat Mono (meta, NIM, dates, eyebrows). Bundled via `@fontsource` (latin subsets).
- **Layout:** 1160 px content on 1440 px canvas. Hero → page content. Cards use 3 columns with 26–28 px gaps. Sticky header with 3 px blue→gold top rule.
- **Elevation:** `shadow-sm` for resting cards, `shadow-md` for discovery bar/hover, `shadow-lg` for dropdowns, modals, and toasts. Blue/gold button glows for primary actions.
- **Motion:** 150–180 ms ease transitions, 3 px card lift on hover; `prefers-reduced-motion` respected.
- **Language:** Indonesian UI copy with familiar English technical terms (Live Demo, Tech Stack, Pending, Approved, Rejected).

## Color tokens

### Brand & accents

| Token | Light | Dark | Use |
|---|---|---|---|
| `--navy-900` / `--navy-950` | `#0B2545` / `#082545` | same | Hero/CTA/auth gradients, heading anchors |
| `--royal` | `#0F4C81` | `#0F4C81` | Primary buttons, active pills, links, table header |
| `--cerulean` | `#1C94C7` | `#1C94C7` | Button gradient, focus/hover accents |
| `--sky` | `#0EA5E9` | `#0EA5E9` | Input focus ring, dashed dropzones, selected queue item |
| `--sky-300` / `--sky-400` | `#7DD3FC` / `#38BDF8` | same | Dark-mode link text, gradient highlight |
| `--gold` | `#E48118` | `#E48118` | Primary CTA gradient, section bar, category labels |
| `--gold-500` | `#F59E0B` | `#F59E0B` | In-progress/pending badges, review panel header, admin banner |

### Surfaces & ink

| Token | Light | Dark |
|---|---|---|
| `--bg` (page canvas) | `#F8FAFC` | `#070E1A` |
| `--surface` (cards/header) | `#FFFFFF` | `#0D1629` |
| `--surface-2` (chips, pills, alt rows) | `#F1F5F9` | `#132238` |
| `--surface-3` (inputs, quiet rows) | `#F8FAFC` | `#0B1424` |
| `--border` / `--border-strong` | `#E2E8F0` / `#CBD5E1` | `#1E324D` / `#2E4868` |
| `--ink` (primary copy) | `#0F172A` | `#F1F5F9` |
| `--text` (secondary copy) | `#334155` | `#CBD5E1` |
| `--muted` | `#64748B` | `#94A3B8` |

### Semantic

| Tone | Text | Background | Border |
|---|---|---|---|
| Success/Approved/Completed | `#047857` (dark `#6EE7B7`) | `#ECFDF5` (dark `#062B22`) | `#A7F3D0` |
| Warning/In Progress/Pending | `#B45309` (dark `#FCD34D`) | `#FFFBEB` (dark `#2A1D06`) | `#FDE68A` |
| Danger/Rejected | `#B91C1C` (dark `#FCA5A5`) | `#FEF2F2` (dark `#2B1014`) | `#FECACA` |
| Info | `#0F4C81` (dark `#7DD3FC`) | `#E0F2FE` (dark `#0C2A42`) | `#BFDBFE` |

## Typography

| Role | Family | Weight | Size / notes |
|---|---|---|---|
| Page title (hero) | Red Hat Display | 800 | 40 px desktop / 29–31 px mobile, −0.025em |
| Section title | Red Hat Display | 800 | 22 px with 4 px gold bar |
| Card title | Red Hat Display | 800 | 20 px |
| Detail title | Red Hat Display | 800 | 38 px desktop |
| Body | Red Hat Text | 400–500 | 12.5–15 px, line-height 1.55–1.68 |
| Labels / buttons | Red Hat Text | 700–800 | 11.5–13.5 px |
| Eyebrow / meta / date | Red Hat Mono | 500–700 | 8–10.5 px, uppercase, 0.07–0.12em tracking |

## Shape & spacing

- Radii: inputs/buttons 10 px, chips 7 px, thumbnails 9–10 px, cards/panels 14–16 px, badges/pills/profile pill 999 px.
- Controls: inputs 44 px high (search 48 px); buttons 36/40/46 px (`btn-sm`/default/`btn-lg`).
- Spacing rhythm: 8/10/12/14/16/18/20/24/28 px; page sections 26–54 px.
- Focus: 2 px `--sky` outline at 2 px offset; inputs use 3 px translucent sky ring.

## Signature components

- **Header:** 3 px gradient top rule, BINUS logo + slanted slash + wordmark, theme toggle, role-aware nav, profile pill with dropdown, mobile hamburger sheet.
- **Dual-triangle motif:** inline SVG, 4 rows, solid blue left / outlined gold right; changes shades via CSS variables in dark mode.
- **Hero:** soft radial glow left (gold) and large sky-blue orb right, over gradient paper canvas.
- **Role banners:** student (blue accent, greeting + submission counts), admin (gold accent, active moderator notice + pending count).
- **Discovery bar:** white elevated card; search + status + tech + sort + gold `Cari Proyek`; category pills row with result count. Mobile collapses to search+button then selects then horizontally scrollable pills.
- **Project card:** 16:10 thumbnail, category + status badges, 20 px title, excerpt, tech chips, date. Footer shows only the uploader plus a blue `+N` badge for additional teammates (e.g. `Nadia Putri +2`); all member names are listed on the detail page. No view counts (PRD non-goal).
- **Status badges:** dot + uppercase label; green Completed/Approved/Terverifikasi, amber In Progress/Pending/Menunggu, red Rejected/Perlu Revisi, navy Ditinjau.
- **Stepper:** 3 steps with check/active/number circles; mobile hides labels and keeps connector lines.
- **Sender preview card:** navy header strip, overlapping avatar, verification badge, live-updating name/NIM/angkatan/GitHub link.
- **Form cards:** numbered pill (01/02/03), segmented category/status controls, source toggle for upload vs Drive, 4-slot screenshot grid, video box with URL row, chip editors.
- **Live preview + checklist:** sticky right rail on desktop; preview uses the same card anatomy as the catalog; checklist ticks turn green.
- **Detail layout:** 1fr + 354 px aside; 16:9 video shell with “VIDEO SHOWCASE” chip; 3-up gallery; about card with feature checklist; info/tech/team/links aside cards.
- **Admin queue:** amber gradient review-panel header, selectable queue rows, automatic verification list, required reject-reason textarea, approve/reject action grid.
- **Admin tables:** navy header bars, rounded row ends, status badges, pill filters; collapse into label/value cards below 720 px.
- **Overlays:** native `<dialog>` modals (16 px radius, blurred backdrop) and bottom-right stack toasts with tone colors.

## Accessibility

- Skip-to-content link; `main` receives focus after route change without visible focus ring.
- Semantic landmarks (`header`, `nav`, `main`, `aside`, `section`), labelled controls, `aria-pressed` for segmented controls/pills, `aria-current` for active pagination/step, `aria-live` for result count and toasts, `role="alert"` for errors.
- Visible focus states; modals via `<dialog>` (Escape/backdrop close, focus return); decorative SVGs `aria-hidden`.
- Contrast: body copy meets WCAG AA in both themes; semantic text colors are tokenized for dark backgrounds.
- Reduced motion: transitions/animations reduced to 0.01 ms.
