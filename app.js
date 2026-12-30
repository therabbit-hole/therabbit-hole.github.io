// Each wall colour is taken from a detail inside that painting.
const P=[
 ['#2c6a38','Yellow figure with green hair, under a pale moon'],
 ['#a9809b','Black figure on orange, plants growing from an open head'],
 ['#1f8a7e','Pink face on red, teal eyes looking up'],
 ['#7f83c4','Brown figure in flowers, with a bee and a ladybird'],
 ['#8d8c34','Dark figure on pink, one daisy eye and one green'],
 ['#2f3597','Blue hair, closed gold eyes and a vine around the neck'],
 ['#ecc6b4','Hot pink face on maroon, eyes rolled up'],
 ['#c3e3cb','Ochre face on magenta, a blue flower in one eye'],
 ['#c08d30','White hair and winged eyes in a green night sky'],
 ['#3dbb9e','Small turquoise figure curled inside a dark spiral'],
 ['#bcd8ee','Ice blue figure sitting on a mushroom'],
 ['#cbc552','Headless black figure, colour pouring out on red'],
 ['#f0b51c','Striped figure with a green afro, outlined in yellow'],
 ['#3c5aa8','Dark figure with a huge red afro, wrapped in vines'],
 ['#e98ab8','Two faceless figures in an embrace on yellow']
].map(([wall,text],i)=>({n:i+1,wall,text,price:'',id:String(i+1).padStart(2,'0')}));   // price: write it here, for example '£250'
window.P=P;
const CONTACT='';                                                       // the artist's email: requests open a ready-written email once this is filled in
const $=s=>document.querySelector(s),rnd=a=>a[Math.random()*a.length|0];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ink=h=>{const[r,g,b]=[1,3,5].map(i=>{const c=parseInt(h.substr(i,2),16)/255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b>.2?'#241a33':'#ffffff'};

/* ---------- collage ---------- */
const SHAPE=['..XX.O','.XXXX.','XXXXXO','OXXXX.','..XXXX','.OXXX.'].join('');
const faces=Object.keys(FACES).map(Number).filter(k=>k!==10&&k!==12&&k!==15),collage=$('#collage'),tiles=[];
let showing=0;let base=13;                                               // the theme of a first visit; after that, the last one picked
try{const k=+localStorage.getItem('rabbithole-theme');if(P[k-1])base=k}catch{}
let slid=false;                                                          // true while (and just after) a finger has run across the squares, so letting go is not a press
const has=(k,c)=>FACES[k][c]==='1';
function skin(el,k,c){
  if(k<0){el.style.background=P[-k-1].wall;return}
  el.style.background=`url(img/face-${P[k-1].id}.jpg) ${c%6*20}% ${(c/6|0)*20}%/600% 600%`;
}
[...SHAPE].forEach((s,c)=>{
  const t=document.createElement('div');collage.append(t);if(s==='.')return;
  t.className='tile';t.innerHTML='<div><span></span><span></span></div>';
  const o={c,flat:s==='O',box:t.firstChild,a:t.firstChild.children[0],b:t.firstChild.children[1],k:0,busy:false};
  tiles.push(o);
  t.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){o.over=true;flip(o,other(o))}});
  t.addEventListener('pointerleave',()=>{if(!o.over)return;o.over=false});
  t.addEventListener('click',()=>{if(!slid)reveal(o)});
});
// a finger run across the squares turns each one it passes, like the mouse does
let finger=null;
const under=(x,y)=>{const q=collage.getBoundingClientRect(),i=Math.floor((x-q.left)/q.width*6),j=Math.floor((y-q.top)/q.height*6);return i<0||j<0||i>5||j>5?null:tiles.find(o=>o.c===j*6+i)||null};
function touchTile(o){if(o===finger.on)return;if(finger.on)finger.on.over=false;finger.on=o;if(o){o.over=true;flip(o,other(o))}}
collage.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!e.isPrimary)return;slid=false;finger={id:e.pointerId,x:e.clientX,y:e.clientY,on:null}});
addEventListener('pointermove',e=>{
  if(!finger||e.pointerId!==finger.id)return;const dx=e.clientX-finger.x,dy=e.clientY-finger.y,d=Math.hypot(dx,dy);if(!slid&&d<10)return;
  slid=true;const n=Math.max(1,Math.ceil(d/12));for(let i=0;i<=n;i++)touchTile(under(finger.x+dx*i/n,finger.y+dy*i/n));finger.x=e.clientX;finger.y=e.clientY});   // steps in between, so a quick finger skips none
['pointerup','pointercancel'].forEach(t=>addEventListener(t,e=>{if(finger&&e.pointerId===finger.id){if(finger.on)finger.on.over=false;finger=null;setTimeout(()=>slid=false,60)}}));
// any painting that lines up here, but not the one already showing or one beside it, so the collage stays mixed
function choose(o){
  if(o.flat)return -(rnd(P).n);
  const by=tiles.filter(t=>t!==o&&Math.abs(t.c%6-o.c%6)+Math.abs((t.c/6|0)-(o.c/6|0))===1).map(t=>t.k),all=P.map(p=>p.n).filter(k=>k!==o.k),apart=all.filter(k=>!by.includes(k)),lined=apart.filter(k=>faces.includes(k)&&has(k,o.c));
  return rnd(lined.length>2?lined:apart)}
// under the mouse a square always turns to a painting the page is not already themed on
function other(o){
  const now=Math.abs(o.k),f=P.map(p=>p.n).filter(k=>k!==spread&&k!==now),lined=f.filter(k=>o.flat||has(k,o.c));return(o.flat?-1:1)*rnd(lined.length?lined:f)}
