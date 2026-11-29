# Lighting and environment that fit themselves to the subject

Light is set from measurements of this scene, not copied from a tutorial. Every number below
is a ratio of the subject's size, read from the live page, so the same procedure lights a
ring 2 cm across and an island 500 units wide. Run it after the subject exists, and again
whenever the subject, its materials or the camera journey change: light is never "done once".

## 1. Measure

1. `describe_scene`: `scene.radius` (call it **R**), `focus` (what the camera looks at: the
   point every light aims at), the camera, the lights already there.
2. `get_object` on the subject: `worldBounds` gives its `center`, `size` and the height of
   its base (where the ground shadow must fall).
3. `get_lighting`: lights, shadow set-up and `issues`. `get_realism`: tone mapping, exposure,
   whether there is an environment at all.
4. `review_site` (or `take_screenshot view:"site"` at each stop): the frame as it is now.

## 2. Choose the rig from what the subject is made of

What a surface shows is decided by its material. Pick the row by the material that covers
most of the subject on screen.

| Mostly                        | World (`set_look { world: { preset } }`) | What does the work                                                                        | Direct lights                                      |
| ----------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Polished metal, chrome, gold  | `studio`                                 | Light boxes mirrored in the surface: long, soft, a dark gap between them to show the form | One weak key for the ground shadow only            |
| Glass, liquid, gems           | `studio`                                 | A bright shape **behind** the subject for it to refract, dark sides for its edges         | A rim from behind; no front light                  |
| Matte: stone, fabric, ceramic | `overcast` or `softbox`                  | Direction: a key at a grazing angle so texture and form cast small shadows                | Key + weak fill + rim                              |
| Plastic, paint, car paint     | `softbox` or `studio`                    | One large soft highlight along the longest curve                                          | Key + rim                                          |
| Emissive, screens, neon       | `night`                                  | The subject is the light: a dim world, bloom only on what is brighter than white          | A faint cool fill so the unlit parts are not black |
| Skin, food, anything organic  | `softbox`, warm                          | Large soft key, warm; never a hard top light                                              | Key + strong fill (ratio 2:1)                      |
| A place: landscape, room      | `sunset`, `overcast` or `night`          | A sky with a clear direction, fog for depth                                               | One sun with shadows                               |

A metal or glass subject with no environment is black: no number of direct lights fixes it.
An environment is not optional.

## 3. Place the direct lights from R

With **C** the subject's centre and the camera in front (+Z from the subject at the first
stop). Angles are measured from the camera's side.

| Light | Type                      | Position (from C)                                             | Start intensity                    | Job                                             |
| ----- | ------------------------- | ------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------- |
| Key   | `DirectionalLight`        | 35 to 50° to one side, 30 to 45° up, at 4 R                   | 2 to 3 (with a world at 1)         | Shape, and the only shadow                      |
| Fill  | none: the world           | The world's `strength`, or one large dim box opposite the key | Key-to-fill 3:1 product, 8:1 drama | Opens the shadow side                           |
| Rim   | `DirectionalLight`/`Spot` | 140 to 160° round (behind, opposite the key), 20 to 40° up    | 1.5 to 2 times the key             | Separates the subject from the ground           |
| Glow  | emissive plane or sprite  | Behind the subject, 1.5 R wide                                | Just under white on screen         | Gives glass something to show, lifts a dark set |

- The key goes on the side the subject's best face is **not**: light across a surface shows
  its form; light straight on it flattens it.
- The key is on the same side at every scroll stop. If the camera orbits past it, put the rig
  in a group and let it follow the camera by a third of the angle, so the light stays
  believable and the subject is never front-lit or fully back-lit.
- Point and spot lights are physical: intensity in candela, falling with distance squared. At
  a distance of 4 R a point light needs roughly `16 × R²` times the number that looks right
  at one unit. Prefer directional lights, which do not fall off.
- Three direct lights at most. Each is paid for on every pixel.

## 4. Fit the shadow to the subject

For the one light that casts (`light.shadow`):

- Orthographic box: `left/right/top/bottom` = ±1.3 × the larger of the subject's width and
  depth; `near` 0.1 R, `far` = the light's distance + 2 R. `camera.updateProjectionMatrix()`.
