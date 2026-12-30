import { h, clear } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, store, humanizeError, projectThumbnail, projectVideo } from "../lib/store";
import { isHttpUrl } from "../lib/media";
import { CATEGORY_LABELS, PROJECT_STATUS_LABELS, REVIEW_STATUS_LABELS, formatDate, pad2 } from "../lib/format";
import { badge, emptyState, loadingState, motif, setButtonLoading, statCard, thumbnail } from "../ui/components";
import { toast } from "../ui/toast";

export function renderAdminQueue(ctx) {
  if (!ctx.session) {
    window.setTimeout(() => ctx.navigate("/login?next=/admin", { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan ke halaman masuk…"));
  }
  if (!isAdmin(ctx.session)) {
    window.setTimeout(() => {
      toast("Halaman antrean hanya dapat diakses moderator.", "error");
      ctx.navigate("/", { replace: true });
    }, 0);
    return h("div", { class: "page" }, loadingState("Akses ditolak. Mengarahkan…"));
  }

  const contentSlot = h("div", { class: "admin-content" }, loadingState("Memuat antrean tinjauan…"));
  const state = {
    projects: [],
    logs: [],
    queue: [],
    selectedId: null,
    reasons: new Map(),
  };

  function monthApprovedCount(logs) {
    const now = new Date();
    return logs.filter((log) => {
      if (log.action !== "approved") return false;
      const d = new Date(log.created_at);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
  }

  function selectedProject() {
    return state.queue.find((p) => p.id === state.selectedId) || null;
  }

  function syncPendingCount() {
    ctx.setPendingCount(state.queue.length);
  }

  async function load() {
    clear(contentSlot);
    contentSlot.append(loadingState("Memuat antrean tinjauan…"));
    try {
      const [projects, logs] = await Promise.all([store.listAllProjects(), store.listModerationLogs().catch(() => [])]);
      state.projects = projects;
      state.logs = logs;
      state.queue = projects
        .filter((p) => p.review_status === "pending")
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      if (!state.queue.some((p) => p.id === state.selectedId)) state.selectedId = state.queue[0]?.id || null;
      syncPendingCount();
      renderContent();
    } catch (error) {
      clear(contentSlot);
      contentSlot.append(
        emptyState({
          iconName: "alert",
          title: "Gagal memuat antrean",
          text: humanizeError(error, "Periksa koneksi lalu coba lagi."),
          action: h("button", { type: "button", class: "btn btn-primary", onClick: load }, "Coba Lagi"),
        }),
      );
    }
  }

  function verificationItems(project) {
    const video = projectVideo(project);
    const hasThumb = Boolean(projectThumbnail(project));
    const hasLinks = [project.github_url, project.demo_url, project.youtube_url, project.drive_video_url].some((url) => isHttpUrl(url));
    return [
      { label: "Thumbnail valid (rasio 16:10)", done: hasThumb, broken: !hasThumb },
      {
        label: video
          ? video.kind === "drive-broken"
            ? "Video Google Drive tidak dapat diputar"
            : `Video showcase aktif (${video.label})`
          : "Video showcase belum dilampirkan (opsional)",
        done: Boolean(video) && video.kind !== "drive-broken",
        broken: video?.kind === "drive-broken",
        neutral: !video,
      },
      {
        label: hasLinks ? "Tautan proyek & Google Drive dapat dibuka" : "Tautan pendukung belum dilampirkan (opsional)",
        done: hasLinks,
        neutral: !hasLinks,
      },
      { label: "Deskripsi & tech stack terisi", done: Boolean(project.description?.trim()) && (project.tech_tags || []).length > 0 },
    ];
  }

  function renderQueueList() {
    const list = h("div", { class: "queue-list" });
    if (!state.queue.length) {
      list.append(
        emptyState({
          iconName: "check",
          title: "Antrean bersih!",
          text: "Semua pengajuan sudah ditinjau. Proyek baru yang masuk akan muncul di sini.",
          action: h("a", { class: "btn btn-outline btn-sm", href: "/admin/projects" }, "Lihat Semua Proyek"),
        }),
      );
      return list;
    }
    state.queue.forEach((project) => {
      const selected = project.id === state.selectedId;
      const row = h(
        "button",
        { type: "button", class: `queue-item ${selected ? "is-selected" : ""}`, "aria-pressed": String(selected) },
        thumbnail(project, { class: "queue-item__thumb" }),
        h(
          "div",
          { class: "queue-item__copy" },
          h("strong", { class: "queue-item__title" }, project.title),
          h("span", { class: "queue-item__meta" }, `${CATEGORY_LABELS[project.category] || project.category}  ·  ${project.author?.display_name || "Mahasiswa"}  ·  ${formatDate(project.created_at)}`),
        ),
        selected
          ? h("span", { class: "badge badge--navy queue-item__status" }, "Ditinjau")
          : h("span", { class: "queue-item__cta" }, "Tinjau ", h("span", { html: icon("arrowRight", 14) })),
      );
      row.addEventListener("click", () => {
        state.selectedId = project.id;
        renderContent();
      });
      list.append(row);
    });
    return list;
  }

  function renderReviewPanel() {
    const project = selectedProject();
    const panel = h("section", { class: "card review-panel" });
    if (!project) {
      panel.append(
        h("div", { class: "review-panel__head review-panel__head--empty" }, h("span", { class: "review-panel__eyebrow" }, "Tinjau Proyek")),
        emptyState({
          iconName: "inbox",
          title: "Tidak ada pengajuan menunggu",
          text: "Pilih proyek dari antrean untuk melihat pratinjau moderasi. Saat ini belum ada pengajuan baru.",
          action: h("a", { class: "btn btn-outline btn-sm", href: "/admin/projects" }, "Kelola Semua Proyek"),
        }),
      );
      return panel;
    }

    const verif = h(
      "ul",
      { class: "verification-list" },
      verificationItems(project).map((item) => {
        const cls = item.broken ? "is-broken" : item.done ? "is-done" : "is-neutral";
        const iconName = item.broken ? "alert" : item.done ? "check" : "circle";
        return h("li", { class: `verification-item ${cls}` }, h("span", { class: "verification-item__icon", html: icon(iconName, 15) }), h("span", null, item.label));
      }),
    );

    const textarea = h("textarea", {
      class: "input textarea",
      id: "reject-reason",
      rows: "3",
      placeholder: "Tulis alasan jelas agar mahasiswa dapat memperbaiki...",
      maxlength: "1000",
    });
    textarea.value = state.reasons.get(project.id) || "";
    const reasonError = h("p", { class: "field__error", role: "alert", hidden: true });
    textarea.addEventListener("input", () => {
      state.reasons.set(project.id, textarea.value);
      if (textarea.value.trim()) reasonError.hidden = true;
    });

    const rejectBtn = h("button", { type: "button", class: "btn btn-soft-red" }, "Tolak & Revisi");
    const approveBtn = h("button", { type: "button", class: "btn btn-green" }, "Setujui & Terbitkan ", h("span", { html: icon("arrowRight", 16) }));

    async function decide(action) {
      reasonError.hidden = true;
      let reason = "";
      if (action === "rejected") {
        reason = textarea.value.trim();
        if (!reason) {
          reasonError.textContent = "Alasan penolakan wajib diisi sebelum menolak pengajuan.";
          reasonError.hidden = false;
          textarea.focus();
          return;
        }
      }
      rejectBtn.disabled = true;
      approveBtn.disabled = true;
      setButtonLoading(action === "rejected" ? rejectBtn : approveBtn, true, action === "rejected" ? "Menolak…" : "Menerbitkan…");
      try {
        const updated = await store.moderateProject(project.id, action, reason, ctx.session);
        state.projects = state.projects.map((p) => (p.id === project.id ? { ...p, ...updated } : p));
        state.queue = state.queue.filter((p) => p.id !== project.id);
        state.reasons.delete(project.id);
        if (action === "approved") state.logs.push({ action: "approved", created_at: new Date().toISOString() });
        state.selectedId = state.queue[0]?.id || null;
        if (action === "approved" && ctx.refreshPendingCount) await ctx.refreshPendingCount();
        syncPendingCount();
        toast(
          action === "approved"
            ? `"${project.title}" disetujui dan langsung tayang di katalog publik.`
            : `"${project.title}" ditolak. Alasan revisi tercatat di riwayat moderasi.`,
          action === "approved" ? "success" : "info",
        );
        renderContent();
      } catch (error) {
        reasonError.textContent = humanizeError(error, "Gagal menyimpan keputusan moderasi.");
        reasonError.hidden = false;
        setButtonLoading(rejectBtn, false);
        setButtonLoading(approveBtn, false);
        rejectBtn.disabled = false;
        approveBtn.disabled = false;
      }
    }
    rejectBtn.addEventListener("click", () => decide("rejected"));
    approveBtn.addEventListener("click", () => decide("approved"));

    panel.append(
      h(
        "div",
        { class: "review-panel__head" },
        h("span", { class: "review-panel__eyebrow" }, `Tinjau Proyek: ${project.title}`),
        h("a", { class: "review-panel__preview-link", href: `/projects/${project.id}?from=queue` }, "Pratinjau Penuh ", h("span", { html: icon("arrowUpRight", 14) })),
      ),
      h(
        "div",
        { class: "review-panel__body" },
        thumbnail(project, { class: "review-panel__thumb" }),
        h("h2", { class: "review-panel__title" }, project.title),
        h(
          "p",
          { class: "review-panel__meta" },
          `${CATEGORY_LABELS[project.category] || project.category} · ${PROJECT_STATUS_LABELS[project.project_status] || project.project_status} · dikirim ${project.author?.display_name || "Mahasiswa"} · ${formatDate(project.created_at)}`,
        ),
        h("span", { class: "review-panel__label" }, "Verifikasi Media & Tautan"),
        verif,
        h("label", { class: "field__label", for: "reject-reason" }, "Alasan Penolakan (wajib jika menolak)"),
        textarea,
        reasonError,
        h("div", { class: "review-panel__actions" }, rejectBtn, approveBtn),
      ),
    );
    return panel;
  }

  function renderContent() {
    clear(contentSlot);
    const pendingCount = state.queue.length;
    const approvedCount = state.projects.filter((p) => p.review_status === "approved").length;
    const rejectedCount = state.projects.filter((p) => p.review_status === "rejected").length;
    const monthApproved = monthApprovedCount(state.logs);

    const stats = h(
      "div",
      { class: "stats-grid" },
      statCard("Menunggu Tinjauan", pendingCount, "amber"),
      statCard("Disetujui (Bulan Ini)", monthApproved, "green"),
      statCard("Ditolak / Revisi", rejectedCount, "red"),
      statCard("Total Terpublikasi", approvedCount, "blue"),
    );

    const guide = h(
      "section",
      { class: "card guide-card" },
      h("div", { class: "card-heading" }, h("span", { class: "card-heading__bar", "aria-hidden": "true" }), h("h2", null, "Panduan Kurasi Admin")),
      h(
        "ul",
        { class: "guide-list" },
        ["Thumbnail beresolusi baik dan sesuai isi karya.", "Deskripsi jelas memuat solusi, fitur utama, dan peran anggota tim.", "Tautan demo, YouTube, atau Google Drive publik dapat diakses."].map((text) =>
          h("li", null, h("span", { class: "guide-list__icon", html: icon("check", 16) }), text),
        ),
      ),
      h("div", { class: "guide-note" }, "Sertakan alasan tertulis saat meminta revisi — setiap keputusan tercatat otomatis di riwayat."),
    );

    const queueCard = h(
      "section",
      { class: "card queue-card" },
      h(
        "div",
        { class: "queue-card__head" },
        h("h2", null, "Antrean Pengajuan"),
        badge(`${pendingCount} PENDING`, pendingCount > 0 ? "amber" : "green"),
      ),
      h("div", { class: "queue-card__divider" }),
      renderQueueList(),
    );

    const layout = h(
      "div",
      { class: "admin-queue-layout" },
      h("div", { class: "admin-queue-left" }, queueCard, guide),
      h("div", { class: "admin-queue-right" }, renderReviewPanel()),
    );

    contentSlot.append(stats, layout);
  }

  load();

  return h(
    "div",
    { class: "page page--admin-queue" },
    h(
      "section",
      { class: "page-hero" },
      h(
        "div",
        { class: "container hero-inner" },
        h(
          "div",
          { class: "hero-copy" },
          h("nav", { class: "breadcrumb", "aria-label": "Breadcrumb" }, h("span", null, "Area Admin"), h("span", { class: "breadcrumb__sep" }, "/"), h("span", null, "Antrean Tinjauan")),
          h("h1", { class: "hero-title" }, "Antrean Tinjauan Admin"),
          h("p", { class: "hero-subtitle" }, "Periksa kelengkapan media dan tautan proyek sebelum menyetujui publikasi atau mengirim catatan revisi."),
        ),
        motif(),
      ),
    ),
    h("div", { class: "container page-content" }, contentSlot),
  );
}