function flip(o,k=choose(o)){
  if(o.busy||showing||k===o.k)return;o.busy=true;o.next=k;o.seen=o.k;setTimeout(()=>o.seen=k,260);skin(o.b,k,o.c);o.box.classList.add('go');
  setTimeout(()=>{skin(o.a,k,o.c);o.k=k;o.box.classList.remove('go');o.busy=false},calm?30:580);
}
// the page takes on the background each painting was given
const GROUND=['#e2715f','#ee7b07','#870b13','#edb303','#f2618f','#fadf55','#2a0d0d','#dd5bbd','#1c4a3e','#3b3a25','#921b41','#b41719','#7595d3','#f3dc92','#fdb827'];
function heroColour(k=base){const w=GROUND[k-1],h=$('#hero').style;h.setProperty('--hero',w);h.setProperty('--heroink',ink(w))}

/* ---------- details lifted out of the paintings (scripts/cut_details.py), spread over the page ---------- */
// name, spot, width, how it moves. Spots bl br bm t t2 tr l r r2 hold on to an edge of the page; single letters float
const BITS={
  1:[['moon','tr',34],['cloud2','a',27,'drift'],['cloud3','i',21,'drift'],['cloud3','c',15,'drift'],['cloud2','b',16,'drift'],['curl','h',9,'fly'],['cloud3','f',24,'drift']],
  2:[['vinel','bl',13],['garden','bm',27],['viner','br',15],['vinetop','tr',27],['bee','a',17,'fly'],['butterfly','i',12,'fly'],['leaves','l',15],['rose','b',14,'bob']],
  3:[['eyer','a',23,'blink'],['eyel','i',15,'blink'],['lips','b',14,'bob'],['lips','c',10,'bob'],['eyel','e',14,'blink'],['eyer','f',17,'blink'],['eyel','h',9,'blink'],['lips','d',11,'bob']],
  4:[['vine','br',21],['curll','bl',10],['bee','a',17,'fly'],['butterfly','i',15,'fly'],['ladybird','b',9,'bob'],['pinkflower','c',15,'spin'],['lily','f',24,'spin'],['blueflower','d',14,'spin'],['curl','e',12,'bob'],['blueflower','m',9,'spin']],
  5:[['eye','a',28,'blink'],['daisy','i',12,'spin'],['daisy','c',15,'spin'],['daisy','b',10,'spin'],['daisy','d',14,'spin'],['daisy','e',18,'spin'],['daisy','f',12,'spin'],['daisy','h',8,'spin']],
  6:[['flower','bl',17],['flower','bm',13],['eyel','a',20,'blink'],['eyer','i',16,'blink'],['sprout','b',7,'bob'],['eyer','e',18,'blink'],['sprout','d',8,'bob'],['eyel','f',15,'blink'],['sprout','c',9,'bob']],
  7:[['eyer','a',25,'blink'],['eyel','i',14,'blink'],['lips','b',14,'bob'],['lips','c',10,'bob'],['eyer','e',16,'blink'],['eyel','f',17,'blink'],['lips','h',8,'bob'],['eyel','d',11,'blink']],
  8:[['lavender','bl',14],['bell','bm',10],['vinetop','t',24],['vine2','t2',7],['vine3','l',19],['vine4','r',17],['vine5','r2',21],['butterfly','a',18,'fly'],['blueflower','b',10,'spin'],['blueflower','i',7,'spin']],
  9:[['moon','i',15,'drift'],['butterfly','a',24,'fly'],['jelly1','b',9,'bob'],['jelly2','c',9,'bob'],['jelly3','d',8,'bob'],['jelly4','f',10,'bob'],['ribbon','e',11,'bob'],['planet','h',5,'drift'],['star','j',2.5,'blink'],['star','k',2,'blink'],['curl','m',9,'bob']],
  10:[['figure','a',10,'drift'],['figure','c',8,'bob'],['figure','b',7,'bob'],['figure','e',9,'bob'],['figure','f',11,'drift'],['figure','i',6,'bob'],['figure','d',5,'bob']],
  11:[['mushroom','bl',17],['moth','r',23],['vine1','l',20],['vine2','t',15],['vine4','t2',11],['vine3','r2',11],['butterfly','a',20,'fly'],['butterfly','b',10,'fly'],['butterfly','i',8,'fly']],
  12:[['wave','a',21,'bob'],['curl','e',22,'bob'],['beetle','i',12,'fly'],['bulb','c',12,'bob'],['zed','f',22,'bob'],['blob','b',11,'spin'],['comma','d',7,'bob'],['seeds','h',7,'bob'],['eye','m',6,'bob']],
  13:[['gardenl','bl',17],['gardenr','br',19],['cloud','i',24,'drift'],['cloud2','d',25,'drift'],['butterfly','a',17,'fly'],['fly','b',11,'fly'],['leaf','c',14,'bob'],['tulip','m',9,'bob'],['vine2','f',15,'bob'],['butterfly','e',9,'fly']],
  14:[['garden','bl',17],['grass','br',13],['cloud','r',25],['cloud3','c',20,'drift'],['bee','a',9,'fly'],['redflower','b',15,'bob'],['blueflower','m',10,'spin'],['cloud3','d',22,'drift'],['leaf','k',9,'bob'],['squiggle','e',9,'bob'],['bee','i',7,'fly']],
  15:[['rose','bl',15],['vinetr','tr',15],['tulip','l',13],['viner','r',7],['mushroom','bm',9],['lavender','br',6],['bee','a',16,'fly'],['butterfly','i',11,'fly'],['ladybird','m',15,'bob'],['redflower','b',8,'spin'],['sprout','d',10,'bob'],['squiggle','f',14,'bob'],['redflower','e',7,'spin']]};
