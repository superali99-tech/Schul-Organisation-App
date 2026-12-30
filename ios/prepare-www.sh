#!/bin/sh
# Kopiert die Web-Oberfläche in das iOS-Projekt (vor „xcodegen generate“ bzw. dem Bauen ausführen).
set -e
cd "$(dirname "$0")"
SRC=../app/src/main/assets/www
rm -rf build
mkdir -p build/full build/kids
cp -R "$SRC" build/full/www
cp -R "$SRC" build/kids/www
printf "/* Ausgabe dieser App: Schulplan Kids */\nvar EDITION = 'kids';\n" > build/kids/www/js/edition-flag.js
# Max-Abo: Max-Ansicht für Schulplan (max.html)
node ../tools/bundle.js --abo full build/full
# WebM-Videos braucht iOS nicht (MP4 wird abgespielt)
find build -name '*.webm' -delete
echo "www für Schulplan und Schulplan Kids vorbereitet."
