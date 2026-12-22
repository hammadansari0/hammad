-- Open game rooms. A row lives only while people are playing: it is deleted when
-- both leave or after 30 idle minutes, and no results or history are kept.
-- It is a table, not memory, because the host runs several copies of the app.
CREATE TABLE IF NOT EXISTS game_rooms (
  code TEXT NOT NULL PRIMARY KEY,
  state TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  host_seen INTEGER NOT NULL,
  guest_seen INTEGER NOT NULL DEFAULT 0
);
