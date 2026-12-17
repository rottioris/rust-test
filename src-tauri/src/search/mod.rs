use rusqlite::{params, Connection};
use crate::notes::NoteDto;
use crate::error::Result;

pub struct SearchService;

impl SearchService {
    /// Searches unblocked notes using FTS5 virtual table.
    pub fn search_notes(conn: &Connection, query: &str, limit: i32) -> Result<Vec<NoteDto>> {
        // Sanitize or format query for FTS5 if needed, or pass directly with wildcard matching
        let fts_query = format!("{}*", query.trim());

        let mut stmt = conn.prepare(
            "SELECT n.id, n.folder_id, n.title, n.body_json, n.body_text, n.schema_version, n.is_locked, n.is_pinned, n.created_at, n.updated_at
             FROM notes_fts f
             JOIN notes n ON n.id = f.note_id
             WHERE notes_fts MATCH ?1
               AND n.deleted_at IS NULL
             ORDER BY rank
             LIMIT ?2"
        )?;

        let note_iter = stmt.query_map(params![fts_query, limit], |row| {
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
        })?;

        let mut notes = Vec::new();
        for note in note_iter {
            notes.push(note?);
        }

        Ok(notes)
    }
}
