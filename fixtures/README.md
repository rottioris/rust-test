# Fixtures

Datos sintéticos para tests. **Nunca** incluir notas personales, capturas reales, claves ni exports de Apple Notes con información privada.

## Contenido previsto

- `notes/`: notas con formato, tablas, checklists y Unicode (acentos, emoji, RTL).
- `images/`: PNG/JPEG pequeños generados.
- `audio/`: WAV/Opus cortos de prueba.
- `video/`: WebM corto.
- `pdf/`: PDF mínimo.
- `malicious/`: nombres peligrosos, MIME falsos, HTML con scripts.

## Reglas

- Archivos pequeños (< 1 MB salvo el vídeo de prueba).
- Sin metadatos personales (autor, GPS, rutas).
- Generables por script cuando sea posible.
- Los tests no dependen de fixtures externos.
