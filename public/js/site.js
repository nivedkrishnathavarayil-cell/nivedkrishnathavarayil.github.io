{
const $=s=>document.querySelector(s);
/* Reduce Motion (an iPhone accessibility setting) no longer swaps the site for a still version:
   everything still plays, and only the opening's push-in and camera weave are toned down. */
const reduce=false,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOP='M14,58 C8,26 62,8 112,9 C164,10 196,28 193,54 C190,80 140,94 92,92 C40,90 6,76 9,52 C11,38 34,22 70,15';
const WIDE='M100,6 C160,4 197,22 196,50 C195,80 150,95 100,94 C46,93 4,80 4,50 C4,21 45,8 96,6 C122,5 142,8 160,13';
const SELW=`<span class="sel"><svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${WIDE}"/></svg></span>`;
const SEL=`<span class="sel"><svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${LOOP}"/></svg></span>`;
const BOX='<span class="sel"><svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2,7 C60,3 140,2 197,4 C198,35 196,70 198,97 C130,99 60,98 3,96 C1,66 3,30 1,2 C3,0 30,3 52,5"/></svg></span>';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- opening titles ----------
   An empty frame lights up, the director credit racks into focus, and a scroll, a tap or a
   few seconds of waiting pushes it into camera until a flash cuts to the reel. Sound is
   made in the browser and only plays after a tap, a key or the Sound button. */
const intro=$('#intro'),flash=$('#flash'),ghost=$('#ghost'),credit=$('#credit');
const go=()=>{document.body.classList.remove('lock');document.body.classList.add('go');try{history.scrollRestoration='auto'}catch(e){}};
let AC=null,soundOn=false,proj=null;
const unlock=()=>{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();const b=AC.createBuffer(1,1,22050),s0=AC.createBufferSource();s0.buffer=b;s0.connect(AC.destination);s0.start(0);soundOn=true}catch(e){soundOn=false}};
const noise=sec=>{const n=Math.floor(AC.sampleRate*sec),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return b};
const bus=()=>{if(!AC.__out){const c=AC.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=6;const g=AC.createGain();g.gain.value=.8;c.connect(g).connect(AC.destination);AC.__out=c}return AC.__out};
function projector(){if(!soundOn||proj)return;const t=AC.currentTime;
  const src=AC.createBufferSource();src.buffer=noise(1);src.loop=true;
  const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2200;bp.Q.value=.9;
  const amp=AC.createGain();amp.gain.value=.5;const lfo=AC.createOscillator();lfo.type='square';lfo.frequency.value=24;const lg=AC.createGain();lg.gain.value=.5;lfo.connect(lg).connect(amp.gain);
  const hum=AC.createOscillator();hum.frequency.value=58;const hg=AC.createGain();hg.gain.value=.25;hum.connect(hg);
  const out=AC.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(.055,t+.3);
  src.connect(bp).connect(amp).connect(out);hg.connect(out);out.connect(bus());src.start(t);lfo.start(t);hum.start(t);proj={out,stop:[src,lfo,hum]}}
function stopProj(){if(!proj)return;const t=AC.currentTime;proj.out.gain.cancelScheduledValues(t);proj.out.gain.setValueAtTime(proj.out.gain.value,t);proj.out.gain.linearRampToValueAtTime(0,t+.2);proj.stop.forEach(n=>n.stop(t+.25));proj=null}
function whine(d){if(!soundOn)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='sine';
  o.frequency.setValueAtTime(1300,t);o.frequency.exponentialRampToValueAtTime(7600,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.028,t+d*.85);g.gain.exponentialRampToValueAtTime(.0001,t+d+.06);
  o.connect(g).connect(bus());o.start(t);o.stop(t+d+.1)}
