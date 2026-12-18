#!/usr/bin/env node
/*
  frame.mjs: score how "alive" an explainer's frames are, against the gradient-descent template (the user's quality bar).
  Node ≥ 18, no dependencies (decodes the PNG screenshots itself).

    bash beats.sh ml-viz/<slug>.html <shots>        # desktop 1440×900 screenshots first
    node frame.mjs <shots> [--json]

  Three numbers per beat, measured on the stage area (the top 78% of the frame: caption and control bar excluded):
    fill    share of the stage that isn't background. Low = a small figure in a black frame.
    colour  share of the stage in vivid colour (saturation > 35%). Low = white lines, grey boxes, text.
    change  how much the picture differs from the previous beat (mean |Δ luminance|, 0–255). Low = a static slide.
  The title card (first beat) and the recap (last beat) are not scored.

  Thresholds come from the gradient-descent template (fill 30%, colour 24%, change 12.5 on average) and the explainers the
  user found flat (attention, rag, cnn: fill 4–10%, colour 2–4%, change 4.5–7).
  Per-beat flags are hints: even the template has a few sparse beats (its opening). The averages are the gate. Exit code 1 if the averages miss a target.
*/
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const TARGET = { fill: 0.20, colour: 0.12, change: 8 };          // averages over the scored beats
const BEAT_MIN = { fill: 0.08, colour: 0.03, change: 2.5 };       // a single beat below these is flagged
const BG = [11, 13, 16], STAGE = 0.78, STEP = 4;                  // background #0b0d10; sample every 4th pixel

function decodePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let p = 8, w, h, depth, type; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; if (data[12]) throw new Error('interlaced PNG'); }
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || (type !== 2 && type !== 6)) throw new Error(`unsupported PNG (depth ${depth}, colour type ${type})`);
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, b = y ? px[dst - stride + x] : 0, c = x >= bpp && y ? px[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + x] = v & 255;
    }
  }
  return { w, h, bpp, px };
}

function measure(file) {
  const { w, h, bpp, px } = decodePNG(readFileSync(file));
  const H = Math.floor(h * STAGE), luma = []; let n = 0, fill = 0, colour = 0;
  for (let y = 0; y < H; y += STEP) for (let x = 0; x < w; x += STEP) {
    const i = (y * w + x) * bpp, r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    n++; luma.push(0.299 * r + 0.587 * g + 0.114 * b);
    if (Math.max(Math.abs(r - BG[0]), Math.abs(g - BG[1]), Math.abs(b - BG[2])) > 18) { fill++; if (mx && (mx - mn) / mx > 0.35) colour++; }
  }
  return { fill: fill / n, colour: colour / n, luma };
}

const dir = process.argv.slice(2).find(a => !a.startsWith('--'));
if (!dir) { console.error('usage: node frame.mjs <screenshots-dir> [--json]   (run beats.sh first)'); process.exit(2); }
const files = readdirSync(dir).filter(f => /^beat-\d+\.png$/.test(f)).sort();
if (files.length < 4) { console.error(`${dir}: need the beat-NN.png screenshots from beats.sh (found ${files.length})`); process.exit(2); }

const beats = files.map(f => ({ i: +f.match(/\d+/)[0], ...measure(join(dir, f)) }));
beats.forEach((b, k) => { const p = beats[k - 1]; b.change = p && p.luma.length === b.luma.length ? b.luma.reduce((s, v, j) => s + Math.abs(v - p.luma[j]), 0) / b.luma.length : null; });
const scored = beats.slice(1, -1);                                 // not the title card, not the recap
const avg = k => scored.reduce((s, b) => s + (b[k] ?? 0), 0) / scored.length;
const res = { fill: avg('fill'), colour: avg('colour'), change: avg('change') };

const ranges = list => { const out = []; for (const i of list) { const r = out[out.length - 1]; if (r && i === r[1] + 1) r[1] = i; else out.push([i, i]); } return out.map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(', '); };
const thin = scored.filter(b => b.fill < BEAT_MIN.fill).map(b => b.i);
const grey = scored.filter(b => b.colour < BEAT_MIN.colour).map(b => b.i);
const still = scored.filter(b => b.change !== null && b.change < BEAT_MIN.change).map(b => b.i);
const stillRuns = [];   // a beat that holds still is fine (a caption-only beat); two in a row is a slide show
for (let k = 1; k < still.length; k++) if (still[k] === still[k - 1] + 1) stillRuns.push(still[k - 1], still[k]);

const pass = res.fill >= TARGET.fill && res.colour >= TARGET.colour && res.change >= TARGET.change;
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ ...res, target: TARGET, pass, thin, grey, still: [...new Set(stillRuns)],
    beats: beats.map(({ luma, ...b }) => b) }, null, 1));
} else {
  const pct = v => (v * 100).toFixed(0).padStart(3) + '%', ok = (v, t) => v >= t ? 'ok  ' : 'LOW ';
  console.log(`frame ${dir}: ${scored.length} beats scored (title and recap skipped)`);
  console.log(`  fill   ${pct(res.fill)}   target ≥ ${pct(TARGET.fill)}   ${ok(res.fill, TARGET.fill)} (gradient descent: 30%)`);
  console.log(`  colour ${pct(res.colour)}   target ≥ ${pct(TARGET.colour)}   ${ok(res.colour, TARGET.colour)} (gradient descent: 24%)`);
  console.log(`  change ${res.change.toFixed(1).padStart(4)}   target ≥ ${String(TARGET.change).padStart(4)}   ${ok(res.change, TARGET.change)} (gradient descent: 12.5)`);
  if (thin.length) console.log(`  thin frames (stage < ${pct(BEAT_MIN.fill).trim()} filled): beats ${ranges(thin)}. Make the hero object bigger or move the camera in.`);
  if (grey.length) console.log(`  grey frames (< ${pct(BEAT_MIN.colour).trim()} colour): beats ${ranges(grey)}. Colour the hero by value instead of white lines and grey boxes.`);
  if (stillRuns.length) console.log(`  static stretches (picture barely changes beat to beat): beats ${ranges([...new Set(stillRuns)])}. Re-frame the camera or move something each beat.`);
  console.log(pass ? '  PASS: the frames are as full, colourful and alive as the quality bar.' : '  BELOW THE BAR: see style-guide § 5 (the frame) for how to fix it.');
}
process.exit(pass ? 0 : 1);
