alter policy fakturas_archive_read on storage.objects to authenticated
using (
  bucket_id='fakturas-documents'
  and private.archive_access(name,'read')
  and (
    private.archive_access(name,'remove')
    or storage.allow_any_operation(array['object.list','object.get_authenticated','object.get_authenticated_info'])
  )
);
