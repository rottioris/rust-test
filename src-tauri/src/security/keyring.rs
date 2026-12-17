use keyring::Entry;
use crate::error::{AppError, Result};

const SERVICE_NAME: &str = "com.notas.app";
const MASTER_KEY_USERNAME: &str = "master_key_v1";

/// Stores the master key hex in the system keyring.
pub fn store_master_key_in_keyring(key_hex: &str) -> Result<()> {
    let entry = Entry::new(SERVICE_NAME, MASTER_KEY_USERNAME)
        .map_err(|e| AppError::Keyring(e.to_string()))?;
    entry
        .set_password(key_hex)
        .map_err(|e| AppError::Keyring(e.to_string()))?;
    Ok(())
}

/// Retrieves the master key hex from the system keyring.
pub fn get_master_key_from_keyring() -> Result<String> {
    let entry = Entry::new(SERVICE_NAME, MASTER_KEY_USERNAME)
        .map_err(|e| AppError::Keyring(e.to_string()))?;
    let password = entry
        .get_password()
        .map_err(|e| AppError::Keyring(e.to_string()))?;
    Ok(password)
}

/// Deletes the master key from the system keyring.
pub fn delete_master_key_from_keyring() -> Result<()> {
    let entry = Entry::new(SERVICE_NAME, MASTER_KEY_USERNAME)
        .map_err(|e| AppError::Keyring(e.to_string()))?;
    let _ = entry.delete_password();
    Ok(())
}
