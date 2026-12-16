import React, { useRef, useState } from 'react';
import { gsap, useGSAP } from '../motion';
import './Navbar.css';

export default function Navbar() {
  const headerRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useGSAP(() => {
    const header = headerRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const desktop = window.matchMedia('(min-width: 1200px)');
    let last = Math.max(0, window.scrollY), hidden = false;
    let solid = last > 24;
    setScrolled(solid);
    gsap.set(header, { x: 0, xPercent: 0, y: 0, yPercent: 0 });
    const move = (hide) => {
      if (hidden === hide) return;
      hidden = hide;
      gsap.to(header, { yPercent: hide ? -105 : 0, duration: reduced ? 0 : 0.3, ease: 'power2.out', overwrite: 'auto' });
    };
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if ((y > 24) !== solid) { solid = y > 24; setScrolled(solid); }
      if (y <= 100 || open || header.contains(document.activeElement)) { move(false); last = y; return; }
      if (Math.abs(y - last) >= 8) { move(y > last); last = y; }
    };
    const onResize = () => { last = Math.max(0, window.scrollY); move(false); if (desktop.matches) setOpen(false); onScroll(); };
    const onFocus = () => move(false);
    const onKey = (e) => { if (e.key === 'Escape' && open) { setOpen(false); menuRef.current?.focus(); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    header.addEventListener('focusin', onFocus);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      header.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onKey);
      gsap.killTweensOf(header);
    };
  }, { scope: headerRef, dependencies: [open], revertOnUpdate: true });
  const close = () => setOpen(false);
  return (
    <header ref={headerRef} id="navbar" className={`nav ${open ? 'open' : ''} ${scrolled ? 'nav-scrolled' : 'nav-transparent'}`}>
      <div className="luxe-nav-inner">
        <a className="reference-logo" href="#home" aria-label="Kolors Luxe home" onClick={close}>
          <video className="header-logo-video" autoPlay loop muted playsInline preload="auto" disablePictureInPicture aria-hidden="true" src={`${import.meta.env.BASE_URL}assets/logo-transparent.webm`} />
        </a>
        <nav id="main-navigation" aria-label="Main navigation" onClick={close}>
          <a href="#home">Home</a>
          <a href="#packages">Hair Restoration</a>
          <a href="#packages">Non-Invasive Weight Loss</a>
          <a href="#journey">Skin Treatments</a>
          <a href="#why">Travel Information</a>
          <a href="#faq">FAQs</a>
          <a className="btn nav-mobile-book" href="#contact" onClick={close}>Book a Consultation <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></a>
        </nav>
        <a className="btn nav-desktop-book" href="#contact" onClick={close}>Book a Consultation <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></a>
        <button ref={menuRef} className="menu" type="button" aria-expanded={open} aria-controls="main-navigation" aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(v => !v)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{open ? <path d="m6 6 12 12M18 6 6 18"/> : <path d="M3 6h18M3 12h18M3 18h18"/>}</svg>
        </button>
      </div>
    </header>
  );
}
