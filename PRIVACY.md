# Política de privacidad

**Resumen:** Notas no recopila, transmite ni vende datos. Todo se queda en tu equipo.

## Qué datos se guardan

La aplicación guarda localmente:

- Notas, carpetas, etiquetas y metadatos.
- Adjuntos (imágenes, audio, vídeo, PDFs) y miniaturas.
- Ajustes de la aplicación.
- Registros locales de diagnóstico, sin contenido de notas ni claves.

La base de datos y los adjuntos se almacenan cifrados en reposo. La ubicación exacta depende del sistema operativo y se documenta en `docs/SETTINGS.md`.

## Qué datos NO se recopilan

- No hay telemetría, analítica, crash reporting ni publicidad.
- No hay cuentas, perfiles ni identificadores de usuario.
- No se envían notas, adjuntos, títulos, rutas ni hábitos de uso a ningún servidor.
- No se venden ni comparten datos con terceros.

## Red

La aplicación funciona sin conexión. Por defecto no realiza peticiones de red.

Excepciones, siempre con acción explícita del usuario:

- **Vistas previas de enlaces:** si el usuario las activa, la app solicita la URL indicada para generar una vista previa. El sitio contactado puede ver la IP y el user-agent. Están desactivadas por defecto.
- **Comprobación de actualizaciones:** manual o opt-in. Si se activa, se consulta el servidor de releases y se revela la IP. Por defecto está desactivada.

No se usa ningún servicio de terceros para notas, sincronización, analítica ni publicidad.

## Registros

Los logs son locales, de nivel configurable y se rotan. Nunca incluyen:

- Contenido de notas o adjuntos.
- Títulos o rutas de archivos personales.
- PINs, claves, sales, nonces ni material criptográfico.
- Tokens o credenciales.

El usuario puede borrarlos desde Ajustes.

## Portapapeles y capturas

- Copiar contenido es una acción del usuario.
- La opción de vaciar el portapapeles tras copiar es opt-in.
- La ocultación de notas bloqueadas en capturas de pantalla es best-effort y depende de la plataforma.

## Eliminación de datos

- Borrar una nota la mueve a la papelera; el borrado definitivo requiere confirmación.
- Desinstalar la app no borra automáticamente los datos del usuario. Las rutas se documentan en `docs/SETTINGS.md`.
- El usuario puede eliminar la carpeta de datos manualmente; si lo hace, las notas cifradas no se pueden recuperar sin la clave correspondiente.

## Menores

La app no está dirigida a menores ni recopila datos de ninguna persona.

## Cambios

Cualquier cambio en esta política se documentará en `CHANGELOG.md` y requerirá revisión. Si en el futuro se añade alguna función de red, será opt-in, estará documentada y nunca será obligatoria para usar la app.

## Contacto

Para cuestiones de privacidad, abre una discusión en el repositorio. Para vulnerabilidades, usa el canal privado descrito en `SECURITY.md`.
