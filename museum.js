import * as THREE from 'three';
import {decorate} from './decor.js';
const RATIO=Object.values(window.RATIO);
const $=s=>document.querySelector(s),canvas=$('#gl'),V=(x,y,z)=>new THREE.Vector3(x,y,z),id=n=>String(n).padStart(2,'0');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<700;
const gl=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
gl.setPixelRatio(Math.min(devicePixelRatio,small?1.75:2));
const cam=new THREE.PerspectiveCamera(62,1,.05,120),EYE=1.65;cam.rotation.order='YXZ';

/* ---------- textures ---------- */
const TL=new THREE.TextureLoader(),cache={};
function tex(src,{srgb=true,rep=false}={}){
  if(cache[src])return cache[src];const t=TL.load(src);if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return cache[src]=t}
function drawn(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const soft=drawn(256,256,(x,w,h)=>{x.filter='blur(16px)';x.fillStyle='#000';x.fillRect(40,40,w-80,h-80);if(!('filter'in x)||x.filter==='none'){x.clearRect(0,0,w,h);for(let i=0;i<26;i++){x.fillStyle='rgba(0,0,0,.055)';x.fillRect(12+i*2,12+i*2,w-24-i*4,h-24-i*4)}}});

/* ---------- gold: a small lit box for the metal to reflect ---------- */
const env=(()=>{const s=new THREE.Scene(),b=(c,k,x,y,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);s.add(m)};
  b('#4a3020',.55,0,0,0,20,20,20);b('#fff0d2',9,0,9,3,7,.3,3);b('#ffe2b0',5,-9,4,2,.3,5,4);b('#ffdcae',4,9,3,0,.3,4,4);b('#fff',3,0,3,9.5,6,2,.3);b('#1a0d08',1,0,-9,0,20,.3,20);
  return new THREE.PMREMGenerator(gl).fromScene(s,.03).texture})();
