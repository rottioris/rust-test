use rusqlite::{params, Connection};
use uuid::Uuid;
use crate::error::Result;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct FolderDto {
    pub id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub sort_order: i32,
    pub created_at: String,
    pub updated_at: String,
}

pub struct FolderRepository;

impl FolderRepository {
    pub fn create(
        conn: &Connection,
        parent_id: Option<&str>,
        name: &str,
    ) -> Result<FolderDto> {
        let id = Uuid::now_v7().to_string();
        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        let sort_order: i32 = conn.query_row(
            "SELECT COALESCE(MAX(sort_order), 0) + 1 FROM folders WHERE parent_id IS ?1 AND deleted_at IS NULL",
            params![parent_id],
            |row| row.get(0),
        ).unwrap_or(0);

        conn.execute(
            "INSERT INTO folders (id, parent_id, name, sort_order, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?5)",
            params![id, parent_id, name, sort_order, now],
        )?;

        Ok(FolderDto {
            id,
            parent_id: parent_id.map(|s| s.to_string()),
            name: name.to_string(),
            sort_order,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub fn list_all(conn: &Connection) -> Result<Vec<FolderDto>> {
        let mut stmt = conn.prepare(
            "SELECT id, parent_id, name, sort_order, created_at, updated_at
             FROM folders WHERE deleted_at IS NULL
             ORDER BY sort_order ASC, name ASC"
        )?;

        let folder_iter = stmt.query_map([], |row| {
            Ok(FolderDto {
                id: row.get(0)?,
                parent_id: row.get(1)?,
                name: row.get(2)?,
                sort_order: row.get(3)?,
                created_at: row.get(4)?,
                updated_at: row.get(5)?,
            })
        })?;

        let mut folders = Vec::new();
        for folder in folder_iter {
            folders.push(folder?);
        }

        Ok(folders)
    }

    pub fn delete(conn: &Connection, id: &str) -> Result<()> {
        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        // Soft delete folder
        conn.execute(
            "UPDATE folders SET deleted_at = ?2 WHERE id = ?1",
            params![id, now],
        )?;

        // Unlink notes in this folder
        conn.execute(
            "UPDATE notes SET folder_id = NULL WHERE folder_id = ?1",
            params![id],
        )?;

        Ok(())
    }
}
