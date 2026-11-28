# Clouds, smoke, fog and light shafts

Volumes are the most expensive thing a site can draw. Choose the cheapest technique that
sells the shot.

| Technique                                      | Cost                  | Looks like                                    | Use for                                             |
| ---------------------------------------------- | --------------------- | --------------------------------------------- | --------------------------------------------------- |
| `scene.fog` / `FogExp2`                        | Free                  | Distance haze                                 | Depth in every scene. Do this first                 |
| Height fog in a patched shader                 | Nearly free           | Fog pooling near the ground                   | Landscapes, floors                                  |
| Sprite stack (billboards with a noise texture) | Low–medium (overdraw) | Smoke, steam, mist, distant clouds            | Most websites. drei `<Cloud>` is this               |
| Ray-marched volume in a box                    | High                  | True volumetric clouds, smoke you fly through | Hero shots only                                     |
| Baked volume (VDB → 3D texture)                | Medium                | Sculpted, art-directed smoke and clouds       | igloo's approach: simulate offline, ship compressed |
| Screen-space light shafts                      | Low                   | God rays from a bright source                 | A sun behind objects                                |

## Live with Depthview

- `add_effect kind:"smoke"`: sprite puffs (`smoke`, `steam`, `ground-mist`, `fire`).
- `add_effect kind:"clouds"`: ray-marched box (`cumulus`, `overcast`, `wisps`, `sunset`).
- `add_effect kind:"fog"`: the same volume, thin and low (`ground-fog`, `haze`).

Tune with `set_effect`; the box is the object's `scale`. Volume uniforms: `uSteps` (cost),
`uDensity`, `uCoverage`, `uScale` (puff size), `uDetail`, `uEdge` / `uBottom` / `uTop` (how it
fades inside its box), `uAbsorption`, `uPowder`, `uSilver`, `uLightDir`, `uLightColor`,
`uShadowColor`, `uWind`. Point `uLightDir` at the scene's key light (`describe_scene` gives
its position) or the cloud is lit from somewhere else than everything around it.

The live version reads the depth of the solid scene (the result says `sceneDepth: true`), so a
cloud goes round the objects inside it and stops at the floor, and its noise comes from a
texture (`uNoise`), not arithmetic. The code `get_effect_code` writes does the same when you
pass it a depth texture. What is left for the source: marching large volumes at half
resolution (below). When `sceneDepth` is false (WebGL 1, a depth buffer that cannot be
copied) keep volumes clear of solid objects.

## Fog (do this in every scene)

```js
scene.fog = new THREE.FogExp2('#0b1220', 0.06); // same colour as the background
```

Fog only works if its colour **is** the background colour (or the sky at the horizon).
Density so the far end of the scene is 60–90% fogged. It hides the far clipping plane, gives
scale, and costs nothing. ShaderMaterials need `fog: true` and the fog chunks
(`fog_pars_vertex`, `fog_vertex`, `fog_pars_fragment`, `fog_fragment`) to take part.

Height fog, patched into materials after `#include <fog_fragment>`:

```glsl
float h = exp(-max(vWorldPosition.y - uFogBase, 0.0) * uFogFalloff);
float d = 1.0 - exp(-distance(cameraPosition, vWorldPosition) * uFogDensity);
gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogColor, h * d);
```

## Sprite smoke

Twenty to a hundred large camera-facing quads, each with a soft noise-shaped alpha, rising,
growing, turning slowly and fading. What sells it:

- A **texture with real smoke shapes** (a baked 2×2 or 8×8 flipbook from Houdini/EmberGen
  beats procedural noise), each sprite a different frame and rotation.
- Life cycle: fade in fast (first 8%), grow 2–4×, fade out slowly. Never pop.
- Fake lighting: darker at the bottom, or a normal-mapped sprite lit by the key light.
- Low alpha (0.1–0.3) and many overlaps, never a few opaque puffs.
- Soft particles (depth fade) where it meets the ground: see particles.
- Overdraw is the cost: big sprites near the camera fill the screen many times. Fewer,
  larger, lower-alpha sprites; or render them into a half-resolution target.

## Ray-marched volumes

Draw a box; for each pixel march a ray through it, sampling density and accumulating light.

