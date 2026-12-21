import { box, parseOBJ, sphere, terrain, torus, torusKnot } from '../src/index.ts';
import type { Mesh } from '../src/index.ts';
import gemText from './models/gem.obj?raw';

export const COLORS = ['#c8ff4d', '#ff6b9a', '#9a86ff', '#ffb347'];

export type Scene = {
    name: string;
    tip: string;
    pitch: number;
    build(seed: number): Mesh[];
    // Called every frame with seconds since start, for scenes that move on their own.
    animate?(meshes: Mesh[], seconds: number): void;
};

const terrainScene: Scene = {
    name: 'Terrain',
    tip: 'Value noise on a grid, colored by height. Drag to orbit, tap for new land.',
    pitch: 0.55,
    build: seed => [terrain({ size: 32, seed })],
};

const torusScene: Scene = {
    name: 'Torus',
    tip: 'Every face is sorted back to front and filled by hand. Drag to orbit.',
    pitch: 0.9,
    build() {
        const ring = torus(0.85, 0.36, 28, 12);

        ring.faces.forEach((face, index) => {
            const segment = Math.floor(index / 12);
            face.color = COLORS[Math.floor(segment / 2) % COLORS.length];
        });

        return [ring];
    },
};

const knotScene: Scene = {
    name: 'Knot',
    tip: 'A trefoil knot from torusKnot(2, 3). Drag to orbit.',
    pitch: 0.7,
    build() {
        const knot = torusKnot(2, 3, 1.25, 0.17, 120, 8);

        knot.faces.forEach((face, index) => {
            const segment = Math.floor(index / 8);
            face.color = COLORS[Math.floor(segment / 24) % COLORS.length];
        });

        return [knot];
    },
};

const shapesScene: Scene = {
    name: 'Shapes',
    tip: 'Three meshes sorted together, so they can pass in front of each other.',
    pitch: 0.35,
    build() {
        const cube = box(0.8);
        const ball = sphere(0.5, 18, 12);
        const ring = torus(0.45, 0.17, 24, 10);

        cube.color = COLORS[0];
        ball.color = COLORS[1];
        ring.color = COLORS[2];

        return [cube, ball, ring];
    },
    animate(meshes, seconds) {
        meshes.forEach((mesh, index) => {
            const angle = seconds * 0.6 + (index * Math.PI * 2) / meshes.length;
            const x = Math.cos(angle) * 1.1;
            const bob = Math.sin(seconds * 1.3 + index) * 0.15;
            const z = Math.sin(angle) * 1.1;

            mesh.position = [x, bob, z];
            mesh.rotation = [seconds * 0.7, seconds * (0.4 + index * 0.3), 0];
        });
    },
};

const modelScene: Scene = {
    name: 'Model',
    tip: 'A gem read from an .obj file. Open your own below; it gets centered and scaled to fit.',
    pitch: 0.4,
    build() {
        const gem = parseOBJ(gemText).fit(1.2);
        gem.color = COLORS[2];

        return [gem];
    },
};

export const SCENES = [terrainScene, torusScene, knotScene, shapesScene, modelScene];
