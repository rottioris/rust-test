use notas_lib::security::{derive_key_from_pin, unwrap_key, wrap_key, KEY_LEN};

#[test]
fn test_key_derivation_and_wrapping() {
    let pin = "123456";
    let salt = [0u8; 16];

    // Derive wrapping key from PIN
    let wrapping_key = derive_key_from_pin(pin, &salt).unwrap();
    assert_eq!(wrapping_key.expose().len(), KEY_LEN);

    // Target key to wrap (e.g. MasterKey)
    let target_key = [42u8; KEY_LEN];
    let aad = b"notas-master-key-v1";

    // Wrap key
    let (ciphertext, nonce) = wrap_key(&target_key, &wrapping_key, aad).unwrap();
    assert!(!ciphertext.is_empty());

    // Unwrap with correct PIN-derived key
    let unwrapped = unwrap_key(&ciphertext, &nonce, &wrapping_key, aad).unwrap();
    assert_eq!(unwrapped.expose(), &target_key);
}

#[test]
fn test_wrong_pin_fails_unwrap() {
    let salt = [1u8; 16];
    let wrapping_key1 = derive_key_from_pin("1111", &salt).unwrap();
    let wrapping_key2 = derive_key_from_pin("2222", &salt).unwrap();

    let target_key = [99u8; KEY_LEN];
    let aad = b"test-aad";

    let (ciphertext, nonce) = wrap_key(&target_key, &wrapping_key1, aad).unwrap();

    // Trying to unwrap with wrapping_key2 (wrong PIN) must fail
    let result = unwrap_key(&ciphertext, &nonce, &wrapping_key2, aad);
    assert!(result.is_err());
}