const field=$('#bits');
let spread=0;
function setBits(k,from){
  if(k===spread)return;spread=k;
  [...field.children].forEach(slot=>{slot.dataset.gone=1;if(calm)return slot.remove();slot.firstChild.animate({opacity:0,scale:.5},{duration:380,fill:'forwards'}).finished.then(()=>slot.remove(),()=>slot.remove())});
  BITS[k].forEach(([name,spot,w,move='grow'],i)=>{const b=document.createElement('div'),im=new Image();b.className='bit '+spot;im.className=move;im.alt='';im.src=`bits/${P[k-1].id}-${name}.webp`;b.style.setProperty('--w',w);
    im.style.animationDelay=-i*1.37+'s';im.style.animationDuration=`${{fly:7,drift:16,bob:6,spin:38,blink:6.5,grow:7}[move]*(1+i%4*.16)}s`;b.append(im);const slot=document.createElement('div');slot.className='slot';slot.dataset.key=`${k} ${name} ${spot}`;slot.dataset.w=w;slot.append(b);field.append(slot);window.applyBits&&place_(slot.dataset.key);if(calm)return;
    const edge={b:'100% 0 0 0',t:'0 0 100% 0',l:'0 100% 0 0',r:'0 0 0 100%'}[spot[0]],held=move==='grow',r=from&&!held&&field.getBoundingClientRect(),o={duration:from?(held?560:480):held?1500:1000,delay:from?20+i*18:120+i*90,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'};
    if(held)b.animate({clipPath:[`inset(${edge})`,'inset(0)']},o);
    else{const q=b.getBoundingClientRect(),dx=from?from.x-r.left-q.left-q.width/2:0,dy=from?from.y-r.top-q.top-q.height/2:0;b.animate([{opacity:0,translate:`${dx}px ${dy}px`,scale:.1,rotate:'-50deg'},{opacity:1,offset:.25},{opacity:1,translate:'0 0',scale:1,rotate:'0deg'}],o)}
  });
}

/* ---------- pressing a detail: it gets out of the way, then comes back to its place ---------- */
field.addEventListener('click',e=>{
  const b=e.target.closest('.bit');if(!b||b.moving||sucking)return;const im=b.firstChild,how=im.className,r=b.getBoundingClientRect(),W=innerWidth,H=innerHeight,u=Math.min(W,H);
  if(calm){b.animate({opacity:[1,.25,1]},900);return}
  const cx=r.left+r.width/2,cy=r.top+r.height/2;let keys,ms;
  if(how==='grow'){                                                     // rooted at the edge: it bends right over and springs back
    const s=cx<e.clientX?-1:1,[ox,oy]=getComputedStyle(im).transformOrigin.split(' ');b.style.transformOrigin=ox+' '+oy;const side=/\b[lr]2?\b/.test(b.className);
    keys=[0,1,.82,.9,-.3,.16,-.07,0].map(k=>({transform:side?`skewY(${k*s*30}deg) scaleX(${1-Math.abs(k)*.12})`:`skewX(${k*s*(/\bt/.test(b.className)?1:-1)*-32}deg) scaleY(${1-Math.abs(k)*.14})`}));keys.forEach((k,i)=>k.offset=[0,.2,.32,.48,.68,.82,.92,1][i]);ms=2100
  }else{
    let dx=cx-e.clientX,dy=cy-e.clientY,d=Math.hypot(dx,dy);if(d<4){const a=Math.random()*6.3;dx=Math.cos(a);dy=Math.sin(a);d=1}
    const far=Math.max(u*.27,Math.min(Math.max(r.width,r.height)*1.15,u*.42)),hold=(v,c,m,s)=>Math.max(s/2+6,Math.min(m-s/2-6,c+v))-c;dx*=far/d;dy*=far/d;
    let x=hold(dx,cx,W,r.width),y=hold(dy,cy,H,r.height);if(Math.hypot(x,y)<far*.6){x=hold(-dx,cx,W,r.width);y=hold(-dy,cy,H,r.height)}
    const N=32,fly=how==='fly',px=-y,py=x,ease=t=>t*t*(3-2*t);ms=fly?3200:how==='drift'?3400:2600;keys=[];
    for(let i=0;i<=N;i++){const t=i/N,out=t<.3?1-(1-t/.3)**3:t<.55?1:1-ease((t-.55)/.45),arc=Math.sin(Math.PI*Math.min(1,t/.3))*.16*(t<.3)-Math.sin(Math.PI*Math.max(0,(t-.55)/.45))*.3,w=fly?Math.sin(t*21)*.05*Math.sin(Math.PI*t):0;
      keys.push({translate:`${x*out+px*(arc+w)}px ${y*out+py*(arc+w)}px`,rotate:`${how==='spin'?Math.sign(x||1)*out*200:fly?Math.sin(t*15)*14*Math.sin(Math.PI*t):Math.sign(x||1)*out*9}deg`,scale:fly&&i&&i<N?`${i%2?.58:1} 1`:how==='blink'?`1 ${i===2||i===3||i===N-4?.1:1}`:'1 1'})}}
  b.moving=true;b.animate(keys,{duration:ms,easing:how==='grow'?'ease-in-out':'linear'}).finished.then(()=>{b.moving=false;b.style.transformOrigin=''},()=>{})});

/* ---------- pressing a square: the whole painting, four squares wide and five tall ---------- */
const whole=$('#whole');
function reveal(o){
  if(showing||sucking)return;const k=[o.seen,o.next||spread,other(o)].map(Math.abs).find(k=>k!==spread),p=P[k-1],me=showing=Date.now(),at=o.box.getBoundingClientRect(),from={x:at.left+at.width/2,y:at.top+at.height/2};
  heroColour(k);setBits(k,from);try{localStorage.setItem('rabbithole-theme',k);localStorage.setItem('rabbithole-hues',JSON.stringify([GROUND[k-1],ink(GROUND[k-1])]))}catch{}
  whole.style.setProperty('--ratio',RATIO[k]);whole.hidden=false;whole.setAttribute('aria-label',`No. ${k}: ${p.text}. Press to go back to the collage`);
  whole.innerHTML=Array.from({length:20},(_,i)=>`<i class="piece" style="left:${i%4*25}%;top:${(i/4|0)*20}%;background-image:url(img/full-${p.id}.jpg),url(img/mid-${p.id}.jpg);background-position:${i%4*100/3}% ${(i/4|0)*25}%"></i>`).join('');
  tiles.forEach(t=>t.box.parentNode.style.setProperty('--d',Math.hypot(t.c%6-o.c%6,(t.c/6|0)-(o.c/6|0))*55+'ms'));
  pieces('in');collage.classList.add('away');
  clearTimeout(reveal.t);reveal.t=setTimeout(()=>me===showing&&gather(),2200)}
function pieces(way){                                                   // each piece turns over on its way between a collage square and its place in the painting
  if(calm)return;
  [...whole.children].forEach((el,i)=>{const b=el.getBoundingClientRect(),q=collage.getBoundingClientRect(),n=tiles[i%tiles.length].c,s=q.width/6,x=q.left+(n%6+.5)*s-b.left-b.width/2,y=q.top+((n/6|0)+.5)*s-b.top-b.height/2;
    const far={translate:`${x}px ${y}px`,transform:'perspective(700px) rotateY(-90deg) scale(.8)',opacity:0},home={translate:'0 0',transform:'perspective(700px) rotateY(0deg) scale(1)',opacity:1},o={duration:way==='in'?430:520,delay:(way==='in'?40:0)+(i%4+(i/4|0))*(way==='in'?18:28),easing:'cubic-bezier(.2,.8,.2,1)',fill:way==='in'?'backwards':'forwards'};
    el.animate(way==='in'?[far,{opacity:1,offset:.3},home]:[home,{opacity:1,offset:.6},far],o)})}
function gather(){                                                      // every square flips back to the collage as it was; the page keeps the painting's colours and details
  if(!showing||whole.dataset.going)return;whole.dataset.going=1;clearTimeout(reveal.t);pieces('out');
  setTimeout(()=>collage.classList.remove('away'),calm?0:420);
  setTimeout(()=>{whole.hidden=true;whole.innerHTML='';delete whole.dataset.going;showing=0},calm?0:1000)}
whole.onclick=gather;
collage.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showing?gather():reveal(rnd(tiles.filter(o=>Math.abs(o.k)!==spread)))}};
addEventListener('load',()=>setTimeout(()=>Object.keys(BITS).forEach(k=>BITS[k].forEach(([n])=>new Image().src=`bits/${P[k-1].id}-${n}.webp`)),2500));
tiles.forEach(o=>{o.k=o.seen=choose(o);skin(o.a,o.k,o.c)});
if(!calm)setInterval(()=>{if(place==='hero'&&!showing&&!sucking&&!document.hidden)flip(rnd(tiles.filter(o=>!o.over)))},1100);

