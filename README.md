# Armure: marketing site

Single-page site for Armure paint protection film. It keeps the section order of armureppf.com, with a new hero: the interactive 3D demo ported from `reference/index.html`. All text is pre-rendered to static HTML so search engines can read it.

**Stack:** Vite · React 19 · TypeScript · Tailwind CSS v4 · three.js via @react-three/fiber + drei · GSAP (reveal animations only, loaded on demand). Static output, deploys anywhere.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build + static pre-render → dist/
npm run preview    # serve dist/ at http://localhost:4173
npm run typecheck
```

Node 20 or newer.

---

## Placeholders to replace

| What | Where | How |
|---|---|---|
| **Logo** | `public/ArmureLogo.webp` (master, transparent) | Already the real logo. If it changes, replace the file and run `npm run logo` (regenerates `public/brand/logo.webp`, favicon, apple-touch icon), then `npm run posters` for the OG image. |
| **Partner logos** | `src/sections/Partners.tsx` | Drop monochrome SVGs in `public/partners/` and set `logo: '/partners/basf.svg'` per entry. Entries without a logo show the name as text. |
| **TPU pellets image** | `src/sections/Partners.tsx` | Set `src` on the `ImageSlot` (e.g. `/partners/tpu-pellets.webp`). |
| **About background image** | `src/sections/About.tsx` | Set `src` on the `ImageSlot`. It is dimmed automatically. |
| **Product images (×7)** | `src/data/films.ts` → `image` | Add photos to `public/products/` and set e.g. `image: '/products/ultra.webp'`. **Use real installs, not stock supercar photos.** |
| **Full-width car image** | `src/sections/ImageBand.tsx` | Set `src`. |
| **Spec values** | `src/data/films.ts` | Every unknown value is `null` with a `// TBC:` comment, and shows as "TBC". Search the file for `TBC`. Currently TBC: thickness for all films except Ultra Plus; warranty for Gloss Black, Matte and Window Film; finish for Platinum and Window Film. |
| **"View more" links** | `src/data/films.ts` → `moreHref` | Currently jump to the comparison table. Point them at product pages or PDFs when they exist. |
| **Social links** | `src/config/site.ts` → `social` | Facebook and Instagram point at the generic home pages. WhatsApp uses `contact.whatsapp`. |
| **Warranty terms link** | `src/config/site.ts` → `warrantyTermsUrl` | Currently `#`. |
| **Installer list** | `src/data/installers.json` | 3 dummy entries (555 numbers, example.com sites). Keep the same fields. |
| **Contact form** | `src/sections/Contact.tsx` → `submitContact()` | **Stub: logs to the console, sends nothing.** Wire to Formspree, Netlify Forms or your own endpoint. |
| **Contact details / tagline** | `src/config/site.ts` | Phone, email, address, WhatsApp number. |
| **Podcast video** | `src/sections/Podcast.tsx` | PakWheels podcast (YouTube `6w13W0xGCoU`). Thumbnail is self-hosted at `public/podcast/thumbnail.webp`; the YouTube player (youtube-nocookie) only loads when the visitor presses play. To swap videos, change `VIDEO_ID`/`VIDEO_TITLE` and replace the thumbnail. |
| **Domain** | `index.html`, `public/robots.txt`, `public/sitemap.xml` | Canonical/OG URLs assume `https://armureppf.com`. |

---

## Hero: the 3D demo

Ported from `reference/index.html`, which stays in the repo as the reference.

```
src/hero/
  Hero.tsx          section: poster image, lazy canvas, UI overlay (captions, story progress)
  HeroCanvas.tsx    <Canvas>: DPR cap, PerformanceMonitor, pauses offscreen
  HeroScene.tsx     the port: studio env, lights, floor, OrbitControls, setupCar(), rocks, dust, chips, story loop
  filmMaterial.ts   film ShaderMaterial (GLSL verbatim from the prototype)
  stages.ts         story chapters (captions) + timings
  store.ts          state shared between the 3D loop and the DOM overlay
  CaptureView.tsx   frozen render used by the poster script
```

