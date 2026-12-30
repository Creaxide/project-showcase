-- Project Showcase CSSE — admin storage cleanup
-- The admin can delete any project (public.projects policy "projects delete own or admin").
-- Allow the same admin JWT to remove the project's files from both public buckets so
-- deleting a project does not leave orphaned thumbnails, screenshots, or videos behind.

drop policy if exists "project-images admin delete" on storage.objects;
create policy "project-images admin delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-images' and public.is_admin());

drop policy if exists "project-videos admin delete" on storage.objects;
create policy "project-videos admin delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-videos' and public.is_admin());
