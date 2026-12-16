import React, { useState, useRef } from 'react';
import { homeFaqs } from '../data/homeFaqs.jsx';

const faqs = Object.entries(homeFaqs).flatMap(([category, entries]) => entries.map(({question, answer}) => [category, question, answer]));
import './FAQ.css';

function Icon({ type = 'chevron', className = '' }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {type === 'arrow' ? <><path d="M7 17 17 7"/><path d="M7 7h10v10"/></> : <path d="m6 9 6 6 6-6"/>}
    </svg>
  );
}

export default function FAQ() {
  const categories = [...new Set(faqs.map(row => row[0]))];
  const [category, setCategory] = useState(categories[0]);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const items = faqs.filter(row => row[0] === category);
  const visible = expanded ? items : items.slice(0, 6);
  function selectCategory(value) {
    setCategory(value);
    setExpanded(false);
    setActive(0);
  }
  function onTabKey(event, index) {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % categories.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + categories.length) % categories.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = categories.length - 1;
    else return;
    event.preventDefault();
    selectCategory(categories[next]);
    tabs.current[next]?.focus();
  }
  return (
    <section id="faq" className="luxe-faq" aria-labelledby="luxe-faq-heading">
      <div className="lf-wrap">
        <header className="lf-header">
          <div className="lf-eyebrow">FAQs</div>
          <h2 id="luxe-faq-heading">Frequently Asked <em>Questions</em></h2>
          <p>Find quick answers about treatments, planning, care and travel.</p>
        </header>
        <div className="lf-tabs" role="tablist" aria-label="FAQ categories">
          {categories.map((name, i) => (
            <button key={name} ref={el => { tabs.current[i] = el; }} type="button" role="tab" id={`lf-tab-${i}`} aria-controls="lf-panel" aria-selected={category === name} tabIndex={category === name ? 0 : -1} onClick={() => selectCategory(name)} onKeyDown={e => onTabKey(e, i)}>{name}</button>
          ))}
        </div>
        <div className="lf-layout">
          <aside className="lf-help">
            <img src="/assets/faq-care-team.webp" alt="Illustrative Kolors Luxe reception with flowers and a nameplate" loading="lazy" width="460" height="315" />
            <div className="lf-help-copy">
              <h3>Still have a question?</h3>
              <p>Our care team is here to provide clear and personalised information.</p>
              <a className="lf-contact" href="#contact">Talk to our care team <Icon type="arrow" /></a>
            </div>
          </aside>
          <div className="lf-panel" id="lf-panel" role="tabpanel" aria-labelledby={`lf-tab-${categories.indexOf(category)}`}>
            <div className="lf-list" id="faq-list">
              {visible.map((row, i) => (
                <article key={`${category}-${i}`} className={`lf-item${active === i ? ' is-open' : ''}`}>
                  <h3><button type="button" className="lf-question" id={`lf-q-${i}`} aria-expanded={active === i} aria-controls={`lf-a-${i}`} onClick={() => setActive(active === i ? -1 : i)}><span>{row[1]}</span><Icon className="lf-chevron" /></button></h3>
                  <div className="lf-answer" id={`lf-a-${i}`} aria-labelledby={`lf-q-${i}`} hidden={active !== i}>{row[2]}</div>
                </article>
              ))}
            </div>
            {items.length > 6 && <div className="lf-more-wrap"><button type="button" className="lf-more" aria-controls="faq-list" aria-expanded={expanded} onClick={() => { if (expanded && active >= 6) setActive(-1); setExpanded(v => !v); }}>{expanded ? 'Show fewer questions' : 'Show more questions'} <Icon className={expanded ? 'lf-up' : ''} /></button></div>}
            {/* <a className="lf-source" href="https://kolorsluxe.com/#faq">See original website FAQs</a> */}
          </div>
        </div>
      </div>
    </section>
  );
}
