-- Adds inbound-email tracking to message_replies so a recipient's real
-- reply (caught by IMAP polling, not just the CMS's own outbound sends)
-- threads into the same conversation and shows up in the CMS inbox.
ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS direction ENUM('outbound','inbound') NOT NULL DEFAULT 'outbound' AFTER message_id;
ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS root_reply_id INT UNSIGNED NULL AFTER direction;
ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS from_email VARCHAR(255) NULL AFTER to_email;
ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS email_message_id VARCHAR(998) NULL AFTER attachments;
ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS in_reply_to VARCHAR(998) NULL AFTER email_message_id;
ALTER TABLE message_replies ADD COLUMN IF NOT EXISTS is_read TINYINT(1) NOT NULL DEFAULT 1 AFTER in_reply_to;

ALTER TABLE message_replies ADD INDEX IF NOT EXISTS idx_email_message_id (email_message_id(255));
ALTER TABLE message_replies ADD INDEX IF NOT EXISTS idx_root_reply_id (root_reply_id);

-- Tracks IMAP sync position (per mailbox UIDVALIDITY) so the poller only
-- ever processes messages it hasn't seen yet, across process restarts.
CREATE TABLE IF NOT EXISTS imap_sync_state (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  uid_validity BIGINT UNSIGNED NULL,
  last_uid BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
