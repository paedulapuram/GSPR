#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
python3 -m http.server 4487 --bind 127.0.0.1 --directory dist >/dev/null 2>&1 &
room=$!
trap 'kill "$room" 2>/dev/null || true' EXIT
sleep 1
if ! kill -0 "$room" 2>/dev/null; then
  echo 'Could not start the room on port 4487. Close any previous launcher before retrying.'
  exit 1
fi
echo 'Sign into the local room and select AI assistant. Copy the key below. Keep this window open.'
open http://127.0.0.1:4487/
node assistant/server.cjs
