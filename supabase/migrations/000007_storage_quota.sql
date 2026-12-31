-- Project Showcase CSSE — storage upload quotas
-- Direct Storage API calls are possible with the public anon key, so upload
-- limits must be enforced server-side. The trigger applies to authenticated
-- browser uploads only (service_role / SQL editor bypass).
--
-- Limits (free-tier friendly):
--   project-images: 25 MB per account, 150 MB total
--   project-videos: 250 MB per account, 800 MB total
-- A student must also have completed their profile (NIM filled) before uploading.

create or replace function public.enforce_storage_upload_quota()
returns trigger
language plpgsql
security definer
set search_path = public, storage, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_role text := auth.role();
  v_size bigint;
  v_user_used bigint;
  v_global_used bigint;
  v_image_user_limit bigint := 25 * 1024 * 1024;
  v_image_global_limit bigint := 150 * 1024 * 1024;
  v_video_user_limit bigint := 250 * 1024 * 1024;
  v_video_global_limit bigint := 800 * 1024 * 1024;
  v_profile_ready boolean;
begin
  if new.bucket_id not in ('project-images', 'project-videos') then
    return new;
  end if;

  -- Trusted server-side callers and direct SQL (seed/admin) are not limited.
  if v_role is distinct from 'authenticated' then
    return new;
  end if;

  if v_uid is null then
    raise exception 'Storage quota: authenticated user required';
  end if;

  if not public.is_admin() then
    select exists (
      select 1 from public.profiles p
      where p.id = v_uid and nullif(btrim(p.nim), '') is not null
    ) into v_profile_ready;
    if not v_profile_ready then
      raise exception 'Storage quota: complete your student profile before uploading files';
    end if;
  end if;

  v_size := greatest(
    coalesce(
      nullif(new.metadata ->> 'size', '')::bigint,
      nullif(new.metadata ->> 'contentLength', '')::bigint,
      0
    ),
    0
  );

  select coalesce(sum(greatest(coalesce(
    nullif(o.metadata ->> 'size', '')::bigint,
    nullif(o.metadata ->> 'contentLength', '')::bigint,
    0
  ), 0)), 0)
    into v_user_used
    from storage.objects o
   where o.bucket_id = new.bucket_id
     and (o.owner = v_uid or o.owner_id = v_uid::text)
     and o.id <> coalesce(new.id, gen_random_uuid());

  select coalesce(sum(greatest(coalesce(
    nullif(o.metadata ->> 'size', '')::bigint,
    nullif(o.metadata ->> 'contentLength', '')::bigint,
    0
  ), 0)), 0)
    into v_global_used
    from storage.objects o
   where o.bucket_id = new.bucket_id
     and o.id <> coalesce(new.id, gen_random_uuid());

  if new.bucket_id = 'project-images' then
    if v_user_used + v_size > v_image_user_limit then
      raise exception 'Storage quota exceeded: image upload limit for this account';
    end if;
    if v_global_used + v_size > v_image_global_limit then
      raise exception 'Storage quota exceeded: image storage is full';
    end if;
  else
    if v_user_used + v_size > v_video_user_limit then
      raise exception 'Storage quota exceeded: video upload limit for this account';
    end if;
    if v_global_used + v_size > v_video_global_limit then
      raise exception 'Storage quota exceeded: video storage is full';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_storage_upload_quota() from public, anon, authenticated;

drop trigger if exists enforce_storage_upload_quota on storage.objects;
create trigger enforce_storage_upload_quota
  before insert on storage.objects
  for each row execute function public.enforce_storage_upload_quota();
