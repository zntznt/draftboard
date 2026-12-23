#!/bin/bash
# The suite was written in a workspace with fixed paths. Until the scripts are made path-independent,
# this recreates those paths from a checkout of the repository:
#   /home/claude/rw-forge        -> the repository root (the app)
#   /home/claude/rw-forge-tests  -> tests/
#   /tmp/libs/...                -> the vendored libraries, in the npm package layout the tests expect
#   /tmp/allpacks.js, /tmp/blank.html -> tests/support/
# Needs: node with playwright, python3 with playwright (and its chromium), tesseract-ocr, numpy, pillow.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SUDO=""; [ -w /home ] || SUDO="sudo"
$SUDO mkdir -p /home/claude
for d in /home/claude/rw-forge /home/claude/rw-forge-tests; do
  if [ -d "$d" ] && [ ! -L "$d" ]; then echo "$d is a real folder; move it aside first" >&2; exit 1; fi
done
$SUDO ln -sfn "$ROOT" /home/claude/rw-forge
$SUDO ln -sfn "$ROOT/tests" /home/claude/rw-forge-tests
mkdir -p /tmp/libs/jspdf-4.2.1/package/dist /tmp/libs/svg2pdf.js-2.9.0/package/dist /tmp/libs/jszip/package/dist
cp "$ROOT/vendor/jspdf.umd.min.js" /tmp/libs/jspdf-4.2.1/package/dist/
cp "$ROOT/vendor/svg2pdf.umd.min.js" /tmp/libs/svg2pdf.js-2.9.0/package/dist/
cp "$ROOT/vendor/jszip.min.js" /tmp/libs/jszip/package/dist/
cp "$ROOT/vendor/jspdf.umd.min.js" "$ROOT/vendor/svg2pdf.umd.min.js" "$ROOT/vendor/jszip.min.js" /tmp/libs/
cp "$ROOT/tests/support/allpacks.js" "$ROOT/tests/support/blank.html" /tmp/
# a JSON Schema validator for d42 (optional: d42 skips that part without it)
[ -d /tmp/ajv/node_modules/ajv ] || (mkdir -p /tmp/ajv && cd /tmp/ajv && npm init -y >/dev/null && npm i ajv@8 >/dev/null 2>&1) || echo "ajv not installed; d42 will skip schema validation"
echo "paths ready: run tests/run_all.sh"
