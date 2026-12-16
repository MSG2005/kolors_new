import React, { useRef, useState, useEffect } from "react";
import "./Stories.css";

const stories = [
  { id: "GZax5ImXzMg", title: "Patient Experience 1" },
  { id: "DUE43Qk71A8", title: "Patient Experience 2" },
  { id: "c8ceEoQi1lU", title: "Patient Experience 3" },
  { id: "crVHSBNL_6Y", title: "Patient Experience 4" },
];

function Arrow({ direction = "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={direction === "left" ? { transform: "rotate(180deg)" } : undefined}
    >
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </svg>
  );
}

export default function Stories() {
  const track = useRef(null);
  const positions = useRef([0]);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [playing, setPlaying] = useState(null);

  useEffect(() => {
    const el = track.current;
    if (!el) return;

    const sync = () => {
      const values = positions.current;
      const nearest = values.reduce(
        (best, x, i) =>
          Math.abs(x - el.scrollLeft) < Math.abs(values[best] - el.scrollLeft) ? i : best,
        0
      );
      setPage(nearest);
    };

    const measure = () => {
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      const cards = Array.from(el.children);
      const first = cards[0]?.offsetLeft || 0;
      const values = cards.map((card) => Math.min(max, Math.max(0, card.offsetLeft - first)));
      positions.current = [...new Set(values.map(Math.round))];
      if (!positions.current.length) positions.current = [0];
      setPageCount(positions.current.length);
      sync();
    };

    measure();
    el.addEventListener("scroll", sync, { passive: true });
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    window.addEventListener("resize", measure);

    return () => {
      observer?.disconnect();
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const go = (index) => {
    const next = Math.max(0, Math.min(positions.current.length - 1, index));
    track.current?.scrollTo({
      left: positions.current[next],
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <section id="stories" className="luxe-patient-stories" aria-labelledby="luxe-stories-title">
      <div className="lps-shell">
        <header className="lps-heading">
          <div className="lps-eyebrow">Video testimonials</div>
          <h2 id="luxe-stories-title">Hear Our Customer&apos;s Experience</h2>
          <p>
            Watch individual patient experiences with Kolors Luxe. Treatment outcomes and
            experiences may vary.
          </p>
          <div className="lps-controls">
            <button
              className="lps-arrow lps-prev"
              type="button"
              aria-label="Previous stories"
              aria-controls="lps-track"
              disabled={page === 0}
              onClick={() => go(page - 1)}
            >
              <Arrow direction="left" />
            </button>
            <button
              className="lps-arrow lps-next"
              type="button"
              aria-label="Next stories"
              aria-controls="lps-track"
              disabled={page >= pageCount - 1}
              onClick={() => go(page + 1)}
            >
              <Arrow />
            </button>
          </div>
        </header>

        <div className="lps-carousel" aria-label="Patient video stories" aria-roledescription="carousel">
          <div
            id="lps-track"
            ref={track}
            className="lps-track"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                go(page + (e.key === "ArrowRight" ? 1 : -1));
              }
            }}
          >
            {stories.map((story, i) => {
              const thumb = `https://i.ytimg.com/vi/${story.id}/maxresdefault.jpg`;
              return (
                <article
                  className="lps-card"
                  key={story.id}
                  aria-label={`${i + 1} of ${stories.length}: ${story.title}`}
                >
                  <div className="lps-media">
                    {playing === story.id ? (
                      <>
                        <iframe
                          title={`${story.title} patient video`}
                          src={`https://www.youtube-nocookie.com/embed/${story.id}?autoplay=1&playsinline=1&rel=0`}
                          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                        <button
                          type="button"
                          className="lps-close"
                          aria-label="Close video"
                          onClick={() => setPlaying(null)}
                        >
                          ×
                        </button>
                      </>
                    ) : (
                      <button
                        className="lps-poster"
                        type="button"
                        aria-label={`Play ${story.title} video`}
                        onClick={() => setPlaying(story.id)}
                      >
                        <img
                          src={thumb}
                          alt={`${story.title} video thumbnail`}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            const img = e.currentTarget;

                            if (img.dataset.fallback === "2") return;

                            if (img.dataset.fallback === "1") {
                              img.dataset.fallback = "2";
                              img.src = `https://i.ytimg.com/vi/${story.id}/hqdefault.jpg`;
                            } else {
                              img.dataset.fallback = "1";
                              img.src = `https://i.ytimg.com/vi/${story.id}/sddefault.jpg`;
                            }
                          }}
                        />
                        <span className="lps-play" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l12-7z" />
                          </svg>
                        </span>
                        <span className="lps-watch">▶ &nbsp; Watch Story</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
