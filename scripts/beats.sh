#!/usr/bin/env bash
# beats.sh: screenshot every beat of an explainer and dump all captions as plain text.
#
#   bash beats.sh <explainer.html> <out-dir> [beat indices...] [--size WxH]
#
# Each screenshot is taken just after the beat's transition finishes (start + T + 0.4 s),
# which is the frame the viewer reads the caption against. With no indices, every beat is shot.
# Writes <out-dir>/beat-NN.png and <out-dir>/captions.txt (one line per beat, with computed numbers).
# Runs sequentially: parallel headless Chromes under software WebGL drop frames and give flaky shots.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
FILE="$1"; OUT="$2"; shift 2
SIZE="1440x900"; IDX=()
while [ $# -gt 0 ]; do
  case "$1" in --size) SIZE="$2"; shift 2;; *) IDX+=("$1"); shift;; esac
done
mkdir -p "$OUT"

node "$HERE/probe.mjs" "$FILE" --size "$SIZE" --eval "
  await wait(400); const g = window.__gd; g.setPlaying(false);
  return g.BEATS.map((b, i) => i + ' [' + (b.ch ?? '') + '] ' + String(typeof b.cap === 'function' ? b.cap() : b.cap).replace(/<[^>]+>/g, ''));
" > "$OUT/probe-captions.json"
python3 - "$OUT" <<'EOF'
import json, sys
out = sys.argv[1]
d = json.load(open(f"{out}/probe-captions.json"))
if d.get("errors"): print("PAGE ERRORS:", *d["errors"], sep="\n  ")
open(f"{out}/captions.txt", "w").write("\n".join(d.get("result") or []) + "\n")
print(f"{len(d.get('result') or [])} beats → {out}/captions.txt")
EOF

if [ ${#IDX[@]} -eq 0 ]; then
  N=$(python3 -c "import json;print(len(json.load(open('$OUT/probe-captions.json'))['result']))")
  IDX=($(seq 0 $((N-1))))
fi
for i in "${IDX[@]}"; do
  printf -v NN "%02d" "$i"
  node "$HERE/probe.mjs" "$FILE" --size "$SIZE" --screenshot "$OUT/beat-$NN.png" --eval "
    await wait(400); const g = window.__gd; g.setPlaying(false);
    const b = g.BEATS[$i]; g.seek(g.starts[$i] + b.T + 0.4); await wait(1100); return $i;
  " | python3 -c "import json,sys; d=json.load(sys.stdin); e=d.get('errors'); print('beat $NN', 'ERRORS: '+str(e) if e else 'ok')"
done
