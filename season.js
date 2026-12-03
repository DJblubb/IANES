/* IANES – zwölf kleine Pixelbilder durchs Jahr, je eines für zwei der 24 Sekki (ungefähr ein Monat) */
(function(){
var W=48,H=30;
/* id, Start (MMTT), Stempel, Name, Sekki */
var LIST=[
  ['ume',  204,'梅','Pflaumenblüte','立春 · 雨水'],
  ['me',   305,'芽','Erwachen','啓蟄 · 春分'],
  ['sakura',404,'桜','Kirschblüte','清明 · 穀雨'],
  ['koi',  505,'鯉','Frisches Grün','立夏 · 小満'],
  ['ame',  606,'雨','Regenzeit','芒種 · 夏至'],
  ['umi',  707,'海','Hochsommer','小暑 · 大暑'],
  ['hanabi',807,'火','Feuerwerk','立秋 · 処暑'],
  ['tsuki',907,'月','Mondschau','白露 · 秋分'],
  ['momiji',1008,'紅','Ahornrot','寒露 · 霜降'],
  ['kaki', 1107,'柿','Kakizeit','立冬 · 小雪'],
  ['yuki', 1207,'雪','Schneezeit','大雪 · 冬至'],
  ['yu',   105,'湯','Tiefer Winter','小寒 · 大寒']];
var BY={};LIST.forEach(function(x){BY[x[0]]=x});
var ORDER=LIST.map(function(x){return x[0]});
function current(d){d=d||new Date();var v=(d.getMonth()+1)*100+d.getDate(),cur='yu';
  LIST.slice().sort(function(a,b){return a[1]-b[1]}).forEach(function(x){if(v>=x[1])cur=x[0]});return cur}
function rnd(seed){var s=seed;return function(){s=(s*9301+49297)%233280;return s/233280}}

function painter(g){
  var P={px:function(x,y,c){if(x<0||y<0||x>=W||y>=H)return;g.fillStyle=c;g.fillRect(x|0,y|0,1,1)},
    rect:function(x,y,w,h,c){g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)},
    sky:function(a,b,top,bot){for(var y=top;y<bot;y++){g.fillStyle=(y-top)<(bot-top)/2?a:b;g.fillRect(0,y,W,1)}
      for(var x=0;x<W;x+=2)P.px(x+((top+bot)>>1)%2,(top+bot)>>1,b)},
    disc:function(cx,cy,r,c){for(var y=-r;y<=r;y++)for(var x=-r;x<=r;x++)if(x*x+y*y<=r*r+r*.6)P.px(cx+x,cy+y,c)},
    blob:function(cx,cy,r,cols,seed){var R=rnd(seed);for(var y=-r;y<=r;y++)for(var x=-r-1;x<=r+1;x++){var d=x*x*.8+y*y;if(d<=r*r+R()*r*1.4)P.px(cx+x,cy+y,cols[(R()*cols.length)|0])}},
    dots:function(cx,cy,rx,ry,n,cols,seed){var R=rnd(seed);for(var i=0;i<n;i++){var a=R()*6.283,r=Math.sqrt(R());P.px(Math.round(cx+Math.cos(a)*rx*r),Math.round(cy+Math.sin(a)*ry*r),cols[(R()*cols.length)|0])}},
    mount:function(cx,peak,base,half,c,snow,snowRows){for(var y=peak;y<base;y++){var w=Math.round((y-peak)/(base-peak)*half);for(var x=-w;x<=w;x++)P.px(cx+x,y,((y-peak)<snowRows&&!(y-peak===snowRows-1&&(x%2)))?snow:c)}},
    branch:function(pts,c){for(var i=0;i<pts.length-1;i++){var a=pts[i],b=pts[i+1],n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));for(var k=0;k<=n;k++)P.px(Math.round(a[0]+(b[0]-a[0])*k/n),Math.round(a[1]+(b[1]-a[1])*k/n),c)}},
    susuki:function(x0,base,n,stem,plume){for(var s=0;s<n;s++){var x=x0+s*3,h=7+(s%3)*2;for(var y=0;y<h;y++)P.px(x+(y>h-3?1:0),base-y,stem);P.px(x+1,base-h,plume);P.px(x+2,base+1-h,plume);P.px(x+2,base-h,plume)}},
    pine:function(cx,top,dark,mid,snow){P.rect(cx-1,top+17,2,4,'#4a342c');for(var t=0;t<3;t++){var y0=top+t*5;for(var y=0;y<6;y++){var w=Math.round(y*((5+t*2)/6))+1;for(var x=-w;x<=w;x++)P.px(cx+x,y0+y,snow&&y<2&&Math.abs(x)<w?snow:(x+y)%3?dark:mid)}}}};
  return P}

