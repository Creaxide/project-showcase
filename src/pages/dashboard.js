import { h, clear } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, isProfileComplete, store, humanizeError } from "../lib/store";
import { CATEGORY_LABELS, formatDate, otherMemberCount } from "../lib/format";
import { loadingState, motif, statCard, emptyState, reviewBadge, thumbnail, uploaderLine } from "../ui/components";
import { toast } from "../ui/toast";
import { confirmDialog } from "../ui/modal";

export function renderDashboard(ctx) {
  const session = ctx.session;
  if (!session) {
    window.setTimeout(() => ctx.navigate("/login?next=/dashboard", { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan ke halaman masuk…"));
  }
  if (isAdmin(session)) {
    window.setTimeout(() => ctx.navigate("/admin", { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan ke antrean admin…"));
  }
  if (!isProfileComplete(session)) {
    window.setTimeout(() => ctx.navigate("/profile?next=/dashboard", { replace: true }));
    return h("div", { class: "page" }, loadingState("Lengkapi profil mahasiswa terlebih dahulu…"));
  }

  const contentSlot = h("div", { class: "dashboard-content" }, loadingState("Memuat proyek kamu…"));

  async function load() {
    clear(contentSlot);
    contentSlot.append(loadingState("Memuat proyek kamu…"));
    try {
      const projects = await store.listMyProjects(session.user.id);
      renderProjects(projects);
    } catch (error) {
      clear(contentSlot);
      contentSlot.append(
        emptyState({
          iconName: "alert",
          title: "Gagal memuat proyek",
          text: humanizeError(error, "Periksa koneksi lalu coba lagi."),
          action: h("button", { type: "button", class: "btn btn-primary", onClick: load }, "Coba Lagi"),
        }),
      );
    }
  }

  async function handleDelete(project, projects) {
    const confirmed = await confirmDialog({
      title: "Hapus proyek ini?",
      message: `"${project.title}" akan dihapus permanen beserta riwayat moderasinya.`,
      detail: "Tindakan ini tidak dapat dibatalkan.",
      confirmLabel: "Hapus Permanen",
      cancelLabel: "Batal",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await store.deleteProject(project.id);
      toast(`Proyek "${project.title}" berhasil dihapus.`, "success");
      const next = projects.filter((p) => p.id !== project.id);
      renderProjects(next);
    } catch (error) {
      toast(humanizeError(error, "Gagal menghapus proyek."), "error");
    }
  }

  function renderProjects(projects) {
    clear(contentSlot);
    const count = (status) => projects.filter((p) => p.review_status === status).length;
    const stats = h(
      "div",
      { class: "stats-grid" },
      statCard("Total Proyek", projects.length, "blue"),
      statCard("Approved · Terbit", count("approved"), "green"),
      statCard("Pending · Menunggu", count("pending"), "amber"),
      statCard("Rejected · Revisi", count("rejected"), "red"),
    );

    const listHead = h(
      "div",
      { class: "list-heading" },
      h("h2", { class: "list-heading__title" }, "Daftar Pengajuan"),
      h("span", { class: "list-heading__count" }, `${projects.length} proyek terdaftar`),
    );

    if (!projects.length) {
      contentSlot.append(
        stats,
        listHead,
        h(
          "div",
          { class: "card" },
          emptyState({
            iconName: "inbox",
            title: "Belum ada proyek yang dikirim",
            text: "Mulai kirim proyek pertamamu. Setelah dikirim, proyek akan menunggu tinjauan admin sebelum tayang di katalog publik.",
            action: h("a", { class: "btn btn-gold", href: "/submit" }, "+ Kirim Proyek Pertama"),
          }),
        ),
      );
      return;
    }

    const list = h(
      "div",
      { class: "submission-list" },
      projects.map((project) => {
        const metaParts = [
          CATEGORY_LABELS[project.category] || project.category,
          `Diperbarui ${formatDate(project.updated_at)}`,
        ];
        const uploaderName = project.author?.display_name || session.profile?.display_name || "Mahasiswa";
        const titleLink = h("a", { class: "submission-row__title", href: `/projects/${project.id}` }, project.title);
        const rowMain = h(
          "div",
          { class: "submission-row__main" },
          h("a", { class: "submission-row__thumb-link", href: `/projects/${project.id}`, "aria-label": `Lihat proyek ${project.title}` }, thumbnail(project, { class: "submission-row__thumb" })),
          h(
            "div",
            { class: "submission-row__info" },
            titleLink,
            h("p", { class: "submission-row__meta" }, metaParts.join("  ·  ")),
            h(
              "div",
              { class: "submission-row__author" },
              uploaderLine(uploaderName, otherMemberCount(project), { avatarUrl: project.author?.avatar_url || null }),
            ),
          ),
          h("div", { class: "submission-row__status" }, reviewBadge(project.review_status)),
          h(
            "div",
            { class: "submission-row__actions" },
            project.review_status === "rejected"
              ? h("a", { class: "btn btn-gold btn-sm", href: `/projects/${project.id}/edit` }, "Perbaiki & Ajukan Ulang ", h("span", { html: icon("arrowRight", 15) }))
              : [
                  h("a", { class: "btn btn-outline btn-sm", href: `/projects/${project.id}/edit` }, "Edit"),
                  h("button", { type: "button", class: "btn btn-soft-red btn-sm", onClick: () => handleDelete(project, projects) }, "Hapus"),
                ],
          ),
        );
        const row = h("article", { class: `card submission-row submission-row--${project.review_status}` }, rowMain);
        if (project.review_status === "rejected" && project.rejection_reason) {
          row.append(
            h(
              "div",
              { class: "rejection-panel" },
              h(
                "div",
                { class: "rejection-panel__copy" },
                h("strong", { class: "rejection-panel__label" }, "Alasan penolakan dari admin"),
                h("p", { class: "rejection-panel__text" }, project.rejection_reason),
              ),
              h("button", { type: "button", class: "btn btn-soft-red btn-sm rejection-panel__delete", onClick: () => handleDelete(project, projects) }, "Hapus"),
            ),
          );
        }
        return row;
      }),
    );

    contentSlot.append(stats, listHead, list);
  }

  const root = h(
    "div",
    { class: "page page--dashboard" },
    h(
      "section",
      { class: "page-hero" },
      h(
        "div",
        { class: "container hero-row" },
        h(
          "div",
          { class: "hero-copy" },
          h("nav", { class: "breadcrumb", "aria-label": "Breadcrumb" }, h("span", null, "Akun"), h("span", { class: "breadcrumb__sep" }, "/"), h("span", null, "Proyek Saya")),
          h("h1", { class: "hero-title" }, "Proyek Saya"),
          h("p", { class: "hero-subtitle" }, "Pantau status tinjauan setiap proyek, baca catatan revisi, atau ajukan ulang karya."),
        ),
        h("div", { class: "hero-actions" }, h("a", { class: "btn btn-gold", href: "/submit" }, "+ Kirim Proyek Baru")),
        motif(),
      ),
    ),
    h("div", { class: "container page-content" }, contentSlot),
  );

  load();
  return root;
}
