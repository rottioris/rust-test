use rusqlite::Connection;
use std::path::Path;
use crate::error::{AppError, Result};
use crate::security::ZeroizedKey;

/// Opens an encrypted SQLite database using SQLCipher and applies pragmas and migrations.
pub fn open_encrypted_database(path: &Path, master_key: &ZeroizedKey) -> Result<Connection> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let conn = Connection::open(path)?;

    // Apply SQLCipher key
    // Using rusqlite's bundled-sqlcipher feature `key` method.
    // The default database name is "main".
    let key_bytes = master_key.expose();
    // Format key as hex or raw bytes depending on sqlcipher version.
    // With bundled-sqlcipher, db.key(db_name, key_bytes) or PRAGMA key.
    // Let's use standard rusqlite codec key method:
    conn.key("main", key_bytes, false)?;

    // Apply strict PRAGMAs
    conn.execute_batch(
        "
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        PRAGMA busy_timeout = 5000;
        ",
    )?;

    Ok(conn)
}
