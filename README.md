# Notas

Aplicación de notas local-first para **Windows y Linux**, escrita en **Rust** con **Tauri 2**, inspirada en la experiencia de Apple Notes. Sin cuentas, sin nube, sin telemetría.

> **Estado:** Fase 0 — documentación y base del repositorio. El código de la aplicación todavía no está implementado. Este repositorio define el alcance, la arquitectura y las reglas para que Claude Code (u otro agente) construya la app.

## Qué incluye la v1

- Notas con texto enriquecido: títulos, negrita, cursiva, subrayado, tachado, listas, checklists, tablas, citas y código.
- Carpetas, etiquetas, notas fijadas, papelera y búsqueda.
- Imágenes, vídeos, PDFs y adjuntos.
- Grabación y reproducción de audio; reproducción de vídeo.
- Enlaces con vista previa opcional (desactivada por defecto).
- Tipografías y tamaños configurables.
- Cifrado en reposo con SQLCipher y cifrado de adjuntos.
- PIN opcional para la app y/o para notas individuales.
- Auto-bloqueo, bandeja del sistema y arranque configurables.
- Interfaz inspirada en Apple Notes, con assets libres.

## Fuera de la v1

- Sincronización entre dispositivos.
- Importación de Apple Notes.
- Recuperación de PIN.
- Colaboración, cuentas o nube.
- macOS, móvil o web.
- Telemetría, analítica o publicidad.

## Stack

- **Tauri 2** para la app de escritorio.
- **Rust** (edition 2024) para backend, persistencia, cifrado y multimedia.
- **React 19 + TypeScript + Vite** para la interfaz.
- **TipTap 3 / ProseMirror** para el editor rico.
- **SQLite + SQLCipher + FTS5** para datos y búsqueda.
- **Argon2id + XChaCha20-Poly1305** para PINs y cifrado de adjuntos.
- **cpal/rodio** para audio; HTML5 video con fallback externo.

## Requisitos de desarrollo

- Rust stable (edition 2024; recomendado 1.85+).
- Node.js 22+ y npm.
- `just` (opcional, recomendado).
- Linux: dependencias de Tauri/WebKitGTK de tu distro (Fedora: `webkit2gtk4.1-devel`, `gtk3-devel`, `libappindicator-gtk3-devel`, `librsvg2-devel`, `openssl-devel`; Ubuntu: `libwebkit2gtk-4.1-dev`, `build-essential`, `libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`).
- Windows: WebView2 (incluido en Windows 11) y Build Tools de Visual Studio con C++.

## Arranque rápido (cuando exista el scaffold)

```bash
npm install
npm run tauri dev
```

Comandos previstos:

```bash
just dev       # desarrollo
just test      # tests
just lint      # linters
just verify    # verificación completa
just build     # build de producción
```

## Privacidad

- Sin telemetría, analítica, cuentas ni nube.
- Sin red por defecto. Las vistas previas de enlaces y la comprobación de actualizaciones son opt-in.
- Datos y claves se quedan en el equipo.
- Ver [`PRIVACY.md`](PRIVACY.md) y [`docs/SECURITY.md`](docs/SECURITY.md).

## Documentación

| Documento | Contenido |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Guía operativa para Claude Code |
| [`docs/SPEC.md`](docs/SPEC.md) | Alcance, casos de uso y criterios de aceptación |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Arquitectura y flujos |
| [`docs/DATA-MODEL.md`](docs/DATA-MODEL.md) | Esquema de datos y migraciones |
| [`docs/UI-SPEC.md`](docs/UI-SPEC.md) | Diseño visual e interacción |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Modelo de amenazas, claves y PIN |
| [`docs/SETTINGS.md`](docs/SETTINGS.md) | Ajustes y valores por defecto |
| [`docs/TESTING.md`](docs/TESTING.md) | Estrategia de pruebas |
| [`docs/RELEASE.md`](docs/RELEASE.md) | Empaquetado y distribución |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Fases y futuro |
| [`docs/adr/`](docs/adr/) | Decisiones de arquitectura |

## Estructura

```text
src/                 Frontend React/TS
src-tauri/           Backend Rust
docs/                Especificaciones
.claude/             Configuración de Claude Code
fixtures/            Datos de prueba sin información personal
scripts/             Utilidades de desarrollo
.github/workflows/   CI
```

## Contribuir

Lee [`CONTRIBUTING.md`](CONTRIBUTING.md). Para vulnerabilidades, sigue [`SECURITY.md`](SECURITY.md); no abras issues públicos con detalles sensibles.

## Licencia

Dual **MIT / Apache-2.0**. Ver [`LICENSE`](LICENSE), [`LICENSE-MIT`](LICENSE-MIT) y [`LICENSE-APACHE`](LICENSE-APACHE).