/* ---------- where you are: hero, museum, shelf (the shop) or wall (see all) ---------- */
const room=$('#room'),hero=$('#hero'),hole=$('#hole'),hall=$('#museum'),bar=$('#bar');let place='hero',sucking=false,opening;
function openMuseum(){return opening??=import('./museum.js').then(()=>{Museum.hooks.exit=climbOut;Museum.hooks.shop=enterShop;Museum.hooks.buy=n=>{if(P[n-1]){show('shelf');pick(n)}};return true}).catch(e=>{console.warn('No 3D here, using the shop instead',e);document.querySelector('[data-v=museum]').hidden=true;return false})}
addEventListener('load',()=>setTimeout(openMuseum,900));
function barColour(){const shop=place==='shelf'||place==='wall',w=P[Math.max(cur,1)-1].wall;bar.style.setProperty('--barink',shop?ink(w):'#fff');bar.style.setProperty('--barwall',shop?w:'#241a33')}
function show(v){
  place=v;const shop=v==='shelf'||v==='wall',set=(el,on)=>{el.classList.toggle('off',!on);el.inert=!on};
  set(hero,v==='hero');set(hall,v==='museum');set(room,shop);set(bar,v!=='hero');
  document.querySelectorAll('#view button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
  if(shop){$('#shelfview').hidden=v!=='shelf';$('#buy').hidden=v!=='shelf';$('#wallview').hidden=v!=='wall'}
  if(window.Museum)Museum.live=v==='museum';barColour();Tune.update();
}
$('#view').onclick=async e=>{const v=e.target.dataset.v;if(!v||v===place)return;if(v==='museum'&&!await openMuseum())return;const first=v==='museum'&&!hall.dataset.seen;show(v);if(first){hall.dataset.seen=1;Museum.arrive()}};
hole.onclick=$('#fallbtn').onclick=fallIn;$('#up').onclick=climbOut;
hero.addEventListener('wheel',e=>{if(e.deltaY>12)fallIn()},{passive:true});
let ty=0;hero.addEventListener('touchstart',e=>ty=e.target.closest('#collage')?-1e4:e.touches[0].clientY,{passive:true});hero.addEventListener('touchend',e=>{if(ty-e.changedTouches[0].clientY>70)fallIn()},{passive:true});

/* ---------- music: one song on the opening page, another in the museum, one volume; a song whose file is missing is skipped ---------- */
// songs in the headphones, by painting number. A painting without one has its label read out instead
const SONGS={15:{file:'bless-the-telephone',title:'Bless the Telephone, Labi Siffre',lift:1.4}};
const Tune=(()=>{
  let hushed=1;                                                         // lower while the headphones are talking
  const box=document.createElement('div'),MAX=.7,rooms={hero,museum:hall},songs={hero:'sweet-thing',museum:'i-love-lucy'};let ctx,vol=40,ears=60,worn=null,held=false;   // through gain nodes, because iPhones ignore audio.volume
  for(const k in songs){const a=new Audio();a.src=`audio/${songs[k]}.mp3`;a.loop=true;a.preload='none';songs[k]={a,k}}
  const pairs={},pair=n=>{if(!pairs[n]){const a=new Audio();a.src=`audio/${SONGS[n].file}.mp3`;a.loop=true;a.preload='auto';const s=pairs[n]={a,k:'pair'+n,lift:SONGS[n].lift||1};a.addEventListener('play',label);a.addEventListener('pause',label);a.addEventListener('error',update)}return pairs[n]};   // worn: the pair on your ears. ears: its own volume, moved with the same slider
  try{const v=localStorage.getItem('rabbithole-volume');if(v!==null&&+v>=0&&+v<=100)vol=+v;const e=localStorage.getItem('rabbithole-headphones');if(e!==null&&+e>=0&&+e<=100)ears=+e}catch{}
  box.id='tune';box.hidden=true;box.innerHTML='<input type="range" min="0" max="100" aria-label="Music volume"><button type="button" tabindex="-1" aria-hidden="true" title="Music volume"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="on" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="no" d="m17 9 5 6m0-6-5 6"/></svg></button>';const dial=box.firstChild;dial.value=vol;
  let shut;const open=(on=true)=>{clearTimeout(shut);box.classList.toggle('open',on);if(on)shut=setTimeout(()=>open(false),3000)};   // a tap slides it out; it tucks itself away again
  box.lastChild.onclick=()=>open(!box.classList.contains('open'));
  const on_=()=>!!worn&&!worn.a.error&&place==='museum',size_=s=>s&&s===worn?ears:vol,now_=()=>on_()?ears:vol;
  const label=()=>{const v=now_(),what=on_()?'Headphone volume':'Music volume';if(+dial.value!==v)dial.value=v;dial.style.setProperty('--at',v+'%');dial.setAttribute('aria-label',what);box.lastChild.title=what;dial.setAttribute('aria-valuetext',v?v+'%':'Off');box.classList.toggle('mute',!v||!!here()?.a.paused)};   // crossed out while nothing plays
  const here=()=>on_()?worn:held&&place==='museum'?null:songs[place],wanted=s=>s===here()&&size_(s)>0&&!document.hidden,each=f=>[...Object.values(songs),...Object.values(pairs)].forEach(f);label();
  each(s=>{s.a.addEventListener('loadedmetadata',()=>{if(s===here())box.hidden=false});s.a.addEventListener('play',label);s.a.addEventListener('pause',label)});
  const loud=s=>wanted(s)?(size_(s)/100)**2*MAX*(s===worn?s.lift:hushed):0;
  function level(){each(s=>{if(s.gain)s.gain.gain.setTargetAtTime(loud(s),ctx.currentTime,wanted(s)?.25:.12);else s.a.volume=loud(s)})}
  function greet(s){                                                    // on opening: play straight away where the browser lets a page do that; everywhere else the first press starts it (play)
    if(!size_(s)||s.a.error||!s.a.paused)return;s.a.volume=loud(s);s.a.play().catch(()=>{})}
  function play(s){                                                     // browsers only allow sound that starts from a press or a key
    if(!s||!size_(s)||s.a.error)return;clearTimeout(s.rest);
    if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A()}
    if(!s.gain){s.gain=ctx.createGain();s.gain.gain.value=s.a.paused?0:loud(s);s.a.volume=1;ctx.createMediaElementSource(s.a).connect(s.gain).connect(ctx.destination)}
    if(ctx.state!=='running')ctx.resume().catch(()=>{});if(s.a.paused)s.a.play().catch(()=>{});level()}
  function update(){
    const at=rooms[place],now=here();if(at&&box.parentNode!==at)at.append(box);
    if(now){box.hidden=!now.a.readyState&&now!==worn;if(!now.a.readyState&&!now.a.error){now.a.preload='metadata';now.a.load()}}
    label();if(now&&wanted(now))ctx?play(now):greet(now);level();
    each(s=>{clearTimeout(s.rest);if(!wanted(s)&&!s.a.paused)s.rest=setTimeout(function stop(){if(sucking)s.rest=setTimeout(stop,300);else if(!wanted(s))s.a.pause()},700)})}
  dial.addEventListener('input',()=>{open();const v=+dial.value,w=on_();if(w)ears=v;else vol=v;label();try{localStorage.setItem(w?'rabbithole-headphones':'rabbithole-volume',v)}catch{}if(v)play(here());update()});
  dial.addEventListener('pointerup',()=>setTimeout(()=>dial.blur()));   // so the arrow keys walk again afterwards
  document.addEventListener('visibilitychange',update);
  // iPhones refuse sound until a finger lifts off the page, so listen for that and not for the finger landing
  ['pointerup','touchend','click','keydown'].forEach(t=>addEventListener(t,()=>{const s=here();if(s&&wanted(s)&&(s.a.paused||ctx?.state!=='running'))play(s)},true));
  return{
    prime(n){const s=pair(n);if(s.a.paused&&!s.a.error){const w=worn;worn=s;play(s);worn=w;if(s.gain)s.gain.gain.value=0;level()}},   // called by the tap itself, silently: phones only allow a new sound during a tap
    wear(n){worn=pair(n);held=false;try{worn.a.currentTime=0}catch{}update();open()},
    lift(){held=true;worn=null;update()},                               // off the ears, not on the hook yet: quiet
    rest(){held=false;worn=null;update()},                              // back on the hook: the museum's own song carries on
    hush:on=>{hushed=on?.12:1;level()},start:()=>play(songs.museum),update,songs,get now(){return{vol,ears,worn:worn?.k||'',held,pairs:Object.values(pairs).map(s=>({paused:s.a.paused,time:s.a.currentTime,gain:s.gain?.gain.value})),ctx:ctx?.state,...Object.fromEntries(Object.values(songs).map(s=>[s.k,{paused:s.a.paused,time:s.a.currentTime,gain:s.gain?.gain.value}]))}}}
})();

