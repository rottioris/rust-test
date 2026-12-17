PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;

CREATE TABLE schema_migrations (
  version    INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE folders (
  id         TEXT PRIMARY KEY,
  parent_id  TEXT REFERENCES folders(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE INDEX idx_folders_parent ON folders(parent_id);

CREATE TABLE notes (
  id              TEXT PRIMARY KEY,
  folder_id       TEXT REFERENCES folders(id) ON DELETE SET NULL,
  title           TEXT NOT NULL DEFAULT '',
  body_json       TEXT NOT NULL DEFAULT '',
  body_text       TEXT NOT NULL DEFAULT '',
  schema_version  INTEGER NOT NULL DEFAULT 1,
  is_locked       INTEGER NOT NULL DEFAULT 0 CHECK (is_locked IN (0, 1)),
  is_pinned       INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
  locked_payload  BLOB,
  locked_nonce    BLOB,
  locked_aad      TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  deleted_at      TEXT,
  CHECK (
    (is_locked = 0 AND locked_payload IS NULL AND locked_nonce IS NULL)
    OR
    (is_locked = 1 AND locked_payload IS NOT NULL AND locked_nonce IS NOT NULL)
  )
);

CREATE INDEX idx_notes_folder  ON notes(folder_id);
CREATE INDEX idx_notes_updated ON notes(updated_at DESC);
CREATE INDEX idx_notes_pinned  ON notes(is_pinned, updated_at DESC);
CREATE INDEX idx_notes_deleted ON notes(deleted_at);

CREATE TABLE tags (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  color      TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE note_tags (
  note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag_id  TEXT NOT NULL REFERENCES tags(id)  ON DELETE CASCADE,
  PRIMARY KEY (note_id, tag_id)
);

CREATE INDEX idx_note_tags_tag ON note_tags(tag_id);

CREATE TABLE attachments (
  id             TEXT PRIMARY KEY,
  note_id        TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  kind           TEXT NOT NULL CHECK (kind IN ('image','audio','video','pdf','file')),
  mime           TEXT NOT NULL,
  original_name  TEXT,
  stored_path    TEXT NOT NULL,
  size_bytes     INTEGER NOT NULL CHECK (size_bytes >= 0),
  sha256         TEXT NOT NULL,
  width          INTEGER,
  height         INTEGER,
  duration_ms    INTEGER,
  thumbnail_path TEXT,
  enc_algo       TEXT NOT NULL DEFAULT 'xchacha20poly1305',
  key_scope      TEXT NOT NULL CHECK (key_scope IN ('master','notes')),
  wrapped_key    BLOB NOT NULL,
  key_nonce      BLOB NOT NULL,
  file_nonce     BLOB NOT NULL,
  created_at     TEXT NOT NULL
);

CREATE INDEX idx_attachments_note ON attachments(note_id);
CREATE INDEX idx_attachments_sha  ON attachments(sha256);

CREATE VIRTUAL TABLE notes_fts USING fts5(
  note_id UNINDEXED,
  title,
  body_text,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TABLE security_meta (
  id                     INTEGER PRIMARY KEY CHECK (id = 1),
  version                INTEGER NOT NULL,
  kdf                    TEXT NOT NULL,
  kdf_params             TEXT NOT NULL,
  app_pin_enabled        INTEGER NOT NULL CHECK (app_pin_enabled IN (0, 1)),
  notes_pin_enabled      INTEGER NOT NULL CHECK (notes_pin_enabled IN (0, 1)),
  same_pin               INTEGER NOT NULL CHECK (same_pin IN (0, 1)),
  master_key_source      TEXT NOT NULL CHECK (master_key_source IN ('keyring','pin')),
  master_key_wrapped     BLOB,
  master_key_nonce       BLOB,
  app_salt               BLOB,
  notes_key_wrapped      BLOB,
  notes_key_nonce        BLOB,
  notes_salt             BLOB,
  recovery_master_wrapped BLOB,
  recovery_notes_wrapped  BLOB,
  recovery_salt           BLOB,
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL
);

CREATE TABLE security_events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  event         TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  metadata_json TEXT
);

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
