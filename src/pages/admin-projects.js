import { h, clear } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, store, humanizeError } from "../lib/store";
import {
  ACTION_LABELS,
  CATEGORY_LABELS,
  REVIEW_STATUS_LABELS,
  formatDate,
  formatDateTime,
} from "../lib/format";
import { emptyState, loadingState, motif, reviewBadge, thumbnail } from "../ui/components";
import { toast } from "../ui/toast";
import { confirmDialog } from "../ui/modal";

const FILTERS = ["all", "approved", "pending", "rejected"];

export function renderAdminProjects(ctx) {
  if (!ctx.session) {
    window.setTimeout(() => ctx.navigate("/login?next=/admin/projects", { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan ke halaman masuk…"));
  }
  if (!isAdmin(ctx.session)) {
    window.setTimeout(() => {
      toast("Halaman ini hanya dapat diakses moderator.", "error");
      ctx.navigate("/", { replace: true });
    }, 0);
    return h("div", { class: "page" }, loadingState("Akses ditolak. Mengarahkan…"));
  }

  const contentSlot = h("div", { class: "admin-content" }, loadingState("Memuat semua proyek & log moderasi…"));
  const state = { projects: [], logs: [], filter: "all" };

  async function load() {
    clear(contentSlot);
    contentSlot.append(loadingState("Memuat semua proyek & log moderasi…"));
    try {
      const [projects, logs] = await Promise.all([store.listAllProjects(), store.listModerationLogs()]);
      state.projects = projects;
      state.logs = logs;
      ctx.setPendingCount(projects.filter((p) => p.review_status === "pending").length);
      renderContent();
    } catch (error) {
      clear(contentSlot);
      contentSlot.append(
        emptyState({
          iconName: "alert",
          title: "Gagal memuat data admin",
          text: humanizeError(error, "Periksa koneksi lalu coba lagi."),
          action: h("button", { type: "button", class: "btn btn-primary", onClick: load }, "Coba Lagi"),
        }),
      );
    }
  }

  async function handleDelete(project) {
    const confirmed = await confirmDialog({
      title: "Hapus proyek ini secara permanen?",
      message: `"${project.title}" milik ${project.author?.display_name || "mahasiswa"} akan dihapus dari database beserta riwayat moderasinya.`,
      detail: "Tindakan ini tidak dapat dibatalkan.",
      confirmLabel: "Hapus Permanen",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await store.deleteProject(project.id);
      state.projects = state.projects.filter((p) => p.id !== project.id);
      state.logs = state.logs.filter((log) => log.project_id !== project.id);
      ctx.setPendingCount(state.projects.filter((p) => p.review_status === "pending").length);
      toast(`Proyek "${project.title}" berhasil dihapus permanen.`, "success");
      renderContent();
    } catch (error) {
      toast(humanizeError(error, "Gagal menghapus proyek."), "error");
    }
  }

  function buildProjectTable() {
    const filtered = FILTERS.includes(state.filter) ? state.filter : "all";
    const rows = state.projects
      .filter((p) => filtered === "all" || p.review_status === filtered)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const card = h("section", { class: "card admin-table-card" });
    card.append(
      h("div", { class: "admin-table-card__head" }, h("h2", null, "Kelola Semua Proyek"), h("span", { class: "admin-table-card__count" }, `${state.projects.length} proyek total`)),
      h("div", { class: "admin-table-card__divider" }),
    );

    const pills = h("div", { class: "filter-pills", role: "group", "aria-label": "Filter status publikasi" });
    const labels = { all: "Semua", approved: "Approved", pending: "Pending", rejected: "Rejected" };
    FILTERS.forEach((key) => {
      const count = key === "all" ? state.projects.length : state.projects.filter((p) => p.review_status === key).length;
      const btn = h(
        "button",
        { type: "button", class: `pill ${state.filter === key ? "is-active" : ""}`, "aria-pressed": String(state.filter === key) },
        `${labels[key]} (${count})`,
      );
      btn.addEventListener("click", () => {
        state.filter = key;
        renderContent();
      });
      pills.append(btn);
    });
    card.append(pills);

    if (!rows.length) {
      card.append(
        emptyState({
          iconName: "inbox",
          title: "Tidak ada proyek pada filter ini",
          text: "Pilih filter lain untuk melihat proyek dengan status publikasi yang berbeda.",
        }),
      );
      return card;
    }

    const table = h(
      "div",
      { class: "table-wrap" },
      h(
        "table",
        { class: "data-table data-table--projects" },
        h(
          "thead",
          null,
          h("tr", null, ["Proyek", "Kategori", "Pengirim", "Tanggal", "Status", "Aksi"].map((label) => h("th", { scope: "col" }, label))),
        ),
        h(
          "tbody",
          null,
          rows.map((project) => {
            const previewBtn = h("a", { class: "btn btn-outline btn-sm", href: `/projects/${project.id}?from=all` }, "Pratinjau");
            const deleteBtn = h("button", { type: "button", class: "btn btn-soft-red btn-sm", onClick: () => handleDelete(project) }, "Hapus");
            return h(
              "tr",
              null,
              h(
                "td",
                { "data-label": "Proyek" },
                h(
                  "div",
                  { class: "table-project" },
                  thumbnail(project, { class: "table-project__thumb" }),
                  h("strong", { class: "table-project__title" }, project.title),
                ),
              ),
              h("td", { "data-label": "Kategori", class: "table-muted" }, CATEGORY_LABELS[project.category] || project.category),
              h("td", { "data-label": "Pengirim", class: "table-strong" }, project.author?.display_name || "Mahasiswa"),
              h("td", { "data-label": "Tanggal", class: "table-mono" }, formatDate(project.created_at)),
              h("td", { "data-label": "Status" }, reviewBadge(project.review_status)),
              h("td", { "data-label": "Aksi" }, h("div", { class: "table-actions" }, previewBtn, deleteBtn)),
            );
          }),
        ),
      ),
    );
    card.append(table);
    return card;
  }

  function buildLogCard() {
    const logs = [...state.logs].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const card = h(
      "section",
      { class: "card admin-table-card" },
      h("div", { class: "admin-table-card__head" }, h("h2", null, "Riwayat Moderasi"), h("span", { class: "admin-table-card__count" }, `${logs.length} catatan audit`)),
      h("div", { class: "admin-table-card__divider" }),
    );
    if (!logs.length) {
      card.append(emptyState({ iconName: "history", title: "Belum ada riwayat moderasi", text: "Setiap pengajuan, persetujuan, penolakan, dan pengajuan ulang akan tercatat otomatis di sini." }));
      return card;
    }
    const transition = (log) => {
      const from = log.old_status ? REVIEW_STATUS_LABELS[log.old_status] || log.old_status : "Dikirim";
      const to = REVIEW_STATUS_LABELS[log.new_status] || log.new_status;
      return `${from} → ${to}`;
    };
    const toneClass = (log) => {
      if (log.action === "approved") return "is-approved";
      if (log.action === "rejected") return "is-rejected";
      if (log.action === "resubmitted") return "is-resubmitted";
      return "is-submitted";
    };
    card.append(
      h(
        "div",
        { class: "table-wrap" },
        h(
          "table",
          { class: "data-table data-table--logs" },
          h("thead", null, h("tr", null, ["Waktu", "Aktor", "Proyek", "Transisi Status", "Alasan / Catatan"].map((label) => h("th", { scope: "col" }, label)))),
          h(
            "tbody",
            null,
            logs.map((log) =>
              h(
                "tr",
                null,
                h("td", { "data-label": "Waktu", class: "table-mono" }, formatDateTime(log.created_at)),
                h("td", { "data-label": "Aktor", class: "table-mono table-muted" }, log.actor_email || "system"),
                h("td", { "data-label": "Proyek", class: "table-strong" }, log.project_title || "Proyek"),
                h("td", { "data-label": "Transisi Status" }, h("span", { class: `log-transition ${toneClass(log)}` }, transition(log), h("span", { class: "visually-hidden" }, ` (${ACTION_LABELS[log.action] || log.action})`))),
                h("td", { "data-label": "Alasan / Catatan", class: log.reason ? "table-reason" : "table-muted" }, log.reason || "—"),
              ),
            ),
          ),
        ),
      ),
    );
    return card;
  }

  function renderContent() {
    clear(contentSlot);
    const pendingCount = state.projects.filter((p) => p.review_status === "pending").length;
    contentSlot.append(buildProjectTable(), buildLogCard());
    ctx.setPendingCount(pendingCount);
  }

  load();

  const pendingLabel = Number.isFinite(ctx.pendingCount) ? ` (${ctx.pendingCount})` : "";
  return h(
    "div",
    { class: "page page--admin-projects" },
    h(
      "section",
      { class: "page-hero" },
      h(
        "div",
        { class: "container hero-row" },
        h(
          "div",
          { class: "hero-copy" },
          h("nav", { class: "breadcrumb", "aria-label": "Breadcrumb" }, h("span", null, "Area Admin"), h("span", { class: "breadcrumb__sep" }, "/"), h("span", null, "Semua Proyek & Audit Log")),
          h("h1", { class: "hero-title" }, "Semua Proyek & Log Moderasi"),
          h("p", { class: "hero-subtitle" }, "Telusuri seluruh proyek berdasarkan status publikasi dan pantau riwayat keputusan moderasi."),
        ),
        h(
          "div",
          { class: "hero-actions" },
          h("a", { class: "btn btn-gold", href: "/admin" }, h("span", { html: icon("arrowLeft", 16) }), ` Antrean Tinjauan${pendingLabel}`),
        ),
        motif(),
      ),
    ),
    h("div", { class: "container page-content" }, contentSlot),
  );
}