/* ---------- vortex: the page spirals into the hole, then the next place opens ---------- */
const vx=$('#vortex'),vc=vx.getContext('2d'),swirls=[];
addEventListener('load',()=>[3,9,5,1,8,12,2].forEach((n,i)=>{          // soft-edged discs so they melt into one tunnel
  const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=600;const x=c.getContext('2d');
    x.drawImage(im,0,0,600,600);x.globalCompositeOperation='destination-in';const g=x.createRadialGradient(300,300,200,300,300,300);
    g.addColorStop(0,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(0,0,600,600);swirls[i]=c};im.src=`img/disc-${P[n-1].id}.jpg`}));
function fallIn(){
  if(sucking||place!=='hero')return;const h=hole.getBoundingClientRect(),hx=h.left+h.width/2,hy=h.top+h.height/2;let ok=null;Tune.start();openMuseum().then(v=>ok=v);
  const bits=[...document.querySelectorAll('h1 u,.tile,.piece,.bit,#herofoot p,#fallbtn,#editbtn:not([hidden])')].map(el=>{const b=el.getBoundingClientRect(),dx=b.left+b.width/2-hx,dy=b.top+b.height/2-hy;
    return{el,dx,dy,k:+getComputedStyle(el).scale||1,r:Math.hypot(dx,dy),a:Math.atan2(dy,dx),spin:3+Math.random()*4}});
  hero.classList.add('falling');
  tunnel(hx,hy,h.width/2,2000,bits,()=>ok!==null,()=>{if(ok){show('museum');hall.dataset.seen=1;Museum.arrive()}else show('shelf')});
}
function climbOut(){
  if(sucking||place==='hero')return;if(place==='museum'&&Museum.reaches(Museum.PORTAL))return through(Museum.PORTAL,()=>show('hero'));
  tunnel(innerWidth/2,innerHeight/2,30,1100,[],()=>true,()=>show('hero'));
}
function enterShop(){                                                   // the small vortex beside No. 10
  if(!sucking&&place==='museum')through(Museum.SHOP,()=>show('shelf'));
}
// the swirl on the museum wall pulls you in, and the next place swirls out of it
function through(hole,swap){
  if(calm)return swap();sucking=true;const stageEl=$('#stage');stageEl.inert=true;stageEl.classList.add('through');
  Museum.dive(hole,()=>{
    hall.classList.add('behind');swap();const to=place==='hero'?hero:room;to.classList.add('emerging');
    to.animate([{scale:.04,rotate:'330deg',clipPath:'circle(8%)'},{clipPath:'circle(50%)',offset:.6},{scale:1,rotate:'0deg',clipPath:'circle(75%)'}],{duration:1300,easing:'cubic-bezier(.3,.1,.25,1)',fill:'backwards'}).finished.catch(()=>{}).then(()=>{
      hall.classList.remove('behind');hall.offsetWidth;to.classList.remove('emerging');Museum.letGo();stageEl.inert=false;stageEl.classList.remove('through');sucking=false})});
}
// a swirl grows out of (hx,hy) until it covers the page; `ready` may hold it there; `swap` changes what is behind it
function tunnel(hx,hy,r0,COVER,bits,ready,swap){
  sucking=true;
  if(calm||swirls.filter(Boolean).length<7){(function hold(){if(!ready())return setTimeout(hold,60);sucking=false;hero.classList.remove('falling');swap()})();return}
  const W=innerWidth,H=$('#stage').clientHeight,far=Math.hypot(W,H)/2+4,reach=Math.hypot(Math.max(hx,W-hx),Math.max(hy,H-hy));
  const PULL=1000,OPEN=1000,t0=performance.now();let landed=0;vx.hidden=false;const stage=()=>place==='museum'?hall:place==='hero'?hero:room;
  const res=Math.min(1,960/Math.max(W,H));vx.width=W*res;vx.height=H*res;vc.setTransform(vx.width/W,0,0,vx.height/H,0,0);   // the swirl is soft, so draw it small
  (function step(now){
    const t=Math.max(0,now-t0),c=Math.min(1,t/COVER),m=Math.min(1,Math.max(0,(t-COVER*.35)/(COVER*.65))),s=m*m*(3-2*m);
    if(!landed)for(const b of bits){                                    // nearest pieces go first
      const p=Math.min(1,Math.max(0,(t-b.r/reach*850)/PULL)),e=p*p*(1.6-.6*p),r=b.r*(1-e),a=b.a+e*e*4.2,q=Math.sin(Math.PI*Math.min(1,e*1.15))*.75,z=1-e*.94;   // q: how far it is stretched towards the hole
      b.el.style.transform=`translate(${(r*Math.cos(a)-b.dx)/b.k}px,${(r*Math.sin(a)-b.dy)/b.k}px) rotate(${a}rad) scale(${z*(1+q)},${z*(1-q*.35)}) rotate(${e*b.spin-a}rad)`}
    const x=hx+(W/2-hx)*s,y=hy+(H/2-hy)*s,R=r0+(reach*1.08-r0)*c**3.2,z=1.5+6.5*(t/3000)**1.7,k=Math.floor(z),f=z-k;
    vc.globalCompositeOperation='source-over';vc.clearRect(0,0,W,H);vc.save();vc.beginPath();vc.arc(x,y,R,0,7);vc.clip();
    for(let j=0;j<10;j++){const q=far*2.3*.6**(j-f),id=k+j;vc.save();vc.translate(x,y);vc.rotate(id*1.3+t/1000*(1.6+Math.min(t,4000)/900));vc.drawImage(swirls[id%7],-q,-q,q*2,q*2);vc.restore()}
    const g=vc.createRadialGradient(x,y,0,x,y,Math.max(R*.6,1));g.addColorStop(0,'#140a1c');g.addColorStop(1,'#140a1c00');vc.fillStyle=g;vc.fillRect(0,0,W,H);vc.restore();
    let o=0;
    if(t>=COVER&&ready()){
      if(!landed){landed=now;bits.forEach(b=>b.el.style.transform='');swap();setTimeout(()=>hero.classList.remove('falling'),80)}
      o=Math.min(1,(now-landed)/OPEN);const v=o*o*(3-2*o);
      vc.globalCompositeOperation='destination-out';vc.beginPath();vc.arc(x,y,far*1.02*v,0,7);vc.fill();
      stage().style.scale=1.35-.35*(1-(1-o)**2);
    }
    if(o<1)requestAnimationFrame(step);else{vx.hidden=true;stage().style.scale='';sucking=false}
  })(t0);
}

