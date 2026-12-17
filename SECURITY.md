# Security policy

## Versiones soportadas

El proyecto está en pre-1.0. Solo la última versión publicada recibe correcciones de seguridad.

| Versión | Soporte |
|---|---|
| `main` / última release | ✅ |
| Versiones anteriores | ❌ |

## Cómo reportar una vulnerabilidad

**No abras un issue público con detalles explotables.**

Usa **GitHub Security Advisories → “Report a vulnerability”** en el repositorio. Si el repositorio aún no está publicado, contacta al mantenedor por el canal privado que se indique en la release.

Incluye, si es posible:

- Versión y plataforma (Windows/Linux, distribución).
- Descripción del impacto y del modelo de amenaza.
- Pasos para reproducir, con datos ficticios.
- Prueba de concepto mínima.
- Si afecta a cifrado, PIN, adjuntos, búsqueda, importación o actualizaciones.

No incluyas notas personales reales, PINs, claves ni datos de terceros.

## Alcance

Se consideran vulnerabilidades:

- Exposición de notas, adjuntos o metadatos en claro (disco, logs, temporales, crashes).
- Fallos en la jerarquía de claves, PIN, KDF, AEAD o bloqueo.
- Bypass del auto-bloqueo o del PIN de notas.
- Ejecución de código, path traversal o XSS en el editor/adjuntos.
- Inyección SQL o corrupción de datos.
- Dependencias maliciosas o con vulnerabilidades graves.
- Debilidades en el proceso de build/release o en la firma.

Quedan fuera de alcance, salvo que permitan algo de lo anterior:

- Ataques que requieren root/admin o malware con control total del equipo.
- Ingeniería social.
- Denegación de servicio local.
- Falta de protección frente a capturas de pantalla o cámaras.
- Limitaciones documentadas de códecs de vídeo.

## Respuesta

- Acuse de recibo: mejor esfuerzo, normalmente en 72 horas.
- Evaluación y plan: según gravedad.
- Divulgación coordinada: se acordará una fecha; se acreditará al reportero si lo desea.
- No hay bug bounty.

## Safe harbor

Si actúas de buena fe, respetas la privacidad de terceros y no accedes a datos que no sean tuyos, no se tomarán acciones legales contra ti por investigar y reportar de forma responsable.

## Buenas prácticas para contribuidores

- No subas secretos, claves, bases de datos ni exports reales.
- No añadas telemetría, analytics ni SDKs que recolecten datos.
- Toda criptografía va en `src-tauri/src/security/` y requiere tests.
- Ejecuta `cargo audit` y `npm audit` antes de un release.
