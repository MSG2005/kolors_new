import { gsap, ScrollTrigger } from '../motion';

export function mountWellnessMotion(root, onLayoutChange){
'use strict';
const stage=root.querySelector('.klw-stage'),pin=root.querySelector('.klw-pin'),strip=root.querySelector('.klw-strip'),viewport=root.querySelector('.klw-viewport');
const cards=[...strip.querySelectorAll('.klw-value')],fill=root.querySelector('.klw-fill'),count=root.querySelector('.klw-count'),prev=root.querySelector('.klw-prev'),next=root.querySelector('.klw-next'),replay=root.querySelector('.klw-replay');
const desktop=matchMedia('(min-width:901px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease='power3.out';
let gesture=null;
let disposed=false, travel=0,distance=0,shown=0,active=0,raf=0,stops=[],resizeTimer=0,ready=false;
const hint=root.querySelector('.klw-navhint');
let stripTween=null, scrollTrigger=null, lastLayout="";
const animations=new Map();
const original=new Map();
for(const c of cards) for(const el of c.querySelectorAll('h3,.klw-copy>p'))original.set(el,el.textContent);
function animate(el,frames,options,card){
 const a=gsap.fromTo(el,frames[0],{...frames[1],duration:options.duration/1000,delay:(options.delay||0)/1000,ease,immediateRender:true,overwrite:false});
 if(!animations.has(card))animations.set(card,[]);
 animations.get(card).push({a,el});return a;
}
// Measure real rendered lines at the current card width, then give each line its own clipping mask.
function splitLines(el){
 const text=original.get(el);el.textContent='';el.setAttribute('aria-label',text);
 const words=text.trim().split(/\s+/);const nodes=[];
 words.forEach((word,i)=>{const span=document.createElement('span');span.textContent=word;el.append(span);nodes.push(span);if(i<words.length-1)el.append(document.createTextNode(' '));});
 const lines=[];let lastTop=null;
 nodes.forEach((node,i)=>{const top=node.getBoundingClientRect().top;if(lastTop===null||Math.abs(top-lastTop)>3){lines.push([]);lastTop=top;}lines[lines.length-1].push(words[i]);});
 el.textContent='';for(const line of lines){const mask=document.createElement('span'),inner=document.createElement('span');mask.className='klw-motion-line';mask.setAttribute('aria-hidden','true');inner.textContent=line.join(' ');mask.append(inner);el.append(mask);}
}
function clearAnimations(c){for(const {a,el} of animations.get(c)||[]){a.kill();gsap.set(el,{clearProps:'opacity,transform,clipPath'});}animations.delete(c);}
function reveal(c,delay=0){
 if(c.classList.contains('klw-seen'))return;
 if(reduce.matches){c.classList.add('klw-seen');return;}
 // Set all starting keyframes synchronously; only then expose the card.
 const photo=c.querySelector('.klw-photo'),meta=c.querySelector('.klw-meta'),details=c.querySelector('.klw-details');
 animate(c,[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0px)'}],{duration:650,delay},c);
 animate(photo,[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)'}],{duration:1050,delay:delay+65},c);
 animate(meta,[{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'translateY(0px)'}],{duration:650,delay:delay+160},c);
 let i=0;
 for(const line of c.querySelectorAll('.klw-motion-line>span'))animate(line,[{transform:'translateY(110%)',opacity:0},{transform:'translateY(0%)',opacity:1}],{duration:760,delay:delay+235+Math.min(i++,10)*65},c);
 if(details)animate(details,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0px)'}],{duration:700,delay:delay+620},c);
 c.classList.add('klw-seen');
}
function isPinned(){return root.classList.contains('klw-pinned');}
function measure(){
 const first=cards[0].offsetLeft,last=cards[cards.length-1].offsetLeft;
 if(isPinned()){
  travel=Math.max(0,strip.scrollWidth-viewport.clientWidth);distance=travel*1.42;
  stops=cards.map(c=>travel*(c.offsetLeft-first)/Math.max(1,last-first));
 }else{
  travel=Math.max(0,viewport.scrollWidth-viewport.clientWidth);distance=0;
  stops=cards.map(c=>clamp(c.offsetLeft-first,0,travel));
 }
}
function updateCards(position){
 const p=travel?clamp(position/travel,0,1):0;
 active=stops.reduce((best,x,i)=>Math.abs(x-position)<Math.abs(stops[best]-position)?i:best,0);
 count.textContent=`${String(active+1).padStart(2,'0')} / ${String(cards.length).padStart(2,'0')}`;
 fill.style.transform=`scaleX(${p})`;
 prev.disabled=active===0;next.disabled=active===cards.length-1;
 const vr=viewport.getBoundingClientRect();let entering=0;
 for(const c of cards){
  const r=c.getBoundingClientRect();const overlap=Math.min(r.right,vr.right)-Math.max(r.left,vr.left);
  if(r.top<window.innerHeight-25 && r.bottom>25 && overlap>Math.min(90,r.width*.22)&&!c.classList.contains('klw-seen'))reveal(c,entering++*120);

 }
}
function draw(){
 if(disposed||!ready)return;
 shown=isPinned()?Math.max(0,-Number(gsap.getProperty(strip,'x')||0)):viewport.scrollLeft;
 updateCards(shown);
}
function tick(){raf=0;draw();}
function schedule(){if(!disposed&&!raf)raf=requestAnimationFrame(tick);}
function stopPin(){
 scrollTrigger?.kill(true);scrollTrigger=null;
 stripTween?.kill();stripTween=null;
 gsap.set(strip,{clearProps:'transform'});
 stage.style.height='';
}
function setup(force=false){
 if(disposed)return;
 const probe=document.createElement('div');
 probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;height:100svh;width:0';
 document.body.appendChild(probe);
 const stableHeight=Math.round(probe.getBoundingClientRect().height||window.innerHeight);
 probe.remove();
 const navHeight=document.getElementById('navbar')?.offsetHeight||0;
 const signature=[window.innerWidth,stableHeight,navHeight,reduce.matches].join(':');
 if(!force&&signature===lastLayout)return;
 lastLayout=signature;
 const oldProgress=scrollTrigger?.isActive?scrollTrigger.progress:null;
 const oldActive=active;
 const rect=pin.getBoundingClientRect();
 const wasCarouselVisible=!isPinned()&&oldActive>0&&rect.top<window.innerHeight&&rect.bottom>navHeight;
 cancelDrag();ready=false;
 stopPin();
 root.style.setProperty('--klw-nav-height',`${navHeight}px`);
 root.classList.remove('klw-compact');
 root.classList.toggle('klw-pinned',desktop.matches&&!reduce.matches);
 viewport.scrollLeft=0;
 for(const c of cards){clearAnimations(c);c.style.removeProperty('--drift');}
 for(const [el,text] of original){el.textContent=text;el.removeAttribute('aria-label');}
 // Fit the desktop stage to the actual CSS viewport, not a fixed height breakpoint.
 if(isPinned()&&strip.offsetHeight>viewport.clientHeight-4)root.classList.add('klw-compact');
 if(isPinned()&&strip.offsetHeight>viewport.clientHeight-4)root.classList.remove('klw-pinned','klw-compact');
 if(!reduce.matches)for(const [el] of original)splitLines(el);
 if(isPinned()&&strip.offsetHeight>viewport.clientHeight-4){
  root.classList.remove('klw-pinned','klw-compact');
  for(const [el,text] of original){el.textContent=text;el.removeAttribute('aria-label');if(!reduce.matches)splitLines(el);}
 }
 root.classList.toggle('klw-motion-ready',!reduce.matches);
 if(reduce.matches)cards.forEach(c=>c.classList.add('klw-seen'));
 if(hint)hint.textContent=isPinned()?'Scroll to explore':'Swipe or use arrows';
 replay.hidden=reduce.matches;
 measure();
 if(isPinned()&&travel<1){root.classList.remove('klw-pinned','klw-compact');measure();}
 ready=true;
 if(isPinned()){
  // Real GSAP ScrollTrigger pin and scrub; pin spacing participates in page layout.
  stripTween=gsap.fromTo(strip,{x:0},{x:-travel,ease:'none',paused:true,onUpdate:draw});
  scrollTrigger=ScrollTrigger.create({trigger:stage,pin:pin,pinSpacing:true,
   start:()=>`top ${navHeight}px`,end:()=>`+=${Math.max(1,distance)}`,
   animation:stripTween,scrub:.45,anticipatePin:1,refreshPriority:5,
   onUpdate:schedule,onRefresh:schedule});
 }else{
  viewport.scrollTo({left:stops[oldActive]||0,behavior:'instant'});
 }
 draw();schedule();onLayoutChange?.();
 // Preserve the position while zooming within the active section.
 if(scrollTrigger&&(oldProgress!==null||wasCarouselVisible)){
  const progress=oldProgress??(stops[oldActive]/Math.max(1,travel));
  window.scrollTo({top:scrollTrigger.start+(scrollTrigger.end-scrollTrigger.start)*progress,behavior:'instant'});
  ScrollTrigger.update();scrollTrigger.getTween()?.progress(1);draw();
 }
}
// Direct finger/mouse drag in carousel mode. Keep native vertical page scroll.
function cancelDrag(){
 const id=gesture?.id;gesture=null;
 viewport.classList.remove('klw-dragging');
 if(id!==undefined&&viewport.hasPointerCapture(id))viewport.releasePointerCapture(id);
}
function onPointerDown(e){
 if(!ready||isPinned()||!e.isPrimary||e.button!==0)return;
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,index:active,axis:null};
}
function onPointerMove(e){
 const g=gesture;if(!g||g.id!==e.pointerId||isPinned())return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.axis){
  if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
  if(Math.abs(dy)>=Math.abs(dx)){cancelDrag();return;}
  g.axis='x';viewport.classList.add('klw-dragging');
  viewport.setPointerCapture(e.pointerId);
 }
 if(e.cancelable)e.preventDefault();
 viewport.scrollLeft=clamp(g.left-dx,0,travel);
 schedule();
}
function finishDrag(e,cancelled=false){
 const g=gesture;if(!g||g.id!==e.pointerId)return;
 const horizontal=g.axis==='x',position=viewport.scrollLeft,dx=e.clientX-g.x;
 cancelDrag();
 if(!horizontal||isPinned())return;
 let index=stops.reduce((best,x,i)=>Math.abs(x-position)<Math.abs(stops[best]-position)?i:best,0);
 if(!cancelled&&Math.abs(dx)>Math.min(60,viewport.clientWidth*.13)&&index===g.index)index=clamp(g.index+(dx<0?1:-1),0,cards.length-1);
 viewport.scrollTo({left:stops[index],behavior:reduce.matches?'instant':'smooth'});
 schedule();
}
const onPointerUp=e=>finishDrag(e),onPointerCancel=e=>finishDrag(e,true);
const onDragStart=e=>{if(!isPinned())e.preventDefault();};
function move(step){
 if(!ready)return;
 const i=clamp(active+step,0,cards.length-1);
 if(isPinned()){
  if(scrollTrigger)window.scrollTo({top:scrollTrigger.start+(scrollTrigger.end-scrollTrigger.start)*(stops[i]/Math.max(1,travel)),behavior:'smooth'});
 }else viewport.scrollTo({left:stops[i],behavior:reduce.matches?'instant':'smooth'});
}
function reset(){
 if(disposed||!ready||reduce.matches)return;
 for(const c of cards){clearAnimations(c);c.classList.remove('klw-seen');}
 if(isPinned()){
  if(scrollTrigger){window.scrollTo({top:scrollTrigger.start,behavior:'instant'});ScrollTrigger.update();scrollTrigger.getTween()?.progress(1);}
 }else viewport.scrollTo({left:0,behavior:'instant'});
 draw();schedule();
}
const onPrev=()=>move(-1),onNext=()=>move(1),onResize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(setup,180);};
// Browser zoom changes the layout viewport; pinch zoom should not rebuild the layout.
const onVisualResize=()=>{if(Math.abs((window.visualViewport?.scale||1)-1)<.01)onResize();};
const onKey=e=>{if(isPinned())return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}};
prev.addEventListener('click',onPrev);next.addEventListener('click',onNext);replay.addEventListener('click',reset);
viewport.classList.add('klw-touch-ready');
viewport.addEventListener('pointerdown',onPointerDown,{passive:true});
viewport.addEventListener('pointermove',onPointerMove,{passive:false});
window.addEventListener('pointerup',onPointerUp);window.addEventListener('pointercancel',onPointerCancel);
viewport.addEventListener('dragstart',onDragStart);
viewport.addEventListener('scroll',schedule,{passive:true});viewport.addEventListener('keydown',onKey);
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',onResize,{passive:true});desktop.addEventListener('change',onResize);reduce.addEventListener('change',onResize);
window.visualViewport?.addEventListener('resize',onVisualResize);
setup();
if(document.fonts)document.fonts.ready.then(()=>{if(!disposed){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>setup(true),180);}});
return ()=>{
 disposed=true;ready=false;cancelAnimationFrame(raf);clearTimeout(resizeTimer);stopPin();
 window.visualViewport?.removeEventListener('resize',onVisualResize);
 prev.removeEventListener('click',onPrev);next.removeEventListener('click',onNext);replay.removeEventListener('click',reset);
 cancelDrag();viewport.classList.remove('klw-touch-ready');
 viewport.removeEventListener('pointerdown',onPointerDown);viewport.removeEventListener('pointermove',onPointerMove);
 window.removeEventListener('pointerup',onPointerUp);window.removeEventListener('pointercancel',onPointerCancel);
 viewport.removeEventListener('dragstart',onDragStart);
 viewport.removeEventListener('scroll',schedule);viewport.removeEventListener('keydown',onKey);
 window.removeEventListener('scroll',schedule);window.removeEventListener('resize',onResize);desktop.removeEventListener('change',onResize);reduce.removeEventListener('change',onResize);
 for(const c of cards){clearAnimations(c);c.classList.remove('klw-seen');c.style.removeProperty('--drift');}
 for(const [el,text] of original){el.textContent=text;el.removeAttribute('aria-label');}
 root.classList.remove('klw-pinned','klw-motion-ready','klw-compact');root.style.removeProperty('--klw-nav-height');stage.style.height='';strip.style.transform='';viewport.scrollLeft=0;replay.hidden=false;
};
}
