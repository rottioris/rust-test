use notas_lib::security::ZeroizedKey;
use notas_lib::db::{open_encrypted_database, run_migrations};
use tempfile::tempdir;

#[test]
fn test_encrypted_db_creation_and_migration() {
    let dir = tempdir().unwrap();
    let db_path = dir.path().join("notas_test.db");
    let master_key = ZeroizedKey::new([123u8; 32]);

    let mut conn = open_encrypted_database(&db_path, &master_key).unwrap();
    run_migrations(&mut conn).unwrap();

    // Verify schema_migrations has version 1
    let version: i32 = conn.query_row(
        "SELECT version FROM schema_migrations WHERE version = 1",
        [],
        |row| row.get(0),
    ).unwrap();
    assert_eq!(version, 1);

    // Verify table folders exists
    let table_count: i32 = conn.query_row(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='folders'",
        [],
        |row| row.get(0),
    ).unwrap();
    assert_eq!(table_count, 1);
}
