---
name: apple-notes-ui
description: Reglas de diseño para clonar la experiencia visual de Apple Notes en Notas (layout, tokens, tipografía, componentes y accesibilidad) sin usar assets propietarios.
---

# UI tipo Apple Notes

## Principios

- Limpieza, jerarquía clara y densidad baja.
- El contenido manda: la UI desaparece.
- Animaciones sutiles (150–200 ms), nunca llamativas.
- Modo claro/oscuro nativo, no invertido.
- Nada de copiar assets, iconos, capturas ni fuentes de Apple.

## Layout

- Ventana mínima: 900×600.
- Sidebar: 240 px (200–280), lista: 320 px (280–400), editor: flexible.
- Toolbar superior: 52 px; barra de estado inferior: 28 px.
- Separadores de 1 px con baja opacidad; sin bordes gruesos.
- Sidebar con secciones (“Fijadas”, “Carpetas”, “Etiquetas”) y filas de 32 px.

## Tokens de color

Claro:

```css
--bg-app: #f5f5f7;
--bg-sidebar: rgba(246, 246, 246, 0.86);
--bg-list: #ffffff;
--bg-editor: #ffffff;
--text-primary: #1d1d1f;
--text-secondary: #6e6e73;
--separator: rgba(0, 0, 0, 0.08);
--accent: #ffd60a;
--accent-strong: #e6b800;
--danger: #d70015;
```

Oscuro:

```css
--bg-app: #1e1e1e;
--bg-sidebar: rgba(44, 44, 46, 0.86);
--bg-list: #252527;
--bg-editor: #1e1e1e;
--text-primary: #f5f5f7;
--text-secondary: #a1a1a6;
--separator: rgba(255, 255, 255, 0.10);
--accent: #ffd60a;
--accent-strong: #ffe45c;
--danger: #ff453a;
```

## Tipografía

- Stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif`.
- UI: 13 px / 1.35.
- Título de nota en lista: 14 px, 600.
- Cuerpo del editor: 16 px / 1.55.
- Títulos: 22/18/16 px, 600.
- Monospace: `ui-monospace, SFMono-Regular, Consolas, monospace`, 13 px.
- No distribuir SF Pro; si el usuario la tiene instalada en macOS, se puede usar vía stack.

## Componentes

- **Sidebar:** iconos Lucide 16 px, labels 13 px, selección con fondo `--accent` al 12 %.
- **Lista:** título, snippet de 2 líneas, fecha relativa, icono de adjunto/candado; fila 72–84 px.
- **Editor:** título editable, toolbar contextual, cuerpo TipTap, estados vacíos.
- **Toolbar:** Aa, checklist, tabla, adjuntar, enlace, deshacer/rehacer; iconos 18 px.
- **Checklist:** círculo 18 px, texto tachado al completar.
- **Adjuntos:** chip con icono, nombre, tamaño; audio con play/duración/waveform; vídeo con thumbnail.
- **Candado:** icono pequeño en lista y editor; no revelar contenido bloqueado.
- **Diálogos:** 420–520 px, radios 12 px, botones primario/secundario.

## Interacción

- Autosave con debounce 500 ms; indicador discreto “Guardado”.
- Selección de nota conserva scroll.
- Drag & drop de archivos con overlay.
- Menús contextuales: fijar, duplicar, mover, bloquear, eliminar.
- Atajos: `Ctrl/Cmd+N`, `Ctrl/Cmd+Shift+N`, `Ctrl/Cmd+F`, `Ctrl/Cmd+B/I/U`, `Ctrl/Cmd+Shift+L`.
- Confirmación para borrado definitivo y para quitar PIN.

## Accesibilidad

- Contraste AA (4.5:1 texto normal).
- Foco visible en todos los controles.
- Navegación completa por teclado; orden lógico.
- Labels ARIA en iconos y estados.
- Respetar `prefers-reduced-motion`.
- No comunicar estado solo por color.

## Multiplataforma

- Windows: titlebar nativa o custom consistente; WebView2.
- Linux: CSD de GTK/WebKitGTK; probar fuentes y escalado.
- No asumir esquinas redondeadas del sistema ni blur; usar fallback sólido.
- Evitar transparencias si afectan legibilidad.
