#!/usr/bin/env node
/**
 * Remove leftover E2E test projects (title starts with "E2E ") and their
 * uploaded files. Safe to run after an interrupted end-to-end test.
 *
 * Usage: npm run cleanup:e2e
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
  console.error("Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (set them or create .env.local).");
  process.exit(1);
}

const adminEmail = process.env.ADMIN_EMAIL || "admin@binus.ac.id";
const adminPassword = process.env.E2E_ADMIN_PASSWORD || "123456";
const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

const { error: loginError } = await client.auth.signInWithPassword({ email: adminEmail, password: adminPassword });
if (loginError) {
  console.error(`Admin login failed: ${loginError.message}`);
  process.exit(1);
}

const { data: projects, error: queryError } = await client.from("projects").select("id,title,thumbnail_path,screenshot_paths,video_path").like("title", "E2E %");
if (queryError) {
  console.error(`Could not list E2E projects: ${queryError.message}`);
  process.exit(1);
}

if (!projects.length) {
  console.log("No leftover E2E projects found.");
  process.exit(0);
}

let deleted = 0;
for (const project of projects) {
  const imagePaths = [project.thumbnail_path, ...(project.screenshot_paths || [])].filter(
    (path) => path && !path.startsWith("/") && !/^https?:\/\//i.test(path),
  );
  if (imagePaths.length) await client.storage.from("project-images").remove(imagePaths).catch(() => {});
  if (project.video_path) await client.storage.from("project-videos").remove([project.video_path]).catch(() => {});
  const { error: deleteError } = await client.from("projects").delete().eq("id", project.id);
  if (deleteError) console.error(`Failed to delete "${project.title}": ${deleteError.message}`);
  else {
    deleted += 1;
    console.log(`Deleted: ${project.title}`);
  }
}
console.log(`Removed ${deleted} of ${projects.length} leftover E2E projects.`);
if (deleted !== projects.length) process.exit(1);