const gilt=(o={})=>new THREE.MeshStandardMaterial({color:'#d8a54a',metalness:1,roughness:.36,envMap:env,envMapIntensity:1.05,...o});
const goldM=gilt({normalMap:tex('tex/gilt-n.jpg',{srgb:false,rep:true}),normalScale:new THREE.Vector2(1.1,1.1)});
const relief=(n,h)=>gilt({normalMap:tex(`tex/${n}.png`,{srgb:false}),alphaMap:null,displacementMap:tex(`tex/${n}-h.png`,{srgb:false}),displacementScale:h,alphaTest:.5});
// the relief png keeps its cut-out in alpha: use it to discard
function cut(m){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','if(texture2D(normalMap,vNormalMapUv).a<.5)discard;')};m.alphaTest=0;return m}
const cornerM=cut(relief('corner',.05)),crestM=cut(relief('crest',.07));
const PROFILE=[[0,.012],[.012,.03],[.03,.034],[.05,.03],[.075,.042],[.1,.066],[.128,.084],[.152,.088],[.172,.078],[.186,.058],[.195,.03],[.2,0]];
function frameGeo(w,h,k){                                              // four mitred lengths of moulding
  const p=[],n=[],u=[],ix=[],S=[[0,-1,w],[1,0,h],[0,1,w],[-1,0,h]];
  S.forEach(([ox,oy,len])=>{const tx=-oy,ty=ox;PROFILE.forEach(([o,z],i)=>{const a=PROFILE[Math.max(0,i-1)],b=PROFILE[Math.min(PROFILE.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),no=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    for(const s of[-1,1]){const half=(ox?h:w)/2+o*k,out=(ox?w:h)/2+o*k;p.push(ox*out+tx*half*s,oy*out+ty*half*s,z*k);n.push(ox*no,oy*no,nz);u.push(half*s/(.42*k),o/.2)}
    if(i){const q=p.length/3-4;ix.push(q,q+1,q+2,q+2,q+1,q+3)}})});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g}
goldM.side=THREE.DoubleSide;

/* ---------- the dimmer: brightness, warmth and colour. Paintings dim a little but are never tinted ---------- */
const mood={hue:{value:new THREE.Color('#2f62ff')},amt:{value:0},lit:{value:new THREE.Color(1,1,1)},goal:new THREE.Color('#2f62ff'),on:0,bright:1,now:1,white:new THREE.Color(1,1,1),still:false};
function tone(out,base,k=1){const m=Math.max(base.r,base.g,base.b),h=mood.hue.value,a=mood.amt.value*k;return out.setRGB(base.r+(h.r*m-base.r)*a,base.g+(h.g*m-base.g)*a,base.b+(h.b*m-base.b)*a)}
const CREAM=new THREE.Color('#fff6e4');
const moody=m=>{m.userData.base=m.color.clone();return m};
const lamp=$('#lamp'),dial=lamp.elements;
function setLights(){                                                   // read the sliders
  const v=+dial.dim.value,w=dial.warm.value/100;mood.bright=v<=70?.1+.9*v/70:1+(v-70)/75;
  w>=0?mood.white.setRGB(1,1-.13*w,1-.42*w):mood.white.setRGB(1+.34*w,1+.12*w,1-.1*w);
  mood.goal.setHSL(dial.hue.value/360,1,.56);mood.on=dial.power.value/100;if(mood.amt.value<.02)mood.hue.value.copy(mood.goal);mood.still=false;lamp.style.setProperty('--now',`hsl(${dial.hue.value} 100% 56%)`);
  try{localStorage.setItem('rabbithole-lights',JSON.stringify(DIALS.map(n=>+dial[n].value)))}catch{}}
const DIALS=['dim','warm','hue','power'];                               // the lights stay as they were left until someone changes them
try{const v=JSON.parse(localStorage.getItem('rabbithole-lights'));if(v?.length===4&&v.every(Number.isFinite)){DIALS.forEach((n,i)=>dial[n].value=v[i]);setLights()}}catch{}
dial.hue.addEventListener('input',()=>{if(+dial.power.value<5)dial.power.value=75});
lamp.addEventListener('input',setLights);lamp.addEventListener('reset',()=>setTimeout(setLights));lamp.addEventListener('submit',e=>e.preventDefault());
function openLamp(on=lamp.hidden){lamp.hidden=!on;$('#museum').classList.toggle('lamp',on);$('#lights').setAttribute('aria-expanded',on)}
lamp.querySelector('.shut').onclick=()=>openLamp(false);
const goalLit=new THREE.Color(),picLit=new THREE.Color();
function shine(dt){if(mood.still)return;const e=1-Math.exp(-dt*9);mood.hue.value.lerp(mood.goal,e);mood.amt.value+=(mood.on-mood.amt.value)*e;mood.now+=(mood.bright-mood.now)*e;goalLit.copy(mood.white).multiplyScalar(mood.bright);mood.lit.value.lerp(goalLit,e);
  if(Math.abs(mood.on-mood.amt.value)+Math.abs(mood.bright-mood.now)<.003&&Math.abs(goalLit.b-mood.lit.value.b)<.003){mood.amt.value=mood.on;mood.now=mood.bright;mood.hue.value.copy(mood.goal);mood.lit.value.copy(goalLit);mood.still=true}
  const L=mood.lit.value,b=mood.now;picLit.setScalar(.3+.7*Math.min(1,b));tone(room.scene.background,room.bgBase).multiply(L);
  for(const o of room.lit){const m=o.m;if(m.userData.base)tone(m.color,m.userData.base,m.userData.k||1);else if(m.userData.ink)m.color.copy(m.userData.ink).lerp(CREAM,Math.max(THREE.MathUtils.smoothstep(mood.amt.value,.5,.6),1-THREE.MathUtils.smoothstep(b,.36,.46)));else m.color.copy(o.c);
    if(o.pic)m.color.multiply(picLit);else if(m.userData.ink)m.color.multiplyScalar(Math.max(.75,Math.min(1,b)));else m.color.multiply(L);if(o.e!==undefined){m.emissiveIntensity=o.e*b;m.envMapIntensity=o.v*b}}
  room.levers.forEach(l=>l.position.y=.03+(Math.min(1,(b<=1?(b-.1)/.9*.7:.7+(b-1)*.75))-.5)*.115);room.gems.forEach(g=>g.color.copy(mood.hue.value).lerp(CREAM,1-mood.amt.value))}

/* ---------- surfaces: every wall and floor is lit per pixel by the picture lights ---------- */
const MAXL=18;
function surface(map,scale,L,o={}){
  const u={map:{value:tex(map,{rep:true})},scale:{value:scale},amb:{value:new THREE.Color(...L.amb)},warm:{value:new THREE.Color(...L.warm)},sp:{value:L.sp},st:{value:L.st},lo:{value:L.lo},hi:{value:L.hi},turn:{value:o.turn||0},alpha:{value:o.alpha||1},hue:mood.hue,amt:mood.amt,lit:{value:null},tk:{value:o.alpha?.55:1},cut:{value:V(...(o.cut||[0,0,-1]))},tint:{value:new THREE.Color(o.tint||'#fff')},fog:{value:new THREE.Color(L.fog||'#000')},fogK:{value:L.fogK||0}};
  u.lit=mood.lit;
  return new THREE.ShaderMaterial({uniforms:u,transparent:!!o.alpha,side:o.side||THREE.FrontSide,vertexShader:`varying vec3 P,N;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(modelMatrix)*normal);if(P.y<-.001){P.y=-P.y;N.y=-N.y;}gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D map;uniform float scale,turn,alpha,fogK,amt,tk;uniform vec3 lit,cut,hue,amb,warm,lo,hi,tint,fog;uniform vec4 sp[${MAXL}];uniform vec3 st[${MAXL}];varying vec3 P,N;
  vec3 tone(vec3 c,float a){return mix(c,hue*max(c.r,max(c.g,c.b)),a);}
  float e(float d){return mix(.52,1.,1.-exp(-d*2.2));}
  void main(){vec3 n=normalize(N),a=abs(n);if(n.z<-.5&&distance(P.xy,cut.xy)<cut.z)discard;vec2 q=a.y>.5?P.xz:(a.x>.5?P.zy:P.xy);float c=cos(turn),s=sin(turn);q=mat2(c,s,-s,c)*q/scale;
  vec3 t=texture2D(map,q).rgb*tint;if(a.y<.5)t=mix(t,texture2D(map,q*.37+.31).rgb*tint,.5);
  t=tone(t,amt*tk);
  float ao=1.;if(a.y<.5)ao*=e(P.y-lo.y)*e(hi.y-P.y);if(a.x<.5)ao*=e(P.x-lo.x)*e(hi.x-P.x);if(a.z<.5)ao*=e(P.z-lo.z)*e(hi.z-P.z);
  vec3 l=amb*ao;for(int i=0;i<${MAXL};i++){if(sp[i].w<=0.)continue;vec3 d=sp[i].xyz-P;float r=dot(d,d);vec3 v=d*inversesqrt(r);float cone=dot(-v,normalize(st[i]-sp[i].xyz));l+=warm*sp[i].w*smoothstep(.72,.97,cone)*max(dot(n,v),0.)/(r+.4)*mix(1.,ao,.5);}
  vec3 k=t*l*lit;k=k/(1.+max(max(k.r,max(k.g,k.b))-.62,0.)*.8);
  k=mix(k,tone(fog,amt),1.-exp(-fogK*distance(cameraPosition.xz,P.xz)));
  gl_FragColor=vec4(k,alpha);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/200.;}`})}

/* ---------- beside each painting: a printed label, and headphones on a hook under it ---------- */
const LW=.42,LH=.578,labels={};
const wrapped=(x,w)=>(t,f)=>{x.font=f;const out=[];for(const para of t.split('\n')){let l='';for(let word of para.split(/\s+/)){while(x.measureText(word).width>w&&word.length>1){let k=word.length;while(k>1&&x.measureText(word.slice(0,k)).width>w)k--;if(l){out.push(l);l=''}out.push(word.slice(0,k));word=word.slice(k)}const q=l?l+' '+word:word;if(x.measureText(q).width>w&&l){out.push(l);l=word}else l=q}out.push(l)}return out};
function print(n){                                                      // the lettering shrinks until everything fits
  if(n===ABOUT.n)return printAbout();
  const p=window.P[n-1],c=labels[n].image,x=c.getContext('2d'),w=c.width,h=c.height,wrap=wrapped(x,w);x.clearRect(0,0,w,h);x.fillStyle='#fff';x.textBaseline='top';
  for(let k=1;k>.2;k*=.94){const a=104*k,b=66*k,H=wrap(p.name||'No. '+n,`${a}px "Dela Gothic One"`),B=p.text?wrap(p.text,`600 ${b}px "Familjen Grotesk"`):[],small=p.name?b*1.5:0,all=small+H.length*a*1.16+b*.5+B.length*b*1.26;if(all>h)continue;
    let y=0;if(p.name){x.font=`600 ${b}px "Familjen Grotesk"`;x.fillText('No. '+n,0,0);y=small}x.font=`${a}px "Dela Gothic One"`;H.forEach(l=>{x.fillText(l,0,y);y+=a*1.16});y+=b*.5;x.font=`600 ${b}px "Familjen Grotesk"`;B.forEach(l=>{x.fillText(l,0,y);y+=b*1.26});break}
  labels[n].needsUpdate=true}
// the back wall: a huge title, the artist sitting in front of it, and the words at the right under the title
const AW=2.95,AH=1.5;
function printAbout(){                                                   // the owner sees where to type while it is empty
  const t=labels[ABOUT.n],c=t.image,x=c.getContext('2d'),w=c.width,h=c.height,wrap=wrapped(x,w);x.clearRect(0,0,w,h);x.fillStyle=x.strokeStyle='#fff';x.textBaseline='top';
  if(ABOUT.text)for(let b=118;b>20;b*=.96){const B=wrap(ABOUT.text,`600 ${b}px "Familjen Grotesk"`);if(B.length*b*1.32>h)continue;B.forEach((l,i)=>x.fillText(l,0,i*b*1.32));break}
  else if(Words.mine){x.lineWidth=6;x.setLineDash([34,24]);x.strokeRect(6,6,w-12,h*.7);x.font='600 104px "Familjen Grotesk"';x.fillText('Tap here to write about yourself',80,90)}
  t.needsUpdate=true}
function about(r,l,z){                                                   // l: the left end of the title as you face it. x runs the other way on this wall
  const add=(w,h,m,x,y,d,o)=>{const q=r.add(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,...m}),x,y,z-d,Math.PI);q.renderOrder=o;return q};
  const TW=6.3,TH=1.75,ty=2.86,H=2.85,W=H*1024/1163,px=l-.27*TW,wx=l-TW+AW/2;
  add(TW,TH,{map:drawn(2520,700,(x,w,h)=>{x.fillStyle='rgba(255,255,255,.012)';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';x.font='600px "Anton"';const m=x.measureText('ABOUT ME');x.setTransform(w*.985/m.width,0,0,h*.98/m.actualBoundingBoxAscent,w/2,h*.99);x.fillText('ABOUT ME',0,0)})},l-TW/2,ty,.012,2).userData.label=ABOUT.n;
  add(W*301*4/1024,H*313*4/1163,{map:tex('img/about-shadow.png'),opacity:.4},px-.1,H*313*2/1163-.02,.02,3);
  r.photo=add(W,H,{map:tex('img/about.webp')},px,H/2+.005,.2,4).material;r.photo.name='photo';r.world.children.at(-1).userData={label:ABOUT.n,part:'photo'};
  const c=document.createElement('canvas');c.width=2048;c.height=Math.round(2048*AH/AW);const t=labels[ABOUT.n]=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;printAbout();const ink=new THREE.Color('#0f3a2c');
  add(AW,AH,{map:t,color:'#0f3a2c',userData:{ink}},wx,1.8-AH/2,.015,2).userData.label=ABOUT.n;
  r.segs.push([px-W/2+.1,z-.2,px+W/2-.1,z-.2,.08]);
  const spot=(x,W,H,cy)=>({n:ABOUT.n,x,z,a:Math.PI,N:V(0,0,-1),side:0,W,H,cy});
  r.about=spot(l-TW/2+.2,TW,4.05,1.95);r.aboutText=spot(wx,AW+.3,2.6,1.9);r.aboutPhoto=spot(px-.05,W+.5,3.5,1.95);   // upright screens look at one or the other
  r.lamp(V(wx,4.85,z-2.3),V(wx,1.7,z),11);r.lamp(V(px,4.85,z-2.3),V(px,1.9,z),11)}
const phonesM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.25,envMap:env,envMapIntensity:.75});
const phonesG=(()=>{                                                   // one shape, hung by the middle of the band: the hook is the origin
  const P=[],N=[],C=[],put=(g,c,x=0,y=0,z=0,rz=0,ry=0)=>{const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,ry,rz)).setPosition(x,y,z);g=g.toNonIndexed().applyMatrix4(m);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);c=new THREE.Color(c);for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b)};
  const R=.088,arc=(r,t,c,z)=>put(new THREE.TorusGeometry(r,t,8,30,Math.PI).scale(1,1.12,z),c,0,-R*1.12-.004);arc(R,.0075,'#1c1b1d',2.1);arc(R-.008,.007,'#3a3438',1.9);
  for(const s of[-1,1]){put(new THREE.CylinderGeometry(.0055,.0055,.05,8),'#b9b4ae',s*R,-R*1.12-.026);
    const q=Math.PI/2,y=-.168,t=s*.13;put(new THREE.CylinderGeometry(.041,.05,.026,28),'#1c1b1d',s*(R+.012),y,0,-s*q+t);put(new THREE.CylinderGeometry(.03,.03,.004,24),'#8f8a86',s*(R+.0265),y-.002,0,-s*q+t);put(new THREE.TorusGeometry(.034,.0155,10,26),'#2b2529',s*(R-.012),y,0,t,q)}
  const g=new THREE.BufferGeometry();for(const[k,a]of[['position',P],['normal',N],['color',C]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));return g})();
