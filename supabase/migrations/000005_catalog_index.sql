-- Project Showcase CSSE — catalog discovery index
-- The public catalog always filters review_status = 'approved' and sorts by
-- created_at desc. A composite partial index keeps that query fast as the
-- project table grows (the older single-column indexes cannot serve both).
create index if not exists projects_catalog_approved_idx
  on public.projects (created_at desc)
  where review_status = 'approved';
