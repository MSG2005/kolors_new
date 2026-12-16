import React, { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "../motion";
import "./WhyChoose.css";

/* =========================================
   FIVE COMPELLING WELLNESS VALUES
   ========================================= */

const values = [
  {
    image: "/assets/kolors-wellness/heritage.webp",
    alt: "Illustrative doctor and patient consultation",
    title:
      "Two Decades of Expertise. A Legacy of Trust. ISO 9001:2015 Certified.",
    description:
      "Backed by 20+ years of Kolors Healthcare heritage and expertise, with 55+ centres across four Southern Indian states. Kolors Healthcare holds ISO 9001:2015 certification for its quality management systems across its weight loss, skin and hair care clinics.",
  },
  {
    image: "/assets/kolors-wellness/technology.webp",
    alt: "Illustrative treatment equipment",
    title:
      "Advanced Technology. Personalised Wellness. Clinical Safety.",
    description:
      "Advanced treatment technologies, selected US FDA-cleared equipment and personalised wellness programmes supported by qualified healthcare professionals, applicable medical regulatory approvals and clinical safety protocols.",
  },
  {
    image: "/assets/kolors-wellness/gateways.webp",
    alt: "Illustrative international flight arrival",
    title:
      "Three Global Gateways. Premium Wellness. Exceptional Value.",
    description:
      "Premium clinics in Hyderabad, Bengaluru and Chennai offer excellent international flight connectivity, competitive treatment costs and customised wellness packages. Complemented by optional accommodation, personalised meal arrangements, local transportation and leisure experiences, Kolors Luxe brings together quality wellness care, affordability, travel convenience and the warmth of Indian hospitality.",
  },
  {
    image: "/assets/kolors-wellness/value.webp",
    alt: "Illustrative hair, skin and body wellness portraits",
    title:
      "Global Standards. Significant Cost Advantage.",
    description:
      "Access competitively priced wellness treatments in India, with potential cost savings of 50–70% compared to equivalent treatments in Western countries, subject to procedure-specific pricing comparisons.",
  },
  {
    image: "/assets/kolors-wellness/journey.webp",
    alt: "Illustrative airport arrival assistance",
    title:
      "From Touchdown to Take-off. Care Beyond Borders.",
    description:
      "A thoughtfully coordinated wellness journey encompassing pre-travel consultations, personalised treatment planning, arrival assistance, warm hospitality, recovery guidance and continued post-return follow-up.",
  },
];

const count = values.length;
const pad = n => String(n).padStart(2, "0");
const clamp = n => Math.max(0, Math.min(count - 1, n));
const desktopQuery = "(min-width: 961px) and (prefers-reduced-motion: no-preference)";
const reducedQuery = "(prefers-reduced-motion: reduce)";
const STEP = 1.2;

export default function WhyChoose() {
  const root = useRef(null), pin = useRef(null), viewport = useRef(null);
  const cards = useRef([]), controller = useRef(null);
  const current = useRef(0), diagonal = useRef(false);
  const [active, setActive] = useState(0);
  const [animated, setAnimated] = useState(false);

  const update = index => {
    index = clamp(index);
    if (current.current !== index) {
      current.current = index;
      setActive(index);
    }
  };

  const syncCarousel = () => {
    const view = viewport.current;
    if (!view || diagonal.current) return;
    const middle = view.getBoundingClientRect().left + view.clientWidth / 2;
    let nearest = 0, distance = Infinity;
    cards.current.forEach((card, i) => {
      if (!card) return;
      const r = card.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - middle);
      if (d < distance) { distance = d; nearest = i; }
    });
    update(nearest);
  };

  const navigate = index => {
    index = clamp(index);
    if (controller.current) return controller.current(index);
    const view = viewport.current, card = cards.current[index];
    if (!view || !card) return;
    const left = view.scrollLeft + card.getBoundingClientRect().left
      - view.getBoundingClientRect().left - (view.clientWidth - card.offsetWidth) / 2;
    view.scrollTo({ left, behavior: window.matchMedia(reducedQuery).matches ? "instant" : "smooth" });
  };

  useGSAP(() => {
    const section = root.current;
    const media = window.matchMedia(desktopQuery);
    let context, timer, frame, disposed = false, signature = "";

    const navbarHeight = () => {
      const nav = document.querySelector("#navbar, header.nav, .luxe-navigation, header.site-nav");
      return nav && ["fixed", "sticky"].includes(getComputedStyle(nav).position)
        ? Math.ceil(nav.getBoundingClientRect().height) : 0;
    };

    const reset = () => {
      cancelAnimationFrame(frame);
      context?.revert();
      context = undefined;
      controller.current = null;
      diagonal.current = false;
      section.classList.remove("klw-diagonal");
      setAnimated(false);
    };

    const configure = (force = false) => {
      if (disposed) return;
      const height = document.documentElement.clientHeight;
      const nav = navbarHeight();
      const key = [window.innerWidth, height, nav, media.matches].join(":");
      if (!force && key === signature) return;
      signature = key;
      reset();
      if (!media.matches) { syncCarousel(); return; }

      // Measure the full, longest slide before enabling pinning.
      section.classList.add("klw-diagonal");
      viewport.current.scrollLeft = 0;
      if (pin.current.getBoundingClientRect().height > height - nav - 4) {
        section.classList.remove("klw-diagonal");
        syncCarousel();
        return;
      }

      diagonal.current = true;
      setAnimated(true);
      update(0);
      context = gsap.context(() => {
        const photos = cards.current.map(card => card.querySelector(".klw-photo"));
        const copies = cards.current.map(card => card.querySelector(".klw-copy"));
        // CSS owns the identical resting geometry of every slide.
        const center = { xPercent: 0, yPercent: 0, autoAlpha: 1 };
        const enter = { xPercent: 4, yPercent: 7, autoAlpha: 0 };
        const exit = { xPercent: -4, yPercent: -7, autoAlpha: 0 };
        photos.forEach((photo, i) => gsap.set(photo, i === 0 ? center : enter));
        copies.forEach((copy, i) => gsap.set(copy, { y: i === 0 ? 0 : 14, autoAlpha: i === 0 ? 1 : 0 }));

        const tl = gsap.timeline({ paused: true, onUpdate() {
          update(Math.floor((this.time() + STEP - .55) / STEP));
        }});
        // Hold a fully centred image between transitions, including the last slide.
        const clock = { progress: 0 };
        tl.to(clock, { progress: 1, duration: (count - 1) * STEP, ease: "none" }, 0);
        for (let i = 0; i < count - 1; i++) {
          const t = i * STEP + .12;
          tl.to(photos[i], { ...exit, duration: .35, ease: "power2.inOut" }, t);
          tl.to(copies[i], { autoAlpha: 0, y: -14, duration: .35, ease: "power2.out" }, t);
          // No overlap: the next image enters only after the outgoing image is invisible.
          tl.fromTo(photos[i + 1], enter, { ...center, duration: .5, ease: "power2.inOut", immediateRender: false }, t + .43);
          tl.fromTo(copies[i + 1], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .5, ease: "power2.out", immediateRender: false }, t + .43);
        }
        const trigger = ScrollTrigger.create({
          trigger: section,
          start: () => `top ${navbarHeight()}px`,
          end: () => `+=${(count - 1) * window.innerHeight * .85}`,
          pin: pin.current,
          animation: tl,
          scrub: .65,
          anticipatePin: 1,
          invalidateOnRefresh: false,
        });
        controller.current = index => {
          const progress = clamp(index) / (count - 1);
          window.scrollTo({ top: trigger.start + progress * (trigger.end - trigger.start), behavior: "instant" });
          ScrollTrigger.update();
        };
      }, section);
      frame = requestAnimationFrame(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
    };

    const onResize = () => { clearTimeout(timer); timer = setTimeout(() => configure(), 160); };
    const onMotion = () => configure(true);
    configure(true);
    window.addEventListener("resize", onResize);
    media.addEventListener("change", onMotion);
    document.fonts?.ready.then(() => { if (!disposed) configure(true); });
    return () => {
      disposed = true;
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", onMotion);
      reset();
    };
  }, { scope: root });

  const onKey = event => {
    const targets = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: count - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    navigate(targets[event.key]);
  };

  return (
    <section id="why" className="klw-luxe" ref={root} aria-labelledby="klw-heading">
      <div className="klw-stage">
        <div className="klw-pin" ref={pin}>
          <header className="klw-head">
            <h2 id="klw-heading">Why <em>Kolors Luxe?</em></h2>
            <p className="klw-intro">Five Compelling Wellness Values</p>
          </header>
          <div className="klw-viewport" ref={viewport} tabIndex={0} aria-label="Wellness values" onScroll={syncCarousel} onKeyDown={onKey}>
            <div className="klw-strip">
              {values.map((item, i) => (
                <article key={item.title} ref={el => { cards.current[i] = el; }} className="klw-value" aria-labelledby={`klw-value-${i + 1}`} aria-hidden={animated && i !== active ? true : undefined}>
                  <div className="klw-photo">
                    <img src={item.image} alt={item.alt} draggable={false} decoding="async" />
                  </div>
                  <div className="klw-copy">
                    <div className="klw-meta"><span>{pad(i + 1)}</span><i aria-hidden="true" /></div>
                    <h3 id={`klw-value-${i + 1}`}>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <div className="klw-navigation">
            <div>
              <div className="klw-track"><span className="klw-fill" style={{ transform: `scaleX(${(active + 1) / count})` }} /></div>
              <div className="klw-navtext">
                <span className="klw-count" aria-live="polite">{pad(active + 1)} / {pad(count)}</span>
                <span className="klw-navhint">{animated ? "Scroll to explore" : "Swipe or use arrows to explore"}</span>
              </div>
            </div>
            <div className="klw-controls">
              <button className="klw-replay" type="button" onClick={() => navigate(0)} aria-label="Restart wellness gallery">Replay motion</button>
              <button type="button" disabled={active === 0} onClick={() => navigate(active - 1)} aria-label="Previous wellness value"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg></button>
              <button type="button" disabled={active === count - 1} onClick={() => navigate(active + 1)} aria-label="Next wellness value"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></button>
            </div>
          </div>
        </div>
      </div>
      {/* <div className="klw-closing">
        <p className="klw-eyebrow">KOLORS LUXE – YOUR INTERNATIONAL WELLNESS VALUE PARTNER</p>
        <h2>Travel with Purpose. Experience Wellness. <em>Return Refreshed.</em></h2>
        <p className="klw-signoff">PERSONALITY. CONFIDENCE. PRESENCE.</p>
      </div> */}
    </section>
  );
}
