#!/usr/bin/env node
// What does this 3D page really cost? Opens it in Chrome and counts the work that reaches the GPU.
//
//   node measure.mjs <url>                 measure the page
//   node measure.mjs <url> --compare       measure it, measure it again with boost.js, compare the pictures
//   node measure.mjs <url> --before <url2> compare two versions of a page (old, new)
//
// Options: --size 1440x900  --dpr 2  --seconds 3  --wait 4  --head (a real window: real GPU numbers)
//          --boost-dpr 1.5  --boost-fps 30  --out <folder for the pictures>  --json
// Needs Node 22 and Chrome (or CHROME_PATH). No packages.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const url = args.find((a, i) => /^(https?|file):/.test(a) && args[i - 1] !== '--before');
if (!url) { console.error('usage: node measure.mjs <url> [--compare | --before <old url>] [--dpr 2] [--head] [--json]'); process.exit(2); }
if (typeof WebSocket === 'undefined') { console.error('Node 22 or newer is needed.'); process.exit(2); }
const [width, height] = value('size', '1440x900').split('x').map(Number);
const dpr = Number(value('dpr', 2)), seconds = Number(value('seconds', 3)), wait = Number(value('wait', 4));
const out = value('out', null), here = dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- runs in the page, before its code
function counter() {
  const now = performance.now.bind(performance), dateNow = Date.now, raf = window.requestAnimationFrame.bind(window);
  const C = (window.__cost = { refreshes: 0, drawn: 0, calls: 0, triangles: 0, screenPixels: 0, passPixels: 0, passes: 0, gpu: [], queries: 0, canvases: new Set(), noTimer: false });
  let stamp = -1, drewAt = -1, frozen = null, offset = 0;
  // a clock that can be stopped, so two runs can be photographed at the same moment
  performance.now = () => (frozen ?? now()) - (frozen === null ? offset : 0);
  Date.now = () => (frozen === null ? dateNow() : C.date + Math.round(frozen));
  C.date = dateNow();
  C.freeze = (t) => { frozen = t; };
  C.reset = () => Object.assign(C, { refreshes: 0, drawn: 0, calls: 0, triangles: 0, screenPixels: 0, passPixels: 0, passes: 0, gpu: [], from: now() });
  C.elapsed = () => (now() - C.from) / 1000;
  C.reset();
  const states = new WeakMap(), live = [];
  const of = (gl) => { let s = states.get(gl); if (!s) { states.set(gl, (s = { fbo: null, seen: new Set(), at: -1, open: null, wait: [], ext: undefined })); live.push(gl); if (gl.canvas) C.canvases.add(gl.canvas); } return s; };
  const drew = (gl, triangles) => {
    const s = of(gl);
    if (s.at !== stamp) { s.at = stamp; s.seen.clear(); }
    if (!s.seen.has(s.fbo)) {
      s.seen.add(s.fbo); C.passes++;
      const v = gl.getParameter(gl.VIEWPORT), area = v[2] * v[3]; C.passPixels += area; if (!s.fbo) C.screenPixels += area;
    }
    if (drewAt !== stamp) { drewAt = stamp; C.drawn++; }
    C.calls++; C.triangles += triangles;
  };
  const count = (gl, mode, n) => (mode === gl.TRIANGLES ? n / 3 : mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN ? Math.max(n - 2, 0) : 0);
  // GPU time of the drawing done in one callback, where the browser offers it
  const start = (gl) => {
    const s = of(gl); if (s.open || C.noTimer || !inside) return;
    if (s.ext === undefined) s.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (!s.ext || !gl.createQuery) { C.noTimer = true; return; }
    const q = gl.createQuery(); try { gl.beginQuery(s.ext.TIME_ELAPSED_EXT, q); s.open = q; s.stamp = stamp; } catch { C.noTimer = true; }
  };
  const stop = () => { for (const gl of live) { const s = of(gl); if (s.open) { gl.endQuery(s.ext.TIME_ELAPSED_EXT); s.wait.push([s.stamp, s.open]); s.open = null; } } };
  const collect = () => { for (const gl of live) { const s = of(gl); while (s.wait.length && gl.getQueryParameter(s.wait[0][1], gl.QUERY_RESULT_AVAILABLE)) { const [at, q] = s.wait.shift(); if (!gl.getParameter(s.ext.GPU_DISJOINT_EXT)) C.gpu.push([at, gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6]); gl.deleteQuery(q); } } };
  let inside = 0;
  window.requestAnimationFrame = (f) => raf((t) => {
    if (t !== stamp) { stamp = t; C.refreshes++; collect(); }
    inside++; try { f(frozen === null ? t - offset : frozen); } finally { inside--; if (!inside) stop(); }
  });
  for (const K of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!K) continue; const p = K.prototype, bind = p.bindFramebuffer;
    p.bindFramebuffer = function (slot, b) { if (slot !== 0x8ca8) of(this).fbo = b; return bind.call(this, slot, b); };
    const wrap = (name, tri) => { const f = p[name]; if (f) p[name] = function (...a) { start(this); drew(this, tri(this, a)); return f.apply(this, a); }; };
    wrap('drawArrays', (g, a) => count(g, a[0], a[2])); wrap('drawElements', (g, a) => count(g, a[0], a[1]));
    wrap('drawArraysInstanced', (g, a) => count(g, a[0], a[2]) * a[3]); wrap('drawElementsInstanced', (g, a) => count(g, a[0], a[1]) * a[4]);
    wrap('drawRangeElements', (g, a) => count(g, a[0], a[3]));
  }
  C.read = () => {
    const s = C.elapsed(), byFrame = {}; for (const [at, ms] of C.gpu) byFrame[at] = (byFrame[at] ?? 0) + ms;
    const g = Object.values(byFrame).sort((a, b) => a - b), d = Math.max(C.drawn, 1), r = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;
    return { drawnFps: r(C.drawn / s), refreshFps: r(C.refreshes / s), megapixelsPerSecond: r(C.screenPixels / s / 1e6), megapixelsAllPassesPerFrame: r(C.passPixels / d / 1e6, 2), megapixelsAllPassesPerSecond: r(C.passPixels / s / 1e6), passesPerFrame: r(C.passes / d), drawCallsPerFrame: Math.round(C.calls / d), trianglesPerFrame: Math.round(C.triangles / d), gpuMsPerFrame: g.length > 4 ? r(g[g.length >> 1], 2) : null };
  };
}

