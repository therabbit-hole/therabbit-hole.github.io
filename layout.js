// Where things sit on the main page, and the editor for it. Only the owner sees the "Edit layout" button.
// Every item keeps a shift (x, y as % of the screen) and a size (s, 1 = as designed), separately for computers and phones.
// DESIGN is the built-in layout everybody gets; changes made in the editor are stored with the page and laid on top.
const DESIGN={wide:{"3 eyer a":{"x":-23.06,"y":3.3,"s":1.0},"3 lips c":{"x":28.85,"y":4.55,"s":1.0},"3 lips b":{"x":0.12,"y":1.57,"s":1.0},"text":{"x":-5.06,"y":1.73,"s":1.0},"5 eye a":{"x":-3.7,"y":7.69,"s":1.0},"5 daisy i":{"x":-0.49,"y":-5.81,"s":1.0},"7 eyer a":{"x":-18.25,"y":5.34,"s":1.0},"7 lips c":{"x":29.84,"y":6.12,"s":1.0},"7 lips b":{"x":5.8,"y":5.18,"s":1.0},"12 wave a":{"x":-4.93,"y":6.28,"s":1.0},"12 eye m":{"x":47.6,"y":24.65,"s":1.0},"12 bulb c":{"x":-0.12,"y":-2.2,"s":1.0},"6 flower bm":{"x":-0.37,"y":0.94,"s":1.0},"6 sprout b":{"x":42.91,"y":7.38,"s":1.0},"6 eyel a":{"x":-4.93,"y":5.34,"s":1.0},"6 eyer i":{"x":0.25,"y":-6.28,"s":1.0},"1 cloud3 i":{"x":-1.48,"y":-6.44,"s":1.0},"1 moon tr":{"x":0.49,"y":-0.78,"s":1.0},"9 moon i":{"x":0.99,"y":-8.95,"s":1.0},"9 butterfly a":{"x":1.36,"y":5.34,"s":1.0},"9 star k":{"x":-0.86,"y":1.73,"s":1.0},"10 figure i":{"x":-23.67,"y":-37.99,"s":1.0},"10 figure c":{"x":-2.47,"y":18.37,"s":1.0},"10 figure a":{"x":-7.89,"y":-5.02,"s":1.0},"13 leaf c":{"x":19.61,"y":-44.58,"s":1.0},"13 tulip m":{"x":42.05,"y":-40.82,"s":1.0}},tall:{"14 bee a":{"h":1}}};
const tallMQ=matchMedia('(max-width:760px)'),SAVE='rabbithole-layout',hero_=$('#hero');
const NAMES={title:'Title',the:'The',collage:'Collage and painting',text:'Intro text',fall:'Fall in button'};
const COMMON={title:()=>$('h1'),the:()=>$('h1 b'),collage:()=>collage,text:()=>$('#herofoot p'),fall:()=>$('#fallbtn')};
let layout=clean(DESIGN);
function clean(o){                                                      // only sensible numbers get through
  const out={wide:{},tall:{}},num=(v,a,b,d)=>Number.isFinite(+v)?Math.max(a,Math.min(b,+v)):d;
  for(const m of['wide','tall'])for(const[k,v]of Object.entries(o?.[m]||{}).slice(0,600))if(v&&typeof v==='object')out[m][k]={x:num(v.x,-150,150,0),y:num(v.y,-150,150,0),s:num(v.s,.15,6,1),h:v.h?1:0};
  return out}
const mode=()=>tallMQ.matches?'tall':'wide',spotOf=k=>layout[mode()][k]||(k==='fall'&&mode()==='wide'?{...spotOf('text'),s:.801}:{x:0,y:0,s:1,h:0});   // on computers Fall in stays at the end of the text unless it is moved itself
const shift=v=>v.x||v.y?`${v.x/100*innerWidth}px ${v.y/100*innerHeight}px`:'';
function place_(k){
  const v=spotOf(k),t=shift(v);
  if(k==='title'){$('h1').style.translate=t;hero_.style.setProperty('--ts',v.s)}
  else if(k==='the'){$('h1 b').style.translate=t;hero_.style.setProperty('--hs',v.s)}
  else if(k==='collage'){collage.style.translate=whole.style.translate=t;hero_.style.setProperty('--cs',v.s)}
  else if(COMMON[k]){const e=COMMON[k]();e.style.translate=t;e.style.scale=v.s===1?'':v.s;if(k==='text')place_('fall')}
  else for(const slot of field.children)if(slot.dataset.key===k&&!slot.dataset.gone){slot.style.translate=t;slot.firstChild.style.setProperty('--w',slot.dataset.w*v.s);slot.classList.toggle('hid',!!v.h)}}
