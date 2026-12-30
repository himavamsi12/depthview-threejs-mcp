# Fakes

Films and games do this everywhere. The rule: fake the picture, never the numbers.

## Bake light and shadows

Still lights on still objects need no light calculation at run time.

1. In Blender (Cycles): one lightmap UV layer without overlaps, bake **Combined** into a 2048 or
   4096 image, denoise it.
2. Export the `.glb` with those UVs. Blender's procedural nodes do not export: baking is what
   turns them into a texture.
3. Show it without lights:

```js
const baked = await new THREE.TextureLoader().loadAsync('/baked.jpg');
baked.flipY = false; // glTF UVs
baked.colorSpace = THREE.SRGBColorSpace;
model.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ map: baked }); });
renderer.shadowMap.enabled = false;
```

Breaks when: something moves (its shadow stays), or a surface is shiny (highlights must follow the
camera). For metal and glass keep a live material on that object only.

No Blender? Bake in the browser at load: render each lamp's light into a texture once and read it
in the shader. `radio-island.md` does this.

## Draw the still background once

The background goes into a texture with its depth. Each frame draws that one quad and the moving
objects, which are still hidden correctly by what stands in front.

```js
function stillBackground(renderer, scene) {
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  target.depthTexture = new THREE.DepthTexture(1, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { picture: { value: target.texture }, depth: { value: target.depthTexture } },
    depthFunc: THREE.AlwaysDepth,
    vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D picture,depth;varying vec2 at;
      void main(){
        gl_FragColor=texture2D(picture,at);gl_FragDepth=texture2D(depth,at).r;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  quad.frustumCulled = false;
  const page = new THREE.Scene(), none = new THREE.Camera(), size = new THREE.Vector2(), seen = new THREE.Matrix4();
  page.add(quad);
  return {
    dirty: true, // set it when something in the background changed
    draw(camera) {
      camera.updateMatrixWorld();
      const pose = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      renderer.getDrawingBufferSize(size);
      if (this.dirty || !pose.equals(seen) || size.x !== target.width || size.y !== target.height) {
        target.setSize(size.x, size.y);
        renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
        renderer.setRenderTarget(null); seen.copy(pose); this.dirty = false;
      }
      renderer.render(page, none);
    },
  };
}

// the loop
renderer.autoClear = true;  plate.draw(camera);
renderer.autoClear = false; renderer.render(moving, camera);
```

In a test scene with 30 background objects this went from 31 draw calls to 2 while the camera
rested. Give the moving scene its own lights. Breaks when the camera moves all the time: then it
is redrawn every frame and costs a little more than before. Mouse parallax counts as moving.

## Pre-render a fixed camera path

When the visitor only scrolls, the picture for every scroll position is known in advance.

- **Frames on a 2D canvas:** WebP or AVIF, 60 to 150 of them, loaded in order. Most reliable for
  scrubbing both ways.
- **Video:** much smaller, but seeking stutters unless a key frame comes every few frames.
  Depthview's `render_plate { kind: "scrub" }` makes such a clip from the three.js scene.

Almost no GPU work left, but a bigger download, one fixed aspect ratio, and nothing to click in the
scene. Make a separate, smaller set for phones.

## Impostors: far things as flat pictures

Take pictures of the object from 8 sides once at load, then draw one quad per copy that turns to
the camera and shows the nearest side.

- Good beyond the distance where the object is about 200 pixels tall.
- Draw them back to front with premultiplied alpha, or their edges get dark lines.
- Mix two neighbouring sides if the camera orbits closely, or the switch is visible.
- Keep real geometry for the few near ones.

## One draw call for many

- Same shape: `InstancedMesh`. Different shapes, same material: `BatchedMesh`.
- Never moves: merge with `mergeGeometries` from `BufferGeometryUtils`.
- Different materials on one object: store a material number per vertex, use one shader.

## Noise into a texture

`fbm()` in a fragment shader is paid for by every pixel in every frame. If the pattern stands
still, draw it once into a tiling texture with mipmaps and sample that. It also stops the shimmer
far away. Keep live noise only for what moves: water, fire, smoke.

## Soft things small

Glow, blurred reflections and frosted glass at a quarter of the size. If what lies behind the
frosted glass is still, blur it once and keep the picture.

## Shadows without a shadow map

A soft dark spot under the object: a radial gradient on a quad, scaled with its height. For a
turntable or a product page that is all the eye needs.
