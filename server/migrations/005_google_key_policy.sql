-- The SEO dashboard keeps a read-only Google key on the server; say so.
-- Only the unchanged sentence is extended.
UPDATE content_docs SET
  published = replace(published, ' own computer.', ' own computer. The website''s server holds a separate read-only key, so the same figures can be shown in the site''s private admin area.'),
  draft = replace(draft, ' own computer.', ' own computer. The website''s server holds a separate read-only key, so the same figures can be shown in the site''s private admin area.')
WHERE doc_key = 'pages';
