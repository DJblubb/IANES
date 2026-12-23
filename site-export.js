/* IANES Journal: Website-Export
   Baut aus den Texten mit Status „Veröffentlicht“ eine fertige, statische Website
   (eine Seite pro Text, Impressum, Datenschutz, lokale Schriften, keine Cookies)
   und packt sie in eine ZIP-Datei zum Hochladen, z. B. per SFTP zu Uberspace. */
(function(){
'use strict';
var THEMEN=[['japan','和','Japan & Kultur','wa'],['feminismus','女','Gesellschaft & Feminismus','onna'],['aesthetik','美','Ästhetik & Kunst','bi'],['geist','心','Geist & Wachstum','kokoro'],['zuihitsu','随','Zuihitsu','zui'],['kanji','字','Kanji','ji'],['gelesen','書','Gelesen','sho'],['bilder','写','Bilder','sha']];
var FORMAT_THEMA={'Rezension':'gelesen','Kanji erklärt':'kanji','Fotoreihe':'bilder','Zuihitsu':'zuihitsu'};
function themaOf(x){return x.thema||FORMAT_THEMA[x.rubrik]||'japan'}
function T(id){for(var i=0;i<THEMEN.length;i++)if(THEMEN[i][0]===id)return THEMEN[i];return THEMEN[0]}

/* ---------- ZIP (ohne Kompression) ---------- */
var CRC=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function u8(s){return new TextEncoder().encode(s)}
function b64(s){var bin=atob(s),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return a}
function zip(files){var parts=[],cen=[],off=0,d=new Date(),dt=((d.getFullYear()-1980)<<25)|((d.getMonth()+1)<<21)|(d.getDate()<<16)|(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  files.forEach(function(f){var name=u8(f.path),data=typeof f.data==='string'?u8(f.data):f.data,crc=crc32(data),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint32(10,dt,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),name,data);
    var c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint32(12,dt,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),name);off+=30+name.length+data.length});
  var cs=cen.reduce(function(a,b){return a+b.length},0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(cen,[new Uint8Array(e.buffer)]),{type:'application/zip'})}

/* ---------- Gestaltung ---------- */
var CSS=[
"@font-face{font-family:'Shippori Mincho';font-weight:400;font-display:swap;src:url(/fonts/shippori-400.woff2) format('woff2')}",
"@font-face{font-family:'Shippori Mincho';font-weight:500;font-display:swap;src:url(/fonts/shippori-500.woff2) format('woff2')}",
"@font-face{font-family:'Manrope';font-weight:200 800;font-display:swap;src:url(/fonts/manrope.woff2) format('woff2')}",
"@font-face{font-family:'IBM Plex Mono';font-weight:400;font-display:swap;src:url(/fonts/plexmono-400.woff2) format('woff2')}",
"@font-face{font-family:'Syne';font-weight:800;font-display:swap;src:url(/fonts/syne-800.woff2) format('woff2')}",
":root{--paper:#ECECE8;--paper-2:#E3E3DE;--ink:#141414;--soft:#4A4B47;--line:#C6C7C1;--shu:#8E2318;--fd:'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho',Georgia,serif;--fb:'Manrope',system-ui,-apple-system,'Segoe UI',sans-serif;--fm:'IBM Plex Mono',ui-monospace,Menlo,monospace;--fk:'Syne','Helvetica Neue',Arial,sans-serif;color-scheme:light}",
"@media (prefers-color-scheme:dark){:root{--paper:#121311;--paper-2:#1B1C19;--ink:#E6E6E1;--soft:#A3A49D;--line:#34352F;--shu:#C8553F;color-scheme:dark}}",
"*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.65 var(--fb)}",
"a{color:inherit;text-underline-offset:3px}img{max-width:100%;height:auto}",
".w{max-width:1120px;margin:0 auto;padding-left:max(18px,env(safe-area-inset-left));padding-right:max(18px,env(safe-area-inset-right))}",
"h1,h2,h3{font-family:var(--fd);font-weight:500;line-height:1.2;text-wrap:balance;margin:0}",
".top{border-bottom:1px solid var(--line)}.top .w{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding-block:16px}",
".mark{display:flex;align-items:baseline;gap:12px;text-decoration:none}.mark b{font-family:var(--fk);font-weight:800;letter-spacing:.16em;font-size:1.05rem}.mark span{font-family:var(--fm);font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}",
".top nav{display:flex;gap:18px;flex-wrap:wrap;font-size:.95rem}.top nav a{text-decoration:none}.top nav a:hover{text-decoration:underline}",
".lab{font-family:var(--fm);font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}",
".hero{padding-block:clamp(40px,7vw,90px) 40px}.hero h1{font-size:clamp(3rem,11vw,7rem);letter-spacing:.06em;font-weight:400}.hero .sub{font-family:var(--fm);font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:var(--soft);margin-top:6px}",
".hello{max-width:62ch;margin:26px 0 36px;color:var(--soft);font-size:1.05rem}.hello span{font-family:var(--fd);color:var(--shu);font-size:1.5rem;margin-right:10px}",
".feature{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,4vw,56px);text-decoration:none;align-items:center;border-top:1px solid var(--ink);padding-top:28px}",
".feature .k{font-family:var(--fd);font-size:clamp(6rem,18vw,12rem);line-height:1;color:var(--shu);text-align:center;border:1px solid var(--line);padding:30px 0}",
".feature h2{font-size:clamp(1.8rem,4vw,2.8rem);margin:10px 0}.feature p{color:var(--soft);margin:0}",
"@media (max-width:760px){.feature{grid-template-columns:1fr}}",
".rubs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--line);border-left:1px solid var(--line);margin-top:48px}",
".rubs a{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:18px;text-decoration:none;min-width:0}.rubs a:hover{background:var(--paper-2)}",
".rubs i{display:block;font-style:normal;font-family:var(--fd);font-size:1.9rem;margin-bottom:6px}.rubs b{font-family:var(--fd);font-weight:500;font-size:1.05rem}.rubs small{display:block;color:var(--soft);font-size:.8rem}",
"@media (max-width:760px){.rubs{grid-template-columns:1fr 1fr}}",
"section.blk{padding-block:56px;border-top:1px solid var(--line);margin-top:56px}section.blk h2{font-size:clamp(1.8rem,4vw,2.6rem);margin-bottom:8px}",
".posts{list-style:none;margin:24px 0 0;padding:0;border-top:1px solid var(--ink)}.posts li{border-bottom:1px solid var(--line)}",
".posts a{display:grid;grid-template-columns:110px 170px 1fr;gap:18px;padding-block:20px;text-decoration:none;align-items:baseline}",
".posts .d{font-family:var(--fm);font-size:.78rem;color:var(--soft)}.posts h3{font-size:1.35rem}.posts p{margin:4px 0 0;color:var(--soft);font-size:.95rem}",
".chip{display:inline-flex;gap:6px;align-items:center;font-family:var(--fm);font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;border:1px solid currentColor;padding:3px 8px;white-space:nowrap}.chip i{font-style:normal;font-family:var(--fd);letter-spacing:0}",
"@media (max-width:760px){.posts a{grid-template-columns:1fr auto;gap:6px 14px}.posts .body{grid-column:1/-1}}",
".empty{border:1px dashed var(--line);padding:24px;color:var(--soft);margin-top:20px}",
"article.text{padding-block:48px 64px}article.text .back{font-family:var(--fm);font-size:.75rem;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;color:var(--soft)}",
"article.text header{max-width:760px;margin:28px 0 36px;border-top:1px solid var(--ink);padding-top:20px}article.text h1{font-size:clamp(2.2rem,6vw,3.8rem);margin:14px 0}",
"article.text .lead{font-size:1.2rem;color:var(--soft);max-width:60ch}article.text .meta{font-family:var(--fm);font-size:.75rem;color:var(--soft);display:flex;gap:16px;flex-wrap:wrap;margin-top:16px}",
".prose{max-width:68ch}.prose h2{font-size:1.6rem;margin:2em 0 .5em}.prose h3{font-size:1.25rem;margin:1.6em 0 .4em}",
".prose blockquote{margin:1.6em 0;padding-left:20px;border-left:2px solid var(--shu);font-family:var(--fd);font-size:1.25rem}",
".kbig{font-family:var(--fd);font-size:clamp(7rem,22vw,12rem);line-height:1;color:var(--shu);margin:10px 0 24px}",
".quellen{margin-top:48px;border-top:1px solid var(--ink);padding-top:18px;font-size:.92rem}.quellen h2{font-family:var(--fm);font-size:.75rem;letter-spacing:.14em;text-transform:uppercase;font-weight:400}",
".cite{font-size:.88rem;color:var(--soft);margin-top:20px}",
".about{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:40px;margin-top:24px}.about .ph{aspect-ratio:4/5;max-width:340px;width:100%;border:1px solid var(--line);display:grid;place-items:center;font-family:var(--fd);font-size:5rem;color:var(--line)}",
"@media (max-width:760px){.about{grid-template-columns:1fr}}",
".legal{max-width:72ch;padding-block:48px 64px}.legal h1{font-size:2.4rem;margin-bottom:20px}.legal h2{font-size:1.3rem;margin:1.8em 0 .4em}",
"footer{border-top:1px solid var(--line);margin-top:40px}footer .w{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-block:22px;font-family:var(--fm);font-size:.75rem;color:var(--soft)}footer nav{display:flex;gap:18px;flex-wrap:wrap}",
".filters{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}.filters a{font-family:var(--fm);font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--line);padding:7px 12px;text-decoration:none}.filters a[aria-current]{background:var(--ink);color:var(--paper);border-color:var(--ink)}"
].join('\n');

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function deD(iso){if(!iso)return '';var p=iso.split('-');return p[2]+'.'+p[1]+'.'+p[0]}

function page(S,o){var dom=(S.domain||'').replace(/^https?:\/\//,'').replace(/\/$/,''),url=dom?'https://'+dom+(o.path||'/'):'';
  return '<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>'+esc(o.title)+'</title>\n'+
    '<meta name="description" content="'+esc(o.desc||S.tagline||'')+'">\n'+(url?'<link rel="canonical" href="'+esc(url)+'">\n<meta property="og:url" content="'+esc(url)+'">\n':'')+
    '<meta property="og:title" content="'+esc(o.title)+'">\n<meta property="og:description" content="'+esc(o.desc||S.tagline||'')+'">\n<meta property="og:type" content="'+(o.article?'article':'website')+'">\n'+
    '<link rel="stylesheet" href="/assets/site.css">\n'+(S.stats?S.stats+'\n':'')+'</head>\n<body>\n'+
    '<header class="top"><div class="w"><a class="mark" href="/"><b>IANES</b><span>Journal</span></a><nav aria-label="Hauptnavigation"><a href="/#texte">Texte</a><a href="/#gelesen">Gelesen</a><a href="/#bilder">Bilder</a><a href="/#ueber">Über mich</a></nav></div></header>\n'+
    '<main>\n'+o.body+'\n</main>\n'+
    '<footer><div class="w"><span>© '+new Date().getFullYear()+' IANES Journal'+(S.mail?' · '+esc(S.mail):'')+'</span><nav aria-label="Rechtliches">'+(S.insta?'<a href="'+esc(S.insta)+'" rel="noopener">Instagram</a>':'')+(S.atelier?'<a href="'+esc(S.atelier)+'" rel="noopener">Atelier</a>':'')+'<a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></nav></div></footer>\n</body>\n</html>\n'}

function postLi(x,A){var t=T(themaOf(x));return '<li><a href="/texte/'+x.slug+'/"><span class="d">'+deD(x.date)+'</span><span><span class="chip"><i lang="ja">'+t[1]+'</i>'+esc(t[2].split(' &')[0].split(' & ')[0])+'</span></span><span class="body"><h3>'+esc(x.title||'Ohne Titel')+'</h3>'+(x.sub?'<p>'+esc(x.sub)+'</p>':'')+'</span></a></li>'}

function articleBody(x,A,S){var t=T(themaOf(x)),src=(x.sources||'').trim(),w=A.words(x.body),dom=(S.domain||'').replace(/^https?:\/\//,'').replace(/\/$/,'');
  var kanji=x.rubrik==='Kanji erklärt'?((x.title||'').match(/[\u3400-\u9fff]/)||[''])[0]:'';
  return '<article class="text"><div class="w"><a class="back" href="/#texte">← Alle Texte</a><header><span class="lab"><span lang="ja">'+t[1]+'</span> '+esc(t[2])+' · '+esc(x.rubrik||'')+'</span><h1>'+esc(x.title||'Ohne Titel')+'</h1>'+(x.sub?'<p class="lead">'+esc(x.sub)+'</p>':'')+
    '<div class="meta"><span>'+deD(x.date)+'</span><span>Von '+esc(S.name||'Ianes')+'</span><span>'+Math.max(1,Math.round(w/200))+' Min. Lesezeit</span></div></header>'+
    (kanji?'<div class="kbig" lang="ja" aria-hidden="true">'+kanji+'</div>':'')+
    '<div class="prose">'+A.md2html(x.body)+
    (src?'<section class="quellen"><h2>Quellen</h2><ol>'+src.split('\n').filter(function(l){return l.trim()}).map(function(l){return '<li>'+A.inl(l.replace(/^\d+[.)]\s*/,''))+'</li>'}).join('')+'</ol></section>':'')+
    (x.rubrik==='Wissenschaftlicher Text'?'<p class="cite"><b>So zitierst du diesen Text:</b> '+esc(S.name||'Ianes')+'. „'+esc(x.title||'')+'.“ <em>IANES Journal</em>, '+deD(x.date)+(dom?'. https://'+esc(dom)+'/texte/'+x.slug+'/':'')+'.</p>':'')+
    (S.insta?'<p class="cite">Mehr kurze Formate auf <a href="'+esc(S.insta)+'" rel="noopener">Instagram</a>.</p>':'')+
    '</div></div></article>'}

function imprint(S){var I=S.imp||{};return '<div class="w legal"><h1>Impressum</h1><h2>Angaben gemäß § 5 DDG</h2><p>'+esc(I.name||'[Vor- und Nachname]')+'<br>'+esc(I.street||'[Straße und Hausnummer]')+'<br>'+esc(I.city||'[PLZ und Ort]')+'</p><h2>Kontakt</h2><p>E-Mail: '+esc(I.mail||S.mail||'[E-Mail]')+(I.phone?'<br>Telefon: '+esc(I.phone):'')+'</p>'+
  '<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2><p>'+esc(I.name||'[Vor- und Nachname]')+'<br>'+esc(I.street||'[Straße und Hausnummer]')+'<br>'+esc(I.city||'[PLZ und Ort]')+'</p>'+
  '<h2>Haftung für Links</h2><p>Für Inhalte verlinkter externer Seiten sind ausschließlich deren Betreiber verantwortlich. Bei Bekanntwerden von Rechtsverletzungen entferne ich solche Links umgehend.</p></div>'}

function privacy(S){var I=S.imp||{},H=S.host||{};return '<div class="w legal"><h1>Datenschutz</h1><p>Diese Website setzt keine Cookies, nutzt keine Analyse-Dienste, die dich wiedererkennen, und lädt keine Inhalte von fremden Servern. Schriften liegen auf diesem Server.</p>'+
  '<h2>Verantwortliche Person</h2><p>'+esc(I.name||'[Vor- und Nachname]')+', '+esc(I.street||'[Straße]')+', '+esc(I.city||'[PLZ Ort]')+', '+esc(I.mail||S.mail||'[E-Mail]')+'</p>'+
  '<h2>Hosting</h2><p>Die Website liegt bei '+esc(H.name||'[Name und Anschrift des Hosters]')+'. Mit dem Hoster besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO. Die Server stehen in Deutschland.</p>'+
  '<h2>Server-Protokolle</h2><p>'+(H.logs==='aus'?'Zugriffsprotokolle sind abgeschaltet. Beim Aufruf der Seite verarbeitet der Server deine IP-Adresse nur, um die Seite auszuliefern.':'Beim Aufruf der Seite speichert der Server technisch nötige Daten (z. B. gekürzte IP-Adresse, Zeitpunkt, aufgerufene Seite) für höchstens [Anzahl] Tage, um den Betrieb und die Sicherheit zu gewährleisten (Art. 6 Abs. 1 lit. f DSGVO).')+'</p>'+
  (S.stats?'<h2>Besucherstatistik</h2><p>Ich zähle Seitenaufrufe ohne Cookies und ohne dich wiederzuerkennen. Es werden keine personenbezogenen Profile gebildet.</p>':'')+
  '<h2>Kontakt per E-Mail</h2><p>Wenn du mir schreibst, nutze ich deine Angaben nur, um deine Nachricht zu beantworten (Art. 6 Abs. 1 lit. b und f DSGVO), und lösche sie, wenn sie nicht mehr gebraucht werden.</p>'+
  '<h2>Deine Rechte</h2><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren.</p>'+
  '<p class="cite">Stand: '+deD(new Date().toISOString().slice(0,10))+'</p></div>'}

function build(A){var S=A.site(),all=A.texts().filter(function(x){return x.status==='Veröffentlicht'&&x.rubrik!=='Brief'}),used={};
  all.forEach(function(x){var s=A.slug(x.title||'text'),b=s,n=2;while(used[s])s=b+'-'+(n++);used[s]=1;x.slug=s});
  all.sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))});
  var feat=all.filter(function(x){return x.featured})[0]||all[0],files=[],dom=(S.domain||'').replace(/^https?:\/\//,'').replace(/\/$/,'');
  var texte=all.filter(function(x){var t=themaOf(x);return t!=='gelesen'&&t!=='bilder'}),gel=all.filter(function(x){return themaOf(x)==='gelesen'}),bil=all.filter(function(x){return themaOf(x)==='bilder'});
  var fk=feat?(((feat.title||'').match(/[\u3400-\u9fff]/)||[T(themaOf(feat))[1]])[0]):'';
  var home='<section class="hero"><div class="w"><h1>IANES</h1><p class="sub">Journal · '+esc(S.tagline||'Japan, Feminismus, Ästhetik')+'</p>'+
    '<p class="hello"><span lang="ja" aria-hidden="true">私</span>'+esc(S.hello||'Ich bin Ianes. Ich schreibe über Fragen, die mich nicht loslassen. Mit Ich, mit Neugier und mit Quellen.')+' <a href="#ueber">Mehr über mich</a></p>'+
    (feat?'<a class="feature" href="/texte/'+feat.slug+'/"><div class="k" lang="ja" aria-hidden="true">'+fk+'</div><div><span class="lab">'+(feat.featured?'Ausgewählt':'Neuester Text')+' · <span lang="ja">'+T(themaOf(feat))[1]+'</span> '+esc(T(themaOf(feat))[2])+'</span><h2>'+esc(feat.title||'')+'</h2>'+(feat.sub?'<p>'+esc(feat.sub)+'</p>':'')+'</div></a>':'<p class="empty">Der erste Text erscheint bald.</p>')+
    '<nav class="rubs" aria-label="Rubriken">'+THEMEN.map(function(t){var href=t[0]==='gelesen'?'#gelesen':t[0]==='bilder'?'#bilder':'/thema/'+t[0]+'/';return '<a href="'+href+'"><i lang="ja">'+t[1]+'</i><b>'+esc(t[2])+'</b><small>'+t[3]+'</small></a>'}).join('')+'</nav></div></section>'+
    '<section class="blk" id="texte"><div class="w"><span class="lab"><span lang="ja">記</span> Texte</span><h2>Neu im Journal</h2>'+(texte.length?'<ul class="posts">'+texte.map(function(x){return postLi(x,A)}).join('')+'</ul>':'<p class="empty">Bald hier.</p>')+'</div></section>'+
    '<section class="blk" id="gelesen"><div class="w"><span class="lab"><span lang="ja">書</span> Gelesen</span><h2>Ein Buch im Monat</h2>'+(gel.length?'<ul class="posts">'+gel.map(function(x){return postLi(x,A)}).join('')+'</ul>':'<p class="empty">Die erste Rezension erscheint bald.</p>')+'</div></section>'+
    '<section class="blk" id="bilder"><div class="w"><span class="lab"><span lang="ja">写</span> Bilder</span><h2>Fotoreihen</h2>'+(bil.length?'<ul class="posts">'+bil.map(function(x){return postLi(x,A)}).join('')+'</ul>':'<p class="empty">Die erste Fotoreihe erscheint bald.</p>')+'</div></section>'+
    '<section class="blk" id="ueber"><div class="w"><span class="lab"><span lang="ja">人</span> Über mich</span><h2>Die Hand hinter dem Journal</h2><div class="about"><div class="ph" aria-hidden="true">人</div><div class="prose">'+A.md2html(S.about||'Ich studiere Informatik und Politikwissenschaft, bald auch Japanologie. Hier schreibe ich über Japan, Feminismus und Ästhetik.')+(S.mail?'<p>Kontakt: '+esc(S.mail)+'</p>':'')+'</div></div></div></section>';
  files.push({path:'index.html',data:page(S,{title:'IANES Journal',path:'/',body:home})});
  all.forEach(function(x){files.push({path:'texte/'+x.slug+'/index.html',data:page(S,{title:(x.title||'Text')+' · IANES Journal',desc:x.sub,path:'/texte/'+x.slug+'/',article:true,body:articleBody(x,A,S)})})});
  THEMEN.forEach(function(t){if(t[0]==='gelesen'||t[0]==='bilder')return;var L=all.filter(function(x){return themaOf(x)===t[0]});
    files.push({path:'thema/'+t[0]+'/index.html',data:page(S,{title:t[2]+' · IANES Journal',path:'/thema/'+t[0]+'/',body:'<section class="blk" style="border:0;margin:0"><div class="w"><span class="lab"><span lang="ja">'+t[1]+'</span> Rubrik</span><h2>'+esc(t[2])+'</h2><nav class="filters">'+THEMEN.filter(function(z){return z[0]!=='gelesen'&&z[0]!=='bilder'}).map(function(z){return '<a href="/thema/'+z[0]+'/"'+(z[0]===t[0]?' aria-current="page"':'')+'><span lang="ja">'+z[1]+'</span> '+esc(z[2])+'</a>'}).join('')+'</nav>'+(L.length?'<ul class="posts">'+L.map(function(x){return postLi(x,A)}).join('')+'</ul>':'<p class="empty">In dieser Rubrik erscheint bald der erste Text.</p>')+'</div></section>'})})});
  files.push({path:'impressum/index.html',data:page(S,{title:'Impressum · IANES Journal',path:'/impressum/',body:imprint(S)})});
  files.push({path:'datenschutz/index.html',data:page(S,{title:'Datenschutz · IANES Journal',path:'/datenschutz/',body:privacy(S)})});
  files.push({path:'404.html',data:page(S,{title:'Nicht gefunden · IANES Journal',body:'<div class="w legal"><h1>Diese Seite gibt es nicht</h1><p><a href="/">Zur Startseite</a></p></div>'})});
  files.push({path:'assets/site.css',data:CSS});
  var F=window.IANES_SITE_FONTS||{};Object.keys(F).forEach(function(n){files.push({path:'fonts/'+n,data:b64(F[n])})});
  files.push({path:'robots.txt',data:'User-agent: *\nAllow: /\n'+(dom?'Sitemap: https://'+dom+'/sitemap.xml\n':'')});
  if(dom)files.push({path:'sitemap.xml',data:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['/','/impressum/','/datenschutz/'].concat(all.map(function(x){return '/texte/'+x.slug+'/'}),THEMEN.filter(function(t){return t[0]!=='gelesen'&&t[0]!=='bilder'}).map(function(t){return '/thema/'+t[0]+'/'})).map(function(p){return '<url><loc>https://'+dom+p+'</loc></url>'}).join('\n')+'\n</urlset>\n'});
  files.push({path:'LIESMICH.txt',data:'IANES Journal – Website\n\nDiesen Ordner (den Inhalt, nicht den Ordner selbst) lädst du nach ~/html auf deinem Uberspace hoch,\nzum Beispiel mit Cyberduck oder FileZilla per SFTP.\n\nErzeugt am '+new Date().toLocaleString('de-DE')+' aus '+all.length+' veröffentlichten Texten.\nSchriften: Shippori Mincho, Manrope, IBM Plex Mono, Syne (SIL Open Font License).\n'});
  return {files:files,count:all.length,missing:missing(S)}}

