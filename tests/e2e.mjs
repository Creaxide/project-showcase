#!/usr/bin/env node
/**
 * End-to-end smoke test for Project Showcase CSSE.
 *
 * Usage:
 *   npm run preview -- --port 4173
 *   BASE=http://127.0.0.1:4173/project-showcase npm run test:e2e
 *
 * Dev server runs at "/" instead: BASE=http://127.0.0.1:5173 npm run test:e2e
 * Works against live Supabase mode and offline demo mode (VITE_DEMO=1). The
 * test creates uniquely named projects, walks them through
 * submit → reject → fix/resubmit → approve → public detail → delete, and
 * removes them at the end. Production runs should be explicit and can be
 * cleaned with `npm run cleanup:e2e` if the test is interrupted.
 */
import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const BASE = (process.env.BASE || "http://127.0.0.1:4173/project-showcase").replace(/\/$/, "");
// GitHub Pages project sites live under /<repo>/. Derive the deployed prefix
// from BASE so the same test works on "/" (dev) and "/project-showcase/" (Pages).
const BASE_PATHNAME = new URL(`${BASE}/`).pathname.replace(/\/$/, "");
const pathOf = (route) => `${BASE_PATHNAME}${route === "/" ? "/" : route}`;
const CHROME = process.env.CHROME_PATH || "/usr/bin/chromium";
const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = path.join(here, "fixtures", "thumb.png");
const videoFixture = path.join(here, "fixtures", "video.mp4");
const RUN_ID = Date.now().toString(36);
const TITLE = `E2E Smoke ${RUN_ID}`;
const TITLE_2 = `E2E Media ${RUN_ID}`;
const REJECT_REASON = "Deskripsi perlu diperbaiki dan peran anggota tim belum dijelaskan (uji E2E).";
const DRIVE_FILE_URL = "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view";
const DRIVE_VIDEO_URL = "https://drive.google.com/file/d/1ZyXwVuTsRqPoNmLkJiHgFeDcBa98765/view";

if (!fs.existsSync(fixture)) throw new Error(`Missing fixture: ${fixture}`);
if (!fs.existsSync(videoFixture)) throw new Error(`Missing fixture: ${videoFixture}`);

let passed = 0;
function check(condition, message) {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
  passed += 1;
  console.log(`  ✓ ${message}`);
}

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
const browserErrors = [];
page.on("pageerror", (error) => browserErrors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") {
    const text = message.text();
    // Failed Google Drive demo images are expected (placeholder file id).
    if (!/drive\.google\.com|ERR_NAME_NOT_RESOLVED|Failed to load resource/.test(text)) {
      browserErrors.push(`console: ${text}`);
    }
  }
});

const rowFor = (title) => page.locator(".submission-row", { hasText: title });
const queueItemFor = (title) => page.locator(".queue-item", { hasText: title });
const adminProjectRow = (title) => page.locator(".data-table--projects tbody tr", { hasText: title });

async function login(email, expectedPath) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#login-email");
  await page.fill("#login-email", email);
  await page.fill("#login-password", "123456");
  await page.click('.auth-form button[type="submit"]');
  await page.waitForURL((url) => url.pathname === pathOf(expectedPath), { timeout: 25000 });
}

async function logout() {
  const pill = page.locator(".profile-pill").first();
  if (!(await pill.count())) return;
  // The header may re-render while a background pending-count refresh lands;
  // retry opening the menu if the dropdown was closed mid-click.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await pill.click();
    const item = page.locator(".profile-dropdown__item--danger");
    try {
      await item.waitFor({ state: "visible", timeout: 1200 });
      await item.click({ timeout: 2500 });
      break;
    } catch {
      if (attempt === 3) throw new Error("Could not open the profile menu to sign out");
      await page.waitForTimeout(150);
    }
  }
  await page.waitForURL((url) => url.pathname === pathOf("/"), { timeout: 20000 });
  await page.waitForSelector('.header-nav a[href$="/login"]');
}