```glsl
vec2 hitBox(vec3 ro, vec3 rd) {           // unit box, object space
  vec3 inv = 1.0 / rd;
  vec3 t0 = (vec3(-0.5) - ro) * inv, t1 = (vec3(0.5) - ro) * inv;
  vec3 mn = min(t0, t1), mx = max(t0, t1);
  return vec2(max(mn.x, max(mn.y, mn.z)), min(mx.x, min(mx.y, mx.z)));
}
// ro = camera in object space (mesh.worldToLocal), rd = normalize(vertexPosition - ro)
vec2 hit = hitBox(ro, rd);
if (hit.x > hit.y) discard;
hit.x = max(hit.x, 0.0);
float dt = (hit.y - hit.x) / STEPS;
float t = hit.x + dt * jitter;             // jitter: see below
float T = 1.0; vec3 L = vec3(0.0);         // transmittance, light
for (int i = 0; i < STEPS; i++) {
  if (T < 0.02) break;                     // early exit: nothing behind is visible
  vec3 p = ro + rd * t;
  float d = density(p);
  if (d > 0.001) {
    float sun = exp(-lightMarch(p) * absorption);      // Beer–Lambert towards the light
    float a = 1.0 - exp(-d * dt * absorption);
    L += T * a * (ambient + sunColor * sun);
    T *= 1.0 - a;
  }
  t += dt;
}
gl_FragColor = vec4(L / max(1.0 - T, 1e-4), 1.0 - T);
```

**Density.** Low-frequency noise for the shape, remapped by coverage, minus high-frequency
noise to erode the edges; multiplied by a height profile (flat bottom, round top for cumulus)
and a fade towards the box so the box never shows. Animate by offsetting the noise with wind.

**Lighting.** For each sample take 3–6 steps towards the light and sum the density:
`exp(-sum * absorption)` is how much sun arrives. Add:

- _Powder_: `1 - exp(-d * 2)` darkens thin edges facing the light: the creases of cumulus.
- _Phase function_ (Henyey–Greenstein, g ≈ 0.6, blended with a back lobe): the silver lining
  when looking towards the sun.
- _Ambient_ from the sky colour, stronger at the top.
  Brightness must not change when the step count changes: if it does, the `dt` factor is
  missing somewhere.

**The optimisations that make it shippable** (the first three matter most):

1. **Noise from textures, not arithmetic.** A tiling 3D texture (`Data3DTexture`, 64³–128³,
   one channel is 0.26–2 MB) with Perlin–Worley in it. One read replaces ~30 hash
   calls. Generate once at start-up or bake offline. This alone is often 5× faster.
2. **Half or quarter resolution.** Clouds have no sharp edges. Render the volume into a target
   at half size (a quarter of the pixels) and composite with a depth-aware (bilateral)
   upsample so it does not bleed over object edges.
3. **Jitter the ray start** with blue noise (a 64² or 128² tiling texture; interleaved gradient
   noise is the texture-free fallback). It turns the visible slices of a 24-step march into
   fine grain. Animate the jitter per frame only if a temporal filter accumulates it;
   otherwise keep it static, or it crawls.
4. **Bound the march**: only inside the box, stop at scene depth (read the depth texture and
   clamp `hit.y`), exit when transmittance is under 0.02, skip empty space with a cheap
   low-frequency density test before the detailed one.
5. **Fewer light steps** with growing step length; a cheaper density for them (two octaves).
6. **Temporal reprojection** for big skies: update a quarter of the pixels per frame and
   reproject the rest. Worth it only for a full-screen cloudscape.
7. Step counts: 24–40 for a contained cloud with jitter; 64+ only for close fly-throughs.

**Depth.** To sit correctly among objects the volume needs the scene's depth: render opaque
objects with a depth texture, pass it in, convert to a distance along the ray and stop there.
Draw the box with `depthTest: false` and `side: BackSide` then, and write the composite
yourself.

**Camera inside the box.** Front faces vanish when the camera enters. Switch to `BackSide`
while inside, with `depthTest: false` (a floor in front of the far faces would otherwise cut
the volume away), and clamp the start of the ray to 0. Depthview's effect and the code it
writes do this.

## Baked volumes

When the shape must be designed (a plume, a specific cloud, igloo's VDB shapes): simulate in
Houdini/Blender/EmberGen, export the density grid, ship it as a 3D texture. A 64³ single-
channel grid is 262 KB raw and compresses well; pack frames or channels for animation. Ray
march it exactly as above with `density(p) = texture(uVolume, p + 0.5).r`, and add scrolling
detail noise so it lives.

## Light shafts (god rays)

- **Screen-space radial blur** from the light's screen position over an occlusion mask
  (pmndrs `GodRaysEffect`): cheap, works only when the light is on screen.
- **Cone meshes** with a fresnel-faded additive shader along a spotlight: cheapest, great for
  stage lights and windows. Fade by depth and by angle to the view.
- **True volumetric** shafts march the shadow map: expensive; rarely worth it on the web.

## Checks before shipping a volume

`get_performance` with and without it (`remove_object`, measure, `reset_changes`), at pixel
ratio 2 and at phone size (`set_viewport`). More than a fifth of the frame: fewer steps, lower
resolution, smaller box on screen, or fall back to sprites on slow devices.
`audit_visuals` for banding in the soft gradients: add dither.