var SCENES={
  ume:function(P){P.sky('#e4e2e9','#f1eef0',0,22);P.mount(36,10,22,14,'#b9bfca','#f3f3f5',4);
    P.rect(0,21,W,9,'#eef0f2');P.rect(0,25,W,5,'#e1e5ea');[[4,23,6],[22,26,9],[38,24,5]].forEach(function(p){P.rect(p[0],p[1],p[2],1,'#a3b08d');P.rect(p[0]+1,p[1]+1,p[2]-2,1,'#93a27c')});
    var bk='#3d2e2a';P.rect(13,21,3,7,bk);P.branch([[14,21],[12,17],[14,13],[12,9]],bk);P.branch([[13,17],[7,13],[4,13]],bk);P.branch([[14,15],[20,12],[25,12]],bk);P.branch([[14,13],[18,7]],bk);P.branch([[12,10],[8,6]],bk);
    P.dots(14,11,11,6,46,['#d94a6a','#e86f8a','#f3b5c3','#ffffff'],3);
    P.rect(22,10,3,2,'#8a9a4a');P.px(25,10,'#8a9a4a');P.px(21,11,'#6f7d3a');P.px(24,10,'#222')},
  me:function(P){P.sky('#dfe9ee','#eef3ee',0,18);P.mount(12,5,18,13,'#a9b6c4','#f4f5f6',4);P.mount(34,9,18,12,'#b8c3ce','#b8c3ce',0);
    P.rect(0,17,W,13,'#9fbf7a');for(var y=19;y<30;y++)for(var x=(y*7)%3;x<W;x+=2+(y%2))P.px(x,y,(x+y)%5?'#f2d24a':'#e6bc34');
    P.rect(0,17,W,2,'#89ad66');
    P.rect(38,9,1,9,'#5b4038');P.branch([[38,12],[35,10]],'#5b4038');P.branch([[38,11],[41,8]],'#5b4038');P.dots(38,8,4,3,12,['#f2b8c6','#e897ac','#9fbf7a'],5)},
  sakura:function(P){P.sky('#f3dfe2','#f9eee9',0,24);
    P.mount(15,7,24,15,'#9ba7ba','#f6f5f2',4);P.mount(4,14,24,8,'#b4bccb','#b4bccb',0);
    P.rect(0,22,W,8,'#a9c08a');P.rect(0,24,W,6,'#93ad74');for(var x=0;x<W;x+=3)P.px(x,23,'#bcd29c');
    P.rect(25,15,9,1,'#c8442f');P.rect(24,14,11,1,'#a8352a');P.rect(26,17,7,1,'#c8442f');P.rect(27,15,1,8,'#b83c2c');P.rect(31,15,1,8,'#b83c2c');
    P.rect(40,15,2,13,'#5b4038');P.rect(37,18,3,1,'#5b4038');P.rect(42,17,3,1,'#5b4038');
    var pk=['#f2b8c6','#e897ac','#fbd9e1','#f5c7d2'];P.blob(40,10,6,pk,3);P.blob(45,14,4,pk,7);P.blob(35,14,4,pk,11);P.blob(43,6,3,pk,5);
    for(var i=0;i<6;i++)P.px(34+i*2,26+(i%2),'#f2b8c6')},
  koi:function(P){P.sky('#c8e1ec','#e7f2f1',0,20);P.rect(28,4,8,2,'#ffffff');P.rect(30,3,4,1,'#ffffff');P.rect(40,8,5,1,'#f4fafa');
    P.mount(36,12,22,16,'#7fb069','#7fb069',0);P.mount(14,15,22,14,'#9cc47f','#9cc47f',0);
    P.rect(0,21,W,9,'#8fbf6a');P.rect(0,25,W,5,'#7aac58');for(var x=1;x<W;x+=4)P.px(x,22,'#a5cf82');
    P.rect(36,22,7,4,'#efe6d4');P.rect(35,20,9,2,'#4a4f5a');P.rect(37,23,2,3,'#6b5a48');
    P.rect(8,3,1,25,'#6b5a48');P.disc(8,2,1,'#e9c46a')},
  ame:function(P){P.sky('#c3c9d1','#d3d8de',0,20);P.mount(30,8,20,18,'#a7b0bb','#a7b0bb',0);
    P.rect(0,19,W,11,'#6f8a6a');P.rect(0,26,W,4,'#5f7a5b');
    var lf=['#4f7a52','#5d8c5f'];P.blob(10,22,6,lf,2);P.blob(24,23,5,lf,4);
    P.blob(8,19,3,['#7b8fd0','#9aa9e0','#6f7fc0','#b7c4ea'],6);P.blob(14,21,3,['#9a86c9','#b6a3dc','#8370b8'],8);P.blob(23,20,3,['#7b8fd0','#b7c4ea','#9a86c9'],9);P.blob(28,23,2,['#c39ad8','#9a86c9'],1);
    P.rect(37,26,1,1,'#c8442f');for(var i=0;i<11;i++)P.rect(32+i,15+Math.abs(i-5)/3|0,1,1,i%2?'#d9563e':'#c8442f');P.rect(34,14,7,1,'#c8442f');P.rect(37,13,1,1,'#3d2e2a');P.rect(37,16,1,11,'#3d2e2a')},
  umi:function(P){P.sky('#c9e2ec','#e6f2f1',0,18);
    P.disc(38,7,4,'#f3c13f');P.disc(38,7,2,'#f8dc7c');
    P.rect(6,5,7,2,'#ffffff');P.rect(8,4,4,1,'#ffffff');P.rect(18,9,6,1,'#f6fbfb');P.rect(19,8,3,1,'#f6fbfb');
    P.rect(0,18,W,9,'#4b8fb0');P.rect(0,18,W,1,'#3a7896');for(var y=21;y<27;y+=2)for(var x=(y*3)%5;x<W;x+=7)P.px(x,y,'#5ea3c1');
    P.rect(2,16,9,2,'#6f8a5a');P.rect(4,15,5,1,'#6f8a5a');P.rect(6,11,1,4,'#5b4038');P.rect(4,11,5,1,'#355b45');P.rect(3,12,7,1,'#355b45');P.rect(5,10,3,1,'#355b45');
    P.rect(0,27,W,3,'#e8d6a6');P.rect(0,27,W,1,'#f4ead0');
    P.rect(39,22,1,6,'#5b4038');for(var i=0;i<9;i++)P.rect(35+i,21+(i===0||i===8?1:0),1,1,i%2?'#ffffff':'#c8442f');P.rect(36,20,7,1,'#c8442f')},
  hanabi:function(P){P.sky('#1d2340','#283052',0,20);var R=rnd(9);for(var i=0;i<14;i++)P.px((R()*W)|0,(R()*14)|0,'#6d7499');
    P.rect(0,17,W,3,'#151a30');[[2,14,5],[8,15,4],[33,13,4],[38,15,6],[45,14,3]].forEach(function(b){P.rect(b[0],b[1],b[2],3,'#151a30');P.px(b[0]+1,b[1]+1,'#f2c66b')});
    P.rect(0,20,W,10,'#232c4a');for(var y=21;y<30;y+=2)for(var x=(y*5)%6;x<W;x+=8)P.px(x,y,'#2f3a5e');
    P.rect(14,20,22,1,'#3b2a2a');for(var x=15;x<35;x+=4)P.rect(x,21,1,3,'#3b2a2a');P.branch([[14,20],[20,18],[30,18],[36,20]],'#5a3a32')},
  tsuki:function(P){P.sky('#2c385a','#3a4770',0,22);var R=rnd(4);for(var i=0;i<10;i++)P.px((R()*W)|0,(R()*12)|0,'#8f9abd');
    P.disc(34,8,5,'#fbf0cc');P.px(32,7,'#eadcae');P.px(35,10,'#eadcae');P.px(36,6,'#eadcae');P.px(33,9,'#eadcae');
    P.mount(10,15,22,16,'#26304d','#26304d',0);P.rect(0,22,W,8,'#4a4a3e');P.rect(0,22,W,1,'#5a5a4a');
    P.susuki(1,27,5,'#8a7a50','#e8d8a6');P.susuki(36,27,4,'#8a7a50','#e8d8a6');
    P.rect(19,25,10,1,'#8a6a4a');P.rect(20,26,1,3,'#6b5038');P.rect(27,26,1,3,'#6b5038');
    [[21,24],[23,24],[25,24],[22,23],[24,23],[23,22]].forEach(function(d){P.px(d[0],d[1],'#f6f2e6');P.px(d[0]+1,d[1],'#e4dccb')})},
  momiji:function(P){P.sky('#e7c7a6','#f1dcc2',0,22);
    P.disc(11,7,4,'#fbf0cc');P.px(10,6,'#ecdcaa');P.px(12,8,'#ecdcaa');
    P.mount(20,13,22,16,'#b98b6a','#b98b6a',0);P.mount(36,15,22,14,'#a77a5b','#a77a5b',0);
    P.rect(0,22,W,8,'#c7a06a');P.rect(0,25,W,5,'#a8834f');for(var x=1;x<W;x+=4)P.px(x,23,'#d6b47e');
    P.rect(38,14,2,14,'#4a342c');P.rect(35,17,3,1,'#4a342c');P.rect(40,16,3,1,'#4a342c');
    var rd=['#c8442f','#e0703a','#e9a23b','#b33a28'];P.blob(39,10,6,rd,4);P.blob(44,13,3,rd,9);P.blob(33,13,4,rd,2);
    P.susuki(3,27,5,'#b89a60','#f2e2b8');
    for(var i=0;i<5;i++)P.px(30+i*3,27-(i%2),['#c8442f','#e9a23b'][i%2])},
  kaki:function(P){P.sky('#d8d5cf','#e8e5df',0,22);P.mount(14,10,22,14,'#a9a49a','#e9eaec',3);
    P.rect(0,21,W,9,'#b9a582');P.rect(0,25,W,5,'#a69270');for(var x=0;x<W;x+=3)P.px(x+(x%2),22,'#e4e6e9');
    // Bauernhaus mit getrockneten Kaki unter dem Dach
    P.rect(28,16,17,9,'#d9cdb4');P.rect(26,13,21,3,'#5a4a3a');P.rect(28,12,17,1,'#6b5a48');P.rect(33,19,4,6,'#6b5038');
    for(var s=0;s<4;s++)for(var k=0;k<3;k++){P.px(39+s*2,17+k*2,'#d8742a');P.px(39+s*2,16+k*2,'#6b5038')}
    var bk='#3d2e2a';P.rect(11,18,2,10,bk);P.branch([[12,18],[8,13],[5,11]],bk);P.branch([[12,17],[16,12],[19,10]],bk);P.branch([[12,16],[12,9]],bk);P.branch([[9,14],[10,10]],bk);P.branch([[15,13],[17,15]],bk);
    [[5,10],[8,12],[10,9],[12,8],[16,11],[19,9],[17,14],[13,12]].forEach(function(p){P.px(p[0],p[1],'#e8782a');P.px(p[0]+1,p[1],'#f0923a');P.px(p[0],p[1]+1,'#c95f1e');P.px(p[0]+1,p[1]+1,'#e8782a')})},
  yuki:function(P){P.sky('#d5dbe3','#eceff2',0,22);
    P.mount(30,5,22,18,'#8e9aaa','#f7f8fa',9);P.mount(10,12,22,10,'#a5afbc','#f2f4f6',4);
    P.rect(0,21,W,9,'#f4f6f8');P.rect(0,25,W,5,'#e3e8ee');for(var x=0;x<W;x+=5)P.px(x+2,22,'#dfe5ec');
    P.pine(9,6,'#3f5a4a','#355044','#f7f8fa');
    P.rect(36,25,7,2,'#8a8a86');P.rect(38,20,3,5,'#9b9b96');P.rect(36,18,7,2,'#8a8a86');P.rect(37,15,5,3,'#9b9b96');P.rect(38,16,3,1,'#f2c66b');
    P.rect(35,13,9,2,'#8a8a86');P.rect(36,12,7,1,'#f7f8fa');P.rect(35,13,9,1,'#f7f8fa');P.rect(39,11,1,1,'#8a8a86');P.rect(36,18,7,1,'#f7f8fa');
    P.disc(39,17,3,'rgba(242,198,107,.18)')},
  yu:function(P){P.sky('#cdd4dc','#e2e6eb',0,16);P.mount(38,4,16,14,'#98a3b0','#f4f6f8',6);P.pine(6,1,'#3f5a4a','#355044','#f4f6f8');
    P.rect(0,15,W,15,'#f2f4f7');P.rect(0,15,W,1,'#e2e7ed');
    // Becken mit Felsen
    for(var y=0;y<8;y++){var w=Math.round(Math.sqrt(1-Math.pow((y-3.5)/4.2,2))*16);P.rect(24-w,19+y,w*2,1,y<1?'#9fc8d6':'#7fb2c4')}
    [[7,18,5],[38,19,5],[10,25,6],[35,25,6],[22,27,5]].forEach(function(r){P.rect(r[0],r[1],r[2],3,'#8a8a86');P.rect(r[0]+1,r[1]-1,r[2]-2,1,'#f7f8fa');P.rect(r[0],r[1],r[2],1,'#f2f4f7')});
    // Schneeaffe im heißen Wasser
    P.rect(21,19,6,4,'#a08e7e');P.rect(22,18,4,1,'#a08e7e');P.rect(22,20,4,2,'#e9a4a0');P.px(23,20,'#3a2a2a');P.px(25,20,'#3a2a2a');P.px(21,18,'#f7f8fa');P.px(26,18,'#f7f8fa');P.rect(20,23,8,1,'#6fa3b6')}};

