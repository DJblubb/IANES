/* IANES Offline-KI im Browser (Web Worker). Die Rechenteile kommen beim Bauen aus ai-core.js.
   Die Modelle werden einmal geladen und danach im Gerät gespeichert, Bilder verlassen das Handy nie. */
importScripts('ort/ort.wasm.min.js');
// Mehrere Kerne gehen nur, wenn die Seite abgeschottet läuft (macht sw.js)
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;
ort.env.wasm.wasmPaths = new URL('ort/', self.location.href).href;
let segS = null, visS = null, LAB = null;
const MODELS = [['ormbg', 'models/ormbg/ormbg.onnx'], ['fclip', 'models/fclip/vision.onnx']];
const CACHE = 'ianes-ki-v1';
async function getBuf(url, onp) {
  const c = await caches.open(CACHE);
  let r = await c.match(url);
  if (!r) {
    const net = await fetch(url);
    if (!net.ok) throw new Error('Die KI-Dateien konnten nicht geladen werden (' + net.status + ').');
    const total = +net.headers.get('content-length') || 0, rd = net.body.getReader(), parts = []; let got = 0;
    for (;;) { const x = await rd.read(); if (x.done) break; parts.push(x.value); got += x.value.length; onp && onp(got, total); }
    const blob = new Blob(parts);
    try { await c.put(url, new Response(blob)); } catch (e) { /* Speicher voll: dann eben nächstes Mal neu laden */ }
    return new Uint8Array(await blob.arrayBuffer());
  }
  return new Uint8Array(await r.arrayBuffer());
}
async function sizes() { const c = await caches.open(CACHE); let n = 0; for (const m of MODELS) if (await c.match(m[1])) n++; return n; }
let loading = null;
function load(progress) {
  if (visS) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    const tot = [43, 84], done = [0, 0];
    const rep = (i) => (got, all) => { done[i] = got / ((all || tot[i] * 1e6)); progress && progress((done[0] * tot[0] + done[1] * tot[1]) / (tot[0] + tot[1])); };
    const [a, b, j] = await Promise.all([getBuf(MODELS[0][1], rep(0)), getBuf(MODELS[1][1], rep(1)), fetch('models/labels.json').then((r) => r.json())]);
    const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    segS = await ort.InferenceSession.create(a, opt);
    visS = await ort.InferenceSession.create(b, opt);
    LAB = {};
    for (const g of Object.keys(j.groups)) LAB[g] = j.groups[g].map((x) => { const s = atob(x.emb), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return { key: x.key, data: x.data, emb: new Float32Array(u.buffer) }; });
  })().catch((e) => { loading = null; throw e; });
  return loading;
}

/* ---------- kleine Bildwerkzeuge (RGBA, Uint8) ---------- */
// Flächen-Mittel beim Verkleinern, bilinear beim Vergrößern
function resample(src, sw, sh, ch, dw, dh) {
  const out = new Float32Array(dw * dh * ch), fx = sw / dw, fy = sh / dh;
  if (fx <= 1 && fy <= 1) {
    for (let y = 0; y < dh; y++) {
      const sy = Math.max(0, Math.min(sh - 1, (y + 0.5) * fy - 0.5)), y0 = Math.floor(sy), y1 = Math.min(sh - 1, y0 + 1), ay = sy - y0;
      for (let x = 0; x < dw; x++) {
        const sx = Math.max(0, Math.min(sw - 1, (x + 0.5) * fx - 0.5)), x0 = Math.floor(sx), x1 = Math.min(sw - 1, x0 + 1), ax = sx - x0;
        for (let c = 0; c < ch; c++) {
          const a = src[(y0 * sw + x0) * ch + c], b = src[(y0 * sw + x1) * ch + c], d = src[(y1 * sw + x0) * ch + c], e = src[(y1 * sw + x1) * ch + c];
          out[(y * dw + x) * ch + c] = (a * (1 - ax) + b * ax) * (1 - ay) + (d * (1 - ax) + e * ax) * ay;
        }
      }
    }
    return out;
  }
  for (let y = 0; y < dh; y++) {
    const ya = y * fy, yb = Math.min(sh, (y + 1) * fy);
    for (let x = 0; x < dw; x++) {
      const xa = x * fx, xb = Math.min(sw, (x + 1) * fx);
      const acc = new Float64Array(ch); let wsum = 0;
      for (let yy = Math.floor(ya); yy < Math.ceil(yb); yy++) {
        const wy = Math.min(yb, yy + 1) - Math.max(ya, yy);
        for (let xx = Math.floor(xa); xx < Math.ceil(xb); xx++) {
          const w = wy * (Math.min(xb, xx + 1) - Math.max(xa, xx)); if (w <= 0) continue;
          const o = (yy * sw + xx) * ch; for (let c = 0; c < ch; c++) acc[c] += src[o + c] * w; wsum += w;
        }
      }
      for (let c = 0; c < ch; c++) out[(y * dw + x) * ch + c] = acc[c] / (wsum || 1);
    }
  }
  return out;
}

