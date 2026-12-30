-- Project Showcase — initial schema (Build 1; hardened after independent review)
-- Authored only; NOT applied to any remote project by Build 1.
-- Locked decisions: single admin via ADMIN_EMAIL (app-level, service_role
-- server actions); review_status pending/approved/rejected; approved
-- edits go live instantly (no re-review trigger).

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- profiles.email/id are immutable from the client: students may only change
-- display_name / avatar_url on their own row (review minor).
create or replace function public.protect_profile_identity()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Profile id cannot be changed';
  end if;
  if new.email is distinct from old.email then
    raise exception 'Profile email cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_identity on public.profiles;
create trigger profiles_protect_identity
  before update on public.profiles
  for each row execute function public.protect_profile_identity();

-- ---------------------------------------------------------------------------
-- projects
-- Value CHECKs are defense-in-depth against direct PostgREST writes that
-- bypass app validation (review major): lengths, URL formats, array caps.
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null
    check (char_length(btrim(title)) between 1 and 120),
  description text not null
    check (char_length(btrim(description)) between 1 and 5000),
  category text not null check (category in ('game', 'website', 'app', 'other')),
  project_status text not null check (project_status in ('in_progress', 'completed')),
  tech_tags text[] not null default '{}'
    check (coalesce(cardinality(tech_tags), 0) <= 20),
  team_members text[] not null default '{}'
    check (coalesce(cardinality(team_members), 0) <= 20),
  github_url text
    check (github_url is null or (char_length(github_url) <= 2000 and github_url ~* '^https?://[^[:space:]]+$')),
  demo_url text
    check (demo_url is null or (char_length(demo_url) <= 2000 and demo_url ~* '^https?://[^[:space:]]+$')),
  youtube_url text
    check (youtube_url is null or (char_length(youtube_url) <= 2000 and youtube_url ~* '^https?://[^[:space:]]+$')),
  video_path text
    check (video_path is null or char_length(video_path) between 1 and 500),
  thumbnail_path text not null
    check (char_length(thumbnail_path) between 1 and 500),
  screenshot_paths text[] not null default '{}'
    check (coalesce(cardinality(screenshot_paths), 0) <= 10),
  review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (review_status <> 'rejected' or char_length(btrim(coalesce(rejection_reason, ''))) > 0)
);

create index if not exists projects_author_id_idx on public.projects (author_id);
create index if not exists projects_review_status_idx on public.projects (review_status);
create index if not exists projects_created_at_idx on public.projects (created_at desc);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- handle_new_user: create profile from auth metadata on first login
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger function must not be callable as an RPC by API roles.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- protect_review_columns: only service_role (admin server actions) may
-- change review_status / rejection_reason. Rejected requires a reason.
-- Resubmit (rejected -> pending) is application-level via service_role;
-- intentionally NOT enforced here beyond the rules below.
-- ---------------------------------------------------------------------------
create or replace function public.protect_review_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.review_status is distinct from old.review_status
     or new.rejection_reason is distinct from old.rejection_reason then
    if auth.role() is distinct from 'service_role' then
      raise exception 'Only admin can change review status';
    end if;
  end if;

  if new.review_status = 'rejected'
     and nullif(trim(new.rejection_reason), '') is null then
    raise exception 'Rejection reason is required when rejecting';
  end if;

  return new;
end;
$$;

drop trigger if exists projects_protect_review_columns on public.projects;
create trigger projects_protect_review_columns
  before update on public.projects
  for each row execute function public.protect_review_columns();

-- Insert-side guard (defense-in-depth alongside the RLS insert policy):
-- non-service_role inserts must start pending with no rejection reason,
-- so a future policy relaxation cannot silently allow self-approval.
create or replace function public.guard_project_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Only API roles are guarded; direct SQL (seed/dashboard, auth.role() null)
  -- and service_role are trusted operators.
  if auth.role() in ('anon', 'authenticated') then
    if new.review_status is distinct from 'pending' or new.rejection_reason is not null then
      raise exception 'New projects must start pending with no rejection reason';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists projects_guard_insert on public.projects;
create trigger projects_guard_insert
  before insert on public.projects
  for each row execute function public.guard_project_insert();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;

-- profiles: owner-only access to the full row (incl. email).
drop policy if exists "profiles select own" on public.profiles;
create policy "profiles select own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Public author display: non-sensitive view, NO email.
-- App pages must select author display_name/avatar_url from this view
-- (two queries in app code), never join profiles directly for public pages.
create or replace view public.public_profiles
with (security_invoker = false) as
select id, display_name, avatar_url
from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- projects ---------------------------------------------------------------
-- SELECT: approved is public; authors see their own in any status.
-- (Admin queue uses service_role server actions, which bypass RLS.)
drop policy if exists "projects select approved or own" on public.projects;
create policy "projects select approved or own"
  on public.projects for select
  to anon, authenticated
  using (review_status = 'approved' or author_id = auth.uid());

drop policy if exists "projects insert own pending" on public.projects;
create policy "projects insert own pending"
  on public.projects for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and review_status = 'pending'
    and rejection_reason is null
  );

-- UPDATE ownership only; review columns guarded by trigger above.
drop policy if exists "projects update own" on public.projects;
create policy "projects update own"
  on public.projects for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

drop policy if exists "projects delete own" on public.projects;
create policy "projects delete own"
  on public.projects for delete
  to authenticated
  using (author_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage buckets (public)
-- Server-side limits enforced here via file_size_limit + allowed_mime_types
-- (review blocker): images <=10MB (jpeg/png/webp/gif), videos <=100MB
-- (mp4/webm). App validation mirrors these; the bucket is the hard limit
-- even for direct Storage API uploads that bypass the app.
-- Objects are stored under <auth.uid()>/... — ownership folder enforced below.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-images', 'project-images', true, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('project-videos', 'project-videos', true, 104857600,
   array['video/mp4', 'video/webm'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- project-images: public read; authenticated write only under own folder.
drop policy if exists "project-images public read" on storage.objects;
create policy "project-images public read"
  on storage.objects for select
  to public
  using (bucket_id = 'project-images');

drop policy if exists "project-images insert own folder" on storage.objects;
create policy "project-images insert own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "project-images update own folder" on storage.objects;
create policy "project-images update own folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "project-images delete own folder" on storage.objects;
create policy "project-images delete own folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- project-videos: public read; authenticated write only under own folder.
drop policy if exists "project-videos public read" on storage.objects;
create policy "project-videos public read"
  on storage.objects for select
  to public
  using (bucket_id = 'project-videos');

drop policy if exists "project-videos insert own folder" on storage.objects;
create policy "project-videos insert own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'project-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "project-videos update own folder" on storage.objects;
create policy "project-videos update own folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'project-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'project-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "project-videos delete own folder" on storage.objects;
create policy "project-videos delete own folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'project-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
