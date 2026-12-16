import React, { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "../motion";
import "./Treatments.css";

const treatments = [
    {"title": "Hair Restoration", "description": "Personalised hair restoration options based on your individual needs and clinical suitability.", "points": ["Hair loss assessment", "Hair transplantation consultations", "Hairline assessment", "Non-surgical hair restoration options"], "precaution": "Hair transplantation requires assessment of donor hair and medical suitability. Non-surgical options require separate assessment. Healing, growth and follow-up vary; results develop over time.", "image": "/assets/12e153422833.webp", "alt": "Illustrative hair restoration portrait", "href": "https://kolorsluxe.com/hair-care"},
    {"title": "Non-Invasive Weight Loss", "description": "Personalised non-surgical weight loss programmes based on individual assessment and clinical suitability.", "points": ["Individual weight management assessment", "Nutrition and lifestyle guidance", "Body contouring consultations"], "precaution": "Body contouring is not a substitute for weight loss or obesity treatment. Discuss health history, suitability and procedure-specific risks before treatment.", "image": "/assets/bf3834fb75a8.webp", "alt": "Illustrative body contouring portrait", "href": "https://kolorsluxe.com/body-glow"},
    {"title": "Skin Treatments", "description": "Personalised skin treatments based on your skin concerns and clinical assessment.", "points": ["Acne and scar concerns", "Pigmentation concerns", "Skin ageing and texture", "Skin rejuvenation options"], "precaution": "Skin condition, previous treatments and medications may affect suitability. Discuss possible reactions, recovery and expected outcomes with your clinician.", "image": "/assets/2ec8b9607cc1.webp", "alt": "Illustrative skin rejuvenation portrait", "href": "https://kolorsluxe.com/glow-hub"},
];
const count = treatments.length;
const wrap = n => ((n % count) + count) % count;
const clamp = n => Math.max(0, Math.min(count - 1, n));
const relative = n => wrap(n + count / 2) - count / 2;
function Arrow({ direction = "right" }) {
  const paths = { right: "M5 12h14m-7-7 7 7-7 7", up: "M12 19V5m-7 7 7-7 7 7", down: "M12 5v14m-7-7 7 7 7-7" };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[direction]} /></svg>;
}
export default function Treatments() {
  const root = useRef(null), orbit = useRef(null), track = useRef(null), photos = useRef([]), copy = useRef(null), controller = useRef(null);
  const [active, setActive] = useState(0);
  const gesture = useRef(null), suppressClick = useRef(false);
  useGSAP(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const model = { position: 0 };
    let target = 0, tween, trigger, resizeTimer;
    let pinned = false, pinTarget = null, scrollViewport = window.innerHeight;
    const geometry = () => {
      const w = orbit.current.clientWidth, h = orbit.current.clientHeight;
      return { w, h, cx: w * .48, cy: h * .5, rx: w * .48, ry: h * .48, diameter: Math.min(w * .65, h * .68) };
    };
    const draw = () => {
      const {cx, cy, rx, ry, diameter} = geometry();
      photos.current.forEach((node, i) => {
        if (!node) return;
        const offset = relative(i - model.position);
        const angle = offset * Math.PI / 3;
        const distance = Math.abs(offset);
        const scale = 1 - .72 * Math.min(1, distance);
        const opacity = distance <= 1 ? 1 : Math.max(0, (1.5 - distance) * 2);
        gsap.set(node, { x: cx + rx * (1 - Math.cos(angle)), y: cy + ry * Math.sin(angle), xPercent: -50, yPercent: -50, width: diameter, height: diameter, scale, opacity, zIndex: Math.round(100 - distance * 30), pointerEvents: opacity < .2 ? "none" : "auto" });
      });
    };
    const resize = () => {
      const {w,h,cx,cy,rx,ry} = geometry();
      track.current.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const point = a => `${cx + rx * (1-Math.cos(a))} ${cy + ry*Math.sin(a)}`;
      track.current.querySelector("path").setAttribute("d", `M ${point(-Math.PI/2)} A ${rx} ${ry} 0 0 0 ${point(Math.PI/2)}`);
      draw();
    };
    const go = index => {
      index = clamp(index);
      if (index === target) return;
      target = index;
      tween?.kill();
      setActive(index);
      if (media.matches) { model.position = index; draw(); }
      else tween = gsap.to(model, {position:index,duration:.46,ease:"power2.out",onUpdate:draw});
    };
    const sync = self => go(clamp(Math.floor(self.progress * count)));
    const select = index => {
      index = clamp(index);
      if (trigger && pinned && trigger.isActive) {
        const top = trigger.start + (trigger.end - trigger.start) * ((index + .5) / count);
        window.scrollTo({top, behavior:"instant"});
        ScrollTrigger.update();
      }
      go(index);
    };
    controller.current = { move: delta => select(target + delta), select };
    const ro = new ResizeObserver(resize); ro.observe(orbit.current);
    resize();
    const section = root.current;
    const layout = section.querySelector(".luxe-arc-layout");
    const configure = () => {
      // Use a stable small viewport on touch devices, even when the browser toolbar changes.
      const mobile = window.innerWidth <= 900;
      const probe = document.createElement("div");
      probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;height:100svh;width:0;";
      document.body.appendChild(probe);
      const viewport = Math.floor(probe.getBoundingClientRect().height || window.innerHeight);
      probe.remove();
      scrollViewport = viewport;
      const navHeight = document.getElementById("navbar")?.offsetHeight || 0;
      const topInset = mobile ? navHeight + 8 : 0;
      const available = Math.max(0, viewport - (mobile ? topInset + 8 : navHeight));
      section.style.setProperty("--arc-available", `${available}px`);
      section.classList.toggle("arc-compact", !media.matches && !mobile);
      section.classList.toggle("arc-mobile", mobile);
      // Pin the content panel on phones, not the heading and footer CTA.
      // All three text panels occupy the same grid cell, reserving the longest height.
      const candidate = mobile ? layout : section;
      const panelHeight = mobile ? layout.offsetHeight : section.offsetHeight;
      const shouldPin = !media.matches && (!mobile || panelHeight <= available + 1);
      if (shouldPin === pinned && pinTarget === (shouldPin ? candidate : null) && (trigger || !shouldPin)) {
        if (trigger) ScrollTrigger.refresh();
        return;
      }
      trigger?.kill(true); trigger = null;
      pinned = shouldPin; pinTarget = shouldPin ? candidate : null;
      section.classList.toggle("arc-pinned", pinned);
      if (!pinned) return;
      trigger = ScrollTrigger.create({
        trigger: candidate,
        pin: candidate,
        pinSpacing: true,
        start: mobile ? () => `top ${document.getElementById("navbar")?.offsetHeight + 8 || 8}px` : "top top",
        end: () => "+=" + (mobile ? Math.max(180, Math.round(scrollViewport * .32)) : Math.max(350, window.innerHeight * .55)) * count,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        refreshPriority: 10,
        onUpdate: sync,
        onRefresh: sync,
      });
      sync(trigger);
    };
    const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(configure, 160); };
    const motionChange = () => { tween?.kill(); model.position=target; draw(); configure(); };
    configure();
    window.addEventListener("resize",onResize);
    window.visualViewport?.addEventListener("resize",onResize);
    media.addEventListener("change",motionChange);
    return () => {
      clearTimeout(resizeTimer); trigger?.kill(true); ro.disconnect(); tween?.kill();
      window.removeEventListener("resize",onResize);
      window.visualViewport?.removeEventListener("resize",onResize);
      media.removeEventListener("change",motionChange);
      section.classList.remove("arc-pinned","arc-compact","arc-mobile");
      section.style.removeProperty("--arc-available"); controller.current=null;
    };
  }, {scope:root});
  useGSAP(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(copy.current,{opacity:0,y:10},{opacity:1,y:0,duration:.35,ease:"power2.out"});
  }, {scope:root,dependencies:[active],revertOnUpdate:true});
  return (
    <section ref={root} id="treatments" className="luxe-arc" aria-labelledby="treatment-heading" aria-roledescription="carousel">
      <div className="luxe-arc-inner">
        <header className="luxe-arc-heading">
          <div className="luxe-arc-eyebrow">Our treatments</div>
          <h2 id="treatment-heading">Hair Restoration, Non-Invasive  Weight Loss &amp; <em>Skin Treatments</em></h2>
          <p>Explore personalised options based on your individual needs and clinical suitability.</p>
        </header>
        <div className="luxe-arc-layout">
          <div className="luxe-arc-information">
            <div className="luxe-arc-copy-stack" aria-live="polite" aria-atomic="true">
              {treatments.map((treatment, i) => (
                <div key={treatment.title} ref={i === active ? copy : null} className="luxe-arc-copy" data-active={i === active} aria-hidden={i !== active} inert={i !== active ? true : undefined}>
                  <span className="luxe-arc-number">0{i+1} <small>/ 0{count}</small></span>
                  <h3>{treatment.title}</h3>
                  <p>{treatment.description}</p>
                  <ul>{treatment.points.map(point => <li key={point}>{point}</li>)}</ul>
                  <p className="arc-precaution">{treatment.precaution}</p>
                  <a className="luxe-arc-link" href={treatment.href} aria-label={`Explore ${treatment.title}`}>Explore treatment <Arrow /></a>
                </div>
              ))}
            </div>
            <div className="luxe-arc-controls" aria-label="Treatment navigation">
              <button type="button" disabled={active===0} onClick={()=>controller.current?.move(-1)} aria-label="Previous treatment"><Arrow direction="up" /></button>
              <button type="button" disabled={active===count-1} onClick={()=>controller.current?.move(1)} aria-label="Next treatment"><Arrow direction="down" /></button>
              <span className="arc-scroll-label">Scroll to explore</span><span className="arc-manual-label">Use arrows or swipe to explore</span>
            </div>
          </div>
          <div className="luxe-arc-orbit" ref={orbit}
            onPointerDown={e => { suppressClick.current = false; if (e.pointerType !== "mouse") gesture.current = { x: e.clientX, y: e.clientY }; }}
            onPointerCancel={() => { gesture.current = null; }}
            onPointerUp={e => { const start = gesture.current; gesture.current = null; if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { suppressClick.current = true; controller.current?.move(dx < 0 ? 1 : -1); } }}
            onClickCapture={e => { if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; } }}>
            <svg ref={track} className="luxe-arc-track" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" /></svg>
            {treatments.map((item,i)=><button type="button" key={item.title} ref={el=>photos.current[i]=el} className={`luxe-arc-photo photo-${i}`} onClick={()=>controller.current?.select(i)} aria-label={`Show ${item.title}`} aria-pressed={active===i}><img src={item.image} alt={item.alt} loading="lazy" decoding="async" /></button>)}
          </div>
        </div>
      </div>
    </section>
  );
}
