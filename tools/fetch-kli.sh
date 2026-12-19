#!/usr/bin/env bash
# 7.11.0 (#1081): לשון הקודש נטען בתוך עינים למקרא (kli/, ר׳ shell/study-reader.js).
# לא שומרים את הקבצים בגיט — בכל אריזה מורידים את החבילה העדכנית מ-Hadabadra/KLI-MULON ומחלצים.
# שימוש: tools/fetch-kli.sh [package.otzplugin]   (בלי ארגומנט — הגרסה האחרונה ב-Releases)
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
if [[ $# -ge 1 ]]; then cp "$1" "$tmp/kli.zip"
elif command -v gh >/dev/null && gh release download -R Hadabadra/KLI-MULON -p 'milon-klei-kodesh-*.otzplugin' -D "$tmp" --clobber 2>/dev/null; then mv "$tmp"/*.otzplugin "$tmp/kli.zip"
else
  url="$(curl -fsSL https://api.github.com/repos/Hadabadra/KLI-MULON/releases/latest | grep -o '"browser_download_url": *"[^"]*milon-klei-kodesh-[^"]*\.otzplugin"' | head -1 | sed 's/.*"\(http[^"]*\)"/\1/')"
  curl -fsSL "$url" -o "$tmp/kli.zip"
fi
rm -rf kli && mkdir -p kli
unzip -q "$tmp/kli.zip" -d kli
# מה שלא שייך לתצוגה בתוך עינים למקרא: מניפסט (התוסף המארח הוא עינים למקרא), דף הרקע, צילומי חנות
rm -rf kli/manifest.json kli/background.html kli/js/bg.js kli/store-screenshots kli/tests kli/tools kli/docs
grep -q 'KLI_EMBED' kli/index.html || { echo "::warning::חבילת לשון הקודש ישנה מ-4.26.0 — אין בה מצב הטמעה"; }
echo "לשון הקודש חולץ ל-kli/ ($(du -sh kli | cut -f1))"
rm -rf "$tmp"
