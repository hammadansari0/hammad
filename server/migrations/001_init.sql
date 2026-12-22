-- SQLite schema. Timestamps are ISO 8601 UTC text.

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- The old section model, kept so its contents can be converted.
CREATE TABLE IF NOT EXISTS sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  "key" TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  is_visible INTEGER NOT NULL DEFAULT 1,
  is_removable INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS section_content (
  section_id INTEGER PRIMARY KEY REFERENCES sections(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (content IS NULL OR json_valid(content)),
  draft_content TEXT NULL CHECK (draft_content IS NULL OR json_valid(draft_content)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  content TEXT NOT NULL CHECK (content IS NULL OR json_valid(content)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  url_path TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Website form submissions, and the mail history from before the mailbox.
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  ip_address TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS message_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id INTEGER NULL REFERENCES contact_messages(id) ON DELETE SET NULL,
  direction TEXT NOT NULL DEFAULT 'outbound',
  root_reply_id INTEGER NULL,
  to_email TEXT NOT NULL,
  from_email TEXT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  attachments TEXT NULL CHECK (attachments IS NULL OR json_valid(attachments)),
  email_message_id TEXT NULL,
  in_reply_to TEXT NULL,
  is_read INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS content_docs (
  doc_key TEXT NOT NULL PRIMARY KEY,
  published TEXT NULL CHECK (published IS NULL OR json_valid(published)),
  draft TEXT NULL CHECK (draft IS NULL OR json_valid(draft)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS cv_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  settings TEXT NOT NULL CHECK (settings IS NULL OR json_valid(settings)),
  is_public INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  tags TEXT NOT NULL CHECK (tags IS NULL OR json_valid(tags)),
  pinned INTEGER NOT NULL DEFAULT 0,
  archived INTEGER NOT NULL DEFAULT 0,
  trashed INTEGER NOT NULL DEFAULT 0,
  remind_on TEXT NULL,
  link_type TEXT NULL,
  link_ref TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- A local copy of the mailbox. The mail server stays the source of truth.
CREATE TABLE IF NOT EXISTS mail_folders (
  path TEXT NOT NULL PRIMARY KEY,
  role TEXT NOT NULL,
  uid_validity TEXT NULL,
  last_uid INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS mail_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  folder TEXT NOT NULL,
  uid INTEGER NOT NULL,
  message_id TEXT NULL,
  in_reply_to TEXT NULL,
  thread_key TEXT NOT NULL,
  from_name TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  to_list TEXT NOT NULL CHECK (to_list IS NULL OR json_valid(to_list)),
  cc_list TEXT NOT NULL CHECK (cc_list IS NULL OR json_valid(cc_list)),
  bcc_list TEXT NOT NULL CHECK (bcc_list IS NULL OR json_valid(bcc_list)),
  subject TEXT NOT NULL DEFAULT '',
  sent_at TEXT NOT NULL,
  snippet TEXT NOT NULL DEFAULT '',
  body_text TEXT NOT NULL,
  body_html TEXT NOT NULL,
  attachments TEXT NOT NULL CHECK (attachments IS NULL OR json_valid(attachments)),
  seen INTEGER NOT NULL DEFAULT 0,
  flagged INTEGER NOT NULL DEFAULT 0,
  is_website INTEGER NOT NULL DEFAULT 0,
  UNIQUE (folder, uid)
);
CREATE INDEX IF NOT EXISTS idx_mail_thread ON mail_messages (thread_key);
CREATE INDEX IF NOT EXISTS idx_mail_folder_date ON mail_messages (folder, sent_at);
CREATE TABLE IF NOT EXISTS mail_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  signature TEXT NOT NULL,
  templates TEXT NOT NULL CHECK (templates IS NULL OR json_valid(templates)),
  history_imported INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint_hash TEXT NOT NULL PRIMARY KEY,
  subscription TEXT NOT NULL CHECK (subscription IS NULL OR json_valid(subscription))
);

-- Keeps the web app and the cron job from syncing mail at the same time.
CREATE TABLE IF NOT EXISTS locks (
  name TEXT NOT NULL PRIMARY KEY,
  expires_at TEXT NOT NULL
);
