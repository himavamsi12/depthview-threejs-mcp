# The page around the scene: type, layout, scroll, motion, loading

Half of what a visitor sees on an award-level 3D site is not 3D. It is type at a size that
commits, a layout with room in it, a scroll that feels weighted, words that arrive in time
with the camera, and a first second that is designed. A fine scene behind a default page
reads as a demo. This is the page layer, with the numbers.

Read `site-types` first: it decides how much page there is. `site-build` puts the canvas
behind it; `transitions` covers effects that cross between page and canvas.

## The skeleton

```html
<canvas id="scene" aria-hidden="true"></canvas>
<header class="nav">…</header>
<main>
  <section class="stop" data-stop="0">…</section>
  <section class="stop" data-stop="1">…</section>
</main>
```

```css
html,
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
}
#scene {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 0;
}
main,
.nav {
  position: relative;
  z-index: 1;
}
.stop {
  min-height: 100svh;
  display: grid;
  align-items: center;
  padding: 0 var(--gutter);
}
main {
  pointer-events: none;
} /* the scene gets the pointer… */
main a,
main button {
  pointer-events: auto;
} /* …and the controls still work */
```

- `svh`, not `vh`: on a phone `100vh` is taller than the visible screen while the address
  bar shows, and the first section is cut. `dvh` follows the bar and makes the layout jump
  as it hides; use it only for things that must fill the screen at every moment.
- The canvas is fixed and never inside a transformed parent: a `transform` on an ancestor
  turns `position: fixed` into `absolute`, and the canvas scrolls away.
- Real headings in order (`h1` once, then `h2`), real links, real buttons. The canvas is
  decoration to a screen reader: `aria-hidden="true"`.

## Type

Type is the cheapest way to look expensive and the fastest way to look generic.

**The scale.** Sizes in `vw` with a floor and a ceiling, so that one rule serves a phone and
a wide monitor:

```css
:root {
  --display: clamp(3rem, 10vw, 13rem); /* the headline: 8 to 14vw on finished sites */
  --heading: clamp(2rem, 5vw, 6rem);
  --lead: clamp(1.125rem, 1.6vw, 1.75rem);
  --body: clamp(0.9375rem, 1.05vw, 1.125rem);
  --label: 0.75rem;
  --gutter: clamp(1.25rem, 5vw, 6rem);
}
```

On a phone the headline is larger relative to the window, not smaller: 13 to 16vw. A
reference pack gives both (`page.type.display.sizeVw` and `phone.type.display.sizeVw`).

| Role    | Line height | Tracking                   | Width                                   |
| ------- | ----------- | -------------------------- | --------------------------------------- |
| Display | 0.88 to 1.0 | −0.02 to −0.04em           | 8 to 14 characters a line               |
| Heading | 1.0 to 1.15 | −0.01 to −0.02em           | up to 20 characters                     |
| Body    | 1.45 to 1.7 | 0                          | 45 to 70 characters (`max-width: 60ch`) |
| Label   | 1.2         | +0.08 to +0.2em, uppercase | short                                   |

Large type needs tighter lines and tracking than its default; small uppercase labels need
looser. Getting only this right changes the page more than any shader.

**The faces.** Two at most: one with character for display, one quiet for body. A third
only as a mono for labels and numbers. Pick by kind and proportion, and use what the
developer has the licence for. Free faces that hold up at display size: serif (Fraunces,
Instrument Serif, Cormorant Garamond, Newsreader, Playfair Display), sans (Inter, Geist,
Manrope, Space Grotesk, DM Sans, Syne, Unbounded for wide), mono (JetBrains Mono, Geist
Mono, IBM Plex Mono). A default system sans as the headline is what `review_site` reports
as a default typeface.

**Loading.** `.woff2` only, self-hosted, `font-display: swap`, and preload the one the
headline is set in (`<link rel="preload" as="font" type="font/woff2" crossorigin>`). A
variable font is one file for every weight. Wait for `document.fonts.ready` before
splitting text into lines: a late font changes where lines break.

**Numbers.** `font-variant-numeric: tabular-nums` on any number that changes (a counter, a
readout that follows the scroll), or it shivers.

## Layout

- A 12-column grid with the gutter above. Copy takes 4 to 5 columns; the scene gets the
  rest. Copy sits on the side away from the subject, and alternates sides between stops
  when the subject does.
- Room is the design. A section with a headline, two lines and one button, in a window, is
  finished. Add nothing to fill it.
