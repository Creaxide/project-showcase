# Project Showcase — Product Requirements Document

Status: Approved for build (Hybrid v1.1 spec)

> **Amendment (2026-12-19, owner decision — Hybrid spec):** Final hybrid decisions locked:
> - Stack switched to **HTML + CSS + JavaScript (static) + Supabase (Auth, Postgres, Storage) + GitHub Pages** (replaces Next.js + TypeScript + Tailwind).
> - **Hosting change (2026-12-30, owner decision):** GitHub Pages at `https://creaxide.github.io/project-showcase/` replaces Vercel. Static build di-publish ke branch `gh-pages`; SPA deep links use a `404.html` fallback; assets build with base path `/project-showcase/`.
> - **Media expanded:** YouTube link → direct MP4/WebM upload (≤100 MB) → **Google Drive link** for video/image (priority order).
> - **Audit log added:** `moderation_logs` records review actions.
> - **Usability extras added:** short profile form (Nama Lengkap, NIM) on first login; live card preview before submit.
> - **Confirmed removed:** likes/comments/views/shares, Featured Projects, export/reporting, multi-role admin, Archived status.
> - **Auth:** login keeps email/password AND adds **Google OAuth as an additional login button**.
> - **Admin:** single admin, `ADMIN_EMAIL=admin@binus.ac.id` on demo deployment.
> - `student@binus.ac.id` demo student account remains (§4.4). No fixed deadline.
>
> Prior amendment (2026-12-14): Login changed from Google-only to Supabase email/password accounts; admin email set to `admin@binus.ac.id`.

Owner: Internship project
Working title: Project Showcase (placeholder name, rename before launch)

## 1. Overview

Project Showcase is a web platform where Computer Science / Software Engineering students submit projects — games, websites, apps, and works in progress — for public display after admin review.

The public can browse approved projects. Students log in (email/password or Google) and submit projects through a standard template. A single admin approves or rejects each submission before publication, with a reason when rejecting.

## 2. Goals

- Give students a level playing field: every project uses the same submission template and presentation layout.
- Publish only reviewed projects publicly.
- Make discovery easy: searchable, filterable, sortable grid of approved projects.
- Deliver internship-quality polish: clean UI, light/dark mode, fully responsive.

## 3. Non-goals (v1)

- Likes, comments, view counts, share stats, or any public interaction. Public users only view.
- Featured Projects, badges, or curated homepage sections.
- Export/reporting (Excel/CSV/PDF).
- Multiple admins, Kurator/Dosen roles, or role-management UI.
- Multi-author/co-owner accounts. Teammates are names listed on the project, not accounts.
- Academic courses master data, semesters, or dynamic master tables. Tech tags stay free-form.
- Campus/Outlook email restriction (roadmap, see §12).
- Hidden/unpublished/Archived state separate from deletion.
- Native apps, recommendations, messaging.

## 4. Users and roles

### 4.1 Public visitor
- No account required.
- Views approved projects only.
- Searches, filters, and sorts. No interaction.

### 4.2 Student (any registered account, v1)
- Creates an account / logs in with email + password, or signs in with Google (additional login button) (Supabase Auth).
- On first login, completes a short profile form: Nama Lengkap, NIM (Angkatan optional).
- Submits projects, edits own projects, deletes own projects.
- Sees own submission statuses and rejection reasons in a dashboard.
- Treat every registered account as a student in v1; admin approval is the quality gate.

### 4.3 Admin (single account)
- Identified by env var `ADMIN_EMAIL` matching the logged-in account email (`admin@binus.ac.id` on the demo deployment). No admin signup, no role-management UI. All other logged-in users are students.
- Reviews submissions: approve (publish) or reject with a required reason.
- Deletes any project.

### 4.4 Demo accounts (v1 demo deployment)
- `admin@binus.ac.id` — the admin account (matches `ADMIN_EMAIL`).
- `student@binus.ac.id` — a pre-created example student account.
- Password for both accounts (demo only): `123456`. These weak demo credentials **must be changed before any public or non-demo launch**.
- Accounts are pre-created in Supabase Auth; their `profiles` rows are created by the `handle_new_user` trigger on account creation.

## 5. Core flows

### 5.1 Submit → review → publish

1. Student submits a project via the template form. Status = `pending`. Not visible publicly.
2. Admin opens the pending queue and either:
   - **Approves** → status = `approved`, project becomes public immediately.
   - **Rejects** → admin must enter a reason (e.g. missing information). Status = `rejected`. Student sees the reason.
3. Rejected student either:
   - Fixes the project, edits, and resubmits → status returns to `pending`, cycle repeats until approved.
   - Drops it → deletes the project.
4. Approved project edited by its owner → changes go live instantly (no re-review). This is an accepted, deliberate trade-off in v1.
5. Deletion: students delete their own projects at any time; admins delete any project permanently.
6. Every review action (approve / reject + reason / resubmit) is written to `moderation_logs` (audit trail, §8).

