---
description: Revisión de seguridad de los cambios actuales
allowed-tools: Read, Grep, Glob, Bash(git diff:*), Bash(git status:*), Bash(cargo:*)
---

Revisa los cambios actuales desde el punto de vista de seguridad. No modifiques código; solo informa.

Comprueba:

- Cifrado: SQLCipher, jerarquía MasterKey/NotesKey, Argon2id, nonces, AAD, zeroización.
- PIN: combinaciones app/notas, mismo/distinto PIN, cambios, bloqueo, reintentos, recuperación futura.
- Fugas: contenido de notas, adjuntos, títulos, rutas, claves o PINs en logs, temporales, errores o crash reports.
- Búsqueda: notas bloqueadas fuera de FTS5 en disco; índice en memoria borrado al bloquear.
- Adjuntos: cifrado, path traversal, nombres maliciosos, enlaces simbólicos, streaming y temporales.
- Red: ninguna petición por defecto; vistas previas y updates opt-in.
- SQL: consultas parametrizadas, migraciones inmutables, transacciones.
- Editor: XSS por HTML/pegado, sanitización, protocolos de archivo.
- Dependencias: nuevas crates/npm sospechosas, telemetría o red no justificada.
- Permisos Tauri: capabilities mínimas, sin shell/fs global innecesario.

Salida:

- Hallazgos por severidad (crítico/alto/medio/bajo) con `archivo:línea` y evidencia.
- Si no hay hallazgos, dilo y enumera qué comprobaste.
- No inventes vulnerabilidades; si algo no se puede verificar, indícalo.
