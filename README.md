# @nassinger/canvas3d

A small 3D renderer for the plain 2D canvas, in TypeScript with no dependencies and no WebGL. It loads OBJ models, projects them, sorts the faces back to front and fills them with simple lighting. It also includes a terrain generator.

[Live demo](https://nassinger.com/#lab) | [npm](https://www.npmjs.com/package/@nassinger/canvas3d)

## Install

```sh
npm install @nassinger/canvas3d
```

## Quick start

```ts
import { Renderer, Camera, torus } from '@nassinger/canvas3d';

const renderer = new Renderer(ctx);               // size defaults to the canvas size
const camera = new Camera({ fov: 55, distance: 4 });
const ring = torus(1, 0.4, 32, 16);
ring.color = '#9a86ff';

function frame(time: number) {
  ring.rotation = [time / 2000, time / 1000, 0];
  renderer.clear('#0f0d13');
  renderer.draw(ring, camera, { light: [-0.4, -1, -0.5] });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

## Models and terrain

```ts
import { parseOBJ, terrain } from '@nassinger/canvas3d';

const response = await fetch('model.obj');
const text = await response.text();
const model = parseOBJ(text).fit(1);              // centered on the origin, radius 1

const land = terrain({ size: 32, seed: 7 });      // a grid shaped by value noise, colored by height

renderer.draw([model, land], camera);             // several meshes are sorted together
```

## API

| Call | What it does |
| --- | --- |
| `new Renderer(ctx, width?, height?)` | Draws into a 2D canvas context. `resize(width, height)` when the canvas changes (use CSS pixels if you scale the context for devicePixelRatio). |
| `renderer.draw(meshes, camera, { light, ambient, fog })` | Transforms, culls, lights, sorts and fills the faces of one mesh or a list. `light` is the direction the light travels; `ambient` (0 to 1) is how bright unlit faces are; `fog: { color, near, far }` fades faces into a color with distance. `drawnFaces` tells how many made it. |
| `renderer.clear(color?)` | Fills the canvas, or clears it when no color is given. |
| `new Camera({ fov, distance, yaw, pitch })` | An orbit camera that always looks at the origin. `orbit(deltaYaw, deltaPitch)` for drag to rotate. |
| `new Mesh(vertices, faces, { color, doubleSided })` | Vertices are `[x, y, z]`; a face is `{ indices, color? }` with three or more indices, counter-clockwise from the front. Set `position`, `rotation` (radians around x, y, z) and `color` any time. |
| `mesh.fit(radius)` | Centers the mesh and scales it to the given radius. |
| `parseOBJ(text)` | Reads `v` and `f` lines of an OBJ file into a `Mesh`. Faces keep their polygon shape. |
| `box(size)`, `sphere(radius, segments, rings)`, `torus(radius, tube, segments, sides)`, `torusKnot(p, q, radius, tube, segments, sides)` | Built-in shapes. `torusKnot(2, 3)` is a trefoil knot. |
| `terrain({ size, width, height, seed, hills, seaLevel, waterColor, bands })` | A grid mesh shaped by value noise, flat water under `seaLevel`, colored by height bands. |
| `new ValueNoise(seed)` | The noise behind `terrain`: `at(x, y)` and `fractal(x, y, octaves)`, both 0 to 1. |

## How it works

1. **Transform.** Each vertex is turned by the mesh rotation and moved by its position, then turned into camera space by the camera's yaw and pitch.
2. **Project.** Divide x and y by depth, so things further away look smaller.
3. **Cull.** A face whose normal points away from the camera is skipped (or flipped, for double-sided meshes like terrain).
4. **Light.** Brightness = dot product of the face normal and the direction toward the light, plus some ambient. Flat shading: one color per face.
5. **Painter's sort.** Faces are sorted by average depth and drawn from the back to the front with canvas `fill()`, so near faces cover far ones. No depth buffer needed.

Faces closer than 0.05 to the camera are dropped, not clipped, so keep the camera outside the model. Sorting by average depth can get the order wrong for long faces that cross each other; small faces hide that.

## Demo

`npm run demo` serves `demo/` on port 8095: terrain, a striped torus, three shapes passing each other, and an OBJ model (open your own file).

## License

MIT
