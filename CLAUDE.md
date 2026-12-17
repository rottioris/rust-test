# CLAUDE.md — Notas

Guía maestra para Claude Code. Léela antes de tocar código. Si algo aquí contradice a `docs/`, gana `docs/` y actualiza este archivo.

## Estado del proyecto

- **Fase actual:** Fase 0 — documentación y base del repositorio.
- **Código de la app:** pendiente de scaffold (Tauri 2 + React/TS + Rust).
- **Nombre provisional:** Notas. El nombre definitivo y el branding se decidirán antes del primer release.
- **Plataformas objetivo:** Windows 10/11 y Linux (Fedora/Ubuntu). Sin macOS en la v1.
- **Alcance v1:** local-only, sin sincronización, sin importación de Apple Notes, sin colaboración.

## Comandos

Con `just` instalado:

```bash
just setup      # instala dependencias del frontend
just dev        # tauri dev
just build      # tauri build
just test       # tests Rust + frontend
just lint       # clippy -D warnings + eslint
just fmt        # cargo fmt + prettier
just verify     # fmt check + lint + test + build
```

Equivalentes sin `just`:

```bash
npm install
npm run tauri dev
npm run tauri build
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
npm run test -- --run
npm run lint
```

Notas:

- `just` es opcional; si no está instalado, usa los comandos equivalentes.
- No inventes scripts nuevos sin añadirlos a `package.json` y a este archivo.
- En Linux hacen falta las dependencias de Tauri/WebKitGTK; están documentadas en `README.md`.

## Mapa del repositorio

```text
src/                 Frontend React + TypeScript + TipTap
src-tauri/           Backend Rust, comandos Tauri, SQLite/SQLCipher
docs/                Especificaciones y decisiones (fuente de verdad)
  adr/               Architecture Decision Records
.claude/             Configuración de Claude Code (permisos, comandos, agentes, skills)
fixtures/            Datos de prueba; nunca datos personales reales
scripts/             Scripts de desarrollo, importación y release
.github/workflows/   CI
```

## Stack

- **Shell de escritorio:** Tauri 2.
- **Backend:** Rust stable, edition 2024. `rusqlite` con SQLCipher bundled, `serde`, `thiserror`, `uuid` (v7), `argon2`, `chacha20poly1305`, `zeroize`, `keyring`, `image`, `cpal`, `rodio`, `reqwest` (solo opt-in).
- **Frontend:** React 19 + TypeScript strict + Vite. Editor TipTap 3/ProseMirror. Estado ligero con Zustand o React Query; no añadir librerías pesadas sin justificarlo.
- **Base de datos:** SQLite + SQLCipher + FTS5.
- **Tests:** `cargo test`, Vitest + Testing Library, Playwright/`tauri-driver` para E2E.
- **Empaquetado:** MSI/NSIS en Windows; AppImage/deb/rpm en Linux.

## Alcance funcional v1

Incluido:

- Notas con texto enriquecido: títulos, negrita, cursiva, subrayado, tachado, listas, checklists, tablas, citas, código.
- Carpetas, etiquetas, notas fijadas, papelera y búsqueda.
- Imágenes, vídeos, PDFs y adjuntos; reproducir audio y vídeo; **grabar solo audio**.
- Enlaces; vistas previas **opt-in** y desactivadas por defecto.
- Tipografías y tamaños configurables.
- Cifrado en reposo de toda la BD y de los adjuntos.
- PIN opcional: solo app, solo notas, ambos iguales, ambos distintos o ninguno.
- Auto-bloqueo, bandeja y arranque configurables por el usuario.
- UI inspirada en Apple Notes, sin copiar assets propietarios.

Fuera de v1:

- Sincronización, cuentas, nube, colaboración.
- Importación de Apple Notes (futuro).
- Recuperación de PIN (futuro; dejar el modelo preparado).
- Móvil, web, macOS.
- Telemetría, analítica, crash reporting, publicidad.

## Invariantes que no se pueden romper

1. **Local-first y privacidad por defecto:** ninguna petición de red sin acción explícita del usuario. Las vistas previas de enlaces y la comprobación de actualizaciones son opt-in.
2. **Nunca escribir en claro:** contenido de notas, adjuntos, miniaturas, índices de notas bloqueadas, PINs ni claves no deben aparecer en logs, temporales, crashes ni telemetría.
3. **Criptografía centralizada:** todo PIN, clave, KDF y AEAD vive en `src-tauri/src/security/`. No implementes criptografía ad hoc ni cambies parámetros sin ADR y tests.
4. **Persistencia centralizada:** todas las escrituras pasan por la capa `repository`. No SQL suelto en comandos Tauri ni en componentes.
5. **Migraciones inmutables:** una migración aplicada no se edita; se añade una nueva.
6. **Notas bloqueadas:** no se indexan en FTS5 en disco. El índice en memoria, si existe, se borra al bloquear.
7. **Assets:** no incluir SF Pro, SF Symbols, iconos, capturas ni trademarks de Apple. Usar Inter/system-ui y Lucide/Tabler.
8. **Multiplataforma:** rutas con `PathBuf`, nunca separadores hardcodeados; nada de asumir Bash, `chmod` ni rutas POSIX en Windows.
9. **Datos del usuario:** nada se borra definitivamente sin confirmación; primero papelera. Los exports/backups no se generan en claro por defecto.
10. **Dependencias:** nada de telemetría, analytics, trackers ni SDKs de terceros que recolecten datos. Justifica cualquier dependencia nueva.

