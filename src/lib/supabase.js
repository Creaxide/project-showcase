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

// ---------------------------------------------------------------------------
// Session persistence ("Ingat saya")
// Remembered sessions go to localStorage; unchecked sessions go to
// sessionStorage so closing the browser/tab signs the user out.
// ---------------------------------------------------------------------------
const REMEMBER_KEY = "ps_remember";

function isRemembered() {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== "0";
  } catch {
    return true;
  }
}

export function configureAuthPersistence(remember) {
  const persistent = remember !== false;
  try {
    localStorage.setItem(REMEMBER_KEY, persistent ? "1" : "0");
    if (!persistent) {
      // Remove old persistent Supabase auth keys so they cannot revive a
      // "remember me" session after the browser is closed.
      for (let i = localStorage.length - 1; i >= 0; i -= 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith("sb-") && key.includes("-auth-token")) localStorage.removeItem(key);
      }
    }
  } catch {
    // Blocked storage: Supabase will still work for this page in memory.
  }
}

const authStorage = {
  getItem(key) {
    try {
      if (isRemembered()) return localStorage.getItem(key) ?? sessionStorage.getItem(key);
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      if (isRemembered()) {
        sessionStorage.removeItem(key);
        localStorage.setItem(key, value);
      } else {
        localStorage.removeItem(key);
        sessionStorage.setItem(key, value);
      }
    } catch {
      // ignore storage quota / privacy mode errors
    }
  },
  removeItem(key) {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

export const supabase = isLive
  ? createClient(url, anonKey, {
      auth: {
        storage: authStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    })
  : null;
