#!/bin/sh
set -e
SOURCE=/Users/pamacat/PaKa/PaKaRandom/PaKaRandom/Assets.xcassets/AppIcon.appiconset/AppIcon.png
OUT=public/icons
mkdir -p "$OUT"
sips -s format png -z 180 180 "$SOURCE" --out "$OUT/apple-touch-icon.png" >/dev/null
sips -s format png -z 192 192 "$SOURCE" --out "$OUT/icon-192.png" >/dev/null
sips -s format png -z 512 512 "$SOURCE" --out "$OUT/icon-512.png" >/dev/null
sips -s format png -z 410 410 "$SOURCE" --out "$OUT/icon-maskable-512.png" >/dev/null
sips --padToHeightWidth 512 512 --padColor 5878E8 "$OUT/icon-maskable-512.png" >/dev/null
sips -s format png -z 32 32 "$SOURCE" --out "$OUT/favicon-32.png" >/dev/null
