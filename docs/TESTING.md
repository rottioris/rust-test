# Testing — Notas

La seguridad y la integridad de datos se prueban antes que la UI. Ningún test usa notas personales reales.

## 1. Pirámide

```text
        E2E (Playwright/tauri-driver)
      Integración (Rust + BD temporal)
    Unitarios (Rust, React, utilidades)
```

## 2. Tests unitarios Rust

### Criptografía

- Argon2id: parámetros, salt, versión, determinismo.
- Envolver/desenvolver MasterKey y NotesKey.
- XChaCha20-Poly1305: cifrar/descifrar, nonce único, tamper, AAD incorrecto.
- Zeroize: las claves se limpian al bloquear (cuando sea verificable).
- PIN correcto/incorrecto; mismo PIN con sales distintas.

### Persistencia

- Migraciones desde cero y desde la versión anterior.
- Repositorios: CRUD de notas, carpetas, tags, adjuntos, ajustes.
- FTS5: insertar/actualizar/borrar; búsqueda con acentos y Unicode.
- Notas bloqueadas: no aparecen en FTS5.
- Soft delete, papelera, restauración.
- Integridad referencial y transacciones.

### Adjuntos

- Detección de MIME, límites de tamaño, nombres peligrosos.
- Cifrado/descifrado de archivos y miniaturas.
- Path traversal (`..`, separadores, enlaces simbólicos).
- Deduplicación por SHA-256 sin perder referencias.

### Ajustes

- Validación de esquema, defaults, valores inválidos.
- Cambios de seguridad requieren PIN.

## 3. Tests de integración

- BD SQLCipher temporal con clave de prueba.
- Abrir/cerrar, WAL, foreign keys, busy timeout.
- Flujo completo: crear nota → editar → adjuntar → buscar → bloquear → desbloquear → borrar.
- Las cinco combinaciones de PIN.
- Auto-bloqueo y limpieza de claves.
- Reinicio de app: persistencia y bloqueo correcto.
- Migración con datos existentes.

## 4. Tests frontend

- Vitest + Testing Library.
- Componentes: sidebar, lista, editor, diálogos, ajustes.
- Serialización TipTap: JSON ↔ texto; schema version.
- Estados: vacío, cargando, error, nota bloqueada.
- Accesibilidad: roles, labels, foco, teclado.
- Tokens/temas: claro/oscuro.

## 5. E2E

Opciones:

- **Playwright** contra el build web (sin Tauri) para UI y editor.
- **tauri-driver + WebdriverIO** para flujos reales de escritorio en Linux/Windows.

Flujos mínimos:

1. Primera ejecución y creación de nota.
2. Editar formato, checklist y tabla.
3. Adjuntar imagen, audio y vídeo; reproducir.
4. Buscar y abrir resultado.
5. Bloquear/desbloquear nota con PIN.
6. Activar/desactivar PIN de app.
7. Cambiar PIN (mismo/distinto).
8. Papelera y restauración.
9. Ajustes de bandeja/arranque (smoke).

## 6. Tests de seguridad

- Escanear `notas.db`, adjuntos, logs y temporales buscando texto conocido de una nota de prueba: no debe aparecer.
- Nota bloqueada no está en `notes_fts`.
- PIN incorrecto no revela si existe; backoff funciona.
- Tamper de ciphertext → error, no dato vacío.
- AAD incorrecto → error.
- Adjunto con nombre `../../evil` → rechazado.
- HTML malicioso pegado en el editor → sanitizado.
- Dependencias: `cargo audit`, `npm audit`.
- Logs sin claves/contenido.

## 7. Matriz de plataformas

| Plataforma | Versión | Estado |
|---|---|---|
| Windows 11 | WebView2 actual | Obligatorio |
| Windows 10 | WebView2 instalado | Obligatorio |
| Fedora | Última estable, WebKitGTK | Obligatorio |
| Ubuntu | LTS, WebKitGTK | Recomendado |

Probar en cada una:

- Arranque, crear/editar, adjuntar, reproducir audio.
- Vídeo: H.264/VP9/WebM; documentar fallback.
- Llavero/Secret Service.
- Bandeja, autostart, rutas Unicode.
- Escalado 100/125/150 %.

## 8. Rendimiento

| Métrica | Objetivo |
|---|---|
| Arranque en frío | < 2 s |
| Búsqueda 10k notas | < 100 ms |
| Autosave | < 50 ms |
| Abrir nota | < 100 ms |
| Memoria en uso normal | < 300 MB |
| Adjuntar 50 MB | < 2 s (SSD) |

Medir con datos sintéticos; no usar notas reales.

## 9. Accesibilidad

- axe-core en componentes principales.
- Navegación completa por teclado.
- Contraste AA.
- `prefers-reduced-motion`.
- Zoom 200 % sin pérdida de función.

## 10. Fixtures

`fixtures/` contiene datos sintéticos:

- Notas con formato, tablas, checklists y Unicode (acentos, emoji, RTL).
- Imágenes pequeñas generadas.
- Audio WAV corto de prueba.
- Vídeo WebM corto.
- PDF mínimo.
- Nombres de archivo peligrosos y MIME falsos.

Nunca incluir notas personales, capturas reales ni claves.

## 11. CI

- `cargo fmt --check`.
- `cargo clippy -D warnings`.
- `cargo test`.
- `npm run test -- --run`.
- `npm run lint`.
- `cargo audit` / `npm audit`.
- Build condicional cuando exista scaffold.
- Matriz Linux/Windows en release.

## 12. QA manual (checklist)

- [ ] Primera ejecución sin llavero: exige PIN.
- [ ] Crear/editar/borrar/restaurar nota.
- [ ] Cambiar carpeta, etiqueta, fijar.
- [ ] Adjuntar imagen, audio, vídeo, PDF.
- [ ] Grabar audio y reproducirlo.
- [ ] Vídeo: reproducir o abrir externo.
- [ ] Buscar con acentos/emoji.
- [ ] Bloquear nota y comprobar que no se ve el contenido.
- [ ] Reiniciar app: sigue bloqueada.
- [ ] Cambiar PIN de app y de notas.
- [ ] Auto-bloqueo por inactividad.
- [ ] Modo claro/oscuro y zoom.
- [ ] Teclado: atajos y navegación.
- [ ] Cerrar a bandeja/autostart.
- [ ] Logs sin datos sensibles.