function pop(){if(!soundOn)return;const t=AC.currentTime;
  const n=AC.createBufferSource();n.buffer=noise(.4);const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=1100;
  const g=AC.createGain();g.gain.setValueAtTime(.42,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);n.connect(hp).connect(g).connect(bus());n.start(t);
  const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(40,t+.2);
  og.gain.setValueAtTime(.5,t);og.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(og).connect(bus());o.start(t);o.stop(t+.26);
  const c=AC.createOscillator(),cg=AC.createGain();c.type='square';c.frequency.value=2600;cg.gain.setValueAtTime(.08,t);cg.gain.exponentialRampToValueAtTime(.001,t+.012);c.connect(cg).connect(bus());c.start(t);c.stop(t+.02)}

let introRun=null,introHold=false;
/* hold the reel on its first frame while the titles play (it has already started loading), so the cut needs no seek */
const holdReel=()=>{const cv=$('#cine');if(!cv)return;introHold=true;
  const h=()=>{if(introHold&&!cv.paused){cv.pause();try{if(cv.currentTime>0)cv.currentTime=0}catch(e){}}};
  cv.addEventListener('playing',h);h()};
function runIntro(){
  if(introRun)return;
  holdReel();
  try{sessionStorage.setItem('nkt-open','1')}catch(e){}
  document.body.classList.add('lock');document.body.classList.remove('go');
  intro.className='intro';intro.hidden=false;
  const by=credit.querySelector('.by'),nmL=credit.querySelector('.nm'),snd=$('#snd');
  by.style.cssText=nmL.style.cssText=credit.style.cssText='';
  const T=[],at=(ms,f)=>T.push(setTimeout(f,ms));
  let P=0,target=0,rolling=false,fired=false,rollT=0,rollFrom=0,rollDur=0,t0=0,lastW=0,raf=0,autoAt=0,ty=0,tb=0,lastF=0;
  const z=()=>{const creep=Math.min(1,(performance.now()-t0)/3400)*.06;return (creep+P)*(calm?70:290)};
  /* the push into camera is a plain scale (what an 820px perspective would show), so the phone's
     graphics chip moves a picture it already has: no 3D scene, no blur re-drawn on every frame */
  const PER=820;
  const paint=now=>{const Z=z();
    nmL.style.transform=`scale(${(PER/(PER-Z)).toFixed(4)})`;
    by.style.transform=`scale(${(PER/(PER-Z*.62)).toFixed(4)}) translateY(${(-P*26).toFixed(2)}px)`;
    by.style.opacity=Math.max(0,1-P*1.6).toFixed(3);
    if(!calm&&now-lastW>41){lastW=now;credit.style.transform=`translate(${((Math.random()-.5)*.9).toFixed(2)}px,${((Math.random()-.5)*.7).toFixed(2)}px)`}};
  const loop=now=>{
    if(rolling){const k=Math.min(1,(now-rollT)/rollDur);P=rollFrom+(1-rollFrom)*k*k*k;paint(now);if(k>=1){fire();return}}
    else{const dt=lastF?Math.min(64,now-lastF):16.7;P+=(target-P)*(1-Math.pow(.84,dt/16.7));paint(now);if(P>.5)roll();else if(now>=autoAt&&(reelReady()||now>=autoAt+2200))roll()}
    lastF=now;raf=requestAnimationFrame(loop)};
  const roll=()=>{if(reduce){end();return}if(rolling||fired)return;rolling=true;intro.classList.add('rolling');rollFrom=P;rollT=performance.now();rollDur=180+520*(1-P);whine(rollDur/1000)};
  const cleanup=()=>{T.forEach(clearTimeout);cancelAnimationFrame(raf);removeEventListener('keydown',onKey);introRun=null};
  const fire=()=>{if(fired)return;fired=true;cleanup();stopProj();pop();
    ghost.innerHTML=`<div class="cam"><div class="credit">${credit.innerHTML}</div></div>`;
    ghost.querySelector('.nm').style.transform=nmL.style.transform;
    flash.className='flash on';intro.hidden=true;if(!location.hash)scrollTo({top:0,left:0,behavior:'instant'});go();
    introHold=false;const cv=$('#cine');if(cv){try{if(cv.currentTime>.3)cv.currentTime=0;cv.play().catch(()=>{})}catch(e){}}
    requestAnimationFrame(()=>requestAnimationFrame(()=>{flash.classList.add('pop');ghost.classList.add('on')}));
    setTimeout(()=>{flash.className='flash';ghost.className='ghost';ghost.innerHTML=''},2200)};
  const end=()=>{if(fired)return;fired=true;cleanup();stopProj();introHold=false;{const cv=$('#cine');if(cv)cv.play().catch(()=>{})}intro.classList.add('out');if(!location.hash)scrollTo({top:0,left:0,behavior:'instant'});go();setTimeout(()=>{intro.hidden=true;intro.classList.remove('out')},650)};
  const reelReady=()=>{const v=$('#cine');return !v||v.readyState>=3};
  const tapRoll=()=>{if(rolling||fired)return;unlock();if(soundOn){projector();autoAt=Infinity;at(900,roll)}else roll()};
  const onKey=e=>{if(e.key==='Escape'){end();return}
    if(['Enter',' ','ArrowDown','PageDown'].includes(e.key)&&e.target.tagName!=='BUTTON'){e.preventDefault();tapRoll()}};
  addEventListener('keydown',onKey);
  intro.onwheel=e=>{e.preventDefault();if(rolling)return;target=Math.max(0,Math.min(.62,target+e.deltaY*.0016));autoAt=Math.max(autoAt,performance.now()+700)};
  intro.ontouchstart=e=>{ty=e.touches[0].clientY;tb=target};
  intro.ontouchmove=e=>{e.preventDefault();if(rolling)return;target=Math.max(0,Math.min(.62,tb+(ty-e.touches[0].clientY)*.003));autoAt=Math.max(autoAt,performance.now()+700)};
  intro.onclick=e=>{if(e.target.closest('button'))return;tapRoll()};
  snd.onclick=e=>{e.stopPropagation();if(soundOn&&proj){stopProj();soundOn=false;snd.setAttribute('aria-pressed','false');snd.lastChild.textContent='Sound on';return}
    unlock();if(!soundOn)return;snd.setAttribute('aria-pressed','true');snd.lastChild.textContent='Sound off';projector();autoAt=Math.max(autoAt,performance.now()+1400)};
  if(matchMedia('(hover: none)').matches){const h=$('#hint');h.lastChild.textContent='Tap for sound, or swipe up to start'}
  if(reduce){intro.classList.add('calm','s1','s2','s3');$('#hint').hidden=true;at(2400,end);introRun=1;return}
  const start=()=>{t0=performance.now();autoAt=t0+3200;
    requestAnimationFrame(()=>intro.classList.add('lamp'));
    at(420,()=>intro.classList.add('s1'));at(820,()=>intro.classList.add('s2'));at(1700,()=>intro.classList.add('s3'));
    raf=requestAnimationFrame(loop)};
  introRun=1;
  const fontsIn=()=>{try{return Promise.race([document.fonts.load('800 60px Anybody'),new Promise(r=>setTimeout(r,1200))])}catch(e){return Promise.resolve()}};
  const begin=()=>fontsIn().then(start);
  if(document.hidden){const v=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',v);begin()}};document.addEventListener('visibilitychange',v)}else begin();
}
let seen=false;try{const nav=performance.getEntriesByType('navigation')[0];const inside=document.referrer&&new URL(document.referrer).origin===location.origin;seen=(nav&&nav.type==='back_forward')||(!!inside&&!(nav&&nav.type==='reload'))}catch(e){}
/* a fresh visit or a reload always starts at the first frame, not wherever the last visit stopped */
const toTop=()=>{if(!location.hash){try{history.scrollRestoration='manual'}catch(e){}scrollTo({top:0,left:0,behavior:'instant'})}};
/* people arriving from Google or LinkedIn came for the answer: skip the opening titles for them (add ?opening to see it anyway) */
let fromGL=false;try{const r=document.referrer||'';fromGL=/^https?:\/\/([a-z0-9-]+\.)*(google\.[a-z.]+|linkedin\.com|lnkd\.in)(\/|$)/i.test(r)||/^android-app:\/\/(com\.google\.android\.googlequicksearchbox|com\.linkedin\.android)/i.test(r)||/LinkedInApp/i.test(navigator.userAgent)||/[?&]utm_source=(google|linkedin)\b/i.test(location.search)}catch(e){}
if((seen||fromGL)&&!/[?&]opening\b/.test(location.search))go();else{toTop();runIntro()}
window.replayOpening=()=>{scrollTo({top:0,behavior:'instant'});const n=$('#name');if(n){delete n.dataset.s;n.style.animation='';n.style.opacity='';n.style.fontStretch=''}soundOn=false;const s=$('#snd');s.setAttribute('aria-pressed','false');s.lastChild.textContent='Sound on';setTimeout(runIntro,60)};

/* ---------- ledgers: rendered in the HTML so search engines read them ---------- */

/* a brand on the wall opens its row in the client work */
const openRow=(hash,smooth)=>{const el=hash&&hash.length>1&&document.getElementById(hash.slice(1));if(!el)return false;if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({behavior:smooth?'smooth':'auto',block:'start'});el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),2200);return true};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#c-"]');if(a&&openRow(a.getAttribute('href'),true)){e.preventDefault();history.replaceState(null,'',a.getAttribute('href'))}});
if(/^#c-/.test(location.hash))requestAnimationFrame(()=>openRow(location.hash,false));
/* iOS only shows pressed states once a touch listener exists */
document.addEventListener('touchstart',()=>{},{passive:true});


/* ---------- quotes (slides are in the HTML) ---------- */
{
const st=$('#qstage'),tabs=$('#qtabs');let qi=0,timer=null,paused=false;
const S=[...st.querySelectorAll('.qslide')],T=[...tabs.querySelectorAll('.qn')],QN=S.length;
const qc=$('#qcount');
/* On phones the names are a sideways row: keep the active one in view, without moving the page */
const follow=()=>{if(tabs.scrollWidth<=tabs.clientWidth+1)return;const r=T[qi].getBoundingClientRect(),lr=tabs.getBoundingClientRect();tabs.scrollTo({left:tabs.scrollLeft+(r.left-lr.left)-(lr.width-r.width)/2,behavior:reduce?'auto':'smooth'})};
/* dir 1 = forward (new quote comes in from the right), -1 = back; user = a person asked for it */
const show=(i,dir,user)=>{const n=(i+QN)%QN;if(n===qi){restart();return}
  st.style.setProperty('--dx',dir<0?-1:1);
  S.forEach((s,k)=>{if(k!==qi&&k!==n)s.classList.remove('gone')});
  const nx=S[n];nx.style.transition='none';nx.classList.remove('gone');getComputedStyle(nx).transform;nx.style.transition='';
  S[qi].classList.remove('on');S[qi].classList.add('gone');nx.classList.add('on');
  T[qi].setAttribute('aria-selected','false');T[n].setAttribute('aria-selected','true');
  qi=n;st.setAttribute('aria-live',user?'polite':'off');qc.textContent=(qi+1)+' of '+QN;follow();restart()};
const restart=()=>{clearTimeout(timer);tabs.classList.remove('run');void tabs.offsetWidth;if(reduce||paused)return;tabs.classList.add('run');timer=setTimeout(()=>show(qi+1,1,false),7000)};
tabs.addEventListener('click',e=>{const b=e.target.closest('.qn');if(b){const n=+b.dataset.i;show(n,n>qi?1:-1,true)}});
$('#qprev').addEventListener('click',()=>show(qi-1,-1,true));$('#qnext').addEventListener('click',()=>show(qi+1,1,true));
/* swipe the quote sideways on a phone; vertical scrolling is left alone */
let sx=0,sy=0,sw=false;
st.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;sw=true},{passive:true});
st.addEventListener('touchend',e=>{if(!sw)return;sw=false;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3)show(qi+(dx<0?1:-1),dx<0?1:-1,true)},{passive:true});
st.addEventListener('touchcancel',()=>{sw=false},{passive:true});
const box=$('#words');['mouseenter','focusin'].forEach(ev=>box.addEventListener(ev,()=>{paused=true;clearTimeout(timer);tabs.classList.remove('run')}));
['mouseleave','focusout'].forEach(ev=>box.addEventListener(ev,()=>{paused=false;restart()}));
qc.textContent='1 of '+QN;
const qio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)restart();else{clearTimeout(timer);tabs.classList.remove('run')}}),{threshold:.3});qio.observe(box);
}

