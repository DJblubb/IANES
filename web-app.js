/* IANES fürs iPhone: kleine Ergänzungen in den Programmen */
(function () {
  'use strict';
  var H = null; try { H = window.parent !== window && window.parent.ianesHost; } catch (e) {}
  if (!H || !H.web) return;
  // Post: Hinweis, woher die Mails kommen
  if (/\/post\.html/.test(location.pathname)) {
    var note = document.createElement('div');
    note.className = 'webnote';
    note.style.cssText = 'background:var(--paper-2,#E3E3DE);border-bottom:1px solid var(--line,#CFCFC8);padding:10px 16px;font-size:.84rem;line-height:1.45';
    note.innerHTML = '<b>Post auf dem iPhone.</b> Hier liest du die Mails, die du am Mac mit „Daten einpacken“ mitgeschickt hast. Antworten öffnet die Mail-App. Abrufen und Konten verwalten geht nur am Mac.';
    document.body.insertBefore(note, document.body.firstChild);
  }
})();
