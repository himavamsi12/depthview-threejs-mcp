# Modelling the subject in code

When there is no model file, the subject is built from three.js geometry. That is not a
second-best: a product made of turned, extruded and bevelled parts is exactly what these
classes produce, and it loads in no time. What it cannot do is organic sculpture (a face, an
animal, cloth): ask for a model there, or `find_assets`.

Check signatures with `three_docs { name }`; defaults below are from r187.

## Think like a workshop

Take the object apart into pieces that a machine could make:

| The piece is                                                                       | Made with                                                                     |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Round about an axis: bottle, cap, glass, knob, ring, column, bowl, lens, wheel     | `LatheGeometry` from a profile                                                |
| A flat outline with thickness: block bottle, phone, card, key, logo, bracket, gear | `ExtrudeGeometry` from a `Shape`, with a bevel                                |
| A box with soft edges                                                              | `RoundedBoxGeometry`, or an extruded rounded rectangle (better bevel control) |
| A line with thickness: cable, tube, handle, frame, ribbon                          | `TubeGeometry` along a `CatmullRomCurve3`                                     |
| Many of the same: screws, studs, keys, tiles, seeds                                | `InstancedMesh`                                                               |
| A natural lump: rock, ice, a planet, a pebble                                      | `IcosahedronGeometry(1, 5+)` displaced with noise                             |
| Lettering, a logo, a dial                                                          | A `CanvasTexture` (colour, `alphaMap` or `bumpMap`)                           |

Each piece is its own mesh with its own material and a `name`, grouped under one `Group`
whose origin is where the object stands (y = 0 at its base). Then it can be placed, turned
and grounded as one.

## A profile on a lathe

x is the radius (above 0), y the height. Every corner in the profile is an edge on the
object, so every corner gets two or three points: that is the bevel.

```js
const profile = [
  [0.0, 0.0],
  [0.3, 0.0], // the base, to the edge
  [0.315, 0.012], // a small chamfer instead of a sharp corner
  [0.315, 0.07],
  [0.3, 0.085], // the wall, and the chamfer at its top
  [0.255, 0.085],
  [0.255, 0.16], // a step in
  [0.0, 0.16], // closed on the axis
].map(([r, y]) => new THREE.Vector2(r, y));
const collar = new THREE.LatheGeometry(profile, 96);
```

- For a curved body (a vase, a glass) run the control points through
  `new THREE.SplineCurve(points).getPoints(60)` first.
- Segments round: 96 for something seen whole, 128 to 160 for a close-up.
- A lathe's UVs run round the axis. A texture on a flat top comes out as radial streaks:
  for that mesh write the UVs from the positions
  (`uv.setXY(i, pos.getX(i) * k, pos.getZ(i) * k)`).
- The normals at a sharp profile corner are averaged and shade as a soft roll. For a crisp
  edge either keep the chamfer points close together, or
  `BufferGeometryUtils.toCreasedNormals(geometry, Math.PI / 6)`.

## An outline, extruded and bevelled

```js
const roundedRect = (w, d, r) => {
  const s = new THREE.Shape();
  const x = -w / 2,
    y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + d - r);
  s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + d);
  s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};

/** A block with rounded corners and a bevel on every edge, standing on y = 0. */
function block(w, d, h, corner, bevel) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, d - bevel * 2, corner), {
    depth: h - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 8,
    curveSegments: 24,
  });
  g.rotateX(-Math.PI / 2); // extrusion runs along +z: stand it up
  g.translate(0, bevel, 0);
  return g;
}
```

- The bevel adds to the outline and to the depth: subtract it from both, as above, to keep
  the outer size.
- `bevelSegments` 6 to 8 for a round edge that catches a soft line of light; 1 for a hard
  chamfer.
- Holes: `shape.holes.push(new THREE.Path()...)`. A logo: build the `Shape` from its
  outline, or `SVGLoader` (`three/addons/loaders/SVGLoader.js`) and
  `SVGLoader.createShapes(path)`.

## Detail cut into a surface

Real grooves, where the silhouette shows them. Displace the vertices and recompute the
normals:

```js
const FLUTES = 120;
const geo = new THREE.CylinderGeometry(R, R, H, FLUTES * 6, 1, true); // 6 vertices per flute
const p = geo.attributes.position;
for (let i = 0; i < p.count; i++) {
  const a = Math.atan2(p.getZ(i), p.getX(i));
  const r = R - 0.011 * (0.5 + 0.5 * Math.cos(a * FLUTES));
  p.setXYZ(i, Math.cos(a) * r, p.getY(i), Math.sin(a) * r);
}
geo.computeVertexNormals();
```

