import { h } from "../lib/dom";
import { icon } from "../lib/icons";
import {
  CATEGORY_LABELS,
  PROJECT_STATUS_LABELS,
  REVIEW_STATUS_LABELS,
  avatarVariant,
  excerpt,
  formatDate,
  initials,
  otherMemberCount,
  pad2,
} from "../lib/format";
import { projectThumbnail } from "../lib/store";

export function motifMarkup() {
  const rows = [0, 1, 2, 3]
    .map(
      (i) =>
        `<g transform="translate(0 ${i * 32})">` +
        `<polygon points="10,21 21,0 32,21" class="motif__solid motif__solid--${i + 1}"/>` +
        `<polygon points="48,21 59,0 70,21" class="motif__outline motif__outline--${i + 1}"/>` +
        `</g>`,
    )
    .join("");
  return `<svg class="motif" width="74" height="128" viewBox="0 0 74 128" fill="none" aria-hidden="true">${rows}</svg>`;
}

export function motif() {
  return h("span", { class: "motif-wrap", "aria-hidden": "true", html: motifMarkup() });
}

export function badge(label, tone = "neutral", dot = true) {
  return h(
    "span",
    { class: `badge badge--${tone}` },
    dot ? h("span", { class: "badge__dot", "aria-hidden": "true" }) : null,
    String(label),
  );
}

export function reviewBadge(status) {
  const tone = { approved: "green", pending: "amber", rejected: "red" }[status] || "neutral";
  return badge((REVIEW_STATUS_LABELS[status] || status || "").toUpperCase(), tone);
}

export function projectStatusBadge(status) {
  const tone = status === "completed" ? "green" : "amber";
  return badge((PROJECT_STATUS_LABELS[status] || status || "").toUpperCase(), tone);
}

export function categoryTag(category) {
  return h("span", { class: "cat-tag" }, (CATEGORY_LABELS[category] || category || "Lainnya").toUpperCase());
}

export function avatar(name, size = "md", url = null) {
  const cls = `avatar avatar--${size} avatar--v${avatarVariant(name)}`;
  if (url) {
    return h("span", { class: cls }, h("img", { src: url, alt: "", loading: "lazy" }));
  }
  return h("span", { class: cls, "aria-hidden": "true" }, initials(name));
}

export function techChips(tags, limit = Infinity) {
  const list = Array.isArray(tags) ? tags : [];
  if (!list.length) return h("span", { class: "muted small" }, "Belum ada tech stack");
  const shown = list.slice(0, limit);
  const rest = list.length - shown.length;
  return h(
    "div",
    { class: "chips" },
    shown.map((tag) => h("span", { class: "chip" }, tag)),
    rest > 0 ? h("span", { class: "chip chip--more" }, `+${rest}`) : null,
  );
}

export function thumbnail(project, { class: extra = "", alt = "" } = {}) {
  const src = projectThumbnail(project);
  const wrap = h("div", { class: `thumb ${extra}` });
  const fallbackText = project.drive_thumbnail_url ? "Gambar Google Drive tidak dapat dimuat" : "Thumbnail belum tersedia";
  const fallback = h(
    "div",
    { class: "thumb__fallback", hidden: Boolean(src) },
    h("span", { html: icon("image", 28) }),
    h("span", { class: "thumb__fallback-text" }, fallbackText),
  );
  if (src) {
    const img = h("img", {
      src,
      alt: alt || `Thumbnail proyek ${project.title || ""}`,
      loading: "lazy",
      decoding: "async",
    });
    img.addEventListener("error", () => {
      img.hidden = true;
      fallback.hidden = false;
    });
    wrap.append(img, fallback);
  } else {
    wrap.append(fallback);
  }
  return wrap;
}

/**
 * Uploader identity used on cards, dashboard rows, and the live preview.
 * The "+N" badge counts only the other teammates, never the uploader/lead.
 */
