import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // PRD §4.3 names ADMIN_EMAIL as the single source of truth. It is public
  // (an email address, used for UI role hints); RLS enforces the same value
  // from private.app_settings. VITE_ADMIN_EMAIL stays as a backwards-compatible alias.
  const adminEmail =
    process.env.ADMIN_EMAIL ||
    env.ADMIN_EMAIL ||
    process.env.VITE_ADMIN_EMAIL ||
    env.VITE_ADMIN_EMAIL ||
    "admin@binus.ac.id";

  // GitHub Pages project site: https://<user>.github.io/<repo>/
  // Dev stays at "/" so local URLs remain simple; production builds default to
  // "/project-showcase/" unless BASE_PATH is set explicitly (e.g. custom domain).
  const rawBase = process.env.BASE_PATH || env.BASE_PATH || (mode === "development" ? "/" : "/project-showcase/");
  const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

  return {
    base,
    define: {
      __ADMIN_EMAIL__: JSON.stringify(String(adminEmail).trim().toLowerCase()),
    },
    server: { port: 5173, strictPort: false },
    preview: { port: 4173 },
    build: {
      target: "es2022",
      sourcemap: false,
    },
  };
});
