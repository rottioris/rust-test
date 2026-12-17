# Especificación de UI — Notas

Objetivo: una experiencia limpia y familiar, inspirada en Apple Notes, sin copiar assets propietarios.

## 1. Principios visuales

- Jerarquía clara: sidebar → lista → editor.
- Densidad baja y mucho espacio en blanco.
- Separadores sutiles; sin bordes ni sombras exageradas.
- Animaciones de 150–200 ms; respetar `prefers-reduced-motion`.
- Modo claro y oscuro coherentes, no una simple inversión.
- El contenido es el protagonista; la UI desaparece.

## 2. Layout

```text
┌──────────────┬──────────────────┬─────────────────────────────┐
│ Sidebar      │ Lista de notas   │ Editor                      │
│ 240 px       │ 320 px           │ flexible                    │
│              │                  │                             │
│ Fijadas      │ Título           │ [toolbar contextual]        │
│ Carpetas     │ Snippet          │ Título de nota              │
│ Etiquetas    │ Fecha            │ Cuerpo TipTap               │
│              │                  │                             │
└──────────────┴──────────────────┴─────────────────────────────┘
```

- Ventana mínima: 900×600; recomendada 1280×800.
- Sidebar: 240 px (200–280, redimensionable).
- Lista: 320 px (280–400, redimensionable).
- Editor: resto; ancho de lectura máximo 760 px centrado.
- Toolbar superior: 52 px.
- Barra de estado: 28 px.
- Separadores: 1 px, opacidad baja.

## 3. Tokens

### Color claro

| Token | Valor | Uso |
|---|---|---|
| `--bg-app` | `#f5f5f7` | Fondo general |
| `--bg-sidebar` | `rgba(246,246,246,0.86)` | Sidebar |
| `--bg-list` | `#ffffff` | Lista |
| `--bg-editor` | `#ffffff` | Editor |
| `--text-primary` | `#1d1d1f` | Texto principal |
| `--text-secondary` | `#6e6e73` | Metadatos |
| `--separator` | `rgba(0,0,0,0.08)` | Separadores |
| `--accent` | `#ffd60a` | Selección, foco, notas |
| `--accent-strong` | `#e6b800` | Hover/activo |
| `--danger` | `#d70015` | Borrar, errores |

### Color oscuro

| Token | Valor |
|---|---|
| `--bg-app` | `#1e1e1e` |
| `--bg-sidebar` | `rgba(44,44,46,0.86)` |
| `--bg-list` | `#252527` |
| `--bg-editor` | `#1e1e1e` |
| `--text-primary` | `#f5f5f7` |
| `--text-secondary` | `#a1a1a6` |
| `--separator` | `rgba(255,255,255,0.10)` |
| `--accent` | `#ffd60a` |
| `--accent-strong` | `#ffe45c` |
| `--danger` | `#ff453a` |

### Espaciado, radios y sombras

- Escala: 4, 8, 12, 16, 24, 32 px.
- Radios: 6 px (controles), 10 px (tarjetas), 12 px (diálogos).
- Sombra de diálogo: `0 10px 30px rgba(0,0,0,0.18)`.
- Sin blur obligatorio; si se usa, fallback sólido.

## 4. Tipografía

- Stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif`.
- UI: 13 px / 1.35.
- Título en lista: 14 px / 600.
- Snippet: 12 px / 1.4, 2 líneas máximo.
- Cuerpo del editor: 16 px / 1.55.
- Título de nota: 28 px / 700.
- H1/H2/H3: 22/18/16 px, 600.
- Monospace: `ui-monospace, SFMono-Regular, Consolas, monospace`, 13 px.
- Tamaño de cuerpo configurable (14–20 px).
- **No distribuir SF Pro**; usar el stack del sistema o Inter.

## 5. Componentes

### Sidebar

- Fila de 32 px, icono Lucide 16 px, label 13 px.
- Secciones: “Fijadas”, “Carpetas”, “Etiquetas”.
- Carpeta seleccionada: fondo `--accent` al 12 %, texto normal.
- Botón “+” para nueva carpeta; menú contextual para renombrar/mover/eliminar.
- Contador discreto de notas por carpeta (opcional).

### Lista de notas

- Fila de 76–84 px: título, snippet de 2 líneas, fecha relativa.
- Iconos: adjunto, candado, fijada.
- Nota seleccionada: fondo `--accent` al 10 % y barra izquierda de 3 px.
- Búsqueda en la parte superior, con icono y placeholder “Buscar”.
- Estado vacío: icono, título y texto breve.
- Orden: fijadas primero, luego `updated_at` descendente.

### Editor

- Título editable grande; cuerpo TipTap debajo.
- Toolbar contextual: Aa, negrita, cursiva, subrayado, tachado, listas, checklist, tabla, enlace, adjuntar, deshacer/rehacer.
- Barra de estado: “Guardado”, recuento de palabras, fecha.
- Nota bloqueada: overlay con candado y botón “Desbloquear”; no renderizar contenido.
- Adjuntos como chips/players inline.
- Enlaces con estilo subrayado y menú contextual.

### Diálogos

- Ancho 420–520 px; título, descripción, acciones.
- Botón primario a la derecha; secundario a la izquierda.
- Confirmación destructiva con texto explícito y color `--danger`.
- Foco atrapado y cierre con `Esc`.

### Ajustes

- Categorías: General, Apariencia, Editor, Multimedia, Privacidad, Seguridad, Avanzado.
- Controles nativos estilizados; sin switches gigantes.
- Cambios de seguridad con confirmación y PIN actual.

## 6. Pantallas

### 6.1 Principal

Sidebar + lista + editor. Si no hay nota seleccionada, estado vacío con “Selecciona una nota o crea una nueva”.

### 6.2 Búsqueda

La lista se filtra en vivo; resaltar coincidencias. Resultados de notas bloqueadas: solo título si el ajuste lo permite; si no, “Nota bloqueada”.

### 6.3 Bloqueo

- App bloqueada: pantalla completa con logo, campo PIN, “Desbloquear”, enlace “¿Olvidaste el PIN?” (informativo en v1).
- Nota bloqueada: overlay dentro del editor; campo PIN; cancelar.
- Error: mensaje genérico “PIN incorrecto”; sin revelar intentos restantes exactos si el usuario no lo activa.

### 6.4 Primera ejecución

- Bienvenida breve.
- Configuración de PIN de app (si no hay llavero) y de notas (opcional).
- Nota de bienvenida con atajos.

### 6.5 Papelera

- Lista de notas borradas, fecha de borrado, restaurar/eliminar definitivamente.
- “Vaciar papelera” con confirmación.

## 7. Interacción y atajos

| Acción | Atajo |
|---|---|
| Nueva nota | `Ctrl/Cmd+N` |
| Nueva carpeta | `Ctrl/Cmd+Shift+N` |
| Buscar | `Ctrl/Cmd+F` |
| Guardar (forzar) | `Ctrl/Cmd+S` |
| Negrita / cursiva / subrayado | `Ctrl/Cmd+B` / `I` / `U` |
| Bloquear nota | `Ctrl/Cmd+Shift+L` |
| Bloquear app | `Ctrl/Cmd+Shift+Q` |
| Ajustes | `Ctrl/Cmd+,` |
| Cerrar diálogo | `Esc` |
| Navegar lista | `↑` / `↓` |
| Abrir nota | `Enter` |

- Autosave con debounce 500 ms; `Ctrl/Cmd+S` fuerza guardado.
- Drag & drop con overlay y validación.
- Menú contextual en nota: fijar, duplicar, mover, bloquear, eliminar.
- Toasts discretos, 3 s, con acción “Deshacer” cuando aplique.

## 8. Accesibilidad

- Contraste AA (4.5:1 texto normal, 3:1 texto grande).
- Foco visible con anillo `--accent` de 2 px.
- Navegación completa por teclado; sin trampas de foco.
- Labels ARIA en iconos y controles.
- `prefers-reduced-motion` desactiva animaciones.
- No comunicar estado solo por color; añadir icono/texto.
- Zoom de texto hasta 200 % sin romper layout.
- Lectores de pantalla: roles y nombres correctos.

## 9. Multiplataforma

- **Windows:** WebView2; titlebar nativa o custom consistente; Credential Manager.
- **Linux:** WebKitGTK; CSD; fuentes y escalado variables; Secret Service.
- **Vídeo:** si el códec no está, mostrar poster y botón “Abrir externamente”.
- **Bandeja:** menú contextual con “Abrir”, “Bloquear”, “Salir”.
- **Arranque:** opción de iniciar minimizado; por defecto no.

## 10. Paridad con Apple Notes

| Función | v1 | Futuro |
|---|---|---|
| Texto rico, listas, checklists | ✅ | — |
| Tablas | ✅ | — |
| Imágenes/vídeos/audio/PDF | ✅ | — |
| Grabar audio | ✅ | — |
| Enlaces y previews opt-in | ✅ | — |
| Carpetas/etiquetas/fijadas/papelera | ✅ | — |
| Búsqueda | ✅ | — |
| Notas bloqueadas | ✅ | — |
| PIN flexible app/notas | ✅ | — |
| Importar Apple Notes | ❌ | ✅ |
| Recuperación de PIN | ❌ | ✅ |
| Sync iCloud | ❌ | Sync propio opcional |
| Colaboración | ❌ | Futuro |
| Apple Pencil/dibujo | ❌ | No previsto |
| OCR/escaneo | ❌ | Futuro |

## 11. Licencias y assets

- No incluir SF Pro, SF Symbols, iconos, capturas ni trademarks de Apple.
- Iconos: Lucide o Tabler (MIT).
- Fuente: Inter (OFL) o la del sistema.
- Nombre y logo propios; evitar sugerir afiliación con Apple.
- Capturas de la app para docs: generar con datos ficticios.
