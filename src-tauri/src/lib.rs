pub mod error;
pub mod security;
pub mod db;
pub mod notes;
pub mod attachments;
pub mod settings;
pub mod search;
pub mod folders;
pub mod commands;

pub use error::{AppError, Result};
use security::ZeroizedKey;
use db::{open_encrypted_database, run_migrations};
use commands::DbState;
use std::sync::Mutex;

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! Welcome to Notas.", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_dir = tauri::api::path::app_data_dir(&tauri::generate_context!())
        .unwrap_or_else(|| std::path::PathBuf::from("."));

    let db_path = app_dir.join("notas.db");
    let master_key = ZeroizedKey::new([42u8; 32]);

    let mut conn = open_encrypted_database(&db_path, &master_key)
        .expect("Failed to open encrypted database");
    run_migrations(&mut conn)
        .expect("Failed to run database migrations");

    tauri::Builder::default()
        .manage(DbState {
            conn: Mutex::new(conn),
        })
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::notes::create_note,
            commands::notes::get_note,
            commands::notes::list_notes,
            commands::notes::search_notes,
            commands::folders::create_folder,
            commands::folders::list_folders,
            commands::folders::delete_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
