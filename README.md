# @nassinger/canvas3d

A small 3D renderer for the plain 2D canvas, in TypeScript with no dependencies and no WebGL. It loads OBJ models, projects them, sorts the faces back to front and fills them with simple lighting. It also includes a terrain generator.

[Live demo](https://nassinger.com/#lab) | [npm](https://www.npmjs.com/package/@nassinger/canvas3d)

> Status: in development. The API below is the plan and may change before 1.0.

## Install

```sh
npm install @nassinger/canvas3d
```

## Quick start

```ts
import { Renderer, Camera, parseOBJ, torus } from '@nassinger/canvas3d';

const renderer = new Renderer(ctx);
const camera = new Camera({ fov: 60, distance: 5 });
const mesh = torus(1, 0.4, 32, 16);          // or parseOBJ(await (await fetch('model.obj')).text())

function frame(t: number) {
  mesh.rotation.y = t / 1000;
  renderer.clear('#0f0d13');
  renderer.draw(mesh, camera, { color: '#9a86ff', light: [0.4, -1, 0.6] });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

## Terrain

```ts
import { terrain } from '@nassinger/canvas3d';

const land = terrain({ size: 48, height: 6, seed: 7 }); // a mesh, colored by height
```

## API

| Call | What it does |
| --- | --- |
| `new Renderer(ctx)` | Draws into a 2D canvas context. |
| `new Camera({ fov, distance })` | An orbit camera. `camera.orbit(dx, dy)` for drag to rotate. |
| `parseOBJ(text)` | Reads vertices and faces from an OBJ file into a `Mesh`. |
| `box()`, `sphere()`, `torus()` | Built-in shapes. |
| `terrain({ size, height, seed })` | A grid mesh shaped by value noise. |
| `renderer.draw(mesh, camera, options)` | Transforms, culls, sorts and fills the faces. |

## How it works

1. **Transform.** Each vertex is rotated and moved into camera space with a small 4x4 matrix.
2. **Project.** Divide x and y by depth, so things further away look smaller.
3. **Cull.** Faces pointing away from the camera are skipped.
4. **Light.** Brightness = dot product of the face normal and the light direction. One line, flat shading.
5. **Painter's sort.** Faces are sorted by average depth and drawn from the back to the front with canvas `fill()`, so near faces cover far ones. No depth buffer needed.

## License

MIT
