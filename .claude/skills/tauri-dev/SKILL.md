---
name: tauri-dev
description: Patrones y comandos para desarrollar Notas con Tauri 2, Rust, React/TS, SQLite/SQLCipher y multimedia. Úsala al implementar backend, IPC, persistencia, cifrado o empaquetado.
---

# Tauri 2 en Notas

## Comandos

```bash
npm run tauri dev
npm run tauri build
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo fmt --manifest-path src-tauri/Cargo.toml --all
```

## Estructura esperada

```text
src-tauri/src/
  main.rs / lib.rs
  commands/        # comandos Tauri finos
  db/              # conexión, migraciones, repositorios
  security/        # PIN, claves, AEAD, keyring
  notes/           # modelo y servicios de notas
  attachments/     # almacenamiento cifrado y miniaturas
  media/           # audio (cpal/rodio), metadatos de vídeo
  search/          # FTS5 e índice en memoria
  settings/        # ajustes tipados
  error.rs
```

## Reglas de IPC

- Un comando valida entrada, llama a un servicio/repositorio y devuelve un DTO serializable.
- Nunca pongas lógica de negocio ni SQL en `commands/`.
- Errores serializables con código estable (`AUTH_REQUIRED`, `NOTE_LOCKED`, `DB_ERROR`, `INVALID_INPUT`), sin filtrar detalles sensibles.
- Operaciones lentas (SQLite, Argon2, cifrado de archivos) con `spawn_blocking`.
- Eventos Tauri para autosave, progreso de importación y bloqueo; no para datos sensibles completos.

## SQLite / SQLCipher

- Usa `rusqlite` con la feature `bundled-sqlcipher` (o `bundled-sqlcipher-vendored-openssl`) para no depender de la SQLCipher del sistema.
- `PRAGMA key` con la clave en formato raw hex; nunca interpoles la clave en logs.
- `PRAGMA foreign_keys=ON`, `journal_mode=WAL`, `busy_timeout`.
- Migraciones versionadas e inmutables; una transacción por migración.
- Repositorios con consultas parametrizadas; nada de concatenar SQL.
- Tests con BD temporal y clave de prueba; nunca la BD real del usuario.

## Seguridad

- Toda la criptografía en `security/`; no improvises.
- Claves en `SecretBox`/`Zeroizing`; no derives `Debug`.
- Argon2id para PIN; XChaCha20-Poly1305 para datos; nonce aleatorio por operación.
- El llavero del sistema es opcional: si no está disponible, exige PIN de app.
- Bloqueo: limpia claves, índice en memoria y estado de UI.

## Adjuntos y protocolo custom

- Guarda archivos cifrados en disco; nunca en `public/` ni servidos en claro.
- Para reproducir, usa un protocolo custom de Tauri que descifre en streaming o un temporal restringido que se borre al cerrar.
- Valida tamaño, MIME y nombre; evita path traversal.
- Miniaturas también cifradas; genera con `image` y limita dimensiones.

## Audio y vídeo

- Grabación: `cpal` + encoder (Opus/FLAC/WAV); guarda duración y picos de waveform.
- Reproducción: `rodio` o HTML5 audio con protocolo custom.
- Vídeo: HTML5 `<video>`; en Linux los códecs dependen de WebKitGTK/GStreamer. Si falla, ofrece abrir en reproductor externo.
- No bloquees el hilo de UI durante grabación o cifrado.

## Tauri capabilities

- Permisos mínimos: solo las APIs necesarias.
- No habilites shell, fs global ni http sin justificación y allowlist.
- Revisa `src-tauri/capabilities/` en cada cambio.

## Empaquetado

- Windows: MSI/NSIS; WebView2.
- Linux: AppImage/deb/rpm; prueba en Fedora y Ubuntu.
- Firma y checksums en `docs/RELEASE.md`.

## Errores comunes

- `npx`/`node` fuera del PATH en el entorno de Claude: usa rutas absolutas o exporta PATH.
- WebKitGTK sin H.264: no es un bug de la app; documenta el fallback.
- Bloqueos de SQLite por no usar transacciones o por abrir varias conexiones sin pool.
- Filtrar claves en `Debug` o en mensajes de error.
