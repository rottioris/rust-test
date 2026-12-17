# Contribuir

Gracias por querer mejorar Notas. El proyecto prioriza privacidad, seguridad y una UX sencilla.

## Antes de empezar

- Lee `CLAUDE.md`, `docs/SPEC.md` y `docs/ARCHITECTURE.md`.
- Para cambios de arquitectura, abre una discusión o un ADR en `docs/adr/`.
- Para vulnerabilidades, sigue `SECURITY.md`; no uses issues públicos.

## Entorno

```bash
npm install
just dev        # o: npm run tauri dev
just test
just verify
```

Requisitos en `README.md`.

## Flujo de trabajo

1. Abre un issue describiendo el problema o la propuesta.
2. Crea una rama corta: `feat/...`, `fix/...`, `docs/...`, `security/...`.
3. Haz cambios pequeños y revisables.
4. Añade o actualiza tests.
5. Ejecuta `just verify`.
6. Actualiza documentación y `CHANGELOG.md` si aplica.
7. Abre un PR con contexto, capturas si es UI, y riesgos.

## Commits

Usa Conventional Commits:

```text
feat(editor): add checklist support
fix(security): clear notes key on lock
docs(spec): clarify PIN combinations
test(crypto): cover wrong PIN and tamper cases
```

## Código

### Rust

- `cargo fmt`, `clippy -D warnings`.
- Errores tipados; sin `unwrap()` en producción.
- Criptografía solo en `security/`; no improvises.
- Tests para datos, cifrado y migraciones.

### TypeScript / React

- TypeScript strict; evita `any`.
- Componentes accesibles y con tokens de diseño.
- TipTap: JSON versionado; sanea HTML.
- Tests de componentes y E2E para flujos críticos.

### UI

- Sigue `docs/UI-SPEC.md`.
- No uses SF Pro, SF Symbols ni assets de Apple.
- Comprueba modo claro/oscuro, teclado y contraste.

## Privacidad

- Nada de telemetría, analytics, crash reporting ni cuentas.
- Ninguna petición de red por defecto.
- No incluyas datos personales en fixtures, capturas o issues.
- Los logs no pueden contener notas, rutas personales ni claves.

## Licencia

Al contribuir aceptas que tu aportación se licencie bajo la licencia dual MIT/Apache-2.0 del proyecto.
