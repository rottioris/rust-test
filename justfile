set shell := ["bash", "-cu"]

default:
    @just --list

setup:
    npm install

dev:
    npm run tauri dev

build:
    npm run tauri build

test:
    cargo test --manifest-path src-tauri/Cargo.toml
    npm run test -- --run

lint:
    cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
    npm run lint

fmt:
    cargo fmt --manifest-path src-tauri/Cargo.toml --all
    npm run format

fmt-check:
    cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check

audit:
    cargo audit
    npm audit --audit-level=high

verify: fmt-check lint test
    npm run tauri build -- --debug
