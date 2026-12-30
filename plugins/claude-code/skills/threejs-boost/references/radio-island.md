# Worked example: Radio Island

A radio hut on an island in a lake, in autumn rain and in snow, drawn live in plain three.js. The
look was designed first as a Blender film. Then every shape, material and lamp was written again in
JavaScript and GLSL and compared with the film frame by frame. It was not made with the Depthview
tools. It is here because almost every trick in this skill is in it.

| | |
| - | - |
| Download | 772 KB: 101 KB of code, 671 KB of three.js. 203 KB compressed |
| Model files, image files | None |
| Triangles per frame, reflection included | 3.3 million in rain, 1.5 million in snow |
| Speed | 60 fps at 2047 x 1125, on one laptop |
| The same view in Blender | 60 to 100 seconds a frame, on two CPU cores |

## The order it is built in

1. **Shapes.** The hut is two functions, `box()` and `tube()`. Walls are stacked planks that skip
   the window openings, letters are tubes along strokes. Trees grow toward random points in their
   crown (space colonisation). Stones are spheres cut by random planes.
2. **Light and materials.** Colour comes from Perlin noise at the 3D position: no UVs, no seams.
3. **Air and water.** Everything far fades into the exact colour of the sky behind it. The lake
   mirrors a second, cheaper drawing of the scene.
4. **Weather and finish.** Glow, colour curve, then rain, snow and leaves over the picture.

## What is faked, and what it saves

- **15 lamps, worked out once.** At load a shader adds up all lamps, with shadows, for a
  138 x 120 x 56 grid around the island and stores strength and direction in two 3D textures.
  After that a pixel reads two textures instead of testing 37 light samples. In a software
  renderer this change and lighter grass and water together halved the frame time.

  ```glsl
  vec3 light = textureLod(uStrength, at, 0.).rgb;   // baked at load
  vec3 toLamp = textureLod(uDirection, at, 0.).xyz; // its length says how one-sided the light is
  float k = length(toLamp);
  vec3 lit = light * ((1. - k) * .25 + k * max(dot(N, toLamp / k), 0.));
  ```

  Grid points inside a wall are moved in front of it before baking, or indoor light leaks out.

- **1,400 far trees and bushes are flat pictures.** 10 kinds from 8 sides in one atlas, drawn at load. One
  draw call. Only the 8 near trees are real.
- **Grass by instancing.** Seven clump shapes, about 8,000 copies. The reflection draws a third of
  the blades, each nearly three times as wide.
- **The hut is one draw call.** Each vertex carries a material number, one shader does paint, tin,
  wood and neon.
- **Hidden ground is drawn last.** Grass first, the soil under it after, so covered pixels are
  thrown away before the expensive shader runs.
- **Glow at a quarter of the size.** Water ripples in a small texture of their own, spread over the
  screen.
- **The change of season hides behind a tree trunk** that passes close to the camera, so two scenes
  are on screen for only half a second.

## What it still pays for

The noise of wood, stone and paint is calculated for every pixel in every frame. Drawing it into
textures once at load, as `fakes.md` says, is the next thing to do. A tiny download is not the same
as light work for the GPU: check both.