async function cleanup(titles) {
  try {
    if (!page.url().startsWith(BASE)) return;
    // Make sure we are signed in as admin (sign out a student session first).
    if (await page.locator(".profile-pill").count()) {
      const isAdminNow = (await page.locator(".header-nav", { hasText: "Semua Proyek & Log" }).count()) > 0;
      if (!isAdminNow) await logout();
    }
    if (!(await page.locator(".header-nav", { hasText: "Semua Proyek & Log" }).count())) {
      await login("admin@binus.ac.id", "/admin");
    }
    await page.goto(`${BASE}/admin/projects`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".data-table--projects", { timeout: 15000 });
    for (const title of titles) {
      let attempts = 0;
      while ((await adminProjectRow(title).count()) > 0 && attempts < 5) {
        attempts += 1;
        const row = adminProjectRow(title).first();
        await row.locator("button", { hasText: "Hapus" }).click();
        await page.locator("dialog.modal").waitFor({ state: "visible" });
        await page.locator("dialog.modal button", { hasText: "Hapus Permanen" }).click();
        await page.waitForTimeout(700);
      }
    }
  } catch (error) {
    console.error(`[cleanup] ${error.message}`);
  }
}

const cleanupTitles = [TITLE, TITLE_2];
try {
  console.log(`\nProject Showcase E2E · ${BASE}`);
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".project-card");
  const mode = await page.evaluate(() => window.__showcaseStoreMode);
  console.log(`Store mode: ${mode}`);

  // -----------------------------------------------------------------------
  // 1. Student submits a new project
  // -----------------------------------------------------------------------
  console.log("\n1. Student submit");
  await login("student@binus.ac.id", "/");
  await page.waitForSelector(".role-banner--student");
  check((await page.locator(".role-banner--student").innerText()).includes("Nadia Putri"), "student role banner greets Nadia Putri");
  check((await page.locator('.header-nav a[href$="/admin"]').count()) === 0, "student navigation hides the admin area");
  await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
  await page.waitForURL((url) => url.pathname === pathOf("/"), { timeout: 15000 });
  check(page.url() === `${BASE}/`, "student is redirected away from /admin");

  await page.goto(`${BASE}/submit`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#project-title");

  await page.fill("#project-title", TITLE);
  await page.fill(
    "#project-description",
    "Proyek uji otomatis end-to-end untuk memastikan alur pengajuan, moderasi, dan publikasi berjalan.\n\nFitur Utama:\n- Pengajuan proyek dengan pratinjau kartu langsung\n- Moderasi admin dengan alasan penolakan wajib\n- Pengajuan ulang dan publikasi ke katalog publik",
  );
  await page.locator(".segmented--4 .segmented__btn", { hasText: "Other" }).click();
  await page.locator(".segmented--2 .segmented__btn", { hasText: "Completed" }).click();

  await page.setInputFiles("#thumb-file", fixture);
  await page.waitForSelector(".thumb-preview img");
  check((await page.locator(".thumb-preview__overlay").count()) === 0, "thumbnail preview is prepared locally before submit");

  // Tech tag
  await page.locator("#tech-editor .edit-chip--add").click();
  await page.waitForSelector("#tech-editor .tag-editor__input");
  await page.fill("#tech-editor .tag-editor__input", "Playwright");
  await page.press("#tech-editor .tag-editor__input", "Enter");
  await page.waitForFunction(() => Array.from(document.querySelectorAll("#tech-editor .edit-chip")).some((el) => el.textContent.includes("Playwright")));
  await page.keyboard.press("Escape");

  // Team member
  await page.locator("#team-editor .edit-chip--add").click();
  await page.waitForSelector("#team-editor .tag-editor__input");
  await page.fill("#team-editor .tag-editor__input", "E2E Partner");
  await page.press("#team-editor .tag-editor__input", "Enter");
  await page.waitForFunction(() => Array.from(document.querySelectorAll("#team-editor .edit-chip")).some((el) => el.textContent.includes("E2E Partner")));
  await page.keyboard.press("Escape");

  // Screenshot via Google Drive link (modal flow)
  await page.locator(".field__label-row .link-btn", { hasText: "+ Link Google Drive" }).click();
  await page.locator("dialog.modal").waitFor({ state: "visible" });
  await page.fill("#prompt-input", "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view");
  await page.locator("dialog.modal button", { hasText: "Tambah Screenshot" }).click();
  await page.waitForSelector(".shot-slot--filled");

  // Video URL, links
  await page.fill("#project-video-url", "https://www.youtube.com/watch?v=aqz-KE-bpKQ");
  await page.waitForFunction(() => document.querySelector(".video-url-hint")?.textContent.includes("YouTube"));
  await page.fill("#project-github", "github.com/example/e2e-smoke");
  await page.fill("#project-demo", "https://example.com/e2e-smoke");

  check((await page.locator(".preview-card .project-card__title").innerText()) === TITLE, "live card preview updates with the project title");
  check((await page.locator(".checklist__item.is-done").count()) === 4, "completeness checklist marks all four items complete");
  check((await page.locator(".segmented--4 .segmented__btn.is-active").innerText()) === "Other", "category selection updates");

  await page.locator("#project-form button[type=submit]").click();
  await page.waitForURL((url) => url.pathname === pathOf("/dashboard"), { timeout: 30000 });
  await rowFor(TITLE).waitFor();
  check((await rowFor(TITLE).innerText()).includes("PENDING"), "new submission is listed with PENDING status");
  const href = await rowFor(TITLE).locator("a.submission-row__title").getAttribute("href");
  const projectId = href.split("/").pop();
  check(Boolean(projectId), "submitted project has a detail URL");

  await logout();

  // Pending project must stay invisible to the public.
  await page.goto(`${BASE}/projects/${projectId}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".not-found-card");
  check((await page.locator(".not-found-card").innerText()).includes("tidak ditemukan"), "pending project detail is hidden from public visitors");
  check((await page.locator(".detail-title").count()) === 0, "pending project does not render public detail content");

  // -----------------------------------------------------------------------
  // 2. Admin rejects with a required reason
  // -----------------------------------------------------------------------
  console.log("\n2. Admin reject");
  await login("admin@binus.ac.id", "/admin");
  await page.waitForSelector(".queue-item");
  const queueBeforeReject = await page.locator(".queue-item").count();
  check((await queueItemFor(TITLE).count()) === 1, "new submission appears in admin review queue");
  await queueItemFor(TITLE).click();
  await page.waitForFunction((title) => document.querySelector(".review-panel__title")?.textContent === title, TITLE);

  await page.locator(".review-panel__actions button", { hasText: "Tolak & Revisi" }).click();
  await page.waitForSelector("#reject-reason ~ .field__error:not([hidden])");
  check((await page.locator("#reject-reason ~ .field__error").innerText()).includes("wajib diisi"), "rejecting without a reason is blocked");

  await page.fill("#reject-reason", REJECT_REASON);
  await page.locator(".review-panel__actions button", { hasText: "Tolak & Revisi" }).click();
  await queueItemFor(TITLE).waitFor({ state: "detached" });
  check((await page.locator(".queue-item").count()) === queueBeforeReject - 1, "rejected project leaves the pending queue");
  await logout();

  // -----------------------------------------------------------------------
  // 3. Student sees the reason and resubmits
  // -----------------------------------------------------------------------
  console.log("\n3. Student resubmit");
  await login("student@binus.ac.id", "/");
  await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
  await rowFor(TITLE).waitFor();
  check((await rowFor(TITLE).innerText()).includes("REJECTED"), "student dashboard shows REJECTED status");
  check((await rowFor(TITLE).locator(".rejection-panel__text").innerText()).includes("uji E2E"), "student sees admin's rejection reason");
  check(
    (await rowFor(TITLE).locator(".author-more").innerText()) === "+1" && !(await rowFor(TITLE).locator(".submission-row__meta").innerText()).includes("Tim "),
    "dashboard row shows uploader +1 teammate instead of a team total",
  );

  await rowFor(TITLE).locator('a[href$="/edit"]').click();
  await page.waitForURL((url) => url.pathname === pathOf(`/projects/${projectId}/edit`));
  await page.waitForSelector("#project-title");
  check((await page.inputValue("#project-title")) === TITLE, "edit form is prefilled with existing title");
  check((await page.locator(".notice--warning").count()) === 1, "edit form explains rejected projects are resubmitted");

  await page.fill("#project-description", `${await page.inputValue("#project-description")}\n\nRevisi E2E: peran ketua dan anggota tim sudah dijelaskan.`);
  await page.locator("#project-form button[type=submit]").click();
  await page.waitForURL((url) => url.pathname === pathOf("/dashboard"), { timeout: 30000 });
  await rowFor(TITLE).waitFor();
  check((await rowFor(TITLE).innerText()).includes("PENDING"), "resubmitted project returns to PENDING");
  await logout();

  // -----------------------------------------------------------------------
  // 4. Admin approves; audit log records every step
  // -----------------------------------------------------------------------
  console.log("\n4. Admin approve + audit log");
  await login("admin@binus.ac.id", "/admin");
  await page.waitForSelector(".queue-item");
  check((await queueItemFor(TITLE).count()) === 1, "resubmitted project is back in the admin queue");
  await queueItemFor(TITLE).click();
  await page.waitForFunction((title) => document.querySelector(".review-panel__title")?.textContent === title, TITLE);
  await page.locator(".review-panel__actions button", { hasText: "Setujui & Terbitkan" }).click();
  await queueItemFor(TITLE).waitFor({ state: "detached" });

  await page.goto(`${BASE}/admin/projects`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".data-table--projects");
  const logRows = page.locator(".data-table--logs tbody tr", { hasText: TITLE });
  await logRows.first().waitFor();
  const logText = await logRows.allInnerTexts();
  const joinedLogs = logText.join("\n");
  check(joinedLogs.includes("Pending → Approved"), "audit log contains the approval transition");
  check(joinedLogs.includes("Pending → Rejected"), "audit log contains the rejection transition");
  check(joinedLogs.includes("Rejected → Pending"), "audit log contains the resubmission transition");
  check(joinedLogs.includes("Dikirim → Pending"), "audit log contains the submission transition");
  check(joinedLogs.includes("uji E2E"), "audit log preserves the rejection reason");
  await logout();

  // -----------------------------------------------------------------------
  // 5. Approved edits go live instantly (PRD §5.1.4)
  // -----------------------------------------------------------------------
  console.log("\n5. Approved edit goes live instantly");
  await login("student@binus.ac.id", "/");
  await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
  await rowFor(TITLE).waitFor();
  check((await rowFor(TITLE).innerText()).includes("APPROVED"), "approved project is marked APPROVED on the dashboard");
  await rowFor(TITLE).locator('a[href$="/edit"]').click();
  await page.waitForURL((url) => url.pathname === pathOf(`/projects/${projectId}/edit`));
  await page.waitForSelector("#project-title");
  check((await page.locator(".notice--success").count()) === 1, "edit form explains approved edits go live without re-review");
  await page.fill("#project-description", `${await page.inputValue("#project-description")}\n\nPembaruan pasca-terbit (uji E2E).`);
  await page.locator("#project-form button[type=submit]").click();
  await page.waitForURL((url) => url.pathname === pathOf("/dashboard"), { timeout: 30000 });
  await rowFor(TITLE).waitFor();
  check((await rowFor(TITLE).innerText()).includes("APPROVED"), "approved project stays APPROVED after owner edit");
  await logout();

  // -----------------------------------------------------------------------
  // 6. Public discovery, filters, sorting, pagination + detail page
  // -----------------------------------------------------------------------
  console.log("\n6. Public discovery + detail");
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".project-card");
  // The catalog may paint from localStorage first (stale-while-revalidate);
  // wait for the fresh Supabase result containing the newly approved project.
  await page.waitForFunction(
    (title) => Array.from(document.querySelectorAll(".project-card__title")).some((el) => el.textContent === title),
    TITLE,
    { timeout: 30000 },
  );
  check((await page.locator(".pagination .page-btn").count()) >= 4, "pagination appears when approved projects exceed one page");
  await page.locator(".pagination .page-btn", { hasText: /^2$/ }).click();
  await page.waitForFunction(() => document.querySelector(".pagination .page-btn.is-active")?.textContent === "2");
  check((await page.locator(".project-card").count()) >= 1, "page 2 of the catalog shows remaining approved projects");
  await page.locator(".pagination .page-btn", { hasText: /^1$/ }).click();
  await page.waitForFunction(() => document.querySelector(".pagination .page-btn.is-active")?.textContent === "1");

  // Category filter
  await page.locator(".category-row .pill", { hasText: "Website" }).click();
  await page.waitForFunction(() => {
    const cards = Array.from(document.querySelectorAll(".project-card"));
    return cards.length > 0 && cards.every((card) => card.querySelector(".cat-tag")?.textContent === "WEBSITE");
  });
  check(true, "category filter shows only Website projects");
  await page.locator(".category-row .pill", { hasText: "Semua" }).click();

  // Status filter
  await page.selectOption("#filter-status", "in_progress");
  await page.waitForFunction(() => {
    const cards = Array.from(document.querySelectorAll(".project-card"));
    return cards.length > 0 && cards.every((card) => card.textContent.includes("IN PROGRESS"));
  });
  check(true, "status filter shows only In Progress projects");
  await page.selectOption("#filter-status", "all");

  // Tech tag filter
  await page.selectOption("#filter-tag", "Flutter");
  await page.waitForFunction(() => {
    const cards = Array.from(document.querySelectorAll(".project-card"));
    return cards.length > 0 && cards.every((card) => card.textContent.includes("Flutter"));
  });
  check(true, "tech-tag filter narrows to projects using the selected technology");
  await page.selectOption("#filter-tag", "");

  // Sort title A–Z
  await page.selectOption("#filter-sort", "title");
  await page.waitForTimeout(250);
  const sortedTitles = await page.locator(".project-card__title").allInnerTexts();
  const expectedTitles = [...sortedTitles].sort((a, b) => a.localeCompare(b, "id"));
  check(JSON.stringify(sortedTitles) === JSON.stringify(expectedTitles), "title A–Z sort orders the grid alphabetically");
  await page.selectOption("#filter-sort", "newest");

  await page.fill("#home-search", TITLE);
  await page.waitForFunction((title) => {
    const cards = Array.from(document.querySelectorAll(".project-card__title"));
    return cards.length === 1 && cards[0].textContent === title;
  }, TITLE);
  check((await page.locator(".project-card").count()) === 1, "public search finds the newly approved project");
  check((await page.locator(".result-count").innerText()).includes("dari"), "search result count stays visible");

  const newCard = page.locator(".project-card").first();
  check((await newCard.locator(".cat-tag").innerText()) === "OTHER", "public card shows category tag");
  check((await newCard.innerText()).includes("COMPLETED"), "public card shows project status badge");
  check((await newCard.innerText()).includes("Nadia Putri"), "public card shows author name");
  check(
    (await newCard.locator(".author-more").innerText()) === "+1" && !(await newCard.locator(".project-card__footer").innerText()).includes("Tim "),
    "public card shows uploader +1 teammate instead of a team total",
  );
  check((await newCard.innerText()).includes("Playwright"), "public card shows tech tags");

  await newCard.click();
  await page.waitForURL((url) => url.pathname === pathOf(`/projects/${projectId}`));
  await page.waitForSelector(".detail-title");
  check((await page.locator(".detail-title").innerText()) === TITLE, "public detail page renders the project");
  check((await page.locator(".video-facade").count()) === 1 && (await page.locator(".video-frame iframe").count()) === 0, "YouTube showcase waits behind a click-to-play facade");
  await page.locator(".video-facade__play").click();
  await page.waitForSelector(".video-frame iframe");
  check((await page.locator(".video-frame iframe").getAttribute("src")).includes("youtube-nocookie.com/embed/"), "YouTube iframe loads only after the visitor presses play");
  check((await page.locator(".about-card__text").allInnerTexts()).join(" ").includes("Pembaruan pasca-terbit"), "approved owner edit is live on the public detail page");
  check((await page.locator(".about-card__features .feature-list li").count()) === 3, "description feature block renders as a checklist");
  check((await page.locator(".gallery-item").count()) === 1, "Google Drive screenshot is listed in the gallery");
  await page.waitForSelector(".gallery-item__fallback:not([hidden])", { timeout: 20000 });
  check((await page.locator(".gallery-item__fallback").innerText()).includes("Siapa saja yang memiliki link"), "unavailable Drive screenshot shows a public-sharing fallback notice");
  check((await page.locator(".team-row").count()) === 2, "team list shows lead + added member");
  check((await page.locator(".badge", { hasText: "TERVERIFIKASI" }).count()) === 1, "detail sidebar marks the published project as verified");
  check((await page.locator("text=Total Dilihat").count()) === 0, "no view-count interaction appears (PRD non-goal)");

  // -----------------------------------------------------------------------
  // 7. Second project: Drive thumbnail + video media ways
  // -----------------------------------------------------------------------
  console.log("\n7. Media ways (Drive thumbnail, upload / Drive video)");
  await login("student@binus.ac.id", "/");
  await page.goto(`${BASE}/submit`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#project-title");
  await page.fill("#project-title", TITLE_2);
  await page.fill("#project-description", "Proyek uji media: thumbnail dari Google Drive dan video showcase.");
  await page.locator(".segmented--4 .segmented__btn", { hasText: "Website" }).click();
  await page.locator(".segmented--2 .segmented__btn", { hasText: "Completed" }).click();

  // Thumbnail from a public Google Drive image link instead of an upload
  await page.locator(".source-toggle__btn", { hasText: "Link Google Drive" }).click();
  await page.waitForSelector("#thumb-drive-url");
  await page.fill("#thumb-drive-url", DRIVE_FILE_URL);
  await page.waitForSelector(".thumb-preview");
  check((await page.locator(".checklist__item").nth(2).getAttribute("class")).includes("is-done"), "Drive thumbnail link satisfies the required thumbnail check");

  // Video: direct MP4 upload in live mode; Drive link only in demo mode (uploads disabled)
  if (mode === "live") {
    await page.setInputFiles("#video-file", videoFixture);
    await page.waitForFunction(() => document.querySelector(".uploaded-video")?.textContent.includes("Video siap diunggah"), null, { timeout: 30000 });
    check(true, "MP4 video is queued for upload on submit");
  }
  await page.fill("#project-video-url", DRIVE_VIDEO_URL);
  await page.waitForFunction(() => document.querySelector(".video-url-hint")?.textContent.includes("Google Drive"));

  await page.locator("#project-form button[type=submit]").click();
  await page.waitForURL((url) => url.pathname === pathOf("/dashboard"), { timeout: 30000 });
  await rowFor(TITLE_2).waitFor();
  check((await rowFor(TITLE_2).innerText()).includes("PENDING"), "second media submission starts PENDING");
  const href2 = await rowFor(TITLE_2).locator("a.submission-row__title").getAttribute("href");
  const projectId2 = href2.split("/").pop();
  await logout();

  await login("admin@binus.ac.id", "/admin");
  await page.waitForSelector(".queue-item");
  await queueItemFor(TITLE_2).click();
  await page.waitForFunction((title) => document.querySelector(".review-panel__title")?.textContent === title, TITLE_2);
  await page.locator(".review-panel__actions button", { hasText: "Setujui & Terbitkan" }).click();
  await queueItemFor(TITLE_2).waitFor({ state: "detached" });
  await logout();

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".project-card");
  await page.fill("#home-search", TITLE_2);
  await page.waitForFunction((title) => {
    const cards = Array.from(document.querySelectorAll(".project-card__title"));
    return cards.length === 1 && cards[0].textContent === title;
  }, TITLE_2);
  await page.locator(".project-card").first().click();
  await page.waitForURL((url) => url.pathname === pathOf(`/projects/${projectId2}`));
  await page.waitForSelector(".detail-title");
  check((await page.locator(".detail-title").innerText()) === TITLE_2, "media test project renders on its public detail page");
  if (mode === "live") {
    check((await page.locator(".video-frame video").count()) === 1, "uploaded MP4 becomes the video player when no YouTube link exists");
    const source = await page.locator(".video-frame video source").getAttribute("src");
    check(source.includes("/storage/v1/object/public/project-videos/"), "uploaded video resolves to the Supabase Storage public URL");
    check((await page.locator(".video-frame iframe").count()) === 0, "uploaded video takes priority over the Google Drive video link");
  } else {
    check((await page.locator(".video-frame iframe").count()) === 1, "Drive video renders as an iframe embed when no YouTube/upload exists");
    const src = await page.locator(".video-frame iframe").getAttribute("src");
    check(src.startsWith("https://drive.google.com/file/d/") && src.endsWith("/preview"), "Drive video uses the trusted drive.google.com preview embed URL");
    check((await page.locator(".video-fallback-note--drive").count()) === 1, "Drive video shows a sharing fallback notice");
  }

  // -----------------------------------------------------------------------
  // 8. Admin deletes any project; student deletes own project
  // -----------------------------------------------------------------------
  console.log("\n8. Deletions");
  await login("admin@binus.ac.id", "/admin");
  await page.goto(`${BASE}/admin/projects`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".data-table--projects");
  await adminProjectRow(TITLE_2).locator("button", { hasText: "Hapus" }).click();
  await page.locator("dialog.modal").waitFor({ state: "visible" });
  await page.locator("dialog.modal button", { hasText: "Hapus Permanen" }).click();
  await adminProjectRow(TITLE_2).waitFor({ state: "detached" });
  check((await adminProjectRow(TITLE_2).count()) === 0, "admin can delete any project permanently");
  await logout();

  await login("student@binus.ac.id", "/");
  await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
  await rowFor(TITLE).waitFor();
  await rowFor(TITLE).locator("button", { hasText: "Hapus" }).click();
  await page.locator("dialog.modal").waitFor({ state: "visible" });
  await page.locator("dialog.modal button", { hasText: "Hapus Permanen" }).click();
  await rowFor(TITLE).waitFor({ state: "detached" });
  check((await rowFor(TITLE).count()) === 0, "student can delete their own project");
  await logout();

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".project-card");
  await page.fill("#home-search", TITLE);
  await page.waitForSelector(".empty-state");
  check((await page.locator(".project-card").count()) === 0, "deleted projects disappear from the public catalog");

  check(browserErrors.length === 0, `no browser console/page errors${browserErrors.length ? `: ${browserErrors.join(" | ")}` : ""}`);
  cleanupTitles.length = 0;
  console.log(`\nPASS — ${passed} assertions. Store mode: ${mode}.`);
} catch (error) {
  console.error(`\nFAIL: ${error.message}`);
  fs.mkdirSync(path.join(here, "screenshots"), { recursive: true });
  await page.screenshot({ path: path.join(here, "screenshots", "e2e-failure.png"), fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  if (cleanupTitles.length) await cleanup([...cleanupTitles]);
  await browser.close();
}