The same idea makes knurling (two crossing sets), threads (the angle plus the height),
ribs, facets. The count of segments must be several per feature or it aliases into noise.

Detail that is too fine for the silhouette goes into a map instead: a `bumpMap` or
`normalMap` drawn on a canvas (brushed lines, a grid, engraved text), or
`set_surface detail` which draws it for you.

## A natural shape

```js
const geo = new THREE.IcosahedronGeometry(1, 6); // even triangles, no pole
const p = geo.attributes.position;
const v = new THREE.Vector3();
for (let i = 0; i < p.count; i++) {
  v.fromBufferAttribute(p, i);
  const n = fbm(v.x * 1.4, v.y * 1.4, v.z * 1.4); // your noise, 3 to 5 octaves
  v.multiplyScalar(1 + n * 0.22);
  p.setXYZ(i, v.x, v.y, v.z);
}
geo.deleteAttribute('uv'); // so the seam vertices can be joined
const rock = BufferGeometryUtils.mergeVertices(geo);
rock.computeVertexNormals();
```

- An icosahedron has duplicated vertices along edges: without `mergeVertices` the displaced
  surface cracks and shades in facets.
- `three/addons/math/ImprovedNoise.js` and `SimplexNoise.js` are in the package.
- Faceted on purpose (a crystal, low-poly): `flatShading: true`, detail 0 to 2, and stretch
  the shape (`geo.scale(1, 1.8, 1)`) so it is not a ball.
- Liquid, blobs, anything that must move every frame: displace in the vertex shader
  (`patch_shader` on `#include <begin_vertex>`), not on the CPU.

## Surface, drawn on a canvas

```js
function labelTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, 1024, 1024); // black: cut out
  x.fillStyle = '#fff';
  x.textAlign = 'center'; // white: ink
  x.font = "300 118px 'Cormorant Garamond', Georgia, serif";
  x.letterSpacing = '34px';
  x.fillText('NOCTUA', 512, 470);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t; // use as alphaMap
}
```

- Wait for `document.fonts.ready` before drawing, or the label is set in the fallback font.
- As `map` the texture is colour: `texture.colorSpace = THREE.SRGBColorSpace`. As
  `alphaMap`, `bumpMap`, `roughnessMap` it is data: leave it.
- Tiling noise for stone, concrete, leather: value noise summed over octaves into
  `ImageData`, wrapped by taking the lattice coordinates modulo the period, then
  `RepeatWrapping` and `repeat`.
- 1024 for a label seen close, 512 for a tiling surface. `anisotropy` 8 for anything seen
  at a slant.

## What makes it read as real

- **Bevels on every edge**, 2 to 5% of the piece's size.
- **Thickness.** Glass has a thick foot; a cap has a lid and a skirt; a ring has an inside.
  A single surface with no thickness looks like paper.
- **Parts that meet with a small gap or a step**, not flush: a collar between cap and
  bottle, a seam, a foot. The shadow in the gap is free detail.
- **Imperfection in the surface, not the shape**: a faint bump, a brushed direction, a
  variation in colour towards the edges. Never in the silhouette of a manufactured object.
- **Real proportions.** Look the object up: a 50 ml bottle is about 6 × 3.5 × 9 cm, its cap
  a third of the height. Keep those ratios in scene units.
- **Shadows on the pieces**: `castShadow` on each part, `receiveShadow` on what it stands on.
- Name every mesh. Under 60 draw calls for a product: merge what shares a material and never
  moves apart (`BufferGeometryUtils.mergeGeometries`).

## Models and textures the developer brings

`import_asset` only brings in CC0 files and says so. Anything else (a purchased model, a scan,
a font, a photo) needs a licence that allows use on a public site: ask where it came from
before building on it, and keep a `CREDITS.md` beside the assets with source, author and
licence for each. Never copy a model, texture or shader out of another live site.

## When to stop modelling and ask for a file

A recognisable real product (a specific shoe, phone, car), anything organic, anything with
many small parts (a watch movement). Say what code can and cannot do, build the set, light
and motion around a stand-in of the right size, and take the glTF when it comes:
`import_asset` or the user's file, then `adapt_model`.
