import demoSeed from "../data/demo-seed.json";
import { ADMIN_EMAIL, SUPABASE_ANON_KEY, SUPABASE_URL, isLive, supabase } from "./supabase";
import { appUrl } from "./base";
import { driveImageUrl, driveVideoPreviewUrl, youtubeEmbedUrl } from "./media";

const IMAGE_BUCKET = "project-images";
const VIDEO_BUCKET = "project-videos";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const VIDEO_TYPES = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export class StoreError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "StoreError";
    this.cause = cause;
  }
}

export function humanizeError(error, fallback = "Terjadi kesalahan. Coba lagi.") {
  const raw = String(error?.message || error || "").trim();
  const lower = raw.toLowerCase();
  if (!raw) return fallback;
  if (lower.includes("invalid login credentials")) return "Email atau kata sandi salah.";
  if (lower.includes("email not confirmed")) return "Email belum dikonfirmasi. Cek inbox kamu terlebih dahulu.";
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "Email sudah terdaftar. Silakan masuk.";
  }
  if (lower.includes("password should be at least")) return "Kata sandi minimal 6 karakter.";
  if (lower.includes("unable to validate email") || lower.includes("invalid email")) return "Format email tidak valid.";
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (lower.includes("failed to fetch") || lower.includes("networkerror")) {
    return "Tidak dapat terhubung ke server. Periksa koneksi internet kamu.";
  }
  if (lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("only admin")) {
    return "Akses ditolak. Tindakan ini hanya boleh dilakukan oleh pemilik data atau admin.";
  }
  if (lower.includes("payload too large") || lower.includes("exceeded the maximum allowed size")) {
    return "Ukuran file melebihi batas yang diizinkan.";
  }
  if (lower.includes("mime type") || lower.includes("invalid mime")) {
    return "Format file tidak didukung.";
  }
  return raw.length > 220 ? fallback : raw;
}

function requireLiveClient() {
  if (!supabase) throw new StoreError("Supabase belum dikonfigurasi.");
  return supabase;
}

export function roleForEmail(email) {
  return String(email || "").trim().toLowerCase() === ADMIN_EMAIL ? "admin" : "student";
}

export function isAdmin(session) {
  return Boolean(session?.user?.email) && roleForEmail(session.user.email) === "admin";
}

export function isProfileComplete(session) {
  if (!session) return false;
  if (isAdmin(session)) return true;
  return Boolean(String(session.profile?.display_name || "").trim() && String(session.profile?.nim || "").trim());
}

// ---------------------------------------------------------------------------
// Demo-mode persistence (no Supabase configured or VITE_DEMO=1)
// ---------------------------------------------------------------------------
const DEMO_DB_KEY = "ps_demo_db_v2";
const DEMO_USER_KEY = "ps_demo_user_v2";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function freshDemoDb() {
  const db = clone(demoSeed);
  db.users = db.profiles.map((p) => ({ id: p.id, email: p.email, password: "123456" }));
  return db;
}

function loadDemoDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.profiles)) {
        if (!Array.isArray(parsed.users)) parsed.users = freshDemoDb().users;
        return parsed;
      }
    }
  } catch {
    // corrupt storage falls through to a fresh seed
  }
  const db = freshDemoDb();
  saveDemoDb(db);
  return db;
}