// the cord: from the left ear, one loose coil, and into a brass fitting on the wall. it stays plugged in, whatever the headphones do
const CORD=[[-.095,-.212,0],[-.094,-.27,.006],[-.066,-.345,.004],[-.02,-.372,0],[.012,-.33,-.004],[-.012,-.292,0],[-.044,-.33,.006],[-.036,-.41,.008],[-.014,-.468,.006],[0,-.492,-.018],[0,-.494,-.056]].map(v=>V(...v)),cordOf=(P,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),72,r,6);
const cordG=cordOf(CORD,.0032),cordM=new THREE.MeshStandardMaterial({color:'#1c1b1d',roughness:.5,envMap:env,envMapIntensity:.75}),plugG=new THREE.LatheGeometry([[.028,0],[.026,.004],[.015,.006],[.0135,.013],[.011,.016],[.004,.016]].map(v=>new THREE.Vector2(...v)),28).rotateX(Math.PI/2);
function bend(m,a){                                                     // the headphones swing: the top of the cord goes along, the end in the wall does not
  if(!m[0].userData.own){const g=cordG.clone();m.forEach(q=>{q.geometry=g;q.userData.own=true})}
  const A=cordG.attributes.position,B=m[0].geometry.attributes.position;for(let i=0;i<A.count;i++){const x=A.getX(i),y=A.getY(i),k=a*Math.max(0,Math.min(1,(y+.492)/.28)),c=Math.cos(k),d=Math.sin(k);B.setXY(i,x*c-y*d,x*d+y*c)}B.needsUpdate=true}
const phoneHit=new THREE.BoxGeometry(.32,.36,.16),unseen=new THREE.MeshBasicMaterial({visible:false}),hookG=new THREE.CylinderGeometry(.009,.009,.075,12).rotateX(Math.PI/2),knobG=new THREE.SphereGeometry(.0145,14,10),hookM=gilt({roughness:.25,color:'#e0b45e'});
const sway={};                                                          // how each pair is swinging: angle, speed
function beside(r,g,n,x){
  const c=document.createElement('canvas');c.width=640;c.height=880;const t=labels[n]=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;print(n);
  const m=new THREE.MeshBasicMaterial({map:t,color:'#0f3a2c',transparent:true,userData:{ink:new THREE.Color('#0f3a2c')}});const l=r.add(new THREE.PlaneGeometry(LW,LH),m,x,.3,-.004,0,g);l.userData.label=n;l.renderOrder=2;   // in front of the painting's shadow, or presses land on that
  const h=new THREE.Group();h.position.set(x,-.13,.046);h.scale.setScalar(1.4);g.add(h);r.add(hookG,hookM,0,.004,-.016,0,h);r.add(knobG,hookM,0,.004,.024,0,h);const s=r.add(phonesG,phonesM,0,0,0,0,h);s.name='phones'+n;r.add(cordG,cordM,0,0,0,0,h).name='cord'+n;r.add(plugG,hookM,0,-.494,-.047,0,h);r.add(phoneHit,unseen,0,-.12,.02,0,h).userData.phones=n;sway[n]=[0,0]}
function swing(n){if(!calm)sway[n][1]+=2.4*(Math.random()<.5?-1:1)}