- Small labels do a lot of work: a section number (`01 / 05`), a coordinate, a unit, set in
  the label style in a corner. They make a frame look composed for the cost of a `<span>`.
- The navigation: the mark on the left, three or four links, one action. Fixed, with no
  background, `mix-blend-mode: difference` when it must read over light and dark stops.
- Copy over a busy part of the picture needs help: move it first; if it cannot move, a
  soft gradient of the background colour behind the block, never a box.

## Scroll

**One value.** Everything that follows the scroll reads the same number in the same frame:

```js
let progress = 0; // 0 at the top, 1 at the end
function readScroll() {
  const range = document.documentElement.scrollHeight - innerHeight;
  progress = range > 0 ? scrollY / range : 0;
}
```

The camera, the copy reveals and any readout take `progress` from here. Two sources (a
scroll listener for the page, a library's own value for the camera) drift apart by a frame,
and the eye sees it.

**Weight.** A wheel moves the page in steps; a camera that follows the raw value steps with
it. Two ways to give it weight, use one:

1. Damp the value the scene uses and leave the page native:
   `smooth += (progress - smooth) * (1 - Math.exp(-dt / 0.18))`. Simple, keeps native
   scrolling, and the page and scene differ by a moment, which reads as depth.
2. Smooth the scroll itself with Lenis, so that the page and scene move as one. The package
   is `lenis` (`@studio-freight/lenis` is the old, deprecated name):

```js
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
const lenis = new Lenis({ lerp: 0.1 }); // or duration: 1.2
function frame(time) {
  // one loop for Lenis and three.js
  lenis.raf(time);
  readScroll();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

With GSAP's ScrollTrigger, drive both from GSAP's ticker and do not also set `autoRaf`:

```js
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000)); // GSAP gives seconds, Lenis wants ms
gsap.ticker.lagSmoothing(0);
```

Put `data-lenis-prevent` on anything that must scroll by itself (a modal, a menu, a code
block). Leave smoothing off for touch (Lenis does by default): a phone's own scroll already
has weight, and replacing it feels broken.

**Pinning.** A section that holds while its content changes is `position: sticky; top: 0;
height: 100svh` inside a taller parent; the progress of the parent (0 to 1 as it passes)
drives the change. No library needed. A horizontal run is the same, with the sticky child
translated on x by that progress.

**GSAP.** Since version 3.13 all of GSAP is free, commercial use included, with the plugins
that were paid: ScrollTrigger, SplitText, ScrollSmoother, MorphSVG, DrawSVG. They are in the
`gsap` package (`import { SplitText } from 'gsap/SplitText'`). Use `scrub: true` (or a
number of seconds of catch-up) for motion tied to the scroll, a plain trigger for motion
that plays once when a section arrives.

**CSS alone.** `animation-timeline: view()` and `scroll()` tie a CSS animation to the
scroll with no script: Chrome and Edge from 115, Safari from 26; Firefox still has it
behind a flag. Use it for small things (a fade, a parallax of a picture) inside
`@supports (animation-timeline: view())`, with the element simply visible otherwise. Do not
hang the camera on it.

## Motion of the page

**Arrivals.** Copy arrives after the camera has shown where to look, never before:

| What            | Motion                                           | Time         | Ease                                      |
| --------------- | ------------------------------------------------ | ------------ | ----------------------------------------- |
| Headline        | lines rise from behind a mask, one after another | 0.9 to 1.2 s | `power4.out` / `cubic-bezier(.16,1,.3,1)` |
| Between lines   | stagger                                          | 60 to 100 ms |                                           |
| Body and labels | fade and 12 to 20 px rise                        | 0.6 to 0.8 s | `power2.out`                              |
| Button          | last, 150 ms after the body                      | 0.5 s        | `power2.out`                              |
| Leaving         | faster than arriving, no stagger                 | 0.3 to 0.4 s | `power2.in`                               |

One motion language for the whole page: if headlines rise from a mask, every headline
does. Three different entrances read as a template gallery.

**Lines from behind a mask**, the entrance most finished sites use:

```js
await document.fonts.ready;
SplitText.create('.stop h2', {
  type: 'lines',
  mask: 'lines',
  autoSplit: true,
  onSplit: (self) =>
    gsap.from(self.lines, { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.08 }),
});
```

`mask: 'lines'` wraps each line in a clipping box. `autoSplit` splits again when the window
is resized or a font arrives, and `onSplit` makes the animation again for the new lines:
return the tween from it, so that it is replaced and not doubled. SplitText adds an
`aria-label` with the whole text by itself, so the heading is still read as words.

**Driven by the scroll or played once?** Tied to the scroll (`scrub`): the camera, a
progress bar, a picture's parallax, a pinned section's content. Played once on arrival:
copy. Copy scrubbed by the scroll is unreadable half the time.

**Only transform and opacity** are animated. Width, height, top, left and filters with a
large blur make the browser lay the page out again every frame, over a canvas that is
already costing a frame. `will-change: transform` on what is about to move, removed after.

## The first second: loader and reveal

A visitor decides in the first second. Design it; do not let it happen.

1. The page paints at once in the background colour with the mark or a number, from plain
   HTML and CSS (no script needed to show it).
2. Assets load behind it through one `LoadingManager`; the count is real
   (`onProgress(url, loaded, total)`), eased so that it does not jump, and it never sits
   at 100 %.
3. `await renderer.compileAsync(scene, camera)` so that no shader compiles on the first
   frame (that is the stutter after a loader).
4. The reveal, in order: the loader leaves (0.6 s), the scene comes up from black or out of
   fog (1.2 to 1.8 s), the camera settles from a slightly pulled-back pose, the headline
   arrives, then the navigation and the scroll hint.
5. Under about 1 MB of assets, skip the count: hold the cover for 400 ms and reveal.

Never show a loader longer than the content deserves: a personal page with one small scene
has none. Never block the reveal on what the first screen does not show: load the rest
after it.

## Pointer and touch

- The scene answers the pointer a little: the camera or the subject leans 1 to 3 degrees
  toward it, damped over 0.5 s. On a device with no pointer, the same lean from the gyro
  or none.
- A custom cursor only where there is a real one: `@media (pointer: fine)`. A small dot
  that grows over links, following with a damping of 0.15 to 0.2. Keep the system cursor
  hidden only while yours is drawn; a page with no visible cursor is a broken page.
- Hover states on everything that can be clicked, 150 to 250 ms. On touch there is no
  hover: nothing may be reachable only by hovering.
- Targets at least 44 px on a phone.

## Between pages

- Same-document transitions (`document.startViewTransition(() => swap())`): Chrome and
  Edge 111, Safari 18, Firefox 144. Give the shared element the same
  `view-transition-name` on both sides and it travels.
- Between documents (`@view-transition { navigation: auto; }` in the CSS of both pages):
  Chrome and Edge 126, Safari 18.2; Firefox support is partial. It degrades to an ordinary
  navigation, so it is safe to add.
- With a router: keep the canvas mounted above the routes, so that the scene carries
  through and only the page layer swaps. The `transitions` guide, "The page changes", has
  the thumbnail that grows into the next page's hero.

## The phone

Most visitors hold one. It is its own layout, not the desktop shrunk:

- Copy below or above the subject, not beside it; the camera keys change (the subject is
  centred and smaller in frame, or the fov is wider): keep a second set of keys for
  windows narrower than they are tall.
- Display type 13 to 16vw; body no smaller than 15 px.
- Pixel ratio capped at 2, the heavy pass (depth of field, a second render target) off,
  particle counts halved. `review_site { phone: true }` and `match_reference { phone:
true }` check it.
- Listen to `resize` and to `visualViewport` changes; do not resize the renderer on every
  address-bar movement (compare the width, or debounce by 150 ms).

## Access and restraint

- `@media (prefers-reduced-motion: reduce)`: no scroll smoothing, no parallax, reveals
  become fades, the scene holds one composed frame per stop and cuts or cross-fades
  between them. In script: `matchMedia('(prefers-reduced-motion: reduce)').matches`.
- Contrast of copy against what is behind it at every stop (4.5 to 1 for body). The
  picture changes with the scroll: check each stop, not one.
- Everything reachable by keyboard, with a visible focus ring. A skip link past the scene.
- Without WebGL (`WebGL.isWebGL2Available()` is false): a still picture of the hero and the
  whole page readable.
- Sound, if any, is off until asked for, with a visible switch.

## What reads as a template

A centred headline over a centred object. Three cards in a row with icons. A gradient on
the headline text. Every section entering the same fade-up at the same speed. A purple-to-
blue glow. Rounded glass panels over the scene. Body copy at 20 px, light grey, centred.
If the page has two of these, change them before anything else.