/* Bewegung: Teilchen (move) oder eigene Zeichnung (draw) */
function fall(col,n,vx,vy,sway){return {n:n,col:col,move:function(p,t){return [(((p.x+t*p.v*vx+Math.sin(t*1.3+p.s)*sway)%(W+4))+W+4)%(W+4)-2,(p.y+t*p.v*vy)%H]}}}
var FX={
  ume:fall(['#ffffff','#f3b5c3'],5,3,3,1.5),
  me:{n:4,col:['#ffffff','#f6e27a'],move:function(p,t){return [(p.x+Math.sin(t*.7+p.s)*8+W)%W,8+(p.y%10)+Math.sin(t*5+p.s)*1.2]}},
  sakura:fall(['#f2b8c6','#e897ac','#fbd9e1'],9,6,4,2),
  koi:{draw:function(g,t){var C=[['#2f3540','#ffffff',4],['#c8442f','#ffffff',9],['#4a7fb0','#ffffff',14]];
    C.forEach(function(c,i){var len=13-i;for(var x=0;x<len;x++){var y=c[2]+Math.round(Math.sin(t*3-x*.5+i)*(x/len)*1.6);g.fillStyle=c[0];g.fillRect(9+x,y,1,3);if(x%3===1){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(9+x,y+1,1,1)}}
      var ty=c[2]+Math.round(Math.sin(t*3-len*.5+i)*1.6);g.fillStyle=c[0];g.fillRect(9+len,ty-1,1,1);g.fillRect(9+len,ty+3,1,1);g.fillStyle=c[1];g.fillRect(10,c[2]+1,1,1)})}},
  ame:{draw:function(g,t){var R=rnd(21);g.fillStyle='rgba(120,145,175,.75)';for(var i=0;i<26;i++){var x=R()*W,y=R()*H,v=.8+R()*.4;var yy=(y+t*24*v)%H,xx=(x-t*6*v%W+W)%W;g.fillRect(xx|0,yy|0,1,2)}}},
  umi:{n:7,col:['#ffffff','#e8f6fb'],move:function(p,t){var on=Math.sin(t*2+p.s*6)>.55;return on?[(p.x*1.1+t*p.v*3)%W,19+(p.y%8)]:null}},
  hanabi:{draw:function(g,t){[[13,6,'#f2c66b',0],[31,5,'#e86a5a',1.3],[23,9,'#8fd0ff',2.4]].forEach(function(f){var ph=((t+f[3])%3.6)/3.6;if(ph>.7)return;var r=Math.round(ph/.7*6),a=1-ph/.7;
    if(r<1){g.fillStyle=f[2];g.fillRect(f[0],f[1]+3,1,2);return}
    g.globalAlpha=Math.max(.15,a);g.fillStyle=f[2];for(var k=0;k<12;k++){var an=k/12*6.283;g.fillRect(Math.round(f[0]+Math.cos(an)*r),Math.round(f[1]+Math.sin(an)*r+ph*2),1,1)}
    g.globalAlpha=Math.max(.1,a*.5);for(var k2=0;k2<6;k2++){var an2=k2/6*6.283;g.fillRect(Math.round(f[0]+Math.cos(an2)*r*.5),Math.round(f[1]+Math.sin(an2)*r*.5+ph*2),1,1)}
    g.fillRect(f[0]+Math.round(Math.sin(t)*1),21+((f[1]+r)%8),1,1);g.globalAlpha=1})}},
  tsuki:{n:6,col:['#fff7d6','#e8e2c0'],move:function(p,t){return Math.sin(t*1.5+p.s*4)>.2?[p.x,p.y%13]:null}},
  momiji:{n:7,col:['#c8442f','#e0703a','#e9a23b'],move:function(p,t){return [((p.x-t*p.v*5+Math.sin(t*1.6+p.s)*2)%(W+4)+W+4)%(W+4)-2,(p.y+t*p.v*4.5)%H]}},
  kaki:fall(['#ffffff','#f4f6f8'],6,0,2.5,1.4),
  yuki:fall(['#ffffff','#f4f6f8'],16,0,3.5,1.6),
  yu:{n:10,col:['#ffffff'],draw:function(g,t){var R=rnd(13);for(var i=0;i<9;i++){var x=14+R()*20,ph=(t*.35+R())%1;g.globalAlpha=.55*(1-ph);g.fillStyle='#ffffff';g.fillRect(Math.round(x+Math.sin(t+i)*1.5),Math.round(19-ph*12),1,1);g.fillRect(Math.round(x+1+Math.sin(t+i)*1.5),Math.round(19-ph*12),1,1)}g.globalAlpha=1;
    var S=rnd(31);g.fillStyle='#ffffff';for(var j=0;j<8;j++){var sx=S()*W,sy=S()*H;g.fillRect(Math.round((sx+Math.sin(t*.9+j)*1.5+W)%W),Math.round((sy+t*3*(.5+S()*.5))%H),1,1)}}}};

