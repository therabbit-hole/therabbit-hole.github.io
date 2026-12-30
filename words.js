// Names and descriptions: the wall labels in the museum, the caption, the shop. Also the headphones that read them out.
// WORDS is what everybody sees. What the owner types is stored with the page and laid on top, the same way as the layout.
// To publish typed words: copy them in here as  15:{name:'...',text:'...'}   and the About me text as  99:{text:'...'}
const WORDS={99:{text:'Guida Elisa Geraldo, amazing artist.\nEst. 2002'}};
const ABOUT={n:99,name:'About me',text:''},item=n=>+n===ABOUT.n?ABOUT:P[n-1];   // the text on the back wall, beside the exit
const WSAVE='rabbithole-words',plain=P.map(p=>p.text);let words={};
function tidy(o){const out={};for(const p of[...P,ABOUT]){const v=o?.[p.n];if(v&&typeof v==='object')out[p.n]={name:String(v.name??'').slice(0,80),text:String(v.text??'').slice(0,p===ABOUT?1500:600)}}return out}
function putWords(p,el){el.textContent=p.text;if(p.name){const b=document.createElement('b');b.textContent=p.name;el.prepend(b)}}
function reword(){
  ABOUT.text=(words[ABOUT.n]?.text||'').trim();
  P.forEach((p,i)=>{const w=words[p.n];p.name=(w?.name||'').trim();p.text=w?w.text.trim():plain[i];const say=[p.name,p.text].filter(Boolean).join('. ');
    shelf.children[i].setAttribute('aria-label',`Hang painting ${p.n}: ${say}`);const o=[...ask.querySelector('select').options].find(o=>+o.value===p.n);if(o)o.text=`No. ${p.n}: ${p.name||p.text}`});
  wv.querySelectorAll('button').forEach(b=>{const n=+b.dataset.n;if(n)b.setAttribute('aria-label',`Painting ${n}: ${P[n-1].name||P[n-1].text}`)});
  putWords(P[cur-1],$('#info p'));img.alt=P[cur-1].text;dispatchEvent(new Event('words'))}
words=tidy(WORDS);try{const s=localStorage.getItem(WSAVE);if(s&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname))words=tidy({...WORDS,...JSON.parse(s)})}catch{}
reword();

/* ---------- the box to type into, only for the owner ---------- */
const Words={mine:false,open(){}};window.Words=Words;
{ const d=document.createElement('dialog');d.className='sheet';d.id='words';d.setAttribute('aria-labelledby','wordsh');
  d.innerHTML='<h2 id="wordsh">Name and description</h2><form method="dialog"><label>What are you writing about?<select name="n"></select></label><label>Name<input name="name" maxlength="80" autocomplete="off" placeholder="What is it called?"></label><label>Description<textarea name="text" rows="7" maxlength="600" placeholder="The story, the materials, the size, the year"></textarea></label><p class="note" role="status"></p><button class="main" type="submit">Done</button></form>';
  document.body.append(d);const f=d.querySelector('form').elements,note=d.querySelector('.note');let doc=null,timer,busy=false,again=false;
  P.forEach(p=>f.n.add(new Option('No. '+p.n,p.n)));
  f.n.add(new Option('About me',ABOUT.n));
  const fill=()=>{const p=item(f.n.value),me=p===ABOUT;f.name.parentNode.hidden=me;d.querySelector('h2').textContent=me?'About me':'Name and description';f.text.maxLength=me?1500:600;f.text.rows=me?12:7;f.text.placeholder=me?'Who you are, where you are from, why you paint':'The story, the materials, the size, the year';f.name.value=words[p.n]?words[p.n].name:'';f.text.value=words[p.n]?words[p.n].text:p.text};
  const idle=()=>note.textContent=doc?'Saves by itself as you type.':'Saves by itself as you type, on this device only.';
  Words.open=n=>{Guide.stop();f.n.value=n;fill();idle();d.showModal();(+n===ABOUT.n?f.text:f.name).focus()};
  f.n.onchange=()=>{fill();idle()};
  async function send(){if(busy){again=true;return}busy=true;try{await doc.set({json:JSON.stringify(words)});note.textContent='Saved.'}catch(e){console.warn(e);note.textContent='Not saved. Check your connection, then type again.'}busy=false;if(again){again=false;send()}}
  d.addEventListener('input',e=>{if(e.target===f.n)return;words[f.n.value]={name:f.name.value,text:f.text.value};words=tidy(words);reword();try{localStorage.setItem(WSAVE,JSON.stringify(words))}catch{}
    if(!doc){note.textContent='Saved on this device only.';return}note.textContent='Saving';clearTimeout(timer);timer=setTimeout(send,600)});
  const mine=()=>{Words.mine=true;dispatchEvent(new Event('words'))};
  (async()=>{
    if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))mine();if(!window.claude?.use)return;
    const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]).catch(()=>[]);const own=(await user?.isOwner())??false;let read=false;
    if(db)try{const q=db.doc('layout/words'),s=await q.get();if(s.exists){words=tidy({...WORDS,...JSON.parse(s.data().json)});reword()}read=!s.metadata?.fromCache;if(read&&own)doc=q}catch(e){console.warn('Words not loaded',e)}
    if(own)mine()})()}

/* ---------- headphones: the browser's own voice reads the label while the music steps back ---------- */
const Guide=(()=>{
  const can='speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;let on=0,turn=0,mute=false;
  const tell=()=>{Tune.hush(!!on);dispatchEvent(new Event('guide'))};
  const stop=()=>{if(!on)return;on=0;turn++;speechSynthesis.cancel();tell()};
  function play(n){
    if(!can)return;stop();let spoke=false;const p=item(n),me=++turn,parts=[(p.name||'Painting number '+n)+'.',...(p.text.match(/[^.!?]+[.!?]*/g)||[])].map(s=>s.trim()).filter(Boolean);   // sentence by sentence, long ones get cut off in some browsers
    const voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)),best=v=>/natural|premium|enhanced/i.test(v.name),voice=voices.find(v=>best(v)&&/GB|IE/.test(v.lang))||voices.find(best)||voices.find(v=>v.lang==='en-GB')||voices[0];
    on=n;tell();speechSynthesis.cancel();
    parts.forEach((s,i)=>{const u=new SpeechSynthesisUtterance(s);u.lang=voice?.lang||'en-GB';if(voice)u.voice=voice;u.rate=.94;u.onstart=()=>{spoke=true;mute=false};const end=()=>{if(me===turn){on=0;mute=!spoke;tell()}};if(i===parts.length-1)u.onend=end;u.onerror=end;speechSynthesis.speak(u)})}
  if(can){speechSynthesis.getVoices();addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})}
  return{can,stop,toggle:n=>on===n?stop():play(n),get on(){return on},get mute(){return mute}}})();
window.Guide=Guide;
