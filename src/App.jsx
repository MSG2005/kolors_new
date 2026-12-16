import React, { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP } from './motion';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import WhyChoose from './components/WhyChoose';
import Treatments from './components/Treatments';
import Journey from './components/Journey';
import Stories from './components/Stories';
import FAQ from './components/FAQ';
import Footer from './components/Footer';
import WhatsApp from './components/WhatsApp';

export default function App() {
  const scope = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {

      gsap.from('.bento .tile', {
        y: 24,
        opacity: 0,
        stagger: 0.12,
        duration: 0.65,
        scrollTrigger: {
          trigger: '.bento',
          start: 'top 90%',
          once: true
        }
      });

      if (
        scope.current.querySelector('.footer') &&
        scope.current.querySelector('.endcap')
      ) {
        gsap.fromTo(
          '.footer',
          { '--curve': '90px' },
          {
            '--curve': '20px',
            scrollTrigger: {
              trigger: '.endcap',
              start: 'top 90%',
              end: 'bottom bottom',
              scrub: 1
            }
          }
        );
      }
    });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => mm.revert();

  }, { scope });

  return (
    <div ref={scope}>

      <Navbar />

      <main>
        <Hero ready={true} />
        <Treatments />
        <WhyChoose />
        <Journey />
        <Stories />
        <FAQ />
        <Footer />
      </main>

      <WhatsApp />

    </div>
  );
}