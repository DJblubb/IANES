/* IANES für iPhone: ersetzt die Mac-Brücke (window.ianesHost) im Browser.
   KI läuft in einem Web Worker, Post zeigt die Mails, die vom Mac mitgeschickt wurden. */
(function () {
  'use strict';
  var IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  document.documentElement.classList.add('ianes-web');

  /* ---------- kleine Hilfen ---------- */
  function toast(t) { if (window.ianesToast) window.ianesToast(t); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }
  function ask(title, text, yes, no) {
    return new Promise(function (res) {
      var w = el('<div class="wq-back" role="dialog" aria-modal="true"><div class="wq"><b>' + title + '</b><p>' + text + '</p><div class="wq-row"><button type="button" class="btn ghost" data-a="0">' + no + '</button><button type="button" class="btn" data-a="1">' + yes + '</button></div></div></div>');
      document.body.appendChild(w);
      w.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; w.remove(); res(b.dataset.a === '1'); });
    });
  }
  var bar = null;
  function progress(p) {
    if (p == null) { if (bar) bar.remove(); bar = null; return; }
    if (!bar) { bar = el('<div class="wq-prog" role="status"><span>KI wird geladen</span><i><em></em></i><small></small></div>'); document.body.appendChild(bar); }
    bar.querySelector('span').textContent = p >= 0.999 ? 'KI ist bereit, Kleidung wird erkannt …' : 'KI wird geladen';
    bar.querySelector('em').style.width = Math.round(p * 100) + '%';
    bar.querySelector('small').textContent = Math.round(p * 100) + ' %';
  }

  /* ---------- Offline-KI ---------- */
  var worker = null, seq = 0, wait = {}, idle = null, cached = null, declined = false;
  function start() {
    if (worker) return worker;
    worker = new Worker('ki-worker.js');
    worker.onmessage = function (e) {
      var m = e.data || {};
      if (m.progress != null) { progress(m.progress); return; }
      var p = wait[m.id]; if (!p) return; delete wait[m.id];
      m.ok ? p.res(m.data) : p.rej(new Error(m.error));
    };
    worker.onerror = function (e) { Object.keys(wait).forEach(function (k) { wait[k].rej(new Error('Die KI ist abgestürzt.')); }); wait = {}; worker = null; progress(null); };
    return worker;
  }
  function call(msg, transfer) {
    var w = start(), id = ++seq; msg.id = id;
    clearTimeout(idle);
    return new Promise(function (res, rej) {
      wait[id] = { res: function (d) { touch(); res(d); }, rej: function (e) { touch(); rej(e); } };
      w.postMessage(msg, transfer || []);
    });
  }
  // Nach zwei Minuten ohne Fotos beenden: gibt den Speicher auf dem Handy frei
  function touch() { clearTimeout(idle); idle = setTimeout(function () { if (worker && !Object.keys(wait).length) { worker.terminate(); worker = null; } }, 120000); }
  function ready() {
    if (cached === 2) return Promise.resolve(true);
    return call({ type: 'state' }).then(function (s) {
      cached = s.cached; if (cached === 2) return true;
      if (declined) return false;
      return ask('Kleidung automatisch erkennen?', 'Dafür lädt IANES einmalig die Offline-KI (etwa 130 MB, am besten im WLAN). Danach erkennt dein iPhone Kleidung ohne Internet, die Fotos bleiben auf dem Gerät.', 'Jetzt laden', 'Ohne KI')
        .then(function (ok) { if (!ok) declined = true; return ok; });
    });
  }
  var ai = {
    ok: typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && 'caches' in window,
    analyze: function (rgba, w, h) {
      return ready().then(function (ok) {
        if (!ok) throw new Error('ohne KI');
        var buf = rgba.buffer.slice(rgba.byteOffset, rgba.byteOffset + rgba.byteLength);
        return call({ type: 'analyze', rgba: buf, w: w, h: h }, [buf]);
      }).then(function (r) { progress(null); cached = 2; return r; }, function (e) { progress(null); if (e.message !== 'ohne KI') toast('KI: ' + e.message); throw e; });
    },
    forget: function () { cached = null; return caches.delete('ianes-ki-v1'); },
    state: function () { return call({ type: 'state' }).then(function (s) { return s.cached === 2; }); },
  };

  /* ---------- Post: Mails vom Mac ---------- */
  var snapP = null;
  function kv(mode, fn) {
    return new Promise(function (res, rej) {
      var rq = indexedDB.open('ianes-web', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onerror = function () { rej(rq.error); };
      rq.onsuccess = function () { var db = rq.result, tx = db.transaction('kv', mode), r = fn(tx.objectStore('kv')); tx.oncomplete = function () { db.close(); res(r && r.result); }; tx.onerror = function () { db.close(); rej(tx.error); }; };
    });
  }
  function snapAsync() { if (!snapP) snapP = kv('readonly', function (s) { return s.get('mail'); }).catch(function () { return null; }); return snapP; }
  function mailSave(m) { snapP = null; return kv('readwrite', function (s) { s.put(m, 'mail'); }); }
  function onlyMac() { return Promise.reject(new Error('Das geht nur im IANES-Programm auf dem Mac.')); }
  function mailto(o) {
    var q = [];
    if (o.cc) q.push('cc=' + encodeURIComponent(o.cc));
    var subj = o.subj || o.subject, body = o.body || o.text;
    if (subj) q.push('subject=' + encodeURIComponent(subj));
    if (body) q.push('body=' + encodeURIComponent(body));
    location.href = 'mailto:' + encodeURIComponent(o.to || '').replace(/%40/g, '@').replace(/%2C/g, ',') + (q.length ? '?' + q.join('&') : '');
  }
  var mail = {
    status: function () { return snapAsync().then(function (s) { var o = s && s.status ? JSON.parse(JSON.stringify(s.status)) : { _v: 2, _kinds: [] }; return o; }); },
    list: function () { return snapAsync().then(function (s) { return s ? s.msgs || [] : []; }); },
    body: function (id) { return snapAsync().then(function (s) { var b = s && s.bodies && s.bodies[id]; if (b) return b; var m = s && (s.msgs || []).filter(function (x) { return x.id === id; })[0]; return { text: (m && m.snip ? m.snip + ' …' : '') + '\n\n(Die ganze Mail ist nur am Mac geladen. Neuere Mails liest du in der Mail-App.)', html: '', to: '', cc: '', refs: [], msgId: '', atts: [] }; }); },
    sync: function () { return Promise.resolve({ errs: {} }); },
    connect: onlyMac, disconnect: onlyMac, flag: function () { return Promise.resolve(true); }, move: onlyMac, purge: onlyMac, saveAtt: onlyMac, pick: function () { return Promise.resolve([]); },
    send: function (acc, o) { mailto(o || {}); return Promise.resolve({ web: true }); },
    badge: function () {},
  };

  window.ianesHost = {
    version: 'Web',
    platform: IS_IOS ? 'ios' : 'web',
    web: true,
    open: function (url) { window.open(url, '_blank', 'noopener'); },
    dictate: function () {},
    onCommand: function () {},
    ai: ai,
    mail: mail,
    mailSave: mailSave,
  };
  window.ianesWebAsk = ask;
})();
