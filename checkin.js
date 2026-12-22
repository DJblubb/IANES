/* IANES · Check-in und Arbeitsmodus. Kurz, fast nur Antippen. */
(function(){
var $=function(s){return document.querySelector(s)};
function get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addD(s,n){var p=s.split('-'),d=new Date(+p[0],p[1]-1,+p[2]);d.setDate(d.getDate()+n);return iso(d)}
var MOODS=[['energie','晴','strahlend'],['gut','和','gut'],['ruhig','静','ruhig'],['muede','眠','müde'],['gereizt','怒','gereizt'],['traurig','雨','traurig'],['angst','乱','unruhig']];
var SLEEP=[['schlecht','schlecht'],['okay','okay'],['gut','gut']];
var BLEED=[['0','keine'],['1','Schmierblutung'],['2','leicht'],['3','mittel'],['4','stark']];
var SYM=[['kraempfe','Krämpfe'],['kopf','Kopfweh'],['brust','Brustspannen'],['blaeh','Blähbauch'],['hunger','Heißhunger'],['haut','Pickel'],['ruecken','Rücken']];
var AREAS=[['studium','学','Studium'],['atelier','彫','Atelier'],['journal','筆','Journal'],['orga','帳','Orga & Büro'],['haushalt','家','Haushalt'],['koerper','体','Sport & Körper'],['freunde','友','Menschen'],['ruhe','休','Erholung']];
var TIME=[['1','1 Stunde'],['3','2 bis 3 Stunden'],['5','halber Tag'],['8','ganzer Tag'],['0','heute frei']];
var IDEAS={studium:['Karteikarten lernen','Text lesen','Hausarbeit schreiben','Vorlesung nacharbeiten'],atelier:['Skizzen zeichnen','Termine beantworten','Atelier aufräumen'],journal:['Artikel schreiben','Interview vorbereiten','Recherche'],orga:['Belege sortieren','Mails beantworten','Rechnung schreiben'],haushalt:['Wäsche','Einkaufen','Aufräumen','Kochen'],koerper:['Training','Yoga','Spazieren'],freunde:['Jemanden anrufen','Nachricht schreiben'],ruhe:['Lesen','Nichts tun, ohne schlechtes Gewissen']};
function cycleDay(){var H=get('ianes-hobbys-v1');if(!H||!H.cycle||!H.cycle.days||H.demo)return null;var D=H.cycle.days,t=iso(new Date()),start=null;
  Object.keys(D).sort().forEach(function(d){if(d>t)return;if(+(D[d].b||0)>=2&&![1,2,3].some(function(k){return +((D[addD(d,-k)]||{}).b||0)>=1}))start=d});
  if(!start)return null;var n=Math.round((new Date(t)-new Date(start))/864e5)+1;return n>45?null:n}
function suggestions(areas){var S=[],St=get('ianes-bridge-studium-v1'),H=get('ianes-hobbys-v1');
  if(St&&St.due)S.push(St.due+' Karteikarten lernen');
  if(H&&H.body&&H.body.plans){var wd=(new Date().getDay()+6)%7;H.body.plans.filter(function(p){return p.active&&(p.week||[]).indexOf(wd)>-1}).forEach(function(p){S.push(p.name)})}
  (areas.length?areas:['studium','orga','haushalt']).forEach(function(a){(IDEAS[a]||[]).forEach(function(x){if(S.indexOf(x)<0)S.push(x)})});return S.slice(0,12)}
function planned(){var t=iso(new Date()),L=[],B=get('ianes-buero-v1'),F=get('ianes-freunde-v1');
  ((B&&B.events)||[]).filter(function(e){var r=(function(e,ds){if(!e.rep)return null;if(ds<e.date||(e.repUntil&&ds>e.repUntil)||(e.skip||[]).indexOf(ds)>-1)return false;var a=new Date(e.date+'T12:00'),b=new Date(ds+'T12:00'),n=Math.round((b-a)/864e5);return e.rep==='m'?a.getDate()===b.getDate():n%({w:7,'2w':14,'4w':28}[e.rep]||1)===0})(e,t);return (r===null?e.date===t:r)&&!e.demo}).forEach(function(e){L.push([e.start||'',e.title])});
  ((F&&F.plans)||[]).filter(function(p){return p.date===t&&!p.done&&!p.demo}).forEach(function(p){L.push([p.time||'',p.title])});
  return L.sort(function(a,b){return (a[0]||'99').localeCompare(b[0]||'99')})}
function chip(attr,val,on,label,k){return '<button type="button" class="ckc'+(k?' big':'')+'" '+attr+'="'+esc(val)+'" aria-pressed="'+!!on+'">'+(k?'<span class="ckk" lang="ja">'+k+'</span>':'')+'<span>'+esc(label)+'</span></button>'}
var A=null,step=0,STEPS=['mood','body','focus','todo'];
function render(box,done){var k=STEPS[step],cd=cycleDay(),b='';
  if(k==='mood')b='<h3>Wie fühlst du dich gerade?</h3><div class="ckg">'+MOODS.map(function(m){return chip('data-ckmood',m[0],A.mood===m[0],m[2],m[1])}).join('')+'</div>'+
    '<div class="ckpair"><div><h4>Energie</h4><div class="ckbar">'+[1,2,3,4,5].map(function(n){return '<button type="button" data-cken="'+n+'" class="'+(A.en>=n?'on':'')+'" aria-label="Energie '+n+' von 5"></button>'}).join('')+'</div></div><div><h4>Geschlafen</h4><div class="ckg">'+SLEEP.map(function(s){return chip('data-cksl',s[0],A.sleep===s[0],s[1])}).join('')+'</div></div></div>';
  else if(k==='body')b='<h3>Und dein Körper?'+(cd?'<span class="cksub">Zyklustag '+cd+'</span>':'')+'</h3><h4>Periode heute</h4><div class="ckg">'+BLEED.map(function(x){return chip('data-ckb',x[0],A.bTouched&&A.b===x[0],x[1])}).join('')+'</div><h4>Spürst du etwas?</h4><div class="ckg">'+SYM.map(function(x){return chip('data-cks',x[0],A.s.indexOf(x[0])>-1,x[1])}).join('')+'</div>';
  else if(k==='focus'){var P=planned();b='<h3>Worum geht es heute?</h3><div class="ckg">'+AREAS.map(function(a){return chip('data-cka',a[0],A.areas.indexOf(a[0])>-1,a[2],a[1])}).join('')+'</div><h4>Wie viel Zeit hast du dafür?</h4><div class="ckg">'+TIME.map(function(x){return chip('data-ckt',x[0],A.time===x[0],x[1])}).join('')+'</div>'+
    (P.length?'<h4>Schon geplant</h4><ul class="ckplan">'+P.map(function(p){return '<li><span>'+esc(p[0]||'·')+'</span>'+esc(p[1])+'</li>'}).join('')+'</ul>':'')}
  else b='<h3>Was willst du heute schaffen? <span class="cksub">bis zu 3</span></h3><div class="ckg">'+suggestions(A.areas).map(function(s){return chip('data-cki',s,A.intents.indexOf(s)>-1,s)}).join('')+'</div><div class="ckrow"><input type="text" id="ck-new" placeholder="Oder kurz selbst schreiben und Enter" autocomplete="off"></div>'+
    (A.intents.length?'<h4>Deine Auswahl · das Erste ist das Wichtigste</h4><ol class="ckpick">'+A.intents.map(function(x,i){return '<li><span>'+esc(x)+'</span>'+(i?'<button type="button" data-ckup="'+i+'" title="Nach vorne">↑</button>':'<span class="ckstar">zuerst</span>')+'</li>'}).join('')+'</ol>':'');
  box.innerHTML='<div class="checkin card"><div class="ckhead"><span class="label">Check-in · 朝</span><span class="ckdots">'+STEPS.map(function(s,i){return '<i class="'+(i<step?'on':i===step?'cur':'')+'"></i>'}).join('')+'</span><button type="button" class="cklink" data-ck="later">Später</button></div><div class="ckbody">'+b+'</div><div class="ckfoot"><button type="button" class="cklink" data-ck="back"'+(step?'':' hidden')+'>Zurück</button><span style="flex:1"></span><button type="button" class="cklink" data-ck="skip">Überspringen</button><button type="button" class="btn" data-ck="next">'+(step===STEPS.length-1?'Los geht’s':'Weiter')+'</button></div></div>';
  var nw=$('#ck-new');if(nw)nw.addEventListener('keydown',function(e){if(e.key==='Enter'&&this.value.trim()&&A.intents.length<3){A.intents.push(this.value.trim());render(box,done);setTimeout(function(){var n=$('#ck-new');if(n)n.focus()},10)}})}
function finish(done){var t=iso(new Date()),H=get('ianes-hobbys-v1');
  if(A.mood||A.bTouched||A.s.length||A.en){var fill=function(d){d.s=d.s||[];if(A.mood&&A.mood!=='muede')d.mood=A.mood;if(A.en)d.en=A.en;if(A.bTouched)d.b=+A.b||undefined;A.s.forEach(function(x){if(d.s.indexOf(x)<0)d.s.push(x)});if((A.mood==='muede'||A.sleep==='schlecht')&&d.s.indexOf(A.sleep==='schlecht'?'schlaf':'muede')<0)d.s.push(A.sleep==='schlecht'?'schlaf':'muede');return d};
    /* Hobbys noch mit Beispieldaten: in den Eingang legen, Hobbys übernimmt es beim Start mit eigenen Daten */
    if(!H||H.demo||(H.cycle&&H.cycle.demo)){var I=get('ianes-inbox-v1')||{};I.cycle=I.cycle||{};I.cycle[t]=fill(I.cycle[t]||{s:[]});localStorage.setItem('ianes-inbox-v1',JSON.stringify(I));A.later=!H||!!H.demo}
    if(H&&!H.demo){H.cycle=H.cycle||{days:{}};H.cycle.days[t]=fill(H.cycle.days[t]||{s:[]});localStorage.setItem('ianes-hobbys-v1',JSON.stringify(H));A.wroteCycle=true}}
  done({mood:A.mood,en:A.en,sleep:A.sleep,areas:A.areas,time:A.time,intents:A.intents.map(function(x){return {t:x,done:false}}),cycle:A.wroteCycle?true:A.later?'later':false})}
function toggle(arr,v,max){var i=arr.indexOf(v);if(i>-1)arr.splice(i,1);else if(!max||arr.length<max)arr.push(v)}
window.ianesCheckin={MOODS:MOODS,AREAS:AREAS,TIME:TIME,
  show:function(box,done,prev){A={mood:prev&&prev.mood||'',en:prev&&prev.en||0,sleep:prev&&prev.sleep||'',b:'0',bTouched:false,s:[],areas:(prev&&prev.areas||[]).slice(),time:prev&&prev.time||'',intents:prev&&prev.intents?prev.intents.map(function(i){return i.t}):[]};step=0;render(box,done);
    box.onclick=function(ev){var t=ev.target.closest('button');if(!t)return;var d=t.dataset;
      if(d.ckmood){A.mood=A.mood===d.ckmood?'':d.ckmood;render(box,done);return}
      if(d.cken){A.en=+d.cken;render(box,done);return}
      if(d.cksl){A.sleep=A.sleep===d.cksl?'':d.cksl;render(box,done);return}
      if(d.ckb!=null){A.b=d.ckb;A.bTouched=true;render(box,done);return}
      if(d.cks){toggle(A.s,d.cks);render(box,done);return}
      if(d.cka){toggle(A.areas,d.cka);render(box,done);return}
      if(d.ckt!=null){A.time=A.time===d.ckt?'':d.ckt;render(box,done);return}
      if(d.cki){toggle(A.intents,d.cki,3);render(box,done);return}
      if(d.ckup){var i=+d.ckup,x=A.intents.splice(i,1)[0];A.intents.unshift(x);render(box,done);return}
      if(d.ck==='later'){done(null);return}
      if(d.ck==='back'){step=Math.max(0,step-1);render(box,done);return}
      if(d.ck==='next'||d.ck==='skip'){var nw=$('#ck-new');if(nw&&nw.value.trim()&&A.intents.length<3)A.intents.push(nw.value.trim());if(step<STEPS.length-1){step++;render(box,done)}else finish(done)}}}};

/* ---------- Aufwärmen: drei Kanji und eine Frage zur Bewegung ---------- */
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
var SPORT_IDS=['yoga','pole','gym','laufen','schwimmen','spazieren','fussball','meditation','tanzen','rad','klettern'];
function kanjiQs(){var K=window.ZEN_KANJI||[],H=window.ZEN_HEISIG||{},ks=shuffle(K.filter(function(k){return H[k[0]]}));if(ks.length<6)return [];
  var kw=function(x){return H[x[0]][0]+' · '+H[x[0]][1]},others=function(k,n,f){return shuffle(ks.filter(function(x){return x!==k&&f(x)!==f(k)})).slice(0,n)};
  var a=ks[0],b=ks[1],c=ks.filter(function(x,i){return i>1&&x[2]&&x[2]!=='–'})[0]||ks[2];
  return [{kind:'kanji',label:'Kanji · Bedeutung',big:a[0],q:'Welches Heisig-Schlüsselwort gehört dazu?',opts:shuffle([kw(a)].concat(others(a,3,kw).map(kw))),right:kw(a),extra:a[1]+' · '+a[2]+' · '+a[5]},
    {kind:'kanji',label:'Kanji · Zeichen finden',q:'Welches Zeichen bedeutet „'+H[b[0]][0]+'“ ('+H[b[0]][1]+')?',opts:shuffle([b[0]].concat(others(b,3,function(x){return x[0]}).map(function(x){return x[0]}))),right:b[0],bigopts:true,extra:b[0]+' · '+b[1]+' · '+b[2]},
    {kind:'kanji',label:'Kanji · Lesung',big:c[0],q:'Wie liest man das Zeichen allein (Kun-Lesung)?',opts:shuffle([c[2]].concat(others(c,3,function(x){return x[2]}).filter(function(x){return x[2]&&x[2]!=='–'}).map(function(x){return x[2]}))).slice(0,4),right:c[2],extra:H[c[0]][0]+' · '+H[c[0]][1]+' · '+c[5]}]}
function sportList(){var H=get('ianes-hobbys-v1'),L=((H&&H.hobbies)||[]).filter(function(h){return h.cat==='sport'||SPORT_IDS.indexOf(h.id)>-1}).map(function(h){return [h.id,h.name]});
  if(!L.length)L=[['yoga','Yoga'],['pole','Pole Dance'],['gym','Gym'],['laufen','Laufen'],['schwimmen','Schwimmen'],['spazieren','Spazieren']];return L.slice(0,9)}
function warmSet(){var L=kanjiQs();L.push({kind:'move',label:'Bewegung',q:'Und Bewegung heute?',opts:sportList()});return {qs:L,i:0,score:0,picked:null,move:null}}
var WQ=null;
window.ianesWork={render:function(box,ctx){var t=iso(new Date());if(!WQ||WQ.date!==t||ctx.fresh){WQ=warmSet();WQ.date=t;ctx.fresh=false}
  var done=WQ.i>=WQ.qs.length,I=(ctx.intents||[]).filter(function(i){return !i.done}),first=I[0]?I[0].t:'',html='';
  if(done){var nq=WQ.qs.filter(function(q){return q.right}).length;
    html='<div class="ph2"><span class="label">Aufwärmen · 始</span><button type="button" class="cklink" data-wnew>Neue Runde</button></div><h3>'+WQ.score+' von '+nq+' Kanji richtig'+(WQ.score===nq?'. 完璧!':'.')+'</h3>'+(WQ.move?'<p class="note">'+esc(WQ.move)+'</p>':'')+'<p class="note">Kopf ist warm. Jetzt eine Sache, ganz klein anfangen.</p>'+
      '<div class="ckg" style="margin-top:12px">'+(I.length?I.map(function(i){return '<button type="button" class="ckc" data-wp="'+esc(i.t)+'" aria-pressed="'+((ctx.pick||first)===i.t)+'"><span>'+esc(i.t)+'</span></button>'}).join(''):'<span class="note">Im Check-in kannst du Vorhaben wählen.</span>')+'</div>'+
      '<div class="wgo"><span class="ckg">'+[5,10,25].map(function(m){return '<button type="button" class="ckc" data-wmin="'+m+'" aria-pressed="'+((ctx.min||10)===m)+'"><span>'+m+' Min.</span></button>'}).join('')+'</span><button type="button" class="btn" data-wstart>Anfangen</button></div>'}
  else{var q=WQ.qs[WQ.i],ans=WQ.picked;
    html='<div class="ph2"><span class="label">Aufwärmen · '+(WQ.i+1)+' von '+WQ.qs.length+'</span><span class="ckdots">'+WQ.qs.map(function(_,k){return '<i class="'+(k<WQ.i?'on':k===WQ.i?'cur':'')+'"></i>'}).join('')+'</span></div><span class="wlabel">'+esc(q.label)+'</span>'+(q.big?'<div class="wbig" lang="ja">'+q.big+'</div>':'')+'<h3>'+esc(q.q)+'</h3>';
    if(q.kind==='move'){if(!ans)html+='<div class="ckg">'+q.opts.map(function(o){return '<button type="button" class="ckc big" data-wmv="'+o[0]+'"><span>'+esc(o[1])+'</span></button>'}).join('')+'<button type="button" class="ckc big" data-wmv="__pause"><span>Heute Pause</span></button></div>';
      else if(ans==='__pause')html+='<div class="wfeed"><b>Auch gut.</b> Ruhetage gehören dazu.<button type="button" class="btn small" data-wnext>Fertig</button></div>';
      else{var nm=(q.opts.filter(function(o){return o[0]===ans})[0]||[ans,ans])[1];html+='<p class="note">'+esc(nm)+': schon gemacht oder kommt noch?</p><div class="wmove"><div><span class="wlabel" style="margin:0 0 6px">Schon gemacht, wie lange?</span><div class="ckg">'+[15,30,45,60,90].map(function(m){return '<button type="button" class="ckc" data-wlog="'+m+'"><span>'+m+' Min.</span></button>'}).join('')+'</div></div><div><span class="wlabel" style="margin:0 0 6px">Kommt noch</span><button type="button" class="ckc" data-wtodo><span>Als Vorhaben für heute</span></button></div></div><button type="button" class="cklink" data-wback style="margin-top:10px">Andere Wahl</button>'}}
    else html+='<div class="wopts'+(q.bigopts?' kanjiopts':'')+'">'+q.opts.map(function(o){var cls='';if(ans!=null){if(o===q.right)cls=' right';else if(o===ans)cls=' wrong'}return '<button type="button" class="wopt'+cls+'" data-wa="'+esc(o)+'"'+(ans!=null?' disabled':'')+(q.bigopts?' lang="ja"':'')+'>'+esc(o)+'</button>'}).join('')+'</div>'+
      (ans!=null?'<div class="wfeed">'+(ans===q.right?'<b>Richtig.</b> ':'<b>Fast.</b> Richtig ist: '+esc(q.right)+'. ')+(q.extra?'<span class="note" lang="ja">'+esc(q.extra)+'</span>':'')+'<button type="button" class="btn small" data-wnext>Weiter</button></div>':'')}
  box.innerHTML='<div class="card work">'+html+'</div>';
  box.onclick=function(ev){var b=ev.target.closest('button');if(!b)return;var d=b.dataset,q=WQ.qs[WQ.i];
    if(d.wa!=null&&WQ.picked==null){WQ.picked=d.wa;if(d.wa===q.right)WQ.score++;window.ianesWork.render(box,ctx);return}
    if(d.wmv){WQ.picked=d.wmv;window.ianesWork.render(box,ctx);return}
    if(d.wback!=null){WQ.picked=null;window.ianesWork.render(box,ctx);return}
    if(d.wlog){var nm=(q.opts.filter(function(o){return o[0]===WQ.picked})[0]||[])[1]||WQ.picked;if(ctx.onMoveLog)ctx.onMoveLog(WQ.picked,nm,+d.wlog);WQ.move=nm+' mit '+d.wlog+' Minuten im Tagebuch eingetragen.';WQ.i++;WQ.picked=null;if(ctx.onDone)ctx.onDone(WQ.score);window.ianesWork.render(box,ctx);return}
    if(d.wtodo!=null){var nm2=(q.opts.filter(function(o){return o[0]===WQ.picked})[0]||[])[1]||WQ.picked;if(ctx.onMoveTodo)ctx.onMoveTodo(nm2);WQ.move=nm2+' steht auf deiner Liste für heute.';WQ.i++;WQ.picked=null;if(ctx.onDone)ctx.onDone(WQ.score);window.ianesWork.render(box,ctx);return}
    if(d.wnext!=null){WQ.i++;WQ.picked=null;if(WQ.i>=WQ.qs.length&&ctx.onDone)ctx.onDone(WQ.score);window.ianesWork.render(box,ctx);return}
    if(d.wnew!=null){ctx.fresh=true;window.ianesWork.render(box,ctx);return}
    if(d.wp){ctx.pick=d.wp;window.ianesWork.render(box,ctx);return}
    if(d.wmin){ctx.min=+d.wmin;window.ianesWork.render(box,ctx);return}
    if(d.wstart!=null){ctx.onStart(ctx.pick||first||'Einfach anfangen',ctx.min||10)}}}};
})();