- `mapSize` 2048. `radius` 3 to 5. `normalBias` 0.02 to 0.05, `bias` -0.0001.
- A ground that only receives: a `ShadowMaterial` plane at the subject's base, opacity 0.25
  to 0.45, so the shadow falls on the page colour and there is no floor edge.
- Under it, a contact shadow: a dark radial gradient 1.2 times the subject's footprint,
  opacity 0.4 to 0.6. This is what stops it floating.

`set_look { shadows: { mode: "on", softness: 4 } }` does the fitting live;
`adapt_model { name }` does it again for a model that arrived later.

## 5. Calibrate exposure from the picture

Do not guess exposure: read the frame.

1. Tone mapping first: `neutral` when brand colours must stay exact, `agx` for the most
   natural roll-off, `aces` for contrast (it shifts saturated colours). `set_look { color:
{ toneMapping } }`.
2. `review_site`. It reports `glare`, `clipped-highlights` and `flat-frame`. Then by eye:
   - The subject's lit side sits at about two thirds of white, never at white.
   - Only the smallest highlights (a glint, a light box's core) reach white: under 1 % of the
     frame. More is `glare`: lower the world `strength` or the box `intensity` first, the
     exposure last.
   - The shadow side keeps detail: it is not the same value as the ground.
   - The ground is at least a third darker or lighter than the subject's edge next to it.
3. Change one thing per round, in this order: world `strength`, key intensity, fill ratio,
   `exposure` (steps of 0.1), then colour.
4. `compare_to_reference` when the developer gave a picture: it measures brightness,
   contrast, shadow depth, highlights and warmth against it and returns the patch for each.

## 6. Colour

- One warm and one cool: key warm (`#fff1e0`) with a cool fill and rim (`#dfe9ff`), or the
  reverse for a cold product. Same-colour light everywhere reads flat.
- Take the world's `sky` colours from the page's palette: `ground` near the page background,
  `horizon` a step lighter. Then the subject sits in the page instead of on it.
- Saturated light only as an accent from behind or below, under a fifth of the key.

## 7. Check it at every stop, and re-fit

Light set up at scroll 0 is wrong at scroll 60. For each stop of the journey:

1. `set_scroll`, `take_screenshot view:"site"`.
2. Is the subject still separated from the ground? Is a highlight now pointing straight at the
   camera (glare)? Has the shadow side taken over the frame?
3. Fix by turning the world (`world.rotation`, also animatable in the source with
   `scene.environmentRotation`) or moving one box (`azimuth`, `elevation`), not by adding
   lights.

Re-run the whole procedure when: a model is added or replaced (`adapt_model`), a material
class changes (matte to metal), the palette changes, the camera journey changes, or the
subject is scaled.

## 8. Write it into the source

- `save_look` writes world, shadows, tone mapping and exposure as `depthview-look.json`, and
  the saved look re-fits itself when models finish loading (`adapt.follow`).
- Direct lights you added or moved: `get_changes`, then `apply_changes_to_code` (added lights
  come back as JSX under `added`).
- Without the look: build the environment in code with `PMREMGenerator.fromScene()` on a
  small scene of emissive planes (the `threejs` guide, "Environment maps without a file").
  Never ship a 20 MB HDRI for a studio that six rectangles describe.

## What goes wrong

| Seen                                 | Cause                                          | Fix                                                        |
| ------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------- |
| Metal is black or grey plastic       | No environment, or one with nothing bright     | A `studio` world; a front card so nothing reflects black   |
| White blob over the subject          | Boxes over 10, bloom on top, exposure raised   | Boxes 3 to 7, bloom threshold 1.1, exposure back to 1      |
| Everything evenly lit, no form       | World too strong, key straight from the camera | World `strength` 0.6, key to the side at a grazing angle   |
| Subject melts into the ground        | No rim, ground the same value                  | A rim from behind; ground a third darker                   |
| Subject floats                       | No contact shadow                              | Section 4                                                  |
| Shadow in blocks or cut off          | Shadow box far larger than the subject         | Section 4; `get_lighting` names it                         |
| Glass is a black hole                | Nothing bright behind it                       | The glow plane; `transmission` needs something to transmit |
| Colours shift (red goes orange)      | ACES                                           | `neutral` or `agx`                                         |
| Good at the top, wrong half-way down | Rig fixed while the camera orbits              | Section 7                                                  |
| Point lights do nothing              | Physical units at a large scale                | Directional lights, or intensity scaled by distance²       |