function applyLayout(){Object.keys(COMMON).forEach(place_);for(const s of field.children)place_(s.dataset.key)}
window.applyBits=applyLayout;
try{const s=localStorage.getItem(SAVE);if(s)layout=clean(JSON.parse(s))}catch{}
applyLayout();addEventListener('resize',()=>{applyLayout();if(!pane.hidden)frames()});

/* ---------- keeping it ---------- */
let doc=null,timer,busy=false,again=false;
const say=t=>$('#pane output').textContent=t;
function keep(){
  try{localStorage.setItem(SAVE,JSON.stringify(layout))}catch{}
  if(!doc)return say('Saved on this device only');
  say('Saving');clearTimeout(timer);timer=setTimeout(send,600)}
async function send(){
  if(busy){again=true;return}busy=true;
  try{await doc.set({json:JSON.stringify(layout)});say('Saved')}catch(e){console.warn(e);say('Not saved. Check your connection, then move something again')}
  busy=false;if(again){again=false;send()}}
(async()=>{
  const home=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);if(home)$('#editbtn').hidden=false;
  if(!window.claude?.use)return;
  const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]).catch(()=>[]);const mine=(await user?.isOwner())??false;let read=false;
  if(db)try{const d=db.doc('layout/main'),snap=await d.get();if(snap.exists){layout=clean(JSON.parse(snap.data().json));applyLayout();try{localStorage.setItem(SAVE,JSON.stringify(layout))}catch{}}
    read=!snap.metadata?.fromCache;if(read&&mine)doc=d}catch(e){console.warn('Layout not loaded',e)}
  if(mine)$('#editbtn').hidden=false})();