/* ---------- a room ---------- */
function Room(o){
  const r={...o,world:new THREE.Group(),scene:new THREE.Scene(),segs:[],pics:[],hit:[],tick:[]};r.scene.background=new THREE.Color(o.bg);
  const L=r.L={amb:o.amb,warm:o.warm,lo:V(...o.lo),hi:V(...o.hi),sp:Array.from({length:MAXL},()=>new THREE.Vector4()),st:Array.from({length:MAXL},()=>V(0,0,0)),fog:o.bg,fogK:o.fogK||0};let li=0;
  r.lamp=(p,t,k)=>{L.sp[li].set(p.x,p.y,p.z,k);L.st[li++].copy(t)};
  r.add=(g,m,x=0,y=0,z=0,ry=0,to=r.world)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.rotation.y=ry;to.add(q);return q};
  r.wall=(x1,z1,x2,z2,m,{t=.3,y0=0,y1=o.hi[1],solid=true,base}={})=>{const dx=x2-x1,dz=z2-z1,l=Math.hypot(dx,dz),a=Math.abs(dx)>Math.abs(dz);
    r.add(new THREE.BoxGeometry(a?l:t,y1-y0,a?t:l),m,(x1+x2)/2,(y0+y1)/2,(z1+z2)/2);
    if(base)r.add(new THREE.BoxGeometry(a?l+.05:t+.05,.2,a?t+.05:l+.05),base,(x1+x2)/2,.1,(z1+z2)/2);
    if(solid)r.segs.push([x1,z1,x2,z2,t/2])};
  // n: painting, a: which way it faces, H: height of the canvas in metres
  r.hang=(n,x,z,a,H,cy,{k=1,crest=false,lamp=1,stand=false}={})=>{const W=H*RATIO[n-1],g=new THREE.Group(),N=V(Math.sin(a),0,Math.cos(a));g.position.set(x+N.x*.02,cy,z+N.z*.02);g.rotation.y=a;r.world.add(g);
    if(!stand){const s=r.add(new THREE.PlaneGeometry((W+.4*k)*1.5,(H+.4*k)*1.42),new THREE.MeshBasicMaterial({map:soft,transparent:true,opacity:.62,depthWrite:false}),0,-.1*k,-.008,0,g);s.renderOrder=1}
    const mat=new THREE.MeshBasicMaterial({map:tex(`img/mid-${id(n)}.jpg`)}),pic=r.add(new THREE.PlaneGeometry(W,H),mat,0,0,.02*k,0,g);pic.userData.n=n;
    r.add(frameGeo(W,H,k),goldM,0,0,0,0,g);
    const cs=.34*k,ci=new THREE.InstancedMesh(new THREE.PlaneGeometry(cs,cs,small?14:22,small?14:22),cornerM,4),M=new THREE.Matrix4();
    [[-1,1,0],[1,1,-1],[1,-1,-2],[-1,-1,-3]].forEach(([sx,sy,q],i)=>{M.makeRotationZ(q*Math.PI/2);M.setPosition(sx*(W/2+.055*k),sy*(H/2+.055*k),.07*k);ci.setMatrixAt(i,M)});g.add(ci);
    if(crest)r.add(new THREE.PlaneGeometry(.72*k,.36*k,44,24),crestM,0,H/2+.27*k,.055*k,0,g);
    if(stand)r.add(new THREE.BoxGeometry(W+.36*k,H+.36*k,.05),o.back,0,0,-.027,0,g);
    const side=W/2+.2*k+.1+LW/2;beside(r,g,n,side);r.pics.push({n,x,z,a,N,side,W:W+.4*k,H:H+.4*k,cy,mat,pic});r.hit.push(pic);
    if(lamp)r.lamp(V(x+N.x*1.75,o.hi[1]-.35,z+N.z*1.75),V(x,cy-.1,z),lamp*o.power);return g};
  // a brass switch plate; stand:true puts it on its own post
  r.switch=(x,y,z,ry,stand,size=1)=>{const g=new THREE.Group();g.scale.setScalar(size);g.position.set(x,y,z);g.rotation.y=ry;r.world.add(g);const brass=gilt({roughness:.25,color:'#e0b45e'});
    r.add(new THREE.BoxGeometry(.19,.32,.02),brass,0,0,.01,0,g);r.add(new THREE.BoxGeometry(.165,.295,.012),flat('#efe3ca'),0,0,.018,0,g);r.add(new THREE.BoxGeometry(.018,.15,.006),flat('#5b4a3a'),0,.03,.023,0,g);
    for(let i=0;i<=4;i++)r.add(new THREE.BoxGeometry(i%4?.012:.02,.003,.004),flat('#3a2413'),.048,.03+(i/4-.5)*.115,.024,0,g);const l=new THREE.Group();l.position.set(0,.03,.026);l.userData.lever=1;g.add(l);r.add(new THREE.BoxGeometry(.078,.044,.02),flat('#7a4e14'),0,0,.008,0,l);r.add(new THREE.BoxGeometry(.07,.036,.03),flat('#e9b44c'),0,0,.012,0,l);for(const y of[-.009,0,.009])r.add(new THREE.BoxGeometry(.05,.003,.004),flat('#7a4e14'),0,y,.027,0,l);
    const gem=flat('#fff6e4');gem.userData.gem=1;r.add(new THREE.SphereGeometry(.014,14,10),gem,0,.127,.024,0,g);
    r.add(new THREE.PlaneGeometry(.13,.045),new THREE.MeshBasicMaterial({map:drawn(260,90,(c,w,hh)=>{c.fillStyle='#3a2413';c.textAlign='center';c.textBaseline='middle';c.font='600 62px "Familjen Grotesk"';c.fillText('Lights',w/2,hh/2)}),transparent:true}),0,-.11,.026,0,g);
    const hit=r.add(new THREE.BoxGeometry(.34,.5,.16),new THREE.MeshBasicMaterial({visible:false}),0,0,.05,0,g);hit.userData.sw=1;
    if(stand){r.add(new THREE.CylinderGeometry(.018,.018,y-.14,16),brass,0,-(y+.14)/2-.01,0,0,g);r.add(new THREE.CylinderGeometry(.15,.17,.03,32),brass,0,-y+.015,0,0,g);r.segs.push([x,z,x,z,.12])}};
  r.finish=()=>{                                                        // polished floor: the room again, upside down, under a see-through floor
    r.scene.add(r.world);if(o.shine){const m=r.world.clone(true),gone=[];m.scale.y=-1;m.traverse(o=>{const d=o.userData;if(d.plain)o.geometry=r.plain[d.plain-1];if(d.skip||o.isSprite)gone.push(o)});gone.forEach(o=>o.removeFromParent());r.scene.add(m);r.mirror=m}
    r.scene.add(new THREE.HemisphereLight(0xffffff,0x886644,.6));r.bgBase=r.scene.background.clone();r.lit=[];r.levers=[];r.gems=[];const pics=new Set([...r.pics.map(p=>p.mat),r.photo]);const seen=new Set();r.scene.traverse(o=>{if(o.userData.lever)r.levers.push(o);const m=o.material;if(!m||seen.has(m))return;seen.add(m);if(m.userData.gem)r.gems.push(m);else if(m.color&&m.visible&&o.name!=='swirl')r.lit.push({m,c:m.color.clone(),pic:pics.has(m),...(m.isMeshStandardMaterial?{e:m.emissiveIntensity,v:m.envMapIntensity}:{})})});r.grid=makeGrid(r);return r};
  return r}

/* ---------- the vortex, still turning on the museum wall ---------- */
// where: middle of the opening. at/from: where you step in, and where you line up first. turn: which way you face walking in
const PORTAL={x:4.5,y:1.82,z:13,r:1.33,at:{x:4.5,z:12.6},from:{x:4.5,z:11.3},turn:Math.PI,reach:.62,go:'exit',armed:false};   // on the back wall, facing the flowers
const SHOP={x:-6.5,y:1.5,z:-2.9,r:.62,deep:.36,at:{x:-6.5,z:-3.34},from:{x:-6.5,z:-4.7},turn:Math.PI,reach:.4,go:'shop',armed:false};  // the small one on the plain wall to the left of No. 10 (that wall is thin, so the swirl is shallow)
const PORTALS=[PORTAL,SHOP];
function portal(r,here=PORTAL){
  const P=[];for(let i=0;i<=40;i++){const t=i/40;P.push(new THREE.Vector2(.1+1.62*(1-t)**1.7,-.02-t**1.7*7))}
  const g=new THREE.LatheGeometry(P,72),p=g.attributes.position,u=g.attributes.uv,shade=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z)||1,q=Math.max(0,(d-.1)/1.62),k=.03+.45*q**1.5,w=-3.4*(1-q),X=x/d*Math.cos(w)-z/d*Math.sin(w),Z=x/d*Math.sin(w)+z/d*Math.cos(w),s=.015+.985*q**1.7;u.setXY(i,.5+X*k,.5+Z*k);shade.push(s,s*.95,s)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
  const o=new THREE.Group();o.position.set(here.x,here.y,here.z);o.rotation.x=-Math.PI/2;o.scale.setScalar(here.r/1.66);if(here.deep)o.scale.y=here.deep/7;r.world.add(o);here.tube=o;
  const swirl=r.add(g,new THREE.MeshBasicMaterial({map:tex('img/disc-03.jpg'),vertexColors:true,side:THREE.DoubleSide}),0,0,0,0,o);swirl.name='swirl';
  r.add(new THREE.CylinderGeometry(.6,.6,.01,24),flat('#1b0a14'),0,-6.9,0,0,o);
  const hit=r.add(new THREE.CircleGeometry(here.r,32),new THREE.MeshBasicMaterial({visible:false}),here.x+Math.sin(here.turn)*.03,here.y,here.z+Math.cos(here.turn)*.03,here.turn);hit.userData.portal=here;
  const big=here===PORTAL,s=r.add(big?new THREE.PlaneGeometry(1.9,.595):new THREE.PlaneGeometry(1.15,.36),new THREE.MeshBasicMaterial({map:lettering(big?'Exit':'Shop','#fff',900,282),color:'#0f3a2c',transparent:true,userData:{ink:new THREE.Color('#0f3a2c')}}),here.x+Math.sin(here.turn)*.012,here.y+here.r+(big?.48:.3),here.z+Math.cos(here.turn)*.012,here.turn);s.userData.portal=here;if(!big)return;
  let all;r.tick.push(dt=>{all??=r.scene.getObjectsByProperty('name','swirl');for(const m of all)m.rotation.y+=dt*(calm?.12:.55)})}

