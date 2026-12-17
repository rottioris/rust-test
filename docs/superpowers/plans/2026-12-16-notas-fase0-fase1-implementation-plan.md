# Notas Fase 0 & Fase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the foundational backend (Rust + SQLite/SQLCipher + security KDF/AEAD) and frontend shell (React + TypeScript + TipTap + Zustand) for Notas v1, ensuring local-first encrypted storage and core note management.

**Architecture:** Tauri 2 desktop app separating a secure Rust backend (handling SQLCipher, master key wrapping, note encryption, and repository persistence) from a React 19 + TypeScript frontend communicating strictly via Tauri IPC commands.

**Tech Stack:** Tauri 2, Rust stable (edition 2024), rusqlite with `bundled-sqlcipher`, Argon2id, XChaCha20-Poly1305, React 19, TypeScript, Vite, TipTap 3, Zustand.

**Spec:** `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/DATA-MODEL.md`, `docs/SECURITY.md`.

## Global Constraints

- **Local-first & privacy by default:** No network requests without explicit user action.
- **Never write in plaintext:** Note content, attachments, thumbnails, locked note indices, PINs, and keys must never appear in logs, temporals, crashes, or telemetry.
- **Centralized cryptography:** All PIN, key, KDF, and AEAD logic lives in `src-tauri/src/security/`. No ad-hoc crypto or parameter changes without ADR and tests.
- **Centralized persistence:** All writes go through the `repository` layer. No loose SQL in Tauri commands or frontend components.
- **Immutable migrations:** Applied migrations are never edited; new ones are added.
- **Locked notes:** Not indexed in disk FTS5. In-memory index is destroyed upon locking.
- **Cross-platform:** Use `PathBuf` for paths; no hardcoded separators or assumptions of Bash/POSIX on Windows.

## Review Focus

1. **SQLCipher Key Initialization & Failure:** Ensuring wrong keys or missing keys immediately reject database access with correct error codes.
2. **Locked Note Security:** Verifying that locked notes store `locked_payload` and `locked_nonce` correctly, leave main columns blank, and are excluded from `notes_fts`.
3. **Attachment Encryption:** Verifying files are encrypted on disk with individual random keys wrapped by MasterKey or NotesKey, and original files are never stored in plaintext.
4. **PIN Derivation & Zeroization:** Verifying Argon2id parameters and zeroization of secret material in memory upon auto-lock or app exit.
5. **IPC Error Handling:** Ensuring Rust errors convert cleanly to DTO `AppError` without leaking internal paths or key material.

---

## Task 1: Security Core & Key Derivation (Rust)

**Files:**
- Create: `src-tauri/src/security/mod.rs`, `src-tauri/src/security/crypto.rs`, `src-tauri/src/security/keyring.rs`
- Test: `src-tauri/tests/security_tests.rs`

**Interfaces:**
- Produces: `MasterKey`, `NotesKey`, key wrapping/unwrapping functions using Argon2id and XChaCha20-Poly1305, and zeroize protection.

- [ ] **Step 1: Write failing unit tests for KDF and AEAD wrapping in `src-tauri/tests/security_tests.rs`**
- [ ] **Step 2: Implement crypto primitives and keyring integration in `src-tauri/src/security/`**
- [ ] **Step 3: Run tests to verify they pass**
- [ ] **Step 4: Commit changes**

---

## Task 2: Database Layer, Migrations, and SQLCipher Integration (Rust)

**Files:**
- Create: `src-tauri/src/db/connection.rs`, `src-tauri/src/db/migrations.rs`
- Modify: `src-tauri/src/lib.rs`
- Test: `src-tauri/tests/db_tests.rs`

**Interfaces:**
- Consumes: Security module for opening encrypted database (`Connection::key`).
- Produces: `DbPool` or connection manager applying `0001_init.sql` migration.

- [ ] **Step 1: Write failing integration test for encrypted database initialization and migration**
- [ ] **Step 2: Implement database connection opening with SQLCipher key and migration runner**
- [ ] **Step 3: Run tests and verify success**
- [ ] **Step 4: Commit changes**

---

## Task 3: Note Repository & Services (Rust)

**Files:**
- Create: `src-tauri/src/notes/repository.rs`, `src-tauri/src/notes/service.rs`, `src-tauri/src/commands/notes.rs`
- Test: `src-tauri/tests/note_repository_tests.rs`

**Interfaces:**
- Consumes: Encrypted DB connection from Task 2.
- Produces: Tauri commands for create, read, update, delete, pin, and lock notes.

- [ ] **Step 1: Write failing test for creating and retrieving notes (normal and locked)**
- [ ] **Step 2: Implement note repository CRUD operations and FTS5 synchronization**
- [ ] **Step 3: Implement note locking/unlocking with AEAD payload encryption**
- [ ] **Step 4: Run tests and verify success**
- [ ] **Step 5: Commit changes**

---

## Task 4: Frontend State & UI Shell (React/TypeScript)

**Files:**
- Create: `src/lib/ipc.ts`, `src/features/sidebar/Sidebar.tsx`, `src/features/note-list/NoteList.tsx`, `src/features/editor/Editor.tsx`
- Modify: `src/App.tsx`
- Test: `src/test/app.test.tsx`

**Interfaces:**
- Consumes: Tauri IPC invoke wrappers.
- Produces: Three-column Apple Notes-inspired layout with folder sidebar, note list, and TipTap editor placeholder.

- [ ] **Step 1: Write frontend component tests**
- [ ] **Step 2: Implement Tauri IPC wrapper and Zustand stores for notes/folders**
- [ ] **Step 3: Implement three-column layout and TipTap editor integration**
- [ ] **Step 4: Run frontend tests and verify build**
- [ ] **Step 5: Commit changes**
