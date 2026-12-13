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
npm run test:links   # every installer's tel:, WhatsApp (mobiles only) and Maps link is well formed
npm run test:seo     # after a build: every product and installer string is in dist/index.html
```

Node 20 or newer.

---

## Placeholders to replace

| What | Where | How |
|---|---|---|
| **Logo** | `public/ArmureLogo.webp` (master, transparent) | Already the real logo. If it changes, replace the file and run `npm run logo` (regenerates `public/brand/logo.webp`, favicon, apple-touch icon), then `npm run posters` for the OG image. |
| **Partner logos** | `src/sections/Partners.tsx` | Drop monochrome SVGs in `public/partners/` and set `logo: '/partners/basf.svg'` per entry. Entries without a logo show the name as text. |
| **TPU pellets photo (optional)** | `src/sections/Partners.tsx` → `PELLETS_PHOTO` | A drawn pellet field (`components/PelletField.tsx`) shows until a photo is set, e.g. `'/partners/tpu-pellets.webp'`. |
| **Product images (optional)** | `src/data/films.ts` → `image` | Each product row's visual is the 3D car. To add an install photo to a row's text card, put it in `public/products/` and set e.g. `image: '/products/ultra.webp'`. **Use real installs, not stock supercar photos.** |
| **Client confirmations** | `src/data/films.ts` → `confirm` | Listed below. All spec values are filled in from the spec sheets; nothing shows "TBC". |
| **"View more" links** | `src/data/films.ts` → `moreHref` | Currently open the compare view above the product rows (`#compare`). Point them at product pages or PDFs when they exist. |
| **Social links** | `src/config/site.ts` → `social` | Facebook and Instagram point at the generic home pages. WhatsApp uses `contact.whatsapp`. |
| **Warranty terms link** | `src/config/site.ts` → `warrantyTermsUrl` | Currently `#`. |
| **Installer social links** | `src/data/installers.ts` → `facebook`, `instagram` | Facebook and Instagram URLs for all installers. Icons only appear once a URL is set. |
| **Contact form** | `src/sections/Contact.tsx` → `submitContact()` | **Stub: logs to the console, sends nothing.** Wire to Formspree, Netlify Forms or your own endpoint. |
| **Contact details / tagline** | `src/config/site.ts` | Phone, email, address, WhatsApp number. |
| **Podcast video** | `src/sections/Podcast.tsx` | PakWheels podcast (YouTube `6w13W0xGCoU`). Thumbnail is self-hosted at `public/podcast/thumbnail.webp`; the YouTube player (youtube-nocookie) only loads when the visitor presses play. To swap videos, change `VIDEO_ID`/`VIDEO_TITLE` and replace the thumbnail. |
| **Domain** | `index.html`, `public/robots.txt`, `public/sitemap.xml` | Canonical/OG URLs assume `https://armureppf.com`. |

### Client confirmations (`confirm` in `src/data/films.ts` and `src/data/installers.ts`)

- **Ultimate:** what makes Ultimate a higher tier than Ultra Plus? Add one line to the tagline or points once the client explains.
- **Platinum:** lifetime warranty terms and link.
- **Gloss Black:** the warranty coverage list was cut off in the spec sheet; confirm it matches the other films (Yellowing, Staining, Cracking, Blistering, Delaminating).
- **Window Film:** warranty term. The spec sheet only says it is guaranteed against fading or colour change, so the site shows "Fade and colour-change guarantee".
- **Hyundai Blue Islamabad / Auto Aesthetics:** both listed at 782/73 Golra Road, H-13, Islamabad; check both are correct.
- **GWM Creek / LifeStyle Performance:** both listed at Deh Dih Tapo, 245/1 Ibrahim Hyderi Road, Korangi Creek, Karachi; check both are correct.
- **All installers:** Facebook and Instagram URLs.

---

## Hero: the 3D scroll story

Built from the prototype in `reference/index.html` (studio, car, film shader, rocks, dust and chips), which stays in the repo as the reference.