## Convenciones de código

### Rust

- Errores con `thiserror`; `anyhow` solo en binarios/scripts, nunca en APIs públicas.
- Nada de `unwrap()`/`expect()` en rutas de producción; usa `?` y errores tipados.
- Comandos Tauri finos: validan entrada, llaman a servicios/repositorios y devuelven DTOs.
- Operaciones bloqueantes de SQLite/cripto/media fuera del runtime async (`spawn_blocking`).
- `unsafe` prohibido salvo justificación documentada y revisión.
- Secretos con `secrecy`/`zeroize`; no derives `Debug` de structs con claves.
- Tests unitarios junto al módulo; integración en `src-tauri/tests/`.

### TypeScript / React

- `strict: true`; prohibido `any` implícito o explícito sin justificación.
- Componentes funcionales pequeños; lógica de datos fuera de la UI.
- TipTap: guardar JSON versionado, no HTML crudo. Sanitizar cualquier HTML que entre o salga.
- Accesibilidad obligatoria: foco visible, navegación por teclado, labels ARIA, contraste AA.
- Estilos con tokens CSS; no colores mágicos dispersos.

## UI

- Sigue `docs/UI-SPEC.md`. Es un clon visual, no una copia de assets.
- Tres columnas: sidebar, lista de notas, editor.
- Tipografía del sistema; en macOS puede usar SF si está instalada, pero **no se distribuye**.
- Modo claro/oscuro y `prefers-reduced-motion`.
- Atajos principales: `Ctrl/Cmd+N` nueva nota, `Ctrl/Cmd+Shift+N` nueva carpeta, `Ctrl/Cmd+F` buscar, `Ctrl/Cmd+B/I/U` formato, `Ctrl/Cmd+Shift+L` bloquear nota.

## Gotchas de plataforma

- **Windows:** WebView2; rutas con espacios y Unicode; Credential Manager para el llavero; antivirus puede ralentizar la primera escritura.
- **Linux:** WebKitGTK y códecs de vídeo variables (H.264 puede no reproducirse). Fallback: abrir en reproductor externo. El llavero depende de Secret Service (GNOME Keyring/KWallet); si no existe, exigir PIN de app.
- **Fuentes:** Inter/Segoe UI/system-ui; no asumir SF Pro.
- **Vídeo:** no prometer reproducción universal; documentar limitaciones y probar en Fedora y Windows.
- **Tauri capabilities:** permisos mínimos; no habilitar shell/fs global sin necesidad.

## Flujo de trabajo para Claude

1. Lee `docs/SPEC.md`, `docs/ARCHITECTURE.md` y el ADR relacionado antes de implementar.
2. Propón un plan corto y divide en cambios verticales pequeños.
3. Para seguridad, datos y migraciones: test primero.
4. Implementa, ejecuta `just verify` (o equivalentes) y corrige.
5. Revisa seguridad si tocaste cifrado, PIN, adjuntos, red o SQL.
6. Actualiza `CHANGELOG.md`, `docs/ROADMAP.md` y la documentación afectada.
7. No hagas refactors masivos no pedidos; no cambies de stack sin ADR.

## Definición de “terminado”

- `cargo fmt --check`, `clippy -D warnings`, tests Rust y frontend en verde.
- Build de producción correcto en la plataforma tocada.
- QA manual del flujo afectado (crear/editar/adjuntar/bloquear/buscar).
- Sin secretos, datos personales ni artefactos generados en el diff.
- Documentación y CHANGELOG actualizados.
- Si el cambio afecta seguridad: revisión específica y tests de PIN/cifrado.

## Documentación de referencia

- `docs/SPEC.md` — alcance y criterios de aceptación.
- `docs/ARCHITECTURE.md` — módulos y flujos.
- `docs/DATA-MODEL.md` — esquema y migraciones.
- `docs/UI-SPEC.md` — diseño visual e interacción.
- `docs/SECURITY.md` — modelo de amenazas, claves y PIN.
- `docs/SETTINGS.md` — ajustes y valores por defecto.
- `docs/TESTING.md` — estrategia de pruebas.
- `docs/RELEASE.md` — empaquetado y firma.
- `docs/ROADMAP.md` — fases y futuro.
- `docs/adr/` — decisiones arquitectónicas.

## Siguiente paso

Scaffold del proyecto Tauri 2 + React/TS, configuración de SQLite/SQLCipher y primer test de creación/lectura de notas. Antes de programar, confirma que `docs/SPEC.md` y `docs/DATA-MODEL.md` siguen vigentes.