function saveDemoDb(db) {
  try {
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch {
    throw new StoreError("Penyimpanan lokal penuh. Hapus beberapa proyek atau gambar di mode demo.");
  }
}

function demoEmitAuth(event = "DEMO_AUTH") {
  window.dispatchEvent(new CustomEvent("ps-demo-auth", { detail: { event } }));
}

function demoProfileToUser(db, profile) {
  return {
    id: profile.id,
    email: profile.email,
    role: roleForEmail(profile.email),
  };
}

function demoAuthor(db, profileId) {
  const p = db.profiles.find((row) => row.id === profileId);
  return { display_name: p?.display_name || "Mahasiswa", avatar_url: p?.avatar_url || null };
}

function withDemoAuthor(db, project) {
  return { ...project, author: demoAuthor(db, project.author_id) };
}

function demoLog(db, project, actorId, actorEmail, action, oldStatus, newStatus, reason) {
  db.moderation_logs.push({
    id: crypto.randomUUID(),
    project_id: project.id,
    project_title: project.title,
    actor_id: actorId,
    actor_email: actorEmail,
    action,
    old_status: oldStatus,
    new_status: newStatus,
    reason: reason || null,
    created_at: new Date().toISOString(),
  });
}

function demoSession() {
  const db = loadDemoDb();
  let userId = null;
  try {
    userId = localStorage.getItem(DEMO_USER_KEY);
  } catch {
    userId = null;
  }
  if (!userId) return null;
  const profile = db.profiles.find((p) => p.id === userId);
  if (!profile) return null;
  return { user: demoProfileToUser(db, profile), profile };
}

function demoReadFileForPreview(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new StoreError("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------------------------------------
// Live helpers
// ---------------------------------------------------------------------------
async function liveFetchAuthors(authorIds) {
  const ids = Array.from(new Set((authorIds || []).filter(Boolean)));
  if (!ids.length) return new Map();
  const client = requireLiveClient();
  const { data, error } = await client.from("public_profiles").select("id, display_name, avatar_url").in("id", ids);
  if (error) throw new StoreError(humanizeError(error, "Gagal memuat data pengirim."), error);
  return new Map((data || []).map((row) => [row.id, row]));
}

async function liveAttachAuthors(projects) {
  const rows = projects || [];
  const authors = await liveFetchAuthors(rows.map((p) => p.author_id));
  return rows.map((p) => ({
    ...p,
    author: authors.get(p.author_id) || { display_name: "Mahasiswa", avatar_url: null },
  }));
}

async function liveFetchProfile(user) {
  const client = requireLiveClient();
  const { data, error } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw new StoreError(humanizeError(error, "Gagal memuat profil."), error);
  if (data) return data;
  // Self-heal if the signup trigger has not created the row yet.
  const fallbackName = user.user_metadata?.display_name || user.user_metadata?.full_name || null;
  const { error: insertError } = await client
    .from("profiles")
    .insert({ id: user.id, email: user.email, display_name: fallbackName })
    .select("*")
    .maybeSingle();
  if (insertError && insertError.code !== "23505") {
    throw new StoreError(humanizeError(insertError, "Gagal membuat profil."), insertError);
  }
  const { data: created, error: readError } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (readError) throw new StoreError(humanizeError(readError, "Gagal memuat profil."), readError);
  return created;
}

// ---------------------------------------------------------------------------
// Public store API
// ---------------------------------------------------------------------------
export const store = {
  mode: isLive ? "live" : "demo",
  maxImageBytes: MAX_IMAGE_BYTES,
  maxVideoBytes: MAX_VIDEO_BYTES,
  imageTypes: IMAGE_TYPES,
  videoTypes: VIDEO_TYPES,

  // ---- auth --------------------------------------------------------------
  async getSession() {
    if (!isLive) return demoSession();
    const client = requireLiveClient();
    const { data, error } = await client.auth.getSession();
    if (error) throw new StoreError(humanizeError(error, "Gagal memeriksa sesi."), error);
    const user = data.session?.user;
    if (!user) return null;
    const profile = await liveFetchProfile(user);
    return { user: { id: user.id, email: user.email, role: roleForEmail(user.email) }, profile };
  },

  onAuthChange(callback) {
    if (!isLive) {
      const handler = (event) => callback(event.detail?.event || "DEMO_AUTH");
      window.addEventListener("ps-demo-auth", handler);
      return () => window.removeEventListener("ps-demo-auth", handler);
    }
    const client = requireLiveClient();
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      // Defer so Supabase auth calls inside listeners never deadlock.
      window.setTimeout(() => callback(event), 0);
    });
    return () => data.subscription.unsubscribe();
  },

  async signIn(email, password) {
    if (!isLive) {
      const db = loadDemoDb();
      const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
      if (!user || user.password !== password) throw new StoreError("Email atau kata sandi salah.");
      localStorage.setItem(DEMO_USER_KEY, user.id);
      demoEmitAuth("SIGNED_IN");
      return demoSession();
    }
    const client = requireLiveClient();
    const { error } = await client.auth.signInWithPassword({ email: String(email).trim(), password });
    if (error) throw new StoreError(humanizeError(error, "Gagal masuk."), error);
    return this.getSession();
  },

  async signUp({ email, password, displayName }) {
    if (!isLive) {
      const db = loadDemoDb();
      const normalized = String(email).trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        throw new StoreError("Email sudah terdaftar. Silakan masuk.");
      }
      const id = crypto.randomUUID();
      db.users.push({ id, email: normalized, password });
      db.profiles.push({
        id,
        email: normalized,
        display_name: String(displayName || "").trim() || null,
        avatar_url: null,
        nim: null,
        angkatan: null,
        github_url: null,
        linkedin_url: null,
        created_at: new Date().toISOString(),
      });
      saveDemoDb(db);
      localStorage.setItem(DEMO_USER_KEY, id);
      demoEmitAuth("SIGNED_IN");
      return { session: demoSession(), needsConfirmation: false };
    }
    const client = requireLiveClient();
    const { data, error } = await client.auth.signUp({
      email: String(email).trim(),
      password,
      options: {
        data: { display_name: String(displayName || "").trim() || undefined, full_name: String(displayName || "").trim() || undefined },
        emailRedirectTo: appUrl("/login"),
      },
    });
    if (error) throw new StoreError(humanizeError(error, "Gagal membuat akun."), error);
    if (!data.session) return { session: null, needsConfirmation: true };
    const session = await this.getSession();
    return { session, needsConfirmation: false };
  },

  async isGoogleEnabled() {
    if (!isLive) return false;
    try {
      const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_ANON_KEY },
      });
      if (!response.ok) return true;
      const settings = await response.json();
      return Boolean(settings?.external?.google);
    } catch {
      // If the preflight cannot run, let the OAuth flow try; the callback
      // error handler on /login will surface any provider problem.
      return true;
    }
  },

  async signInWithGoogle() {
    if (!isLive) {
      throw new StoreError("Login Google memerlukan koneksi Supabase. Di mode demo, gunakan email dan kata sandi.");
    }
    const client = requireLiveClient();
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") || "/";
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: appUrl(`/login?next=${encodeURIComponent(next)}`) },
    });
    if (error) throw new StoreError(humanizeError(error, "Gagal memulai login Google."), error);
  },

  async signOut() {
    if (!isLive) {
      localStorage.removeItem(DEMO_USER_KEY);
      demoEmitAuth("SIGNED_OUT");
      return;
    }
    const client = requireLiveClient();
    const { error } = await client.auth.signOut();
    if (error) throw new StoreError(humanizeError(error, "Gagal keluar."), error);
  },

  async requestPasswordReset(email) {
    if (!isLive) {
      throw new StoreError("Reset kata sandi memerlukan koneksi Supabase. Di mode demo gunakan kata sandi 123456.");
    }
    const client = requireLiveClient();
    const { error } = await client.auth.resetPasswordForEmail(String(email).trim(), {
      redirectTo: appUrl("/login?recovery=1"),
    });
    if (error) throw new StoreError(humanizeError(error, "Gagal mengirim email reset."), error);
  },

  async updatePassword(password) {
    if (!isLive) throw new StoreError("Fitur ini hanya tersedia dengan Supabase.");
    const client = requireLiveClient();
    const { error } = await client.auth.updateUser({ password });
    if (error) throw new StoreError(humanizeError(error, "Gagal memperbarui kata sandi."), error);
  },

  // ---- profile -----------------------------------------------------------
  async saveProfile(userId, values) {
    if (!isLive) {
      const db = loadDemoDb();
      const profile = db.profiles.find((p) => p.id === userId);
      if (!profile) throw new StoreError("Profil tidak ditemukan.");
      Object.assign(profile, {
        display_name: values.display_name,
        nim: values.nim || null,
        angkatan: values.angkatan || null,
        github_url: values.github_url || null,
        linkedin_url: values.linkedin_url || null,
      });
      saveDemoDb(db);
      return profile;
    }
    const client = requireLiveClient();
    const { data, error } = await client
      .from("profiles")
      .update({
        display_name: values.display_name,
        nim: values.nim || null,
        angkatan: values.angkatan || null,
        github_url: values.github_url || null,
        linkedin_url: values.linkedin_url || null,
      })
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw new StoreError(humanizeError(error, "Gagal menyimpan profil."), error);
    return data;
  },

  // ---- projects ----------------------------------------------------------
  async listApprovedProjects() {
    if (!isLive) {
      const db = loadDemoDb();
      return db.projects.filter((p) => p.review_status === "approved").map((p) => withDemoAuthor(db, p));
    }
    const client = requireLiveClient();
    const { data, error } = await client
      .from("projects")
      .select("*")
      .eq("review_status", "approved")
      .order("created_at", { ascending: false });
    if (error) throw new StoreError(humanizeError(error, "Gagal memuat katalog proyek."), error);
    return liveAttachAuthors(data || []);
  },

  async getProject(id) {
    if (!id) return null;
    if (!isLive) {
      const db = loadDemoDb();
      const project = db.projects.find((p) => p.id === id);
      return project ? withDemoAuthor(db, project) : null;
    }
    const client = requireLiveClient();
    const { data, error } = await client.from("projects").select("*").eq("id", id).maybeSingle();
    if (error) {
      if (error.code === "22P02") return null;
      throw new StoreError(humanizeError(error, "Gagal memuat proyek."), error);
    }
    if (!data) return null;
    const [withAuthor] = await liveAttachAuthors([data]);
    return withAuthor;
  },

  async listMyProjects(userId) {
    if (!isLive) {
      const db = loadDemoDb();
      return db.projects
        .filter((p) => p.author_id === userId)
        .map((p) => withDemoAuthor(db, p))
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    }
    const client = requireLiveClient();
    const { data, error } = await client
      .from("projects")
      .select("*")
      .eq("author_id", userId)
      .order("updated_at", { ascending: false });
    if (error) throw new StoreError(humanizeError(error, "Gagal memuat proyek kamu."), error);
    return liveAttachAuthors(data || []);
  },

  async listAllProjects() {
    if (!isLive) {
      const db = loadDemoDb();
      return db.projects.map((p) => withDemoAuthor(db, p));
    }
    const client = requireLiveClient();
    const { data, error } = await client.from("projects").select("*").order("created_at", { ascending: false });
    if (error) throw new StoreError(humanizeError(error, "Gagal memuat semua proyek."), error);
    return liveAttachAuthors(data || []);
  },

  async createProject(payload, session) {
    if (!session?.user?.id) throw new StoreError("Kamu harus masuk terlebih dahulu.");
    if (!isLive) {
      const db = loadDemoDb();
      const now = new Date().toISOString();
      const project = {
        id: crypto.randomUUID(),
        author_id: session.user.id,
        ...payload,
        review_status: "pending",
        rejection_reason: null,
        created_at: now,
        updated_at: now,
      };
      db.projects.push(project);
      demoLog(db, project, session.user.id, session.user.email, "submitted", null, "pending", null);
      saveDemoDb(db);
      return withDemoAuthor(db, project);
    }
    const client = requireLiveClient();
    const { data, error } = await client
      .from("projects")
      .insert({
        ...payload,
        author_id: session.user.id,
        review_status: "pending",
        rejection_reason: null,
      })
      .select("*")
      .single();
    if (error) throw new StoreError(humanizeError(error, "Gagal mengirim proyek."), error);
    return data;
  },

  async updateProject(id, payload, session, { resubmit = false } = {}) {
    if (!session?.user?.id) throw new StoreError("Kamu harus masuk terlebih dahulu.");
    const row = { ...payload };
    if (resubmit) {
      row.review_status = "pending";
      row.rejection_reason = null;
    }
    if (!isLive) {
      const db = loadDemoDb();
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx < 0) throw new StoreError("Proyek tidak ditemukan.");
      const old = db.projects[idx];
      const now = new Date().toISOString();
      const updated = { ...old, ...row, updated_at: now };
      db.projects[idx] = updated;
      if (resubmit && old.review_status === "rejected") {
        demoLog(db, updated, session.user.id, session.user.email, "resubmitted", "rejected", "pending", null);
      }
      saveDemoDb(db);
      return withDemoAuthor(db, updated);
    }
    const client = requireLiveClient();
    const { data, error } = await client.from("projects").update(row).eq("id", id).select("*").single();
    if (error) throw new StoreError(humanizeError(error, "Gagal menyimpan perubahan proyek."), error);
    return data;
  },

  async deleteProject(id) {
    if (!isLive) {
      const db = loadDemoDb();
      const project = db.projects.find((p) => p.id === id);
      db.projects = db.projects.filter((p) => p.id !== id);
      db.moderation_logs = db.moderation_logs.filter((log) => log.project_id !== id);
      saveDemoDb(db);
      return project || null;
    }
    const client = requireLiveClient();
    const { data, error } = await client.from("projects").delete().eq("id", id).select("*").maybeSingle();
    if (error) throw new StoreError(humanizeError(error, "Gagal menghapus proyek."), error);
    if (data) {
      // Best-effort storage cleanup after the database row is gone. Policies allow
      // owners to remove their own files and admins to remove any project's files.
      const imagePaths = [data.thumbnail_path, ...(data.screenshot_paths || [])];
      await Promise.all(imagePaths.map((path) => this.removeStorageObject("image", path)));
      if (data.video_path) await this.removeStorageObject("video", data.video_path);
    }
    return data;
  },

  async moderateProject(id, action, reason, session) {
    if (!["approved", "rejected"].includes(action)) throw new StoreError("Aksi moderasi tidak dikenal.");
    const cleanReason = String(reason || "").trim();
    if (action === "rejected" && !cleanReason) throw new StoreError("Alasan penolakan wajib diisi.");
    const values = {
      review_status: action,
      rejection_reason: action === "rejected" ? cleanReason : null,
    };
    if (!isLive) {
      const db = loadDemoDb();
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx < 0) throw new StoreError("Proyek tidak ditemukan.");
      const old = db.projects[idx];
      const updated = { ...old, ...values, updated_at: new Date().toISOString() };
      db.projects[idx] = updated;
      demoLog(db, updated, session?.user?.id || null, session?.user?.email || "system", action, old.review_status, action, values.rejection_reason);
      saveDemoDb(db);
      return withDemoAuthor(db, updated);
    }
    const client = requireLiveClient();
    const { data, error } = await client.from("projects").update(values).eq("id", id).select("*").single();
    if (error) throw new StoreError(humanizeError(error, "Gagal menyimpan keputusan moderasi."), error);
    return data;
  },

  async listModerationLogs() {
    if (!isLive) {
      const db = loadDemoDb();
      return [...db.moderation_logs]
        .map((log) => ({
          ...log,
          project_title: log.project_title || db.projects.find((p) => p.id === log.project_id)?.title || "Proyek",
        }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    const client = requireLiveClient();
    const [logsRes, projectsRes] = await Promise.all([
      client.from("moderation_logs").select("*").order("created_at", { ascending: false }).limit(200),
      client.from("projects").select("id, title"),
    ]);
    if (logsRes.error) throw new StoreError(humanizeError(logsRes.error, "Gagal memuat riwayat moderasi."), logsRes.error);
    if (projectsRes.error) throw new StoreError(humanizeError(projectsRes.error, "Gagal memuat data proyek."), projectsRes.error);
    const titles = new Map((projectsRes.data || []).map((p) => [p.id, p.title]));
    return (logsRes.data || []).map((log) => ({ ...log, project_title: titles.get(log.project_id) || "Proyek" }));
  },

  // ---- storage / media ---------------------------------------------------
  async uploadImage(file, userId, kind = "misc") {
    if (!file) throw new StoreError("Pilih file gambar terlebih dahulu.");
    const ext = IMAGE_TYPES[file.type];
    if (!ext) throw new StoreError("Format gambar harus JPG, PNG, atau WebP.");
    if (file.size > MAX_IMAGE_BYTES) throw new StoreError("Ukuran gambar maksimal 5 MB.");
    if (!isLive) {
      if (file.size > 2 * 1024 * 1024) {
        throw new StoreError("Mode demo: gambar dibatasi 2 MB agar tersimpan di penyimpanan lokal.");
      }
      return demoReadFileForPreview(file);
    }
    const client = requireLiveClient();
    const safeKind = ["thumbnails", "screenshots", "misc"].includes(kind) ? kind : "misc";
    const path = `${userId}/${safeKind}/${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage.from(IMAGE_BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });
    if (error) throw new StoreError(humanizeError(error, "Gagal mengunggah gambar."), error);
    return path;
  },

  async uploadVideo(file, userId) {
    if (!file) throw new StoreError("Pilih file video terlebih dahulu.");
    const ext = VIDEO_TYPES[file.type];
    if (!ext) throw new StoreError("Format video harus MP4 atau WebM.");
    if (file.size > MAX_VIDEO_BYTES) throw new StoreError("Ukuran video maksimal 100 MB.");
    if (!isLive) {
      throw new StoreError("Mode demo: unggah video dinonaktifkan. Gunakan tautan YouTube atau Google Drive.");
    }
    const client = requireLiveClient();
    const path = `${userId}/videos/${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage.from(VIDEO_BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });
    if (error) throw new StoreError(humanizeError(error, "Gagal mengunggah video."), error);
    return path;
  },

  async removeStorageObject(kind, path) {
    if (!isLive || !path) return;
    if (path.startsWith("/") || path.startsWith("data:") || /^https?:\/\//i.test(path)) return;
    const client = requireLiveClient();
    const bucket = kind === "video" ? VIDEO_BUCKET : IMAGE_BUCKET;
    try {
      await client.storage.from(bucket).remove([path]);
    } catch {
      // Best-effort cleanup; an orphaned upload must never block the user.
    }
  },

  resolveImage(ref) {
    if (!ref) return "";
    if (ref.startsWith("/") || ref.startsWith("data:image/") || /^https?:\/\//i.test(ref)) return ref;
    if (!isLive || !supabase) return ref;
    return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(ref).data.publicUrl;
  },

  resolveVideo(path) {
    if (!path) return "";
    if (path.startsWith("/") || path.startsWith("data:video/") || /^https?:\/\//i.test(path)) return path;
    if (!isLive || !supabase) return path;
    return supabase.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl;
  },
};

// ---- project media resolution helpers -------------------------------------
export function projectThumbnail(project) {
  if (!project) return "";
  if (project.thumbnail_path) return store.resolveImage(project.thumbnail_path);
  if (project.drive_thumbnail_url) return driveImageUrl(project.drive_thumbnail_url);
  return "";
}

/**
 * Ordered gallery items. Each item carries its source so the detail page can
 * show a Google Drive-specific fallback notice when a public file disappears.
 */
export function projectScreenshots(project) {
  if (!project) return [];
  const uploaded = (project.screenshot_paths || [])
    .map((path) => store.resolveImage(path))
    .filter(Boolean)
    .map((src) => ({ src, isDrive: false }));
  const drive = (project.drive_screenshot_urls || [])
    .map((url) => driveImageUrl(url))
    .filter(Boolean)
    .map((src) => ({ src, isDrive: true }));
  return [...uploaded, ...drive];
}

/**
 * Video priority from the PRD: YouTube embed → direct upload → Drive preview.
 * Returns { kind, src, fallbackUrl, label } or null when the project has no video.
 */
export function projectVideo(project) {
  if (!project) return null;
  const yt = youtubeEmbedUrl(project.youtube_url);
  if (yt) {
    return { kind: "youtube", src: yt, fallbackUrl: project.youtube_url, label: "YouTube" };
  }
  if (project.video_path) {
    return {
      kind: "upload",
      src: store.resolveVideo(project.video_path),
      fallbackUrl: "",
      label: "Unggahan langsung",
    };
  }
  if (project.drive_video_url) {
    const preview = driveVideoPreviewUrl(project.drive_video_url);
    if (preview) {
      return {
        kind: "drive",
        src: preview,
        fallbackUrl: project.drive_video_url,
        label: "Google Drive",
      };
    }
    return {
      kind: "drive-broken",
      src: "",
      fallbackUrl: project.drive_video_url,
      label: "Google Drive",
    };
  }
  return null;
}