/* ---------- roller ---------- */
const cv=$('#paint'),cx=cv.getContext('2d'),roller=$('#roller');let colour=P[2].wall,run=0;
function size(){cv.width=cv.clientWidth;cv.height=cv.clientHeight;run++;roller.style.opacity=0;cx.fillStyle=colour;cx.fillRect(0,0,cv.width,cv.height)}
function paint(next){
  const me=++run;colour=next;
  const done=()=>{cx.fillStyle=next;cx.fillRect(0,0,cv.width,cv.height);roller.style.opacity=0};
  if(calm)return done();
  const W=cv.width,H=cv.height,n=W<760?4:7,w=W/n,T=1250,t0=performance.now();let last=0;
  roller.style.setProperty('--rw',w+'px');roller.style.setProperty('--next',next);roller.style.opacity=1;
  const at=u=>{const c=Math.min(n-1,u|0),f=u-c;return[c,(c%2?1-f:f)*H]};
  (function step(t){
    if(me!==run)return;const u=Math.min(n,(t-t0)/T*n);cx.fillStyle=next;
    for(let v=last;v<u;v+=.012){const[c,y]=at(v),j=Math.random()*12;
      cx.fillRect(c*w-j,y-9,w+j+Math.random()*12,18);
      if(Math.random()<.5)cx.fillRect(c*w-10-Math.random()*16,y,w+30,2)}
    last=u;const[c,y]=at(Math.min(u,n-.001));roller.style.transform=`translate(${c*w}px,${y}px)`;
    u<n?requestAnimationFrame(step):done();
  })(t0);
}

