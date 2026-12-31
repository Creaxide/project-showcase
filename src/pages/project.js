import { h } from "../lib/dom";
import { icon } from "../lib/icons";
import {
  isAdmin,
  store,
  projectScreenshots,
  projectThumbnail,
  projectVideo,
  humanizeError,
} from "../lib/store";
import { isHttpUrl, safeHref } from "../lib/media";
import {
  CATEGORY_LABELS,
  PROJECT_STATUS_LABELS,
  REVIEW_STATUS_LABELS,
  excerpt,
  formatDate,
  initials,
  parseDescription,
  teamCount,
} from "../lib/format";
import {
  avatar,
  badge,
  categoryTag,
  emptyState,
  loadingState,
  motif,
  projectStatusBadge,
  reviewBadge,
  techChips,
  thumbnail,
} from "../ui/components";
import { toast } from "../ui/toast";
import { confirmDialog, promptDialog } from "../ui/modal";

function safeImage(src, alt, { isDrive = false } = {}) {
  const img = h("img", { src, alt, loading: "lazy", decoding: "async" });
  const message = isDrive
    ? 'Gambar Google Drive tidak dapat dimuat. Pastikan file dibagikan dengan akses "Siapa saja yang memiliki link".'
    : "Tangkapan layar tidak dapat dimuat.";
  const fallback = h(
    "div",
    { class: "gallery-item__fallback", hidden: true },
    h("span", { class: "gallery-item__fallback-icon", html: icon("image", 24) }),
    h("span", { class: "gallery-item__fallback-text" }, message),
  );
  img.addEventListener("error", () => {
    img.hidden = true;
    fallback.hidden = false;
  });
  return [img, fallback];
}

function linkButton(href, label, iconName, kind = "outline") {
  return h(
    "a",
    {
      class: `link-button link-button--${kind}`,
      href: safeHref(href),
      target: "_blank",
      rel: "noopener noreferrer",
    },
    h("span", { class: "link-button__icon", html: icon(iconName, 16) }),
    h("span", { class: "link-button__label" }, label),
    h("span", { class: "link-button__arrow", html: icon("arrowUpRight", 15) }),
  );
}

