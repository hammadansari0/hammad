-- Contact-form messages are no longer filed in the mailbox, so the privacy page
-- must not say so. Only the unchanged sentence is touched.
UPDATE content_docs SET
  published = replace(published, ' and in the site''s mailbox', ''),
  draft = replace(draft, ' and in the site''s mailbox', '')
WHERE doc_key = 'pages';
