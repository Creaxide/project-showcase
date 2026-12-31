-- Project Showcase CSSE — server-side public catalog query
-- Search, filters, sorting and pagination run in Postgres so the browser only
-- downloads the current page of approved project cards instead of every row.

create or replace function public.get_public_catalog(
  p_search text default '',
  p_category text default 'all',
  p_status text default 'all',
  p_tag text default '',
  p_sort text default 'newest',
  p_page integer default 1,
  p_page_size integer default 6
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
with approved as (
  select
    p.id, p.author_id, p.title, p.description, p.category, p.project_status,
    p.tech_tags, p.team_members, p.thumbnail_path, p.drive_thumbnail_url,
    p.review_status, p.created_at, p.updated_at,
    pr.display_name as author_name, pr.avatar_url as author_avatar
  from public.projects p
  left join public.profiles pr on pr.id = p.author_id
  where p.review_status = 'approved'
),
params as (
  select
    lower(btrim(coalesce(p_search, ''))) as q,
    lower(coalesce(p_category, 'all')) as category,
    lower(coalesce(p_status, 'all')) as status,
    btrim(coalesce(p_tag, '')) as tag,
    lower(coalesce(p_sort, 'newest')) as sort,
    greatest(1, coalesce(p_page, 1)) as page,
    least(50, greatest(1, coalesce(p_page_size, 6))) as page_size
),
filtered as (
  select a.*
  from approved a, params x
  where (x.category = 'all' or a.category = x.category)
    and (x.status = 'all' or a.project_status = x.status)
    and (x.tag = '' or x.tag = any(a.tech_tags))
    and (
      x.q = ''
      or strpos(lower(a.title), x.q) > 0
      or strpos(lower(a.description), x.q) > 0
      or exists (select 1 from unnest(a.tech_tags) t where strpos(lower(t), x.q) > 0)
    )
),
paged as (
  select f.*
  from filtered f, params x
  order by
    case when x.sort = 'oldest' then f.created_at end asc nulls last,
    case when x.sort = 'title' then lower(f.title) end asc nulls last,
    case when x.sort not in ('oldest', 'title') then f.created_at end desc nulls last,
    f.created_at desc,
    f.id
  limit (select page_size from params)
  offset ((select page - 1 from params) * (select page_size from params))
),
category_counts as (
  select
    count(*) filter (where category = 'game') as game,
    count(*) filter (where category = 'website') as website,
    count(*) filter (where category = 'app') as app,
    count(*) filter (where category = 'other') as other
  from approved
),
tag_list as (
  select coalesce(jsonb_agg(distinct tag order by tag), '[]'::jsonb) as list
  from approved a, unnest(a.tech_tags) as tag
  where btrim(tag) <> ''
),
projects_json as (
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'author_id', p.author_id,
        'title', p.title,
        'description', left(p.description, 600),
        'category', p.category,
        'project_status', p.project_status,
        'tech_tags', p.tech_tags,
        'team_members', p.team_members,
        'thumbnail_path', p.thumbnail_path,
        'drive_thumbnail_url', p.drive_thumbnail_url,
        'review_status', p.review_status,
        'created_at', p.created_at,
        'updated_at', p.updated_at,
        'author', jsonb_build_object(
          'display_name', coalesce(p.author_name, 'Mahasiswa'),
          'avatar_url', p.author_avatar
        )
      )
      order by
        case when x.sort = 'oldest' then p.created_at end asc nulls last,
        case when x.sort = 'title' then lower(p.title) end asc nulls last,
        case when x.sort not in ('oldest', 'title') then p.created_at end desc nulls last,
        p.created_at desc,
        p.id
    ),
    '[]'::jsonb
  ) as list
  from paged p, params x
)
select jsonb_build_object(
  'projects', (select list from projects_json),
  'total', (select count(*) from filtered),
  'total_approved', (select count(*) from approved),
  'category_counts', (
    select jsonb_build_object('game', game, 'website', website, 'app', app, 'other', other)
    from category_counts
  ),
  'tags', (select list from tag_list)
);
$$;

revoke all on function public.get_public_catalog(text, text, text, text, text, integer, integer) from public;
grant execute on function public.get_public_catalog(text, text, text, text, text, integer, integer) to anon, authenticated, service_role;
