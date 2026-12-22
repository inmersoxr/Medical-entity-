CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE snapshots (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  position INTEGER NOT NULL,
  content TEXT NOT NULL,
  PRIMARY KEY (session_id, version, position)
);

CREATE TABLE participants (
  token TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  actor TEXT NOT NULL,
  host INTEGER NOT NULL DEFAULT 0,
  redeemable INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE checkpoints (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  label TEXT NOT NULL,
  version TEXT NOT NULL,
  PRIMARY KEY (session_id, id)
);

CREATE TABLE receipts (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  PRIMARY KEY (session_id,id)
);
