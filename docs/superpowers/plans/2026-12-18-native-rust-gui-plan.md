# Notas — Implementation Plan: 100% Native Rust Desktop GUI (Iced)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transition Notas from a hybrid Tauri/React/TS app to a 100% native Rust desktop application using the **Iced** framework, eliminating all Node.js, TypeScript, and WebView dependencies while preserving robust SQLCipher encryption, security models, and the 3-column Apple Notes aesthetic.

**Architecture:** A pure Rust desktop app where UI layout, state management, and event handling are powered by `iced`, communicating directly with our existing `src-tauri/src` cryptographic and database modules (which will be refactored into a shared core Rust library or workspace crate).

**Tech Stack:** Rust stable (Edition 2024), `iced` GUI library, `rusqlite` + SQLCipher, `tokio`, `argon2`, `zeroize`.

**Spec:** `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/UI-SPEC.md`, `docs/SECURITY.md`

## Global Constraints

- **Local-first and privacy by default:** No network requests without explicit user action.
- **Never write plaintext:** Content, attachments, thumbnails, locked note indexes, PINs, or keys must never appear in logs or unencrypted stores.
- **Centralized cryptography:** PIN, keys, KDF, and AEAD live strictly in security modules.
- **Platform compatibility:** Windows 10/11 and Linux (Fedora/Ubuntu).

## Review Focus

1. **Memory zeroization:** Ensure PINs and master keys are zeroized on drop using `zeroize`.
2. **Database locking:** Verify database keys are cleared from memory upon app locking or exit.
3. **UI Responsiveness:** Ensure blocking SQLite and crypto operations run off the main Iced UI thread (using async tasks / `tokio::task::spawn_blocking`).

---

### Task 1: Restructure Workspace & Core Separation

**Files:**
- Create: `notas-core/Cargo.toml`, `notas-core/src/lib.rs`
- Modify: `src-tauri/Cargo.toml` (or move core logic to a shared library crate)

**Interfaces:**
- Consumes: Existing database models, security models (`src-tauri/src/security`, `src-tauri/src/db`).
- Produces: `notas_core` library crate providing secure persistence, notes repository, and encryption primitives.

- [ ] **Step 1: Create `notas-core` crate structure and move core logic**
- [ ] **Step 2: Verify existing tests pass against `notas-core`**
- [ ] **Step 3: Commit**

### Task 2: Implement Native Iced GUI Shell

**Files:**
- Create: `notas-ui/Cargo.toml`, `notas-ui/src/main.rs`, `notas-ui/src/app.rs`

**Interfaces:**
- Consumes: `notas-core` crate API.
- Produces: Native desktop executable binary.

- [ ] **Step 1: Setup `iced` application state and 3-column layout (Sidebar, Note List, Editor)**
- [ ] **Step 2: Connect note selection and folder navigation to `notas-core`**
- [ ] **Step 3: Implement rich text / markdown editing views in native Iced**
- [ ] **Step 4: Run application and verify native build**
- [ ] **Step 5: Commit**
