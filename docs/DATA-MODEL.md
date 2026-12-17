# Modelo de datos — Notas

- **Motor:** SQLite 3 con SQLCipher y FTS5.
- **Cifrado:** la BD completa está cifrada con SQLCipher. Las notas bloqueadas añaden una capa AEAD con NotesKey.
- **IDs:** UUIDv7 (orden temporal) generados en Rust.
- **Fechas:** ISO 8601 UTC (`2026-01-31T12:34:56Z`).
- **Borrado:** soft delete con `deleted_at`; la papelera conserva el contenido hasta el borrado definitivo.

## 1. Esquema inicial

```sql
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
```

## 2. Notas normales vs bloqueadas

### Notas normales

- `title`, `body_json` y `body_text` contienen datos en claro **dentro de la BD cifrada por SQLCipher**.
- `body_json` es el documento TipTap versionado.
- `body_text` es texto plano extraído para FTS5.
- Se insertan/actualizan en `notes_fts`.

### Notas bloqueadas

- `title`, `body_json` y `body_text` quedan vacíos.
- `locked_payload` contiene el AEAD de un JSON:

```json
{
  "title": "...",
  "body_json": "{...}",
  "body_text": "...",
  "schema_version": 1
}
```

- `locked_nonce` es el nonce de 24 bytes.
- `locked_aad` incluye `note_id` y versión de formato para evitar swaps.
- **No se insertan en `notes_fts`**.
- Al desbloquear, se descifra en memoria; si el usuario busca dentro, se usa un índice FTS5 en memoria que se destruye al bloquear.

## 3. Adjuntos

- `stored_path` es relativo al directorio de datos, por ejemplo `attachments/ab/cd/<uuid>.enc`.
- `sha256` identifica el contenido original (para deduplicación y verificación).
- Cada archivo se cifra con una clave aleatoria de 32 bytes; esa clave se envuelve con MasterKey o NotesKey.
- `key_scope` indica qué clave envuelve la clave de archivo.
- `file_nonce` es el nonce del contenido; `key_nonce` el de la envoltura.
- Miniaturas: mismo esquema, en `thumbnails/`, también cifradas.
- No se guardan archivos originales en claro.

## 4. Seguridad

`security_meta` guarda solo material envuelto:

- `kdf_params`: JSON con memoria, iteraciones, paralelismo y versión.
- `app_salt` / `notes_salt`: sales independientes de 16 bytes.
- `master_key_wrapped` / `notes_key_wrapped`: claves de 32 bytes envueltas con AEAD.
- `same_pin`: informativo; las claves siempre se derivan por separado.
- `master_key_source`: `keyring` si no hay PIN de app, `pin` si está envuelta.
- Campos `recovery_*`: reservados para la recuperación futura; nulos en v1.

Nunca se guardan PINs, claves en claro ni hashes de PIN.

## 5. Migraciones

- Ubicación: `src-tauri/migrations/0001_init.sql`, `0002_...`.
- Se aplican en orden dentro de una transacción.
- Una migración aplicada **no se edita**; se crea otra.
- `schema_migrations` registra versión y fecha.
- Tests: aplicar desde cero y actualizar desde la versión anterior.

## 6. Almacenamiento en disco

```text
<app_data_dir>/
  notas.db
  notas.db-wal
  notas.db-shm
  attachments/
    ab/
      cd/
        <uuid>.enc
  thumbnails/
    <uuid>.enc
  logs/
    notas.log
```

Rutas por plataforma (Tauri `app_data_dir`):

- **Windows:** `%APPDATA%\Notas\` (Roaming) o la ruta que devuelva Tauri.
- **Linux:** `~/.local/share/notas/` (XDG_DATA_HOME).

La configuración de UI puede ir en `app_config_dir` (`~/.config/notas` en Linux, `%APPDATA%\Notas` en Windows).

## 7. Consultas de ejemplo

### Listar notas de una carpeta

```sql
SELECT id, title, is_locked, is_pinned, updated_at
FROM notes
WHERE folder_id = ?1 AND deleted_at IS NULL
ORDER BY is_pinned DESC, updated_at DESC;
```

### Buscar notas no bloqueadas

```sql
SELECT n.id, n.title, n.updated_at
FROM notes_fts f
JOIN notes n ON n.id = f.note_id
WHERE notes_fts MATCH ?1
  AND n.deleted_at IS NULL
ORDER BY rank
LIMIT ?2;
```

### Insertar nota + FTS (transacción)

```sql
INSERT INTO notes (id, folder_id, title, body_json, body_text, created_at, updated_at)
VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6);

INSERT INTO notes_fts (note_id, title, body_text) VALUES (?1, ?3, ?5);
```

### Bloquear nota

```sql
UPDATE notes
SET is_locked = 1,
    title = '',
    body_json = '',
    body_text = '',
    locked_payload = ?2,
    locked_nonce = ?3,
    locked_aad = ?4,
    updated_at = ?5
WHERE id = ?1;

DELETE FROM notes_fts WHERE note_id = ?1;
```

### Desbloquear nota

```sql
UPDATE notes
SET is_locked = 0,
    title = ?2,
    body_json = ?3,
    body_text = ?4,
    locked_payload = NULL,
    locked_nonce = NULL,
    locked_aad = NULL,
    updated_at = ?5
WHERE id = ?1;

INSERT INTO notes_fts (note_id, title, body_text) VALUES (?1, ?2, ?4);
```

## 8. Integridad y mantenimiento

- `PRAGMA integrity_check` al abrir si hubo cierre anómalo.
- `PRAGMA foreign_keys=ON` en cada conexión.
- WAL y checkpoint periódico.
- `VACUUM` solo tras borrados grandes y con la app bloqueada.
- Backup futuro: export cifrado de BD + adjuntos, nunca en claro.
- Corrupción: no sobrescribir automáticamente; ofrecer recuperación y conservar copia.

## 9. Límites y validaciones

- Título: 500 caracteres.
- Cuerpo: límite configurable (por defecto 2 MB de JSON).
- Adjunto: límite configurable (por defecto 200 MB por archivo).
- Nombres de archivo: sanear, limitar longitud, evitar `..`, separadores y caracteres de control.
- MIME: allowlist + verificación de firma cuando sea posible.
- Etiquetas: 50 caracteres, sin duplicados por `COLLATE NOCASE`.

## 10. Compatibilidad futura

- `schema_version` en notas permite migrar el formato TipTap.
- `security_meta.version` permite rotar KDF/AEAD.
- Campos `recovery_*` preparados para recuperación.
- No añadir columnas sin migración y sin actualizar este documento.