/* ---------- end credits ---------- */
const ewm=$('#endwm');
function fitEnd(){ewm.style.fontSize='100px';ewm.style.display='inline-block';const w=ewm.getBoundingClientRect().width;ewm.style.display='';ewm.style.fontSize=Math.min(100*ewm.clientWidth*.92/w,300)+'px'}
let endRW=innerWidth;
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(fitEnd);addEventListener('resize',()=>{if(innerWidth!==endRW){endRW=innerWidth;fitEnd()}});
$('#again').addEventListener('click',()=>window.replayOpening());

/* ---------- menu ---------- */
/* the menu sheet lives in motion.js, shared by every page */

/* ---------- reel credits: the reel names what's playing ---------- */
const CUES=[[0,"Face Value","Streaming on Canvas. A makeup artist's road to New York Fashion Week. Directed by Nivedkrishna Thavarayil."],
[7.833,"Taser Fight Club","Streaming on Canvas. A thriller shot inside a real fight night in Baltimore. Directed by Nivedkrishna Thavarayil."],
[13.125,"Dear NYC","Streaming on Canvas. A five-episode New York romance with Ruhani Sharma. Written and directed by Nivedkrishna Thavarayil."],
[19,"Red Flags","Streaming on Canvas. A short-form series on love and lies in New York, starring creator Robert Maxwell. Directed by Nivedkrishna Thavarayil."],
[22.5,"Demo Day","Ten episodes shot at Harvard in four days. Directed by Nivedkrishna Thavarayil."],
[28.667,"Chicks in Finance","Money, explained by the women who know it. Directed by Nivedkrishna Thavarayil."]];
const cine=$('#cine');let cueI=-1;
cine.addEventListener('timeupdate',()=>{const t=cine.currentTime;let i=0;CUES.forEach((c,k)=>{if(t>=c[0])i=k});if(i!==cueI){cueI=i;$('#nowt').textContent=CUES[i][1];$('#capt').textContent=CUES[i][1];$('#capc').lastChild.textContent=CUES[i][2];fcSync()}});
/* the phone cut on the right has its own order of shows; the caption inside the phone follows whichever film is showing */
const FCUES=[[0,"Face Value"],[1.75,"Taser Fight Club"],[3.375,"Dear NYC"],[5.333,"Red Flags"],[7.5,"Demo Day"],[8.5,"Chicks in Finance"],[11.5,null]];
const fcap=$('#fcap'),fcapt=$('#fcapt');let fvOn=false,fcName='';
function fcSync(){if(!fcap)return;let n;if(fvOn){const t=$('#feedv').currentTime;n=null;FCUES.forEach(c=>{if(t>=c[0])n=c[1]})}else n=CUES[Math.max(cueI,0)][1];
  if(n!==fcName){fcName=n;if(n)fcapt.textContent=n;fcap.classList.toggle('off',!n)}}