### 5.2 Browse

1. Visitor lands on homepage grid of approved projects.
2. Visitor searches/filters/sorts (§7).
3. Visitor opens a project detail page: showcase video first, then screenshots, description, links, tech, team, author.

## 6. Submission template

Every student uses the identical template. No custom layouts per student.

### Required fields
- Title
- Description (bio)
- Category: `Game` / `Website` / `App` / `Other`
- Status: `In progress` / `Completed`
- Thumbnail image (uploaded file OR Google Drive image link)

### Optional fields
- Screenshot gallery (extra images: uploaded files OR Google Drive image links)
- Tech tags (free-form tags, e.g. Unity, React, Python)
- GitHub link
- Live demo link
- YouTube showcase link
- Directly uploaded showcase video (MP4/WebM, ≤100 MB)
- Google Drive showcase video link
- Team member names (plain text; lead/submitter adds them)

### Media priority & rules
- Video priority on detail page: **YouTube embed → direct uploaded video player → Google Drive preview/embed**.
- Image source: Supabase Storage upload OR Google Drive public image link.
- Direct upload constraints: MP4/WebM only, max 100 MB per video; images JPG/PNG/WebP with size cap.
- Google Drive links require "Anyone with link can view" sharing. If the owner restricts or deletes the Drive file, the showcase breaks — display a fallback notice on the detail page.
- Note: direct video uploads consume Supabase Storage quickly (free tier fills fast). Drive links offload storage to the student's own Drive quota (15 GB shared with Gmail/Photos). Acceptable for internship demo; paid storage plan needed for real launch scale.

### Images
- Uploaded to Supabase Storage (thumbnail + screenshots) or linked from Google Drive.
- Displayed on the grid card (thumbnail) and the detail page gallery (screenshots).

## 7. Pages

| Page | Access | Purpose |
|---|---|---|
| Home (`/`) | Public | Hero/search, filter bar, sort control, project grid |
| Project detail (`/projects/[id]`) | Public (approved only) | Video showcase, screenshots, description, link buttons, tech tags, team, author, category/status badges |
| Login (`/login`) | Public | Email/password sign-in + account creation; "Masuk dengan Google" button (additional) |
| Profile setup / edit | Student | Short profile form: Nama Lengkap, NIM, Angkatan (optional), GitHub/LinkedIn links |
| Submit / Edit project | Student | Template form (§6) with live project card preview before submit |
| My Submissions (dashboard) | Student | Own projects list with status badge (Pending/Approved/Rejected), rejection reason shown if rejected, Edit/Delete actions. Rejected + edited = back to Pending, cycle repeats. |
| Admin (`/admin`) | Admin only | Pending review queue (Approve / Reject + required reason), then All Projects list (delete any). Audit log view of `moderation_logs`. No admin page visible to students. |

### Routes
- Static HTML/CSS/JS pages. Client-side routing or hash-based navigation is acceptable; clean URLs via static SPA fallback (`404.html`) on GitHub Pages preferred (`/projects/:id` → detail page; base path `/project-showcase/`).

### Homepage cards
Thumbnail, title, category badge, status badge, tech tags, author name.

### Discovery controls (homepage)
- Search: title, description, tech tags.
- Filter: category, status, tech tag.
- Sort: newest, oldest, title A–Z.
- No view counts, likes, or popularity sort in v1 (no interaction features).

## 8. Data model (indicative)

### `profiles`
- `id` (UUID, Supabase Auth user id, PK)
- `email`
- `display_name` (Nama Lengkap; from profile form or Google profile)
- `nim` (nullable text; entered on first login profile form)
- `angkatan` (nullable text; optional)
- `github_url`, `linkedin_url` (nullable text; optional portfolio links)
- `avatar_url` (optional; from Google profile when present)
- `created_at`

### `projects`
- `id` (UUID, PK)
- `author_id` (FK → profiles)
- `title`
- `description`
- `category` (`game` / `website` / `app` / `other`)
- `project_status` (`in_progress` / `completed`)
- `tech_tags` (text array)
- `team_members` (text array; display names only)
- `github_url` (nullable)
- `demo_url` (nullable)
- `youtube_url` (nullable)
- `drive_video_url` (nullable)
- `video_path` (nullable, Supabase Storage object path)
- `thumbnail_path` (nullable, Storage object path)
- `drive_thumbnail_url` (nullable)
- `screenshot_paths` (text array of Storage object paths)
- `drive_screenshot_urls` (text array)
- `review_status` (`pending` / `approved` / `rejected`)
- `rejection_reason` (nullable text; required when rejected)
- `created_at`, `updated_at`

### `moderation_logs`
- `id` (UUID, PK)
- `project_id` (FK → projects, ON DELETE CASCADE)
- `actor_id` (FK → profiles, admin user id)
- `actor_email` (text, denormalized for audit readability)
- `action` (`submitted` / `resubmitted` / `approved` / `rejected`)
- `old_status`, `new_status`
- `reason` (nullable text; required on reject)
- `created_at`

