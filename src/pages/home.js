import { h, clear } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, store } from "../lib/store";
import { projectCard, motif, loadingState, emptyState, sectionTitle } from "../ui/components";
import { toast } from "../ui/toast";

const PAGE_SIZE = 6;
const CATEGORIES = ["all", "game", "website", "app", "other"];
const STATUSES = ["all", "completed", "in_progress"];
const SORTS = ["newest", "oldest", "title"];
const CATALOG_CACHE_KEY = "ps_catalog_cache_v1";

function readCatalogCache() {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const projects = parsed?.projects;
    if (!Array.isArray(projects) || !projects.length) return null;
    const valid = projects.every((p) => p && typeof p.id === "string" && typeof p.title === "string" && p.review_status === "approved");
    return valid ? projects : null;
  } catch {
    return null;
  }
}

function writeCatalogCache(projects) {
  try {
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), projects }));
  } catch {
    // Private mode or full storage: the live catalog still works without a cache.
  }
}

export function renderHome(ctx) {
  const query = ctx.route.query;
  const state = {
    q: query.get("q") || "",
    category: CATEGORIES.includes(query.get("category")) ? query.get("category") : "all",
    status: STATUSES.includes(query.get("status")) ? query.get("status") : "all",
    tag: query.get("tag") || "",
    sort: SORTS.includes(query.get("sort")) ? query.get("sort") : "newest",
    page: Math.max(1, Number.parseInt(query.get("page") || "1", 10) || 1),
  };

  let approved = [];
  let hasCachedCatalog = false;

  const roleBanner = h("div", { class: "home-banner-slot" });
  const listSlot = h("div", { class: "home-list" }, loadingState("Memuat katalog proyek…"));
  const paginationSlot = h("div", { class: "pagination-slot" });

  // Discovery controls
  const searchInput = h("input", {
    class: "input input--search",
    type: "search",
    id: "home-search",
    name: "q",
    placeholder: "Cari judul proyek, deskripsi, atau teknologi (React, Unity, Flutter)...",
    autocomplete: "off",
    "aria-label": "Cari proyek",
  });
  searchInput.value = state.q;

  const statusSelect = h(
    "select",
    { class: "select select--labeled", id: "filter-status", "aria-label": "Filter status proyek" },
    [
      ["all", "Semua Status"],
      ["completed", "Completed"],
      ["in_progress", "In Progress"],
    ].map(([value, label]) => h("option", { value }, label)),
  );
  statusSelect.value = state.status;

  const tagSelect = h("select", { class: "select select--labeled", id: "filter-tag", "aria-label": "Filter teknologi" });
  const sortSelect = h(
    "select",
    { class: "select select--labeled", id: "filter-sort", "aria-label": "Urutkan proyek" },
    [
      ["newest", "Terbaru"],
      ["oldest", "Terlama"],
      ["title", "Judul A–Z"],
    ].map(([value, label]) => h("option", { value }, label)),
  );
  sortSelect.value = state.sort;

  const selectGroup = h(
    "div",
    { class: "select-group" },
    h("div", { class: "select-wrap" }, h("span", { class: "select-wrap__label" }, "Status Proyek"), statusSelect, h("span", { class: "select-wrap__chevron", html: icon("chevronDown", 16) })),
    h("div", { class: "select-wrap" }, h("span", { class: "select-wrap__label" }, "Teknologi"), tagSelect, h("span", { class: "select-wrap__chevron", html: icon("chevronDown", 16) })),
    h("div", { class: "select-wrap" }, h("span", { class: "select-wrap__label" }, "Urutan"), sortSelect, h("span", { class: "select-wrap__chevron", html: icon("chevronDown", 16) })),
  );

  const categoryRow = h("div", { class: "category-row" });
  const countLabel = h("span", { class: "result-count", "aria-live": "polite" });

  const form = h(
    "form",
    { class: "discovery-bar", role: "search", novalidate: true },
    h(
      "div",
      { class: "discovery-form" },
      h(
        "div",
        { class: "search-field" },
        h("span", { class: "search-field__icon", html: icon("search", 18) }),
        searchInput,
      ),
      h("button", { type: "submit", class: "btn btn-gold discovery-submit" }, "Cari Proyek"),
      selectGroup,
    ),
    h("div", { class: "discovery-meta" }, h("span", { class: "discovery-meta__label" }, "Kategori"), categoryRow, countLabel),
  );

  function filterList() {
    const q = state.q.trim().toLowerCase();
    const filtered = approved.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (state.status !== "all" && p.project_status !== state.status) return false;
      if (state.tag && !(p.tech_tags || []).includes(state.tag)) return false;
      if (!q) return true;
      const haystack = [p.title, p.description, ...(p.tech_tags || [])].join(" ").toLowerCase();
      return haystack.includes(q);
    });
    return filtered.sort((a, b) => {
      if (state.sort === "title") return String(a.title).localeCompare(String(b.title), "id");
      const da = new Date(a.created_at).getTime();
      const db = new Date(b.created_at).getTime();
      return state.sort === "oldest" ? da - db : db - da;
    });
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.q.trim()) params.set("q", state.q.trim());
    if (state.category !== "all") params.set("category", state.category);
    if (state.status !== "all") params.set("status", state.status);
    if (state.tag) params.set("tag", state.tag);
    if (state.sort !== "newest") params.set("sort", state.sort);
    if (state.page > 1) params.set("page", String(state.page));
    const qs = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }

  function renderCategoryButtons() {
    clear(categoryRow);
    const counts = { all: approved.length };
    CATEGORIES.slice(1).forEach((cat) => {
      counts[cat] = approved.filter((p) => p.category === cat).length;
    });
    CATEGORIES.forEach((cat) => {
      const label = cat === "all" ? `Semua (${counts.all})` : `${cat[0].toUpperCase()}${cat.slice(1)} (${counts[cat]})`;
      const btn = h(
        "button",
        {
          type: "button",
          class: `pill ${state.category === cat ? "is-active" : ""}`,
          "aria-pressed": String(state.category === cat),
          onClick: () => {
            state.category = cat;
            state.page = 1;
            syncUrl();
            renderCategoryButtons();
            renderList();
          },
        },
        cat === "all" ? `Semua (${counts.all})` : label,
      );
      categoryRow.append(btn);
    });
  }

  function renderTagOptions() {
    const tags = Array.from(new Set(approved.flatMap((p) => p.tech_tags || []))).sort((a, b) => a.localeCompare(b, "id"));
    clear(tagSelect);
    tagSelect.append(h("option", { value: "" }, "Semua Teknologi"));
    tags.forEach((tag) => tagSelect.append(h("option", { value: tag }, tag)));
    if (state.tag && !tags.includes(state.tag)) tagSelect.append(h("option", { value: state.tag }, state.tag));
    tagSelect.value = state.tag;
  }

  function renderList() {
    const filtered = filterList();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    state.page = Math.min(Math.max(1, state.page), totalPages);
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);
    countLabel.textContent = `Menampilkan ${pageItems.length} dari ${approved.length} proyek`;

    clear(listSlot);
    if (!filtered.length) {
      listSlot.append(
        emptyState({
          iconName: "search",
          title: "Tidak ada proyek yang cocok",
          text: "Coba kata kunci lain atau longgarkan filter kategori, status, dan teknologi.",
          action: h(
            "button",
            {
              type: "button",
              class: "btn btn-outline",
              onClick: () => {
                state.q = "";
                state.category = "all";
                state.status = "all";
                state.tag = "";
                state.sort = "newest";
                state.page = 1;
                searchInput.value = "";
                statusSelect.value = "all";
                tagSelect.value = "";
                sortSelect.value = "newest";
                syncUrl();
                renderCategoryButtons();
                renderList();
              },
            },
            "Reset Filter",
          ),
        }),
      );
      clear(paginationSlot);
      return;
    }

    const grid = h("div", { class: "project-grid" }, pageItems.map((project) => projectCard(project)));
    listSlot.append(grid);

    clear(paginationSlot);
    if (totalPages > 1) {
      const go = (page) => {
        state.page = Math.min(Math.max(1, page), totalPages);
        syncUrl();
        renderList();
        listSlot.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      const nav = h("nav", { class: "pagination", "aria-label": "Navigasi halaman katalog" });
      nav.append(
        h("button", { type: "button", class: "page-btn", "aria-label": "Halaman sebelumnya", disabled: state.page === 1, html: icon("chevronLeft", 17), onClick: () => go(state.page - 1) }),
      );
      for (let p = 1; p <= totalPages; p += 1) {
        nav.append(
          h(
            "button",
            { type: "button", class: `page-btn ${p === state.page ? "is-active" : ""}`, "aria-current": p === state.page ? "page" : null, onClick: () => go(p) },
            String(p),
          ),
        );
      }
      nav.append(
        h("button", { type: "button", class: "page-btn", "aria-label": "Halaman berikutnya", disabled: state.page === totalPages, html: icon("chevronRight", 17), onClick: () => go(state.page + 1) }),
      );
      paginationSlot.append(nav);
    }
  }

  // Events
  let debounce = null;
  searchInput.addEventListener("input", () => {
    state.q = searchInput.value;
    state.page = 1;
    window.clearTimeout(debounce);
    debounce = window.setTimeout(() => {
      syncUrl();
      renderList();
    }, 180);
  });
  statusSelect.addEventListener("change", () => {
    state.status = statusSelect.value;
    state.page = 1;
    syncUrl();
    renderList();
  });
  tagSelect.addEventListener("change", () => {
    state.tag = tagSelect.value;
    state.page = 1;
    syncUrl();
    renderList();
  });
  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    state.page = 1;
    syncUrl();
    renderList();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(debounce);
    state.q = searchInput.value;
    state.page = 1;
    syncUrl();
    renderList();
  });

  const root = h(
    "div",
    { class: "page page--home" },
    h(
      "section",
      { class: "page-hero" },
      h(
        "div",
        { class: "container hero-inner" },
        h(
          "div",
          { class: "hero-copy" },
          h("h1", { class: "hero-title" }, "Jelajahi Karya Mahasiswa"),
          h("p", { class: "hero-subtitle" }, "Temukan proyek game, website, dan aplikasi karya mahasiswa Computer Science & Software Engineering BINUS University."),
        ),
        motif(),
      ),
    ),
    h(
      "div",
      { class: "container home-content" },
      roleBanner,
      form,
      sectionTitle("Karya Terbaru"),
      listSlot,
      paginationSlot,
      ctx && !isAdmin(ctx.session)
        ? h(
            "section",
            { class: "cta-band" },
            h("span", { class: "cta-band__glow cta-band__glow--one", "aria-hidden": "true" }),
            h("span", { class: "cta-band__glow cta-band__glow--two", "aria-hidden": "true" }),
            h(
              "div",
              { class: "cta-band__copy" },
              h("h2", null, "Punya proyek kuliah atau riset CSSE?"),
              h("p", null, "Bagikan karya game, website, atau aplikasimu dan bangun portofolio bersama rekan timmu."),
            ),
            h("a", { class: "btn btn-gold cta-band__btn", href: "/submit" }, "Mulai Kirim Proyek ", h("span", { html: icon("arrowRight", 16) })),
          )
        : null,
    ),
  );

  async function loadBanner() {
    clear(roleBanner);
    if (!ctx.session) return;
    if (isAdmin(ctx.session)) {
      try {
        const all = await store.listAllProjects();
        const pending = all.filter((p) => p.review_status === "pending").length;
        ctx.setPendingCount(pending);
        roleBanner.append(
          h(
            "div",
            { class: "role-banner role-banner--admin" },
            h(
              "div",
              { class: "role-banner__copy" },
              h("strong", null, "Mode Moderator Aktif", h("span", { class: "role-banner__dot", "aria-hidden": "true" }, "·"), ctx.session.user.email),
              h("p", null, `${pending} pengajuan baru menunggu peninjauan sebelum ditayangkan ke katalog publik.`),
            ),
            h(
              "div",
              { class: "role-banner__actions" },
              h("a", { class: "btn btn-outline btn-sm", href: "/admin/projects" }, "Semua Proyek & Log"),
              h("a", { class: "btn btn-gold btn-sm", href: "/admin" }, `Buka Antrean (${pending}) `, h("span", { html: icon("arrowRight", 15) })),
            ),
          ),
        );
      } catch {
        // banner is optional; the catalog still renders
      }
      return;
    }
    try {
      const mine = await store.listMyProjects(ctx.session.user.id);
      const count = (status) => mine.filter((p) => p.review_status === status).length;
      const name = ctx.session.profile?.display_name || ctx.session.user.email;
      const nim = ctx.session.profile?.nim;
      roleBanner.append(
        h(
          "div",
          { class: "role-banner role-banner--student" },
          h(
            "div",
            { class: "role-banner__copy" },
            h("strong", null, `Halo, ${name}`, nim ? [h("span", { class: "role-banner__dot", "aria-hidden": "true" }, "·"), `NIM ${nim}`] : null),
            h("p", null, `Status Pengajuan: ${count("approved")} Terbit · ${count("pending")} Menunggu · ${count("rejected")} Perlu Revisi`),
          ),
          h(
            "div",
            { class: "role-banner__actions" },
            h("a", { class: "btn btn-outline btn-sm", href: "/dashboard" }, "Proyek Saya ", h("span", { html: icon("arrowRight", 15) })),
            h("a", { class: "btn btn-primary btn-sm", href: "/submit" }, "+ Kirim Proyek"),
          ),
        ),
      );
    } catch {
      // optional banner
    }
  }

  async function load() {
    try {
      approved = await store.listApprovedProjects();
      hasCachedCatalog = false;
      writeCatalogCache(approved);
      renderTagOptions();
      renderCategoryButtons();
      renderList();
      loadBanner();
    } catch (error) {
      if (hasCachedCatalog) {
        // Stale-while-revalidate: keep showing the last known public catalog.
        toast("Menampilkan katalog tersimpan; gagal memperbarui data terbaru.", "warning", 6000);
        return;
      }
      clear(listSlot);
      listSlot.append(
        emptyState({
          iconName: "alert",
          title: "Gagal memuat katalog",
          text: error?.message || "Periksa koneksi lalu muat ulang halaman.",
          action: h("button", { type: "button", class: "btn btn-primary", onClick: () => load() }, "Coba Lagi"),
        }),
      );
      paginationSlot.replaceChildren();
    }
  }

  // Render the last successful public catalog immediately, then refresh from
  // Supabase in the background so first paint never blocks on the REST call.
  const cachedCatalog = readCatalogCache();
  if (cachedCatalog) {
    approved = cachedCatalog;
    hasCachedCatalog = true;
    renderTagOptions();
    renderCategoryButtons();
    renderList();
  }
  load();
  return root;
}
