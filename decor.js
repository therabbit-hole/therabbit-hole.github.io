import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),PI=Math.PI,TAU=PI*2;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
/* many small shapes baked into one mesh */
class Bake{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  add(g,m=new THREE.Matrix4(),col){const o=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,k=new THREE.Matrix3().getNormalMatrix(m),v=V(0,0,0),c=new THREE.Color();
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(k).normalize();this.n.push(v.x,v.y,v.z);this.u.push(U?U.getX(i):0,U?U.getY(i):0);if(col){typeof col==='function'?col(c,U.getX(i),U.getY(i)):c.set(col);this.c.push(c.r,c.g,c.b)}}
    if(g.index)for(const i of g.index.array)this.i.push(i+o);else for(let i=0;i<P.count;i++)this.i.push(i+o);return this}
  geo(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>a.length&&g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);g.setIndex(this.i);return g}}

/* ---------- a lily: six petals that curl back, six stamens ---------- */
function petal(wide,open,seed,L=1,A=4,B=9,peel=0){
  const p=[],u=[],ix=[],R=rng(seed),ph=R()*6;let r=.03,y=0;
  for(let j=0;j<=B;j++){const t=j/B,a=.32+open*t**1.35+peel*Math.max(0,t-.74)*3.8,w=wide*Math.pow(Math.sin(PI*Math.min(1,.06+t*.94)**.82),.85)*(1-t**6*.4);
    if(j){r+=Math.sin(a)*L/B;y+=Math.cos(a)*L/B}
    for(let i=0;i<=A;i++){const s=i/A*2-1,cup=(.34*(1-t)+.05)*w*s*s*1.5-.05*Math.exp(-s*s*30)*w*2,ruf=Math.sin(t*17+ph+s*2)*.03*s*s*t,h=cup+ruf;p.push(r-Math.cos(a)*h,y+Math.sin(a)*h,s*w);u.push(.4+s*.385,.01+t*.98)}
    if(j)for(let i=0;i<A;i++){const q=(j-1)*(A+1)+i,b=q+A+1;ix.push(q,b,q+1,q+1,b,b+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
const recolour=(g,v)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.93,v);return g};
// open: how far the petals lean out. Below zero they stay wrapped round each other; peel then lets just the tips curl away
function lily(open,seed,plain,peel=0){
  const shut=open<0,half=!shut&&open<.7;
  const b=new Bake(),M=new THREE.Matrix4(),R=rng(seed);
  for(let i=0;i<6;i++)b.add(petal(i%2?.2:.285,open+(i%2?(shut?-.05:.12):0)+(R()-.5)*(shut?.07:half?.14:.25),seed+i,1,...(plain?[2,4]:[4,shut?12:9]),peel*(.75+R()*.5)),M.makeRotationY(i*PI/3+(R()-.5)*.12));
  if(!plain&&!shut)for(let i=0;i<7;i++){const a=i*TAU/6+.5,k=i===6?.02:(.2+R()*.06)*(half?.6:1),top=i===6?V(.03,.78,.02):V(Math.cos(a)*k,.62+R()*.06,Math.sin(a)*k),c=new THREE.QuadraticBezierCurve3(V(0,0,0),V(top.x*.25,.4,top.z*.25),top);
    b.add(recolour(new THREE.TubeGeometry(c,4,i===6?.014:.009,3),.2));
    const e=new THREE.SphereGeometry(1,5,4);e.scale(i===6?.028:.02,.022,i===6?.028:.075);e.rotateY(-a);e.translate(top.x,top.y,top.z);b.add(recolour(e,i===6?.2:.8))}
  return b.geo()}
/* ---------- roses, sunflowers and daisies, coloured point by point ---------- */
const sheet=(A,B,f)=>{const p=[],u=[],ix=[];for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){p.push(...f(i/A*2-1,j/B));u.push(i/A,j/B);if(i&&j){const q=j*(A+1)+i;ix.push(q-A-2,q-1,q-A-1,q-A-1,q-1,q)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
const mix=(a,b,k=1)=>{const A=new THREE.Color(a),B=new THREE.Color(b);return(c,u,v)=>c.copy(A).lerp(B,v**k)};
function rose(deep,edge){const b=new Bake(),R=rng(6);
  // count, radius, height, half-width, how far the rim rolls outward, twist
  [[2,.035,.56,2.1,0,.03],[3,.085,.57,1.5,.012,.035],[3,.14,.56,1.35,.03,.04],[5,.2,.53,.95,.05,.04],[5,.265,.48,.92,.085,.04],[6,.33,.4,.78,.13,.035],[7,.38,.29,.68,.19,.03]].forEach(([n,r,h,half,lip,tw],k)=>{for(let i=0;i<n;i++){const a=i*TAU/n+k*1.25+R()*.3,H=h*(.95+R()*.09),pt=.05*(k>3?1:0);
    b.add(sheet(6,5,(s,t)=>{const top=H*(1-.2*s**4-.04*Math.cos(s*3)),q=r*Math.min(1,.35+Math.sqrt(t)*.75)*(k<3?1-.12*t:1)+lip*t**4*(1-.3*s*s+pt*4*(1-Math.abs(s)))+s*tw,A=a+s*half*Math.min(1,.45+t*.9);return[Math.cos(A)*q,top*t-lip*.62*Math.max(0,t-.72)*3.2,Math.sin(A)*q]}),undefined,
      (c,u,v)=>{const s=Math.abs(u*2-1),f=Math.max(0,(v-.45)/.55)**1.9;c.set(deep).multiplyScalar(.42+k*.055).lerp(new THREE.Color(edge),f*(.8+k*.03)*(1-.18*s))})}});
  for(let i=0;i<5;i++){const a=i*TAU/5;b.add(sheet(2,3,(s,t)=>{const w=s*.1*(1-t)**.8,q=.05+t*.38;return[Math.cos(a)*q-Math.sin(a)*w,-.03-t*.09,Math.sin(a)*q+Math.cos(a)*w]}),undefined,'#4a7a35')}return b.geo()}
function rays(n,r0,r1,w,cols,heart,seeds){const b=new Bake(),R=rng(n);
  for(let k=0;k<2;k++)for(let i=0;i<n;i++){const a=(i+k*.5)*TAU/n+(R()-.5)*.1,L=r1*(k?.94:1)*(.93+R()*.12),up=.05+k*.1+R()*.08,W=w*(.9+R()*.2);b.add(sheet(2,5,(s,t)=>{const q=r0+(L-r0)*t,x=s*W*Math.sin(Math.PI*Math.min(1,.16+t*.84))**.7;return[Math.cos(a)*q-Math.sin(a)*x,up*Math.sin(t*2.4)-.1*t*t+Math.abs(s)*.03+k*.015,Math.sin(a)*q+Math.cos(a)*x]}),undefined,mix(cols[0],cols[1],.7))}
  const d=new THREE.SphereGeometry(r0*1.16,18,6,0,TAU,0,PI/2);d.scale(1,.42,1);b.add(d,undefined,heart[0]);
  for(let i=0;i<seeds;i++){const f=Math.sqrt((i+.5)/seeds),a=i*2.39996,g=new THREE.ConeGeometry(r0*.085,r0*.2,4,1,true);g.translate(Math.cos(a)*f*r0*1.1,r0*.49*Math.sqrt(1-f*f*.9)+.01,Math.sin(a)*f*r0*1.1);b.add(g,undefined,'#'+new THREE.Color(heart[1]).lerp(new THREE.Color(heart[2]),f**2).getHexString())}
  for(let i=0;i<10;i++){const a=i*TAU/10;b.add(sheet(2,2,(s,t)=>{const q=t*r0*1.7,x=s*r0*.32*(1-t);return[Math.cos(a)*q-Math.sin(a)*x,-.03-.02*t,Math.sin(a)*q+Math.cos(a)*x]}),undefined,'#4f7f36')}return b.geo()}
// up: colours from throat to tip, edge: rgb at the rim, rib: rgb down the middle, spots: freckles near the throat
const LILY={
  pink:{up:[[0,'#e6efc0'],[.12,'#f9d3df'],[.45,'#f58db6'],[.8,'#f7a9c8'],[1,'#fbd3e1']],edge:['255,250,250',1,.85],rib:['214,28,104',.72],vein:'190,30,100',spots:['150,8,62',150]},
  white:{up:[[0,'#cfe0a0'],[.2,'#f3f5dc'],[.5,'#fffdf7'],[1,'#fffaf3']],edge:['255,255,255',.6,.3],rib:['196,214,140',.6],vein:'150,150,110'},
  crimson:{up:[[0,'#d9c36a'],[.1,'#a80f22'],[.45,'#b10a24'],[.8,'#d01a35'],[1,'#e2445a']],edge:['240,90,110',.55,.2],rib:['84,0,14',.8],vein:'70,0,12',spots:['58,0,10',110]},
  purple:{up:[[0,'#e4e6b0'],[.14,'#d7b6ee'],[.42,'#8b3fc4'],[.8,'#a55bd8'],[1,'#d3a9ef']],edge:['240,222,252',.9,.55],rib:['74,14,128',.8],vein:'70,14,120',spots:['58,8,96',90]},
  blue:{up:[[0,'#eef3c4'],[.16,'#dbe9ff'],[.45,'#4f86ea'],[.8,'#3b6be0'],[1,'#8fb4fa']],edge:['214,230,255',.85,.45],rib:['22,42,158',.75],vein:'20,40,150'},
  orange:{up:[[0,'#c9d26a'],[.12,'#ff9a1f'],[.5,'#ff7412'],[.85,'#ff8a26'],[1,'#ffb04a']],edge:['255,186,84',.55,.25],rib:['196,60,0',.6],vein:'170,50,0',spots:['74,18,8',190]}};
const skin=name=>canvas(512,512,(x,w,h)=>{const o=LILY[name],R=rng(name.length*7+name.charCodeAt(1)),W=410,[e,e0,e1]=o.edge,k=(c,a)=>`rgba(${c},${a})`;
  let g=x.createLinearGradient(0,h,0,0);o.up.forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,W,h);
  g=x.createLinearGradient(0,0,W,0);[[0,k(e,e0)],[.13,k(e,e1)],[.34,k(e,0)],[.38,k(o.rib[0],0)],[.5,k(o.rib[0],o.rib[1])],[.62,k(o.rib[0],0)],[.66,k(e,0)],[.87,k(e,e1)],[1,k(e,e0)]].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,W,h);
  x.lineWidth=1.4;for(let i=0;i<34;i++){const a=(i/33-.5);x.strokeStyle=k(o.vein,.16);x.beginPath();x.moveTo(W/2+a*70,h);x.bezierCurveTo(W/2+a*W*1.1,h*.7,W/2+a*W*1.1,h*.3,W/2+a*50,0);x.stroke()}
  if(o.spots)for(let i=0;i<o.spots[1];i++){const y=h*(.42+R()*.5),s=(R()+R()-1)*W*.3;x.fillStyle=k(o.spots[0],.5+R()*.4);x.beginPath();x.ellipse(W/2+s,y,2.2+R()*2.4,3+R()*4,0,0,TAU);x.fill()}
  x.fillStyle='#d3e29a';x.fillRect(W,h/2,w-W,h/2);x.fillStyle='#8a3410';x.fillRect(W,0,w-W,h/2)});
/* ---------- touch: a tapped vase rocks on its foot, its flowers sway, and up to four petals come down ---------- */
const MAXB=5,PETALS=4,touch={C:{value:[]},T:{value:[]},S:{value:[]},H:{value:[]}};   // C: x, z, foot, where the stems start. T: tilt x, tilt z, lift. S: sway x, sway z, tapped x, how far along it spreads. H: half width, half depth
for(let i=0;i<MAXB;i++){touch.C.value.push(new THREE.Vector4());touch.T.value.push(V(0,0,0));touch.S.value.push(new THREE.Vector4(0,0,0,1));touch.H.value.push(new THREE.Vector2(0,0))}
function sways(m,key){const was=m.onBeforeCompile;m.onBeforeCompile=(s,g)=>{was.call(m,s,g);Object.assign(s.uniforms,{tC:touch.C,tT:touch.T,tS:touch.S,tH:touch.H});
  s.vertexShader=`uniform vec4 tC[${MAXB}];uniform vec3 tT[${MAXB}];uniform vec4 tS[${MAXB}];uniform vec2 tH[${MAXB}];\n`+s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
for(int i=0;i<${MAXB};i++){vec2 d=mvPosition.xz-tC[i].xy;if(mvPosition.y>.3&&abs(d.x)<tH[i].x&&abs(d.y)<tH[i].y){float h=mvPosition.y-tC[i].z,k=max(0.,mvPosition.y-tC[i].w),q=(mvPosition.x-tS[i].z)/tS[i].w;
mvPosition.xz+=tT[i].xy*h+tS[i].xy*k*(.5+k)*exp(-q*q);mvPosition.y+=tT[i].z-dot(tT[i].xy,d);break;}}
mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)};m.customProgramCacheKey=()=>'sway-'+key;return m}
let kit;
function shared(env){if(kit)return kit;const m=(o)=>new THREE.MeshStandardMaterial({roughness:.55,envMap:env,side:THREE.DoubleSide,...o}),lit=t=>m({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:.3});
  const leaf=(()=>{const p=[],u=[],ix=[];for(let j=0;j<=8;j++){const t=j/8,w=.13*Math.sin(PI*(.05+t*.95)**.75),y=t*.72-t*t*.34,x=t*.85;for(const s of[-1,0,1]){p.push(x,y+Math.abs(s)*w*.45,s*w);u.push(s*.5+.5,t)}if(j)for(let i=0;i<2;i++){const q=(j-1)*3+i;ix.push(q,q+3,q+1,q+1,q+3,q+4)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g})();
  const bud=new THREE.LatheGeometry([[0,0],[.05,.04],[.1,.25],[.115,.5],[.09,.8],[.04,.97],[0,1]].map(a=>new THREE.Vector2(...a)),8);
  const paint=m({vertexColors:true,roughness:.6});paint.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.3;')};
  sways(paint,'paint');const once={},make={redrose:()=>rose('#7d0214','#e01f38'),whiterose:()=>rose('#d9c08c','#fffcf3'),sunflower:()=>rays(17,.34,1,.12,['#e88a05','#ffcb1f'],['#2c1608','#54401a','#7a4312'],150),daisy:()=>rays(12,.26,1,.13,['#f3efe2','#ffffff'],['#d99a10','#f7c62c','#e8a413'],40)};
  return kit={paint,make:k=>once[k]??=make[k](),leaf,bud,blooms:[[1.55,1],[1.15,20],[2.7,33],[.42,47],[-.46,61,0,1.15]].map(a=>lily(...a)),plain:[[1.55,1,1],[1.15,20,1],[2.7,33,1],[.42,47,1],[-.46,61,1,1.15]].map(a=>lily(...a)),tone:k=>once['skin-'+k]??=sways(lit(skin(k)),'skin'),get pink(){return this.tone('pink')},get white(){return this.tone('white')},green:sways(m({vertexColors:true,roughness:.5,emissive:'#24451f',emissiveIntensity:.55}),'green'),petal:petal(.27,.5,3)}}

/* ---------- collects every flower in a room, then makes a handful of meshes ---------- */
export function decorate(r,name,{env,gilt,surface,soft,moody,calm}){
  const K=shared(env),R=rng(name==='red'?11:47),sets={},fallen=[[],[]],green=new Bake(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion();
  const quiet=m=>{m.traverse(o=>o.raycast=()=>{});return m},put=(g,m,x=0,y=0,z=0,to=r.world)=>{const q=quiet(new THREE.Mesh(g,m));q.position.set(x,y,z);to.add(q);return q};
  const lathe=(pts,n=40)=>new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)),n);
  const aim=(p,d,s)=>{Q.setFromUnitVectors(UP,d.clone().normalize());Q2.setFromAxisAngle(UP,R()*TAU);return new THREE.Matrix4().compose(p,Q.multiply(Q2),V(s,s,s))};
  const add=(tone,shape,p,d,s)=>(sets[tone+shape]??=[]).push(aim(p,d,s));
  const stage=(G,high=0)=>{const q=G(),a=.2+high*.2;return q<a?4:q<a+.32?3:0};   // 4 just starting to open, 3 half open, 0 fully open
  const bloom=(p,d,s,white=R()<.42)=>{const k=stage(R);add(white?'white':'pink',k||(R()<.35?1:0),p,k===4?d.clone().add(V(0,.5,0)):d,s)};
  const more={},grow=(k,p,d,s)=>k.endsWith('lily')?bloom(p,d,s,k==='whitelily'):(more[k]??=[]).push(aim(p,d,s*{redrose:1.35,whiterose:1.35,sunflower:1.12,daisy:.5}[k]));
  const leafCol=(c,u,v)=>c.set('#2f6a35').lerp(new THREE.Color('#79a94e'),v*.45+(Math.abs(u-.5)<.1?.3:0)),budCol=(c,u,v)=>c.set('#8fb35c').lerp(new THREE.Color('#f4b9cf'),Math.min(1,v*1.4));
  const leaf=(p,d,s)=>{const a=Math.atan2(-d.z,d.x);green.add(K.leaf,new THREE.Matrix4().compose(p,Q.setFromEuler(new THREE.Euler((R()-.5)*.5,a,Math.asin(Math.max(-1,Math.min(1,d.y)))-.45,'YZX')),V(s,s,s*(.9+R()*.4))),leafCol)};
  const bud=(p,d,s)=>green.add(K.bud,aim(p,d,s),budCol);
  const stem=(a,b,c,w=.007)=>green.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,b,c),7,w,5),undefined,'#4c7d3c');
  // a loose dome of lilies standing in a vase whose mouth is at (x,y,z)
  const bunch=(x,y,z,n,rad,tall,{size=.17,low=.12,kinds}={})=>{const o=V(x,y,z),t0=R()*TAU;
    for(let i=0;i<n;i++){const f=(i+.5)/n,e=low+(1-low)*(1-f),a=t0+i*2.39996,h=Math.sqrt(1-e*e),k=.88+R()*.2,d=V(Math.cos(a)*h,e,Math.sin(a)*h),p=V(x+d.x*rad*k,y+d.y*tall*k+.04,z+d.z*rad*k),s=size*(.85+R()*.3);
      const face=V(d.x,d.y*.75+.12,d.z);kinds?grow(kinds[i%kinds.length],p,face,s):bloom(p,face,s);stem(o.clone().addScaledVector(V(d.x,0,d.z),.03).add(V(0,-.05,0)),V(x+d.x*rad*.25,y+tall*.55*e+.05,z+d.z*rad*.25),p)
    }
    for(let i=0;i<n*1.5;i++){const a=R()*TAU,e=R()*.75-.12,q=rad*(.15+R()*.45);leaf(V(x+Math.cos(a)*q,y+tall*(.05+R()*.5),z+Math.sin(a)*q),V(Math.cos(a),e,Math.sin(a)).normalize(),(.24+R()*.14)*Math.min(1.25,rad/.36))}
    if(!kinds||kinds[0].endsWith('lily'))for(let i=0;i<n*.4;i++){const a=R()*TAU,e=.3+R()*.7,d=V(Math.cos(a)*(1-e*.6),e,Math.sin(a)*(1-e*.6)).normalize(),p=V(x+d.x*rad*1.08,y+d.y*tall*1.1+.03,z+d.z*rad*1.08);bud(p,d,.13+R()*.04);stem(o.clone(),V(x+d.x*rad*.3,y+tall*.5,z+d.z*rad*.3),p,.005)}};
  const shadow=(x,z,w,d=w,o=.6)=>{const s=put(new THREE.PlaneGeometry(w,d).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:soft,transparent:true,opacity:o,depthWrite:false}),x,.006,z,r.scene);s.renderOrder=3};
  const petals=(x,z,n,spread)=>{for(let i=0;i<n;i++){const a=R()*TAU,k=spread*(.55+R()*.6),s=.11+R()*.05;fallen[R()<.4?1:0].push(new THREE.Matrix4().compose(V(x+Math.cos(a)*k,.012,z+Math.sin(a)*k),Q.setFromEuler(new THREE.Euler(0,R()*TAU,-.75,'YXZ')),V(s,s,s)))}};
  // everything that answers a tap: body is what rocks, foot the height it stands on, stems where the flowers start
  const bunches=[],answers=(body,x,z,foot,stems,w,d,top,wide)=>{const i=bunches.length;body.name='rocks'+i;touch.C.value[i].set(x,z,foot,stems);touch.H.value[i].set(w,d);
    const hit=new THREE.Mesh(new THREE.BoxGeometry(wide?5.26:.8,top-foot,wide?.5:.8),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(x,(top+foot)/2,z);hit.userData.bunch=i;r.world.add(hit);
    bunches.push({i,x,z,wide,foot,flowers:[],down:0,duds:0,t:[0,0],tv:[0,0],s:[0,0],sv:[0,0],still:true})};
  const block=(x,z,t)=>r.segs.push([x,z,x,z,t]);
  const round=p=>new THREE.SplineCurve(p.map(a=>new THREE.Vector2(...a))).getPoints(44).map(q=>[Math.max(0,q.x),q.y]);
  const VASE=[[0,0],[.1,0],[.12,.02],[.18,.14],[.215,.28],[.2,.42],[.13,.54],[.085,.6],[.085,.66],[.12,.71],[.105,.71],[.07,.65],[.05,.6]];
  const boxStrip=(walls,y,h,d,m)=>walls.forEach(([x1,z1,x2,z2])=>{const a=Math.abs(x2-x1)>Math.abs(z2-z1);put(new THREE.BoxGeometry(a?Math.abs(x2-x1):d,h,a?d:Math.abs(z2-z1)),m,(x1+x2)/2,y,(z1+z2)/2)});

  {
    const stone=surface('tex/plaster.jpg',2,r.L,{tint:'#fffdf6'}),trim=surface('tex/plaster.jpg',3,r.L,{tint:'#fff8ea'}),dark=new THREE.MeshStandardMaterial({color:'#0f4433',roughness:.16,envMap:env,envMapIntensity:.85}),wine=new THREE.MeshStandardMaterial({color:'#5e1230',roughness:.4,envMap:env,envMapIntensity:.85}),cream=new THREE.MeshStandardMaterial({color:'#efe5d6',roughness:.2,envMap:env,envMapIntensity:.75}),bronze=gilt({color:'#b98d52',roughness:.32});
    const W=[[-7.95,-10,-7.95,13],[7.95,-10,7.95,13],[-8,-9.95,8,-9.95],[-8,12.95,8,12.95]];boxStrip(W,5.1,.2,.22,trim);boxStrip(W,4.95,.08,.12,trim);boxStrip([[1,3.78,8,3.78],[1,3.22,8,3.22]],5.1,.2,.16,trim);
    // flower bed under the title
    const bed=new THREE.Group();bed.position.set(4.5,0,4.1);r.world.add(bed);put(new THREE.BoxGeometry(5.2,.4,.42),dark,0,.2,0,bed);put(new THREE.BoxGeometry(5.26,.035,.48),bronze,0,.41,0,bed);put(new THREE.BoxGeometry(5.1,.02,.36),new THREE.MeshBasicMaterial({color:'#1a100b'}),0,.425,0,bed);answers(bed,4.5,4.1,0,.42,3.2,.8,1.95,true);
    // a loose, uneven crowd: lilies in every colour, from barely open to full bloom, with red and white roses between them
    const G=rng(2025),up=innerWidth<innerHeight?.84:1,tones=['pink','white','crimson','purple','blue','orange','redrose','whiterose'],set=[],crest=x=>.72+.2*Math.sin(x*2.3+.6)+.13*Math.sin(x*5.1+2);
    for(let i=0;i<1600&&set.length<58;i++){const x=2.05+G()*4.9,h=(.2+G()**.85*1.22)*Math.min(1,crest(x)+.12),s=.115+G()**1.6*.115+(h>.7?.02:0);
      if(set.some(q=>Math.hypot(q.x-x,q.h-h)<(q.s+s)*.8))continue;
      const by=[...set].sort((a,b)=>Math.hypot(a.x-x,a.h-h)-Math.hypot(b.x-x,b.h-h)).slice(0,3).map(q=>q.tone),pick=tones.filter(k=>!by.includes(k));set.push({x,h,s,tone:pick[G()*pick.length|0]})}
    set.forEach(({x,h,s,tone})=>{const H=h*up,front=h<.62,z=front?4.13+G()*.1:3.99+G()*.08,lean=(G()-.5)*.3,p=V(x,.42+H,z+.07),rosy=tone.endsWith('rose'),k=stage(G,h>.75?1:0),shape=k||(tone==='orange'?(G()<.7?2:0):tone==='white'?0:[0,0,1,2][G()*4|0]);
      stem(V(x+lean,.4,z),V(x+lean*.8,.42+H*.65,z),p,.006+s*.014);const to=V((G()-.5)*1.1,(G()-.35)*.75,.95);rosy?grow(tone,p,to.add(V(0,.25,0)),s*.95):add(tone,shape,p,shape===4?to.set(to.x*.8,1,.55):to,s*(shape===4?1.15:shape===3?1.1:1));
      for(let j=0,m=3+H*3|0;j<m;j++){const a=G()*TAU,k=.03+j/m*.72,l=1-k;leaf(V(x+lean*(l*l+1.6*k*l),.42+H*(1.3*k*l+k*k),z+.07*k*k),V(Math.cos(a),.25,Math.sin(a)*.7).normalize(),.16+G()*.14)}
      if(!rosy&&G()<.24){const q=V(x+(G()-.5)*.22,.42+H+.06+G()*.12,z);bud(q,V((G()-.5)*.6,1,.2),.1+G()*.06);stem(V(x+lean*.65,.42+H*.565,z+.017),V(x+lean*.35,.42+H*.85,z+.02),q,.005)}});
    for(let i=0;i<26;i++){const t=R()*TAU;leaf(V(2.05+R()*4.9,.43,4.02+R()*.16),V(Math.cos(t),.5,Math.sin(t)*.7).normalize(),.2+R()*.1)}
    r.segs.push([1.95,4.1,7.05,4.1,.24]);shadow(4.5,4.15,6.4,1.3,.7);petals(4.6,4.6,5,.5);
    // plinths
    for(const[x,z,kinds]of[[-7.35,-9.35,['redrose','redrose','whiterose']],[7.35,-9.35,['sunflower','sunflower','daisy']],[-7.4,5.4,['whiterose','redrose']],[7.35,2.6,['pinklily','whitelily','whiterose']]]){put(new THREE.BoxGeometry(.46,.92,.46),wine,x,.46,z);answers(put(lathe(round(VASE).map(([a,b])=>[a*.82,b*.82]),48),dark,x,.92,z),x,z,.92,1.5,.9,.7,2.15);bunch(x,1.49,z,kinds[0]==='sunflower'?8:10,.3,.42,{size:.165,kinds});shadow(x,z,1.15);block(x,z,.33)}
    // glass ceiling panels
    const day=moody(new THREE.MeshBasicMaterial({map:canvas(256,256,(x,w,h)=>{const g=x.createRadialGradient(128,128,20,128,128,190);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#ecdcc0');x.fillStyle=g;x.fillRect(0,0,w,h)})})),bar=new THREE.MeshBasicMaterial({color:'#4b3a2a'});
    for(const[x,z,nx,nz]of[[-1.6,6.6,5,3],[2.9,-4.9,4,4],[-4,-6.1,5,2]]){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)put(new THREE.PlaneGeometry(.95,.95).rotateX(PI/2),day,x+(i-(nx-1)/2),5.19,z+(j-(nz-1)/2));
      for(let i=0;i<=nx;i++)put(new THREE.BoxGeometry(i%nx?.05:.1,.07,nz+.1),i%nx?bar:trim,x+i-nx/2,5.165,z);for(let j=0;j<=nz;j++)put(new THREE.BoxGeometry(nx+.1,.07,j%nz?.05:.1),j%nz?bar:trim,x,5.165,z+j-nz/2)}
  }
  for(const k in sets){const s=sets[k],shape=+k.slice(-1),m=quiet(new THREE.InstancedMesh(K.blooms[shape],K.tone(k.slice(0,-1)),s.length));s.forEach((q,j)=>m.setMatrixAt(j,q));m.userData.plain=shape+1;r.world.add(m)}
  for(const k in more){const s=more[k],m=quiet(new THREE.InstancedMesh(K.make(k),K.paint,s.length));s.forEach((q,j)=>m.setMatrixAt(j,q));r.world.add(m)}
  fallen.forEach((s,i)=>{if(!s.length)return;const m=quiet(new THREE.InstancedMesh(K.petal,i?K.white:K.pink,s.length));s.forEach((q,j)=>m.setMatrixAt(j,q));r.scene.add(m);m.renderOrder=4});
  put(green.geo(),K.green);
  {
    const at=V(0,0,0),yellow=new THREE.MeshStandardMaterial({color:'#ffc21c',roughness:.6,envMap:env,side:THREE.DoubleSide}),coat={redrose:'crimson',whiterose:'white',daisy:'white'};
    for(const[all,name]of[[sets,k=>k.slice(0,-1)],[more,k=>k]])for(const k in all)for(const q of all[k]){at.setFromMatrixPosition(q);const b=bunches.find(b=>Math.abs(at.x-b.x)<(b.wide?3.2:.9)&&Math.abs(at.z-b.z)<(b.wide?.8:.7));b?.flowers.push({p:at.clone(),tone:name(k)})}
    for(const b of bunches)for(let j=0;j<PETALS;j++){const q=put(K.petal,yellow);q.name=`petal${b.i}-${j}`;q.visible=false;q.renderOrder=4}
    const copies={},both=n=>copies[n]??=r.scene.getObjectsByProperty('name',n);       // the thing itself and its reflection
    const falling=[],any=(a,b)=>a+Math.random()*(b-a);
    const drop=(b,p)=>{const near=[...b.flowers].sort((m,n)=>m.p.distanceToSquared(p)-n.p.distanceToSquared(p)).slice(0,4),f=near[Math.random()*near.length|0];if(!f)return;const j=b.down++,to=V(0,.012,0);
      if(b.wide){for(let k=0;k<12;k++){to.set(Math.max(2,Math.min(7,f.p.x+any(-.3,.3))),.012,any(4.5,4.95));if(!b.lying?.some(q=>q.distanceTo(to)<.24))break}}
      else{const a=Math.atan2(-b.z,-b.x)+(j-1.5)*.5+any(-.12,.12),k=any(.42,.62);to.set(b.x+Math.cos(a)*k,.012,b.z+Math.sin(a)*k)}
      (b.lying??=[]).push(to);const q=both(`petal${b.i}-${j}`),s=any(.12,.16);q.forEach(m=>{m.material=f.tone==='sunflower'?yellow:K.tone(coat[f.tone]||f.tone);m.scale.setScalar(s);m.visible=true});
      falling.push({q,from:f.p.clone(),to,t:calm?1:0,time:.5+f.p.y*any(.85,1.1),turn:any(0,TAU),spin:any(-2.5,2.5),ph:any(0,TAU)})};
    const place=o=>{const t=o.t,l=1-t,out=1-l*l,w=Math.sin(o.ph+t*o.time*5.5);for(const m of o.q){m.position.set(o.from.x+(o.to.x-o.from.x)*out+w*.1*l*Math.min(1,t*5),o.from.y+(o.to.y-o.from.y)*t**1.25,o.from.z+(o.to.z-o.from.z)*out);m.rotation.set(Math.cos(o.ph+t*o.time*5.5)*.7*l,o.turn+o.spin*l,-.75+w*.8*l,'YXZ')}};
    // p: where it was touched, (dx,dz): the way the finger pushes
    r.poke=(i,p,dx,dz)=>{const b=bunches[i],k=calm?.15:1,push=b.wide?.14:any(.75,1),side=any(-.45,.45);b.still=false;
      const tx=b.wide?(p.x<b.x?-1:1)*push:(dx-dz*side)*push,tz=b.wide?0:(dz+dx*side)*push;b.tv[0]+=tx*k;b.tv[1]+=tz*k;const m=Math.hypot(...b.tv),most=b.wide?.22:1.3;if(m>most)b.tv=b.tv.map(v=>v*most/m);
      b.sv[0]+=(b.wide?any(1.1,1.6)*(Math.random()<.5?-1:1):dx*.9)*k;b.sv[1]+=(b.wide?.25:dz*.9)*k;const n=Math.hypot(...b.sv);if(n>2)b.sv=b.sv.map(v=>v*2/n);
      const S=touch.S.value[i];S.z=b.wide?p.x:b.x;S.w=b.wide?.75:9;
      if(b.down<PETALS&&(b.duds||Math.random()<.6)){b.duds=0;drop(b,p)}else b.duds=1};
    r.bunches=bunches;
    r.tick.push(dt=>{
      for(const b of bunches){if(b.still)continue;let e=0;const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;
        for(let j=0;j<n;j++)for(const a of[0,1]){b.tv[a]+=(-(b.wide?260:110)*b.t[a]-(b.wide?5:2.4)*b.tv[a])*h;b.t[a]+=b.tv[a]*h;b.sv[a]+=(-52*b.s[a]-2*b.sv[a])*h;b.s[a]+=b.sv[a]*h}
        for(const a of[0,1])e+=Math.abs(b.t[a])+Math.abs(b.tv[a])*.1+Math.abs(b.s[a])+Math.abs(b.sv[a])*.1;if(e<.0008){b.still=true;b.t=[0,0];b.tv=[0,0];b.s=[0,0];b.sv=[0,0]}
        const lift=Math.hypot(...b.t)*(b.wide?2.6:.09);touch.T.value[b.i].set(b.t[0],b.t[1],lift);const S=touch.S.value[b.i];S.x=b.s[0];S.y=b.s[1];
        for(const m of both('rocks'+b.i)){m.rotation.set(b.t[1],0,-b.t[0]);m.position.y=b.foot+lift}}
      for(let j=falling.length;j--;){const o=falling[j];o.t=Math.min(1,o.t+dt/o.time);place(o);if(o.t===1)falling.splice(j,1)}});
  }
  r.plain=K.plain;
}
