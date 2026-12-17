# Scripts

Utilidades de desarrollo. No deben contener secretos ni datos personales.

## Previstos

- `dev.sh` — arranque de desarrollo con comprobaciones previas.
- `test.sh` — tests Rust + frontend.
- `package.sh` — build y checksums.
- `fixtures.sh` — genera fixtures sintéticos.
- `import-apple-notes.sh` — futuro importador (fuera de v1).

## Reglas

- `set -euo pipefail`.
- Funcionan en Linux; los equivalentes Windows se documentan o se implementan en Rust/Node.
- No escriben en la carpeta de datos real del usuario.
- No descargan binarios sin verificar checksum.
