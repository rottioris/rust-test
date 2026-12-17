use std::path::{Path, PathBuf};
use std::fs;
use ring::rand::{SecureRandom, SystemRandom};
use chacha20poly1305::{
    aead::{Aead, KeyInit, Payload},
    XChaCha20Poly1305, XNonce,
};
use rusqlite::{params, Connection};
use uuid::Uuid;
use sha2::{Sha256, Digest};
use crate::error::{AppError, Result};
use crate::security::ZeroizedKey;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct AttachmentDto {
    pub id: String,
    pub note_id: String,
    pub kind: String,
    pub mime: String,
    pub original_name: Option<String>,
    pub size_bytes: i64,
    pub sha256: String,
    pub created_at: String,
}

pub struct AttachmentService;

impl AttachmentService {
    /// Encrypts and stores an attachment file on disk, inserting metadata into SQLite.
    pub fn add_attachment(
        conn: &Connection,
        data_dir: &Path,
        note_id: &str,
        kind: &str,
        mime: &str,
        original_name: Option<&str>,
        file_bytes: &[u8],
        master_key: &ZeroizedKey,
    ) -> Result<AttachmentDto> {
        let id = Uuid::now_v7().to_string();
        let size_bytes = file_bytes.len() as i64;

        // Compute SHA-256 of original plaintext
        let mut hasher = Sha256::new();
        hasher.update(file_bytes);
        let sha256_hash = format!("{:x}", hasher.finalize());

        // Generate random 32-byte file key
        let rng = SystemRandom::new();
        let mut file_key_bytes = [0u8; 32];
        rng.fill(&mut file_key_bytes)
            .map_err(|_| AppError::Crypto("Failed to generate random file key".into()))?;

        // Encrypt file bytes with file key using XChaCha20-Poly1305
        let cipher = XChaCha20Poly1305::new((&file_key_bytes).into());
        let mut nonce_bytes = [0u8; 24];
        rng.fill(&nonce_bytes)
            .map_err(|_| AppError::Crypto("Failed to generate file nonce".into()))?;
        let nonce = XNonce::from_slice(&nonce_bytes);

        let ciphertext = cipher
            .encrypt(nonce, file_bytes)
            .map_err(|e| AppError::Crypto(format!("Attachment encryption failed: {}", e)))?;

        // Wrap file key with MasterKey
        let (wrapped_key, key_nonce) = crate::security::wrap_key(&file_key_bytes, master_key, id.as_bytes())?;

        // Stored path structure: attachments/xx/xx/<uuid>.enc
        let sub_dir = format!("{}/{}", &id[0..2], &id[2..4]);
        let stored_rel_path = format!("attachments/{}/{}.enc", sub_dir, id);
        let full_path = data_dir.join(&stored_rel_path);

        if let Some(parent) = full_path.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(&full_path, &ciphertext)?;

        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        conn.execute(
            "INSERT INTO attachments (
                id, note_id, kind, mime, original_name, stored_path, size_bytes,
                sha256, enc_algo, key_scope, wrapped_key, key_nonce, file_nonce, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'xchacha20poly1305', 'master', ?9, ?10, ?11, ?12)",
            params![
                id,
                note_id,
                kind,
                mime,
                original_name,
                stored_rel_path,
                size_bytes,
                sha256_hash,
                wrapped_key,
                key_nonce,
                nonce_bytes.to_vec(),
                now
            ],
        )?;

        Ok(AttachmentDto {
            id,
            note_id: note_id.to_string(),
            kind: kind.to_string(),
            mime: mime.to_string(),
            original_name: original_name.map(|s| s.to_string()),
            size_bytes,
            sha256: sha256_hash,
            created_at: now,
        })
    }
}
