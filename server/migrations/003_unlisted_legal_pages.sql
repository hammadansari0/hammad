-- The privacy and terms pages open by their address but are not linked from
-- the site. "Terms of Use" becomes "Terms of Service", the name Google uses.
UPDATE content_docs SET published = json_set(published, '$.items', json((
  SELECT json_group_array(json(CASE
    WHEN json_extract(value, '$.slug') IN ('privacy', 'terms')
      THEN json_set(replace(value, 'Terms of Use', 'Terms of Service'), '$.unlisted', json('true'))
    ELSE value END))
  FROM json_each(published, '$.items')
))) WHERE doc_key = 'pages' AND published IS NOT NULL;
UPDATE content_docs SET draft = json_set(draft, '$.items', json((
  SELECT json_group_array(json(CASE
    WHEN json_extract(value, '$.slug') IN ('privacy', 'terms')
      THEN json_set(replace(value, 'Terms of Use', 'Terms of Service'), '$.unlisted', json('true'))
    ELSE value END))
  FROM json_each(draft, '$.items')
))) WHERE doc_key = 'pages' AND draft IS NOT NULL;