```
src/hero/
  Stage.tsx         the fixed 3D backdrop behind the whole page: poster, lazy canvas, veil
  director.ts       scroll director: which section (data-scene) is in view, how far through it, veil strength
  PageFx.tsx        what happens to the car in each section after the hero
  Hero.tsx          hero section: text panels, scroll → story position, parallax
  HeroCanvas.tsx    <Canvas>: DPR cap, PerformanceMonitor, pauses offscreen
  HeroScene.tsx     studio env, lights, floor, setupCar(), storm schedule (rocks, chips, dust), film ripples
  FilmRoll.tsx      screen 2: roll, unrolling sheet, blade, cut piece draping onto the car
  camera.ts         hero camera keyframes + one camera view per page section
  filmMaterial.ts   film ShaderMaterial (GLSL verbatim from the prototype)
  stages.ts         screen copy, storm and install timings
  store.ts          ready/failed state, hero story position, active page scene
  CaptureView.tsx   frozen render used by the poster script
```

- **The car stays behind the whole page.** The 3D stage is `position: fixed` behind everything (`Stage.tsx`); the sections scroll over it. A dark veil fades in behind text-heavy sections (each section sets `data-veil`, 0 to 1) and lifts for the car moments. After the hero, every section sets a camera view (`data-scene` on the section; views in `sceneView` in `camera.ts`), and some also do something to the car (effects in `PageFx.tsx`). Podcast, Partners and Warranty have no effect: the car rests under the studio lights while the camera drifts slowly. The camera keeps orbiting forwards down the page:
  - **About:** a showroom light sweeps along the bodywork.
  - **Products:** the car's finish follows the product row in the middle of the screen (`data-finish` on each row, from `finish` in `data/films.ts`): clear gloss for Ultra, Ultra Plus, Ultimate and Platinum, piano black for Gloss Black, satin for Matte, and tinted windows for Window Film.
  - **Products, film finder and compare** (`sections/FilmTools.tsx`, DOM only, above the rows): two tabs. *Find your film* asks what finish (clear gloss / satin matte / gloss black / window tint), then for clear gloss how long you'll keep the car, then, only when it decides the answer, your roads. Routing: Matte → Matte, Black → Gloss Black, Tint → Window Film; clear gloss: Forever → Platinum, 6+ years → Ultimate, otherwise rough roads → Ultra Plus, city → Ultra. The result shows the film, tagline and warranty, with a button that scrolls to its row (bringing up its 3D state) and a Find an installer button that scrolls to the Installers section. *Compare films* shows bars for the six paint protection films, clear-gloss range by tier then the specialists: total thickness (scaled to the thickest, 215 µm) and warranty (scaled to 10 years; Lifetime is a full bar with its label). Both tabs are in the HTML.
  - **Products, layer X-ray** (`hero/LayerXRay.tsx`): while a paint protection film row is under the middle of the screen, the camera eases to a close front-left three-quarter view of the bonnet edge (`productView` in `camera.ts`; a lens shift keeps it to the right of the text card, or in the gap above it on portrait screens). A corner of the film lifts and separates into topcoat, TPU base, adhesive and liner, each as thick as its microns (one exaggeration, `M_PER_UM`, for every film, so they compare). Topcoat and TPU use the hero film shader (with light edges so their thickness reads), the adhesive is milky, the liner is paper. Labels beside each slab count up to the micron value; switching films eases every slab and label to the new values (Ultra → Ultra Plus visibly thickens the TPU). Late in each row the liner peels off and falls out of frame; it returns for the next film. Scrolling back reverses it all. With reduced motion, on low-end devices or without WebGL, each row shows a static SVG layer diagram instead (`LayerDiagram` in `Products.tsx`; hidden via `html[data-stage='live']` while the 3D is live). On portrait screens the spec list folds behind "Show specs" so the X-ray stays visible above the card.
  - **Products, window film** (`hero/WindowRays.tsx`): the camera moves to a front-left three-quarter view of the left side glass and the windows tint. Warm rays strike the glass from outside; nearly all reflect away, one in twelve passes through, dimmed (reads as 97% IR rejection). Pulses travel along them with scroll. The row's four stat chips (97% IR rejected, 99% UV blocked, 60% total solar energy rejected, 71% visible light through) count up when they scroll into view; the final values are in the HTML. The static fallback is an SVG of the same idea (`RayDiagram` in `Products.tsx`).
  - **Installers:** the car drives: road markings and dust stream past.
  - **Installers route map** (`sections/RouteMap.tsx`, SVG in the page, not WebGL): the eight cities as a gold constellation on navy, joined along the main roads (Peshawar–Islamabad–Rawalpindi, Rawalpindi–Sargodha–Faisalabad, Rawalpindi–Lahore, Lahore–Faisalabad, Faisalabad/Lahore–Multan, Multan–Karachi), with a soft glow and light pulses travelling the roads. Positions come from the city centres in `data/installers.ts` (equirectangular, with distances from the north-east eased by `CURVE` so Karachi doesn't push the other seven into a corner). Node size follows the installer count; Islamabad and Rawalpindi are one Twin Cities node that splits when selected. Nodes are buttons (name and count on hover/focus). Selecting a place sends a gold dot along the roads from the last place (starting at the Twin Cities), filters the list and boosts the car's drive in sync (`page.driveBoost`). The list starts on All cities, grouped by city, so every installer is in the HTML; other cities are hidden, not removed. On mobile a chip row of cities sits above a smaller map. **Near me** asks for the browser's location only when clicked, picks the nearest city centre on the device (straight-line distance, `nearestCity` in `data/installers.ts`), selects it and says "Nearest to you: <city>". Nothing is sent anywhere; if location is declined or fails, a short message appears and the selection stays as it was. Cards (studios and dealerships together, alphabetical within each city) show the name, a Dealership tag where it applies, the full address and phone, and Call, WhatsApp (mobile numbers only) and Directions (Google Maps) buttons, built in `lib/links.ts`. Facebook and Instagram icons appear only once a URL is set.
  - **Car moment** (`sections/CarMoment.tsx`, replaces the old full-width image band): no veil; the camera turns slowly around the car under the unchanged studio lights.
  - **Contact:** parked facing you, headlights on.
  - All effect lights exist from the first frame (at zero intensity), and the instanced effects are always drawn (at zero scale), so nothing compiles mid-scroll.
- **Hero: scroll, not playback.** The hero section is four viewports tall. The fixed 3D stage stays put while you scroll through three screens; after act 1 the text panels (headline and one line, no step labels) scroll past over it (parallax: panels drift at 0.75× the page). Panel positions are `PANEL_AT` in `Hero.tsx`. Every 3D effect is a pure function of the scroll position, so scrolling back up rewinds it (chips un-chip, the film peels back).
  0. **Intro** (before any scroll): the car parked clean in the studio, three-quarter front, no stones or dust. Text pinned on the left third (bottom third over a dark gradient on portrait screens): eyebrow, the page's `h1` ("Invisible armour for your paint.", swap it via `INTRO_HEADLINE` in `stages.ts`, alternatives are in the comment there), a subline and two buttons (Find an installer, See the films). A lens shift (`lensShift` in `camera.ts`) keeps the car clear of the text: centre-right on landscape screens, in the top half on portrait. The "Scroll" cue sits bottom centre and hides as soon as scrolling starts.
  1. **"Every drive chips your paint."**: its text takes the intro's place (same position) as the first stones hit. The car drives in from the left, wheels rolling, and pulls up in the middle while dust, tiny stones and gravel fly at it; each stone that lands leaves a chip. Gravel (`GRAVEL` in `HeroScene.tsx`) sprays in with each stone: about half of it hits the paint and leaves a pinprick pit, the rest flies past. Each stone strike kicks up a small dust puff, and a soft road haze drifts past with the fine dust. All of it follows the same seeded schedule, so it rewinds in act 2 and replays (bouncing off the film) in act 3. The drive (start distance, where it stops, how much the camera follows) is `DRIVE` in `stages.ts`. The model has no separate wheels, so `wheels.ts` splits the tyre and hubcap meshes into four rolling wheels at load; they also roll in the Installers section.
  2. **"Made from premium TPU." → "Cut from the roll. Sealed to the car."**: first a rewind: screen 1's storm plays backwards (stones lift off the paint, the chips vanish one by one, the dust streams the other way), back to fresh paint. Then raw TPU pellets stream in and condense into a giant roll of film ahead of the car (the raw-material panel names the suppliers: `RAW_MATERIAL` in `stages.ts`); the roll unrolls a sheet over the car, a glowing blade cuts the sheet free, the roll leaves, and the cut piece slides over the car and settles onto the body from the middle out. The prototype's gold sweep then seals the film on.
  3. **"Same stones. Zero chips."**: the same storm (same stones, same targets, from a seeded schedule), seen from a new angle: the camera swoops down to a low shot tracking along the nose. The film shows gold ripples and the paint stays clean.
  4. **Closing panel** ("Protect yours.", with **See the films** and **Find an installer**) arrives as the story ends and scrolls away with the hero. Its links smooth-scroll like the skip control and only take clicks while the panel is visible. The mobile WhatsApp button stays hidden until the hero has scrolled past, so it never covers the story text.
- **Where to tune:**
  - Intro/act 1 text timing: `INTRO_OUT`, `ACT1_IN`, `ACT1_OUT` in `stages.ts`. Intro camera: `introView` in `camera.ts`.
  - Copy is in `SCREENS` in `stages.ts`. The screen 2 phases (rewind, form, unroll, cut, slide, drape, seal) are in `INSTALL`, as fractions of screen 2.
  - Camera framing per scroll position is `KEYS` in `camera.ts`.
  - Panel resting positions and parallax speeds are constants at the top of `Hero.tsx`.
  - Roll and sheet sizes are at the top of `FilmRoll.tsx`.
- **Drape:** the cut piece follows the car's real shape. On the first frame the car is rendered once from above into a 64×28 height image, which the sheet vertices sample as they settle. The roll and film shaders are also compiled then, so nothing stalls mid-scroll.
- **Smoothness:** the story position eases towards the scroll position, so fast scrolls still play smoothly. Dust drifts in real time during both storms.
- **Car:** `public/car.glb`, the Mercedes-Benz 300 SL Gullwing by Lexyc16 (CC BY 4.0). The licence requires attribution: the credit line is in the footer (`src/sections/Footer.tsx`). Keep it while this model is used. Paint meshes are found by material name (`/paint|main_color|carbody/i`), and the prototype's orientation logic is kept. The car faces +x, and stones come from ahead of it.
- **Floor:** rougher (0.62) and with weaker environment reflections (0.45) than the prototype, so the studio's light panels no longer mirror in it as pure white. Measured on the intro frame: the floor peaks around 210/255; only the car's paint highlights clip.
- **Faithful colours:** `<Canvas legacy>` turns off three.js colour management, and light intensities are ×π, matching the prototype's three r128 rendering.
- **Skip to products:** a "Skip to products" link is pinned under the header for the length of the hero (`Hero.tsx`, `.hero-skip` in `index.css`). It is always visible on touch and narrow screens; on desktop with a mouse it appears when it receives keyboard focus. It smooth-scrolls to `#products` (instantly with reduced motion), moves focus there and hides once the story is over. Without JS it is a plain `#products` link.
- **Scrolling is never trapped:** the canvas takes no pointer input; the page scrolls normally. Section backgrounds are transparent or translucent so the car shows through; cards, tables and form fields keep solid backgrounds.
- **Static posters instead of 3D** (`liteReason()` in `src/lib/device.ts`, checked in `Stage.tsx` before the 3D chunk is requested, so these visitors never download three.js, the model or the transcoder): prefers-reduced-motion, Save-Data, `navigator.deviceMemory` under 4 GB (Chromium only), fewer than 4 CPU cores (`navigator.hardwareConcurrency`), or no WebGL2. Typical phones (4 GB+, 4+ cores) get the lighter touch-device 3D, which lowers its resolution on its own if the frame rate drops. The poster (rendered from the hero's opening frame, so it lines up with the 3D framing) stays fixed behind the page, the veil still follows the sections, and the hero text panels scroll over it as usual. Add `?3d=on` or `?3d=off` to the URL to override the check when testing.
- **Before the 3D loads:** the same poster shows until the scene is ready, then cross-fades to the canvas.
- **Removed in this version:** the play button and slideshow captions, and the "Engineered in layers" chapter. The layers could return as a fourth screen.

### Model optimisation

Originals live in `models-src/` (not deployed: only `public/` is copied into `dist/`). Regenerate the deployed models with:

```bash
npm run optimize:models     # models-src/*.glb → public/*.glb (mercedes-300sl-source → car)
```

`scripts/optimize-models.ts` runs the same steps as `gltf-transform optimize` (palette merging and simplification off: palette merging renames materials and breaks paint detection), then resizes textures to at most 2048 px, encodes them as **KTX2** (UASTC for normal/occlusion/metal-roughness maps, ETC1S for colour maps) and compresses geometry with **meshopt**. KTX2 is encoded with the Basis Universal WASM build (`ktx2-encoder`), so it needs no system install.

| | Source | Before (meshopt + WebP) | Now (meshopt + KTX2) |
|---|---|---|---|
| `car.glb` on disk | 3,411 KB | 513 KB | 638 KB |
| `car.glb` gzipped | | 344 KB | 471 KB |
| Texture GPU memory | 1.92 MB | 1.92 MB | 0.41 MB |

Decoders are self-hosted, so nothing loads from a CDN: `scripts/copy-decoders.mjs` (runs before `dev` and `build`) copies three.js's Basis transcoder into `public/decoders/basis/` (527 KB WASM + 58 KB JS, about 260 KB gzipped). It loads only with the 3D scene. The meshopt decoder is embedded in the JS. Draco is switched off in `useGLTF`, so drei never fetches its default decoder from gstatic.

### Poster and OG image

Rendered from the real scene (the opening frame of the scroll story):

```bash
npm run build && npm run preview   # terminal 1
npm run posters                    # terminal 2
npm run build                      # copy the new images into dist/
```

This writes `public/hero/poster.webp`, `poster-mobile.webp` and `public/og-image.jpg`. The posters are the opening frame (car at the start of its drive, so the cross-fade to 3D lines up); the OG image shows the car parked in the middle. Re-run it after changing the scene or the logo.

---

## Mobile

- **Bottom action bar** (`components/MobileBar.tsx`, phones only): Find an installer and WhatsApp. It appears once the hero is over, slides away while the Installers section fills the screen, and the footer leaves room for it. It replaces the old floating WhatsApp bubble.
- **Veils:** on portrait screens, sections with a veil of 0.5 or more get it raised by 0.25 (max 0.9) so text doesn't run across the car (`director.ts`). The 3D moments (hero, products, car moment) keep theirs.
- **Menu:** full-screen on phones, locks the page behind it, closes on Escape or when the screen gets wide.
- **Touch:** interactive elements are at least 44 px tall (finder tabs, city chips, installer buttons, menu links, View more); no text below 12 px. Finder tabs stay on one line; the route map is smaller so the installer list comes sooner; section spacing is tighter.

## Performance

- The 3D chunk (~300 KB gzipped), the model (638 KB) and the KTX2 transcoder load after first paint: on the first interaction, or 2.5 s after page load. Until then the poster shows.
- **Rendering on demand** (`src/hero/frames.ts`): the canvas uses `frameloop="demand"`. Scroll and resize request frames; the scene keeps requesting them only while something is still easing, plus 3 s of ambient motion (dust, film sheen, light sweep, road) after the last input, which then slows to rest over 0.8 s. A still page renders zero frames. A hidden tab renders nothing (`frameloop="never"` on `visibilitychange`).
- **Pixel ratio:** capped at 1.5 on touch devices and 2 elsewhere, never above the screen's own. PerformanceMonitor steps it down (×0.75, floor 0.85) when the frame rate falls below 40 and back up above 58; it is remounted whenever the scene goes idle so idle gaps never read as low FPS. After 4 changes it stops adapting.
- **Touch devices** (`(hover: none) and (pointer: coarse)`) skip the expensive extras: glass transmission (an extra full-scene render pass per frame), clearcoat on the paint and on the film roll and sheet, MSAA, and they get a 512 px shadow map (1024 elsewhere) and half the dust particles. There is no post-processing to disable.
- CSS is inlined into the pre-rendered HTML. Fonts (Archivo Black, Archivo) are self-hosted, latin subset.

Lighthouse mobile, on a local production preview: **Performance 86–98 across runs (98 on the latest, with the car behind the whole page) · Accessibility 100 · Best Practices 100 · SEO 100**. Initial transfer is 232 KB.

## SEO

- `npm run build` renders the page with `react-dom/server` (`src/entry-server.tsx` + `scripts/prerender.mjs`) and the client hydrates it.
- There is one `h1` ("The Ultimate Protection"), an `h2` per section, and an `h3` per product. Title, description, canonical, Open Graph and Twitter tags are in `index.html`.

## Deploy

Build command: `npm run build`. Output folder: `dist`.

- **Vercel:** import the repo; `vercel.json` is included.
- **Netlify:** import the repo; `netlify.toml` is included.
- **Any static host:** upload `dist/`.
