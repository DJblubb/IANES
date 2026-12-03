/* IANES Scanner: Dokument fotografieren, Ecken finden, gerade ziehen, aufhellen, mehrere Seiten als PDF.
   Läuft komplett auf dem Gerät. Das fertige PDF landet im Dateifeld daneben, wie eine ausgewählte Datei. */
(function () {
  'use strict';
  var TARGETS = [
    { input: '#fb-file', name: 'Beleg' },
    { input: '#f-up', name: 'Scan' },
  ];
  var css = '.scbtn{margin-left:6px}' +
    '.scan{position:fixed;inset:0;z-index:99999;margin:0;padding:0;border:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;box-sizing:border-box;background:#111;color:#f3f1ec;display:flex;flex-direction:column;font-family:var(--f-body,system-ui,sans-serif);-webkit-user-select:none;user-select:none}' +
    '.scan::backdrop{background:#111}.scan header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px}' +
    '.scan header b{font-family:var(--f-display,serif);font-weight:500;font-size:1.15rem}.scan header b span{color:#D9482F;margin-right:6px}' +
    '.scan .sx{all:unset;cursor:pointer;font-size:1.6rem;line-height:1;padding:2px 8px}' +
    '.scan .stage{flex:1;min-height:0;position:relative;display:grid;place-items:center;padding:8px;touch-action:none}' +
    '.scan .stage>canvas{position:absolute;inset:8px;margin:auto;max-width:calc(100% - 16px);max-height:calc(100% - 16px);display:block}.scan .stage>.fit{position:absolute;inset:8px}' +
    '.scan .shint{background:none;border:0;margin:0;color:inherit;text-align:center;font-size:.82rem;opacity:.75;padding:0 16px 6px}' +
    '.scan .bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:10px 12px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #2a2a2a}' +
    '.scan .sb{all:unset;cursor:pointer;padding:11px 16px;border:1px solid #f3f1ec;font-size:.82rem;letter-spacing:.06em;text-transform:uppercase;font-family:var(--f-mono,ui-monospace,monospace)}' +
    '.scan .sb.main{background:#f3f1ec;color:#111}.scan .sb.red{border-color:#D9482F;color:#ff9b88}.scan .sb[disabled]{opacity:.4;pointer-events:none}' +
    '.scan .modes{display:flex;gap:6px;justify-content:center;padding:0 12px 8px}.scan .modes button{all:unset;cursor:pointer;padding:6px 10px;border:1px solid #555;font-size:.78rem}.scan .modes button[aria-pressed=true]{border-color:#f3f1ec;background:#f3f1ec;color:#111}' +
    '.scan .pages{display:flex;gap:10px;overflow-x:auto;padding:10px 14px}.scan .pg{position:relative;flex:0 0 auto}.scan .pg img{height:110px;display:block;border:1px solid #444;background:#fff}.scan .pg i{position:absolute;left:4px;top:4px;font-style:normal;font-size:.7rem;background:#111;padding:1px 5px}.scan .pg button{all:unset;cursor:pointer;position:absolute;right:-6px;top:-6px;width:22px;height:22px;border-radius:50%;background:#D9482F;color:#fff;display:grid;place-items:center;font-size:.85rem}' +
    '.scan .empty{opacity:.7;text-align:center;max-width:300px;line-height:1.5;font-size:.95rem}.scan .empty .k{display:block;font-family:var(--f-display,serif);font-size:3rem;color:#D9482F;margin-bottom:8px}' +
    '.scan .busy{position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.5);font-size:.9rem}';

  function addStyle() { if (document.getElementById('scan-css')) return; var s = document.createElement('style'); s.id = 'scan-css'; s.textContent = css; document.head.appendChild(s); }
  function iso() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  /* ---------- Bild laden ---------- */
  function pickPhoto() {
    return new Promise(function (res) {
      var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment');
      i.style.display = 'none'; document.body.appendChild(i);
      i.addEventListener('change', function () { var f = i.files[0]; i.remove(); res(f || null); });
      i.click();
    });
  }
  function loadImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var MAX = 2400, s = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c);
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('Das Foto konnte nicht geöffnet werden.')); };
      im.src = u;
    });
  }

  /* ---------- Ecken finden ---------- */
  function detect(src) {
    var S = 360, s = Math.min(1, S / Math.max(src.width, src.height)), w = Math.max(8, Math.round(src.width * s)), h = Math.max(8, Math.round(src.height * s));
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.drawImage(src, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, n = w * h, v = new Float32Array(n), i;
    // Papier: hell und wenig Farbe
    for (i = 0; i < n; i++) { var r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); v[i] = (r + gg + b) / 3 - (mx - mn) * 0.6; }
    v = blur(v, w, h, 2);
    // Otsu-Schwelle
    var hist = new Float64Array(256); for (i = 0; i < n; i++) hist[Math.max(0, Math.min(255, v[i] | 0))]++;
    var sum = 0; for (i = 0; i < 256; i++) sum += i * hist[i];
    var sB = 0, wB = 0, best = 0, th = 128; for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = n - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, bt = wB * wF * (mB - mF) * (mB - mF); if (bt > best) { best = bt; th = i; } }
    var m = new Uint8Array(n); for (i = 0; i < n; i++) m[i] = v[i] > th ? 1 : 0;
    // größte helle Fläche, bevorzugt in der Mitte
    var lab = new Int32Array(n), bestId = 0, bestScore = 0, id = 0, info = [null];
    for (i = 0; i < n; i++) {
      if (!m[i] || lab[i]) continue; id++; var st = [i], cnt = 0, cx = 0, cy = 0; lab[i] = id;
      while (st.length) { var j = st.pop(), x = j % w, y = (j - x) / w; cnt++; cx += x; cy += y;
        if (x > 0 && m[j - 1] && !lab[j - 1]) { lab[j - 1] = id; st.push(j - 1); } if (x < w - 1 && m[j + 1] && !lab[j + 1]) { lab[j + 1] = id; st.push(j + 1); }
        if (y > 0 && m[j - w] && !lab[j - w]) { lab[j - w] = id; st.push(j - w); } if (y < h - 1 && m[j + w] && !lab[j + w]) { lab[j + w] = id; st.push(j + w); } }
      var dc = Math.hypot(cx / cnt / w - 0.5, cy / cnt / h - 0.5), sc = cnt * (1 - dc);
      info.push(cnt); if (sc > bestScore) { bestScore = sc; bestId = id; }
    }
    var fall = [[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94]].map(function (p) { return [p[0] * src.width, p[1] * src.height]; });
    if (!bestId) return fall;
    var area = info[bestId] / n; if (area < 0.12 || area > 0.985) return fall;
    var tl = null, tr = null, br = null, bl = null, a = Infinity, b2 = -Infinity, c2 = -Infinity, d2 = Infinity;
    for (i = 0; i < n; i++) { if (lab[i] !== bestId) continue; var X = i % w, Y = (i - X) / w;
      if (X + Y < a) { a = X + Y; tl = [X, Y]; } if (X + Y > b2) { b2 = X + Y; br = [X, Y]; } if (X - Y > c2) { c2 = X - Y; tr = [X, Y]; } if (X - Y < d2) { d2 = X - Y; bl = [X, Y]; } }
    return [tl, tr, br, bl].map(function (p) { return [(p[0] + 0.5) / s, (p[1] + 0.5) / s]; });
  }
  function blur(v, w, h, r) {
    var o = new Float32Array(v.length), t = new Float32Array(v.length), x, y, k;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s = 0, c = 0; for (k = -r; k <= r; k++) { var xx = x + k; if (xx >= 0 && xx < w) { s += v[y * w + xx]; c++; } } t[y * w + x] = s / c; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s2 = 0, c2 = 0; for (k = -r; k <= r; k++) { var yy = y + k; if (yy >= 0 && yy < h) { s2 += t[yy * w + x]; c2++; } } o[y * w + x] = s2 / c2; }
    return o;
  }

  /* ---------- Entzerren ---------- */
  // Homographie: Einheitsquadrat -> Viereck (p0 oben links, p1 oben rechts, p2 unten rechts, p3 unten links)
  function sqToQuad(q) {
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    var g = 0, h = 0;
    if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) { var den = dx1 * dy2 - dx2 * dy1; g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den; }
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
  }
  function warp(src, q) {
    var len = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    var W = Math.round(Math.max(len(q[0], q[1]), len(q[3], q[2]))), H = Math.round(Math.max(len(q[0], q[3]), len(q[1], q[2])));
    var cap = 2200 / Math.max(W, H); if (cap < 1) { W = Math.round(W * cap); H = Math.round(H * cap); }
    W = Math.max(50, W); H = Math.max(50, H);
    var sw = src.width, sh = src.height, sd = src.getContext('2d').getImageData(0, 0, sw, sh).data;
    var out = document.createElement('canvas'); out.width = W; out.height = H; var og = out.getContext('2d'), od = og.createImageData(W, H), D = od.data, M = sqToQuad(q);
    for (var y = 0; y < H; y++) { var v = (y + 0.5) / H;
      for (var x = 0; x < W; x++) { var u = (x + 0.5) / W, z = M[6] * u + M[7] * v + 1, X = (M[0] * u + M[1] * v + M[2]) / z - 0.5, Y = (M[3] * u + M[4] * v + M[5]) / z - 0.5;
        var x0 = Math.floor(X), y0 = Math.floor(Y), ax = X - x0, ay = Y - y0; if (x0 < 0) { x0 = 0; ax = 0; } if (y0 < 0) { y0 = 0; ay = 0; } var x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1); if (x0 > sw - 1) x0 = sw - 1; if (y0 > sh - 1) y0 = sh - 1;
        var o = (y * W + x) * 4, a = (y0 * sw + x0) * 4, b = (y0 * sw + x1) * 4, c = (y1 * sw + x0) * 4, d = (y1 * sw + x1) * 4;
        for (var k = 0; k < 3; k++) D[o + k] = (sd[a + k] * (1 - ax) + sd[b + k] * ax) * (1 - ay) + (sd[c + k] * (1 - ax) + sd[d + k] * ax) * ay;
        D[o + 3] = 255; } }
    og.putImageData(od, 0, 0); return out;
  }

  /* ---------- Aufhellen ---------- */
  function enhance(src, mode) {
    var W = src.width, H = src.height, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'); g.drawImage(src, 0, 0);
    if (mode === 'farbe') return c;
    var id = g.getImageData(0, 0, W, H), d = id.data, n = W * H, i;
    // Hintergrund (Papier) schätzen: klein rechnen, weichzeichnen, wieder groß
    var s = 1 / 8, w = Math.max(4, Math.round(W * s)), h = Math.max(4, Math.round(H * s)), sc = document.createElement('canvas'); sc.width = w; sc.height = h; var sg = sc.getContext('2d'); sg.drawImage(src, 0, 0, w, h);
    var sd = sg.getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    for (i = 0; i < w * h; i++) L[i] = Math.max(sd[i * 4], sd[i * 4 + 1], sd[i * 4 + 2]);
    // Maximum-Filter, damit Schrift nicht als Hintergrund zählt
    var L2 = new Float32Array(w * h), R = 2; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var m = 0; for (var yy = Math.max(0, y - R); yy <= Math.min(h - 1, y + R); yy++) for (var xx = Math.max(0, x - R); xx <= Math.min(w - 1, x + R); xx++) if (L[yy * w + xx] > m) m = L[yy * w + xx]; L2[y * w + x] = m; }
    L2 = blur(L2, w, h, 2);
    for (i = 0; i < w * h; i++) { sd[i * 4] = sd[i * 4 + 1] = sd[i * 4 + 2] = Math.max(1, L2[i]); sd[i * 4 + 3] = 255; }
    var bg = sg.createImageData(w, h); bg.data.set(sd); sg.putImageData(bg, 0, 0);
    var big = document.createElement('canvas'); big.width = W; big.height = H; var bgg = big.getContext('2d'); bgg.imageSmoothingQuality = 'high'; bgg.drawImage(sc, 0, 0, W, H);
    var B = bgg.getImageData(0, 0, W, H).data;
    for (i = 0; i < n; i++) {
      var o = i * 4, bb = B[o] || 1;
      if (mode === 'grau' || mode === 'dok') {
        var gr = (d[o] * 0.299 + d[o + 1] * 0.587 + d[o + 2] * 0.114) / bb * 255;
        if (mode === 'dok') { gr = (gr - 60) * 255 / 165; gr = gr > 235 ? 255 : gr < 0 ? 0 : gr; gr = 255 * Math.pow(gr / 255, 1.35); }
        gr = gr > 255 ? 255 : gr < 0 ? 0 : gr; d[o] = d[o + 1] = d[o + 2] = gr;
      }
    }
    g.putImageData(id, 0, 0); return c;
  }

  /* ---------- PDF ---------- */
  function toJpeg(c) { return new Promise(function (res) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/jpeg', 0.82); }); }
  function makePdf(pages) {
    return Promise.all(pages.map(function (p) { return toJpeg(p.canvas).then(function (j) { return { j: j, w: p.canvas.width, h: p.canvas.height }; }); })).then(function (P) {
      var enc = new TextEncoder(), parts = [], off = 0, xref = [];
      function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); off += b.length; }
      function obj(n, body, stream) { xref[n] = off; push(n + ' 0 obj\n' + body + '\n'); if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); } push('endobj\n'); }
      push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
      var n = P.length, kids = [];
      for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
      obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
      P.forEach(function (p, i) {
        var pw = 595.28, ph = pw * p.h / p.w; if (ph > 1000) { ph = 841.89; pw = ph * p.w / p.h; }
        pw = +pw.toFixed(2); ph = +ph.toFixed(2);
        var pn = 3 + i * 3, cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q', csb = enc.encode(cs);
        obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 ' + (pn + 2) + ' 0 R >> >> /Contents ' + (pn + 1) + ' 0 R >>');
        obj(pn + 1, '<< /Length ' + csb.length + ' >>', csb);
        obj(pn + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.j.length + ' >>', p.j);
      });
      var total = 3 + n * 3, xo = off, x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
      for (var k = 1; k < total; k++) x += String(xref[k]).padStart(10, '0') + ' 00000 n \n';
      push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF\n');
      return new Blob(parts, { type: 'application/pdf' });
    });
  }

  /* ---------- Oberfläche ---------- */
  function open(target, input) {
    addStyle();
    var pages = [], mode = 'dok', cur = null;
    // als eigener Dialog, damit der Scanner auch über offenen Formular-Dialogen liegt
    var root = document.createElement('dialog'); root.className = 'scan';
    document.body.appendChild(root);
    try { root.showModal(); } catch (e) { root.setAttribute('open', ''); }
    root.addEventListener('cancel', function (e) { e.preventDefault(); });
    function close() { try { root.close(); } catch (e) {} root.remove(); }
    function busy(on, t) { var b = root.querySelector('.busy'); if (on && !b) { b = document.createElement('div'); b.className = 'busy'; root.querySelector('.stage').appendChild(b); } if (b) { if (on) b.textContent = t || 'Einen Moment …'; else b.remove(); } }
    function frame(title, stage, hint, buttons) {
      root.innerHTML = '<header><b><span lang="ja">写</span>' + title + '</b><button type="button" class="sx" aria-label="Schließen">×</button></header><div class="stage"></div>' + (hint ? '<p class="shint">' + hint + '</p>' : '') + '<div class="bar"></div>';
      root.querySelector('.sx').onclick = function () { if (!pages.length || confirmClose()) close(); };
      root.querySelector('.stage').appendChild(stage);
      var bar = root.querySelector('.bar'); buttons.forEach(function (b) { var e = document.createElement('button'); e.type = 'button'; e.className = 'sb' + (b.cls ? ' ' + b.cls : ''); e.textContent = b.t; e.onclick = b.f; if (b.off) e.disabled = true; bar.appendChild(e); });
    }
    var closeAsk = false;
    function confirmClose() { if (closeAsk) return true; closeAsk = true; setTimeout(function () { closeAsk = false; }, 2500); var h = root.querySelector('.shint') || root.querySelector('header b'); if (h) h.textContent = 'Nochmal × tippen, dann werden die Seiten verworfen.'; return false; }

    function overview() {
      var st = document.createElement('div');
      if (!pages.length) { st.className = 'empty'; st.innerHTML = '<span class="k" lang="ja">写</span>Leg das Blatt auf einen dunklen Untergrund und fotografiere es von oben. Die Ecken findet IANES selbst, du kannst sie danach noch verschieben.'; }
      else { st.className = 'pages'; pages.forEach(function (p, i) { var d = document.createElement('div'); d.className = 'pg'; var im = new Image(); im.src = p.thumb; d.appendChild(im); d.insertAdjacentHTML('beforeend', '<i>' + (i + 1) + '</i><button type="button" aria-label="Seite ' + (i + 1) + ' entfernen">×</button>'); d.querySelector('button').onclick = function () { pages.splice(i, 1); overview(); }; st.appendChild(d); }); }
      frame(pages.length ? pages.length + (pages.length === 1 ? ' Seite' : ' Seiten') : 'Dokument scannen', st, pages.length ? 'Weitere Seiten hinzufügen oder als PDF speichern.' : '', [
        { t: pages.length ? '+ Seite' : 'Seite fotografieren', cls: pages.length ? '' : 'main', f: shoot },
        { t: 'Als PDF speichern', cls: 'main', f: finish, off: !pages.length },
      ].filter(function (b) { return pages.length || b.t !== 'Als PDF speichern'; }));
    }
    function shoot() {
      pickPhoto().then(function (f) { if (!f) return; root.querySelector('.stage').appendChild(Object.assign(document.createElement('div'), { className: 'busy', textContent: 'Foto wird geöffnet …' }));
        return loadImg(f).then(function (c) { cur = { src: c, q: detect(c) }; corners(); }); }).catch(function (e) { alertMsg(e.message); });
    }
    function alertMsg(t) { var h = root.querySelector('.shint'); if (h) h.textContent = t; }
    function corners() {
      var src = cur.src, cv = document.createElement('canvas'), V = 900, s = Math.min(1, V / Math.max(src.width, src.height));
      cv.width = Math.round(src.width * s); cv.height = Math.round(src.height * s);
      var g = cv.getContext('2d'), q = cur.q, drag = -1;
      function draw() {
        g.drawImage(src, 0, 0, cv.width, cv.height);
        g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.rect(0, 0, cv.width, cv.height); g.moveTo(q[0][0] * s, q[0][1] * s); for (var i = 3; i >= 0; i--) g.lineTo(q[i][0] * s, q[i][1] * s); g.closePath(); g.fill('evenodd');
        g.strokeStyle = '#D9482F'; g.lineWidth = Math.max(2, cv.width / 300); g.beginPath(); q.forEach(function (p, i) { i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s); }); g.closePath(); g.stroke();
        var r = Math.max(10, cv.width / 40); q.forEach(function (p) { g.beginPath(); g.arc(p[0] * s, p[1] * s, r, 0, 7); g.fillStyle = 'rgba(217,72,47,.35)'; g.fill(); g.lineWidth = Math.max(2, cv.width / 250); g.strokeStyle = '#fff'; g.stroke(); });
      }
      function pt(ev) { var r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * cv.width / s, (ev.clientY - r.top) / r.height * cv.height / s]; }
      cv.addEventListener('pointerdown', function (ev) { var p = pt(ev), best = -1, bd = Infinity; q.forEach(function (c, i) { var d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < bd) { bd = d; best = i; } }); var r = cv.getBoundingClientRect(); if (bd * s * r.width / cv.width < 70) { drag = best; cv.setPointerCapture(ev.pointerId); ev.preventDefault(); } });
      cv.addEventListener('pointermove', function (ev) { if (drag < 0) return; var p = pt(ev); q[drag] = [Math.max(0, Math.min(src.width, p[0])), Math.max(0, Math.min(src.height, p[1]))]; draw(); });
      cv.addEventListener('pointerup', function () { drag = -1; });
      cv.addEventListener('pointercancel', function () { drag = -1; });
      draw();
      frame('Ecken prüfen', cv, 'Zieh die Punkte auf die Ecken des Blatts.', [
        { t: 'Neu fotografieren', f: shoot },
        { t: 'Ganzes Foto', f: function () { cur.q = [[0, 0], [src.width, 0], [src.width, src.height], [0, src.height]]; q = cur.q; draw(); } },
        { t: 'Weiter', cls: 'main', f: function () { busy(true, 'Wird gerade gezogen …'); setTimeout(function () { cur.flat = warp(src, sortQuad(q)); look(); }, 30); } },
      ]);
    }
    function sortQuad(q) { // falls Ecken über Kreuz gezogen wurden
      var cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      var p = q.slice().sort(function (a, b) { return Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx); });
      var start = 0, mn = Infinity; p.forEach(function (c, i) { if (c[0] + c[1] < mn) { mn = c[0] + c[1]; start = i; } });
      return [0, 1, 2, 3].map(function (i) { return p[(start + i) % 4]; });
    }
    function look() {
      var res = enhance(cur.flat, mode), wrap = document.createElement('div');
      wrap.className = 'fit'; wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px';
      res.style.cssText = 'max-width:100%;max-height:calc(100% - 50px);background:#fff;min-height:0;object-fit:contain';
      var modes = document.createElement('div'); modes.className = 'modes';
      [['dok', 'Dokument'], ['grau', 'Graustufen'], ['farbe', 'Farbe']].forEach(function (m) { var b = document.createElement('button'); b.type = 'button'; b.textContent = m[1]; b.setAttribute('aria-pressed', String(mode === m[0])); b.onclick = function () { mode = m[0]; busy(true); setTimeout(look, 20); }; modes.appendChild(b); });
      wrap.appendChild(res); wrap.appendChild(modes);
      cur.out = res;
      frame('So sieht die Seite aus', wrap, '', [
        { t: 'Ecken ändern', f: corners },
        { t: 'Drehen', f: function () { cur.flat = rotate(cur.flat); busy(true); setTimeout(look, 20); } },
        { t: 'Seite übernehmen', cls: 'main', f: function () { var t = document.createElement('canvas'), k = 160 / res.height; t.width = Math.round(res.width * k); t.height = 160; t.getContext('2d').drawImage(res, 0, 0, t.width, t.height); pages.push({ canvas: res, thumb: t.toDataURL('image/jpeg', 0.7) }); cur = null; overview(); } },
      ]);
    }
    function rotate(c) { var o = document.createElement('canvas'); o.width = c.height; o.height = c.width; var g = o.getContext('2d'); g.translate(o.width, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); return o; }
    function finish() {
      busy(true, 'PDF wird erstellt …');
      makePdf(pages).then(function (blob) {
        var f = new File([blob], target.name + '-' + iso() + '.pdf', { type: 'application/pdf', lastModified: Date.now() });
        try { var dt = new DataTransfer(); dt.items.add(f); input.files = dt.files; } catch (e) { busy(false); alertMsg('Dein Browser kann das PDF hier nicht einsetzen.'); return; }
        close();
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
    overview();
  }

  /* ---------- Knöpfe neben die Dateifelder setzen ---------- */
  function attach() {
    TARGETS.forEach(function (t) {
      var inp = document.querySelector(t.input); if (!inp || inp.dataset.scan) return;
      var anchor = document.querySelector('label[for="' + inp.id + '"]'); if (!anchor || !anchor.parentNode) return;
      inp.dataset.scan = '1';
      var b = document.createElement('button'); b.type = 'button'; b.className = (anchor.className || 'btn ghost small') + ' scbtn'; b.textContent = 'Scannen';
      b.title = 'Dokument mit der Kamera scannen und als PDF speichern';
      b.addEventListener('click', function (e) { e.preventDefault(); if (inp.disabled) return; open(t, inp); });
      anchor.parentNode.insertBefore(b, anchor.nextSibling);
    });
  }
  attach();
  new MutationObserver(attach).observe(document.body, { childList: true, subtree: true });
  window.ianesScan = { detect: detect, warp: warp, enhance: enhance, makePdf: makePdf, open: open };
})();