// ---------------------------------------------------------------- Chrome over its own protocol
const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && existsSync(p));
if (!chrome) { console.error('Chrome was not found. Set CHROME_PATH to it.'); process.exit(2); }
const profile = mkdtempSync(join(tmpdir(), 'boost-'));
const proc = spawn(chrome, ['--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--enable-webgl-developer-extensions', '--enable-unsafe-swiftshader', ...(flag('head') ? [] : ['--headless=new']), ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endpoint = await new Promise((resolve, reject) => {
  let text = ''; const timer = setTimeout(() => reject(new Error(`Chrome did not start.\n${text}`)), 20000);
  proc.stderr.on('data', (d) => { text += d; const m = text.match(/ws:\/\/\S+/); if (m) { clearTimeout(timer); resolve(m[0]); } });
});
const ws = new WebSocket(endpoint); await new Promise((r) => { ws.onopen = r; });
let id = 0; const pending = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data), p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); } };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { pending.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

async function open(address, scripts, inspect) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const tell = (m, p) => send(m, p, sessionId);
  const run = async (expression) => { const r = await tell('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await tell('Page.enable'); await tell('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false });
  for (const source of scripts) await tell('Page.addScriptToEvaluateOnNewDocument', { source });
  await tell('Page.navigate', { url: address });
  const picture = async () => (await tell('Page.captureScreenshot', { format: 'png' })).data;
  try { return await inspect(run, picture); } finally { await send('Target.closeTarget', { targetId }); }
}

