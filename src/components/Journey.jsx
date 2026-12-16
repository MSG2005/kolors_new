import React, { useRef, useState } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../motion';
import './Journey.css';

 // Six consolidated stages, local to this section.
const journey = [
  [
    "Initial enquiry & video consultation",
    "Share your country, concern and travel dates; request a video call before travel."
  ],
  [
    "Medical eligibility, treatment plan & estimate",
    "Review suitability, risks and alternatives, proposed care, clinician and clinic details, and itemised costs with inclusions and exclusions."
  ],
  [
    "Travel to India",
    "Confirm visa, stay and travel arrangements."
  ],
  [
    "In-clinic assessment & final confirmation",
    "Complete in-person assessment and necessary tests; confirm consent, final treatment plan and fees."
  ],
  [
    "Treatment sessions begin",
    "Treatment if clinically suitable."
  ],
  [
    "Progress review & follow-up",
    "Review recovery, return travel and the follow-up plan before departure."
  ]
];

const journeyImages = {
    0: '/assets/journey-02.png',
    1: '/assets/journey-04.png',
    2: '/assets/journey-06.png',
    3: '/assets/journey-07.png',
    4: '/assets/journey-09.png',
    5: '/assets/journey-10.png',
};
const count = journey.length;
const pad = i => String(i + 1).padStart(2, '0');
const clamp = i => Math.max(0, Math.min(count - 1, i));
function Arrow({next}) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={next ? 'M5 12h14m-6-6 6 6-6 6' : 'M19 12H5m6-6-6 6 6 6'}/></svg>;
}
export default function Journey() {
  const root = useRef(null), stage = useRef(null), inner = useRef(null), content = useRef(null), ticks = useRef([]), controller = useRef(null);
  const current = useRef(0);
  const [step, setStep] = useState(0);
  const drag = useRef(null), suppressClick = useRef(false);
  useGSAP(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const model = { position: current.current };
    let tween, trigger, resizeTimer, lastLayout="";
    let pinned = false;
    const section = root.current;
    const panel = stage.current;
    const draw = () => {
      ticks.current.forEach((el, i) => {
        if (!el) return;
        const delta = i - model.position;
        const x = .5 + delta * .155;
        const y = .43 + 1.65 * (x - .5) ** 2;
        const visible = x >= .035 && x <= .965;
        gsap.set(el, { left: `${x * 100}%`, top: `${y * 100}%`, opacity: visible ? Math.max(.45, 1 - Math.abs(delta) * .14) : 0, visibility: visible ? 'visible' : 'hidden' });
      });
    };
    const go = i => {
      i = clamp(i);
      if (i === current.current) return;
      current.current = i;
      setStep(i);
      tween?.kill();
      if (media.matches) { model.position = i; draw(); }
      else tween = gsap.to(model, { position: i, duration: .46, ease: 'power2.out', onUpdate: draw });
    };
    // Six equal intervals, including a full interval for the final step.
    const stepFromProgress = progress => clamp(Math.floor(progress * count));
    const stepDistance = () => Math.max(200, Math.round(window.innerHeight * .42));
    const sync = self => go(stepFromProgress(self.progress));

    const navigate = i => {
      i = clamp(i);
      if (trigger && pinned) {
        const target = trigger.start + (trigger.end - trigger.start) * ((i + .5) / count);
        // Move the actual page scroll as well as the dial, so the next
        // scroll gesture does not jump back to the previous step.
        window.scrollTo({ top: target, behavior: 'instant' });
        ScrollTrigger.update();
      }
      go(i);
    };
    controller.current = navigate;
    draw();

    const measure = () => {
      // The small layout viewport is stable while mobile browser chrome moves.
      // Do not treat a pinch-zoomed visual viewport as a smaller layout.
      const probe = document.createElement('div');
      probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;height:100svh;width:0';
      document.body.appendChild(probe);
      const viewport = Math.floor(probe.getBoundingClientRect().height || window.innerHeight);
      probe.remove();
      const navHeight = document.getElementById('navbar')?.offsetHeight || 0;
      section.style.setProperty('--jd-vh', `${viewport}px`);
      section.style.setProperty('--jd-nav-height', `${navHeight}px`);
      const fits = () => {
        const style=getComputedStyle(panel);
        return inner.current.getBoundingClientRect().height+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom) <= viewport-2;
      };
      section.classList.remove('jd-compact');
      if(!fits()&&!media.matches)section.classList.add('jd-compact');
      return !media.matches&&fits();
    };

    const configure = (force=false) => {
      const probe=document.createElement('div');
      probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;height:100svh;width:0';
      document.body.appendChild(probe);
      const stableHeight=Math.round(probe.getBoundingClientRect().height||window.innerHeight);
      probe.remove();
      const signature=[window.innerWidth,stableHeight,document.getElementById('navbar')?.offsetHeight||0,media.matches].join(':');
      if(!force&&signature===lastLayout)return;
      lastLayout=signature;
      const previousProgress=trigger?.isActive?trigger.progress:null;
      trigger?.kill(true);
      trigger=null; pinned=false;
      section.classList.remove('jd-pinned','jd-scroll-linked');
      pinned=measure();
      section.classList.toggle('jd-pinned',pinned);
      if(media.matches){section.classList.remove('jd-compact');return;}
      // If a complete panel cannot fit, do not clip it or disable motion.
      // A normal-flow scroll-linked trigger still drives all six stages.
      section.classList.toggle('jd-scroll-linked',!pinned);
      if(!pinned)section.classList.remove('jd-compact');
      const opts = pinned ? {
        pin:panel,pinSpacing:true,start:'top top',end:()=>'+='+stepDistance()*count,
        anticipatePin:1
      } : {
        start:'top 75%',end:'bottom 25%'
      };
      trigger=ScrollTrigger.create({trigger:panel,...opts,refreshPriority:0,
        invalidateOnRefresh:true,onUpdate:sync,
        onRefresh:self=>{if(pinned||self.isActive)sync(self);}
      });
      ScrollTrigger.sort();ScrollTrigger.refresh();
      if(pinned&&previousProgress!==null){
        window.scrollTo({top:trigger.start+(trigger.end-trigger.start)*previousProgress,behavior:'instant'});
        ScrollTrigger.update();
      }
      if(trigger.isActive)sync(trigger);
    };
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(configure, 200);
    };
    const onVisualResize = () => {
      if(Math.abs((window.visualViewport?.scale||1)-1)<.01)onResize();
    };
    const motionChange = () => {
      tween?.kill();
      model.position = current.current;
      draw();
      configure(true);
    };
    configure();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onVisualResize);
    media.addEventListener('change', motionChange);
    return () => {
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onVisualResize);
      media.removeEventListener('change', motionChange);
      trigger?.kill(true);
      tween?.kill();
      section.classList.remove('jd-pinned','jd-compact','jd-scroll-linked');
      section.style.removeProperty('--jd-vh');
      section.style.removeProperty('--jd-nav-height');
      controller.current = null;
    };
  }, { scope: root });
  useGSAP(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(content.current, { opacity: .55, y: 7 }, { opacity: 1, y: 0, duration: .32, ease: 'power2.out' });
      gsap.fromTo(root.current.querySelectorAll('.jd-image img'), { scale: 1.035, opacity: .7 }, { scale: 1, opacity: 1, duration: .38, ease: 'power2.out' });
    }
  }, { scope: root, dependencies: [step], revertOnUpdate: true });
  const go = i => controller.current?.(i);
  const pointerDown = e => {drag.current={x:e.clientX,y:e.clientY};suppressClick.current=false;};
  const pointerUp = e => {
    const start=drag.current;drag.current=null;if(!start)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3){suppressClick.current=true;go(current.current+(dx<0?1:-1));}
  };
  const pointerCancel = () => {drag.current=null;};
  const image = (i, side) => {
    if (i < 0 || i >= count) return <div className="jd-image jd-empty" aria-hidden="true" />;
    const src = journeyImages[i];
    const picture = <img src={src} alt={`Illustrative ${journey[i][0].toLowerCase()}`} loading="eager" decoding="async" draggable="false"/>;
    return side ? <button type="button" className="jd-image jd-side" onClick={() => go(i)} aria-label={`View step ${i + 1}: ${journey[i][0]}`}>{picture}<span>{pad(i)}</span></button> : <div className="jd-image jd-main">{picture}</div>;
  };
  return (
    <section id="journey" className="luxe-journey" ref={root} aria-labelledby="jd-title">
      <div className="jd-stage" ref={stage}>
      <div className="jd-inner" ref={inner}>
        <div className="jd-heading">
          <small>Your journey with Kolors Luxe</small>
          <h2 id="jd-title">Journey to medical treatment <em>in India.</em></h2>
          <p>Plan your care from initial enquiry through assessment, treatment and departure review.</p>
        </div>
        <div className="jd-dial" aria-label="Choose a journey step" onPointerDown={pointerDown} onPointerCancel={pointerCancel} onPointerUp={pointerUp}>
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 84.25 Q500 1.75 1000 84.25" fill="none" stroke="#B69A88" strokeWidth="1.2" strokeDasharray="2 4" vectorEffect="non-scaling-stroke"/></svg>
          {journey.map((d,i) => <button type="button" key={i} ref={el => ticks.current[i] = el} className={`jd-tick ${i===step?'jd-active':''}`} aria-label={`Step ${i+1}: ${d[0]}`} aria-current={i===step?'step':undefined} onClick={() => {if(!suppressClick.current)go(i); suppressClick.current=false;}}>{pad(i)}</button>)}
        </div>
        <div className="jd-copy" ref={content} aria-live="polite" aria-atomic="true">
          {journey.map(([title,description],i)=><div key={i} className="jd-step-copy" data-active={i===step} aria-hidden={i!==step}><h3>{title}</h3><p>{description}</p></div>)}
        </div>
        <div className="jd-gallery" onPointerDown={pointerDown} onPointerCancel={pointerCancel} onPointerUp={pointerUp} onClickCapture={e=>{if(suppressClick.current){e.preventDefault();e.stopPropagation();suppressClick.current=false;}}}>{image(step-1,true)}{image(step,false)}{image(step+1,true)}</div>
        <div className="jd-controls">
          <button type="button" className="jd-arrow" disabled={step===0} onClick={()=>go(current.current-1)} aria-label="Previous journey step"><Arrow/></button>
          <span className="jd-counter">{pad(step)} <span>/ {String(count).padStart(2,'0')}</span></span>
          <button type="button" className="jd-arrow" disabled={step===count-1} onClick={()=>go(current.current+1)} aria-label="Next journey step"><Arrow next/></button>
        </div>
        <p className="jd-note"><span className="jd-scroll-note">Scroll through all six steps or use the arrows · </span><span className="jd-manual-note">Use the arrows to explore all six steps · </span>Treatment is subject to individual clinical suitability.</p>
      </div>
      </div>
    </section>
  );
}