async function segment(rgba, w, h) {
  const S = 1024, r = resample(rgba, w, h, 4, S, S), t = new Float32Array(3 * S * S);
  for (let i = 0; i < S * S; i++) { t[i] = r[i * 4] / 255; t[S * S + i] = r[i * 4 + 1] / 255; t[2 * S * S + i] = r[i * 4 + 2] / 255; }
  const o = await segS.run({ pixel_values: new ort.Tensor('float32', t, [1, 3, S, S]) });
  const a = o[segS.outputNames[0]].data;
  // Ausgabe auf 0–1 strecken (wie im Original-Beispiel)
  let mn = Infinity, mx = -Infinity; for (let i = 0; i < a.length; i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
  const n = new Float32Array(a.length), sp = (mx - mn) || 1; for (let i = 0; i < a.length; i++) n[i] = (a[i] - mn) / sp;
  const m = resample(n, S, S, 1, w, h), out = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = Math.max(0, Math.min(255, Math.round(m[i] * 255)));
  return cleanMask(out, w, h);
}

// Kleine Inseln entfernen: nur Flächen behalten, die mindestens 4 % der größten haben
function cleanMask(m, w, h) {
  const lab = new Int32Array(w * h), sizes = [0]; let id = 0;
  for (let i = 0; i < w * h; i++) {
    if (m[i] < 128 || lab[i]) continue; id++; let n = 0; const st = [i]; lab[i] = id;
    while (st.length) { const j = st.pop(); n++; const x = j % w, y = (j - x) / w;
      if (x > 0 && !lab[j - 1] && m[j - 1] >= 128) { lab[j - 1] = id; st.push(j - 1); }
      if (x < w - 1 && !lab[j + 1] && m[j + 1] >= 128) { lab[j + 1] = id; st.push(j + 1); }
      if (y > 0 && !lab[j - w] && m[j - w] >= 128) { lab[j - w] = id; st.push(j - w); }
      if (y < h - 1 && !lab[j + w] && m[j + w] >= 128) { lab[j + w] = id; st.push(j + w); } }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes);
  if (!big) return m;
  for (let i = 0; i < w * h; i++) if (lab[i] && sizes[lab[i]] < big * 0.04) m[i] = 0;
  return m;
}

const MEAN = [0.48145466, 0.4578275, 0.40821073], STD = [0.26862954, 0.26130258, 0.27577711];
// Ausschnitt auf Weiß legen, quadratisch auffüllen, 224 × 224
function clipInput(rgba, w, h, mask) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  if (mask) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
  const cw = x1 - x0 + 1, chh = y1 - y0 + 1, side = Math.round(Math.max(cw, chh) * 1.08), sq = new Float32Array(side * side * 3).fill(255);
  const ox = Math.floor((side - cw) / 2), oy = Math.floor((side - chh) / 2);
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) {
    const si = (y0 + y) * w + x0 + x, a = mask ? mask[si] / 255 : 1, di = ((oy + y) * side + ox + x) * 3;
    for (let c = 0; c < 3; c++) sq[di + c] = rgba[si * 4 + c] * a + 255 * (1 - a);
  }
  const r = resample(sq, side, side, 3, 224, 224), t = new Float32Array(3 * 224 * 224);
  for (let i = 0; i < 224 * 224; i++) for (let c = 0; c < 3; c++) t[c * 224 * 224 + i] = (r[i * 3 + c] / 255 - MEAN[c]) / STD[c];
  return t;
}
async function embed(t) {
  const o = await visS.run({ pixel_values: new ort.Tensor('float32', t, [1, 3, 224, 224]) });
  const e = o.image_embeds.data; let n = 0; for (const v of e) n += v * v; n = Math.sqrt(n);
  return Float32Array.from(e, (v) => v / n);
}
function rank(e, g) {
  const L = LAB[g], s = L.map((x) => { let d = 0; for (let i = 0; i < e.length; i++) d += e[i] * x.emb[i]; return d * 100; });
  const mx = Math.max(...s), ex = s.map((v) => Math.exp(v - mx)), sum = ex.reduce((a, b) => a + b, 0);
  return L.map((x, i) => ({ key: x.key, p: ex[i] / sum, data: x.data })).sort((a, b) => b.p - a.p).slice(0, 4);
}


async function analyze(rgba, w, h) {
  const t0 = Date.now();
  const mask = await segment(rgba, w, h);
  let cov = 0; for (let i = 0; i < mask.length; i++) if (mask[i] > 128) cov++;
  cov /= mask.length;
  const useMask = cov > 0.01 && cov < 0.97;
  const e = await embed(clipInput(rgba, w, h, useMask ? mask : null));
  return { mask: useMask ? mask : null, cover: cov, art: rank(e, 'art'), muster: rank(e, 'muster'), stoff: rank(e, 'stoff'), stil: rank(e, 'stil'), ms: Date.now() - t0 };
}
self.onmessage = async (ev) => {
  const m = ev.data || {};
  try {
    if (m.type === 'state') { self.postMessage({ id: m.id, ok: true, data: { cached: await sizes() } }); return; }
    if (m.type === 'load') { await load((p) => self.postMessage({ progress: p })); self.postMessage({ id: m.id, ok: true, data: true }); return; }
    if (m.type === 'analyze') { await load((p) => self.postMessage({ progress: p })); const r = await analyze(new Uint8Array(m.rgba), m.w, m.h); self.postMessage({ id: m.id, ok: true, data: r }); return; }
  } catch (e) { self.postMessage({ id: m.id, ok: false, error: String((e && e.message) || e) }); }
};
