/**
 * GitHub Pages serves project sites from /<repo>/. Vite injects BASE_URL at
 * build time (e.g. "/project-showcase/") and "/" during local dev. App code
 * keeps using root-relative paths ("/projects/..."), and these helpers adapt
 * them to the deployed base path.
 */
const rawBase = import.meta.env.BASE_URL || "/";
export const BASE_PATH = rawBase === "/" ? "" : `/${rawBase.replace(/^\/+|\/+$/g, "")}`;

export function withBase(path) {
  if (typeof path !== "string" || !path) return path;
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (!BASE_PATH) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`) || path.startsWith(`${BASE_PATH}?`) || path.startsWith(`${BASE_PATH}#`)) {
    return path;
  }
  return `${BASE_PATH}${path}`;
}

export function stripBase(pathname) {
  const path = pathname || "/";
  if (!BASE_PATH) return path;
  if (path === BASE_PATH) return "/";
  if (path.startsWith(`${BASE_PATH}/`)) return path.slice(BASE_PATH.length) || "/";
  return path;
}

export function appUrl(path) {
  return `${window.location.origin}${withBase(path)}`;
}
