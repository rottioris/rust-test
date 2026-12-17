# ADR 0004 — Pipeline de audio y vídeo

- **Estado:** aceptado
- **Fecha:** 2026-12-16

## Contexto

La v1 debe adjuntar y reproducir audio y vídeo, y grabar **solo audio**. Windows y Linux tienen WebViews y códecs distintos. Los adjuntos deben estar cifrados en reposo.

## Decisión

### Audio

- Grabación en Rust con `cpal`.
- Codificación a Opus (por defecto), FLAC o WAV; guardar duración y picos de waveform.
- Reproducción con HTML5 `<audio>` sobre protocolo custom o `rodio`.
- La grabación se cifra por chunks o al finalizar; nunca se deja un WAV en claro.

### Vídeo

- Adjuntar y reproducir con HTML5 `<video>` mediante protocolo custom.
- Si el códec no está disponible (típico H.264 en WebKitGTK), mostrar poster y botón “Abrir externamente”.
- No transcodificar en v1 (evita ffmpeg y peso extra).

### Adjuntos

- Cada archivo se cifra con XChaCha20-Poly1305 y una `file_key` aleatoria.
- La clave se envuelve con MasterKey o NotesKey según el estado de la nota.
- Miniaturas cifradas; streaming para archivos grandes.

## Alternativas consideradas

1. **MediaRecorder del WebView:** menos código, pero soporte y códecs inconsistentes entre WebView2/WebKitGTK. Descartado para grabación fiable.
2. **ffmpeg embebido:** reproduce/transcodifica casi todo, pero añade binario grande, licencias y superficie de ataque. Futuro opt-in.
3. **GStreamer:** buena integración Linux, pero complejo en Windows y empaquetado. Futuro si el vídeo es crítico.
4. **Guardar adjuntos en claro:** inaceptable por privacidad.

## Consecuencias

- La grabación de audio es consistente en ambas plataformas.
- El vídeo puede fallar en Linux; es una limitación documentada con fallback.
- El protocolo custom debe soportar range requests para vídeo/audio largo.
- Tests en Windows y Fedora con varios códecs; fixtures pequeños.
