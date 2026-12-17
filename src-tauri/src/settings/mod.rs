use rusqlite::{params, Connection};
use crate::error::Result;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct AppSettings {
    pub theme: String,             // "light" | "dark" | "system"
    pub font_family: String,       // "system-ui" | "inter" | "serif" | "mono"
    pub font_size: i32,            // 14, 16, etc.
    pub auto_lock_minutes: i32,    // 0 = disabled, 5, 15, etc.
    pub start_minimized: bool,
    pub close_to_tray: bool,
    pub link_previews_opt_in: bool,// false by default (privacy invariant)
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: "system".into(),
            font_family: "system-ui".into(),
            font_size: 15,
            auto_lock_minutes: 15,
            start_minimized: false,
            close_to_tray: true,
            link_previews_opt_in: false,
        }
    }
}

pub struct SettingsRepository;

impl SettingsRepository {
    pub fn get(conn: &Connection) -> Result<AppSettings> {
        let mut stmt = conn.prepare("SELECT value_json FROM settings WHERE key = 'app_settings'")?;
        let result: rusqlite::Result<String> = stmt.query_row([], |row| row.get(0));

        match result {
            Ok(json_str) => {
                let settings: AppSettings = serde_json::from_str(&json_str)?;
                Ok(settings)
            }
            Err(rusqlite::Error::QueryReturnedNoRows) => {
                Ok(AppSettings::default())
            }
            Err(e) => Err(e.into()),
        }
    }

    pub fn save(conn: &Connection, settings: &AppSettings) -> Result<()> {
        let json_str = serde_json::to_string(settings)?;
        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        conn.execute(
            "INSERT INTO settings (key, value_json, updated_at) VALUES ('app_settings', ?1, ?2)
             ON CONFLICT(key) DO UPDATE SET value_json = ?1, updated_at = ?2",
            params![json_str, now],
        )?;

        Ok(())
    }
}
