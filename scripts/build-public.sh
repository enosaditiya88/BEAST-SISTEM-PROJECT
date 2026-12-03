#!/bin/sh
set -eu
out=${1:-site}
mkdir -p "$out/assets" "$out/vendor"
cp public/*.html public/*.css public/beast.png "$out/"
cp dist/checklist-alat.html dist/gear.js dist/gear-catalog.js dist/gear-pdf.js dist/gear.css dist/styles.css "$out/"
cp dist/assets/beast.png dist/assets/beast-pattern.webp "$out/assets/"
cp dist/vendor/pdf-lib.mjs dist/vendor/pdf-lib-LICENSE.md "$out/vendor/"