/* ---------- finding a way round walls ---------- */
const RAD=.42;
function clear(r,x,z,m=RAD){for(const[x1,z1,x2,z2,t]of r.segs){const dx=x2-x1,dz=z2-z1,k=Math.max(0,Math.min(1,((x-x1)*dx+(z-z1)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-x1-dx*k,z-z1-dz*k)<t+m)return false}return true}
function push(r,p){for(let i=0;i<2;i++)for(const[x1,z1,x2,z2,t]of r.segs){const dx=x2-x1,dz=z2-z1,k=Math.max(0,Math.min(1,((p.x-x1)*dx+(p.z-z1)*dz)/(dx*dx+dz*dz||1))),ex=p.x-x1-dx*k,ez=p.z-z1-dz*k,d=Math.hypot(ex,ez),m=t+RAD;if(d<m&&d>1e-5){p.x+=ex/d*(m-d);p.z+=ez/d*(m-d)}}}
const G=.4;
function makeGrid(r){const[x0,,z0]=r.lo,[x1,,z1]=r.hi,z2=Math.min(z0,r.deep??z0),w=Math.ceil((x1-x0)/G),h=Math.ceil((z1-z2)/G),f=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+(i+.5)*G,z=z2+(j+.5)*G;f[j*w+i]=clear(r,x,z,RAD+.02)&&!(r.avoid&&r.avoid(x,z))?1:0}return{x0,z0:z2,w,h,f}}
function sees(r,a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.15);for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(!clear(r,x,z,RAD-.03)||(r.avoid&&r.avoid(x,z)))return false}return true}
function route(r,a,b){
  if(sees(r,a,b))return[b];const{x0,z0,w,h,f}=r.grid,near=p=>{let best=-1,bd=1e9;for(let k=0;k<w*h;k++)if(f[k]){const d=Math.hypot(x0+(k%w+.5)*G-p.x,z0+((k/w|0)+.5)*G-p.z);if(d<bd){bd=d;best=k}}return best};
  const s=near(a),t=near(b),from=new Int32Array(w*h).fill(-1),q=[s];from[s]=s;
  for(let i=0;i<q.length&&from[t]<0;i++){const k=q[i],x=k%w,y=k/w|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+dx,Y=y+dy,m=Y*w+X;if(X<0||Y<0||X>=w||Y>=h||!f[m]||from[m]>=0||(dx&&dy&&(!f[y*w+X]||!f[Y*w+x])))continue;from[m]=k;q.push(m)}}
  if(from[t]<0)return[b];const c=[b];for(let k=t;k!==s;k=from[k])c.unshift({x:x0+(k%w+.5)*G,z:z0+((k/w|0)+.5)*G});
  const out=[];let p=a,i=0;while(i<c.length){let j=c.length-1;while(j>i&&!sees(r,p,c[j]))j--;out.push(c[j]);p=c[j];i=j+1}return out}

/* ---------- the three rooms ---------- */
const lettering=(text,colour,w=2048,h=420)=>drawn(w,h,x=>{x.fillStyle=colour;x.textAlign='center';x.textBaseline='middle';let s=h*.8;x.letterSpacing='-6px';do x.font=`${s-=4}px "Dela Gothic One"`;while(x.measureText(text).width>w*.96);x.fillText(text,w/2,h/2)});
const DELA=s=>`${s}px "Dela Gothic One"`,HOLE=s=>`italic 700 ${s}px "Bodoni Moda"`,PEN=s=>`${s}px "Great Vibes"`;
const museumTitle=c=>drawn(2944,960,(x,w)=>{x.fillStyle=c;x.textBaseline='alphabetic';const s=334,h=333;x.font=DELA(s);x.letterSpacing=-s*.02+'px';const a=x.measureText('The Rabbit').width+62;x.font=HOLE(h);x.letterSpacing='0px';const l=(w-a-x.measureText('Hole').width)/2;
  x.fillText('Hole',l+a,420);x.font=DELA(s);x.letterSpacing=-s*.02+'px';x.fillText('The Rabbit',l,420);x.letterSpacing='0px';
  x.textAlign='center';let k=260;do x.font=PEN(k-=2);while(x.measureText('A collection of amazing art by an amazing artist.').width>w*.84);x.fillText('A collection of amazing art by an amazing artist.',w/2,700)});
const motto=(lines,w,h)=>drawn(w,h,x=>{x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';let k=h/lines.length*.86;do x.font=PEN(k-=2);while(lines.some(l=>x.measureText(l).width>w*.92));lines.forEach((l,i)=>x.fillText(l,w/2,h*(i+.5)/lines.length))});
const flat=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o}),black=()=>flat('#17120f');
const build={
museum(){
  const r=Room({bg:'#2a1f17',ink:'#fff',lo:[-8,0,-10],hi:[8,5.2,13],amb:[.56,.52,.47],warm:[1,.88,.73],power:10,shine:1,start:[-.9,9,-.5],hint:'Walk round behind the title wall. Drag to look, tap a painting or the floor.'});
  const W=surface('tex/plaster.jpg',3.6,r.L),B=surface('tex/plaster.jpg',3,r.L,{tint:'#fffaf0'}),b={base:B},q=Math.PI/2;
  r.wall(-8.15,-10.3,-8.15,13.3,W,b);r.wall(8.15,-10.3,8.15,13.3,W,b);r.wall(-8.3,-10.15,8.3,-10.15,W,b);r.wall(-8.3,13.15,8.3,13.15,surface('tex/plaster.jpg',3.6,r.L,{cut:[PORTAL.x,PORTAL.y,PORTAL.r]}),b);
  r.wall(1,3.5,8,3.5,W,{t:.5,base:B});r.wall(-8,-2.7,.3,-2.7,surface('tex/plaster.jpg',3.6,r.L,{cut:[SHOP.x,SHOP.y,SHOP.r]}),{t:.4,y1:3.9,base:B});
  r.add(new THREE.BoxGeometry(16.6,.1,23.6),surface('tex/plaster.jpg',4,{...r.L,amb:[.42,.38,.34]},{tint:'#dccbb0'}),0,5.25,1.5);
  r.floor=new THREE.Mesh(new THREE.PlaneGeometry(16.4,23.4).rotateX(-q).translate(0,0,1.5),surface('tex/herring.jpg',2.5,{...r.L,amb:[.72,.66,.6]},{alpha:.84,turn:Math.PI/4}));r.scene.add(r.floor);
  [[6,-6.4],[9,-4],[8,-1.6]].forEach(([n,x])=>r.hang(n,x,-2.5,0,1.5,1.8,{crest:true}));
  [[3,-5.6],[11,-2],[12,1.6],[7,5.2]].forEach(([n,x])=>r.hang(n,x,-10,0,1.8,1.85,{crest:n===11}));
  [[4,.4],[2,-3.4],[5,-7.2]].forEach(([n,z])=>r.hang(n,8,z,-q,1.7,1.85));r.hang(1,-8,2.4,q,1.8,1.85);r.hang(14,-8,-.4,q,1.8,1.85);r.hang(15,-8,8.6,q,1.7,1.85);r.hang(10,-8,-6.4,q,1.6,1.8);r.hang(13,4.4,3.25,Math.PI,1.8,1.85);
  r.lamp(V(4.5,4.9,6.7),V(4.5,2.5,3.7),15);
  r.add(new THREE.PlaneGeometry(6.5,2.12),new THREE.MeshBasicMaterial({map:museumTitle('#fff'),color:'#0f3a2c',transparent:true,userData:{ink:new THREE.Color('#0f3a2c')}}),4.5,2.8,3.757);
  // on the shop wall, in the same hand as the line under the title
  r.add(new THREE.PlaneGeometry(4.4,.88),new THREE.MeshBasicMaterial({map:motto(["Don't ever stop creating."],2560,512),color:'#0f3a2c',transparent:true,userData:{ink:new THREE.Color('#0f3a2c')}}),-1.98,1.95,-2.912,Math.PI);
  const k=black(),glow=flat('#fff1d4');r.pics.forEach(p=>{const x=p.x+p.N.x*1.75,z=p.z+p.N.z*1.75,g=new THREE.Group();g.position.set(x,4.78,z);g.rotation.y=p.a;r.world.add(g);r.add(new THREE.BoxGeometry(1.7,.045,.045),k,0,.16,0,0,g);
    const c=r.add(new THREE.CylinderGeometry(.065,.075,.24,20),k,0,0,0,0,g);c.rotation.x=.52;const d=r.add(new THREE.CircleGeometry(.06,20).rotateX(q),glow,0,-.122,0,0,c)});
  const lea=flat('#5b2a18'),leg=black();for(const[x,z]of[[-3.6,2.6],[3.6,-6]]){r.add(new THREE.BoxGeometry(2,.12,.55),lea,x,.44,z);r.add(new THREE.BoxGeometry(1.8,.38,.06),leg,x,.19,z);r.segs.push([x-1,z,x+1,z,.28])}
  about(r,-.75,13);                                                // to the right of the exit as you face it
  portal(r);portal(r,SHOP);r.switch(-8,1.45,4.3,Math.PI/2,false,1.5);decorate(r,'museum',{env,gilt,surface,soft,moody,calm});
  const pairs={};r.tick.push(dt=>{for(const n in sway){const s=sway[n];if(!s[0]&&!s[1])continue;s[1]+=(-62*s[0]-2.1*s[1])*dt;s[0]+=s[1]*dt;if(Math.abs(s[0])+Math.abs(s[1])*.1<.0008)s[0]=s[1]=0;const q=pairs[n]??=['phones','cord'].map(k=>r.scene.getObjectsByProperty('name',k+n));q[0].forEach(m=>m.rotation.z=s[0]);bend(q[1],s[0])}});
  r.order=[15,1,14,6,9,8,13,4,2,5,7,12,11,3,10];return r.finish()}};

