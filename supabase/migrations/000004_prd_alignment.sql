-- Project Showcase CSSE — PRD alignment cleanup
-- Removes two non-PRD fields that had been added from the mockup exploration:
--   * public.projects.drive_url (generic Drive folder/docs link — PRD only allows
--     drive_thumbnail_url, drive_video_url, and drive_screenshot_urls)
--   * public.profiles.updated_at (profiles in PRD §8 only have created_at)
-- Safe to run on databases that never had the columns.

drop trigger if exists profiles_set_updated_at on public.profiles;
alter table public.profiles drop column if exists updated_at;

alter table public.projects drop constraint if exists projects_drive_url_check;
alter table public.projects drop column if exists drive_url;
