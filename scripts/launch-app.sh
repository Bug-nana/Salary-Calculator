#!/usr/bin/env zsh

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export HOME="$PROJECT_DIR/.home"
export XDG_CACHE_HOME="$PROJECT_DIR/.electron-cache"
export npm_config_cache="$PROJECT_DIR/.npm-cache"

mkdir -p "$HOME" "$XDG_CACHE_HOME" "$npm_config_cache"

cd "$PROJECT_DIR"

ELECTRON_VERSION_FILE="$PROJECT_DIR/.electron-runtime-version"

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install
fi

ELECTRON_VERSION="$(node -p "require('./node_modules/electron/package.json').version")"
CURRENT_REBUILD_VERSION=""

if [ -f "$ELECTRON_VERSION_FILE" ]; then
  CURRENT_REBUILD_VERSION="$(cat "$ELECTRON_VERSION_FILE")"
fi

if [ "$CURRENT_REBUILD_VERSION" != "$ELECTRON_VERSION" ]; then
  echo "Rebuilding native modules for Electron $ELECTRON_VERSION..."
  npm run rebuild:native
  printf '%s' "$ELECTRON_VERSION" > "$ELECTRON_VERSION_FILE"
fi

if [ ! -f dist/index.html ] || [ ! -f dist-electron/electron/main.js ]; then
  echo "Building app..."
  npm run build
fi

if ! node scripts/verify-paths.mjs --quiet; then
  echo "Detected invalid build paths. Rebuilding app..."
  npm run build
fi

exec ./node_modules/.bin/electron dist-electron/electron/main.js
