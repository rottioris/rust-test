# Seguridad técnica — Notas

Este documento describe el modelo de amenazas, la jerarquía de claves, el cifrado y las reglas de PIN. Es la fuente de verdad para cualquier cambio en `src-tauri/src/security/`.

## 1. Objetivos

- Confidencialidad de notas y adjuntos en reposo.
- Integridad de datos y detección de manipulación.
- PIN flexible sin filtrar información.
- Cero telemetría y cero red por defecto.
- Recuperación futura sin backdoors.

## 2. No objetivos

- Protección frente a root/admin o malware con control total del equipo.
- Protección frente a capturas de pantalla, cámaras o keyloggers.
- Coerción física.
- Sincronización segura (fuera de v1).
- Ocultar metadatos a nivel de sistema operativo (tamaño de archivos, fechas).

## 3. Activos

- Contenido de notas (título, cuerpo, adjuntos).
- Metadatos (carpetas, etiquetas, fechas).
- PINs y claves.
- Configuración de seguridad.
- Copias de seguridad/exportaciones (futuro).

## 4. Modelo de amenazas

| Amenaza | Ejemplo | Mitigación |
|---|---|---|
| Acceso local casual | Otra persona usa el equipo | PIN de app, auto-bloqueo, notas bloqueadas. |
| Robo del disco/equipo | Extraen el SSD | SQLCipher + claves envueltas; FDE recomendada. |
| Backup inseguro | Copia de `notas.db` | BD cifrada; adjuntos cifrados. |
| Malware con privilegios de usuario | Proceso espía | Fuera de alcance parcial; zeroize, sin secretos en logs, keyring. |
| Dependencia maliciosa | Paquete npm/crate | Lockfiles, auditoría, dependencias mínimas. |
| Red | Preview de enlace | Opt-in, aviso, sin red por defecto. |
| Fuerza bruta de PIN | Pruebas repetidas | Argon2id + backoff + límite de intentos. |
| Manipulación de datos | Editar ciphertext | AEAD con AAD; fallo de autenticación. |

## 5. Jerarquía de claves

```text
PIN app   ──Argon2id(salt_app, params)──► KEK_app
KEK_app   ──AEAD──► MasterKey (32 B) ──SQLCipher──► notas.db
PIN notas ──Argon2id(salt_notas, params)──► KEK_notas
KEK_notas ──AEAD──► NotesKey (32 B) ──XChaCha20-Poly1305──► notas bloqueadas
MasterKey/NotesKey ──AEAD──► file_key (32 B) ──XChaCha20-Poly1305──► adjuntos
```

- **MasterKey:** aleatoria de 32 bytes; cifra la BD.
- **NotesKey:** aleatoria de 32 bytes; cifra notas bloqueadas y sus adjuntos.
- **KEK_app / KEK_notas:** derivadas del PIN con Argon2id; nunca se almacenan.
- **file_key:** aleatoria por adjunto; se envuelve con MasterKey o NotesKey.
- Si el usuario elige el mismo PIN para app y notas, se usan **sales y contextos distintos**; las claves resultantes son diferentes.

## 6. Combinaciones de PIN

| App PIN | Notes PIN | MasterKey | NotesKey | Notas bloqueadas |
|---|---|---|---|---|
| No | No | Keyring | No existe | No |
| Sí | No | Envuelta con KEK_app | No existe | No |
| No | Sí | Keyring | Envuelta con KEK_notas | Sí |
| Sí | Sí (mismo) | Envuelta con KEK_app | Envuelta con KEK_notas | Sí |
| Sí | Sí (distinto) | Envuelta con KEK_app | Envuelta con KEK_notas | Sí |

- Sin PIN de app, si no hay llavero disponible, la app **exige** crear uno.
- Sin PIN de notas, no se puede bloquear una nota; al intentarlo se configura.
- Cambiar el PIN de app solo reenvuelve MasterKey.
- Cambiar el PIN de notas solo reenvuelve NotesKey.
- Quitar el PIN de notas descifra las notas bloqueadas y las recifra con MasterKey; requiere PIN actual.

## 7. KDF

- **Argon2id** con parámetros versionados.
- Base recomendada: `m = 64 MiB`, `t = 3`, `p = 1`, salt de 16 bytes.
- Ajustar según rendimiento del equipo; mínimo `m = 32 MiB`, `t = 3`.
- Guardar parámetros en `security_meta.kdf_params` para poder migrar.
- Comparación de PIN en tiempo constante tras derivar; no comparar strings directamente.
- El PIN nunca se guarda, ni hash, ni en logs.

## 8. AEAD

- **XChaCha20-Poly1305** (nonce de 24 bytes) para claves y adjuntos.
- Nonce aleatorio por operación; nunca reutilizar.
- AAD incluye contexto: `nota:<id>:v1`, `adjunto:<id>:v1`, `master-key:v1`, `notes-key:v1`.
- Cualquier fallo de autenticación se trata como error, no como dato vacío.
- Las claves se envuelven con AEAD; no se guardan en claro.

## 9. SQLCipher