### Storage buckets
- `project-images` (public): thumbnails and screenshots.
- `project-videos` (public): uploaded showcase videos (MP4/WebM, ≤100 MB enforced client- and server-side where feasible).

## 9. Access control (security requirements)

- Public reads: `approved` projects only. Pending/rejected projects never appear in public queries.
- Students read/write/delete only their own projects; they can see their own pending/rejected projects in their dashboard.
- Only the admin email (`ADMIN_EMAIL`) can change `review_status`, set `rejection_reason`, delete others' projects, or read all `moderation_logs`. Enforce in Supabase Row-Level Security policies (server-side), never trust client-side checks alone.
- Unauthenticated users cannot submit.
- File uploads validated by type/size before storage write.
- All user-entered text (descriptions, reasons, names) rendered with safe DOM APIs (`textContent`, never `innerHTML`) to prevent XSS.
- Drive links validated as Google Drive URLs only (no arbitrary embeds).

## 10. Tech stack (locked — hybrid)

- **Frontend:** HTML, CSS, JavaScript (vanilla; no framework). Manual UI components (cards, badges, modals), light + dark mode toggle, fully responsive.
- **Backend:** Supabase — Postgres, Supabase Auth (email/password + Google OAuth), Storage for images/video.
- **Data access:** Supabase JavaScript Client SDK in browser; security via RLS.
- **Hosting:** GitHub Pages (static deploy dari branch `gh-pages`, base path `/project-showcase/`).

## 11. Seed content

- 4–6 sample demo projects (mixed Game/Website/App, at least one In progress), approved and public at launch so the grid is never empty for demos.
- Demo content must be deletable by admin.

## 12. Roadmap (post-v1)

- Campus email login via Outlook/Microsoft 365 (requires institutional permission) restricting registration.
- Paid storage plan if direct video uploads grow.
- Rename site / custom domain after placeholder title period.

## 13. Risks and trade-offs (accepted)

- **Video storage cost:** direct uploads fill free-tier storage fast; mitigate with 100 MB cap, YouTube option, and Drive links.
- **Google Drive media risks:** Drive links require public sharing ("anyone with link"); owner deleting or restricting the file breaks showcase media; Drive quota is the owner's; no server-side size cap on Drive content. Fallback notice shown on detail page.
- **Two Google flows:** Supabase Google login and (if ever added) Drive API consent use separate scopes; v1 uses pasted Drive links only — no Drive API/consent integration.
- **Instant edits on approved projects:** owners can change published content without re-review. Accepted for v1 simplicity.
- **Open registration:** anyone can create an account; mitigated by admin pre-approval of every project.
- **Single admin:** bottleneck if volume grows; acceptable for internship scope.
- **Vanilla JS trade-offs:** no framework routing, no SSR/SEO for project pages, UI built by hand, no TypeScript safety. Accepted for internship scope.

## 14. Build order

1. Static HTML/CSS/JS scaffold, Supabase setup, auth (email/password + Google button), env var `ADMIN_EMAIL`, RLS schema incl. `moderation_logs`.
2. First-login profile form (Nama Lengkap, NIM) + profile edit.
3. Submission template form with live card preview + My Submissions dashboard (status lifecycle).
4. Admin review queue (approve/reject with reason) + audit log.
5. Public home grid + filters/search/sort, project detail page.
6. Media: image uploads, video upload + YouTube embed + Drive image/video links with priority + fallback.
7. Light/dark mode, responsive polish, seed demo projects.
8. Deploy to GitHub Pages, verify end-to-end (submit → reject → fix → approve → public).

## 15. Acceptance criteria

- [ ] Public visitor can browse/search/filter/sort approved projects with no login and no interactive elements (no likes/comments/views).
- [ ] Student can create an email/password account OR sign in with Google, complete profile (Nama Lengkap, NIM), and submit a project using the template.
- [ ] Submission form shows a live card preview before submit.
- [ ] New submission is `pending` and invisible publicly.
- [ ] Admin (only `ADMIN_EMAIL`) can approve → project appears publicly; reject requires a reason → student sees it in dashboard.
- [ ] Rejected student can edit + resubmit (back to pending) or delete (drop).
- [ ] Approved project edits by owner go live instantly.
- [ ] Student deletes own project; admin deletes any project.
- [ ] Student dashboard shows all own projects with correct status.
- [ ] Every moderation action (submitted/resubmitted/approved/rejected) appears in `moderation_logs`.
- [ ] Video works all ways with priority: YouTube embed > direct MP4/WebM upload (≤100 MB) > Google Drive link; broken/private Drive media shows fallback notice.
- [ ] Image thumbnail/screenshots accept uploads OR Google Drive links.
- [ ] Fixed categories (Game/Website/App/Other) and free-form tech tags only; no Featured Projects; no export.
- [ ] Light/dark toggle works; layout is fully responsive on mobile.
- [ ] Seed demo projects visible at launch; admin can delete them.