$('#feedv').addEventListener('timeupdate',()=>{if(fvOn)fcSync()});
/* only decode the hero films while they're on screen, so the rest of the page scrolls smoothly */
let stageOn=true,feedWant=false;const fv=$('#feedv');
const syncFeed=()=>{if(stageOn&&feedWant){if(!fv.getAttribute('src')&&fv.dataset.src){fv.poster=fv.dataset.poster;fv.src=fv.dataset.src}if(fv.paused)fv.play().catch(()=>{})}else if(!fv.paused)fv.pause()};
new IntersectionObserver(es=>es.forEach(e=>{stageOn=e.isIntersecting;if(stageOn){if(!introHold)cine.play().catch(()=>{})}else cine.pause();syncFeed()})).observe($('#stage'));
fv.pause();

/* ---------- hero reframe ----------
   The frame never changes size while you scroll. It is cropped with a clip-path and the films
   inside are moved and scaled with transforms, so a scroll only moves layers the graphics chip
   already holds. (Changing width and height every frame made phones re-lay out the page and
   re-scale the playing video on every frame, which is what made the shrink stutter.) */
const stage=$('#stage'),frame=$('#frame'),hd=$('#hd');
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const L=(a,b,t)=>a+(b-a)*t;
const LR=(a,b,t)=>({x:L(a.x,b.x,t),y:L(a.y,b.y,t),w:L(a.w,b.w,t),h:L(a.h,b.h,t)});
const cover=(w,h,a)=>Math.max(w,h*a);
const f2=n=>Math.round(n*100)/100;
let ticking=false,lastP=-1,force=true;
const E={pin:$('#pin'),hc:$('#hcopy'),nowc:$('#nowc'),fc:$('#fcap'),shade:$('#shade'),cc:$('#capc'),r1:$('#rt1'),r2:$('#rt2'),tbl:$('#tbl'),fv:$('#feedv'),tw:$('#two'),sh:$('#fshadow')};
/* each film with its shape (width / height); read from the file once it loads */
const FILMS=[[cine,1280/536],[fv,9/16]];
let G=null,DKY=[];
/* everything that only changes when the page changes size is worked out here, never while scrolling */
const measure=()=>{
  const W=frame.clientWidth||innerWidth,Hh=E.pin.clientHeight,mob=innerWidth<760;
  const sb=stage.getBoundingClientRect();
  const A={x:0,y:0,w:W,h:Hh};
  const cw=mob?W*.94:Math.min(W*.84,1500),C={w:cw,h:cw/2.39};C.x=(W-C.w)/2;C.y=mob?Hh*.38:(Hh-C.h)/2-Hh*.03;
  /* the phone never runs off a tall, narrow screen (an iPad held upright) */
  const bh=Math.min(Hh*.76,700,W*.42*16/9),B={h:bh,w:bh*9/16};B.x=Math.min(Math.max(W*.6,W-B.w-W*.12),W-B.w-16);B.y=(Hh-B.h)/2+10;
  /* each film sits at its own shape, centred and filling the full frame; scrolling only scales it */
  const V=FILMS.map(([v,a0])=>{const a=v.videoWidth&&v.videoHeight?v.videoWidth/v.videoHeight:a0;
    const w0=cover(W+2,Hh+2,a),h0=w0/a;const s=v.style;s.left=f2((W-w0)/2)+'px';s.top=f2((Hh-h0)/2)+'px';s.width=f2(w0)+'px';s.height=f2(h0)+'px';s.right=s.bottom='auto';
    return [v,w0,a]});
  E.cc.style.left=f2(C.x)+'px';E.cc.style.top=f2(C.y+C.h+16)+'px';
  E.r1.style.left=f2(C.x+12)+'px';E.r1.style.top=f2(C.y+12)+'px';
  if(!mob){E.r2.style.left=f2(B.x+12)+'px';E.r2.style.top=f2(B.y+12)+'px';
    const tw=E.tw.style;tw.left='max(5vw,24px)';tw.top='50%';tw.width=f2(Math.min(B.x-W*.1,560))+'px';tw.transform='translateY(-50%)';
    if(E.sh){const s=E.sh.style;s.left=f2(B.x)+'px';s.top=f2(B.y)+'px';s.width=f2(B.w)+'px';s.height=f2(B.h)+'px'}}
  if(E.fc&&!mob)E.fc.style.maxWidth=f2(B.w-32)+'px';
  /* "Now playing" sits just under the header, measured, so it never meets the logo or the buttons on any phone */
  const hb=hd.getBoundingClientRect().bottom;
  if(mob){E.r1.style.left=f2(C.x+C.w-12)+'px';E.r1.style.transform='translateX(-100%)'}else E.r1.style.transform='';
  G={W,Hh,mob,A,C,B,V,top:sb.top+scrollY,h:stage.offsetHeight,pad:Math.max(W*.04,16),ny:mob?hb+12:Math.max(84,hb+20)};
  DKY=DK.map(el=>{const b=el.getBoundingClientRect();return [b.top+scrollY,b.bottom+scrollY]});force=true};
