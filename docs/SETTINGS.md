# Ajustes — Notas

Los ajustes se guardan en la tabla `settings` como JSON validado. Los valores por defecto son conservadores: privacidad primero.

## 1. General

| Clave | Tipo | Default | Descripción |
|---|---|---|---|
| `general.language` | string | `system` | Idioma de UI (`system`, `es`, `en`). |
| `general.start_minimized` | bool | `false` | Arrancar minimizado en la bandeja. |
| `general.close_to_tray` | bool | `false` | Cerrar la ventana oculta a bandeja. |
| `general.autostart` | bool | `false` | Iniciar con el sistema. |
| `general.remember_window` | bool | `true` | Recordar tamaño/posición. |
| `general.confirm_delete` | bool | `true` | Confirmar borrado definitivo. |

## 2. Apariencia

| Clave | Tipo | Default | Descripción |
|---|---|---|---|
| `appearance.theme` | string | `system` | `system`, `light`, `dark`. |
| `appearance.accent` | string | `yellow` | Acento visual. |
| `appearance.font_scale` | number | `1.0` | 0.9–1.3. |
| `appearance.reduce_motion` | bool | `false` | Forzar menos animaciones. |
| `appearance.sidebar_width` | number | `240` | px. |
| `appearance.list_width` | number | `320` | px. |

## 3. Editor

| Clave | Tipo | Default | Descripción |
|---|---|---|---|
| `editor.font_family` | string | `system` | `system`, `inter`, `serif`, `mono`. |
| `editor.font_size` | number | `16` | 14–20 px. |
| `editor.line_height` | number | `1.55` | 1.3–1.8. |
| `editor.autosave_ms` | number | `500` | Debounce de autosave. |
| `editor.spellcheck` | bool | `true` | Corrector ortográfico del WebView. |
| `editor.show_word_count` | bool | `false` | Recuento en barra de estado. |
| `editor.default_note_folder` | string | `null` | Carpeta por defecto. |

## 4. Multimedia

| Clave | Tipo | Default | Descripción |
|---|---|---|---|
| `media.audio_input` | string | `default` | Dispositivo de entrada. |
| `media.audio_format` | string | `opus` | `opus`, `flac`, `wav`. |
| `media.audio_bitrate` | number | `64000` | bits/s para Opus. |
| `media.video_autoplay` | bool | `false` | Reproducir al abrir. |
| `media.max_attachment_mb` | number | `200` | Límite por archivo. |
| `media.thumbnail_size` | number | `512` | px lado máximo. |
| `media.external_player_fallback` | bool | `true` | Abrir vídeo externo si falla el códec. |

## 5. Privacidad

| Clave | Tipo | Default | Descripción |
|---|---|---|---|
| `privacy.link_previews` | bool | `false` | Generar previews (hace red). |
| `privacy.update_check` | string | `manual` | `manual`, `opt_in`, `off`. |
| `privacy.clear_clipboard_after_copy` | bool | `false` | Vaciar portapapeles. |
| `privacy.hide_locked_titles` | bool | `true` | Mostrar “Nota bloqueada” en lista. |
| `privacy.log_level` | string | `warn` | `error`, `warn`, `info`, `debug`. |
| `privacy.send_diagnostics` | bool | `false` | **No implementado**; siempre false. |

## 6. Seguridad

| Clave | Tipo | Default | Descripción |
|---|---|---|---|
| `security.app_pin_enabled` | bool | `false` | PIN al abrir/desbloquear. |
| `security.notes_pin_enabled` | bool | `false` | PIN para notas bloqueadas. |
| `security.same_pin` | bool | `true` | Mismo PIN para app y notas (si ambos). |
| `security.auto_lock_minutes` | number | `5` | 0 = nunca; 1, 5, 15, 30. |
| `security.lock_on_suspend` | bool | `true` | Bloquear al suspender. |
| `security.lock_on_screen_lock` | bool | `true` | Bloquear al bloquear pantalla. |
| `security.lock_on_hide` | bool | `true` | Bloquear al ocultar a bandeja. |
| `security.max_attempts_before_wipe` | number | `0` | 0 = desactivado. |
| `security.show_attempts` | bool | `false` | Mostrar intentos restantes. |
| `security.recovery_enabled` | bool | `false` | Futuro; no UI en v1. |

## 7. Matriz de PIN

| App PIN | Notes PIN | `same_pin` | Comportamiento |
|---|---|---|---|
| off | off | — | Abre directo; MasterKey en keyring. |
| on | off | — | PIN al abrir; sin notas bloqueadas. |
| off | on | — | Abre directo; notas bloqueadas piden PIN. |
| on | on | true | Un PIN desbloquea app y notas; claves separadas. |
| on | on | false | PIN app para entrar; PIN notas para notas bloqueadas. |

### Flujos

- **Activar PIN de app:** validar PIN (mínimo 6 dígitos o passphrase), derivar KEK, envolver MasterKey, borrar clave del keyring, activar auto-lock.
- **Desactivar PIN de app:** pedir PIN actual, desenvolver MasterKey, guardar en keyring (o exigir PIN si no hay keyring), limpiar metadatos.
- **Activar PIN de notas:** crear NotesKey, envolver con KEK_notas, pedir PIN al bloquear/desbloquear.
- **Cambiar PIN:** pedir actual, derivar nuevo, reenvolver claves; no recifrar datos.
- **Quitar PIN de notas:** pedir actual, descifrar notas bloqueadas, recifrar con MasterKey, borrar NotesKey.
- **Olvido:** en v1 no hay recuperación; mostrar aviso claro antes de activar.

## 8. Bandeja y arranque

- `close_to_tray=false`: cerrar la ventana sale de la app.
- `close_to_tray=true`: oculta a bandeja; `lock_on_hide` decide si bloquea.
- `start_minimized=true`: arranca en bandeja sin mostrar ventana.
- `autostart=true`: registrar en el sistema; el usuario puede desactivarlo.
- Menú de bandeja: Abrir, Bloquear, Salir.

## 9. Rutas de datos

| Plataforma | Datos | Configuración | Logs |
|---|---|---|---|
| Windows | `%APPDATA%\Notas\` | `%APPDATA%\Notas\` | `%APPDATA%\Notas\logs\` |
| Linux | `~/.local/share/notas/` | `~/.config/notas/` | `~/.local/share/notas/logs/` |

Tauri puede devolver rutas ligeramente distintas según la app; la app debe usar `app_data_dir`/`app_config_dir` y mostrarlas en Ajustes → Avanzado.

## 10. Avanzado

- **Abrir carpeta de datos** (solo lectura de rutas; no exponer claves).
- **Exportar diagnóstico** (opt-in): logs redactados y versión; nunca notas.
- **Restablecer ajustes** (no borra notas).
- **Borrar todos los datos** (doble confirmación + PIN; irreversible).
- **Ver versión** y comprobar actualizaciones manualmente.

## 11. Validación

- Todos los valores se validan contra un esquema (rangos, enums).
- Valores inválidos → default + log de advertencia sin datos sensibles.
- Cambios de seguridad requieren PIN actual y se registran como evento (sin contenido).
- Los ajustes no se sincronizan (v1).
