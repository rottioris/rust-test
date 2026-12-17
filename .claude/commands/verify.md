---
description: Verificación completa del proyecto (fmt, lint, tests, build)
allowed-tools: Bash(cargo:*), Bash(npm:*), Bash(just:*), Bash(git:*)
---

Ejecuta la verificación completa del proyecto y reporta el resultado.

Pasos:

1. `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check`
2. `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`
3. `cargo test --manifest-path src-tauri/Cargo.toml`
4. `npm run test -- --run` (si existe el script)
5. `npm run lint`
6. `npm run tauri build -- --debug` (o `just verify`)

Reglas:

- No ocultes fallos ni uses `|| true`.
- Corrige solo formateo trivial; para el resto, explica el fallo y propone el arreglo.
- Si el scaffold aún no existe (no hay `src-tauri/Cargo.toml` ni `package.json`), dilo claramente y no inventes resultados.
- Resume al final: comandos ejecutados, estado y siguiente acción.