var cache={};
function layer(id){if(cache[id])return cache[id];var c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d');SCENES[id](painter(g));cache[id]=c;return c}
var live=[],timer=0;
var still=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function paint(o,t){var g=o.g;g.drawImage(layer(o.id),0,0);if(still)return;var fx=FX[o.id];if(!fx)return;if(fx.draw){fx.draw(g,t);return}
  o.parts.forEach(function(p){var q=fx.move(p,t);if(!q)return;g.fillStyle=p.c;g.fillRect(Math.round(q[0]),Math.round(q[1]),1,1)})}
function frame(){var t=performance.now()/1000;live=live.filter(function(o){return o.cv.isConnected});
  live.forEach(function(o){if(o.cv.offsetParent!==null)paint(o,t)});timer=live.length?setTimeout(frame,110):0}
function mount(cv,id){if(!SCENES[id])id=current();cv.width=W;cv.height=H;var g=cv.getContext('2d');g.imageSmoothingEnabled=false;var fx=FX[id]||{n:0,col:['#fff']},R=rnd(id.length*31+7),parts=[];
  for(var i=0;i<(fx.n||0);i++)parts.push({x:R()*W,y:R()*H,v:.4+R()*.6,s:R()*6.28,c:fx.col[(R()*fx.col.length)|0]});
  live=live.filter(function(o){return o.cv!==cv});var o={cv:cv,g:g,id:id,parts:parts};live.push(o);paint(o,performance.now()/1000);
  cv.dataset.season=id;cv.setAttribute('aria-label','Pixelbild: '+BY[id][3]);if(!timer)timer=setTimeout(frame,60)}

window.ianesSeason={W:W,H:H,current:current,list:LIST,order:ORDER,draw:mount,
  /* Bild für die Übersicht: Klick blättert durch die zwölf Bilder, danach zurück zum aktuellen */
  figure:function(box){var cur=current(),shown=cur,back=0;
    box.innerHTML='<button type="button" class="seasonpx" title="Durchs Jahr blättern"><canvas role="img"></canvas><span class="sp-k" lang="ja"></span><span class="sp-n"></span></button>';
    var b=box.firstChild,cv=b.querySelector('canvas');
    function show(id){shown=id;mount(cv,id);var x=BY[id];b.querySelector('.sp-k').textContent=x[2];b.querySelector('.sp-n').textContent=x[3]+(id===cur?'':' · '+(ORDER.indexOf(id)+1)+'/12');b.title=x[3]+' · '+x[4]+' (klicken zum Blättern)';b.classList.toggle('peek',id!==cur)}
    show(cur);b.onclick=function(){clearTimeout(back);show(ORDER[(ORDER.indexOf(shown)+1)%12]);if(shown!==cur)back=setTimeout(function(){show(cur)},8000)}}};
})();
