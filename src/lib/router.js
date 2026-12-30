import { stripBase, withBase } from "./base";

const routes = [
  { name: "home", pattern: /^\/$/, keys: [] },
  { name: "login", pattern: /^\/login\/?$/, keys: [] },
  { name: "submit", pattern: /^\/submit\/?$/, keys: [] },
  { name: "dashboard", pattern: /^\/dashboard\/?$/, keys: [] },
  { name: "profile", pattern: /^\/profile\/?$/, keys: [] },
  { name: "admin-queue", pattern: /^\/admin\/?$/, keys: [] },
  { name: "admin-projects", pattern: /^\/admin\/projects\/?$/, keys: [] },
  { name: "project-edit", pattern: /^\/projects\/([^/]+)\/edit\/?$/, keys: ["id"] },
  { name: "project", pattern: /^\/projects\/([^/]+)\/?$/, keys: ["id"] },
];

export function matchRoute(pathname) {
  const path = stripBase(pathname || "/");
  for (const route of routes) {
    const match = path.match(route.pattern);
    if (!match) continue;
    const params = {};
    route.keys.forEach((key, index) => {
      try {
        params[key] = decodeURIComponent(match[index + 1]);
      } catch {
        params[key] = match[index + 1];
      }
    });
    return { name: route.name, params, query: new URLSearchParams(window.location.search) };
  }
  return { name: "not-found", params: {}, query: new URLSearchParams(window.location.search) };
}

export function navigate(to, { replace = false } = {}) {
  const target = new URL(withBase(to), window.location.origin);
  const next = `${target.pathname}${target.search}${target.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next === current) {
    window.dispatchEvent(new PopStateEvent("popstate"));
    return;
  }
  if (replace) window.history.replaceState({}, "", next);
  else window.history.pushState({}, "", next);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function interceptLinks(root = document) {
  root.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const anchor = event.target.closest("a[href]");
    if (!anchor) return;
    if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
    const href = anchor.getAttribute("href");
    if (!href || !href.startsWith("/") || href.startsWith("//")) return;
    if (anchor.dataset.external === "true") return;
    event.preventDefault();
    navigate(href);
  });
}