/* ---------- moving ---------- */
let live=false,tour=[],hooks={};
const keys=new Set(),pos=V(0,EYE,0);// lens: degrees added to the view once there is no room left to step back; dolly: metres a pinch still has to move you
let lens=0,lensTo=0,dolly=0;const baseFov=()=>innerWidth<innerHeight?74:62;
let yaw=0,pitch=0,ty=0,tp=0,path=[],aim=null,near=0,bob=0,vx=0,vz=0;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function arrive(){                                                     // step out of the vortex, straight on to the flower wall
  aim=null;near=-1;vx=vz=0;PORTALS.forEach(p=>p.armed=false);pitch=tp=0;path=[];tour=[];yaw=ty=0;const upright=innerWidth<innerHeight,z=upright?11.5:8.5;dolly=0;
  lens=lensTo=upright?Math.max(0,Math.min(24,Math.atan(3.5/((z-3.757)*innerWidth/innerHeight))*360/Math.PI-74)):0;$('#hint').classList.remove('off');
  if(calm){pos.set(4.5,EYE,z);PORTAL.armed=true}else{pos.set(4.5,EYE,12.55);path=[{x:4.5,z}]}}
// on an upright screen the painting and the label beside it are centred together, so no words are cut off
function fit(p){const v=Math.tan(baseFov()*Math.PI/360),tall=cam.aspect<1&&p.n!==ABOUT.n,o=tall?(LW+.1)/2:0,d=tall?Math.max(p.H/2/v*1.42,(p.W+LW+.1)/2/(v*cam.aspect)*1.07)+.1:Math.max(p.H/2/v,p.W/2/(v*cam.aspect))*1.42+.1,x=p.x+p.N.z*o,z=p.z-p.N.x*o;let k=d;while(k>1.1&&!clear(room,x+p.N.x*k,z+p.N.z*k,RAD))k-=.15;return{x:x+p.N.x*k,z:z+p.N.z*k}}
function read(p){                                                        // step up to the label
  tour=[];lensTo=dolly=0;const v=Math.tan(baseFov()*Math.PI/360),k=Math.max(.95,LW/2/(v*cam.aspect)*1.3),f={x:p.x+p.N.z*p.side+p.N.x*k,z:p.z-p.N.x*p.side+p.N.z*k};aim={p,yaw:Math.atan2(p.N.x,p.N.z),pitch:Math.atan2(p.cy+.2-EYE,k)};if(calm){pos.x=f.x;pos.z=f.z;path=[]}else path=route(room,pos,f)}
function caption(b){const p=item(b),me=p===ABOUT;$('#cap h2').textContent=me?p.name:'No. '+b;me?$('#cap p').textContent=p.text:putWords(p,$('#cap p'));$('#capbuy').hidden=me;$('#cap').classList.toggle('me',me);$('#listen').hidden=!SONGS[b]&&(!Guide.can||!p.text&&me);const on=SONGS[b]&&worn.n===b&&worn.dir>=0&&worn.u>.8;$('#cap').classList.toggle('song',!!on);$('#cap').dataset.song=on?SONGS[b].title:'';$('#listen').textContent=SONGS[b]?worn.n===b&&worn.dir>=0||worn.want===b?'Put back':'Headphones':Guide.on===b?'Stop':Guide.mute?'No voice on this device':'Listen';$('#capedit').hidden=!Words.mine}
function listen(n){if(SONGS[n])return pair(n);if(sway[n])swing(n);Guide.toggle(n)}

/* ---------- putting the headphones on: they leave the hook, come up in front of you and slide over your ears. put back, the same way round ---------- */
const flyer=new THREE.Mesh(phonesG,phonesM);flyer.frustumCulled=false;flyer.visible=false;
const worn={n:0,u:0,dir:0,far:4,want:0};                               // u: 0 on the hook, 1 on your head. dir: which way it is moving
const lead=new THREE.Mesh(cordG,cordM);lead.frustumCulled=false;lead.visible=false;   // the cord while the headphones are off the hook
const hangers={},cords={},showPair=(n,on)=>{for(const[o,k]of[[hangers,'phones'],[cords,'cord']])(o[n]??=room.scene.getObjectsByProperty('name',k+n)).forEach(m=>m.visible=on);lead.visible=!on};
const line=CORD.map(()=>V(0,0,0)),ear=V(0,0,0),low=V(0,0,0),wallEnd=V(0,0,0),soft01=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function trail(){                                                        // from the wall to the headphones, and down out of sight once they are on
  const t=worn.u,W=cords[worn.n][0].parent.matrixWorld,n=CORD.length-1,k=soft01(0,.42,t);
  flyer.updateMatrixWorld();ear.copy(CORD[0]).applyMatrix4(flyer.matrixWorld);cam.updateMatrixWorld();cam.localToWorld(low.set(.16,-.75,-.1));ear.lerp(low,soft01(.5,.92,t));wallEnd.copy(CORD[n]).applyMatrix4(W);
  const sag=.16+.22*soft01(.3,1,t);
  line.forEach((v,i)=>{const s=i/n;v.copy(CORD[i]).applyMatrix4(W);if(i>=n-1)return;low.lerpVectors(ear,wallEnd,s);low.y-=sag*4*s*(1-s)*(.55+.9*s);if(!i)v.copy(ear);else v.lerp(low,k)});
  lead.geometry!==cordG&&lead.geometry.dispose();lead.geometry=cordOf(line,.0045)}
function pair(n){                                                        // the press on the headphones, the hook or the button
  if(worn.want===n){worn.want=0;Tune.rest();return}
  if(worn.n===n&&worn.dir>=0)return takeOff();
  if(worn.n===n){worn.dir=1;Tune.prime(n);return tellPair()}
  drop();Guide.stop();Tune.prime(n);if(near===n&&!path.length)putOn(n);else{visit(n);worn.want=n}}
