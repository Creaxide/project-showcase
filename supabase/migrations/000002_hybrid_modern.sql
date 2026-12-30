-- Project Showcase CSSE — Hybrid v1.1 / Modern UI release
-- Additive, backwards-compatible migration on top of 000001_init.sql.
--
-- What changes:
--   * profiles gain nim, angkatan, github_url, linkedin_url (short profile form)
--   * projects gain Google Drive media columns; thumbnail can be an upload path
--     OR a public Google Drive image link; optional Drive folder/docs link
--   * admin authorisation now works from the static browser client through
--     public.is_admin() (JWT email compared with private.app_settings)
--   * owners may resubmit a rejected project (rejected -> pending, reason cleared)
--   * moderation_logs is written automatically by a trigger on status changes
--   * image storage bucket accepts JPG/PNG/WebP up to 5 MB

-- ---------------------------------------------------------------------------
-- Private admin configuration + is_admin() helper
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to service_role;

create table if not exists private.app_settings (
  key text primary key,
  value text not null
);

revoke all on table private.app_settings from public, anon, authenticated;
grant select, insert, update, delete on table private.app_settings to service_role;

insert into private.app_settings (key, value)
values ('admin_email', 'admin@binus.ac.id')
on conflict (key) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.app_settings s
    where s.key = 'admin_email'
      and lower(s.value) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- profiles: short profile form fields
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists nim text;
alter table public.profiles add column if not exists angkatan text;
alter table public.profiles add column if not exists github_url text;
alter table public.profiles add column if not exists linkedin_url text;

alter table public.profiles drop constraint if exists profiles_nim_len;
alter table public.profiles add constraint profiles_nim_len
  check (nim is null or char_length(btrim(nim)) between 1 and 30);

alter table public.profiles drop constraint if exists profiles_angkatan_len;
alter table public.profiles add constraint profiles_angkatan_len
  check (angkatan is null or char_length(btrim(angkatan)) between 1 and 20);

alter table public.profiles drop constraint if exists profiles_github_url_check;
alter table public.profiles add constraint profiles_github_url_check
  check (github_url is null or (char_length(github_url) <= 2000 and github_url ~* '^https?://[^[:space:]]+$'));

alter table public.profiles drop constraint if exists profiles_linkedin_url_check;
alter table public.profiles add constraint profiles_linkedin_url_check
  check (linkedin_url is null or (char_length(linkedin_url) <= 2000 and linkedin_url ~* '^https?://[^[:space:]]+$'));

-- ---------------------------------------------------------------------------
-- projects: Drive media + optional thumbnail_path
-- ---------------------------------------------------------------------------
alter table public.projects alter column thumbnail_path drop not null;
alter table public.projects add column if not exists drive_thumbnail_url text;
alter table public.projects add column if not exists drive_video_url text;
alter table public.projects add column if not exists drive_screenshot_urls text[] not null default '{}';

alter table public.projects drop constraint if exists projects_thumbnail_required;
alter table public.projects add constraint projects_thumbnail_required
  check (
    (thumbnail_path is not null and char_length(btrim(thumbnail_path)) between 1 and 500)
    or (drive_thumbnail_url is not null and char_length(btrim(drive_thumbnail_url)) between 10 and 2000)
  );

alter table public.projects drop constraint if exists projects_drive_thumbnail_url_check;
alter table public.projects add constraint projects_drive_thumbnail_url_check
  check (drive_thumbnail_url is null or (char_length(drive_thumbnail_url) <= 2000
    and drive_thumbnail_url ~* '^https://drive\.google\.com/[^[:space:]]+$'));

alter table public.projects drop constraint if exists projects_drive_video_url_check;
alter table public.projects add constraint projects_drive_video_url_check
  check (drive_video_url is null or (char_length(drive_video_url) <= 2000
    and drive_video_url ~* '^https://drive\.google\.com/[^[:space:]]+$'));

alter table public.projects drop constraint if exists projects_drive_screenshots_cap;
alter table public.projects add constraint projects_drive_screenshots_cap
  check (coalesce(cardinality(drive_screenshot_urls), 0) <= 10);

