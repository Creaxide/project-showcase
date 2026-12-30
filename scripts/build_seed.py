#!/usr/bin/env python3
"""Build both seed artefacts from seed/data.json.

Outputs:
  - supabase/seed.sql  (idempotent demo content for the Supabase project)
  - src/data/demo-seed.json (offline demo mode content)
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "seed" / "data.json"
SQL_OUT = ROOT / "supabase" / "seed.sql"
JSON_OUT = ROOT / "src" / "data" / "demo-seed.json"

data = json.loads(SRC.read_text(encoding="utf-8"))
profiles_by_email = {p["email"].lower(): p for p in data["profiles"]}
projects = data["projects"]
admin = profiles_by_email["admin@binus.ac.id"]


def q(value):
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def qarr(values):
    if not values:
        return "'{}'::text[]"
    return "array[" + ", ".join(q(v) for v in values) + "]::text[]"


def build_logs():
    logs = []
    for idx, p in enumerate(projects):
        author = profiles_by_email[p["author_email"].lower()]
        base = 100 + idx * 10
        logs.append({
            "id": f"33333333-3333-4333-8333-{base:012d}",
            "project_id": p["id"],
            "project_title": p["title"],
            "actor_id": author["id"],
            "actor_email": p["author_email"].lower(),
            "action": "submitted",
            "old_status": None,
            "new_status": "pending",
            "reason": None,
            "created_at": p["created_at"],
        })
        if p.get("approved_at"):
            logs.append({
                "id": f"33333333-3333-4333-8333-{base + 1:012d}",
                "project_id": p["id"],
                "project_title": p["title"],
                "actor_id": admin["id"],
                "actor_email": admin["email"].lower(),
                "action": "approved",
                "old_status": "pending",
                "new_status": "approved",
                "reason": None,
                "created_at": p["approved_at"],
            })
        if p.get("rejected_at"):
            logs.append({
                "id": f"33333333-3333-4333-8333-{base + 1:012d}",
                "project_id": p["id"],
                "project_title": p["title"],
                "actor_id": admin["id"],
                "actor_email": admin["email"].lower(),
                "action": "rejected",
                "old_status": "pending",
                "new_status": "rejected",
                "reason": p.get("rejection_reason"),
                "created_at": p["rejected_at"],
            })
    logs.sort(key=lambda row: row["created_at"], reverse=True)
    return logs


logs = build_logs()

# --- Demo JSON -------------------------------------------------------------
demo = {
    "profiles": [
        {
            **{k: v for k, v in p.items()},
            "role": "admin" if p["email"].lower() == admin["email"].lower() else "student",
        }
        for p in data["profiles"]
    ],
    "projects": [],
    "moderation_logs": logs,
}
for p in projects:
    author = profiles_by_email[p["author_email"].lower()]
    clean = {k: v for k, v in p.items() if k not in ("author_email", "approved_at", "rejected_at")}
    clean["author_id"] = author["id"]
    clean["author"] = {
        "display_name": author["display_name"],
        "avatar_url": None,
    }
    demo["projects"].append(clean)

JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
JSON_OUT.write_text(json.dumps(demo, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# --- SQL seed --------------------------------------------------------------
lines = []
lines.append("-- Project Showcase CSSE — demo seed content")
lines.append("-- Generated from seed/data.json by scripts/build_seed.py. Do not edit by hand.")
lines.append("-- Safe to re-run: fixed UUIDs update the demo rows in place.")
lines.append("-- Demo accounts: admin@binus.ac.id / student@binus.ac.id · password 123456")
lines.append("")
lines.append("-- 1. Demo profiles (auth users already exist).")
for p in data["profiles"]:
    lines.append(
        "insert into public.profiles (id, email, display_name, nim, angkatan, github_url, linkedin_url)\n"
        f"values ({q(p['id'])}, {q(p['email'])}, {q(p['display_name'])}, {q(p.get('nim'))}, {q(p.get('angkatan'))}, {q(p.get('github_url'))}, {q(p.get('linkedin_url'))})\n"
        "on conflict (id) do update set\n"
        "  display_name = excluded.display_name,\n"
        "  nim = excluded.nim,\n"
        "  angkatan = excluded.angkatan,\n"
        "  github_url = excluded.github_url,\n"
        "  linkedin_url = excluded.linkedin_url;"
    )
    lines.append("")

lines.append("-- 2. Demo projects (6 approved, 3 pending, 1 rejected).")
cols = [
    "id", "author_id", "title", "description", "category", "project_status",
    "tech_tags", "team_members", "github_url", "demo_url", "youtube_url",
    "drive_video_url", "video_path", "thumbnail_path",
    "drive_thumbnail_url", "screenshot_paths", "drive_screenshot_urls",
    "review_status", "rejection_reason", "created_at", "updated_at",
]
update_cols = [c for c in cols if c != "id"]
for p in projects:
    author = profiles_by_email[p["author_email"].lower()]
    vals = {
        "id": p["id"], "author_id": author["id"], "title": p["title"],
        "description": p["description"], "category": p["category"],
        "project_status": p["project_status"], "tech_tags": p["tech_tags"],
        "team_members": p["team_members"], "github_url": p.get("github_url"),
        "demo_url": p.get("demo_url"), "youtube_url": p.get("youtube_url"),
        "drive_video_url": p.get("drive_video_url"),
        "video_path": p.get("video_path"), "thumbnail_path": p.get("thumbnail_path"),
        "drive_thumbnail_url": p.get("drive_thumbnail_url"),
        "screenshot_paths": p.get("screenshot_paths", []),
        "drive_screenshot_urls": p.get("drive_screenshot_urls", []),
        "review_status": p["review_status"], "rejection_reason": p.get("rejection_reason"),
        "created_at": p["created_at"], "updated_at": p["updated_at"],
    }
    val_sql = []
    for c in cols:
        if c in ("tech_tags", "team_members", "screenshot_paths", "drive_screenshot_urls"):
            val_sql.append(qarr(vals[c]))
        elif c in ("created_at", "updated_at"):
            val_sql.append(f"{q(vals[c])}::timestamptz")
        else:
            val_sql.append(q(vals[c]))
    lines.append(
        "insert into public.projects (" + ", ".join(cols) + ")\nvalues (" + ", ".join(val_sql) + ")\n"
        "on conflict (id) do update set\n  "
        + ",\n  ".join(f"{c} = excluded.{c}" for c in update_cols)
        + ";"
    )
    lines.append("")

seed_ids = ", ".join(q(p["id"]) for p in projects)
lines.append("-- 3. Curated moderation history for the demo projects.")
lines.append(f"delete from public.moderation_logs where project_id in ({seed_ids});")
for log in logs:
    lines.append(
        "insert into public.moderation_logs (id, project_id, actor_id, actor_email, action, old_status, new_status, reason, created_at)\n"
        f"values ({q(log['id'])}, {q(log['project_id'])}, {q(log['actor_id'])}, {q(log['actor_email'])}, "
        f"{q(log['action'])}, {q(log['old_status'])}, {q(log['new_status'])}, {q(log['reason'])}, {q(log['created_at'])}::timestamptz)\n"
        "on conflict (id) do nothing;"
    )
lines.append("")
lines.append("-- Keep the private admin setting aligned with the demo deployment.")
lines.append("insert into private.app_settings (key, value) values ('admin_email', 'admin@binus.ac.id')")
lines.append("on conflict (key) do update set value = excluded.value;")
lines.append("")

SQL_OUT.write_text("\n".join(lines), encoding="utf-8")
print(f"Wrote {SQL_OUT.relative_to(ROOT)} and {JSON_OUT.relative_to(ROOT)} ({len(projects)} projects, {len(logs)} logs)")
