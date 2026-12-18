#!/usr/bin/env bash
set -e
echo "Installing rustup..."
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
echo "Source cargo env..."
source "$HOME/.cargo/env"
rustc --version
cargo --version
echo "Rust installed successfully!"