- **Story with a play button.** The prototype's With/Without/Replay buttons are replaced by one ~38 s story in two acts on the same car, with a thin chapter bar showing progress. The hero opens on a title slide ("The Ultimate Protection") with the car turning and a **Play the story** button pinned to the car (the 3D loop projects the car's centre to screen each frame and moves the button there; before the 3D loads it sits where the car is in the poster). Play starts the slideshow from the beginning (and loads the 3D if it hasn't loaded yet). At the end the story holds on "Not a mark." with a **Replay** button. Playback state is `playback` in `store.ts` (`idle` / `playing` / `done`); the loop in `HeroScene.tsx` holds the clock at 0 while idle.
  - **Act 1, "Your car without Armure PPF"** (title slide), then The road, then "Chipped." The hits become white chips.
  - **Act 2, "Your car with Armure PPF"** (title slide; the chips clear and the film goes on), then "Engineered in layers", the same storm, then "Not a mark." The result line quotes act 1's real chip count.
  - **Engineered in layers** (`CarLayers.tsx`, layer list in `layers.ts`): seven car-sized 3D sheets rise out of the car, top coat first, and stack above it. The sheets are self-healing top coat, TPU film core, adhesive, clear coat, base paint, primer and metal; each has real thickness and a gentle panel curve. Leader-line labels line up beside them, and the camera looks down from higher so the sheet surfaces read. Then the sheets sink back into the body. Phase timings are in `LAYER_TIMING` in `stages.ts`; sheet size, spacing and curvature are constants at the top of `CarLayers.tsx`.
  - During the payoff and layers chapters the camera eases to the front three-quarter view so the chips (or their absence) are visible, then auto-rotate resumes.
  - Captions are centred, title-slide style, and play as slides (`HeroCaption.tsx`, CSS keyframes in `index.css` under "Slide-show captions"). Headlines rise word by word, the payoff headlines stamp in letter by letter (red for "Chipped.", mustard for "Not a mark."), an outlined chapter number slides in behind, and a diagonal mustard wipe marks each act change. Reduced motion shows plain text.
  - Chapter copy and timings are in `stages.ts`. To show only the protected run, set `STORY.act2` to 0 and drop chapters 1–3.
- **Car:** `public/car.glb`, the Mercedes-Benz 300 SL Gullwing by Lexyc16 (CC BY 4.0). The licence requires attribution: the credit line is in the footer (`src/sections/Footer.tsx`). Keep it while this model is used. Paint meshes are found by material name (`/paint|main_color|carbody/i`), and the prototype's orientation logic is kept. Verified: the car faces +x, rocks hit the front, and the film covers both `main_color` meshes.
- **Faithful colours:** `<Canvas legacy>` turns off three.js colour management, and light intensities are ×π. This matches the prototype's three r128 rendering; it was compared side by side.
- **Deviations from the prototype, all small:**
  - rock and chip geometry is pooled
  - a soft gradient sits behind the bottom captions for legibility
  - very narrow portrait screens use a 58° lens so the car's nose stays in frame
- **Scrolling:** the hero never traps the page. Wheel zoom is off (the story sets the camera distance), and on touch screens vertical swipes scroll the page while horizontal drags turn the car (`touch-action: pan-y`). When the story ends, **Replay** and **Explore Armure** (jumps to the podcast section) appear.
- **Reduced motion:** no auto-rotate, no dust or rocks; the hero shows the final "Not a mark." state.
- **No WebGL:** the poster image plus the result caption.

### Model optimisation

The source file is in `models-src/` (not deployed). Re-optimise with:

```bash
npx @gltf-transform/cli optimize models-src/mercedes-300sl-source.glb public/car.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --palette false
```

The result is **3.49 MB → 526 KB**. Meshopt is decoded by drei's `useGLTF` with no external decoder download. Keep `--palette false`, because palette merging renames materials and breaks paint detection.

### Poster and OG image

Rendered from the real scene:

```bash
npm run build && npm run preview   # terminal 1
npm run posters                    # terminal 2
npm run build                      # copy the new images into dist/
```

This writes `public/hero/poster.webp`, `poster-mobile.webp` and `public/og-image.jpg`. Re-run it after changing the scene or the logo.

---

## Performance

- The 3D chunk (~270 KB gzipped) and the model (526 KB) load after first paint: on the first interaction, or 2.5 s after page load. Until then the poster shows.
- Pixel ratio is capped at 1.5 on mobile. PerformanceMonitor drops it when the frame rate falls. Rendering stops when the hero is offscreen.
- CSS is inlined into the pre-rendered HTML. Fonts (Archivo Black, Archivo) are self-hosted, latin subset.

Lighthouse mobile, on a local production preview: **Performance 86–98 across runs (97 on the latest) · Accessibility 100 · Best Practices 100 · SEO 100**. Initial transfer is 232 KB.

## SEO

- `npm run build` renders the page with `react-dom/server` (`src/entry-server.tsx` + `scripts/prerender.mjs`) and the client hydrates it.
- There is one `h1` ("The Ultimate Protection"), an `h2` per section, and an `h3` per product. Title, description, canonical, Open Graph and Twitter tags are in `index.html`.

## Deploy

Build command: `npm run build`. Output folder: `dist`.

- **Vercel:** import the repo; `vercel.json` is included.
- **Netlify:** import the repo; `netlify.toml` is included.
- **Any static host:** upload `dist/`.
