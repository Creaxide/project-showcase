import { createClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();
const forceDemo = import.meta.env.VITE_DEMO === "1";

const hasConfig =
  Boolean(url && anonKey) &&
  !url.includes("your-project") &&
  !anonKey.includes("your-publishable");

// Public project coordinates; also used for the non-redirecting auth settings
// preflight (e.g. checking whether the Google provider is enabled).
export const SUPABASE_URL = url;
export const SUPABASE_ANON_KEY = anonKey;

export const isLive = hasConfig && !forceDemo;

export const ADMIN_EMAIL = String(__ADMIN_EMAIL__ || "admin@binus.ac.id")
  .trim()
  .toLowerCase();

export const supabase = isLive
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    })
  : null;
