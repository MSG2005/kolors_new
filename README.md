# Kolors Luxe — React homepage

Vite + React, with GSAP and ScrollTrigger. A migration of the corrected homepage prototype, using editable JSX, local image assets and the supplied design references. Not a production deployment or a copy of the original private React repository.

## Run locally

Use Node.js 20+ (22 recommended). From the folder containing package.json:

```sh
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

```sh
npm run build
npm run preview
```

The build output is `dist/`. Do not upload `src/` directly to static hosting.

## Structure

- `src/components/`: separate header, hero, bento, rising treatment cards, care package tabs, ten-stage journey dial, combined testimonials, FAQ, CTA/footer and WhatsApp components.
- `src/data.js`: package, journey and FAQ content.
- `src/styles.css`: responsive design and brand tokens.
- `src/motion.js`: GSAP plugin registration.
- `public/assets/`: extracted local images and animated logo.

## Before publishing

- The supplied corrected HTML is the implementation baseline; generated concept images are not pixel-perfect website specifications. The hero's green buttons follow the latest approved reference. Photographic assets reconstructed from mockups are illustrative, not verified facility or patient photography. Replace with approved originals when available.
- Testimonials: the two written excerpt tiles are from the same supplied written review and are not attributed to the video speakers. Confirm testimonial permissions and exact video captions before publishing. The fourth YouTube thumbnail is remote; video links open YouTube.
- The FAQ text is carried over from the prototype and must be checked against the live approved FAQs. The consultation link points to the existing website's booking anchor, not a connected CRM or a new form. Confirm this anchor and all treatment routes before launch.
- This is the complete redesigned homepage project, not an implementation of all internal website pages. External links lead to existing site pages. The footer uses the existing prototype contact address, marketing@kolorsluxe.com.
- Dependency installation and browser testing could not be performed in this environment because npm registry DNS was unavailable. No lockfile is included; use npm install (not npm ci) for initial setup. Verify npm run build and test interactive effects locally.
- The GSAP effects are custom adaptations of the described animations, not Annnimate's licensed source components.
