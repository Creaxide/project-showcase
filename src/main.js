import "@fontsource/red-hat-display/latin-500.css";
import "@fontsource/red-hat-display/latin-600.css";
import "@fontsource/red-hat-display/latin-700.css";
import "@fontsource/red-hat-display/latin-800.css";
import "@fontsource/red-hat-display/latin-900.css";
import "@fontsource/red-hat-text/latin-400.css";
import "@fontsource/red-hat-text/latin-500.css";
import "@fontsource/red-hat-text/latin-600.css";
import "@fontsource/red-hat-text/latin-700.css";
import "@fontsource/red-hat-mono/latin-400.css";
import "@fontsource/red-hat-mono/latin-500.css";
import "@fontsource/red-hat-mono/latin-600.css";
import "@fontsource/red-hat-mono/latin-700.css";
import "./styles.css";

import { h, clear } from "./lib/dom";
import { matchRoute, navigate, interceptLinks } from "./lib/router";
import { store, isAdmin, isProfileComplete } from "./lib/store";
import { renderHeader } from "./ui/layout";
import { toast } from "./ui/toast";
import { emptyState } from "./ui/components";
import { renderHome } from "./pages/home";
import { renderLogin } from "./pages/login";
import { renderProject } from "./pages/project";
import { renderProjectForm } from "./pages/project-form";
import { renderDashboard } from "./pages/dashboard";
import { renderProfile } from "./pages/profile";
import { renderAdminQueue } from "./pages/admin-queue";
import { renderAdminProjects } from "./pages/admin-projects";

const headerRoot = document.getElementById("site-header");
const mainRoot = document.getElementById("main");

const state = {
  session: null,
  route: { name: "home", params: {}, query: new URLSearchParams() },
  theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
  pendingCount: null,
  recoveryMode: false,
  renderToken: 0,
  sessionEpoch: 0,
};

const PAGE_TITLES = {
  home: "Jelajahi Karya Mahasiswa — Project Showcase CSSE",
  login: "Masuk & Daftar — Project Showcase CSSE",
  submit: "Kirim Proyek Baru — Project Showcase CSSE",
  "project-edit": "Edit Proyek — Project Showcase CSSE",
  project: "Detail Proyek — Project Showcase CSSE",
  dashboard: "Proyek Saya — Project Showcase CSSE",
  profile: "Profil Mahasiswa — Project Showcase CSSE",
  "admin-queue": "Antrean Tinjauan Admin — Project Showcase CSSE",
  "admin-projects": "Semua Proyek & Log — Project Showcase CSSE",
  "not-found": "Halaman tidak ditemukan — Project Showcase CSSE",
};

function safeNext(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) return "";
  return value;
}

function renderHeaderOnly() {
  if (!headerRoot) return;
  clear(headerRoot);
  headerRoot.append(renderHeader(ctx));
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("ps-theme", theme);
  } catch {
    // storage may be blocked; theme still applies for this page
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#070E1A" : "#FFFFFF");
}

async function refreshPendingCount() {
  if (!state.session || !isAdmin(state.session)) {
    state.pendingCount = null;
    renderHeaderOnly();
    return null;
  }
  try {
    const all = await store.listAllProjects();
    state.pendingCount = all.filter((p) => p.review_status === "pending").length;
  } catch {
    // keep previous value
  }
  renderHeaderOnly();
  return state.pendingCount;
}

function setPendingCount(count) {
  const next = Number.isFinite(count) ? count : null;
  if (state.pendingCount === next) return;
  state.pendingCount = next;
  renderHeaderOnly();
}

function applySession(session) {
  // Bump the epoch so an in-flight auth listener (for example the delayed
  // SIGNED_IN callback from an explicit login) cannot re-render or redirect
  // after the page has already navigated away.
  state.sessionEpoch += 1;
  state.session = session || null;
  if (isAdmin(state.session)) {
    refreshPendingCount();
  } else {
    state.pendingCount = null;
    renderHeaderOnly();
  }
}

async function handleSignOut() {
  try {
    await store.signOut();
  } catch (error) {
    toast(error?.message || "Gagal keluar. Coba lagi.", "error");
  }
}

const ctx = {
  get session() {
    return state.session;
  },
  get route() {
    return state.route;
  },
  get theme() {
    return state.theme;
  },
  get pendingCount() {
    return state.pendingCount;
  },
  get recoveryMode() {
    return state.recoveryMode;
  },
  navigate,
  toggleTheme: () => applyTheme(state.theme === "dark" ? "light" : "dark"),
  handleSignOut,
  applySession,
  setPendingCount,
  refreshPendingCount,
  setRecoveryMode: (value) => {
    state.recoveryMode = Boolean(value);
  },
};