export function renderProject(ctx) {
  const id = ctx.route.params.id;
  const root = h("div", { class: "page page--detail" }, h("div", { class: "container page-content" }, loadingState("Memuat proyek…")));

  function showNotFound(message = "Proyek mungkin belum disetujui, sudah dihapus, atau tautannya salah.") {
    root.replaceChildren(
      h(
        "div",
        { class: "container page-content" },
        h(
          "div",
          { class: "card not-found-card" },
          emptyState({
            iconName: "search",
            title: "Proyek tidak ditemukan",
            text: message,
            action: h("a", { class: "btn btn-primary", href: ctx.session ? (isAdmin(ctx.session) ? "/admin/projects" : "/") : "/" }, ctx.session && isAdmin(ctx.session) ? "Kembali ke Semua Proyek" : "Kembali ke Katalog"),
          }),
        ),
      ),
    );
  }

  async function moderate(project, action) {
    let reason = "";
    if (action === "rejected") {
      reason = await promptDialog({
        title: "Tolak pengajuan proyek",
        message: `Tulis alasan yang jelas agar ${project.author?.display_name || "mahasiswa"} dapat memperbaiki "${project.title}".`,
        label: "Alasan Penolakan (wajib)",
        placeholder: "Contoh: Thumbnail kurang jelas dan deskripsi belum menjelaskan peran anggota tim.",
        confirmLabel: "Tolak & Minta Revisi",
        multiline: true,
        required: true,
        validate: (value) => (value.trim().length < 5 ? "Alasan penolakan terlalu singkat (min. 5 karakter)." : ""),
      });
      if (reason == null) return;
    } else {
      const confirmed = await confirmDialog({
        title: "Setujui dan terbitkan proyek?",
        message: `"${project.title}" akan langsung tayang di katalog publik dan dapat dilihat siapa saja.`,
        confirmLabel: "Setujui & Terbitkan",
        cancelLabel: "Batal",
      });
      if (!confirmed) return;
    }
    try {
      await store.moderateProject(project.id, action, reason, ctx.session);
      toast(action === "approved" ? `"${project.title}" berhasil diterbitkan ke katalog publik.` : `"${project.title}" ditolak dan dikembalikan ke mahasiswa untuk direvisi.`, action === "approved" ? "success" : "info");
      if (ctx.refreshPendingCount) await ctx.refreshPendingCount();
      ctx.navigate(`${window.location.pathname}${window.location.search}`, { replace: true });
    } catch (error) {
      toast(humanizeError(error, "Gagal menyimpan keputusan moderasi."), "error");
    }
  }

  async function deleteOwnProject(project) {
    const confirmed = await confirmDialog({
      title: "Hapus proyek ini?",
      message: `"${project.title}" akan dihapus permanen beserta riwayat moderasinya.`,
      detail: "Tindakan ini tidak dapat dibatalkan.",
      confirmLabel: "Hapus Permanen",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await store.deleteProject(project.id);
      toast(`Proyek "${project.title}" berhasil dihapus.`, "success");
      ctx.navigate("/dashboard", { replace: true });
    } catch (error) {
      toast(humanizeError(error, "Gagal menghapus proyek."), "error");
    }
  }

  function buildPage(project) {
    const admin = isAdmin(ctx.session);
    const owner = Boolean(ctx.session?.user?.id && ctx.session.user.id === project.author_id && !admin);
    const privileged = admin || owner;
    const from = ctx.route.query.get("from") || (ctx.route.query.get("from") === "all" ? "all" : "");
    const reviewStatus = project.review_status || "approved";
    const totalTeam = teamCount(project);
    const authorName = project.author?.display_name || "Mahasiswa";
    const screenshots = projectScreenshots(project);
    const video = projectVideo(project);
    const thumbSrc = projectThumbnail(project);

    // Back link + breadcrumb
    let backHref = "/";
    let backLabel = "Semua Proyek";
    let crumbRoot = "Jelajahi";
    if (admin) {
      if (from === "all") {
        backHref = "/admin/projects";
        backLabel = "Kembali ke Semua Proyek";
        crumbRoot = "Semua Proyek & Log";
      } else {
        backHref = "/admin";
        backLabel = reviewStatus === "approved" ? "Kembali ke Antrean" : "Kembali ke Antrean";
        crumbRoot = "Antrean Admin";
      }
    } else if (owner && reviewStatus !== "approved") {
      backHref = "/dashboard";
      backLabel = "Kembali ke Proyek Saya";
      crumbRoot = "Proyek Saya";
    }

    // Hero badges
    const heroBadges = h("div", { class: "detail-badges" }, categoryTag(project.category), projectStatusBadge(project.project_status));
    if (privileged && reviewStatus !== "approved") heroBadges.append(reviewBadge(reviewStatus));

    // Hero links
    const heroActions = h("div", { class: "detail-hero__buttons" });
    if (isHttpUrl(project.github_url)) heroActions.append(h("a", { class: "btn btn-outline", href: project.github_url, target: "_blank", rel: "noopener noreferrer" }, "GitHub ", h("span", { html: icon("arrowUpRight", 15) })));
    if (isHttpUrl(project.demo_url)) heroActions.append(h("a", { class: "btn btn-primary", href: project.demo_url, target: "_blank", rel: "noopener noreferrer" }, "Live Demo ", h("span", { html: icon("arrowUpRight", 15) })));
    if (owner && reviewStatus === "approved") heroActions.append(h("a", { class: "btn btn-outline", href: `/projects/${project.id}/edit` }, h("span", { html: icon("edit", 15) }), " Edit Proyek"));
    if (admin && from === "all") heroActions.append(h("a", { class: "btn btn-outline", href: "/admin/projects" }, "Semua Proyek"));

    const hero = h(
      "section",
      { class: "page-hero detail-hero" },
      h(
        "div",
        { class: "container detail-hero__row" },
        h(
          "div",
          { class: "hero-copy" },
          h(
            "nav",
            { class: "breadcrumb", "aria-label": "Breadcrumb" },
            h("span", null, crumbRoot),
            h("span", { class: "breadcrumb__sep" }, "/"),
            h("span", null, CATEGORY_LABELS[project.category] || project.category),
            h("span", { class: "breadcrumb__sep" }, "/"),
            h("span", null, project.title),
          ),
          h("a", { class: "back-link", href: backHref }, h("span", { html: icon("arrowLeft", 15) }), backLabel),
          h("div", { class: "detail-title-row" }, h("h1", { class: "hero-title detail-title" }, project.title), heroBadges),
        ),
        h("div", { class: "detail-hero__side" }, motif(), heroActions),
      ),
    );

    // Admin moderation bar
    let adminBar = null;
    if (admin) {
      const barCopy = h("div", { class: "admin-mod-bar__copy" });
      if (reviewStatus === "pending") {
        barCopy.append(
          h("span", { class: "admin-mod-bar__eyebrow" }, "Pratinjau Pengajuan Pending"),
          h("strong", { class: "admin-mod-bar__title" }, `Belum tampil di katalog publik · Dikirim oleh ${authorName} (${formatDate(project.created_at)})`),
        );
      } else if (reviewStatus === "rejected") {
        barCopy.append(
          h("span", { class: "admin-mod-bar__eyebrow" }, "Pengajuan Ditolak"),
          h("strong", { class: "admin-mod-bar__title" }, `Alasan: ${excerpt(project.rejection_reason || "—", 140)}`),
        );
      } else {
        barCopy.append(
          h("span", { class: "admin-mod-bar__eyebrow" }, "Proyek Terpublikasi"),
          h("strong", { class: "admin-mod-bar__title" }, `Tayang di katalog publik · Dikirim oleh ${authorName} (${formatDate(project.created_at)})`),
        );
      }
      const backBtn = h("a", { class: "btn btn-outline btn-sm", href: backHref }, h("span", { html: icon("arrowLeft", 15) }), ` ${backLabel}`);
      const actions = h("div", { class: "admin-mod-bar__actions" });
      if (reviewStatus !== "approved") {
        const rejectBtn = h("button", { type: "button", class: "btn btn-soft-red btn-sm" }, "Tolak + Alasan");
        rejectBtn.addEventListener("click", () => moderate(project, "rejected"));
        const approveBtn = h("button", { type: "button", class: "btn btn-green btn-sm" }, "Setujui & Terbitkan ", h("span", { html: icon("arrowRight", 15) }));
        approveBtn.addEventListener("click", () => moderate(project, "approved"));
        actions.append(rejectBtn, approveBtn);
      }
      adminBar = h("div", { class: "admin-mod-bar" }, backBtn, barCopy, actions);
    }

    // Owner bar for private statuses
    let ownerBar = null;
    if (owner && reviewStatus === "rejected") {
      const editBtn = h("a", { class: "btn btn-gold btn-sm", href: `/projects/${project.id}/edit` }, "Perbaiki & Ajukan Ulang ", h("span", { html: icon("arrowRight", 15) }));
      const deleteBtn = h("button", { type: "button", class: "btn btn-soft-red btn-sm", onClick: () => deleteOwnProject(project) }, "Hapus Proyek");
      ownerBar = h(
        "div",
        { class: "owner-bar owner-bar--rejected" },
        h("span", { class: "owner-bar__icon", html: icon("alert", 20) }),
        h(
          "div",
          { class: "owner-bar__copy" },
          h("strong", null, "Proyekmu ditolak admin"),
          h("p", null, project.rejection_reason || "Perbaiki proyek lalu ajukan ulang untuk ditinjau kembali."),
        ),
        h("div", { class: "owner-bar__actions" }, editBtn, deleteBtn),
      );
    } else if (owner && reviewStatus === "pending") {
      ownerBar = h(
        "div",
        { class: "owner-bar owner-bar--pending" },
        h("span", { class: "owner-bar__icon", html: icon("clock", 20) }),
        h(
          "div",
          { class: "owner-bar__copy" },
          h("strong", null, "Proyek sedang menunggu tinjauan admin"),
          h("p", null, "Proyek belum tampil di katalog publik sampai disetujui. Kamu masih dapat memperbarui isinya."),
        ),
        h("div", { class: "owner-bar__actions" }, h("a", { class: "btn btn-gold btn-sm", href: `/projects/${project.id}/edit` }, "Edit Proyek")),
      );
    }

    // Video block
    let videoBlock = null;
    if (video) {
      const frame = h("div", { class: "video-frame" });
      const videoChip = h("span", { class: "video-chip" }, h("span", { class: "video-chip__dot", "aria-hidden": "true" }), "Video Showcase");
      const makeIframe = (src) =>
        h("iframe", {
          class: "video-frame__media",
          src,
          title: `Video showcase ${project.title}`,
          allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
          allowfullscreen: true,
          referrerpolicy: "strict-origin-when-cross-origin",
        });
      if (video.kind === "upload") {
        const vid = h("video", { class: "video-frame__media", controls: true, preload: "metadata", playsinline: true, poster: thumbSrc || null });
        vid.append(h("source", { src: video.src }));
        vid.append("Browser kamu tidak mendukung pemutar video HTML5.");
        frame.append(vid);
      } else if (video.kind === "youtube") {
        // Click-to-load facade: no YouTube iframe or third-party requests until
        // the visitor presses play. Keeps first paint clean and avoids the black
        // first frame / failed YouTube thumbnail requests on initial render.
        const facade = h("div", { class: "video-facade" });
        if (thumbSrc) {
          const poster = h("img", {
            class: "video-facade__poster",
            src: thumbSrc,
            alt: "",
            loading: "lazy",
            decoding: "async",
          });
          poster.addEventListener("error", () => poster.remove());
          facade.append(poster);
        }
        const playButton = h(
          "button",
          { type: "button", class: "video-facade__play", "aria-label": `Putar video showcase ${project.title} di YouTube` },
          h("span", { class: "video-facade__play-icon", html: icon("play", 24) }),
          h("span", { class: "video-facade__play-copy" }, h("strong", null, "Putar Video"), h("small", null, "YouTube · klik untuk memuat pemutar")),
        );
        playButton.addEventListener("click", () => {
          const autoplaySrc = `${video.src}${video.src.includes("?") ? "&" : "?"}autoplay=1`;
          frame.replaceChildren(makeIframe(autoplaySrc), videoChip);
        });
        facade.append(playButton);
        frame.append(facade);
      } else if (video.kind === "drive") {
        frame.append(makeIframe(video.src));
      } else {
        frame.classList.add("video-frame--fallback");
        frame.append(
          h(
            "div",
            { class: "video-fallback" },
            h("span", { class: "video-fallback__icon", html: icon("video", 32) }),
            h("strong", null, "Video Google Drive tidak dapat diputar"),
            h("p", null, "Gunakan tautan file video Google Drive (bukan folder), atau buka langsung di Google Drive."),
            video.fallbackUrl ? h("a", { class: "btn btn-outline btn-sm", href: safeHref(video.fallbackUrl), target: "_blank", rel: "noopener noreferrer" }, "Buka di Google Drive ", h("span", { html: icon("arrowUpRight", 14) })) : null,
          ),
        );
      }
      frame.append(videoChip);
      let fallbackNote = null;
      if (video.fallbackUrl && video.kind === "youtube") {
        fallbackNote = h(
          "p",
          { class: "video-fallback-note" },
          "Video tidak tampil? ",
          h("a", { href: safeHref(video.fallbackUrl), target: "_blank", rel: "noopener noreferrer" }, `Buka di ${video.label} `, h("span", { html: icon("arrowUpRight", 13) })),
          ".",
        );
      } else if (video.fallbackUrl && video.kind === "drive") {
        fallbackNote = h(
          "p",
          { class: "video-fallback-note video-fallback-note--drive" },
          'Jika video Google Drive tidak tampil, pastikan file dibagikan dengan akses "Siapa saja yang memiliki link". ',
          h("a", { href: safeHref(video.fallbackUrl), target: "_blank", rel: "noopener noreferrer" }, "Buka di Google Drive ", h("span", { html: icon("arrowUpRight", 13) })),
          ".",
        );
      }
      videoBlock = h("div", { class: "video-block" }, frame, fallbackNote);
    }

    // Gallery
    let gallery = null;
    if (screenshots.length) {
      gallery = h(
        "section",
        { class: "detail-section", "aria-labelledby": "gallery-heading" },
        h("h2", { class: "detail-section__title", id: "gallery-heading" }, "Galeri Screenshot"),
        h(
          "div",
          { class: "gallery-grid" },
          screenshots.map((shot, index) =>
            h(
              "figure",
              { class: "gallery-item" },
              h("div", { class: "gallery-item__frame" }, safeImage(shot.src, `Tangkapan layar ${index + 1} proyek ${project.title}`, { isDrive: shot.isDrive })),
              h("figcaption", { class: "gallery-item__caption" }, `Tangkapan Layar ${index + 1}`),
            ),
          ),
        ),
      );
    }

    // About
    const parsed = parseDescription(project.description);
    const about = h(
      "section",
      { class: "card about-card", "aria-labelledby": "about-heading" },
      h("div", { class: "card-heading" }, h("span", { class: "card-heading__bar", "aria-hidden": "true" }), h("h2", { id: "about-heading" }, "Tentang Proyek")),
      parsed.intro
        .split(/\n\s*\n/)
        .filter(Boolean)
        .map((paragraph) => h("p", { class: "about-card__text" }, paragraph)),
      parsed.features.length
        ? h(
            "div",
            { class: "about-card__features" },
            h("span", { class: "about-card__features-label" }, "Fitur Utama"),
            h(
              "ul",
              { class: "feature-list" },
              parsed.features.map((feature) => h("li", null, h("span", { class: "feature-list__icon", html: icon("check", 16) }), feature)),
            ),
          )
        : null,
      parsed.outro
        ? parsed.outro
            .split(/\n\s*\n/)
            .filter(Boolean)
            .map((paragraph) => h("p", { class: "about-card__text about-card__text--after" }, paragraph))
        : null,
    );

    // Aside info
    const publicationPill =
      reviewStatus === "approved"
        ? badge("TERVERIFIKASI", "green")
        : reviewStatus === "pending"
          ? badge("MENUNGGU TINJAUAN", "amber")
          : badge("PERLU REVISI", "red");
    const workStatusClass = project.project_status === "completed" ? "info-value--green" : "info-value--amber";
    const infoRows = [
      ["Status Publikasi", publicationPill],
      ["Kategori", h("span", { class: "info-value" }, CATEGORY_LABELS[project.category] || project.category)],
      ["Status Pengerjaan", h("span", { class: `info-value ${workStatusClass}` }, PROJECT_STATUS_LABELS[project.project_status] || project.project_status)],
      [reviewStatus === "approved" ? "Dipublikasikan" : "Dikirim", h("span", { class: "info-value info-value--mono" }, formatDate(project.created_at))],
      ["Diperbarui", h("span", { class: "info-value info-value--mono" }, formatDate(project.updated_at))],
    ];
    if (privileged && reviewStatus !== "approved") {
      infoRows.push(["Status Tinjauan", reviewBadge(reviewStatus)]);
    }
    const infoCard = h(
      "section",
      { class: "card side-card" },
      h("h2", { class: "side-card__label" }, "Informasi Proyek"),
      h("div", { class: "side-card__divider" }),
      h("dl", { class: "info-list" }, infoRows.map(([label, value]) => h("div", { class: "info-row" }, h("dt", { class: "info-row__label" }, label), h("dd", { class: "info-row__value" }, value)))),
    );

    const techCard = h(
      "section",
      { class: "card side-card" },
      h("h2", { class: "side-card__label" }, "Tech Stack"),
      h("div", { class: "side-card__divider" }),
      techChips(project.tech_tags),
    );

    const teamRows = [
      h(
        "div",
        { class: "team-row team-row--lead" },
        avatar(authorName, "md", project.author?.avatar_url || null),
        h("div", { class: "team-row__copy" }, h("strong", null, authorName), h("small", null, "Ketua · Pengirim")),
      ),
      ...(project.team_members || []).map((name, index) =>
        h(
          "div",
          { class: "team-row" },
          avatar(name, "sm"),
          h("div", { class: "team-row__copy" }, h("strong", null, name), h("small", null, "Anggota")),
        ),
      ),
    ];
    const teamCard = h(
      "section",
      { class: "card side-card" },
      h("h2", { class: "side-card__label" }, `Tim Pembuat (${totalTeam})`),
      h("div", { class: "side-card__divider" }),
      h("div", { class: "team-list" }, teamRows),
    );

    const links = [];
    if (isHttpUrl(project.github_url)) links.push(linkButton(project.github_url, "GitHub Repository", "github", "outline"));
    if (isHttpUrl(project.demo_url)) links.push(linkButton(project.demo_url, "Live Demo", "external", "primary"));
    if (isHttpUrl(project.youtube_url)) links.push(linkButton(project.youtube_url, "Video YouTube", "youtube", "soft"));
    if (isHttpUrl(project.drive_video_url)) links.push(linkButton(project.drive_video_url, "Video Google Drive", "drive", "soft"));
    const linksCard = h(
      "section",
      { class: "card side-card" },
      h("h2", { class: "side-card__label" }, "Tautan Proyek"),
      h("div", { class: "side-card__divider" }),
      links.length ? h("div", { class: "link-list" }, links) : h("p", { class: "muted small" }, "Belum ada tautan pendukung untuk proyek ini."),
    );

    const content = h(
      "div",
      { class: "container page-content detail-content" },
      adminBar,
      ownerBar,
      h(
        "div",
        { class: "detail-layout" },
        h("div", { class: "detail-main" }, videoBlock, gallery, about),
        h("aside", { class: "detail-aside" }, infoCard, techCard, teamCard, linksCard),
      ),
    );

    return h("div", { class: "page page--detail" }, hero, content);
  }

  store
    .getProject(id)
    .then((project) => {
      if (!project) {
        showNotFound();
        return;
      }
      const admin = isAdmin(ctx.session);
      const owner = Boolean(ctx.session?.user?.id && ctx.session.user.id === project.author_id);
      if (project.review_status !== "approved" && !admin && !owner) {
        showNotFound("Proyek ini belum disetujui untuk tampil di katalog publik.");
        return;
      }
      root.replaceChildren(buildPage(project));
    })
    .catch((error) => {
      root.replaceChildren(
        h(
          "div",
          { class: "container page-content" },
          emptyState({
            iconName: "alert",
            title: "Gagal memuat proyek",
            text: humanizeError(error, "Periksa koneksi lalu muat ulang halaman."),
            action: h("a", { class: "btn btn-primary", href: "/" }, "Kembali ke Katalog"),
          }),
        ),
      );
    });

  return root;
}