/* ---------- shelf and hung painting ---------- */
const shelf=$('#shelf'),hang=$('#hang'),img=$('#canvas img'),disc=$('#disc');let cur=0,turn=0;
P.forEach((p,i)=>{
  const b=document.createElement('button');b.type='button';b.className='spine';b.setAttribute('aria-label',`Hang painting ${p.n}: ${p.text}`);
  b.style.cssText=`background-image:url(img/spine-${p.id}.jpg);--sh:${[92,100,88,82,95,86,97,90,100,94,99,87,96,91,84][i]}%`;
  b.innerHTML=`<em>No. ${p.n}</em>`;b.onclick=()=>pick(p.n);shelf.append(b);
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function pick(n,quiet){
  if(n===cur)return;const me=++turn,p=P[n-1],s=shelf.children[n-1];cur=n;
  [...shelf.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n-1));
  room.style.setProperty('--wall',p.wall);room.style.setProperty('--ink',ink(p.wall));barColour();cartLabel();
  $('#info h2').textContent='No. '+p.n;window.Words?putWords(p,$('#info p')):$('#info p').textContent=p.text;
  if(!quiet){paint(p.wall);hang.classList.remove('out');
    $('#canvas').animate([{opacity:1},{opacity:0,transform:'translateY(-30px)'}],{duration:220,fill:'forwards'});await wait(240)}
  img.src=`img/full-${p.id}.jpg`;img.alt=p.text;try{await img.decode()}catch{}
  if(me!==turn)return;
  hang.classList.add('swap');hang.style.setProperty('--ratio',RATIO[n]);disc.style.backgroundImage=`url(img/disc-${p.id}.jpg)`;
  const a=s.getBoundingClientRect(),b=hang.getBoundingClientRect(),c=$('#canvas');c.getAnimations().forEach(x=>x.cancel());
  disc.style.visibility='hidden';
  if(!quiet&&!calm)await c.animate([{transform:`translate(${a.left+a.width/2-b.left-b.width/2}px,${a.top+a.height/2-b.top-b.height/2}px) scale(${a.width/b.width},${a.height/b.height})`},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.8,.2,1)'}).finished.catch(()=>{});
  if(me!==turn)return;
  disc.style.visibility='';hang.classList.remove('swap');void disc.offsetWidth;hang.classList.add('out');
}

/* ---------- wall view ---------- */
const wv=$('#wallview');
wv.innerHTML='<div><div></div><div></div></div>';
P.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.style.aspectRatio=RATIO[p.n];b.setAttribute('aria-label',`Painting ${p.n}: ${p.text}`);
  b.innerHTML=`<img src="img/mid-${p.id}.jpg" alt="" loading="lazy">`;b.dataset.n=p.n;b.onclick=()=>{show('shelf');pick(p.n)};wv.firstChild.children[i%2].append(b)});

