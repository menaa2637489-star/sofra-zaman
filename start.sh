#!/usr/bin/env sh
cd "$(dirname "$0")" || exit 1
echo "Sofra Zaman server -> http://localhost:${PORT:-3000}"
exec node server.js