-- ---------------------------------------------------------------------------
-- review guard: admin can change review columns; owners can resubmit rejected
-- ---------------------------------------------------------------------------
create or replace function public.protect_review_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.review_status is distinct from old.review_status
     or new.rejection_reason is distinct from old.rejection_reason then
    if public.is_admin() then
      -- allowed
      null;
    elsif old.review_status = 'rejected'
          and new.review_status = 'pending'
          and new.rejection_reason is null then
      -- owner resubmission; policy enforces author_id = auth.uid()
      null;
    else
      raise exception 'Only admin can change review status';
    end if;
  end if;

  if new.review_status = 'rejected'
     and nullif(btrim(coalesce(new.rejection_reason, '')), '') is null then
    raise exception 'Rejection reason is required when rejecting';
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- moderation_logs + automatic audit trigger
-- ---------------------------------------------------------------------------
create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text not null default 'system',
  action text not null check (action in ('submitted', 'resubmitted', 'approved', 'rejected')),
  old_status text check (old_status is null or old_status in ('pending', 'approved', 'rejected')),
  new_status text not null check (new_status in ('pending', 'approved', 'rejected')),
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists moderation_logs_project_id_idx on public.moderation_logs (project_id);
create index if not exists moderation_logs_created_at_idx on public.moderation_logs (created_at desc);

alter table public.moderation_logs enable row level security;

revoke all on table public.moderation_logs from public, anon, authenticated;
grant select on table public.moderation_logs to authenticated;
grant all on table public.moderation_logs to service_role;

drop policy if exists "moderation_logs select admin" on public.moderation_logs;
create policy "moderation_logs select admin"
  on public.moderation_logs for select
  to authenticated
  using (public.is_admin());

create or replace function public.log_project_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_action text;
  v_old text;
  v_new text;
  v_reason text;
  v_actor uuid;
  v_email text;
begin
  v_actor := auth.uid();
  v_email := coalesce(nullif(auth.jwt() ->> 'email', ''), 'system');

  if tg_op = 'INSERT' then
    v_action := 'submitted';
    v_old := null;
    v_new := new.review_status;
    v_reason := new.rejection_reason;
  elsif new.review_status is distinct from old.review_status then
    if new.review_status = 'pending' and old.review_status = 'rejected' then
      v_action := 'resubmitted';
    elsif new.review_status = 'approved' then
      v_action := 'approved';
    elsif new.review_status = 'rejected' then
      v_action := 'rejected';
    else
      return new;
    end if;
    v_old := old.review_status;
    v_new := new.review_status;
    v_reason := case when v_action = 'rejected' then new.rejection_reason else null end;
  else
    return new;
  end if;

  insert into public.moderation_logs (project_id, actor_id, actor_email, action, old_status, new_status, reason)
  values (new.id, v_actor, v_email, v_action, v_old, v_new, v_reason);

  return new;
end;
$$;

revoke all on function public.log_project_moderation() from public, anon, authenticated;

drop trigger if exists projects_log_moderation on public.projects;
create trigger projects_log_moderation
  after insert or update of review_status, rejection_reason on public.projects
  for each row execute function public.log_project_moderation();

-- ---------------------------------------------------------------------------
-- RLS: admin can read/update/delete every project; students stay owner-scoped
-- ---------------------------------------------------------------------------
drop policy if exists "projects select approved or own" on public.projects;
create policy "projects select approved, own, or admin"
  on public.projects for select
  to anon, authenticated
  using (review_status = 'approved' or author_id = auth.uid() or public.is_admin());

drop policy if exists "projects update own" on public.projects;
create policy "projects update own or admin"
  on public.projects for update
  to authenticated
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

drop policy if exists "projects delete own" on public.projects;
create policy "projects delete own or admin"
  on public.projects for delete
  to authenticated
  using (author_id = auth.uid() or public.is_admin());

revoke insert, update, delete on public.projects from anon;

-- ---------------------------------------------------------------------------
-- Storage: tighten image bucket to match the app-side validation
-- ---------------------------------------------------------------------------
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'project-images';
