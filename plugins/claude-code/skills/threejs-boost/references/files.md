# Load less

See what is in the file first: `npx @gltf-transform/cli inspect model.glb`.

## One command for most models

```bash
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 2048
```

- `meshopt` decodes fast and also compresses animation. `draco` makes still geometry a bit smaller
  but takes longer to unpack. Each needs its decoder set on the `GLTFLoader`.
- It also joins, welds and simplifies. Compare the picture afterwards. If parts you address by name
  are gone, add `--join false` and `--flatten false`.

## Download size and GPU memory are two different things

| Format | Download | GPU memory of 2048 x 2048 with mipmaps |
| ------ | -------- | --------------------------------------- |
| JPEG, WebP, AVIF | Small | About 22 MB, always unpacked |
| KTX2 with ETC1S | Small | About 3 to 6 MB |
| KTX2 with UASTC | Larger | About 6 MB |

- Few textures: WebP is fine.
- Many or large textures, or phones: KTX2. ETC1S for colour, UASTC for normal maps, where ETC1S
  shows blocks. Loaded with `KTX2Loader`. The `etc1s` and `uastc` commands of gltf-transform need
  the KTX-Software tools installed.

## Size to the screen

A texture needs about as many pixels as the object covers on the largest screen. 4096 on something
300 pixels tall is waste. Roughness, metalness and occlusion can be half the size of the colour map
and share one image (one channel each).

## Do not load what nobody sees yet

- The page's text and a still picture first. Then the 3D with `import()`, when its section comes
  near.
- Low detail first, sharp later: `@needle-tools/gltf-progressive` adds this to any three.js loader.
- Compile the shaders behind the loader: `await renderer.compileAsync(scene, camera)`.
- `dispose()` geometry, materials, textures and render targets when a section is gone for good.
