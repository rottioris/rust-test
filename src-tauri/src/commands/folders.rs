use tauri::State;
use crate::folders::{FolderDto, FolderRepository};
use crate::commands::notes::DbState;
use crate::error::Result;

#[tauri::command]
pub fn create_folder(
    state: State<'_, DbState>,
    parent_id: Option<String>,
    name: String,
) -> Result<FolderDto> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    FolderRepository::create(&conn, parent_id.as_deref(), &name)
}

#[tauri::command]
pub fn list_folders(
    state: State<'_, DbState>,
) -> Result<Vec<FolderDto>> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    FolderRepository::list_all(&conn)
}

#[tauri::command]
pub fn delete_folder(
    state: State<'_, DbState>,
    id: String,
) -> Result<()> {
    let conn = state.conn.lock().map_err(|e| crate::error::AppError::Crypto(e.to_string()))?;
    FolderRepository::delete(&conn, &id)
}
