use notas_lib::security::ZeroizedKey;
use notas_lib::db::{open_encrypted_database, run_migrations};
use notas_lib::notes::NoteRepository;
use tempfile::tempdir;

#[test]
fn test_note_creation_and_locking() {
    let dir = tempdir().unwrap();
    let db_path = dir.path().join("notas_notes.db");
    let master_key = ZeroizedKey::new([99u8; 32]);

    let mut conn = open_encrypted_database(&db_path, &master_key).unwrap();
    run_migrations(&mut conn).unwrap();

    // Create note
    let note = NoteRepository::create(
        &conn,
        None,
        "Test Note Title",
        "{\"type\":\"doc\"}",
        "Test Note Body text for FTS",
    ).unwrap();

    assert_eq!(note.title, "Test Note Title");
    assert!(!note.is_locked);

    // Verify fetched note
    let fetched = NoteRepository::get_by_id(&conn, &note.id).unwrap().unwrap();
    assert_eq!(fetched.title, "Test Note Title");

    // Lock note (simulated payload)
    let payload = b"encrypted_payload_bytes";
    let nonce = [1u8; 24];
    NoteRepository::lock_note(&conn, &note.id, payload, &nonce, "aad_v1").unwrap();

    let locked_fetched = NoteRepository::get_by_id(&conn, &note.id).unwrap().unwrap();
    assert!(locked_fetched.is_locked);
    assert_eq!(locked_fetched.title, "");
}
