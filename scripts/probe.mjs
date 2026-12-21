#!/usr/bin/env node
/*
  probe.mjs: drive a lesson in real headless Chrome (real time, so animation loops actually run).
  Node ≥ 22, no dependencies (uses the built-in WebSocket + Chrome DevTools Protocol).

  Usage:
    node probe.mjs lesson.html --eval "<async JS body>"     run a scenario, print its return value as JSON
    node probe.mjs lesson.html --monkey                     click/drag every control in real time, report errors
    node probe.mjs lesson.html --screenshot out.png [--full] [--theme light] [--size 1440x900] [--scroll '#visual']
  Any mode also takes:  --offline (no network: checks a bundled file)   --reduced-motion (prefers-reduced-motion: reduce)
                        --no-autoplay (block sound until a click, like a fresh browser; by default sound may autoplay, as after a click)

  Inside --eval these helpers exist:
    $(sel)                 document.querySelector
    wait(ms)               sleep (real time; rAF loops keep running)
    click(sel)             scroll element to center, then click it (a DOM click: not a user gesture)
    await tap(sel)         a real mouse click at the element's centre (a user gesture: unlocks sound, fullscreen…)
    await press(key)       a real key press on the focused element: 'Space', 'Enter', 'Tab', 'ArrowRight', 'p'…
    set(sel, value)        set an input/select value and fire input + change
    text(sel)              trimmed innerText
    tex(sel)               TeX source of the first KaTeX formula inside sel
    shot(path)             save a screenshot of the viewport now (many per run; one browser, so it's fast)
  Example:
    node probe.mjs ml-viz/kmeans.html --eval "click('#run'); await wait(3000); return text('#readout')"

  Output (stdout, JSON): { ready, result, errors[], warnings[] }   exit 1 if errors or not ready.
*/
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const flag = (name) => args.includes(name);
const file = args.find(a => !a.startsWith('--') && /\.html?$/i.test(a));
if (!file) { console.error('usage: node probe.mjs lesson.html [--eval JS | --monkey | --screenshot out.png]'); process.exit(2); }
const [W, H] = (opt('--size', '1440x900')).split('x').map(Number);
const theme = opt('--theme');
const url = pathToFileURL(resolve(file)).href + (theme ? `?theme=${theme}` : '');
const TIMEOUT = Number(opt('--timeout', 90000));

const CANDIDATES = ['chromium-browser', 'chromium', 'google-chrome', 'google-chrome-stable', 'chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
function which(cmd) {
  if (cmd.includes('/') || cmd.includes('\\')) return existsSync(cmd) ? cmd : null;
  for (const dir of (process.env.PATH || '').split(process.platform === 'win32' ? ';' : ':')) {
    const p = join(dir, cmd); if (existsSync(p)) return p;
  }
  return null;
}
const browserPath = CANDIDATES.map(which).find(Boolean);
if (!browserPath) { console.log(JSON.stringify({ ready: false, errors: ['no Chrome/Chromium found'] })); process.exit(1); }

const profile = mkdtempSync(join(tmpdir(), 'mlviz-probe-'));
const chrome = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', ...(flag('--no-autoplay') ? [] : ['--autoplay-policy=no-user-gesture-required']), '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-extensions', `--window-size=${W},${H}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] });
const killAll = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
const hardStop = setTimeout(() => { console.log(JSON.stringify({ ready: false, errors: ['probe timed out'] })); killAll(); process.exit(1); }, TIMEOUT);

const wsBrowser = await new Promise((res, rej) => {
  let buf = '';
  chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) res(m[1]); });
  chrome.on('exit', c => rej(new Error('chrome exited ' + c)));
});
const port = new URL(wsBrowser).port;
const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));

let id = 0; const pending = new Map(); const errors = []; const consoleErrors = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errors.push((d.exception && d.exception.description || d.text).split('\n')[0] + ` @${d.lineNumber}:${d.columnNumber}`); }
  if (m.method === 'Runtime.bindingCalled' && m.params.name === '__probeShot') takeShot(m.params.payload);
  if (m.method === 'Runtime.bindingCalled' && m.params.name === '__probeTap') realTap(m.params.payload);
  if (m.method === 'Runtime.bindingCalled' && m.params.name === '__probeKey') realKey(m.params.payload);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 200));
});
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text).split('\n')[0]);
  return r.result.value;
};

// shot(path) inside --eval: the page calls a CDP binding, node captures the screenshot, then resolves the page's promise
async function realTap(payload) {   // a real mouse press + release (counts as a user gesture, unlike el.click())
  const { x, y } = JSON.parse(payload);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  send('Runtime.evaluate', { expression: 'window.__probeTapDone && window.__probeTapDone()' });
}
async function realKey(name) {
  const K = { Space: [' ', 'Space', 32, ' '], Enter: ['Enter', 'Enter', 13, '\r'], Tab: ['Tab', 'Tab', 9], ArrowRight: ['ArrowRight', 'ArrowRight', 39], ArrowLeft: ['ArrowLeft', 'ArrowLeft', 37], Escape: ['Escape', 'Escape', 27] };
  const [key, code, vk, txt] = K[name] || [name, 'Key' + name.toUpperCase(), name.toUpperCase().charCodeAt(0), name];
  const o = { key, code, windowsVirtualKeyCode: vk };
  await send('Input.dispatchKeyEvent', { type: txt ? 'keyDown' : 'rawKeyDown', ...o, ...(txt ? { text: txt } : {}) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...o });
  send('Runtime.evaluate', { expression: 'window.__probeKeyDone && window.__probeKeyDone()' });
}
async function takeShot(path) {
  try { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(path, Buffer.from(r.data, 'base64')); }
  catch (e) { errors.push('shot: ' + e.message); }
  send('Runtime.evaluate', { expression: 'window.__probeShotDone && window.__probeShotDone()' });
}
await send('Runtime.enable'); await send('Page.enable');
await send('Runtime.addBinding', { name: '__probeShot' });
await send('Runtime.addBinding', { name: '__probeTap' });
await send('Runtime.addBinding', { name: '__probeKey' });
if (flag('--offline')) { await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); }
if (flag('--reduced-motion')) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 768 });
await send('Page.navigate', { url });
let ready = false;
for (let t = 0; t < 150 && !ready; t++) { await new Promise(r => setTimeout(r, 100)); try { ready = await evaluate("window.MLViz ? document.documentElement.dataset.ready === '1' : (document.readyState === 'complete' && performance.now() > 1500)"); } catch {} }

