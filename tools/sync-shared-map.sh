#!/usr/bin/env bash
# מסנכרן את המפה המשותפת (המקור היחיד: Hadabadra/Mikvaot/shared) אל guides/_shared/map/.
# שימוש: tools/sync-shared-map.sh [נתיב-מקומי-ל-Mikvaot]   — בלי נתיב מוריד מ-raw.githubusercontent.com
set -euo pipefail
cd "$(dirname "$0")/.."
dst=guides/_shared/map; mkdir -p "$dst"
for f in map-core/map-core.js map-core/map-ui.js map-files/map-files.js; do
  if [ -n "${1:-}" ]; then cp "$1/shared/$f" "$dst/$(basename "$f")"
  else curl -fsSL "https://raw.githubusercontent.com/Hadabadra/Mikvaot/main/shared/$f" -o "$dst/$(basename "$f")"; fi
done
echo "סונכרן: map-ui $(grep -o "VERSION = '[^']*'" $dst/map-ui.js) · map-files $(grep -o "VERSION: '[^']*'" $dst/map-files.js)"
