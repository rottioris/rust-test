use tauri::State;
use std::sync::Mutex;
use rusqlite::Connection;
use crate::notes::{NoteDto, NoteRepository};
use crate::search::SearchService;
use crate::error::Result;

pub struct DbState {
    pub conn: Mutex<Connection>,
}

#[tauri::command]
pub fn create_note(
    state: State<'_, DbState>,
    folder_id: Option<String>,
    title: String,
    body_json: String,
    body_text: String,
) -> Result<NoteDto> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    NoteRepository::create(&conn, folder_id.as_deref(), &title, &body_json, &body_text)
}

#[tauri::command]
pub fn get_note(
    state: State<'_, DbState>,
    id: String,
) -> Result<Option<NoteDto>> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    NoteRepository::get_by_id(&conn, &id)
}

#[tauri::command]
pub fn list_notes(
    state: State<'_, DbState>,
    folder_id: Option<String>,
) -> Result<Vec<NoteDto>> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    let mut stmt = match folder_id {
        Some(ref _fid) => conn.prepare(
            "SELECT id, folder_id, title, body_json, body_text, schema_version, is_locked, is_pinned, created_at, updated_at
             FROM notes WHERE folder_id = ?1 AND deleted_at IS NULL
             ORDER BY is_pinned DESC, updated_at DESC"
        )?,
        None => conn.prepare(
            "SELECT id, folder_id, title, body_json, body_text, schema_version, is_locked, is_pinned, created_at, updated_at
             FROM notes WHERE deleted_at IS NULL
             ORDER BY is_pinned DESC, updated_at DESC"
        )?,
    };

    let notes_iter = match folder_id {
        Some(ref fid) => stmt.query_map([fid], |row| {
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
        })?,
        None => stmt.query_map([], |row| {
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
        })?,
    };

    let mut notes = Vec::new();
    for note in notes_iter {
        notes.push(note?);
    }

    Ok(notes)
}

#[tauri::command]
pub fn search_notes(
    state: State<'_, DbState>,
    query: String,
) -> Result<Vec<NoteDto>> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    SearchService::search_notes(&conn, &query, 50)
}