const place=(R,rad)=>{const {W,Hh}=G;
  frame.style.clipPath=`inset(${f2(R.y)}px ${f2(W-R.x-R.w)}px ${f2(Hh-R.y-R.h)}px ${f2(R.x)}px round ${f2(rad)}px)`;
  const cx=f2(R.x+R.w/2-W/2),cy=f2(R.y+R.h/2-Hh/2);
  G.V.forEach(([v,w0,a])=>{v.style.transform=`translate3d(${cx}px,${cy}px,0) scale(${(cover(R.w+2,R.h+2,a)/w0).toFixed(4)})`});
  /* "Now playing" rides the frame's top corner (never under the header); the phone caption rides its bottom */
  /* phone: under the logo, in line with it and the name; laptop: top right, opposite the name */
  E.nowc.style.transform=G.mob?`translate3d(${f2(R.x+G.pad)}px,${f2(Math.max(R.y+G.pad,G.ny))}px,0)`:`translate3d(${f2(R.x+R.w-G.pad)}px,${f2(Math.max(R.y+G.pad,G.ny))}px,0) translateX(-100%)`;
  if(E.fc&&!G.mob)E.fc.style.transform=`translate3d(${f2(R.x+18)}px,${f2(R.y+R.h-18)}px,0) translateY(-100%)`};
