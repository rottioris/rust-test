# ADR 0002 — Jerarquía MasterKey/NotesKey y PIN flexible

- **Estado:** aceptado
- **Fecha:** 2026-12-16

## Contexto

El usuario debe poder elegir:

- Sin PIN.
- PIN solo para la app.
- PIN solo para notas bloqueadas.
- Mismo PIN para app y notas.
- PIN distinto para app y notas.

Además, la BD y los adjuntos deben estar cifrados en reposo, y las notas bloqueadas deben seguir protegidas incluso si la app está desbloqueada.

## Decisión

- **MasterKey** aleatoria de 32 bytes cifra la BD con SQLCipher.
- **NotesKey** aleatoria de 32 bytes cifra notas bloqueadas y sus adjuntos con XChaCha20-Poly1305.
- El PIN de app deriva `KEK_app` con Argon2id y envuelve MasterKey.
- El PIN de notas deriva `KEK_notas` con Argon2id (salt y contexto distintos) y envuelve NotesKey.
- Sin PIN de app: MasterKey en el llavero del sistema; si no hay llavero, se exige PIN.
- Cada adjunto usa una `file_key` aleatoria, envuelta con MasterKey o NotesKey.
- Cambiar un PIN solo reenvuelve la clave correspondiente; no recifra todo.
- Quitar el PIN de notas descifra y recifra las notas bloqueadas con MasterKey.

## Alternativas consideradas

1. **Cifrar solo con el llavero del sistema:** simple, pero sin PIN no hay protección si el atacante accede a la sesión. No cumple el requisito de PIN flexible.
2. **Una sola clave para todo:** más simple, pero no permite PIN de notas independiente ni protección adicional de notas bloqueadas.
3. **Cifrado por nota con claves derivadas del PIN:** potente, pero complica búsqueda, adjuntos y cambios de PIN; mayor riesgo de errores.
4. **Doble PIN con la misma clave:** inseguro; se separan sales/contextos.

## Consecuencias

- Modelo de datos con `security_meta` y campos envueltos.
- Tests obligatorios para las cinco combinaciones.
- Sin recuperación en v1: perder el PIN implica perder datos; se reservan campos `recovery_*`.
- La búsqueda de notas bloqueadas no puede usar FTS5 en disco; se usa índice en memoria.
- Complejidad de UX manejable con una pantalla de seguridad clara.