/* ---------- cart and commissions ---------- */
let cart=[];try{cart=JSON.parse(localStorage.getItem('rabbithole-cart')||'[]').filter(n=>P[n-1])}catch{}
const cartBox=$('#cart'),ask=$('#ask'),price=n=>P[n-1].price||'Price on request';
function cartLabel(){const here=cart.includes(cur);$('#add').textContent=here?'In your cart':'Add to cart';$('#cartbtn span').textContent=cart.length;$('#cartbtn').setAttribute('aria-label',`Cart, ${cart.length} ${cart.length===1?'painting':'paintings'}`)}
function saveCart(){try{localStorage.setItem('rabbithole-cart',JSON.stringify(cart))}catch{}cartLabel();
  cartBox.querySelector('ul').innerHTML=cart.map(n=>`<li><img src="img/mid-${P[n-1].id}.jpg" alt=""><div><b>No. ${n}</b><small>${price(n)}</small></div><button type="button" data-n="${n}" aria-label="Remove No. ${n}">Remove</button></li>`).join('');
  cartBox.querySelector('.none').hidden=cart.length>0;cartBox.querySelector('.some').hidden=!cart.length;cartBox.querySelector('.out').hidden=true}
$('#add').onclick=()=>{if(cart.includes(cur))return cartBox.showModal();cart.push(cur);saveCart();$('#cartbtn span').animate([{scale:1.7},{scale:1}],{duration:calm?1:450,easing:'cubic-bezier(.2,.8,.2,1)'})};
$('#cartbtn').onclick=()=>cartBox.showModal();
cartBox.querySelector('ul').onclick=e=>{const n=+e.target.dataset.n;if(n){cart=cart.filter(c=>c!==n);saveCart()}};
P.forEach(p=>ask.querySelector('select').add(new Option(`No. ${p.n}: ${p.text}`,p.n)));
$('#commission').onclick=()=>{ask.querySelector('select').value=cur;ask.querySelector('.out').hidden=true;ask.showModal()};
function request(box,subject,lines){                                    // writes the message; emails it if CONTACT is set
  const text=lines.filter(Boolean).join('\n'),out=box.querySelector('.out');out.hidden=false;out.querySelector('textarea').value=text;out.scrollIntoView({block:'nearest'});
  if(CONTACT)location.href=`mailto:${CONTACT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}
const who=f=>[f.name.value&&'Name: '+f.name.value,f.email.value&&'Email: '+f.email.value];
cartBox.querySelector('.main').onclick=()=>{const f=cartBox.querySelector('form').elements;request(cartBox,'Order request',['Hi, I would like to buy:',...cart.map(n=>`No. ${n}, ${P[n-1].name||P[n-1].text} (${price(n)})`),'',f.note.value,...who(f)])};
ask.querySelector('.main').onclick=()=>{const F=ask.querySelector('form'),f=F.elements;if(!F.reportValidity())return;request(ask,'Commission request',['Hi, I would like to request a commission.',f.like.value?`In the style of No. ${f.like.value}`:'Something completely new','What it should show: '+f.idea.value,f.size.value&&'Size: '+f.size.value,...who(f)])};
[cartBox,ask].forEach(box=>{box.querySelector('.shut').onclick=()=>box.close();box.onclick=e=>{if(e.target===box&&e.clientX<innerWidth-box.offsetWidth)box.close()};
  box.querySelector('.copy').onclick=async e=>{const a=box.querySelector('.out textarea');a.select();let ok=false;try{await navigator.clipboard.writeText(a.value);ok=true}catch{ok=document.execCommand('copy')}e.target.textContent=ok?'Copied':'Select the text above and copy it';setTimeout(()=>e.target.textContent='Copy request',2200)}});

/* ---------- full size ---------- */
const big=$('#big');
$('#canvas').onclick=()=>{big.firstChild.src=img.src;big.firstChild.alt=img.alt;big.showModal()};
big.onclick=()=>big.close();
addEventListener('keydown',e=>{if(place!=='shelf'||document.querySelector('dialog[open]')||e.target.closest?.('#view'))return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();pick((cur-1+d+P.length)%P.length+1)}});

addEventListener('resize',size);size();pick(3,true);
saveCart();show('hero');heroColour();setBits(base);
