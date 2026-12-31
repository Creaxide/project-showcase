#!/usr/bin/env node
/**
 * Database access-rule checks against the configured Supabase project.
 * Creates two temporary pending projects, verifies forbidden actions are
 * rejected, then removes both. Read-only for all existing rows.
 *
 * Usage: npm run test:security
 */
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

if (fs.existsSync(".env.local")) {
  for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim();
  }
}

const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  console.log("SKIP — VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured.");
  process.exit(0);
}

const adminEmail = (process.env.ADMIN_EMAIL || "admin@binus.ac.id").toLowerCase();
const studentEmail = process.env.E2E_STUDENT_EMAIL || "student@binus.ac.id";
const adminPassword = process.env.E2E_ADMIN_PASSWORD || "123456";
const studentPassword = process.env.E2E_STUDENT_PASSWORD || "123456";
const runId = Date.now().toString(36);
const studentTitle = `E2E Security Student ${runId}`;
const adminTitle = `E2E Security Admin ${runId}`;

let passed = 0;
function check(condition, message) {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
  passed += 1;
  console.log(`  ✓ ${message}`);
}

const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const student = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

const studentLogin = await student.auth.signInWithPassword({ email: studentEmail, password: studentPassword });
const adminLogin = await admin.auth.signInWithPassword({ email: adminEmail, password: adminPassword });
if (studentLogin.error || adminLogin.error) {
  console.error("Login failed:", studentLogin.error?.message || adminLogin.error?.message);
  process.exit(1);
}
const studentId = studentLogin.data.user.id;
const adminId = adminLogin.data.user.id;

let studentProject = null;
let adminProject = null;

function baseProject(authorId, title) {
  return {
    author_id: authorId,
    title,
    description: "Temporary project created by tests/security.mjs to verify database access rules.",
    category: "other",
    project_status: "completed",
    tech_tags: ["SecurityTest"],
    team_members: [],
    thumbnail_path: "/thumbs/campusloop.svg",
    screenshot_paths: [],
    drive_screenshot_urls: [],
    review_status: "pending",
    rejection_reason: null,
  };
}

console.log(`\nSecurity checks · ${url}`);
try {
  // --- setup temporary rows ------------------------------------------------
  const created = await student.from("projects").insert(baseProject(studentId, studentTitle)).select("*").single();
  if (created.error) throw new Error(`student temp insert failed: ${created.error.message}`);
  studentProject = created.data;
  check(studentProject.review_status === "pending", "student can create a pending project");

  const createdAdmin = await admin.from("projects").insert(baseProject(adminId, adminTitle)).select("*").single();
  if (createdAdmin.error) throw new Error(`admin temp insert failed: ${createdAdmin.error.message}`);
  adminProject = createdAdmin.data;

  // --- student cannot self-approve / change review columns -----------------
  const approve = await student.from("projects").update({ review_status: "approved" }).eq("id", studentProject.id).select("*");
  check(Boolean(approve.error), "student cannot approve their own project (review guard)");
  const afterApprove = await student.from("projects").select("review_status").eq("id", studentProject.id).single();
  check(afterApprove.data?.review_status === "pending", "review status stays pending after denied update");

  // --- student cannot read moderation log or another pending project ------
  const studentLogs = await student.from("moderation_logs").select("*").limit(5);
  check(!studentLogs.error && (studentLogs.data || []).length === 0, "student cannot read moderation_logs");

  const otherPending = await student.from("projects").select("id,title").eq("id", adminProject.id);
  check(!otherPending.error && (otherPending.data || []).length === 0, "student cannot read another user's pending project");

  // --- student cannot update or delete another user's project -------------
  const otherUpdate = await student.from("projects").update({ title: "hacked" }).eq("id", adminProject.id).select("id");
  check((otherUpdate.data || []).length === 0, "student cannot update another user's project");
  const otherDelete = await student.from("projects").delete().eq("id", adminProject.id).select("id");
  check((otherDelete.data || []).length === 0, "student cannot delete another user's project");
  const stillThere = await admin.from("projects").select("id,title").eq("id", adminProject.id).single();
  check(stillThere.data?.title === adminTitle, "other user's project is unchanged after denied delete/update");

  // --- anonymous visitors only see approved rows ----------------------------
  const anonPending = await anon.from("projects").select("id,title").eq("id", studentProject.id);
  check(!anonPending.error && (anonPending.data || []).length === 0, "anonymous visitor cannot read a pending project");

  const anonLogs = await anon.from("moderation_logs").select("*").limit(1);
  check(Boolean(anonLogs.error) || (anonLogs.data || []).length === 0, "anonymous visitor cannot read moderation_logs");

  const anonProfiles = await anon.from("profiles").select("email").limit(5);
  check(Boolean(anonProfiles.error) || (anonProfiles.data || []).length === 0, "anonymous visitor cannot read profile emails");

  // --- public catalog RPC never returns pending projects --------------------
  const catalog = await anon.rpc("get_public_catalog", {
    p_search: studentTitle,
    p_category: "all",
    p_status: "all",
    p_tag: "",
    p_sort: "newest",
    p_page: 1,
    p_page_size: 6,
  });
  check(!catalog.error && Number(catalog.data?.total) === 0, "public catalog RPC excludes pending projects");
  const catalogAll = await anon.rpc("get_public_catalog", { p_search: "", p_category: "all", p_status: "all", p_tag: "", p_sort: "newest", p_page: 1, p_page_size: 50 });
  check(!catalogAll.error && (catalogAll.data?.projects || []).every((p) => p.review_status === "approved"), "public catalog RPC returns approved rows only");

  // --- public profiles RPC exposes only safe columns -------------------------
  const profiles = await anon.rpc("get_public_profiles", { p_ids: [studentId, adminId] });
  check(!profiles.error && profiles.data.length === 2, "public profiles RPC returns display rows");
  check(profiles.data.every((row) => Object.keys(row).sort().join(",") === "avatar_url,display_name,id"), "public profiles RPC exposes only id, display_name, avatar_url");

  // --- admin can read logs --------------------------------------------------
  const adminLogs = await admin.from("moderation_logs").select("*").limit(5);
  check(!adminLogs.error && (adminLogs.data || []).length > 0, "admin can read moderation_logs");
} catch (error) {
  console.error(`\nFAIL: ${error.message}`);
  process.exitCode = 1;
} finally {
  // Clean up both temporary rows with admin (admin RLS can delete any project).
  for (const project of [studentProject, adminProject]) {
    if (!project?.id) continue;
    const { data: row } = await admin.from("projects").select("id,thumbnail_path,screenshot_paths,video_path").eq("id", project.id).maybeSingle();
    if (row) {
      const images = [row.thumbnail_path, ...(row.screenshot_paths || [])].filter((p) => p && !p.startsWith("/") && !/^https?:/i.test(p));
      if (images.length) await admin.storage.from("project-images").remove(images).catch(() => {});
      if (row.video_path) await admin.storage.from("project-videos").remove([row.video_path]).catch(() => {});
      await admin.from("projects").delete().eq("id", row.id);
    }
  }
}

if (!process.exitCode) console.log(`\nPASS — ${passed} security checks.`);
