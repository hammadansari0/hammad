-- Installs the site's Google tag, unless some other ID has been entered.
UPDATE content_docs SET published = json_set(published, '$.analyticsId', 'GTM-NXV47MWQ')
WHERE doc_key = 'seo' AND published IS NOT NULL
  AND coalesce(json_extract(published, '$.analyticsId'), '') IN ('', 'G-01JWV1XZ8V');
UPDATE content_docs SET draft = json_set(draft, '$.analyticsId', 'GTM-NXV47MWQ')
WHERE doc_key = 'seo' AND draft IS NOT NULL
  AND coalesce(json_extract(draft, '$.analyticsId'), '') IN ('', 'G-01JWV1XZ8V');
