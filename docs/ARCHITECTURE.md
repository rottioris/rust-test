# Arquitectura — Notas

## 1. Contexto y restricciones

- App de escritorio local-first para Windows y Linux.
- Sin backend remoto, sin cuentas, sin telemetría.
- Datos cifrados en reposo; PIN flexible.
- UI inspirada en Apple Notes, con assets libres.
- Un solo usuario por instalación; sin colaboración.
- La v1 no importa Apple Notes ni sincroniza.

## 2. Stack

| Capa | Tecnología | Motivo |
|---|---|---|
| Shell | Tauri 2 | Binario ligero, backend Rust, WebView nativo. |
| Backend | Rust stable (edition 2024) | Seguridad, rendimiento, ecosistema. |
| Frontend | React 19 + TypeScript + Vite | Componentes, ecosistema, velocidad de desarrollo. |
| Editor | TipTap 3 / ProseMirror | Texto rico, tablas, checklists, extensiones. |
| BD | SQLite + SQLCipher + FTS5 | Transacciones, cifrado, búsqueda. |
| Cripto | Argon2id + XChaCha20-Poly1305 | KDF y AEAD modernos. |
| Audio | cpal + rodio | Captura/reproducción multiplataforma. |
| Imágenes | image | Miniaturas y metadatos. |
| HTTP | reqwest (opt-in) | Solo previews/updates si el usuario lo activa. |
| Tests | cargo test, Vitest, Playwright/tauri-driver | Unitario, integración y E2E. |

## 3. Modelo de proceso

```text
┌──────────────────────────────────────────────┐
│ Tauri Core (Rust)                            │
│  comandos IPC · servicios · repositorios     │
│  SQLite/SQLCipher · cripto · media           │
└───────────────▲──────────────────────────────┘
                │ invoke / events
┌───────────────┴──────────────────────────────┐
│ WebView (React + TypeScript)                 │
│  UI · editor TipTap · estado · accesibilidad │
└──────────────────────────────────────────────┘
```

- El frontend nunca accede directamente a SQLite ni al sistema de archivos.
- Los comandos Tauri son la única frontera; validan y serializan DTOs.
- Los eventos notifican cambios (autosave, bloqueo, progreso), sin contenido sensible completo.

## 4. Módulos Rust

```text
src-tauri/src/
  main.rs / lib.rs      # arranque, estado global, registro de comandos
  commands/             # notas, carpetas, adjuntos, búsqueda, ajustes, seguridad
  db/                   # conexión, migraciones, repositorios, transacciones
  security/             # KDF, claves, AEAD, keyring, PIN, bloqueo
  notes/                # modelo, validación, servicio de notas
  attachments/          # almacenamiento cifrado, miniaturas, MIME
  media/                # audio (cpal/rodio), metadatos de vídeo
  search/               # FTS5, extracción de texto, índice en memoria
  settings/             # ajustes tipados y defaults
  error.rs              # errores serializables
```

Reglas:

- `commands/` fino; sin SQL ni cripto.
- `notes/`, `attachments/`, `media/`, `search/` contienen servicios.
- `db/` es la única capa que habla con SQLite.
- `security/` es la única capa que toca claves/PINs.
- Dependencias unidireccionales: commands → servicios → repositorios → db.

## 5. Módulos frontend

```text
src/
  app/                  # shell, router, providers
  components/           # UI base (botones, diálogos, iconos)
  features/
    sidebar/
    note-list/
    editor/
    attachments/
    search/
    settings/
    security/
  lib/                  # ipc, tipos, utilidades, hooks
  styles/               # tokens, temas, global
```

- Estado de servidor con React Query o Zustand; evitar duplicar la BD en memoria.
- Tipos generados o compartidos para DTOs; no `any`.
- Editor TipTap encapsulado; el resto de la app no conoce su JSON interno.

## 6. Flujo de datos

### 6.1 Crear/editar nota

```text
UI → invoke(create_note/update_note) → NoteService → NoteRepository → SQLite
                                   └→ SearchService (FTS5, solo no bloqueadas)
```

- Autosave con debounce; se envía `body_json` y `body_text` extraído.
- Transacción: nota + FTS + tags.
- Si está bloqueada, se cifra el payload con NotesKey y se omite FTS.

### 6.2 Búsqueda

```text
UI → invoke(search_notes, query) → SearchService → FTS5
```