function putOn(n){const p=room.pics.find(p=>p.n===n);worn.want=0;Object.assign(worn,{n,on:false,u:calm?1:0,dir:calm?0:1,far:Math.hypot(pos.x-p.x,pos.z-p.z)+1.1});showPair(n,false);if(calm)Tune.wear(n);tellPair()}
function takeOff(){if(!worn.n)return;if(calm)return drop();worn.dir=-1;worn.on=false;Tune.lift();tellPair()}
function drop(){if(worn.want){worn.want=0;Tune.rest()}if(!worn.n)return;const n=worn.n;worn.n=worn.u=worn.dir=0;flyer.visible=false;showPair(n,true);Tune.rest();tellPair()}   // at once, without the animation
function tellPair(){if(near>0)caption(near)}
const hookAt=V(0,0,0),hookQ=new THREE.Quaternion(),hookS=V(1,1,1),flip=new THREE.Quaternion(),spots=[0,1,2,3].map(()=>V(0,0,0)),arc=new THREE.CatmullRomCurve3(spots,false,'centripetal'),X=V(1,0,0);
function wearing(dt){
  if(worn.want){const a=worn.want;if(near===a&&!path.length)putOn(a);else if(aim?.p.n!==a){worn.want=0;Tune.rest()}}
  if(!worn.n)return;const n=worn.n,p=room.pics.find(p=>p.n===n);
  if(worn.dir>=0&&(aim&&aim.p.n&&aim.p.n!==n||Math.hypot(pos.x-p.x,pos.z-p.z)>worn.far))takeOff();   // walked off: they go back by themselves
  if(!worn.n)return;if(!worn.dir)return trail();const was=worn.u;worn.u=Math.max(0,Math.min(1,worn.u+worn.dir*dt/1.7));
  if(worn.dir>0&&!worn.on&&worn.u>=.9){worn.on=true;Tune.wear(n)}
  if((was>.8)!==(worn.u>.8))tellPair();
  if(worn.u===0){drop();if(sway[n])sway[n][1]+=1.6;return}
  if(worn.u===1){worn.dir=0;flyer.visible=false;return trail()}
  const t=worn.u,e=(t*t*(3-2*t))**.72;cam.updateMatrixWorld();hangers[n][0].matrixWorld.decompose(hookAt,hookQ,hookS);
  spots[0].copy(hookAt);spots[1].set(hookAt.x+p.N.x*.16,hookAt.y+.1,hookAt.z+p.N.z*.16);cam.localToWorld(spots[2].set(0,.13,-.62));cam.localToWorld(spots[3].set(0,.2,.03));
  arc.updateArcLengths();arc.getPoint(e,flyer.position);const k=hookS.x+(1.16-hookS.x)*e,pull=1+.3*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.45)/.55)));   // held a little apart on the way over your head
  flyer.quaternion.copy(hookQ).slerp(cam.quaternion,Math.min(1,e*1.3)).multiply(flip.setFromAxisAngle(X,-.32*Math.sin(Math.PI*e)));flyer.scale.set(k*pull,k,k);flyer.visible=true;trail()}
addEventListener('guide',()=>near&&caption(near));addEventListener('words',()=>{for(const n in labels)print(+n);if(near)caption(near)});
$('#listen').onclick=()=>near&&listen(near);$('#capedit').onclick=()=>near&&Words.open(near);
function visit(n,part){const p=n===ABOUT.n?part||(cam.aspect<1?room.aboutPhoto:room.about):room.pics.find(p=>p.n===n);if(!p)return;tour=[];lensTo=dolly=0;const f=fit(p);aim={p,yaw:Math.atan2(p.N.x,p.N.z),pitch:p.n===ABOUT.n?0:Math.atan2(p.cy-EYE,Math.hypot(f.x-p.x,f.z-p.z))};$('#hint').classList.add('off');sharpen(p);if(calm){pos.x=f.x;pos.z=f.z;path=[]}else path=route(room,pos,f)}
function sharpen(p){if(p.sharp||!p.mat)return;p.sharp=true;TL.load(`img/full-${id(p.n)}.jpg`,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;p.mat.map=t;p.mat.needsUpdate=true})}
function hop(d){const o=room.order,i=o.indexOf(aim?aim.p.n:near>0?near:0);visit(o[i<0?(d>0?0:o.length-1):(i+d+o.length)%o.length])}
/* the hole on the wall takes you: the camera is drawn into the swirl that is already there, turning with it, and stays inside until letGo() */
let diving=null;
function dive(p,inside){
  drop();
  const o=p.tube,sw=o.children[0],k0=o.scale.y,k1=o.scale.x,D=7*k1,a=cam.position.clone(),y0=cam.rotation.y,x0=cam.rotation.x,yaw1=y0+wrap(p.turn-y0),ix=-Math.sin(p.turn),iz=-Math.cos(p.turn),T=1500;
  const gap=(p.x-a.x)*ix+(p.z-a.z)*iz,sx=a.x-(p.x-ix*gap),sz=a.z-(p.z-iz*gap),me=diving={o,sw,k0};let was=0,t=0,went=false;path=[];tour=[];aim=null;keys.clear();
  const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
  (function go(now){
    if(diving!==me)return;const dt=was?Math.min(.12,(now-was)/1000):0;was=now;t+=dt*1000;const u=Math.min(1,t/T),late=Math.max(0,t-T)/1000,l=1-smooth(u/.6),f=u**2.3*(gap+D*.06)+late*D*.05;
    cam.position.set(p.x-ix*(gap-f)+sx*l,p.y+(a.y-p.y)*l,p.z-iz*(gap-f)+sz*l);
    cam.rotation.set(x0*l,yaw1+(y0-yaw1)*l,-(u**2.4*5.2+late*5.4));
    o.scale.y=k0+(k1-k0)*smooth(u*1.4);sw.material.color.setScalar(1+1.6*u*u);room.tick.forEach(g=>g(dt));sw.rotation.y+=dt*(1+3*u);
    gl.render(room.scene,cam);if(u===1&&!went){went=true;inside()}requestAnimationFrame(go)})(0)}
function letGo(){if(!diving)return;const{o,sw,k0}=diving;diving=null;o.scale.y=k0;sw.material.color.setScalar(1);cam.rotation.z=0}
function step(dt){
  if(diving)return;
  const f=(keys.has('ArrowUp')||keys.has('w')?1:0)-(keys.has('ArrowDown')||keys.has('s')?1:0),t=(keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0),s=(keys.has('d')?1:0)-(keys.has('a')?1:0);
  if(f||t||s){path=[];aim=null;tour=[];ty+=t*dt*1.9}
  let wx=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*2.6,wz=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*2.6;
  if(path.length){const g=path[0],dx=g.x-pos.x,dz=g.z-pos.z,d=Math.hypot(dx,dz),last=path.length===1,v=last?Math.min(3,d*2.2+.12):3;
    if(d<(last?.03:.35))path.shift();else{wx=dx/d*v;wz=dz/d*v;if(aim&&(!last||d>2.4))ty=yaw+wrap(Math.atan2(-dx,-dz)-yaw)}}
  if(!path.length&&tour.length){const g=tour[0];ty=yaw+wrap(g.yaw-yaw);tp=0;if((g.t-=dt)<=0){tour.shift();if(g.to)path=[g.to]}}
  const e=1-Math.exp(-dt*9);vx+=(wx-vx)*e;vz+=(wz-vz)*e;
  if(aim&&(!path.length||path.length===1&&Math.hypot(path[0].x-pos.x,path[0].z-pos.z)<=2.4)){ty=yaw+wrap(aim.yaw-yaw);tp=aim.pitch}
  const sp=Math.hypot(vx,vz);{pos.x+=vx*dt;pos.z+=vz*dt;if(!path.length||keys.size)push(room,pos);const m=.4;pos.x=Math.max(room.lo[0]+m,Math.min(room.hi[0]-m,pos.x));pos.z=Math.max((room.deep??room.lo[2])+m,Math.min(room.hi[2]-m,pos.z))}
  if(dolly){const m=Math.abs(dolly)<.004?dolly:dolly*(1-Math.exp(-dt*12)),fx=-Math.sin(yaw),fz=-Math.cos(yaw),x=pos.x,z=pos.z,e=.4;dolly-=m;
    if(m>0&&lensTo>0)lensTo=Math.max(0,lensTo-m*14);                  // spreading narrows the view again before walking forward
    else{pos.x+=fx*m;pos.z+=fz*m;push(room,pos);pos.x=Math.max(room.lo[0]+e,Math.min(room.hi[0]-e,pos.x));pos.z=Math.max(room.lo[2]+e,Math.min(room.hi[2]-e,pos.z));
      const short=-m+((pos.x-x)*fx+(pos.z-z)*fz);if(m<0&&short>0)lensTo=Math.min(24,lensTo+short*14)}}
  if(lens!==lensTo){lens=Math.abs(lensTo-lens)<.02?lensTo:lens+(lensTo-lens)*(1-Math.exp(-dt*9))}
  if(cam.fov!==baseFov()+lens){cam.fov=baseFov()+lens;cam.updateProjectionMatrix()}
  bob+=sp*dt*5.2;const l=1-Math.exp(-dt*(tour.length?1.9:aim?3.6:12));yaw+=(ty-yaw)*l;pitch+=(tp-pitch)*l;
  let y=EYE+(calm?0:Math.sin(bob)*.018*Math.min(1,sp/2));
  for(const p of PORTALS){const d=Math.hypot(pos.x-p.at.x,pos.z-p.at.z);if(d>p.reach*1.7)p.armed=true;else if(p.armed&&d<p.reach&&Math.cos(yaw-p.turn)>.4&&-Math.sin(p.turn)*vx-Math.cos(p.turn)*vz>.15){   // only when you face it and walk in, never backwards
    p.armed=false;path=[];keys.clear();hooks[p.go]?.();if(diving)return}}
  cam.position.set(pos.x,y,pos.z);cam.rotation.x=pitch;cam.rotation.y=yaw;room.tick.forEach(f=>f(dt));shine(dt);
  let b=0,bd=3.4;for(const p of ABOUT.text||Words.mine?[...room.pics,room.about]:room.pics){const dx=pos.x-p.x,dz=pos.z-p.z,d=Math.hypot(dx,dz);if(d<bd+(aim&&aim.p.n===p.n?p===room.about?4:3:0)&&dx*p.N.x+dz*p.N.z>0&&Math.cos(yaw-Math.atan2(p.N.x,p.N.z))>.75){bd=d;b=p.n}}
  if(b!==near){near=b;$('#cap').classList.toggle('on',!!b);if(Guide.on&&b!==Guide.on&&aim?.p.n!==Guide.on)Guide.stop();if(b){caption(b);$('#hint').classList.add('off');sharpen(room.pics.find(p=>p.n===b)||room.about)}$('#hint').style.visibility=b?'hidden':''}
  wearing(dt);gl.render(room.scene,cam)}
