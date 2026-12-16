import React, { useId, useRef } from 'react';
import { gsap, useGSAP } from '../motion';
import './GooeyPreloader.css';

const MIN_TIME = 2200;
const MAX_WAIT = 5500;

// Wait for current eager images, never force below-the-fold lazy images to load.
function waitForImage(img, signal) {
  return new Promise(resolve => {
    const done = () => {
      img.removeEventListener('load', loaded);
      img.removeEventListener('error', done);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const loaded = () => {
      if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(done);
      else done();
    };
    if (signal.aborted) return done();
    signal.addEventListener('abort', done, { once: true });
    if (img.complete) { if (img.naturalWidth) loaded(); else done(); }
    else {
      img.addEventListener('load', loaded, { once: true });
      img.addEventListener('error', done, { once: true });
    }
  });
}

export default function GooeyPreloader({ pageRef, onReveal, onComplete }) {
  const root = useRef(null), backdrop = useRef(null), emblem = useRef(null);
  const blobRefs = useRef([]), disc = useRef(null), logo = useRef(null);
  const counter = useRef(null), number = useRef(null), line = useRef(null), skip = useRef(null);
  const skipAction = useRef(null);
  const filterId = `klp-goo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useGSAP((_, contextSafe) => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const aborter = new AbortController();
    let dead = false, finishing = false, finished = false, unlocked = false;
    let intro, exit, timeout;
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    const previousGutter = html.style.scrollbarGutter;
    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      html.style.overflow = previousOverflow;
      html.style.scrollbarGutter = previousGutter;
    };
    const finish = () => {
      if (dead || finished) return;
      finished = true;
      clearTimeout(timeout);
      aborter.abort();
      unlock();
      onReveal();
      onComplete();
    };
    if (media.matches) { finish(); return; }
    html.style.scrollbarGutter = 'auto';
    html.style.overflow = 'hidden';
    const setCounter = value => {
      number.current.textContent = String(value).padStart(2, '0');
      gsap.set(line.current, { scaleX: value / 100 });
    };
    gsap.set(blobRefs.current, { transformOrigin: '50% 50%' });
    gsap.set(disc.current, { scale: 0, transformOrigin: '50% 50%' });
    gsap.set(logo.current, { opacity: 0, y: 8 });
    gsap.set(counter.current, { left: '6%', xPercent: 0 });
    setCounter(0);
    const beat = (value, left, align, time) => {
      intro.call(() => setCounter(value), [], time)
        .to(counter.current, { left, xPercent: align, duration: .42, ease: 'power3.inOut' }, time);
    };
    intro = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    const starts = [{x:-136,y:-85,scale:.6},{x:123,y:-96,scale:.55},{x:105,y:122,scale:.7},{x:-125,y:110,scale:.65}];
    blobRefs.current.forEach((el,i) => {
      intro.fromTo(el, { ...starts[i], opacity: 0 }, { x: starts[(i+1)%4].x*.55, y: starts[(i+1)%4].y*.55, scale:.85, opacity:1, duration:.72 }, i*.075)
        .to(el, { x:0,y:0,scale:.76,duration:.77,ease:'power2.inOut' }, .78+i*.06);
    });
    intro.to(disc.current, { scale:1, duration:.48, ease:'power2.out' }, 1.17)
      .to(logo.current, { opacity:1,y:0,duration:.5 },1.48);
    beat(25,'30%',-50,.40);
    beat(50,'53%',-50,1.02);
    beat(75,'76%',-50,1.65);
    // The final beat waits for the image gate (or the bounded timeout).
    const minDelay = new Promise(resolve => { timeout = setTimeout(resolve, MIN_TIME); });
    let maxTimer;
    const cap = new Promise(resolve => { maxTimer = setTimeout(resolve, MAX_WAIT); });
    const imgs = [...(pageRef.current?.querySelectorAll('img:not([loading="lazy"])') || []), logo.current];
    const imageGate = Promise.all(imgs.filter(Boolean).map(img => waitForImage(img, aborter.signal)));
    const reveal = contextSafe(() => {
      if (dead || finishing || finished) return;
      finishing = true;
      clearTimeout(maxTimer);
      aborter.abort();
      intro.progress(1);
      setCounter(100);
      const hole = { progress:0 };
      const paintHole = () => {
        const box = root.current.getBoundingClientRect();
        const radius = emblem.current.getBoundingClientRect().width * 114 / 400;
        const end = Math.hypot(box.width, box.height) / 2 + 8;
        backdrop.current.style.setProperty('--klp-hole', `${radius + (end-radius)*hole.progress}px`);
      };
      exit = gsap.timeline({ onComplete: finish });
      exit.to(counter.current,{left:'94%',xPercent:-100,duration:.38,ease:'power3.inOut'},0)
        .to([counter.current,line.current,skip.current],{opacity:0,duration:.28},.48)
        .to(logo.current,{opacity:0,duration:.23},.48)
        .call(() => { paintHole(); onReveal(); },[],.65)
        .to(emblem.current,{opacity:0,duration:.24},.65)
        .to(hole,{progress:1,duration:.93,ease:'power3.inOut',onUpdate:paintHole},.65);
    });
    const skipNow = contextSafe(() => {
      if (dead || finished) return;
      intro?.kill(); exit?.kill(); clearTimeout(maxTimer); finish();
    });
    skipAction.current = skipNow;
    const onMotion = e => { if(e.matches) skipNow(); };
    media.addEventListener('change', onMotion);
    Promise.all([minDelay, Promise.race([imageGate,cap])]).then(() => {
      if (!dead && !finished) reveal();
    });
    return () => {
      dead = true;
      clearTimeout(timeout); clearTimeout(maxTimer); aborter.abort();
      intro?.kill(); exit?.kill(); unlock();
      media.removeEventListener('change', onMotion);
      skipAction.current = null;
    };
  }, { scope: root });

  return (
    <div ref={root} className="klp-overlay" aria-label="Loading Kolors Luxe">
      <div ref={backdrop} className="klp-backdrop" aria-hidden="true" />
      <div ref={emblem} className="klp-emblem" aria-hidden="true">
        <svg className="klp-goo" viewBox="0 0 400 400" aria-hidden="true">
          <defs><filter id={filterId} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur"/><feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"/></filter></defs>
          <g filter={`url(#${filterId})`} fill="#F5EFE9">
            {[0,1,2,3].map(i => <circle key={i} ref={el => { blobRefs.current[i]=el; }} cx="200" cy="200" r="83" />)}
            <circle ref={disc} cx="200" cy="200" r="114" />
          </g>
        </svg>
        <img ref={logo} className="klp-logo" src={`${import.meta.env.BASE_URL}assets/preloader-logo.png`} alt="" width="260" height="166" fetchPriority="high" />
      </div>
      <div ref={counter} className="klp-counter" aria-hidden="true"><span ref={number}>00</span><small>%</small></div>
      <div className="klp-line" aria-hidden="true"><span ref={line}/></div>
      <span className="klp-sr" role="status">Loading website</span>
      <button ref={skip} type="button" className="klp-skip" onClick={() => skipAction.current?.()}>Skip intro</button>
    </div>
  );
}
