#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

VERSION="$(python3 -c "import json; print(json.load(open('manifest.json', encoding='utf-8'))['version'])")"
OUT_DIR="$ROOT_DIR/dist"
OUT_ZIP="$OUT_DIR/sidepanel-text-collector-v${VERSION}.zip"

mkdir -p "$OUT_DIR"
rm -f "$OUT_ZIP"

# 仅打包扩展运行时必需文件，排除 README、商店素材、隐私文档、隐藏文件等
zip -r "$OUT_ZIP" \
  manifest.json \
  background.js \
  content.js \
  obsidian.js \
  sidepanel.html \
  sidepanel.css \
  sidepanel.js \
  icons \
  _locales \
  -x "*.DS_Store" "*__MACOSX*"

echo "✅ Packed Chrome Web Store release: $OUT_ZIP"
ls -lh "$OUT_ZIP"
echo "📦 Contents:"
unzip -l "$OUT_ZIP"
