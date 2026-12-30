# Draw less

These change the source. Do one, measure, then the next.

## Cap the pixel ratio

```js
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
composer?.setPixelRatio(renderer.getPixelRatio());
```

From 2 to 1.5 is 44 % fewer pixels in every full-size pass. Thin lines and small text drawn in the
canvas show it first: keep 2 there, or put the text in HTML.

React Three Fiber: `<Canvas dpr={[1, 1.5]}>`.

## Sharp when still

Low while something moves, full when it rests. The eye does not see the difference in motion.

```js
const cap = Math.min(devicePixelRatio, 2);
let sharp;
function touched() {
  if (renderer.getPixelRatio() !== 1) renderer.setPixelRatio(1);
  clearTimeout(sharp);
  sharp = setTimeout(() => { renderer.setPixelRatio(cap); draw(); }, 250);
}
controls.addEventListener('change', touched);
addEventListener('scroll', touched, { passive: true });
```

Each change of the ratio reallocates the drawing buffer. Do it on start and stop, not every frame.
React Three Fiber: drei's `<AdaptiveDpr>` with `performance={{ min: 0.5 }}` on the canvas.

## Limit the frame rate, only when nobody is touching it

```js
let last = 0, active = 0;
for (const e of ['pointermove', 'pointerdown', 'wheel', 'touchmove', 'keydown'])
  addEventListener(e, () => { active = performance.now() + 1000; }, { passive: true });

renderer.setAnimationLoop((t) => {
  const fps = performance.now() < active ? 60 : 30;
  if (t - last < 1000 / fps - 3) return;
  const dt = Math.min((t - last) / 1000, 0.1);
  last = t;
  update(dt); // movement must use dt
  renderer.render(scene, camera);
});
```

An animation with a fixed step (`mesh.rotation.y += 0.01`) runs at half speed here. Change it to
`+= 0.6 * dt` first. Search the source for `+=` inside the loop.

## Stop when it cannot be seen

```js
let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '120px' })
  .observe(renderer.domElement);
// first line of the loop:
if (!visible) return;
```

Browsers already pause a hidden tab. They do not pause a canvas that is scrolled away. A **fixed**
canvas behind the page always counts as visible: hide it by section instead, and stop drawing when
opaque content covers it. A Pause button must stop the drawing, not only the camera.

## Draw on demand

For a scene that comes to rest (a product viewer, a configurator):

```js
let wanted = true;
const draw = () => { wanted = true; };
controls.addEventListener('change', draw);
addEventListener('resize', draw);
renderer.setAnimationLoop(() => {
  controls.update();
  if (!wanted) return;
  wanted = false;
  renderer.render(scene, camera);
});
```

Call `draw()` when a texture or model finishes loading too, or the scene stays half empty.
React Three Fiber: `<Canvas frameloop="demand">` and `invalidate()`.

## Fewer and smaller passes

- Reflections, transmission, ambient occlusion, glow and depth of field at half size or less.
  They are soft, nobody sees the difference.
- A reflection of slow things can be redrawn every second frame.
- Shadows of a still scene: `renderer.shadowMap.autoUpdate = false`, then
  `renderer.shadowMap.needsUpdate = true` when something changed.
- MSAA 4 instead of 8, and none on the small passes.

## CPU, not GPU

Drawing in a worker with `OffscreenCanvas` frees the page for scrolling and clicks. It does not
reduce the GPU work or the heat.