const HELPERS = `
  const $ = (s) => document.querySelector(s);
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const click = (s) => { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error('click: no element ' + s); e.scrollIntoView({ block: 'center' }); e.click(); };
  const set = (s, v) => { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error('set: no element ' + s); e.scrollIntoView({ block: 'center' });
    if (e.type === 'checkbox') e.checked = !!v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const text = (s) => { const e = $(s); return e ? e.innerText.trim() : null; };
  const tex = (s) => { const a = document.querySelector(s + ' annotation'); return a ? a.textContent : null; };
  const shot = (path) => new Promise(r => { window.__probeShotDone = r; window.__probeShot(path); });
  const press = (k) => new Promise(r => { window.__probeKeyDone = r; window.__probeKey(k); });
  const tap = (s) => { const e = typeof s === 'string' ? $(s) : s; if (!e) throw new Error('tap: no element ' + s); e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect(); return new Promise(res => { window.__probeTapDone = res; window.__probeTap(JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 })); }); };`;

const MONKEY = `
  let n = 0;
  for (const s of document.querySelectorAll('select')) { s.scrollIntoView({ block: 'center' }); for (const o of s.options) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); n++; await wait(250); } }
  for (const r of document.querySelectorAll('input[type=range]')) { r.scrollIntoView({ block: 'center' });
    for (const v of [r.min, r.max, (Number(r.min) + Number(r.max)) / 2]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); n++; await wait(120); }
    r.value = r.defaultValue; r.dispatchEvent(new Event('input', { bubbles: true })); }
  for (const c of document.querySelectorAll('input[type=checkbox]')) { click(c); await wait(200); click(c); n++; await wait(100); }
  for (const t of document.querySelectorAll('input[type=number], input[type=text]')) for (const v of ['', 'abc', '-1e9', '3']) { set(t, v); n++; await wait(50); }
  for (const b of document.querySelectorAll('button')) { if (b.disabled || !b.offsetParent) continue; click(b); n++; await wait(400); }
  // let anything that was started (training, playback) run for a while: errors inside animation loops show up here
  await wait(2500);
  if ($('#theme-toggle')) { click('#theme-toggle'); await wait(400); click('#theme-toggle'); await wait(300); }
  for (const s of document.querySelectorAll('.stage canvas, .stage svg')) { const r = s.getBoundingClientRect(); if (!r.width) continue; s.scrollIntoView({ block: 'center' });
    const r2 = s.getBoundingClientRect(), x = r2.left + r2.width * 0.45, y = r2.top + r2.height * 0.55;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'click']) s.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
    n++; await wait(200); }
  return { interactions: n };`;

const out = { ready, result: null, errors, warnings: [] };
try {
  if (flag('--monkey')) out.result = await evaluate(`(async () => { ${HELPERS} ${MONKEY} })()`);
  const body = opt('--eval');
  if (body) out.result = await evaluate(`(async () => { ${HELPERS}\n${body}\n})()`);
  const shot = opt('--screenshot');
  if (shot) {
    const sel = opt('--scroll');
    if (sel) { await evaluate(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({block:'start'})`); await new Promise(r => setTimeout(r, 900)); }
    let clip;
    if (flag('--full')) {
      const h = await evaluate('document.documentElement.scrollHeight');
      await evaluate('window.scrollTo(0, 0)');
      // reveal-on-scroll content must be visible in a full-page capture
      await evaluate("document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'))");
      await new Promise(r => setTimeout(r, 700));
      clip = { x: 0, y: 0, width: W, height: Math.min(h, 16000), scale: 1 };
    }
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
    writeFileSync(shot, Buffer.from(r.data, 'base64')); out.screenshot = resolve(shot);
  }
  const ds = await evaluate('({ e: document.documentElement.dataset.errors, w: document.documentElement.dataset.warnings })');
  for (const e of JSON.parse(ds.e || '[]')) if (!errors.some(x => x.includes(e.split(' @')[0].slice(0, 40)))) errors.push(e);
  out.warnings = JSON.parse(ds.w || '[]');
} catch (e) { errors.push('probe: ' + e.message); }
for (const c of consoleErrors) if (!errors.some(x => c.includes(x.split(' @')[0].slice(0, 40)))) errors.push('console.error: ' + c);
console.log(JSON.stringify(out, null, 2));
clearTimeout(hardStop); ws.close(); killAll();
process.exit(errors.length || !ready ? 1 : 0);
