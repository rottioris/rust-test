# Release — Notas

## 1. Versionado

- SemVer: `MAJOR.MINOR.PATCH`.
- Pre-1.0: cambios incompatibles pueden subir `MINOR`.
- Cada release actualiza `CHANGELOG.md` y el tag `vX.Y.Z`.

## 2. Requisitos

- Rust stable con `rustfmt` y `clippy`.
- Node 22+ y npm.
- Dependencias de Tauri/WebKitGTK en Linux; Build Tools/WebView2 en Windows.
- `cargo audit`, `npm audit`, `cargo deny` (recomendado).

## 3. Build local

```bash
npm ci
just verify
npm run tauri build
```

Artefactos esperados:

- **Windows:** `.msi` (WiX) y/o `.exe` (NSIS).
- **Linux:** `.AppImage`, `.deb`, `.rpm`.

## 4. CI de release

Matriz:

- `windows-latest`
- `ubuntu-22.04` o `ubuntu-24.04`

Pasos:

1. Checkout y cache.
2. Instalar Rust/Node/dependencias.
3. `cargo fmt --check`, `clippy`, tests, frontend tests.
4. `cargo audit` / `npm audit`.
5. `npm run tauri build`.
6. Firmar artefactos.
7. Generar `SHA256SUMS`.
8. Publicar en GitHub Releases.

## 5. Firma

- **Windows:** certificado de code signing; firmar `.exe`/`.msi`; timestamp.
- **Linux:** firmar AppImage/checksums con GPG; publicar clave pública.
- Si no hay certificado, indicar claramente que el binario no está firmado.
- Nunca publicar claves privadas en el repo ni en CI logs.

## 6. Checksums y verificación

```bash
sha256sum -c SHA256SUMS
```

Publicar `SHA256SUMS` y firma `.asc` si hay GPG.

## 7. Contenido de una release

- Notas de versión: novedades, correcciones, breaking changes.
- Requisitos de sistema.
- Limitaciones conocidas (códecs, llavero, PIN sin recuperación).
- Instrucciones de instalación/desinstalación.
- Enlaces a `PRIVACY.md` y `SECURITY.md`.

## 8. Actualizaciones

- Comprobación manual u opt-in; nunca silenciosa.
- No descargar/ejecutar sin consentimiento.
- Verificar firma/checksum antes de instalar.
- Si se implementa updater, documentar red y privacidad.

## 9. Reproducibilidad

- Lockfiles comprometidos.
- Versiones de toolchain fijadas (`rust-toolchain.toml`).
- Evitar rutas/fechas absolutas en el binario cuando sea posible.
- Documentar diferencias entre builds; objetivo: builds reproducibles verificables.

## 10. Rollback

- Mantener la release anterior disponible.
- Si un release rompe datos, no forzar migración irreversible; ofrecer backup previo.
- Comunicar incidente y fix.

## 11. Seguridad del release

- Revisar dependencias nuevas.
- Revisar permisos de CI (mínimo).
- Proteger tags y rama principal.
- Requerir revisión para cambios en `security/`, migraciones y CI.
- Publicar advisories si hay vulnerabilidad.

## 12. Post-release

- Smoke test en Windows y Linux.
- Verificar descarga, checksum y arranque.
- Actualizar `CHANGELOG.md` y `docs/ROADMAP.md`.
- Archivar artefactos y logs de build (sin secretos).