export function uploaderLine(name, others = 0, { avatarUrl = null, size = "sm" } = {}) {
  const label = String(name || "Mahasiswa");
  const count = Math.max(0, Number(others) || 0);
  return h(
    "div",
    { class: "author-line" },
    avatar(label, size, avatarUrl),
    h("span", { class: "author-line__name" }, label),
    count > 0
      ? h(
          "span",
          { class: "author-more", title: `+${count} anggota lain di luar pengunggah`, "aria-label": `${count} anggota lain di luar pengunggah` },
          `+${count}`,
        )
      : null,
  );
}

export function projectCard(project) {
  const authorName = project.author?.display_name || "Mahasiswa";
  return h(
    "a",
    { class: "card project-card", href: `/projects/${project.id}`, "aria-label": `Lihat detail proyek ${project.title}` },
    thumbnail(project, { class: "project-card__media" }),
    h(
      "div",
      { class: "project-card__body" },
      h("div", { class: "project-card__meta" }, categoryTag(project.category), projectStatusBadge(project.project_status)),
      h("h3", { class: "project-card__title" }, project.title),
      h("p", { class: "project-card__desc" }, excerpt(project.description, 128)),
      h(
        "div",
        { class: "project-card__tech" },
        techChips(project.tech_tags, 3),
      ),
      h(
        "div",
        { class: "project-card__footer" },
        uploaderLine(authorName, otherMemberCount(project), { avatarUrl: project.author?.avatar_url || null }),
        h("div", { class: "project-card__submeta" }, h("span", null, formatDate(project.created_at))),
      ),
    ),
  );
}

export function sectionTitle(title, right = null) {
  return h(
    "div",
    { class: "section-head" },
    h("div", { class: "section-title" }, h("span", { class: "section-title__bar", "aria-hidden": "true" }), h("h2", null, title)),
    right,
  );
}

export function statCard(label, value, tone = "blue") {
  const num = typeof value === "number" ? pad2(value) : String(value);
  return h(
    "div",
    { class: `stat-card stat-card--${tone}` },
    h("div", { class: "stat-card__body" }, h("span", { class: "stat-card__label" }, label), h("strong", { class: "stat-card__value" }, num)),
    h("span", { class: "stat-card__dot", "aria-hidden": "true" }, h("span", null)),
  );
}

export function emptyState({ iconName = "inbox", title, text = "", action = null }) {
  return h(
    "div",
    { class: "empty-state" },
    h("div", { class: "empty-state__icon", html: icon(iconName, 28) }),
    h("h3", { class: "empty-state__title" }, title),
    text ? h("p", { class: "empty-state__text" }, text) : null,
    action ? h("div", { class: "empty-state__action" }, action) : null,
  );
}

export function loadingState(text = "Memuat data…") {
  return h(
    "div",
    { class: "loading-state", role: "status" },
    h("span", { class: "spinner", "aria-hidden": "true" }),
    h("span", null, text),
  );
}

export function noticeBox(tone, title, text, action = null) {
  const iconName = tone === "danger" || tone === "warning" ? "alert" : tone === "success" ? "check" : "info";
  return h(
    "div",
    { class: `notice notice--${tone}` },
    h("span", { class: "notice__icon", html: icon(iconName, 18) }),
    h("div", { class: "notice__body" }, title ? h("strong", { class: "notice__title" }, title) : null, h("p", { class: "notice__text" }, text)),
    action,
  );
}

export function formField({ id, label, hint = "", errorEl = null, required = false, control }) {
  return h(
    "div",
    { class: "field" },
    h("label", { class: "field__label", for: id }, label, required ? h("span", { class: "field__req", "aria-hidden": "true" }, " *") : null),
    control,
    hint ? h("p", { class: "field__hint" }, hint) : null,
    errorEl,
  );
}

export function inputError(id) {
  return h("p", { class: "field__error", id, role: "alert", hidden: true });
}

export function showError(errorEl, message) {
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

export function setButtonLoading(button, loading, loadingLabel = "Memproses…") {
  if (!button) return;
  if (loading) {
    button.dataset.label = button.textContent;
    button.disabled = true;
    button.classList.add("is-loading");
    button.textContent = loadingLabel;
  } else {
    button.disabled = false;
    button.classList.remove("is-loading");
    if (button.dataset.label) button.textContent = button.dataset.label;
  }
}
