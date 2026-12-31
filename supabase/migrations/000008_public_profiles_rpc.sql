-- Project Showcase CSSE — replace the security-definer public_profiles view
-- with a narrow RPC. The function exposes only id, display_name, avatar_url,
-- so adding new columns to public.profiles can never leak them anonymously.

create or replace function public.get_public_profiles(p_ids uuid[])
returns table (id uuid, display_name text, avatar_url text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name, p.avatar_url
  from public.profiles p
  where p.id = any(coalesce(p_ids, '{}'::uuid[]));
$$;

revoke all on function public.get_public_profiles(uuid[]) from public;
grant execute on function public.get_public_profiles(uuid[]) to anon, authenticated, service_role;

drop view if exists public.public_profiles;