function size(){const w=innerWidth,h=innerHeight;gl.setSize(w,h,false);cam.aspect=w/h;cam.fov=baseFov()+lens;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
await Promise.all(['100px "Dela Gothic One"','italic 700 100px "Bodoni Moda"','100px "Great Vibes"','100px "Anton"','600 62px "Familjen Grotesk"'].map(f=>document.fonts.load(f))).catch(()=>{});
const room=build.museum();room.scene.updateMatrixWorld();room.scene.add(flyer,lead);
let last=0;(function loop(t){requestAnimationFrame(loop);const dt=Math.max(0,Math.min(.05,(t-last)/1000||0));last=t;if(live&&!document.hidden)step(dt)})(0);

// two fingers: pinch in to step back, spread to step forward
const fingers=new Map();let gap=0;const spreadOf=()=>{const[a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
let drag=null;const ray=new THREE.Raycaster();
const touched=e=>{ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);return ray.intersectObjects(room.world.children,true).find(h=>h.object.type==='Mesh'||h.object.isInstancedMesh)};
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size>1){drag=null;gap=fingers.size===2?spreadOf():0;return}drag={x:e.clientX,y:e.clientY,m:0};const s=touched(e);if(s?.object.userData.sw)drag.dim=+dial.dim.value;canvas.focus({preventScroll:true})});
canvas.addEventListener('pointermove',e=>{if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(fingers.size===2&&gap){const g=spreadOf();if(Math.abs(g-gap)>1){dolly=Math.max(-4,Math.min(4,dolly+(g-gap)/Math.min(innerWidth,innerHeight)*7));gap=g;path=[];tour=[];aim=null;$('#hint').classList.add('off')}return}
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.dim!==undefined){drag.dim-=dy*.7;dial.dim.value=drag.dim;setLights();return}if(drag.m>8){if(!path.length)aim=null;tour=[];const k=e.pointerType==='touch'?.0052:.0034;ty+=dx*k;tp=Math.max(-1.1,Math.min(1.1,tp+dy*k))}});
canvas.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);gap=0;drag=null});
canvas.addEventListener('pointerup',e=>{fingers.delete(e.pointerId);gap=0;const d=drag;drag=null;if(!d||d.m>8)return;tour=[];
  const h=touched(e);
  const fl=ray.ray.intersectPlane(new THREE.Plane(V(0,1,0),0),V(0,0,0)),fd=fl?fl.distanceTo(cam.position):1e9;
  if(h?.object.userData.sw){openLamp(true);return}
  if(h?.object.userData.bunch!==undefined){const dx=h.point.x-cam.position.x,dz=h.point.z-cam.position.z,d=Math.hypot(dx,dz)||1;room.poke(h.object.userData.bunch,h.point,dx/d,dz/d);return}
  const ph=h?.object.userData.phones,lb=h?.object.userData.label,by=q=>room.pics.find(p=>p.n===q);if(ph){if(SONGS[ph])return pair(ph);if(ph!==near)visit(ph);listen(ph);return}if(lb===ABOUT.n){const pic=h.object.userData.part==='photo',to=cam.aspect<1?pic?room.aboutPhoto:room.aboutText:room.about;if(pic||near!==lb||aim&&aim.p!==to)visit(lb,to);else if(Words.mine)Words.open(lb);return}
  if(lb){if(near!==lb)visit(lb);else if(Words.mine)Words.open(lb);else read(by(lb));return}
  const way=h?.object.userData.portal;if(way){lensTo=dolly=0;aim={p:{},yaw:way.turn,pitch:way===SHOP?0:.06};path=route(room,pos,way.from);path.push(way.at);way.armed=true;$('#hint').classList.add('off');return}
  if(h&&h.distance<fd-.02){const p=room.pics.find(p=>Math.hypot(p.x-h.point.x,p.z-h.point.z)<p.W/2+.12&&Math.abs(h.point.y-p.cy)<p.H/2+.1&&(cam.position.x-p.x)*p.N.x+(cam.position.z-p.z)*p.N.z>0);if(p)visit(p.n);return}
  if(fl&&fd<40){aim=null;lensTo=dolly=0;const g={x:fl.x,z:fl.z};push(room,g);path=route(room,pos,g);$('#hint').classList.add('off')}});
$('#lights').onclick=()=>openLamp();
addEventListener('keydown',e=>{if(!live||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(/^l$/i.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.repeat)openLamp();if(e.key==='Escape')openLamp(false);if(/^(Arrow|[wasd]$)/i.test(e.key)&&!e.ctrlKey&&!e.metaKey){keys.add(e.key.length===1?e.key.toLowerCase():e.key);if(e.key[0]==='A'&&e.key.length>1)e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));addEventListener('blur',()=>keys.clear());
$('#next').onclick=()=>hop(1);$('#prev').onclick=()=>hop(-1);$('#capbuy').onclick=()=>hooks.buy?.(near);
gl.compile(room.scene,cam);
const at=V(0,0,0);
window.Museum={worn,pair,SHOP,PORTAL,dive,letGo,reaches:p=>!!Museum.portalOnScreen(p)&&sees(room,pos,p.from),arrive,step,visit,setLights,openLamp,hooks,room,clear:(x,z,m)=>clear(room,x,z,m),gl,
  get live(){return live},set live(v){if(live&&!v&&Math.hypot(pos.x-SHOP.at.x,pos.z-SHOP.at.z)<1){pos.set(-5.4,EYE,-4.9);path=[];aim=null;vx=vz=0}live=v;keys.clear();if(v)step(0);else{Guide.stop();drop()}},
  portalOnScreen(p=PORTAL){at.set(p.x,p.y,p.z).project(cam);return at.z<1&&Math.abs(at.x)<1&&Math.abs(at.y)<1?{x:(at.x+1)/2*innerWidth,y:(1-at.y)/2*innerHeight}:null},
  get s(){return{fov:+cam.fov.toFixed(1),x:+pos.x.toFixed(2),z:+pos.z.toFixed(2),yaw:+yaw.toFixed(2),near,path:path.length,tour:tour.length}},
  look(x,z,a,p=0){pos.x=x;pos.z=z;yaw=ty=a;pitch=tp=p;path=[];aim=null;tour=[];step(0)}};