- Notas no bloqueadas: FTS5 en disco.
- Notas bloqueadas: no indexadas; búsqueda por título solo si el usuario lo permite; índice en memoria tras desbloquear.
- Resultados ordenados por relevancia y fecha.

### 6.3 Adjuntar archivo

```text
UI → selección/drag → invoke(add_attachment) → AttachmentService
  → validar MIME/tamaño → leer → cifrar (clave de archivo) → escribir .enc
  → miniatura/waveform → insertar fila → devolver DTO
```

- La clave de archivo se envuelve con MasterKey o NotesKey.
- Nunca se escribe el archivo original en claro.

### 6.4 Reproducir audio/vídeo

- Protocolo custom de Tauri que descifra en streaming, o temporal restringido borrado al cerrar.
- Audio: HTML5 `<audio>` o `rodio`; waveform desde picos guardados.
- Vídeo: HTML5 `<video>`; si el códec no está, abrir externo.

## 7. Seguridad

Ver `docs/SECURITY.md` y ADR 0002.

- **MasterKey** cifra la BD (SQLCipher).
- **NotesKey** cifra notas bloqueadas y sus adjuntos.
- PIN de app envuelve MasterKey; PIN de notas envuelve NotesKey.
- Sin PIN de app: MasterKey en llavero del sistema; si no hay, se exige PIN.
- Claves en memoria con `zeroize`; auto-lock las limpia.
- Cripto solo en `security/`; tests obligatorios.

## 8. Persistencia

- SQLite en modo WAL, foreign keys activas, busy timeout.
- Migraciones versionadas e inmutables.
- IDs UUIDv7; timestamps ISO 8601 UTC.
- Soft delete (`deleted_at`) y papelera.
- Adjuntos content-addressed por SHA-256 + UUID, cifrados.
- Ver `docs/DATA-MODEL.md`.

## 9. Concurrencia y autosave

- Una conexión de escritura protegida por mutex/pool; lecturas concurrentes si es seguro.
- Autosave serializado por nota; descartar escrituras obsoletas por versión.
- Operaciones pesadas en `spawn_blocking`.
- Al bloquear: cancelar autosaves pendientes, limpiar claves e índices.

## 10. Errores

- `thiserror` en Rust; DTO `AppError { code, message, details? }`.
- Códigos estables: `AUTH_REQUIRED`, `INVALID_PIN`, `NOTE_LOCKED`, `DB_ERROR`, `IO_ERROR`, `INVALID_INPUT`, `UNSUPPORTED_MEDIA`.
- Nunca incluir claves, contenido de notas ni rutas personales en mensajes.
- En UI: toast/diálogo con acción; log local sin datos sensibles.

## 11. Ajustes

- Persistidos en tabla `settings` como JSON validado.
- Defaults en `docs/SETTINGS.md`.
- Cambios de seguridad (PIN, auto-lock) pasan por `security/`.
- Preferencias de bandeja/arranque se aplican al inicio.

## 12. Empaquetado y releases

- Tauri bundler: MSI/NSIS, AppImage/deb/rpm.
- CI matriz Windows/Linux; tests y audits.
- Firma y checksums según `docs/RELEASE.md`.
- Actualizaciones manuales u opt-in; nunca ping silencioso.

## 13. Testing

- Unitarios Rust: cripto, KDF, repositorios, migraciones, MIME, búsqueda.
- Integración: BD temporal cifrada, PINs, adjuntos, bloqueo.
- Frontend: componentes, editor, estados.
- E2E: flujos críticos con Playwright/tauri-driver.
- Matriz Windows/Fedora; ver `docs/TESTING.md`.

## 14. Riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| Editor rico complejo | TipTap, JSON versionado, tests de serialización. |
| Códecs de vídeo Linux | Fallback externo; documentar; probar Fedora/Ubuntu. |
| Cifrado + búsqueda | SQLCipher + FTS5; notas bloqueadas fuera del índice. |
| Pérdida de PIN | Aviso claro; recuperación futura; campos reservados. |
| WebView distinto | Tokens/fallbacks; QA en ambos SO. |
| Dependencias | Auditoría, lockfiles, mínimo privilegio. |
| Rendimiento con adjuntos | Streaming, límites, miniaturas, no cargar todo. |

## 15. Futuro

- Importador Apple Notes.
- Recuperación de PIN.
- Export/backup cifrado.
- Sync opcional (WebDAV/S3/CRDT).
- OCR/transcripción.
- Colaboración.
