export function mountWellnessMotion(root, onLayoutChange){
'use strict';
const stage=root.querySelector('.klw-stage'),pin=root.querySelector('.klw-pin'),strip=root.querySelector('.klw-strip'),viewport=root.querySelector('.klw-viewport');
const cards=[...strip.querySelectorAll('.klw-value')],fill=root.querySelector('.klw-fill'),count=root.querySelector('.klw-count'),prev=root.querySelector('.klw-prev'),next=root.querySelector('.klw-next'),replay=root.querySelector('.klw-replay');
const desktop=matchMedia('(min-width:901px) and (min-height:590px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease='cubic-bezier(.22,1,.36,1)';
let gesture=null;
let disposed=false, travel=0,distance=0,shown=0,target=0,active=0,raf=0,stops=[],resizeTimer=0,ready=false;
const hint=root.querySelector('.klw-navhint');
const animations=new Map();
const original=new Map();
for(const c of cards) for(const el of c.querySelectorAll('h3,.klw-copy>p'))original.set(el,el.textContent);
function animate(el,frames,options,card){
 const a=el.animate(frames,{fill:'both',easing:ease,...options});
 if(!animations.has(card))animations.set(card,[]);
 animations.get(card).push(a);return a;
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
function clearAnimations(c){for(const a of animations.get(c)||[])a.cancel();animations.delete(c);}
function reveal(c,delay=0){
 if(c.classList.contains('klw-seen'))return;
 if(reduce.matches){c.classList.add('klw-seen');return;}
 // Set all starting keyframes synchronously; only then expose the card.
 const photo=c.querySelector('.klw-photo'),img=photo.querySelector('img'),meta=c.querySelector('.klw-meta'),details=c.querySelector('.klw-details');
 animate(c,[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0px)'}],{duration:650,delay},c);
 animate(photo,[{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)'}],{duration:1050,delay:delay+65},c);
 animate(img, [
  { transform: 'scale(.94)' },
  { transform: 'scale(1)' }
], {
  duration: 1450,
  delay: delay + 65
}, c);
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
  stage.style.height=(pin.offsetHeight+distance)+'px';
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
  if(vr.top<window.innerHeight-35 && vr.bottom>35 && overlap>Math.min(90,r.width*.22)&&!c.classList.contains('klw-seen'))reveal(c,entering++*120);
  const center=(r.left+r.width/2)-(vr.left+vr.width/2);
  c.style.setProperty('--drift',reduce.matches?'0px':`${clamp(center*.065,-23,23)}px`);
 }
}
function draw(force=false){
 if(disposed||!ready)return;
 if(!isPinned()){target=shown=viewport.scrollLeft;updateCards(shown);return;}
 target=travel*clamp(-stage.getBoundingClientRect().top/Math.max(1,distance),0,1);
 const diff=target-shown;
 shown=force||Math.abs(diff)<.25?target:shown+diff*.14;
 strip.style.transform=`translate3d(${-shown}px,0,0)`;
 updateCards(shown);
}
function tick(){raf=0;draw();if(isPinned()&&Math.abs(target-shown)>.25)schedule();}
function schedule(){if(!disposed&&!raf)raf=requestAnimationFrame(tick);}
function setup(){
 if(disposed)return;
 cancelDrag();
 ready=false;
 const oldActive=active;
 root.classList.toggle('klw-pinned',desktop.matches&&!reduce.matches);
 stage.style.height='';strip.style.transform='';viewport.scrollLeft=0;
 // Rebuild text masks only at the final layout width. Restore original copy first.
 for(const c of cards){clearAnimations(c);c.style.removeProperty('--drift');}
 for(const [el,text] of original){el.textContent=text;el.removeAttribute('aria-label');}
 if(isPinned()&&strip.offsetHeight>viewport.clientHeight-4)root.classList.remove('klw-pinned');
 if(!reduce.matches)for(const [el] of original)splitLines(el);
 // A second fit check covers changed wrapping and custom fonts.
 if(isPinned()&&strip.offsetHeight>viewport.clientHeight-4){
  root.classList.remove('klw-pinned');
  for(const [el,text] of original){el.textContent=text;el.removeAttribute('aria-label');if(!reduce.matches)splitLines(el);}
 }
 root.classList.toggle('klw-motion-ready',!reduce.matches);
 if(reduce.matches)cards.forEach(c=>c.classList.add('klw-seen'));
 if(hint)hint.textContent=isPinned()?'Scroll to explore':'Swipe or use arrows';
 replay.hidden=reduce.matches;
 measure();
 if(!isPinned())viewport.scrollLeft=stops[oldActive]||0;
 ready=true;
 draw(true);
 // The sticky spacer changes the position of sections below it.
 // Refresh the existing GSAP ScrollTriggers after this layout change.
 onLayoutChange?.();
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
  const top=window.scrollY+stage.getBoundingClientRect().top;
  window.scrollTo({top:top+distance*(stops[i]/Math.max(1,travel)),behavior:'smooth'});
 }else viewport.scrollTo({left:stops[i],behavior:reduce.matches?'instant':'smooth'});
}
function reset(){
 if(disposed||!ready||reduce.matches)return;
 for(const c of cards){clearAnimations(c);c.classList.remove('klw-seen');}
 if(isPinned()){
  target=shown=0;window.scrollTo({top:window.scrollY+stage.getBoundingClientRect().top,behavior:'instant'});strip.style.transform='translate3d(0,0,0)';
 }else viewport.scrollTo({left:0,behavior:'instant'});
 draw(true);schedule();
}
const onPrev=()=>move(-1),onNext=()=>move(1),onResize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(setup,130);};
const onKey=e=>{if(isPinned())return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}};
prev.addEventListener('click',onPrev);next.addEventListener('click',onNext);replay.addEventListener('click',reset);
viewport.classList.add('klw-touch-ready');
viewport.addEventListener('pointerdown',onPointerDown,{passive:true});
viewport.addEventListener('pointermove',onPointerMove,{passive:false});
window.addEventListener('pointerup',onPointerUp);window.addEventListener('pointercancel',onPointerCancel);
viewport.addEventListener('dragstart',onDragStart);
viewport.addEventListener('scroll',schedule,{passive:true});viewport.addEventListener('keydown',onKey);
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',onResize,{passive:true});desktop.addEventListener('change',onResize);reduce.addEventListener('change',onResize);
setup();
if(document.fonts)document.fonts.ready.then(()=>{if(!disposed)onResize();});
return ()=>{
 disposed=true;ready=false;cancelAnimationFrame(raf);clearTimeout(resizeTimer);
 prev.removeEventListener('click',onPrev);next.removeEventListener('click',onNext);replay.removeEventListener('click',reset);
 cancelDrag();viewport.classList.remove('klw-touch-ready');
 viewport.removeEventListener('pointerdown',onPointerDown);viewport.removeEventListener('pointermove',onPointerMove);
 window.removeEventListener('pointerup',onPointerUp);window.removeEventListener('pointercancel',onPointerCancel);
 viewport.removeEventListener('dragstart',onDragStart);
 viewport.removeEventListener('scroll',schedule);viewport.removeEventListener('keydown',onKey);
 window.removeEventListener('scroll',schedule);window.removeEventListener('resize',onResize);desktop.removeEventListener('change',onResize);reduce.removeEventListener('change',onResize);
 for(const c of cards){clearAnimations(c);c.classList.remove('klw-seen');c.style.removeProperty('--drift');}
 for(const [el,text] of original){el.textContent=text;el.removeAttribute('aria-label');}
 root.classList.remove('klw-pinned','klw-motion-ready');stage.style.height='';strip.style.transform='';viewport.scrollLeft=0;replay.hidden=false;
};
}
