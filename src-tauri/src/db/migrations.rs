use rusqlite::Connection;
use crate::error::Result;

const INIT_MIGRATION: &str = include_str!("../../migrations/0001_init.sql");

pub fn run_migrations(conn: &mut Connection) -> Result<()> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version    INTEGER PRIMARY KEY,
            applied_at TEXT NOT NULL
        );
        ",
    )?;

    let applied: i32 = conn.query_row(
        "SELECT COUNT(*) FROM schema_migrations WHERE version = 1",
        [],
        |row| row.get(0),
    ).unwrap_or(0);

    if applied == 0 {
        conn.execute_batch(INIT_MIGRATION)?;
        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();
        conn.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (1, ?1)",
            [now],
        )?;
    }

    Ok(())
}
