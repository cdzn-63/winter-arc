#!/bin/sh
# Refait le corps 3D et le moteur. Besoin : python3 (numpy scipy scikit-image) et npm install dans ce dossier.
set -e
cd "$(dirname "$0")"; export SORTIE="${SORTIE:-$(mktemp -d)}"; DEST="${1:-../..}"
python3 -I corps.py .0046 && python3 -I exporter.py
node compacter.mjs "$SORTIE/e.bin" "$SORTIE/os.json" "$DEST/corps3d.bin" 130000
node_modules/.bin/esbuild mouv3d.js --bundle --format=esm --minify --outfile="$DEST/mouv3d.js" --log-level=warning
