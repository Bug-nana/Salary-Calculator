#!/usr/bin/env zsh

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export HOME="$PROJECT_DIR/.home"
export XDG_CACHE_HOME="$PROJECT_DIR/.electron-cache"
export npm_config_cache="$PROJECT_DIR/.npm-cache"

mkdir -p "$HOME" "$XDG_CACHE_HOME" "$npm_config_cache"

cd "$PROJECT_DIR"
npm run build
