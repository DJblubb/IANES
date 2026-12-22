/* IANES · Schnell eintragen (Tippen oder Diktieren) */
(function(){
var $=function(s){return document.querySelector(s)},H=window.ianesHost||null;
function get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function put(k,v){localStorage.setItem(k,JSON.stringify(v))}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function pad(n){return String(n).padStart(2,'0')}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
var MON=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
var WDN=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
var NUM={ein:1,eine:1,einen:1,einer:1,zwei:2,drei:3,vier:4,'fünf':5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,'zwölf':12,zwanzig:20,'dreißig':30,'vierzig':40,'fünfzig':50,neunzig:90};

/* ---------- Verstehen ---------- */
function parse(raw){var s=' '+raw.replace(/[„“"]/g,'').replace(/\s+/g,' ').trim()+' ',low=s.toLowerCase(),now=new Date(),date=null,start='',end='',dur=0,cut=[];
  function hit(re,fn){var m=low.match(re);if(m){fn(m);cut.push(m[0])}return m}
  Object.keys(NUM).forEach(function(w){low=low.replace(new RegExp('(\\s)'+w+'(?=\\s+(stunde|stunden|minute|minuten|tag|tagen|km|kilometer)\\b)','g'),'$1'+NUM[w])});
  // Datum
  hit(/\s(heute|heut)\s/,function(){date=new Date(now)})||hit(/\s(übermorgen)\s/,function(){date=new Date(now);date.setDate(date.getDate()+2)})||hit(/\s(morgen)\s(?!früh)/,function(){date=new Date(now);date.setDate(date.getDate()+1)})||hit(/\s(gestern)\s/,function(){date=new Date(now);date.setDate(date.getDate()-1)});
  if(!date)hit(/\s(?:am\s)?(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{2,4}))?\s/,function(m){var y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):now.getFullYear();date=new Date(y,+m[2]-1,+m[1]);if(!m[3]&&date<new Date(now.getFullYear(),now.getMonth(),now.getDate()))date.setFullYear(y+1)});
  if(!date)hit(new RegExp('\\s(?:am\\s)?(\\d{1,2})\\.?\\s('+MON.join('|')+')(?:\\s(\\d{4}))?\\s'),function(m){var y=m[3]?+m[3]:now.getFullYear();date=new Date(y,MON.indexOf(m[2]),+m[1]);if(!m[3]&&date<new Date(now.getFullYear(),now.getMonth(),now.getDate()))date.setFullYear(y+1)});
  if(!date)hit(/\sin\s(\d+)\s(tag|tagen|woche|wochen)\s/,function(m){date=new Date(now);date.setDate(date.getDate()+(+m[1])*(/woche/.test(m[2])?7:1))});
  if(!date)hit(/\s(nächste|kommende)\swoche\s/,function(){date=new Date(now);date.setDate(date.getDate()+7)});
  if(!date)hit(new RegExp('\\s(?:am\\s|nächsten\\s|kommenden\\s|diesen\\s)?('+WDN.join('|')+')(?:abend|morgen|mittag|nachmittag)?\\s'),function(m){var w=WDN.indexOf(m[1]);date=new Date(now);var d=(w-now.getDay()+7)%7;date.setDate(date.getDate()+(d===0?7:d))});
  // Uhrzeit
  hit(/\s(?:von\s)?(\d{1,2})(?:[:.](\d{2}))?\s?(?:uhr\s)?bis\s(\d{1,2})(?:[:.](\d{2}))?\s?(?:uhr)?\s/,function(m){start=pad(+m[1])+':'+(m[2]||'00');end=pad(+m[3])+':'+(m[4]||'00')});
  if(!start)hit(/\sum\shalb\s(\d{1,2})\s(?:uhr\s)?/,function(m){var h=(+m[1]+23)%24;start=pad(h)+':30'});
  if(!start)hit(/\s(?:um\s)?(\d{1,2})[:.](\d{2})\s?(?:uhr)?\s/,function(m){start=pad(+m[1])+':'+m[2]});
  if(!start)hit(/\sum\s(\d{1,2})\s?(?:uhr)?\s/,function(m){start=pad(+m[1])+':00'});
  if(!start)hit(/\s(\d{1,2})\suhr\s/,function(m){start=pad(+m[1])+':00'});
  if(start&&+start.slice(0,2)>=1&&+start.slice(0,2)<=6&&!/\s(morgens|früh|nachts)\s/.test(low))start=pad(+start.slice(0,2)+12)+start.slice(2);
  if(end&&+end.slice(0,2)>=1&&+end.slice(0,2)<=7&&start&&+start.slice(0,2)>=12)end=pad(+end.slice(0,2)+12)+end.slice(2);
  if(start&&/\s(abends|nachmittags)\s/.test(low)&&+start.slice(0,2)<12){start=pad(+start.slice(0,2)+12)+start.slice(2);cut.push(low.match(/\s(abends|nachmittags)\s/)[0])}
  // Dauer
  hit(/\s(\d+(?:[.,]\d+)?)\s?(std|stunde|stunden|h)\s/,function(m){dur=Math.round(parseFloat(m[1].replace(',','.'))*60)});
  hit(/\s(\d+)\s?(min|minute|minuten)\s/,function(m){dur+=+m[1]});
  var km=0;hit(/\s(\d+(?:[.,]\d+)?)\s?(km|kilometer)\s/,function(m){km=parseFloat(m[1].replace(',','.'))});
  // Ziel erkennen
  var F=get('ianes-freunde-v1'),Hb=get('ianes-hobbys-v1'),who=[];
  if(F&&F.contacts)F.contacts.forEach(function(c){[c.name,c.nick,(c.name||'').split(' ')[0]].filter(Boolean).forEach(function(n){if(n.length>2&&new RegExp('\\s(?:mit\\s(?:der\\s|dem\\s)?)?'+n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s').test(low)&&who.indexOf(c.id)<0)who.push(c.id)})});
  if(!Hb||!Hb.hobbies)Hb={hobbies:[['yoga','Yoga'],['pole','Pole Dance'],['gym','Gym'],['laufen','Laufen'],['schwimmen','Schwimmen'],['spazieren','Spazieren'],['lesen','Lesen'],['gitarre','Gitarre'],['malen','Malen'],['japanisch','Japanisch'],['meditation','Meditation'],['vegan','Vegan kochen']].map(function(x){return {id:x[0],name:x[1]}})};
  var hob=null;if(Hb&&Hb.hobbies){var best=0;Hb.hobbies.forEach(function(h){[h.name,h.id].forEach(function(n){var k=String(n||'').toLowerCase().split(/[ (&]/)[0];if(k.length>2&&low.indexOf(k)>-1&&k.length>best){best=k.length;hob=h}})});
    if(!hob&&/\s(gelaufen|joggen|gejoggt)\s/.test(low))hob=Hb.hobbies.filter(function(h){return h.id==='laufen'})[0];if(!hob&&/\s(geschwommen)\s/.test(low))hob=Hb.hobbies.filter(function(h){return h.id==='schwimmen'})[0];if(!hob&&/\s(gelesen)\s/.test(low))hob=Hb.hobbies.filter(function(h){return h.id==='lesen'})[0]}
  var past=/\s(war|gemacht|habe|hab|bin|gelaufen|geschwommen|gelesen|gekocht|gespielt|trainiert|geübt|gestern)\s/.test(low)||(date&&iso(date)<iso(now));
  var target=hob&&(past||(!start&&!who.length))?'hobbys':who.length||/\s(treffen|treff|date|kaffee mit|essen mit|besuch|geburtstag)\s/.test(low)?'freunde':'buero';
  /* To-do: ohne Uhrzeit ist es ein To-do, außer es klingt eindeutig nach einem ganztägigen Termin. Mit To-do-Wort immer ein To-do. */
  var todoKw=/(to-?do|aufgabe|erinner|nicht vergessen|\bmuss\b|erledigen|kaufen|besorgen|anrufen|bezahlen|überweisen|abgeben|zurückschreiben|schreiben|beantworten|aufräumen|putzen|waschen|kündigen|beantragen|drucken|abholen|bestellen|vorbereiten|fertig machen|lernen|organisieren|buchen|reservieren|mailen|melden|zurückrufen|sortieren|reparieren|einreichen|ausfüllen)/i.test(low);
  var eventKw=/(termin|arzt|ärztin|zahnarzt|frisör|friseur|geburtstag|urlaub|konzert|prüfung|klausur|vorlesung|seminar|sprechstunde|reise|flug|feier|party|hochzeit|deadline|frist|workshop|messe|ausstellung|interview|schicht|tattoo|festival|kino|theater)/i.test(low);
  if(target!=='hobbys'&&!who.length&&(todoKw||(!start&&!eventKw)))target='todo';
  var area=/\s(uni|vorlesung|seminar|prüfung|klausur|sprechstunde|lerngruppe|abgabe|tutorium)\s/.test(low)?'uni':/\s(tattoo|beratung|kundin|kunde|atelier|workshop|stechen)\s/.test(low)?'atelier':/\s(interview|artikel|redaktion|journal|recherche)\s/.test(low)?'journal':/\s(schicht|arbeit|job)\s/.test(low)?'job':'privat';
  // Titel: erkannte Teile entfernen
  var t=s;cut.forEach(function(c){var i=t.toLowerCase().indexOf(c);if(i>-1)t=t.slice(0,i)+' '+t.slice(i+c.length)});
  t=t.replace(/\b(trag(e)?|eintragen|bitte|termin:|ich|habe|hab|war|bin|heute|einen termin|ein termin|termin am)\b/gi,' ').replace(/\s+(ein|am|um|im)\s*$/i,'').replace(/^\s*(am|um|ein|einen)\s+/i,'').replace(/\s+/g,' ').trim();
  if(target==='hobbys'){t=t.replace(/\b(gemacht|gelaufen|geschwommen|gelesen|trainiert|geübt|gespielt|gekocht|joggen|gejoggt)\b/gi,' ').replace(/\s+/g,' ').trim();if(!t||t.length<3)t=hob.name}
  t=t.charAt(0).toUpperCase()+t.slice(1);
  if(target==='todo')t=t.replace(/\b(to-?do|aufgabe)\s*:?/gi,' ').replace(/\b(ich muss|muss ich|nicht vergessen|erinnere mich( daran)?,?)\b/gi,' ').replace(/\s+/g,' ').trim();
  return {raw:raw,target:target,title:t||raw,date:iso(date||now),start:start,end:end,dur:dur||(target==='hobbys'?30:60),km:km,area:area,who:who,hobby:hob?hob.id:'',hasDate:!!date}}

/* ---------- Oberfläche ---------- */
var Q=null;
function css(){var st=document.createElement('style');st.textContent=
'#qe{border:1px solid var(--ink);background:var(--paper);color:var(--ink);padding:0;width:min(680px,calc(100% - 32px));box-shadow:0 30px 80px -20px rgba(0,0,0,.5)}'+
'#qe::backdrop{background:rgba(20,20,20,.4);backdrop-filter:blur(3px)}'+
'.qbar{display:flex;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid var(--line)}'+
'.qbar .seal{width:2.2rem;height:2.2rem}'+
'.qbar input{flex:1;font:inherit;font-family:var(--f-display);font-size:1.3rem;border:0;background:none;color:var(--ink);outline:none;min-width:0}'+
'.qmic{width:44px;height:44px;border-radius:50%;border:1.5px solid var(--ink);background:none;cursor:pointer;display:grid;place-items:center;flex:none;color:var(--ink)}'+
'.qmic:hover{background:var(--ink);color:var(--paper)}.qmic svg{width:20px;height:20px}'+
'.qmic.on{background:var(--shu-2);border-color:var(--shu-2);color:#fff;animation:qpulse 1.2s ease-in-out infinite}@keyframes qpulse{50%{box-shadow:0 0 0 8px rgba(192,57,43,.18)}}'+
'.qbody{padding:16px 18px;display:flex;flex-direction:column;gap:14px}'+
'.qex{display:flex;flex-wrap:wrap;gap:6px}.qex button{all:unset;cursor:pointer;font-size:.82rem;border:1px dashed var(--line);padding:5px 10px;color:var(--ink-soft)}.qex button:hover{border-color:var(--ink);color:var(--ink)}'+
'.qtarget{display:flex;gap:6px}.qtarget button{all:unset;cursor:pointer;display:flex;gap:8px;align-items:center;border:1px solid var(--line);padding:7px 12px;font-size:.86rem}.qtarget button img{width:22px;height:22px}.qtarget button[aria-pressed=true]{border-color:var(--ink);background:var(--ink);color:var(--paper)}'+
'.qgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}'+
'.qgrid label{display:flex;flex-direction:column;gap:5px;font-family:var(--f-mono);font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-soft)}'+
'.qgrid input,.qgrid select{font:inherit;font-family:var(--f-body);letter-spacing:0;text-transform:none;font-size:.95rem;padding:8px 10px;border:1px solid var(--line);background:var(--card);color:var(--ink)}'+
'.qgrid .wide{grid-column:1/-1}.qfoot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 18px;border-top:1px solid var(--line)}'+
'.qhint{font-size:.8rem;color:var(--ink-soft)}'+'.qclash{border-left:3px solid var(--line);padding:8px 12px;font-size:.88rem;background:var(--card)}.qclash.ok{border-left-color:var(--moss)}.qclash.bad{border-left-color:var(--shu-2);background:color-mix(in srgb,var(--shu-2) 8%,var(--card))}.qclash ul{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:2px}.qclash li span{font-family:var(--f-mono);font-size:.78rem;display:inline-block;min-width:96px;color:var(--ink-soft)}.qclash small{color:var(--ink-soft)}'+'.qdict{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center;border:1px solid var(--shu-2);padding:12px 14px;font-size:.9rem;line-height:1.5;background:color-mix(in srgb,var(--shu-2) 6%,var(--card))}.qkeys{display:flex;gap:4px}.qkeys kbd{font-family:var(--f-mono);font-size:.8rem;border:1px solid var(--ink);border-bottom-width:3px;padding:6px 9px;background:var(--card);animation:qpulse 1.2s ease-in-out infinite}.qkeys kbd+kbd{animation-delay:.3s}';document.head.appendChild(st)}
var MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
function build(){css();var d=document.createElement('dialog');d.id='qe';d.setAttribute('aria-label','Schnell eintragen');
  d.innerHTML='<div class="qbar"><span class="seal" lang="ja" aria-hidden="true">記</span><input id="qe-in" type="text" autocomplete="off" placeholder="Was möchtest du eintragen?" aria-label="Was möchtest du eintragen?"><button class="qmic" type="button" id="qe-mic" title="Diktieren" aria-label="Diktieren">'+MIC+'</button></div><div class="qbody" id="qe-body"></div><div class="qfoot"><span class="qhint" id="qe-hint"></span><span style="display:flex;gap:8px"><button class="btn ghost" type="button" id="qe-x">Abbrechen</button><button class="btn" type="button" id="qe-ok" disabled>Eintragen</button></span></div>';
  document.body.appendChild(d);
  $('#qe-in').addEventListener('input',function(){Q=this.value.trim()?parse(this.value):null;show()});
  $('#qe-in').addEventListener('keydown',function(e){if(e.key==='Enter'&&Q){e.preventDefault();save()}});
  $('#qe-x').addEventListener('click',function(){d.close()});$('#qe-ok').addEventListener('click',save);
  $('#qe-mic').addEventListener('click',dictate);
  d.addEventListener('close',stopRec);
  d.addEventListener('click',function(e){var t=e.target.closest('[data-qt],[data-qx]');if(!t)return;if(t.dataset.qx){$('#qe-in').value=t.dataset.qx;Q=parse(t.dataset.qx);show();$('#qe-in').focus();return}Q.target=t.dataset.qt;show()});
  d.addEventListener('change',function(e){var t=e.target;if(!Q||!t.dataset.qf)return;var k=t.dataset.qf;Q[k]=t.type==='number'?+t.value:t.value;if(k==='who')Q.who=t.value?[t.value]:[];if(k==='date'||k==='start'||k==='end'){var cb=document.querySelector('#qe .qclash');if(cb)cb.outerHTML=clash(Q)}})}
function show(){var keepD=$('#qe-dict');var B=$('#qe-body'),F=get('ianes-freunde-v1'),Hb=get('ianes-hobbys-v1');
  if(!Q){B.innerHTML='<span class="label">Zum Beispiel</span><div class="qex">'+['Morgen Miete überweisen','Morgen um 15 Uhr Zahnarzt','Freitag 19:30 Kino mit Lena','Heute 45 Minuten Yoga gemacht','Am 14.12. Vorlesung Ethnologie 10 bis 12 Uhr','Gestern 5 km gelaufen'].map(function(x){return '<button type="button" data-qx="'+esc(x)+'">„'+esc(x)+'“</button>'}).join('')+'</div>';$('#qe-ok').disabled=true;
    $('#qe-hint').textContent=H&&H.platform==='darwin'?'🎙 Tipp aufs Mikro oder drück zweimal fn zum Diktieren.':'Tipp einfach los, Enter trägt ein.';return}
  $('#qe-ok').disabled=false;
  var T=[['todo','To-do','img/hub.png'],['buero','Büro · Termin','img/buero.png'],['freunde','Freunde · Treffen','img/freunde.png'],['hobbys','Hobbys · Eintrag','img/hobbys.png']];
  var f='<div class="qtarget" role="group" aria-label="Wohin?">'+T.map(function(x){return '<button type="button" data-qt="'+x[0]+'" aria-pressed="'+(Q.target===x[0])+'"><img src="'+x[2]+'" alt="">'+x[1]+'</button>'}).join('')+'</div><div class="qgrid">';
  f+='<label class="wide">Titel<input data-qf="title" value="'+esc(Q.title)+'"></label><label>Datum<input type="date" data-qf="date" value="'+Q.date+'"></label>';
  if(Q.target==='todo')f+='<label>Uhrzeit (optional)<input type="time" data-qf="start" value="'+Q.start+'"></label>';
  if(Q.target!=='hobbys'&&Q.target!=='todo')f+='<label>Beginn<input type="time" data-qf="start" value="'+Q.start+'"></label>';
  if(Q.target==='buero')f+='<label>Ende<input type="time" data-qf="end" value="'+Q.end+'"></label><label>Bereich<select data-qf="area">'+[['privat','Privat'],['uni','Uni'],['atelier','Atelier'],['journal','Journal'],['job','Job'],['freunde','Freunde']].map(function(a){return '<option value="'+a[0]+'"'+(Q.area===a[0]?' selected':'')+'>'+a[1]+'</option>'}).join('')+'</select></label>';
  if(Q.target==='freunde')f+='<label>Mit wem?<select data-qf="who"><option value="">niemand Bestimmtes</option>'+((F&&F.contacts)||[]).map(function(c){return '<option value="'+c.id+'"'+(Q.who.indexOf(c.id)>-1?' selected':'')+'>'+esc(c.name)+'</option>'}).join('')+'</select></label>';
  if(Q.target==='hobbys')f+='<label>Hobby<select data-qf="hobby">'+((Hb&&Hb.hobbies)||[]).map(function(h){return '<option value="'+h.id+'"'+(Q.hobby===h.id?' selected':'')+'>'+esc(h.name)+'</option>'}).join('')+'</select></label><label>Dauer (Min.)<input type="number" min="0" data-qf="dur" value="'+Q.dur+'"></label>';
  B.innerHTML=f+'</div>'+clash(Q);if(keepD)B.insertBefore(keepD,B.firstChild);$('#qe-hint').textContent='Enter trägt ein.'}
function mins(h){if(!h)return null;var p=h.split(':');return +p[0]*60+(+p[1]||0)}
function dayItems(date){var L=[],B=get('ianes-buero-v1'),F=get('ianes-freunde-v1');
  ((B&&B.events)||[]).forEach(function(e){var r=(function(e,ds){if(!e.rep)return null;if(ds<e.date||(e.repUntil&&ds>e.repUntil)||(e.skip||[]).indexOf(ds)>-1)return false;var a=new Date(e.date+'T12:00'),b=new Date(ds+'T12:00'),n=Math.round((b-a)/864e5);return e.rep==='m'?a.getDate()===b.getDate():n%({w:7,'2w':14,'4w':28}[e.rep]||1)===0})(e,date);if(r===null?(e.date===date||(e.endDate&&e.date<=date&&e.endDate>=date)):r)L.push({s:e.start||'',e:e.end||'',t:e.title,src:'Büro'})});
  ((F&&F.plans)||[]).forEach(function(p){if(p.date===date&&!p.done)L.push({s:p.time||'',e:'',t:p.title,src:'Freunde'})});
  return L.sort(function(a,b){return (a.s||'99').localeCompare(b.s||'99')})}
function clash(q){if(q.target==='hobbys'||q.target==='todo')return '';var L=dayItems(q.date),a=mins(q.start),ae=mins(q.end)||(a!=null?a+60:null),hit=[];
  if(a!=null)L.forEach(function(x){var b=mins(x.s);if(b==null)return;var be=mins(x.e)||b+60;if(a<be&&b<ae)hit.push(x)});
  var d=new Date(q.date+'T12:00'),day=['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()]+', '+d.getDate()+'.'+(d.getMonth()+1)+'.';
  var li=function(x){return '<li><span>'+(x.s?esc(x.s)+(x.e?'–'+esc(x.e):''):'ganztägig')+'</span>'+esc(x.t)+' <small>'+x.src+'</small></li>'};
  if(hit.length)return '<div class="qclash bad"><b>Achtung, das überschneidet sich</b> am '+day+' mit:<ul>'+hit.map(li).join('')+'</ul>'+(L.length>hit.length?'<span class="note">Sonst noch an dem Tag: '+L.filter(function(x){return hit.indexOf(x)<0}).map(function(x){return (x.s?x.s+' ':'')+esc(x.t)}).join(' · ')+'</span>':'')+'</div>';
  if(L.length)return '<div class="qclash"><b>Passt.</b> Am '+day+' steht schon:<ul>'+L.map(li).join('')+'</ul></div>';
  return '<div class="qclash ok"><b>Der '+day+' ist noch frei.</b></div>'}
function save(){if(!Q)return;var q=Q,t=q.target,msg='';
  try{
  if(t==='todo'){if(!window.ianesAddTodo)throw new Error('To-dos gehen nur auf der Übersicht.');window.ianesAddTodo({t:(q.start?q.start+' · ':'')+q.title,date:q.date});msg=q.date===iso(new Date())?'Als To-do für heute eingetragen':'Als To-do eingetragen'}
  else if(t==='buero'){var b=get('ianes-buero-v1');if(!b||!b.events)throw new Error('Öffne IANES Büro einmal, dann klappt es.');var KN={privat:'Privat',uni:'Sonstiges',atelier:'Sonstiges',journal:'Sonstiges',job:'Sonstiges',freunde:'Sonstiges'};
    b.events.push({id:uid(),title:q.title,date:q.date,endDate:'',start:q.start||'',end:q.end||(q.start?pad((+q.start.slice(0,2)+1)%24)+q.start.slice(2):''),area:q.area,kind:KN[q.area],contact:'',note:'Per Schnelleingabe',dep:0,depPaid:false,bookingId:null});put('ianes-buero-v1',b);msg='Im Büro eingetragen'}
  else if(t==='freunde'){var f=get('ianes-freunde-v1');if(!f||!f.plans)throw new Error('Öffne IANES Freunde einmal, dann klappt es.');f.plans.push({id:uid(),who:q.who,date:q.date,time:q.start||'',title:q.title,place:'',note:'',done:false});put('ianes-freunde-v1',f);msg='Bei Freunde eingetragen'}
  else{var h=get('ianes-hobbys-v1');if(!h||!h.entries)throw new Error('Öffne IANES Hobbys einmal, dann klappt es.');var hb=q.hobby||(h.hobbies[0]||{}).id;h.entries.push({id:uid(),hobby:hb,what:q.title,date:q.date,dur:+q.dur||0,place:'',country:'Deutschland',fun:4,again:false,prac:'',note:q.km?q.km+' km':'',with:''});put('ianes-hobbys-v1',h);msg='In Hobbys eingetragen'}
  }catch(e){window.ianesToast&&window.ianesToast(e.message);return}
  $('#qe').close();if(window.ianesAfterQuick)window.ianesAfterQuick(t,msg+' ✓')}
/* Diktieren: macOS-Diktierfunktion, sonst Spracherkennung des Browsers, falls vorhanden */
var rec=null;
function stopRec(){if(rec){try{rec.stop()}catch(e){}rec=null}$('#qe-mic')&&$('#qe-mic').classList.remove('on')}
function dictate(){var inp=$('#qe-in');inp.focus();
  if(H&&H.platform==='darwin'){try{H.dictate&&H.dictate()}catch(e){}inp.focus();var B=$('#qe-body');if(!$('#qe-dict')){var d=document.createElement('div');d.id='qe-dict';d.className='qdict';d.innerHTML='<div class="qkeys"><kbd>fn</kbd><kbd>fn</kbd></div><div><b>Jetzt zweimal die fn-Taste drücken</b> (auf neueren Macs die 🌐-Taste oder die Mikrofon-Taste oben in der Tastaturreihe) und lossprechen. Der Text erscheint im Feld oben, IANES erkennt Datum und Uhrzeit automatisch.<br><span class="note">Passiert nichts? Systemeinstellungen → Tastatur → Diktat einschalten.</span></div>';B.insertBefore(d,B.firstChild)}$('#qe-hint').textContent='Sprechen, dann Enter zum Eintragen.';return}
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('#qe-hint').textContent='Diktieren geht hier über die Diktierfunktion deines Systems.';return}
  if(rec){stopRec();return}rec=new SR();rec.lang='de-DE';rec.interimResults=true;$('#qe-mic').classList.add('on');
  rec.onresult=function(e){var t='';for(var i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;inp.value=t;Q=parse(t);show()};rec.onerror=function(){stopRec();$('#qe-hint').textContent='Spracherkennung nicht verfügbar. Tipp den Text einfach ein.'};rec.onend=stopRec;rec.start()}
window.ianesQuick=function(o){o=o||{};if(!$('#qe'))build();var t=(o.text||'').trim();Q=t?parse(t):null;$('#qe-in').value=t;show();$('#qe').showModal();setTimeout(function(){var i=$('#qe-in');i.focus();i.setSelectionRange(i.value.length,i.value.length);if(o.dictate)dictate()},40)};
window.ianesParse=parse;
})();
