/* IANES fürs iPhone: kleine Ergänzungen in der Übersicht */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var IOS = window.ianesHost && window.ianesHost.platform === 'ios';
  // Hinweis: zum Home-Bildschirm hinzufügen (nur in Safari, nicht in der installierten App)
  if (IOS && !standalone) {
    var k = 'ianes-web-a2hs';
    var seen = false; try { seen = sessionStorage.getItem(k) === '1'; } catch (e) {}
    if (!seen) {
      var d = document.createElement('div');
      d.className = 'a2hs';
      d.innerHTML = '<b>IANES als App</b><span>Tippe unten auf <i aria-label="Teilen">⎋</i> „Teilen“ und dann „Zum Home-Bildschirm“. Danach läuft IANES wie eine App, auch ohne Internet.</span><button type="button" aria-label="Schließen">×</button>';
      d.querySelector('button').addEventListener('click', function () { d.remove(); try { sessionStorage.setItem(k, '1'); } catch (e) {} });
      document.body.appendChild(d);
      document.getElementById('nav').addEventListener('click', function () { d.remove(); });
    }
  }
  // Beim allerersten Öffnen einmal neu laden, sobald der Offline-Speicher bereit ist (dann darf die KI alle Kerne nutzen)
  if ('serviceWorker' in navigator && !window.crossOriginIsolated) {
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      var k = 'ianes-web-coi'; var done = false; try { done = sessionStorage.getItem(k) === '1'; sessionStorage.setItem(k, '1'); } catch (e) { done = true; }
      if (!done) location.reload();
    });
  }
  // Speicher dauerhaft machen, damit Safari nichts aufräumt
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  // Einstellungen: KI-Speicher anzeigen und freigeben
  var set = $('#dlg-set .db');
  if (set && window.ianesHost && window.ianesHost.ai) {
    var box = document.createElement('div');
    box.className = 'box';
    box.innerHTML = '<span class="label">Kleidungs-Erkennung</span><p class="note" style="margin:0" id="ki-st">…</p><div class="row"><button class="btn ghost small" type="button" id="ki-del" hidden>KI vom iPhone löschen</button></div>';
    var ver = $('#s-ver'); set.insertBefore(box, ver);
    var st = function () {
      window.ianesHost.ai.state().then(function (ok) {
        $('#ki-st').textContent = ok ? 'Die Offline-KI ist auf diesem iPhone gespeichert (etwa 130 MB) und läuft ohne Internet.' : 'Noch nicht geladen. Beim ersten Kleidungsfoto fragt IANES, ob die KI (etwa 130 MB) geladen werden soll.';
        $('#ki-del').hidden = !ok;
      }).catch(function () { $('#ki-st').textContent = 'Auf diesem Gerät nicht verfügbar.'; });
    };
    $('#b-set').addEventListener('click', st);
    $('#ki-del').addEventListener('click', function () { window.ianesHost.ai.forget().then(st); });
  }
})();
