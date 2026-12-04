-- Verified archives store authenticated ciphertext. Keep the original PDF limit plus its envelope.
update storage.buckets set allowed_mime_types=array['application/pdf','application/octet-stream'],
  file_size_limit=4194352 where id='fakturas-documents' and public=false;
