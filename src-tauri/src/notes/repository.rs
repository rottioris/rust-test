use rusqlite::{params, Connection};
use uuid::Uuid;
use crate::error::Result;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct NoteDto {
    pub id: String,
    pub folder_id: Option<String>,
    pub title: String,
    pub body_json: String,
    pub body_text: String,
    pub schema_version: i32,
    pub is_locked: bool,
    pub is_pinned: bool,
    pub created_at: String,
    pub updated_at: String,
}

pub struct NoteRepository;

impl NoteRepository {
    pub fn create(
        conn: &Connection,
        folder_id: Option<&str>,
        title: &str,
        body_json: &str,
        body_text: &str,
    ) -> Result<NoteDto> {
        let id = Uuid::now_v7().to_string();
        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        conn.execute(
            "INSERT INTO notes (id, folder_id, title, body_json, body_text, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)",
            params![id, folder_id, title, body_json, body_text, now],
        )?;

        // Insert into FTS5 index
        conn.execute(
            "INSERT INTO notes_fts (note_id, title, body_text) VALUES (?1, ?2, ?3)",
            params![id, title, body_text],
        )?;

        Ok(NoteDto {
            id,
            folder_id: folder_id.map(|s| s.to_string()),
            title: title.to_string(),
            body_json: body_json.to_string(),
            body_text: body_text.to_string(),
            schema_version: 1,
            is_locked: false,
            is_pinned: false,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub fn get_by_id(conn: &Connection, id: &str) -> Result<Option<NoteDto>> {
        let mut stmt = conn.prepare(
            "SELECT id, folder_id, title, body_json, body_text, schema_version, is_locked, is_pinned, created_at, updated_at
             FROM notes WHERE id = ?1 AND deleted_at IS NULL",
        )?;

        let note = stmt.query_row(params![id], |row| {
            Ok(NoteDto {
                id: row.get(0)?,
                folder_id: row.get(1)?,
                title: row.get(2)?,
                body_json: row.get(3)?,
                body_text: row.get(4)?,
                schema_version: row.get(5)?,
                is_locked: row.get(6)?,
                is_pinned: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        }).optional()?;

        Ok(note)
    }

    pub fn lock_note(
        conn: &Connection,
        id: &str,
        locked_payload: &[u8],
        locked_nonce: &[u8],
        locked_aad: &str,
    ) -> Result<()> {
        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        conn.execute(
            "UPDATE notes
             SET is_locked = 1,
                 title = '',
                 body_json = '',
                 body_text = '',
                 locked_payload = ?2,
                 locked_nonce = ?3,
                 locked_aad = ?4,
                 updated_at = ?5
             WHERE id = ?1",
            params![id, locked_payload, locked_nonce, locked_aad, now],
        )?;

        // Remove from FTS5 index per requirements
        conn.execute("DELETE FROM notes_fts WHERE note_id = ?1", params![id])?;

        Ok(())
    }
}
