# ADR 0003 — Búsqueda FTS5 con cifrado

- **Estado:** aceptado
- **Fecha:** 2026-12-16

## Contexto

La app necesita búsqueda rápida por título y cuerpo. La BD está cifrada con SQLCipher. Las notas bloqueadas tienen una capa adicional de cifrado y no deben filtrar contenido a índices en disco.

## Decisión

- Usar **FTS5 dentro de la misma BD SQLCipher** para notas no bloqueadas.
- Extraer `body_text` del JSON de TipTap al guardar y mantener `notes_fts`.
- **No indexar** notas bloqueadas en `notes_fts`; al bloquear, borrar su fila.
- Opción de mostrar u ocultar el título de notas bloqueadas; por defecto oculto.
- Tras desbloquear el PIN de notas, se puede construir un **índice FTS5 en memoria** para buscar dentro de notas bloqueadas durante la sesión; se destruye al bloquear.
- Si el usuario quita el bloqueo, se descifra y se vuelve a indexar en disco.

## Alternativas consideradas

1. **Índice en claro fuera de SQLCipher:** rápido, pero filtra contenido. Descartado.
2. **Cifrar cada nota y mantener un índice separado cifrado:** posible, pero complica claves y actualizaciones; el índice en memoria cubre la v1.
3. **Buscar solo títulos:** simple, pero mala experiencia. Se ofrece como fallback para notas bloqueadas.
4. **Búsqueda lineal descifrando todo:** costosa con muchas notas; no escala.

## Consecuencias

- La búsqueda normal es rápida y no requiere descifrar nota por nota.
- Las notas bloqueadas no son buscables por cuerpo hasta desbloquear.
- Hay que mantener `notes_fts` sincronizado en cada operación (transacción).
- Tests: una nota bloqueada no debe aparecer en FTS5 tras bloquear; el índice en memoria se limpia.
