# Especificación del producto — Notas

- **Versión:** 0.1 (v1)
- **Estado:** borrador aprobado para Fase 0
- **Plataformas:** Windows 10/11 y Linux (Fedora/Ubuntu)
- **Modelo:** local-first, sin cuentas ni nube

## 1. Resumen

Notas es una aplicación de escritorio para tomar y organizar notas con una experiencia inspirada en Apple Notes. Todo se guarda localmente y cifrado en reposo. El usuario controla si quiere PIN para la app, para notas concretas, para ambos o para ninguno.

## 2. Objetivos

1. Escribir notas con formato enriquecido sin fricción.
2. Organizar con carpetas, etiquetas, búsqueda y notas fijadas.
3. Adjuntar imágenes, audio, vídeo, PDFs y otros archivos.
4. Grabar audio y reproducir audio/vídeo dentro de la app.
5. Proteger el contenido con cifrado y PIN flexible.
6. Ofrecer una UI limpia y familiar, similar a Apple Notes.
7. Ser open source, sin telemetría ni dependencias de nube.

## 3. No objetivos de la v1

- Sincronización entre dispositivos.
- Importación de Apple Notes.
- Recuperación de PIN.
- Colaboración o uso multiusuario.
- Versión web, móvil o macOS.
- Telemetría, analítica, crash reporting, publicidad o cuentas.
- OCR, transcripción automática o escaneo de documentos (futuro).

## 4. Personas

- **Usuario personal:** escribe notas, listas, ideas y guarda fotos/audio. Quiere privacidad y rapidez.
- **Estudiante/profesional:** organiza apuntes en carpetas, busca, adjunta PDFs y graba clases.
- **Usuario técnico:** valora open source, cifrado, ausencia de nube y control de sus datos.

## 5. Principios de producto

- **Local-first:** la app funciona sin conexión; los datos son del usuario.
- **Privacidad por defecto:** nada de red, telemetría ni cuentas.
- **Seguridad sin fricción:** el cifrado es transparente; el PIN es opcional.
- **Claridad:** la UI no compite con el contenido.
- **Recuperable:** nada se borra sin confirmación; papelera antes de borrado definitivo.
- **Multiplataforma real:** Windows y Linux con comportamiento consistente.

## 6. Alcance funcional v1

### P0 — imprescindible

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| FR-001 | Crear, editar y eliminar notas | Autosave; borrado a papelera; restaurar y borrar definitivamente con confirmación. |
| FR-002 | Editor rico | Títulos, negrita, cursiva, subrayado, tachado, listas, checklists, tablas, citas y código. |
| FR-003 | Carpetas | Crear, renombrar, mover, anidar y eliminar; “Todas las notas”. |
| FR-004 | Búsqueda | Buscar por título y cuerpo en notas no bloqueadas; resultados < 100 ms para 10k notas. |
| FR-005 | Imágenes | Adjuntar, pegar, arrastrar, ver y eliminar; miniaturas. |
| FR-006 | Audio | Grabar, reproducir, pausar, borrar; duración y waveform básica. |
| FR-007 | Vídeo | Adjuntar y reproducir; fallback a reproductor externo si el códec no está disponible. |
| FR-008 | Adjuntos | PDFs y archivos; abrir con app externa; tamaño máximo configurable. |
| FR-009 | Enlaces | Insertar y abrir; vista previa opt-in y desactivada por defecto. |
| FR-010 | Cifrado | BD y adjuntos cifrados en reposo; claves nunca en claro. |
| FR-011 | PIN de app | Opcional; bloqueo al inicio/auto-bloqueo; cambio y eliminación con PIN actual. |
| FR-012 | PIN de notas | Opcional; notas bloqueadas requieren PIN para ver contenido. |
| FR-013 | Combinaciones de PIN | Solo app, solo notas, mismo PIN, PINs distintos o ninguno. |
| FR-014 | Ajustes | Tema, tipografía, bandeja, arranque, privacidad y seguridad. |
| FR-015 | UI tipo Apple Notes | Tres columnas, sidebar, lista y editor; claro/oscuro; accesible. |

### P1 — deseable en v1

