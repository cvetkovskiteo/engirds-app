#!/bin/bash
# Double-click this file to start Test Market.
# It keeps running in this window; close the window (or press Control-C) to stop the app.

cd "$(dirname "$0")" || exit 1
ROOT="$(pwd)"
NODE_VERSION="v26.14.0"
NODE_DIR="$ROOT/.runtime/node"

printf '\033]0;Test Market\007'
echo ""
echo "  T E S T   M A R K E T"
echo "  Starting up. The app opens in your browser when it is ready."
echo ""

pause_and_exit() {
  echo ""
  read -r -p "Press Return to close this window." _
  exit 1
}

# 1. Node.js: use the portable copy in .runtime/node (downloaded once, nothing installed on the Mac).
if [ ! -x "$NODE_DIR/bin/node" ]; then
  ARCH="$(uname -m)"
  [ "$ARCH" = "x86_64" ] && ARCH="x64"
  FILE="node-$NODE_VERSION-darwin-$ARCH.tar.gz"
  TMP="$(mktemp -d)"
  echo "Downloading Node.js $NODE_VERSION from nodejs.org (one time, about 60 MB)..."
  if ! curl -fL --progress-bar "https://nodejs.org/dist/$NODE_VERSION/$FILE" -o "$TMP/$FILE" \
     || ! curl -fsSL "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt" \
     || ! (cd "$TMP" && grep " $FILE\$" SHASUMS256.txt | shasum -a 256 -c - >/dev/null); then
    echo "Could not download Node.js. Check the internet connection, then double-click again."
    rm -rf "$TMP"
    pause_and_exit
  fi
  mkdir -p "$ROOT/.runtime"
  tar -xzf "$TMP/$FILE" -C "$ROOT/.runtime" && rm -rf "$NODE_DIR" && mv "$ROOT/.runtime/node-$NODE_VERSION-darwin-$ARCH" "$NODE_DIR"
  rm -rf "$TMP"
fi
export PATH="$NODE_DIR/bin:$PATH"

# 2. Packages (first run only).
if [ ! -d node_modules ]; then
  echo "Installing packages (first run only, about a minute)..."
  npm install || { echo "Installing packages failed. Check the internet connection, then double-click again."; pause_and_exit; }
fi

# 3-5. Migrations, seed, build if needed, web server + worker, open the browser.
npm run --silent start:all || pause_and_exit