function notFoundPage() {
  return h(
    "div",
    { class: "page page--not-found" },
    h(
      "section",
      { class: "page-hero" },
      h(
        "div",
        { class: "container" },
        h("nav", { class: "breadcrumb", "aria-label": "Breadcrumb" }, h("span", null, "404")),
        h("h1", { class: "hero-title" }, "Halaman tidak ditemukan"),
        h("p", { class: "hero-subtitle" }, "Tautan yang kamu buka tidak tersedia atau sudah dipindahkan."),
      ),
    ),
    h(
      "div",
      { class: "container page-content" },
      h(
        "div",
        { class: "card not-found-card" },
        emptyState({
          iconName: "search",
          title: "Sepertinya kamu tersesat",
          text: "Kembali ke katalog untuk menjelajahi karya mahasiswa CSSE, atau buka halaman Proyek Saya bila kamu sudah masuk.",
          action: h("a", { class: "btn btn-primary", href: "/" }, "Kembali ke Katalog"),
        }),
      ),
    ),
  );
}

function renderRoute(page) {
  const route = state.route;
  if (route.name === "home") return renderHome(ctx);
  if (route.name === "login") return renderLogin(ctx);
  if (route.name === "project") return renderProject(ctx);
  if (route.name === "project-edit") return renderProjectForm(ctx, { mode: "edit" });
  if (route.name === "submit") return renderProjectForm(ctx, { mode: "create" });
  if (route.name === "dashboard") return renderDashboard(ctx);
  if (route.name === "profile") return renderProfile(ctx);
  if (route.name === "admin-queue") return renderAdminQueue(ctx);
  if (route.name === "admin-projects") return renderAdminProjects(ctx);
  return notFoundPage();
}

function renderCurrent({ scroll = true } = {}) {
  const token = ++state.renderToken;
  const route = matchRoute(window.location.pathname);
  state.route = route;
  document.title = PAGE_TITLES[route.name] || PAGE_TITLES["not-found"];
  renderHeaderOnly();
  clear(mainRoot);
  let page;
  try {
    page = renderRoute();
  } catch (error) {
    console.error("[route] render failed", error);
    page = h(
      "div",
      { class: "container page-content" },
      emptyState({
        iconName: "alert",
        title: "Terjadi kesalahan saat membuka halaman",
        text: error?.message || "Muat ulang halaman untuk mencoba lagi.",
        action: h("a", { class: "btn btn-primary", href: "/" }, "Kembali ke Beranda"),
      }),
    );
  }
  if (token !== state.renderToken) return;
  if (page instanceof Node) mainRoot.append(page);
  if (scroll) window.scrollTo(0, 0);
  mainRoot.focus({ preventScroll: true });
}

async function init() {
  applyTheme(state.theme);
  interceptLinks(document);

  try {
    state.session = await store.getSession();
  } catch (error) {
    console.error("[boot] session lookup failed", error);
    state.session = null;
  }

  store.onAuthChange(async (event) => {
    if (event === "PASSWORD_RECOVERY") {
      state.recoveryMode = true;
      navigate("/login?recovery=1", { replace: true });
      return;
    }
    if (event === "SIGNED_OUT") {
      state.sessionEpoch += 1;
      const hadSession = Boolean(state.session);
      state.session = null;
      state.pendingCount = null;
      state.recoveryMode = false;
      renderHeaderOnly();
      if (hadSession) {
        toast("Kamu telah keluar dari akun.", "info");
        navigate("/", { replace: true });
      } else {
        renderCurrent({ scroll: false });
      }
      return;
    }

    const epochAtStart = state.sessionEpoch;
    const previousId = state.session?.user?.id || null;
    let session = null;
    try {
      session = await store.getSession();
    } catch (error) {
      console.error("[auth] session refresh failed", error);
      return;
    }
    // An explicit login/logout flow already applied a newer session.
    if (epochAtStart !== state.sessionEpoch) return;
    state.session = session;
    if (isAdmin(session)) await refreshPendingCount();
    else state.pendingCount = null;
    if (epochAtStart !== state.sessionEpoch) return;

    const route = matchRoute(window.location.pathname);
    const currentIsLogin = route.name === "login";
    const next = safeNext(route.query.get("next"));

    if (session && currentIsLogin && !state.recoveryMode) {
      renderHeaderOnly();
      if (isAdmin(session)) navigate(next || "/admin", { replace: true });
      else if (!isProfileComplete(session)) navigate(`/profile${next ? `?next=${encodeURIComponent(next)}` : ""}`, { replace: true });
      else navigate(next || "/", { replace: true });
      return;
    }

    renderHeaderOnly();
    if (route.name !== "login" && (!session || previousId !== session.user.id || event === "USER_UPDATED") && !state.recoveryMode) {
      renderCurrent({ scroll: false });
    }
  });

  window.addEventListener("popstate", () => renderCurrent());
  renderCurrent({ scroll: false });
  if (isAdmin(state.session)) refreshPendingCount();

  // A small readiness marker used by the end-to-end smoke test.
  window.__showcaseReady = true;
  window.__showcaseStoreMode = store.mode;
}

init();
