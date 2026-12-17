# Roadmap — Notas

## Fase 0 — Documentación y base (actual)

- [x] Especificación, arquitectura y modelo de datos.
- [x] UI, seguridad, ajustes, testing y release.
- [x] `CLAUDE.md`, configuración de Claude Code, agentes y skills.
- [x] Licencia, privacidad, seguridad y contribución.
- [ ] Scaffold Tauri 2 + React/TS.
- [ ] CI real y primer build.

## Fase 1 — Núcleo

- [ ] SQLite/SQLCipher, migraciones y repositorios.
- [ ] CRUD de notas y carpetas.
- [ ] Editor TipTap con formato, checklists, tablas y código.
- [ ] Autosave y papelera.
- [ ] Búsqueda FTS5.
- [ ] Imágenes y enlaces.
- [ ] UI de tres columnas y modo claro/oscuro.

**Salida:** se puede escribir, organizar y buscar notas con imágenes.

## Fase 2 — Multimedia

- [ ] Grabación de audio (cpal) y reproducción.
- [ ] Waveform y metadatos.
- [ ] Vídeo: adjuntar, reproducir, fallback externo.
- [ ] PDFs y adjuntos genéricos.
- [ ] Drag & drop, miniaturas, límites de tamaño.
- [ ] Cifrado de adjuntos y streaming.

**Salida:** notas con audio grabado, vídeo y archivos.

## Fase 3 — Seguridad y PIN

- [ ] Jerarquía MasterKey/NotesKey.
- [ ] SQLCipher y cifrado de adjuntos.
- [ ] PIN de app, PIN de notas, mismo/distinto.
- [ ] Auto-bloqueo, backoff, eventos.
- [ ] Notas bloqueadas fuera de FTS5.
- [ ] Tests de las cinco combinaciones.
- [ ] Campos de recuperación (sin UI).

**Salida:** cifrado completo y PIN flexible probado.

## Fase 4 — UI y ajustes

- [ ] Pulido visual tipo Apple Notes.
- [ ] Bandeja, arranque, autostart.
- [ ] Ajustes de privacidad y seguridad.
- [ ] Accesibilidad y atajos.
- [ ] Matriz Windows/Fedora.

**Salida:** experiencia diaria cómoda y accesible.

## Fase 5 — Release

- [ ] Empaquetado MSI/NSIS, AppImage/deb/rpm.
- [ ] Firma y checksums.
- [ ] CI de release y smoke tests.
- [ ] Documentación de instalación/desinstalación.
- [ ] Primera release 0.1.0.

## Futuro

### Importación de Apple Notes

- Exportar desde macOS a HTML + adjuntos (herramienta externa o export nativo).
- Parsear carpetas, notas, checklists, tablas, fechas y adjuntos.
- Informe de importación con errores/duplicados.
- Fixtures sintéticos; no parsear `NoteStore.sqlite` en v1.

### Recuperación de PIN

- Clave de recuperación de alta entropía.
- Envolver MasterKey/NotesKey.
- UI de configuración y restauración.
- Tests de recuperación y de pérdida total.

### Export/backup cifrado

- Export de BD + adjuntos cifrado con passphrase.
- Restauración verificada.
- Sin export en claro por defecto.

### Sincronización opcional

- WebDAV/S3 o servidor propio.
- CRDT (`automerge`/`yrs`) o last-write-wins con resolución de conflictos.
- Cifrado extremo a extremo; el servidor no ve contenido.
- Opt-in, sin cuentas obligatorias.

### Otros

- OCR y escaneo de documentos.
- Transcripción de audio con Whisper local.
- Colaboración.
- Versión móvil/web (fuera de alcance actual).

## No previsto

- iCloud oficial (sin API pública de Notes).
- Apple Pencil en Windows/Linux.
- Telemetría, analítica o publicidad.
- Cuentas obligatorias o nube propietaria.