/* ---------- the editor ---------- */
const pane=$('#pane'),board=$('#board'),size_=$('#pane [name=size]'),themeSel=$('#pane [name=theme]');let picked='title',past=[];
P.forEach(p=>themeSel.add(new Option('No. '+p.n,p.n)));
const label=k=>NAMES[k]||{gardenl:'Left garden',gardenr:'Right garden',eyel:'Left eye',eyer:'Right eye',vinel:'Left vine',viner:'Right vine',vinetop:'Top vine',curll:'Left curl',fly:'Dragonfly',zed:'Zigzag'}[k.split(' ')[1]]||k.split(' ')[1].replace(/\d/,'').replace(/^./,c=>c.toUpperCase());
const elOf=k=>COMMON[k]?COMMON[k]():[...field.children].find(s=>s.dataset.key===k&&!s.dataset.gone)?.firstChild;
const items=()=>[...Object.keys(COMMON),...[...field.children].filter(s=>!s.dataset.gone).map(s=>s.dataset.key)];
function set(k,v){layout[mode()][k]=clean({wide:{[k]:{...spotOf(k),...v}}}).wide[k];place_(k)}
function remember(){past.push(JSON.stringify(layout));if(past.length>80)past.shift()}
function frames(){                                                      // one outline per item, small ones on top so everything can be reached
  const list=items().map(k=>({k,r:elOf(k).getBoundingClientRect()})).sort((a,b)=>b.r.width*b.r.height-a.r.width*a.r.height);
  const have=new Map([...board.querySelectorAll('.frame')].map(f=>[f.dataset.key,f]));
  list.forEach(({k,r},i)=>{let f=have.get(k);have.delete(k);if(!f){f=document.createElement('div');f.className='frame';f.dataset.key=k;f.innerHTML='<b></b>';f.firstChild.textContent=label(k);board.append(f)}
    f.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:${i}`;f.classList.toggle('low',r.top<30);
    if(k===picked){let m=board.querySelector('.mark');if(!m){m=document.createElement('div');m.className='mark';m.innerHTML='<b></b><i></i>';board.append(m)}m.dataset.key=k;m.firstChild.textContent=label(k);m.style.cssText=f.style.cssText+';z-index:999';m.classList.toggle('low',r.top<30);
      const c=m.lastChild;c.style.right=Math.max(-13,r.right-innerWidth+2)+'px';c.style.bottom=Math.max(-13,r.bottom-innerHeight+2)+'px'}});
  have.forEach(f=>f.remove());
  $('#pane strong').textContent=label(picked);const v=spotOf(picked);size_.value=Math.round(v.s*100);$('#pane [data-do=hide]').hidden=!!COMMON[picked];$('#pane [data-do=hide]').textContent=v.h?'Show':'Hide';$('#pane [data-do=undo]').disabled=!past.length;$('#pane small').textContent=mode()==='tall'?'Phone layout':'Computer layout'}
function resize(k,s,ax,ay){                                             // grow or shrink while one point of the item stays put
  const a=elOf(k).getBoundingClientRect();set(k,{s});const b=elOf(k).getBoundingClientRect(),v=spotOf(k);
  set(k,{x:v.x+(a.left+a.width*ax-b.left-b.width*ax)/innerWidth*100,y:v.y+(a.top+a.height*ay-b.top-b.height*ay)/innerHeight*100})}
function anchor(k){                                                      // plants rooted at an edge of the page grow from that edge
  const s=k.split(' ')[2]||'';return[/^(bl|l)$/.test(s)?0:/^(br|tr|r2?|t2)$/.test(s)?1:.5,/^b[lrm]$/.test(s)?1:/^t[2r]?$/.test(s)?0:.5]}
function edit(on){
  if(on&&(showing||sucking))return;showing=on?-1:0;hero_.classList.toggle('editing',on);pane.hidden=board.hidden=!on;['h1','#collage','#herofoot','#editbtn'].forEach(s=>$(s).inert=on);
  if(!on){board.innerHTML='';$('#editbtn').focus();return}
  document.getAnimations().forEach(a=>{if(hero_.contains(a.effect?.target)&&a.effect.getComputedTiming().iterations!==Infinity)try{a.finish()}catch{}});
  past=[];picked='title';themeSel.value=spread;say(doc?'Changes save by themselves':'Changes are kept on this device only');setTimeout(()=>{frames();pane.focus()},60)}
$('#editbtn').onclick=()=>edit(true);
let grab=null;
board.addEventListener('pointerdown',e=>{
  const f=e.target.closest('.frame,.mark');if(!f)return;e.preventDefault();picked=f.dataset.key;const v=spotOf(picked),r=f.getBoundingClientRect(),corner=e.target.tagName==='I';
  grab={id:e.pointerId,corner,x:e.clientX,y:e.clientY,v,r,was:JSON.stringify(layout),d:Math.hypot(r.width,r.height)};board.setPointerCapture(e.pointerId);frames();pane.focus({preventScroll:true})});
board.addEventListener('pointermove',e=>{
  if(!grab||e.pointerId!==grab.id)return;const g=grab;if(!g.on){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<3)return;g.on=true;past.push(g.was)}
  if(g.corner){const w=e.clientX-g.r.left,h=e.clientY-g.r.top;resize(picked,g.v.s*Math.max(.05,(w*g.r.width+h*g.r.height)/(g.d*g.d)),0,0)}
  else set(picked,{x:g.v.x+(e.clientX-g.x)/innerWidth*100,y:g.v.y+(e.clientY-g.y)/innerHeight*100});
  frames()});
const drop=()=>{if(grab?.on)keep();grab=null};board.addEventListener('pointerup',drop);board.addEventListener('pointercancel',drop);
size_.addEventListener('pointerdown',remember);size_.addEventListener('keydown',e=>{if(/^Arrow|Page|Home|End/.test(e.key)){e.stopPropagation();remember()}});
size_.addEventListener('input',()=>{resize(picked,size_.value/100,...anchor(picked));frames();keep()});
themeSel.onchange=()=>{const k=+themeSel.value;heroColour(k);setBits(k);document.getAnimations().forEach(a=>{if(field.contains(a.effect?.target)&&a.effect.getComputedTiming().iterations!==Infinity)try{a.finish()}catch{}});if(!COMMON[picked])picked='title';setTimeout(frames,60)};
pane.addEventListener('click',e=>{const d=e.target.dataset.do;if(!d)return;
  if(d==='done')return edit(false);
  if(d==='undo'){if(past.length)layout=clean(JSON.parse(past.pop()))}
  else{remember();if(d==='hide')set(picked,{h:spotOf(picked).h?0:1});if(d==='reset'){const was=clean(DESIGN)[mode()][picked];if(was)layout[mode()][picked]=was;else delete layout[mode()][picked]}if(d==='all')layout[mode()]=clean(DESIGN)[mode()]}
  applyLayout();frames();keep()});
pane.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();return edit(false)}if(e.target.matches('select,input'))return;
  if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();return $('#pane [data-do=undo]').click()}
  const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!m)return;e.preventDefault();if(!e.repeat)remember();const v=spotOf(picked),q=e.shiftKey?10:1;set(picked,{x:v.x+m[0]*q/innerWidth*100,y:v.y+m[1]*q/innerHeight*100});frames();keep()});
const bar_=$('#pane header');let hold=null;                             // the panel itself can be dragged out of the way
bar_.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;const r=pane.getBoundingClientRect();hold=[e.clientX-r.left,e.clientY-r.top];bar_.setPointerCapture(e.pointerId)});
bar_.addEventListener('pointermove',e=>{if(!hold)return;const r=pane.getBoundingClientRect();pane.style.cssText=`left:${Math.max(0,Math.min(innerWidth-r.width,e.clientX-hold[0]))}px;top:${Math.max(0,Math.min(innerHeight-60,e.clientY-hold[1]))}px;right:auto;bottom:auto`});
bar_.addEventListener('pointerup',()=>hold=null);bar_.addEventListener('pointercancel',()=>hold=null);