function missing(S){var I=S.imp||{},m=[];if(!I.name)m.push('Name im Impressum');if(!I.street||!I.city)m.push('Anschrift im Impressum');if(!(I.mail||S.mail))m.push('E-Mail');if(!(S.host&&S.host.name))m.push('Hoster im Datenschutz');if(!S.domain)m.push('Domain (für Sitemap und Links)');return m}

/* ---------- Quartalsausgabe (Druck, A5) ---------- */
var SEASON=[['冬','Winter','fuyu'],['春','Frühling','haru'],['夏','Sommer','natsu'],['秋','Herbst','aki']];
function quarterOf(iso){if(!iso)return null;var m=+iso.slice(5,7);return {y:+iso.slice(0,4),q:Math.floor((m-1)/3)+1}}
function inQuarter(x,y,q){var o=quarterOf(x.date);return !!o&&o.y===y&&o.q===q}
function issueCandidates(A,y,q){return A.texts().filter(function(x){return (x.status==='Fertig'||x.status==='Veröffentlicht')&&x.rubrik!=='Brief'&&inQuarter(x,y,q)}).sort(function(a,b){return String(a.date).localeCompare(String(b.date))})}
var ORDER=['Wissenschaftlicher Text','Persönlicher Text','Zuihitsu','Kanji erklärt','Rezension','Fotoreihe'];
function issue(A,o){var S=A.site(),I=S.imp||{},se=SEASON[o.q-1],F=window.IANES_SITE_FONTS||{},L=o.texts.slice().sort(function(a,b){var d=ORDER.indexOf(a.rubrik)-ORDER.indexOf(b.rubrik);return d||String(a.date).localeCompare(String(b.date))}),dom=(S.domain||'').replace(/^https?:\/\//,'').replace(/\/$/,'');
  function ff(n,fam,w){return F[n]?"@font-face{font-family:'"+fam+"';font-weight:"+w+";src:url(data:font/woff2;base64,"+F[n]+") format('woff2')}":''}
  var RC={japan:'#E8384F',feminismus:'#FF48B0',aesthetik:'#FFB511',geist:'#00A95C',zuihitsu:'#FF6C2F',kanji:'#0078BF',gelesen:'#765BA7',bilder:'#00838A'};
  var SC=[['#0078BF','#FF48B0'],['#FF48B0','#00A95C'],['#FFB511','#0078BF'],['#FF6C2F','#765BA7']][o.q-1];
  var GRAIN="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";
  var css=[ff('shippori-400.woff2','Shippori Mincho',400),ff('shippori-500.woff2','Shippori Mincho',500),ff('manrope.woff2','Manrope','200 800'),ff('plexmono-400.woff2','IBM Plex Mono',400),ff('syne-800.woff2','Syne',800),
   "@page{size:A5;margin:16mm 14mm 18mm;@bottom-center{content:counter(page);font:700 8pt 'Manrope',sans-serif;color:#141414}}@page cover{margin:0;@bottom-center{content:none}}",
   ":root{--ink:#16161A;--soft:#55565C;--paper:#FBF8F1;--a:"+SC[0]+";--b:"+SC[1]+";--fd:'Syne','Arial Black',sans-serif;--fs:'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho',serif;--fb:'Manrope','Helvetica Neue',sans-serif;--fm:'IBM Plex Mono',monospace}",
   "*{box-sizing:border-box}html,body{margin:0}body{font:9.4pt/1.55 var(--fb);color:var(--ink);background:#cfcdc6;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
   ".sheet{width:148mm;min-height:210mm;margin:12mm auto;background:var(--paper);padding:16mm 14mm 18mm;box-shadow:0 1px 8px rgba(0,0,0,.15);position:relative}",
   "@media print{body{background:none}.sheet{width:auto;min-height:0;margin:0;padding:0;box-shadow:none;background:none}}",
   ".sheet+.sheet{break-before:page}",
   "h1,h2,h3{margin:0;line-height:1.05;text-wrap:balance}",
   ".lab{font-family:var(--fm);font-size:6.8pt;letter-spacing:.14em;text-transform:uppercase}",
   /* Cover im Riso-Look: zwei versetzte Farbschichten, Korn, plakative Schrift */
   ".cover{page:cover;height:210mm;padding:13mm 12mm;overflow:hidden;background:var(--paper);display:flex;flex-direction:column;justify-content:space-between;isolation:isolate}",
   "@media print{.cover{height:210mm;padding:13mm 12mm;background:var(--paper)}}",
   ".cover::after{content:'';position:absolute;inset:0;background-image:"+GRAIN+";mix-blend-mode:multiply;opacity:.16;pointer-events:none}",
   ".cover .mast{font-family:var(--fd);font-size:46pt;letter-spacing:.02em;line-height:.9;color:var(--a);position:relative}",
   ".cover .mast span{position:absolute;left:1.2mm;top:1.2mm;color:var(--b);mix-blend-mode:multiply}",
   ".cover .nr{display:flex;justify-content:space-between;font-family:var(--fm);font-size:7pt;letter-spacing:.14em;text-transform:uppercase;margin-top:4mm;border-top:1.4pt solid var(--ink);padding-top:2mm}",
   ".cover .art2{position:relative;height:95mm;margin:2mm -2mm}",
   ".cover .blob{position:absolute;border-radius:50%;mix-blend-mode:multiply}",
   ".cover .b1{width:78mm;height:78mm;background:var(--a);left:4mm;top:10mm}.cover .b2{width:62mm;height:62mm;background:var(--b);right:2mm;top:0}",
   ".cover .k{position:absolute;right:6mm;bottom:-6mm;font-family:var(--fs);font-weight:500;font-size:150pt;line-height:1;color:var(--ink);mix-blend-mode:multiply}",
   ".cover .k i{position:absolute;left:2mm;top:2mm;font-style:normal;color:var(--b);opacity:.9}",
   ".cover .se{font-family:var(--fd);font-size:26pt;line-height:1;text-transform:uppercase}",
   ".cover ul{list-style:none;padding:0;margin:3mm 0 0;display:flex;flex-wrap:wrap;gap:1.6mm}",
   ".cover li{font-weight:700;font-size:7.8pt;padding:1.2mm 2.6mm;border-radius:20mm;color:#fff;background:var(--c)}",
   ".sticker{position:absolute;right:12mm;top:40mm;width:26mm;height:26mm;border-radius:50%;background:var(--ink);color:var(--paper);display:grid;place-items:center;text-align:center;font:700 6.8pt/1.15 var(--fb);transform:rotate(12deg);z-index:2}",
   /* Inhalt */
   ".toc{list-style:none;padding:0;margin:5mm 0 0}.toc li{display:grid;grid-template-columns:11mm 1fr;gap:3mm;align-items:center;padding:2.2mm 0;border-bottom:.8pt solid var(--ink)}",
   ".toc .tk{width:10mm;height:10mm;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-family:var(--fs);font-size:12pt}",
   ".toc b{font-family:var(--fd);font-size:11pt;display:block;line-height:1.1}",
   ".h-inhalt{font-family:var(--fd);font-size:30pt;text-transform:uppercase;color:var(--a)}",
   ".vorwort{margin-top:7mm;padding:4mm;background:color-mix(in srgb,var(--b) 18%,var(--paper));font-family:var(--fs);font-size:10.2pt;line-height:1.6}",
   /* Texte */
   ".art header{margin:-16mm -14mm 6mm;padding:12mm 14mm 6mm;background:var(--c);color:#fff;position:relative;overflow:hidden}",
   "@media print{.art header{margin:0 0 6mm;padding:7mm 6mm 5mm}}",
   ".art header .hk{position:absolute;right:-2mm;top:-8mm;font-family:var(--fs);font-size:86pt;line-height:1;color:#fff;opacity:.28}",
   ".art h1{font-family:var(--fd);font-size:21pt;margin:2.5mm 0 2mm;max-width:105mm;position:relative}",
   ".art .lead{font-size:10pt;margin:0;max-width:100mm;position:relative;font-weight:500}.art .meta{font-family:var(--fm);font-size:6.8pt;margin-top:2.5mm;opacity:.85}",
   ".prose p{margin:0 0 2.5mm;text-align:justify;hyphens:auto;orphans:3;widows:3}",
   ".prose>p:first-child::first-letter{font-family:var(--fd);font-size:28pt;float:left;line-height:.85;margin:1mm 1.6mm 0 0;color:var(--c)}",
   ".prose h2{font-family:var(--fd);font-size:12pt;margin:5mm 0 2mm;break-after:avoid;color:var(--c)}.prose h3{font-family:var(--fd);font-size:10.5pt;margin:4mm 0 1.5mm;break-after:avoid}",
   ".prose blockquote{margin:4.5mm 0;padding:3mm 4mm;background:color-mix(in srgb,var(--c) 16%,var(--paper));border-left:2.4mm solid var(--c);font-family:var(--fs);font-size:11.5pt;line-height:1.4;break-inside:avoid}.prose blockquote p{margin:0;text-align:left}",
   ".prose ul{padding-left:0;list-style:none;margin:0 0 2.5mm}.prose li{padding-left:4.5mm;position:relative;margin-bottom:1mm}.prose li::before{content:'';position:absolute;left:0;top:1.6mm;width:2mm;height:2mm;border-radius:50%;background:var(--c)}",
   ".kbig{font-family:var(--fs);font-size:100pt;line-height:1;color:var(--c);text-align:center;margin:0 0 5mm;position:relative}",
   ".kbig::before{content:'';position:absolute;left:50%;top:50%;width:44mm;height:44mm;border-radius:50%;background:color-mix(in srgb,var(--c) 20%,transparent);transform:translate(-40%,-55%);z-index:-1}",
   ".src{margin-top:6mm;border-top:1.2pt solid var(--ink);padding-top:2mm;font-size:7.3pt;color:var(--soft)}.src ol{padding-left:4mm;margin:1.5mm 0 0}",
   ".notes{background-image:radial-gradient(circle,color-mix(in srgb,var(--a) 55%,transparent) .45mm,transparent .5mm);background-size:5mm 5mm;min-height:160mm;margin-top:5mm}",
   ".h-notes{font-family:var(--fd);font-size:20pt;text-transform:uppercase;color:var(--b)}",
   ".imp{font-size:7.8pt;line-height:1.5}.imp h2{font-family:var(--fm);font-size:6.8pt;letter-spacing:.14em;text-transform:uppercase;font-weight:400;margin:4.5mm 0 1mm}",
   ".imp .end{margin-top:10mm;padding:5mm;background:var(--a);color:#fff;font-family:var(--fd);font-size:15pt;line-height:1.1}",
   ".bar{position:sticky;top:0;background:#16161A;color:#eee;font:12px/1.4 system-ui,sans-serif;padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;z-index:5}.bar button{font:inherit;background:#FFE800;color:#16161A;border:0;padding:6px 12px;cursor:pointer;font-weight:700}",
   "@media print{.bar{display:none!important}}"].join('\n');
  function C(x){return RC[themaOf(x)]||'#E8384F'}
  var pages=[];
  pages.push('<section class="sheet cover"><div><div class="mast">IANES<span aria-hidden="true">IANES</span></div><div class="nr"><span>Journal · Nr. '+esc(o.nr||1)+'</span><span>'+se[1]+' '+o.y+'</span></div></div>'+
    '<div class="art2" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="k" lang="ja">'+se[0]+'<i>'+se[0]+'</i></span></div>'+
    '<div><div class="se">'+se[1]+' '+o.y+'</div><ul>'+L.slice(0,4).map(function(x){return '<li style="--c:'+C(x)+'">'+esc(x.title||'')+'</li>'}).join('')+'</ul></div>'+
    (o.preis?'<div class="sticker">'+esc(o.preis)+'</div>':'')+'</section>');
  pages.push('<section class="sheet"><h2 class="h-inhalt">Inhalt</h2><ol class="toc">'+L.map(function(x){var t=T(themaOf(x));return '<li style="--c:'+C(x)+'"><span class="tk" lang="ja">'+t[1]+'</span><span><b>'+esc(x.title||'Ohne Titel')+'</b><span class="lab">'+esc(x.rubrik)+' · '+esc(t[2])+'</span></span></li>'}).join('')+'</ol>'+(o.vorwort?'<div class="vorwort">'+A.md2html(o.vorwort)+'<p class="lab" style="margin:2mm 0 0">'+esc(S.name||'Ianes')+'</p></div>':'')+'</section>');
  L.forEach(function(x){var t=T(themaOf(x)),src=(x.sources||'').trim(),k=x.rubrik==='Kanji erklärt'?((x.title||'').match(/[\u3400-\u9fff]/)||[''])[0]:'';
    pages.push('<section class="sheet art" style="--c:'+C(x)+'"><header><span class="hk" lang="ja" aria-hidden="true">'+t[1]+'</span><span class="lab">'+esc(t[2])+' · '+esc(x.rubrik)+'</span><h1>'+esc(x.title||'Ohne Titel')+'</h1>'+(x.sub?'<p class="lead">'+esc(x.sub)+'</p>':'')+'<div class="meta">'+esc(S.name||'Ianes')+' · '+deD(x.date)+'</div></header>'+(k?'<div class="kbig" lang="ja" aria-hidden="true">'+k+'</div>':'')+'<div class="prose">'+A.md2html(x.body)+'</div>'+(src?'<div class="src"><span class="lab">Quellen</span><ol>'+src.split('\n').filter(function(l){return l.trim()}).map(function(l){return '<li>'+A.inl(l.replace(/^\d+[.)]\s*/,''))+'</li>'}).join('')+'</ol></div>':'')+'</section>')});
  for(var n=0;n<(+o.notes||0);n++)pages.push('<section class="sheet"><h2 class="h-notes">Notizen</h2><div class="notes"></div></section>');
  pages.push('<section class="sheet imp"><span class="lab">Impressum</span><h2>Herausgeberin und verantwortlich für den Inhalt</h2><p>'+esc(I.name||'[Vor- und Nachname]')+'<br>'+esc(I.street||'[Straße und Hausnummer]')+'<br>'+esc(I.city||'[PLZ und Ort]')+'<br>'+esc(I.mail||S.mail||'[E-Mail]')+'</p>'+
    '<h2>Druck</h2><p>'+esc(o.druck||'[Name und Ort der Druckerei oder des Copyshops]')+'</p>'+
    '<h2>Ausgabe</h2><p>IANES Journal · Nr. '+esc(o.nr||1)+' · '+se[1]+' '+o.y+(o.auflage?' · Auflage '+esc(o.auflage)+' Exemplare':'')+'</p>'+
    '<h2>Online</h2><p>'+(dom?esc(dom):'[Domain]')+(S.insta?'<br>'+esc(S.insta.replace(/^https?:\/\/(www\.)?/,'')):'')+'</p>'+
    '<h2>Satz</h2><p>Syne, Manrope, Shippori Mincho und IBM Plex Mono (SIL Open Font License). Alle Texte © '+o.y+' '+esc(I.name||S.name||'Ianes')+'.</p>'+
    '<div class="end">Lesen, weitergeben, widersprechen.</div></section>');
  var pagesNote='Die Ausgabe hat '+pages.length+' Abschnitte. Lange Texte laufen über mehrere Seiten. Für ein geheftetes Heft muss die Seitenzahl durch 4 teilbar sein: Prüf sie in der PDF und füg bei Bedarf Notizseiten hinzu.';
  return '<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IANES Journal · '+se[1]+' '+o.y+'</title><style>'+css+'</style></head><body>'+
    '<div class="bar"><b>IANES Journal · '+se[1]+' '+o.y+'</b><span>'+esc(pagesNote)+'</span><button type="button" onclick="window.print()">Drucken oder als PDF sichern</button></div>'+pages.join('\n')+'</body></html>'}

window.IANES_SITE={THEMEN:THEMEN,themaOf:themaOf,missing:missing,build:build,zip:zip,SEASON:SEASON,issueCandidates:issueCandidates,issue:issue,quarterOf:quarterOf};
})();
