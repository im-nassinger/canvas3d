import { Mesh } from './Mesh.ts';
import type { Face } from './Mesh.ts';
import { ValueNoise } from './ValueNoise.ts';
import type { Vec3 } from './vector.ts';

export type HeightBand = {
    // Highest level for this color, 0 (lowest point) to 1 (highest).
    upTo: number;
    color: string;
};

export type TerrainOptions = {
    // Grid cells per side. The mesh has size * size * 2 triangles.
    size?: number;
    // Width and depth of the whole grid in world units.
    width?: number;
    // Height from the water to the highest peak in world units.
    height?: number;
    seed?: number;
    // Hills across the grid. Higher means more and smaller hills.
    hills?: number;
    // Everything below this level (0 to 1) is flat water.
    seaLevel?: number;
    waterColor?: string;
    bands?: HeightBand[];
};

const DEFAULT_BANDS: HeightBand[] = [
    { upTo: 0.6, color: '#c8ff4d' },
    { upTo: 0.8, color: '#ffb347' },
    { upTo: 1, color: '#ff6b9a' },
];

const NOISE_OCTAVES = 4;

// A square grid shaped by value noise, centered on the origin, colored by height.
export function terrain(options: TerrainOptions = {}) {
    const size = options.size ?? 24;
    const width = options.width ?? 2.6;
    const height = options.height ?? 0.6;
    const hills = options.hills ?? 2.5;
    const seaLevel = options.seaLevel ?? 0.35;
    const waterColor = options.waterColor ?? '#9a86ff';
    const bands = options.bands ?? DEFAULT_BANDS;

    const levels = noiseLevels(size, hills, options.seed ?? 1);
    const vertices: Vec3[] = [];

    for (let row = 0; row <= size; row++) {
        for (let column = 0; column <= size; column++) {
            const level = Math.max(seaLevel, levels[row * (size + 1) + column]);
            const x = (column / size - 0.5) * width;
            const y = (level - seaLevel) * height;
            const z = (row / size - 0.5) * width;
            vertices.push([x, y, z]);
        }
    }

    const faces: Face[] = [];

    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            const topLeft = row * (size + 1) + column;
            const topRight = topLeft + 1;
            const bottomLeft = topLeft + size + 1;
            const bottomRight = bottomLeft + 1;

            for (const indices of [[topLeft, bottomLeft, topRight], [topRight, bottomLeft, bottomRight]]) {
                const level = averageLevel(indices, levels);
                const color = level <= seaLevel ? waterColor : bandColor(level, bands);
                faces.push({ indices, color });
            }
        }
    }

    // The mesh sits on y = 0; moving it down by half the height keeps it centered for the camera.
    const mesh = new Mesh(vertices, faces, { doubleSided: true });
    mesh.position = [0, -height / 2, 0];

    return mesh;
}

// Noise for every grid point, stretched so the lowest is exactly 0 and the highest exactly 1.
function noiseLevels(size: number, hills: number, seed: number) {
    const noise = new ValueNoise(seed);
    const levels: number[] = [];

    for (let row = 0; row <= size; row++) {
        for (let column = 0; column <= size; column++) {
            const x = (column / size) * hills;
            const y = (row / size) * hills;
            levels.push(noise.fractal(x, y, NOISE_OCTAVES));
        }
    }

    const lowest = Math.min(...levels);
    const highest = Math.max(...levels);
    const range = highest - lowest || 1;

    return levels.map(level => (level - lowest) / range);
}

function averageLevel(indices: number[], levels: number[]) {
    let sum = 0;

    for (const index of indices) {
        sum += levels[index];
    }

    return sum / indices.length;
}

function bandColor(level: number, bands: HeightBand[]) {
    for (const band of bands) {
        if (level <= band.upTo) return band.color;
    }

    return bands[bands.length - 1].color;
}
