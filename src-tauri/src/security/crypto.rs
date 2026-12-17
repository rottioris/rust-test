use argon2::{
    password_hash::{rand_core::OsRng, PasswordHasher, SaltString},
    Argon2, Params, Version,
};
use chacha20poly1305::{
    aead::{Aead, AeadCore, KeyInit, Payload},
    XChaCha20Poly1305, XNonce,
};
use secrecy::{ExposeSecret, Secret};
use zeroize::Zeroize;

use crate::error::{AppError, Result};

pub const KEY_LEN: usize = 32;
pub const NONCE_LEN: usize = 24;

/// MasterKey or NotesKey held securely in memory with zeroize capability.
#[derive(Clone)]
pub struct ZeroizedKey {
    inner: Secret<[u8; KEY_LEN]>,
}

impl ZeroizedKey {
    pub fn new(bytes: [u8; KEY_LEN]) -> Self {
        Self {
            inner: Secret::new(bytes),
        }
    }

    pub fn expose(&self) -> &[u8; KEY_LEN] {
        self.inner.expose_secret()
    }
}

impl Drop for ZeroizedKey {
    fn drop(&mut self) {
        // Secret exposes zeroization on drop, but we ensure explicit handling if needed.
    }
}

/// Derives a 32-byte key from a PIN using Argon2id.
pub fn derive_key_from_pin(pin: &str, salt: &[u8]) -> Result<ZeroizedKey> {
    let params = Params::new(65536, 3, 1, Some(KEY_LEN))
        .map_err(|e| AppError::Crypto(format!("Invalid Argon2 params: {}", e)))?;

    let argon2 = Argon2::new(argon2::Algorithm::Argon2id, Version::V0x13, params);

    let salt_str = SaltString::encode_b64(salt)
        .map_err(|e| AppError::Crypto(format!("Invalid salt encoding: {}", e)))?;

    let password_hash = argon2
        .hash_password(pin.as_bytes(), &salt_str)
        .map_err(|e| AppError::Crypto(format!("Argon2 hashing failed: {}", e)))?;

    let hash_bytes = password_hash
        .hash
        .ok_or_else(|| AppError::Crypto("Argon2 hash output missing".into()))?;

    if hash_bytes.as_bytes().len() < KEY_LEN {
        return Err(AppError::Crypto("Derived key too short".into()));
    }

    let mut key_bytes = [0u8; KEY_LEN];
    key_bytes.copy_from_slice(&hash_bytes.as_bytes()[..KEY_LEN]);

    let key = ZeroizedKey::new(key_bytes);
    key_bytes.zeroize();

    Ok(key)
}

/// Wraps (encrypts) a target key using XChaCha20-Poly1305 with an AEAD key.
pub fn wrap_key(target_key: &[u8; KEY_LEN], wrapping_key: &ZeroizedKey, aad: &[u8]) -> Result<(Vec<u8>, [u8; NONCE_LEN])> {
    let cipher = XChaCha20Poly1305::new(wrapping_key.expose().into());
    let nonce = XChaCha20Poly1305::generate_nonce(&mut OsRng);

    let payload = Payload {
        msg: target_key,
        aad,
    };

    let ciphertext = cipher
        .encrypt(&nonce, payload)
        .map_err(|e| AppError::Crypto(format!("Key wrapping failed: {}", e)))?;

    let mut nonce_bytes = [0u8; NONCE_LEN];
    nonce_bytes.copy_from_slice(&nonce);

    Ok((ciphertext, nonce_bytes))
}

/// Unwraps (decrypts) a target key using XChaCha20-Poly1305 with an AEAD key.
pub fn unwrap_key(ciphertext: &[u8], nonce_bytes: &[u8; NONCE_LEN], wrapping_key: &ZeroizedKey, aad: &[u8]) -> Result<ZeroizedKey> {
    let cipher = XChaCha20Poly1305::new(wrapping_key.expose().into());
    let nonce = XNonce::from_slice(nonce_bytes);

    let payload = Payload {
        msg: ciphertext,
        aad,
    };

    let decrypted = cipher
        .decrypt(nonce, payload)
        .map_err(|e| AppError::InvalidPin(format!("Key unwrapping failed (incorrect PIN or corrupted metadata): {}", e)))?;

    if decrypted.len() != KEY_LEN {
        return Err(AppError::Crypto("Unwrapped key length mismatch".into()));
    }

    let mut key_bytes = [0u8; KEY_LEN];
    key_bytes.copy_from_slice(&decrypted);

    let key = ZeroizedKey::new(key_bytes);
    key_bytes.zeroize();

    Ok(key)
}