async function measure(address, boost) {
  const scripts = [`(${counter})()`];
  if (boost) scripts.push(`window.BOOST={dpr:${Number(value('boost-dpr', 1.5))},fps:${Number(value('boost-fps', 30))}};`, readFileSync(join(here, 'boost.js'), 'utf8'));
  return open(address, scripts, async (run, picture) => {
    await sleep(wait * 1000);
    const pass = async (s) => { await run('__cost.reset()'); await sleep(s * 1000); return run('__cost.read()'); };
    const seen = await pass(seconds);
    const canvas = await run(`(()=>{const c=[...__cost.canvases].filter(c=>c.isConnected).sort((a,b)=>b.width*b.height-a.width*a.height)[0];if(!c)return null;const r=c.getBoundingClientRect();return{buffer:c.width+' x '+c.height,css:Math.round(r.width)+' x '+Math.round(r.height),fixed:(()=>{for(let e=c;e;e=e.parentElement)if(getComputedStyle(e).position==='fixed')return true;return false})()}})()`);
    // still drawing when the visitor has scrolled past it?
    let offscreen = null;
    if (canvas && !canvas.fixed && (await run('document.documentElement.scrollHeight>innerHeight*2.2'))) { await run('scrollTo(0,document.documentElement.scrollHeight)'); await sleep(900); offscreen = (await pass(1.2)).drawnFps; await run('scrollTo(0,0)'); await sleep(900); }
    // stop the clock at a fixed moment, let the page settle, take the picture; then see if it still moves
    const settle = (n) => run(`new Promise(r=>{let n=${n};const f=()=>--n?requestAnimationFrame(f):r();requestAnimationFrame(f)})`);
    if (boost) await run('__boost.set.fps=0');
    await run(`__cost.freeze(${(wait + seconds + 6) * 1000})`); await settle(24);
    const first = await picture(); await settle(40); const second = await picture();
    return { ...seen, canvas, drawnFpsOffScreen: offscreen, first, second };
  });
}
/** share of the picture that differs, both scaled to the same small size */
const difference = (a, b) => open('about:blank', [], async (run) => run(`(async()=>{const load=async s=>{const i=new Image;i.src='data:image/png;base64,'+s;await i.decode();const c=new OffscreenCanvas(480,${Math.round((480 * height) / width)}),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return x.getImageData(0,0,c.width,c.height).data};const A=await load(${JSON.stringify(a)}),B=await load(${JSON.stringify(b)});let far=0,sum=0;for(let i=0;i<A.length;i+=4){const d=(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2]))/3;sum+=d;if(d>20)far++}const n=A.length/4;return{changedPercent:Math.round(far/n*1e4)/100,averageStep:Math.round(sum/n*100)/100}})()`));

const report = {};
try {
  const old = value('before', null), two = flag('compare') || old;
  const before = await measure(old ?? url, false);
  const pictures = { before: before.first };
  if (!before.drawnFps && !before.canvas) report.note = 'No WebGL drawing was seen. The page may use WebGPU, draw in a worker, or need more time (--wait).';
  before.movesWithTheClockStopped = (await difference(before.first, before.second)).changedPercent > 0.05;
  const strip = ({ first, second, ...rest }) => rest;
  if (!two) Object.assign(report, strip(before));
  else {
    const after = await measure(url, !old); pictures.after = after.first;
    // the same page twice: how much does it differ from itself?
    const again = await measure(old ?? url, false), noise = await difference(before.first, again.first), look = await difference(before.first, after.first);
    report.before = strip(before); report.after = strip(after);
    const cut = (k) => (before[k] ? Math.round((1 - after[k] / before[k]) * 100) : null);
    report.saved = { pixelsPerSecondPercent: cut('megapixelsAllPassesPerSecond'), pixelsPerFramePercent: cut('megapixelsAllPassesPerFrame'), drawnFramesPercent: cut('drawnFps'), gpuMsPerFramePercent: cut('gpuMsPerFrame'), gpuTimePerSecondPercent: before.gpuMsPerFrame && after.gpuMsPerFrame ? Math.round((1 - (after.gpuMsPerFrame * after.drawnFps) / (before.gpuMsPerFrame * before.drawnFps)) * 100) : null };
    report.look = { ...look, sameLook: look.changedPercent <= Math.max(1, noise.changedPercent * 1.5), pageDiffersFromItselfPercent: noise.changedPercent };
    if (before.drawnFps < before.refreshFps * 0.9 || before.refreshFps < 50) report.saved.note = 'This machine could not hold 60 frames before, so numbers per second mislead: read the ones per frame.';
    if (before.movesWithTheClockStopped) { report.look.sameLook = null; report.look.note = 'Something moves without reading the clock (a fixed step per frame, random grain, a video), so the two pictures are from different moments. Judge them by eye.'; }
    else if (noise.changedPercent > 5) report.look.note = 'The page differs a lot from itself between two loads (random placement, video, time of day). Judge the pictures by eye.';
  }
  if (out) { mkdirSync(out, { recursive: true }); for (const k in pictures) writeFileSync(join(out, `${k}.png`), Buffer.from(pictures[k], 'base64')); report.pictures = out; }
  report.gpuNote = flag('head') ? undefined : 'Headless: compare the numbers with each other. For real GPU time use --head on a machine with a graphics chip.';
  console.log(JSON.stringify(report, null, 2));
} catch (error) { console.error(error.message); process.exitCode = 1; } finally {
  ws.close(); proc.kill(); await new Promise((r) => { proc.exitCode !== null ? r() : proc.once('exit', r); setTimeout(r, 3000); }); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch {}
}
