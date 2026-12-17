use rusqlite::{params, Connection};
use ring::rand::{SecureRandom, SystemRandom};
use crate::error::{AppError, Result};
use crate::security::{derive_key_from_pin, wrap_key, unwrap_key, ZeroizedKey, KEY_LEN, NONCE_LEN};

pub struct PinService;

impl PinService {
    /// Initializes security metadata in the database with optional App PIN and Notes PIN.
    pub fn initialize_security(
        conn: &Connection,
        app_pin: Option<&str>,
        notes_pin: Option<&str>,
        same_pin: bool,
    ) -> Result<()> {
        let rng = SystemRandom::new();

        // Generate random MasterKey and NotesKey (32 bytes each)
        let mut master_key_bytes = [0u8; KEY_LEN];
        let mut notes_key_bytes = [0u8; KEY_LEN];
        rng.fill(&mut master_key_bytes).map_err(|_| AppError::Crypto("Failed to generate MasterKey".into()))?;
        if same_pin {
            notes_key_bytes.copy_from_slice(&master_key_bytes);
        } else {
            rng.fill(&mut notes_key_bytes).map_err(|_| AppError::Crypto("Failed to generate NotesKey".into()))?;
        }

        let master_key = ZeroizedKey::new(master_key_bytes);
        let notes_key = ZeroizedKey::new(notes_key_bytes);

        let mut app_salt = [0u8; 16];
        let mut notes_salt = [0u8; 16];
        rng.fill(&app_salt).map_err(|_| AppError::Crypto("Failed to generate app salt".into()))?;
        rng.fill(&notes_salt).map_err(|_| AppError::Crypto("Failed to generate notes salt".into()))?;

        let (master_wrapped, master_nonce, master_source) = match app_pin {
            Some(pin) => {
                let wrapping_key = derive_key_from_pin(pin, &app_salt)?;
                let (ciphertext, nonce) = wrap_key(master_key.expose(), &wrapping_key, b"master_key_aad")?;
                (Some(ciphertext), Some(nonce.to_vec()), "pin")
            }
            None => {
                // Store in keyring
                let master_hex = hex::encode(master_key.expose());
                crate::security::store_master_key_in_keyring(&master_hex)?;
                (None, None, "keyring")
            }
        };

        let (notes_wrapped, notes_nonce) = match notes_pin {
            Some(pin) => {
                let wrapping_key = derive_key_from_pin(pin, &notes_salt)?;
                let (ciphertext, nonce) = wrap_key(notes_key.expose(), &wrapping_key, b"notes_key_aad")?;
                (Some(ciphertext), Some(nonce.to_vec()))
            }
            None => {
                // If no notes PIN but app PIN exists, wrap notes key with master key
                let (ciphertext, nonce) = wrap_key(notes_key.expose(), &master_key, b"notes_key_master_aad")?;
                (Some(ciphertext), Some(nonce.to_vec()))
            }
        };

        let now = time::OffsetDateTime::now_utc()
            .format(&time::format_description::well_known::Rfc3339)
            .unwrap_or_default();

        conn.execute(
            "INSERT OR REPLACE INTO security_meta (
                id, version, kdf, kdf_params, app_pin_enabled, notes_pin_enabled, same_pin,
                master_key_source, master_key_wrapped, master_key_nonce, app_salt,
                notes_key_wrapped, notes_key_nonce, notes_salt, created_at, updated_at
             ) VALUES (1, 1, 'argon2id', '{\"m\":65536,\"t\":3,\"p\":1}', ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)",
            params![
                app_pin.is_some() as i32,
                notes_pin.is_some() as i32,
                same_pin as i32,
                master_source,
                master_wrapped,
                master_nonce,
                app_salt.to_vec(),
                notes_wrapped,
                notes_nonce,
                notes_salt.to_vec(),
                now
            ],
        )?;

        Ok(())
    }
}
