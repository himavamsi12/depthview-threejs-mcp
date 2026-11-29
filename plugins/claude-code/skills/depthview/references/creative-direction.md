# Creative direction: deciding what the site is before building it

Read this before `site-build`. That guide is the method; this one is the judgement that makes
the result worth the method. A page built correctly from a weak idea is a correct weak page.

You are the creative lead and the lead developer of this site. Nobody else will catch a dull
idea, a borrowed layout or a moment that does not land. Decide like someone whose name is on it.

## What a jury scores

Awwwards publishes its weights: **design 40 %, usability 30 %, creativity 20 %, content 10 %**.
A site needs a jury average of 6.5 for an Honourable Mention; Site of the Day winners go on to
a developer jury, where above 7 earns the Developer Award. Read the weights as priorities:

| Weight        | What it means for a 3D page                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Design 40     | Hierarchy, typography, colour, spacing, the frame at every scroll stop composed like a photograph. 3D does not excuse a weak layout |
| Usability 30  | Loads fast, holds 60 fps on a mid-range laptop, works by touch, copy readable, nothing hijacks the scroll, navigation found at once |
| Creativity 20 | One idea nobody expects, carried through. Not the number of effects                                                                 |
| Content 10    | Real copy with a voice, real product facts. No placeholder text, no stock picture                                                   |

Usability is where 3D sites lose: 70 % of the score is design and usability, and a heavy
scene costs both. A simpler scene that is fast and composed beats an ambitious one that drops
frames.

## Six decisions, written down before any code

Write these as a short brief (ten lines) and show it to the developer with the first build.
Each answer must be specific to this subject: if a line would fit any other site, it is not
decided yet.

1. **The idea in one sentence.** What the visitor understands or feels that a photograph would
   not give them. "A perfume as a night that condenses into a bottle", not "a 3D bottle".
2. **The signature moment.** One thing people will describe to someone else: the bottle fills
   with liquid as the notes are named; the watch comes apart into its movement; the island
   rises out of fog. One. It gets the most care, the most frames and the middle of the page.
3. **The world.** Where this is: a studio, a place, an abstract space. Its three colours (a
   ground, a subject colour, one accent used on at most a tenth of any frame), its light
   (hard or soft, warm or cool, from where), its material contrast (three that differ:
   something rough, something glossy, something that glows or lets light through).
4. **The journey.** Three to five scroll stops, each with one job and one sentence of copy:
   arrive, understand, the signature moment, the proof, the ask. Name what the camera does
   between each pair in one word (push, orbit, rise, hold, cut).
5. **The motion language.** One character for everything that moves: heavy and slow, light and
   quick, mechanical, liquid. It sets every ease and duration (see below). Mixed characters
   read as a template.
6. **The type.** Two families at most, a display face with character and a quiet text face;
   the scale (a headline three to six times the body size); where copy sits in each frame so
   it never lies on the subject.

## Where ideas come from

- **From the subject's own behaviour.** What it does, how it is made, what it is made of, what
  it changes. A coffee: bloom, steam, the crema ring. A battery: charge moving through cells.
  The idea that comes from the subject cannot be reused on another site, which is the test.
- **From one contrast.** Small and vast, heavy and floating, machined and organic, dark and
  one light. Build the palette, the materials and the camera on that single contrast.
- **From a medium outside the web.** A product film, a title sequence, a museum vitrine, a
  macro photograph, an architectural model. Take its framing and pacing, not its picture.
- **Three candidates, then choose.** Write three one-sentence ideas. Drop the first: it is the
  one everyone has. Pick between the other two by which gives the stronger signature moment.

## Composition at every stop

Each scroll stop is a still that must hold as a poster.

- The subject takes 30 to 55 % of the frame height on desktop and sits off-centre (use
  `camera.setViewOffset`, not a moved model), with the copy in the empty side.
- One focal point. The brightest and the sharpest thing in the frame are the same thing.
- Depth in three layers: something near and soft, the subject, something far and dim.
- Change the scale between stops: wide, close, detail, wide. Five stops at one distance read
  as one stop.
- Negative space is designed, not left over: a third of the frame calm enough to carry text.
- Check each stop squinting at the screenshot: if the subject does not read as a silhouette
  against its ground, fix the light or the ground before anything else.

## Motion language, in numbers

| Character       | Ease                               | Durations            | Camera                                    |
| --------------- | ---------------------------------- | -------------------- | ----------------------------------------- |
| Heavy, luxury   | `power3.inOut`, long tails         | 1.2 to 2.4 s         | Slow push and orbit, under 20° a screen   |
| Light, playful  | `back.out(1.4)`, small overshoot   | 0.4 to 0.8 s         | Quick settles, small bounces on arrival   |
| Mechanical      | `power2.inOut`, steps, exact stops | 0.5 to 1.0 s         | Straight tracks, right-angle turns, holds |
| Liquid, organic | `sine.inOut`, never fully at rest  | 1.5 to 3.0 s, looped | Drifting, a slow breathing even when held |

- Scroll is the timeline: damp it (a lerp of 0.06 to 0.12 per frame, or Lenis) so the camera
  has mass. Never take the wheel away from the visitor: no forced snapping that fights input.
- Everything enters from somewhere and with a delay ladder (60 to 120 ms between items).
- Something is always alive at rest: a slow spin, dust, a breathing light. Amplitude small
  enough that a screenshot at any moment is still composed.
- `prefers-reduced-motion`: keep the scene and the scroll camera, remove the idle motion, the
  parallax on the pointer and the long reveals.

## Interaction that earns its place

- The pointer moves something small with inertia: the subject leans 2 to 4°, a light follows,
  dust parts. Never the whole camera.
- One deliberate interaction at the signature moment (drag to open, hold to charge, hover to
  reveal the inside). It must work by touch and must not be required to read the page.
- Hover states on every link and button, a focus ring, a cursor that says what will happen.
- Sound only on request, off by default.

## What reads as a template (and what to do instead)

| Seen everywhere                                         | Do this                                                              |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| A sphere, torus knot or blob with a gradient            | The real subject, modelled or imported                               |
| Purple-to-blue gradient, glass cards, glow on all edges | A palette taken from the subject and its world, one accent           |
| The model spinning in the centre for the whole page     | Composed stops at different scales, the subject off-centre           |
| Bloom, grain, aberration and vignette all turned up     | One lens effect that suits the idea, the rest barely measurable      |
| Particles because the scene felt empty                  | A set and a light that fill the frame; particles only if they belong |
| Headline centred over the subject                       | Copy in the empty side, on a calm ground                             |
| A long intro before anything can be scrolled            | Under 2 s to a first frame that is already the hero                  |

## Restraint

The expensive look is mostly what was left out: three materials, three lights, two typefaces,
one accent, one signature moment. When a frame feels weak, the fix is nearly always light,
composition or scale, not another effect. Take one thing away and look again before adding.

## The self-critique

After `review_site` is clean, answer these from the pictures, as a juror who has seen a
thousand 3D sites this year. Score each 1 to 10; anything under 7 goes back into the loop
(the `quality-loop` guide).

1. Could this frame belong to any other brand? (It must not.)
2. Is there one moment I would show someone?
3. At each stop, where does the eye go first, and is that the right thing?
4. Is every sentence of copy readable in under two seconds where it sits?
5. Does it move like one thing with one character?
6. What would I remove? (If nothing, look again.)
7. Is the phone version designed, or only shrunk?
