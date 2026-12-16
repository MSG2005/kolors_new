import React, { useRef } from 'react';
import { gsap, useGSAP } from '../motion';
import './Hero.css';

export default function Hero({ ready = true }) {
  const root = useRef(null);

  useGSAP(() => {
    if (!ready) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      tl.from('.luxe-hero-copy > *', { y: 16, opacity: 0, duration: .65, stagger: .09 })
        .from('.luxe-hero-visual img', { opacity: 0, duration: .9 }, 0.1);
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [ready], revertOnUpdate: true });

  return (
    <section ref={root} id="home" className="hero hero-luxe luxe-hero-redesign" aria-labelledby="luxe-hero-title">
      <div className="luxe-hero-visual">
        <img src={`${import.meta.env.BASE_URL}assets/hero-background.png`} alt="Illustrative treatment display: Hair Restoration, Skin Rejuvenation and Weight Management" fetchPriority="high" width="872" height="675" />
      </div>
      <div className="luxe-hero-inner">
        <div className="luxe-hero-copy">
          <div className="luxe-hero-eyebrow">For International Patients</div>
          <h1 id="luxe-hero-title">Advanced Hair Restoration, Non-Invasive Weight Loss<br className="luxe-hero-break" /> <em>& Skin Treatments in India</em></h1>
          <p>Experience precision-driven hair transplantation, advanced aesthetic skin treatments, and doctor-supervised weight loss programs at Kolors Luxe India’s trusted destination for safe, affordable and result-oriented transformation.</p>
          <div className="luxe-hero-actions">
            <a className="luxe-hero-book" href="#contact">Book Your Consultation<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" /></svg></a>
            <a className="luxe-hero-watch" href="#stories"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/></svg>Client Testimonials</a>
          </div>
        </div>
      </div>
      <svg className="luxe-hero-wave" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#ead4c1" d="M0 16C220 70 360 0 580 12S1080 87 1440 18V64H0Z"/>
        <path fill="var(--ivory, #F5F0E9)" d="M0 46C230 84 390 30 610 35S1100 90 1440 38V64H0Z"/>
      </svg>
    </section>
  );
}