function upd(){ticking=false;if(!G)return;
  const {W,Hh,mob,A,C,B}=G,y=scrollY;
  const tot=G.h-Hh,p=reduce||tot<=0?0:cl((y-G.top)/tot);
  const past=G.top+G.h-y<70;hd.classList.toggle('ink',past||(p>.7&&!mob));hd.classList.toggle('pill',past);
  const yy=y+34;hd.classList.toggle('ondark',past&&DKY.some(d=>d[0]<=yy&&d[1]>=yy));
  if(p===lastP&&!force)return;lastP=p;force=false;
  E.hc.classList.toggle('still',p>.005);
  if(mob){
    place(LR(A,C,ease(cl(p/.6))),L(0,10,ss(.35,.6,p)));
    const k=cl(p/.22);E.hc.style.opacity=1-k;E.hc.style.transform=`translate3d(0,${f2(-k*30)}px,0)`;E.hc.style.visibility=k>=1?'hidden':'visible';
    const co=ss(.42,.56,p);E.nowc.style.opacity=(.9*(1-co)).toFixed(3);E.shade.style.opacity=1-ss(.05,.3,p);
    E.cc.style.opacity=co;E.r1.style.opacity=co;
    E.r2.style.opacity=0;E.tbl.style.opacity=0;E.fv.style.opacity=0;E.tw.style.opacity=0;E.tw.style.pointerEvents='none';
    if(feedWant){feedWant=false;syncFeed()}
    return}
  let R;
  if(p<.33)R=LR(A,C,ease(p/.33));
  else if(p<.48)R=C;
  else R=LR(C,B,ease(cl((p-.48)/.4)));
  place(R,L(0,26,ss(.5,.9,p)));
  /* the drop shadow waits where the phone lands, and fades up as the frame arrives */
  if(E.sh)E.sh.style.opacity=ss(.74,.9,p);
  const k=cl(p/.16);E.hc.style.opacity=1-k;E.hc.style.transform=`translate3d(0,${f2(-k*40)}px,0)`;E.hc.style.visibility=k>=1?'hidden':'visible';
  E.nowc.style.opacity=(.9*(1-ss(.27,.35,p))).toFixed(3);
  E.shade.style.opacity=1-ss(.06,.28,p);
  const co=ss(.27,.35,p)*(1-ss(.5,.58,p));E.cc.style.opacity=co;E.r1.style.opacity=co;
  E.r2.style.opacity=ss(.82,.92,p);
  E.tbl.style.opacity=ss(.55,.8,p);
  E.fv.style.opacity=ss(.62,.82,p);{const w=p>.5;if(w!==feedWant){feedWant=w;syncFeed()}}
  if(E.fc){E.fc.style.opacity=ss(.55,.65,p).toFixed(3);const on=p>.72;if(on!==fvOn){fvOn=on;fcSync()}}
  E.tw.style.opacity=ss(.8,.93,p);E.tw.style.pointerEvents=p>.85?'auto':'none';
}
const nm=$('#name');const DK=[...document.querySelectorAll('.dark')];
function fitT(){document.querySelectorAll('.card .ttl').forEach(el=>{el.style.fontSize='';let f=parseFloat(getComputedStyle(el).fontSize),n=0;while(el.scrollWidth>el.clientWidth+1&&n<30){f*=.94;el.style.fontSize=f+'px';n++}})}
function fit(){fitT();const an=nm.style.animation,st=nm.style.fontStretch;nm.style.animation='none';nm.style.fontSize='100px';nm.style.fontStretch=innerWidth<760?'112%':'140%';const w=Math.max(...[...nm.children].map(c=>c.getBoundingClientRect().width));const avail=$('#hcopy').clientWidth*(innerWidth<760?.98:.9);nm.style.fontSize=Math.min(100*avail/w,190)+'px';nm.style.fontStretch=st;nm.style.animation=an}
const req=()=>{if(!ticking){ticking=true;requestAnimationFrame(upd)}};
const remeasure=()=>{measure();req()};
let fitRW=innerWidth;
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(()=>{fit();remeasure()});
/* a phone's address bar only changes the height: re-fit the big type only when the width changes */
addEventListener('resize',()=>{if(innerWidth!==fitRW){fitRW=innerWidth;fit()}remeasure()});
FILMS.forEach(([v])=>v.addEventListener('loadedmetadata',remeasure));
if(window.ResizeObserver)new ResizeObserver(remeasure).observe(document.body);addEventListener('load',remeasure);
addEventListener('scroll',req,{passive:true});measure();upd();
}/* how far down the home page people get: one GoatCounter event per section per visit (no cookies), to decide what belongs higher up */
(()=>{if(!('IntersectionObserver' in window))return;const S=[['work','What I do'],['cases','Case studies'],['clients','Client work'],['brands','Brand logos'],['series','Series'],['contact','Contact']];const sent=new Set();
const send=(id,t,n=0)=>{const g=window.goatcounter;if(g&&g.count){g.count({path:'reach-'+id,title:'Reached: '+t,event:true})}else if(n<10)setTimeout(()=>send(id,t,n+1),1500)};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const id=e.target.id;if(sent.has(id))return;sent.add(id);io.unobserve(e.target);const x=S.find(s=>s[0]===id);send(id,x?x[1]:id)}),{threshold:.25});
S.forEach(([id])=>{const el=document.getElementById(id);if(el)io.observe(el)})})();
