# ADR 0001 — Stack Tauri 2 + React/TS + TipTap

- **Estado:** aceptado
- **Fecha:** 2026-12-16

## Contexto

Se quiere una app de notas para Windows y Linux, escrita en Rust, con UI tipo Apple Notes, editor rico, multimedia y cifrado. El equipo es pequeño y el desarrollo se apoya en agentes de código. Hay que equilibrar fidelidad visual, esfuerzo y mantenibilidad.

## Decisión

- **Tauri 2** como shell de escritorio.
- **Rust** para backend, persistencia, criptografía y multimedia.
- **React 19 + TypeScript + Vite** para la UI.
- **TipTap 3 / ProseMirror** para el editor rico.
- **SQLite + SQLCipher + FTS5** para datos.

## Alternativas consideradas

1. **egui / iced (UI 100 % Rust):** binario simple y un solo lenguaje, pero el editor de texto rico (tablas, checklists, selección, IME, accesibilidad) es mucho más costoso. Descartado para v1.
2. **Electron:** ecosistema maduro, pero binario pesado, más superficie de ataque y consumo de memoria. Descartado.
3. **Flutter + Rust (AppFlowy-style):** buena UI, pero añade Dart y un runtime extra; menos alineado con “Rust + web tech”.
4. **Slint:** prometedor, pero el editor rico y el ecosistema web son menores.

## Consecuencias

- Dos lenguajes (Rust + TS) y dos modelos de estado; hay que mantener la frontera IPC clara.
- El WebView varía entre WebView2 y WebKitGTK: códecs, fuentes y comportamientos.
- TipTap acelera el editor, pero exige serialización versionada y sanitización.
- Tauri reduce tamaño y permisos frente a Electron.
- La UI puede clonar Apple Notes con alta fidelidad usando CSS/tokens.
