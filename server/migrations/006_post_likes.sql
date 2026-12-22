-- One row per visitor per liked post. `visitor` is a keyed hash, not an address.
CREATE TABLE IF NOT EXISTS post_likes (
  slug TEXT NOT NULL,
  visitor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (slug, visitor)
);
