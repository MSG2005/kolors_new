import React, { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "../motion";
import "./Treatments.css";

const treatments = [
  {
    title: "Hair Restoration",
    description:
      "Personalised hair restoration based on your hair loss concerns and clinical suitability.",
    tags: [
      "Hair & Hairline Assessment",
      "Hair Transplantation",
      "Non-Surgical Restoration"
    ],
    image: "/assets/12e153422833.webp",
    alt: "Illustrative hair restoration portrait",
    href: "https://kolorsluxe.com/hair-care"
  },
  {
    title: "Non-Invasive Weight Loss",
    description:
      "Personalised non-invasive weight management based on your individual clinical assessment.",
    tags: [
      "Weight Management",
      "Nutrition & Lifestyle",
      "Body Contouring"
    ],
    image: "/assets/bf3834fb75a8.webp",
    alt: "Illustrative body contouring portrait",
    href: "https://kolorsluxe.com/body-glow"
  },
  {
    title: "Skin Treatments",
    description:
      "Personalised skin care based on your skin concerns and clinical assessment.",
    tags: [
      "Acne & Scars",
      "Pigmentation",
      "Skin Texture",
      "Skin Rejuvenation"
    ],
    image: "/assets/2ec8b9607cc1.webp",
    alt: "Illustrative skin rejuvenation portrait",
    href: "https://kolorsluxe.com/glow-hub"
  }
];

const COUNT = treatments.length;
const TAU = Math.PI * 2;

const wrap = (n) => ((n % COUNT) + COUNT) % COUNT;
const clamp = (n) => Math.max(0, Math.min(COUNT - 1, n));
const format = (n) => String(n).padStart(2, "0");

function Arrow({ direction = "right" }) {
  const paths = {
    right: "M5 12h14m-7-7 7 7-7 7",
    up: "M12 19V5m-7 7 7-7 7 7",
    down: "M12 5v14m-7-7 7 7 7-7"
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[direction]} />
    </svg>
  );
}

