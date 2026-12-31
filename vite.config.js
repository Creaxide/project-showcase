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

  // Production builds must talk to Supabase. Without these values the app
  // silently falls back to browser-only demo mode, which must never be
  // published over the real site by accident.
  const supabaseUrl = String(process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL || "").trim();
  const supabaseKey = String(process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || "").trim();
  const forceDemo = process.env.VITE_DEMO === "1" || env.VITE_DEMO === "1";
  const allowDemoBuild = process.env.ALLOW_DEMO_BUILD === "1" || env.ALLOW_DEMO_BUILD === "1";
  const hasSupabase =
    Boolean(supabaseUrl && supabaseKey) &&
    !supabaseUrl.includes("your-project") &&
    !supabaseKey.includes("your-publishable");
  if (mode === "production" && !allowDemoBuild && (!hasSupabase || forceDemo)) {
    throw new Error(
      "Refusing production build: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required (and VITE_DEMO must be unset). " +
        "Create .env.local or export them before deploying. Set ALLOW_DEMO_BUILD=1 only for an intentional offline demo build.",
    );
  }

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
