#!/usr/bin/env bash
# beats.sh: screenshot every beat of an explainer and dump all captions as plain text.
#
#   bash beats.sh <explainer.html> <out-dir> [beat indices...] [--size WxH]
#
# Each screenshot is taken just after the beat's transition finishes (start + T + 0.4 s),
# which is the frame the viewer reads the caption against. With no indices, every beat is shot.
# Writes <out-dir>/beat-NN.png and <out-dir>/captions.txt (one line per beat, with computed numbers).
# One headless Chrome for the whole run, beats shot one after another (parallel software-WebGL
# browsers drop frames, so this stays sequential, but it no longer pays a browser launch per beat).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
FILE="$1"; OUT="$2"; shift 2
SIZE="1440x900"; IDX=()
while [ $# -gt 0 ]; do
  case "$1" in --size) SIZE="$2"; shift 2;; *) IDX+=("$1"); shift;; esac
done
mkdir -p "$OUT"
OUT_ABS="$(cd "$OUT" && pwd)"
LIST="[${IDX[*]:-}]"; LIST="${LIST// /,}"

node "$HERE/probe.mjs" "$FILE" --size "$SIZE" --timeout 600000 --eval "
  await wait(400); const g = window.__gd; g.setPlaying(false);
  const caps = g.BEATS.map((b, i) => i + ' [' + (b.ch ?? '') + '] ' + String(typeof b.cap === 'function' ? b.cap() : b.cap).replace(/<[^>]+>/g, ''));
  const want = $LIST; const idx = want.length ? want : g.BEATS.map((_, i) => i);
  for (const i of idx) {
    const b = g.BEATS[i]; g.seek(g.starts[i] + b.T + 0.4); await wait(900);
    await shot('$OUT_ABS/beat-' + String(i).padStart(2, '0') + '.png');
  }
  return { caps, shot: idx.length };
" > "$OUT/probe-captions.json" || true
python3 - "$OUT" <<'EOF'
import json, sys
out = sys.argv[1]
d = json.load(open(f"{out}/probe-captions.json"))
if d.get("errors"): print("PAGE ERRORS:", *d["errors"], sep="\n  ")
r = d.get("result") or {}
open(f"{out}/captions.txt", "w").write("\n".join(r.get("caps") or []) + "\n")
print(f"{len(r.get('caps') or [])} beats → {out}/captions.txt · {r.get('shot', 0)} screenshots → {out}/beat-NN.png")
sys.exit(1 if d.get("errors") or not d.get("ready") else 0)
EOF