export default function Treatments() {
  const root = useRef(null);
  const orbit = useRef(null);
  const track = useRef(null);
  const photos = useRef([]);
  const copy = useRef(null);
  const explore = useRef(null);
  const underline = useRef(null);
  const controller = useRef(null);

  const gesture = useRef(null);
  const suppressClick = useRef(false);

  const [active, setActive] = useState(0);
  const [scrollEnabled, setScrollEnabled] = useState(false);

  useGSAP(
    (context, contextSafe) => {
      const section = root.current;

      const layout = section.querySelector(
        ".luxe-arc-layout"
      );

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );

      const model = { position: 0 };

      let target = 0;
      let selected = 0;
      let tween;
      let trigger;
      let resizeTimer;
      let scrollTween;

      let mode = "manual";
      let isScrollEnabled = false;
      let measuring = false;
      let hovered = false;
      let focused = false;
      let geometry;

      const navHeight = () =>
        document.getElementById("navbar")?.offsetHeight || 0;

      /* =========================================
         FULL CIRCULAR ORBIT GEOMETRY
      ========================================= */

      const measure = () => {
        const w = orbit.current.clientWidth;
        const h = orbit.current.clientHeight;

        const diameter = Math.min(w * 0.57, h * 0.76);
        const radius = Math.min(w * 0.255, h * 0.33);

        const cx = Math.min(
          w * 0.65,
          w - radius - diameter * 0.17 - 5
        );

        geometry = {
          cx,
          cy: h / 2,
          radius,
          diameter
        };

        track.current.setAttribute(
          "viewBox",
          `0 0 ${w} ${h}`
        );

        const circle = track.current.querySelector("circle");

        circle.setAttribute("cx", cx);
        circle.setAttribute("cy", h / 2);
        circle.setAttribute("r", radius);
      };

      /* =========================================
         CONTINUOUS CIRCULAR IMAGE MOVEMENT
      ========================================= */

      const draw = () => {
        if (!geometry) return;

        const { cx, cy, radius, diameter } = geometry;

        photos.current.forEach((node, i) => {
          if (!node) return;

          const angle =
            ((i - model.position) * TAU) / COUNT;

          const front = (1 + Math.cos(angle)) / 2;

          const scale =
            0.29 + 0.71 * Math.pow(front, 2.35);

          const x =
            cx - radius * Math.cos(angle) - diameter / 2;

          const y =
            cy + radius * Math.sin(angle) - diameter / 2;

          node.style.width = `${diameter}px`;
          node.style.height = `${diameter}px`;

          node.style.transform = `
            translate(${x}px, ${y}px)
            scale(${scale})
          `;

          node.style.opacity = String(
            0.88 + 0.12 * front
          );

          node.style.zIndex = String(
            10 + Math.round(front * 90)
          );
        });

        const index = wrap(Math.round(model.position));

        if (selected !== index) {
          selected = index;
          setActive(index);
        }
      };

      /* =========================================
         GSAP ROTATION
      ========================================= */

      const animate = contextSafe(
        (position, duration = 0.75) => {
          target = position;

          tween?.kill();

          if (reduced.matches || duration === 0) {
            model.position = position;
            draw();
            return;
          }

          tween = gsap.to(model, {
            position,
            duration,
            ease: "power2.inOut",
            overwrite: true,
            onUpdate: draw
          });
        }
      );

      /* =========================================
         SCROLLTRIGGER SYNCHRONISATION
      ========================================= */

      const sync = (self) => {
        if (measuring) return;
        target = self.progress * (COUNT - 1);
      };

      /* =========================================
         BUTTON AND IMAGE NAVIGATION
      ========================================= */

      const select = contextSafe((index) => {
        if (isScrollEnabled && trigger) {
          const next = clamp(index);

          scrollTween?.kill();

          const scroll = {
            y: window.scrollY
          };

          const destination =
            trigger.start +
            (trigger.end - trigger.start) *
            (next / (COUNT - 1));

          scrollTween = gsap.to(scroll, {
            y: destination,
            duration: 0.65,
            ease: "power2.inOut",

            onUpdate: () => {
              window.scrollTo({
                top: scroll.y,
                behavior: "instant"
              });

              ScrollTrigger.update();
            }
          });
        } else {
          animate(index);
        }
      });

      const move = (delta) => {
        select(Math.round(target) + delta);
      };

      const choose = (index) => {
        if (isScrollEnabled) {
          select(index);
        } else {
          const current = Math.round(target);

          let delta = wrap(index - wrap(current));

          if (delta > COUNT / 2) {
            delta -= COUNT;
          }

          select(current + delta);
        }
      };

      const advance = () => {
        if (
          isScrollEnabled &&
          trigger &&
          Math.round(target) >= COUNT - 1
        ) {
          scrollTween?.kill();

          window.scrollTo({
            top: trigger.end + 32,
            behavior: "smooth"
          });

          return;
        }

        move(1);
      };

      controller.current = {
        move,
        select: choose,
        advance
      };

      /* =========================================
         RESPONSIVE SCROLL ANIMATION
      ========================================= */

      const configure = contextSafe(() => {
        if (!root.current) return;

        measuring = true;

        const probe = document.createElement("div");
        probe.style.cssText =
          "position:fixed;visibility:hidden;pointer-events:none;height:100svh;width:0";
        document.body.appendChild(probe);
        const viewport =
          probe.getBoundingClientRect().height || window.innerHeight;
        probe.remove();

        const available = Math.max(0, viewport - navHeight() - 12);
        section.style.setProperty("--arc-available", `${available}px`);

        // Exclude the existing panel's pin spacer from the fit test.
        const spacer = layout.parentElement;
        const pinExtra =
          mode === "panel" && spacer?.classList.contains("pin-spacer")
            ? Math.max(0, spacer.offsetHeight - layout.offsetHeight)
            : 0;

        const naturalHeight = section.offsetHeight - pinExtra;

        const nextMode = reduced.matches
          ? "manual"
          : naturalHeight <= available
            ? "section"
            : layout.offsetHeight <= available
              ? "panel"
              : "flow";

        if (nextMode !== mode || (nextMode !== "manual" && !trigger)) {
          const previousPosition = model.position;

          scrollTween?.kill();
          tween?.kill();
          trigger?.kill(true);
          trigger = null;

          mode = nextMode;
          isScrollEnabled = mode !== "manual";
          setScrollEnabled(isScrollEnabled);

          if (isScrollEnabled) {
            const candidate = mode === "section" ? section : layout;
            const shouldPin = mode !== "flow";

            // One GSAP tween, continuously controlled by scroll progress.
            const rotation = gsap.fromTo(
              model,
              { position: 0 },
              {
                position: COUNT - 1,
                duration: 1,
                ease: "none",
                paused: true,
                immediateRender: false,
                onUpdate: draw
              }
            );

            trigger = ScrollTrigger.create({
              trigger: candidate,
              animation: rotation,
              scrub: 0.35,
              pin: shouldPin ? candidate : false,
              pinSpacing: shouldPin,
              start: shouldPin
                ? () => `top ${navHeight()}px`
                : "top 85%",
              end: shouldPin
                ? () => `+=${Math.max(500, Math.round(window.innerHeight * 1.12))}`
                : () => `bottom ${navHeight()}px`,
              anticipatePin: shouldPin ? 1 : 0,
              invalidateOnRefresh: true,
              refreshPriority: 10,
              onUpdate: sync,
              onRefresh: sync
            });
          } else {
            model.position = target = wrap(Math.round(previousPosition));
          }
        }

        measuring = false;
        measure();
        draw();

        if (trigger) {
          ScrollTrigger.sort();
          ScrollTrigger.refresh();
          sync(trigger);
        }
      });

      /* =========================================
         SCREEN RESIZE HANDLING
      ========================================= */

      const onResize = () => {
        clearTimeout(resizeTimer);

        resizeTimer = setTimeout(configure, 140);
      };

      const resizeObserver = new ResizeObserver(() => {
        measure();
        draw();
      });

      resizeObserver.observe(orbit.current);

      measure();
      draw();
      configure();

      window.addEventListener("resize", onResize);

      reduced.addEventListener("change", configure);

      /* Stop programmatic scrolling when user scrolls */

      const interrupt = () => {
        scrollTween?.kill();
      };

      window.addEventListener("wheel", interrupt, {
        passive: true
      });

      window.addEventListener("touchstart", interrupt, {
        passive: true
      });

      /* =========================================
         GSAP TEXT UNDERLINE
      ========================================= */

      const line = underline.current;
      const button = explore.current;

      gsap.set(line, {
        x: 0,
        xPercent: -101
      });

      const showLine = contextSafe(() => {
        if (reduced.matches) {
          gsap.set(line, {
            x: 0,
            xPercent: 0
          });

          return;
        }

        gsap.fromTo(
          line,
          {
            x: 0,
            xPercent: -101
          },
          {
            x: 0,
            xPercent: 0,
            duration: 0.36,
            ease: "power2.out",
            overwrite: true
          }
        );
      });

      const hideLine = contextSafe(() => {
        gsap.to(line, {
          x: 0,
          xPercent: 101,
          duration: reduced.matches ? 0 : 0.32,
          ease: "power2.in",
          overwrite: true
        });
      });

      const enter = () => {
        hovered = true;
        showLine();
      };

      const leave = () => {
        hovered = false;

        if (!focused) hideLine();
      };

      const focus = () => {
        focused = true;

        if (!hovered) showLine();
      };

      const blur = () => {
        focused = false;

        if (!hovered) hideLine();
      };

      button.addEventListener("pointerenter", enter);
      button.addEventListener("pointerleave", leave);
      button.addEventListener("focus", focus);
      button.addEventListener("blur", blur);

      /* =========================================
         CLEANUP
      ========================================= */

      return () => {
        clearTimeout(resizeTimer);

        tween?.kill();
        scrollTween?.kill();
        trigger?.kill(true);

        resizeObserver.disconnect();

        window.removeEventListener("resize", onResize);

        reduced.removeEventListener("change", configure);

        window.removeEventListener("wheel", interrupt);

        window.removeEventListener(
          "touchstart",
          interrupt
        );

        button.removeEventListener("pointerenter", enter);
        button.removeEventListener("pointerleave", leave);
        button.removeEventListener("focus", focus);
        button.removeEventListener("blur", blur);

        section.style.removeProperty("--arc-available");

        controller.current = null;
      };
    },
    { scope: root }
  );

  /* =========================================
     TREATMENT TEXT TRANSITION
  ========================================= */

  useGSAP(
    () => {
      if (
        copy.current &&
        !window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
      ) {
        gsap.fromTo(
          copy.current,
          {
            opacity: 0,
            y: 9
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            ease: "power2.out"
          }
        );
      }
    },
    {
      scope: root,
      dependencies: [active],
      revertOnUpdate: true
    }
  );

  return (
    <section
      ref={root}
      id="treatments"
      className="luxe-arc"
      aria-labelledby="treatment-heading"
      aria-roledescription="carousel"
    >
      <div className="luxe-arc-inner">

        {/* Section heading */}

        <header className="luxe-arc-heading">
          <div className="luxe-arc-eyebrow">
            Our Treatments
          </div>

          <h2 id="treatment-heading">
            Hair Restoration, Non-Invasive Weight Loss & Skin Treatments
          </h2>
        </header>

        <div className="luxe-arc-layout">

          {/* Treatment information */}

          <div className="luxe-arc-information">

            <div
              className="luxe-arc-copy-stack"
              aria-live="polite"
              aria-atomic="true"
            >
              {treatments.map((treatment, i) => (
                <div
                  key={treatment.title}
                  ref={i === active ? copy : null}
                  className="luxe-arc-copy"
                  data-active={i === active}
                  aria-hidden={i !== active}
                  inert={i !== active ? true : undefined}
                >
                  <span className="luxe-arc-number">
                    {format(i + 1)}
                  </span>

                  <h3>{treatment.title}</h3>

                  <p>{treatment.description}</p>

                  <div className="luxe-arc-tags">
                    {treatment.tags.map((tag) => (
                      <span className="luxe-arc-tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Aligned buttons */}

            <div
              className="luxe-arc-controls"
              aria-label="Treatment navigation"
            >
              <a
                className="luxe-arc-link"
                href={treatments[active].href}
                aria-label={`Explore ${treatments[active].title}`}
              >
                Explore treatment

                <Arrow direction="right" />
              </a>

              <button
                ref={explore}
                className="arc-explore"
                type="button"
                onClick={() =>
                  controller.current?.advance()
                }
              >
                <span className="arc-explore-text">

                  {scrollEnabled
                    ? active === COUNT - 1
                      ? "Continue scrolling"
                      : "Scroll to explore"
                    : "Tap to explore"}

                  <span
                    className="arc-underline"
                    aria-hidden="true"
                  >
                    <span ref={underline} />
                  </span>

                </span>

                <Arrow
                  direction={
                    scrollEnabled ? "down" : "right"
                  }
                />
              </button>
            </div>

          </div>

          {/* Full circular image orbit */}

          <div
            className="luxe-arc-orbit"
            ref={orbit}

            onPointerDown={(e) => {
              suppressClick.current = false;

              gesture.current = {
                x: e.clientX,
                y: e.clientY
              };
            }}

            onPointerCancel={() => {
              gesture.current = null;
            }}

            onPointerUp={(e) => {
              const start = gesture.current;

              gesture.current = null;

              if (!start) return;

              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;

              if (
                Math.abs(dx) > 40 &&
                Math.abs(dx) > Math.abs(dy) * 1.25
              ) {
                suppressClick.current = true;

                controller.current?.move(
                  dx < 0 ? 1 : -1
                );
              }
            }}

            onClickCapture={(e) => {
              if (suppressClick.current) {
                e.preventDefault();
                e.stopPropagation();

                suppressClick.current = false;
              }
            }}
          >
            <svg
              ref={track}
              className="luxe-arc-track"
              aria-hidden="true"
            >
              <circle
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {treatments.map((item, i) => (
              <button
                type="button"
                key={item.title}

                ref={(el) => {
                  photos.current[i] = el;
                }}

                className={`luxe-arc-photo photo-${i}`}

                onClick={() =>
                  controller.current?.select(i)
                }

                aria-label={`Show ${item.title}`}
                aria-pressed={active === i}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                />
              </button>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}