| ID | Requisito | Criterio |
|---|---|---|
| FR-016 | Etiquetas | Crear, asignar y filtrar; una nota puede tener varias. |
| FR-017 | Notas fijadas | Fijar/desfijar; aparecen arriba en la lista. |
| FR-018 | Papelera | Ver, restaurar y vaciar con confirmación. |
| FR-019 | Tipografías | Tamaño y familia limitada a opciones seguras del sistema. |
| FR-020 | Atajos | Nuevos, buscar, formato, bloquear, navegar. |
| FR-021 | Bandeja | Cerrar a bandeja, arrancar minimizado, autostart opcional. |
| FR-022 | Bloqueo automático | Por inactividad, suspensión, bloqueo de pantalla y ocultar. |

## 7. Flujos principales

### 7.1 Primera ejecución

1. La app crea la BD cifrada y una clave maestra.
2. Si hay llavero disponible, guarda la clave allí; si no, pide crear PIN de app.
3. Ofrece (opcional) activar PIN de notas y elegir si es el mismo.
4. Muestra una nota de bienvenida no cifrada con instrucciones.

### 7.2 Crear y editar

1. `Ctrl/Cmd+N` crea una nota en la carpeta seleccionada.
2. El foco va al título; el cuerpo es TipTap.
3. Autosave con debounce de 500 ms; indicador discreto.
4. Si la nota está bloqueada, se pide PIN antes de mostrar contenido.

### 7.3 Adjuntar multimedia

1. Botón, drag & drop o pegar.
2. Se valida tipo/tamaño, se cifra y se guarda.
3. Se genera miniatura (imagen/vídeo) o waveform (audio).
4. Se inserta un chip/player en el editor.

### 7.4 Bloquear una nota

1. Menú contextual → “Bloquear nota”.
2. Si no hay PIN de notas, se configura en ese momento.
3. La nota se cifra con NotesKey; se elimina de FTS5.
4. En la lista se muestra como bloqueada; el título puede ocultarse según ajuste.

### 7.5 Bloqueo de app

1. Al iniciar o tras auto-bloqueo, se pide PIN de app.
2. Se derivan claves y se descifra la BD.
3. Al bloquear, se limpian claves, índice en memoria y estado sensible.

## 8. Requisitos no funcionales

- **Rendimiento:** arranque < 2 s en SSD; búsqueda < 100 ms/10k notas; autosave < 50 ms; memoria < 300 MB en uso normal.
- **Seguridad:** cifrado en reposo; sin secretos en logs; PIN con Argon2id; AEAD con nonces únicos.
- **Privacidad:** cero red por defecto; opt-in explícito para previews/updates.
- **Accesibilidad:** WCAG 2.2 AA básico; teclado completo; contraste; reduced motion.
- **Compatibilidad:** Windows 10/11 y Fedora/Ubuntu actuales; WebView2/WebKitGTK.
- **Mantenibilidad:** Rust idiomático, TS strict, tests, docs y ADRs.
- **Empaquetado:** MSI/NSIS, AppImage/deb/rpm; releases firmadas y checksums.

## 9. Criterios de aceptación de la v1

- Se puede crear, editar, buscar, adjuntar y borrar sin pérdida de datos.
- Las notas bloqueadas no aparecen en claro en disco, logs ni FTS5.
- Las cinco combinaciones de PIN funcionan y están cubiertas por tests.
- Audio se graba y reproduce; vídeo se reproduce o se abre externamente.
- La UI es usable con teclado y en modo claro/oscuro.
- Build reproducible en Windows y Linux según `docs/RELEASE.md`.
- `cargo audit`/`npm audit` sin vulnerabilidades críticas o altas sin justificar.

## 10. Supuestos y dependencias

- El usuario tiene un llavero del sistema o acepta PIN de app.
- Windows 11 incluye WebView2; Windows 10 puede requerir instalarlo.
- Linux tiene WebKitGTK y códecs variables; el fallback externo es aceptable.
- No hay sincronización: la copia de seguridad es responsabilidad del usuario (futuro export cifrado).

## 11. Riesgos de producto

- Complejidad del editor rico y de la fidelidad visual.
- Códecs de vídeo en Linux.
- Pérdida de datos si se olvida el PIN (sin recuperación en v1).
- Expectativa de “igual que Apple Notes” en funciones que dependen de Apple.
- Consumo de tokens/cuota al construir con modelos gratuitos.

## 12. Futuro

- Importación de Apple Notes (HTML + adjuntos).
- Recuperación de PIN con clave de recuperación.
- Export/backup cifrado.
- Sincronización opcional (WebDAV/S3/CRDT).
- OCR, transcripción y escaneo.
- Colaboración.