- Clave raw de 32 bytes vía `PRAGMA key = "x'<hex>'"`.
- No interpolar la clave en logs ni en errores.
- `PRAGMA cipher_memory_security = ON` si está disponible.
- `foreign_keys=ON`, WAL, busy timeout.
- La clave se mantiene en memoria solo mientras la app está desbloqueada.
- Al bloquear: cerrar conexiones, limpiar clave y ejecutar `PRAGMA cipher_memory_security`/zeroize.

## 10. Llavero del sistema

- Servicio: `notas`; cuenta: `master-key`.
- Windows: Credential Manager.
- Linux: Secret Service (GNOME Keyring/KWallet).
- Si falla o no está disponible: no guardar en archivo plano; exigir PIN de app.
- Al desinstalar, el usuario decide si borrar la entrada del llavero.

## 11. Ciclo de bloqueo

1. **Inicio:** app bloqueada si hay PIN de app; si no, intenta keyring.
2. **Desbloqueo:** deriva KEK, envuelve/desenvuelve MasterKey, abre SQLCipher.
3. **Uso:** claves en memoria; notas bloqueadas se descifran bajo demanda con NotesKey.
4. **Auto-bloqueo:** por inactividad, suspensión, bloqueo de pantalla u ocultar.
5. **Bloqueo manual:** limpia claves, cierra conexiones, borra índice en memoria y estado sensible.
6. **PIN incorrecto:** backoff exponencial; mensaje genérico; sin filtrar si el PIN existe.

## 12. Intentos y bloqueo

- Retraso progresivo: 1 s, 2 s, 4 s, 8 s… hasta un máximo de 30 s.
- Contador en memoria y, si se puede, persistido de forma segura.
- Opción “borrar tras N intentos” desactivada por defecto; si se activa, confirmación explícita y aviso de pérdida irreversible.
- No bloquear la app para siempre por intentos; el usuario debe poder reiniciar y reintentar con backoff.

## 13. Búsqueda y notas bloqueadas

- FTS5 está dentro de la BD cifrada por SQLCipher.
- Notas no bloqueadas: indexadas normalmente.
- Notas bloqueadas: **nunca** en FTS5 en disco.
- Opción de mostrar título en la lista: por defecto oculto (“Nota bloqueada”).
- Índice en memoria tras desbloquear: se destruye al bloquear; no se escribe en disco.
- Si el usuario quita el bloqueo, se descifra y se indexa de nuevo.

## 14. Adjuntos

- Cifrado en streaming para archivos grandes; no cargar todo en memoria.
- Clave de archivo aleatoria; envuelta con MasterKey/NotesKey.
- Nombre original solo como metadato; el path real es un UUID.
- Validar MIME y tamaño; rechazar nombres con `..`, separadores o caracteres de control.
- Miniaturas cifradas; no generar en claro en disco.
- Reproducción: protocolo custom que descifra en streaming o temporal restringido borrado al cerrar.
- Al borrar una nota, borrar adjuntos y miniaturas asociados (o mover a papelera lógica).

## 15. Logs y errores

- Nunca loguear: contenido, títulos, rutas personales, PINs, claves, nonces, sales.
- Sí loguear: IDs, códigos de error, tiempos, versión.
- Errores de UI genéricos; detalles solo en logs locales con nivel debug opt-in.
- No crash reporting remoto.
- Rotación y borrado desde Ajustes.

## 16. Portapapeles y capturas

- Copiar es acción explícita.
- Opción de vaciar portapapeles tras copiar (opt-in).
- Ocultar notas bloqueadas en capturas: best-effort (Windows `SetWindowDisplayAffinity`, Linux según compositor). Documentar limitaciones.
- No prometer protección total.

## 17. Actualizaciones

- Comprobación manual u opt-in; nunca silenciosa.
- Releases firmadas y checksums.
- No ejecutar actualizaciones automáticas sin consentimiento.
- Verificar firma antes de instalar.

## 18. Dependencias y supply chain

- Lockfiles (`Cargo.lock`, `package-lock.json`).
- `cargo audit`, `npm audit`, `cargo deny` (licencias/advisories).
- Dependencias mínimas; revisar crates/npm nuevos.
- Sin telemetría ni SDKs de analítica.
- CI con permisos mínimos.

## 19. Recuperación (futuro)

- Clave de recuperación de alta entropía que envuelve MasterKey y NotesKey.
- El usuario la guarda fuera del equipo.
- Sin recuperación en v1: perder el PIN implica perder los datos.
- Campos `recovery_*` reservados; no implementar UI hasta que el diseño esté aprobado.

## 20. Tests de seguridad obligatorios

- PIN correcto/incorrecto en las cinco combinaciones.
- Cambio y eliminación de PIN.
- AEAD: nonce único, tamper, AAD incorrecto.
- KDF: parámetros, salt, versión.
- Bloqueo: claves e índice en memoria limpiados.
- Búsqueda: nota bloqueada no aparece en FTS5.
- Adjuntos: cifrado, path traversal, MIME falso, tamaño.
- Logs: no contienen contenido/claves.
- Migraciones: no pierden datos ni claves.

## 21. Respuesta a incidentes

1. Confirmar y acotar.
2. No publicar detalles explotables.
3. Preparar fix + tests.
4. Release coordinada y aviso.
5. Si hay datos expuestos, informar al usuario y recomendar rotación de PIN/claves.
