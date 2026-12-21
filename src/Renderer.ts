import type { Camera } from './Camera.ts';
import type { Mesh } from './Mesh.ts';
import { parseHex, shade } from './color.ts';
import type { Rgb } from './color.ts';
import { cross, dot, normalize, subtract } from './vector.ts';
import type { Vec3 } from './vector.ts';

export type DrawOptions = {
    // The direction the light travels, so [0, -1, 0] shines straight down.
    light?: Vec3;
    // Brightness of faces the light does not reach, 0 to 1.
    ambient?: number;
    // Faces fade into this color with distance: untouched at `near`, gone at `far` (camera distances).
    fog?: Fog;
};

export type Fog = {
    color: string;
    near: number;
    far: number;
};

type Lighting = {
    towardLight: Vec3;
    ambient: number;
    fog: Fog | undefined;
};

type ScreenFace = {
    depth: number;
    points: number[];
    fill: string;
};

// Faces closer than this to the camera are skipped instead of clipped.
const NEAR_DEPTH = 0.05;

export class Renderer {
    private readonly context: CanvasRenderingContext2D;
    private readonly colorCache = new Map<string, Rgb>();
    width: number;
    height: number;
    // Faces drawn by the last draw() call, after culling.
    drawnFaces = 0;

    constructor(context: CanvasRenderingContext2D, width?: number, height?: number) {
        this.context = context;
        this.width = width ?? context.canvas.width;
        this.height = height ?? context.canvas.height;
    }

    resize(width: number, height: number) {
        this.width = width;
        this.height = height;
    }

    clear(color?: string) {
        if (color === undefined) {
            this.context.clearRect(0, 0, this.width, this.height);
            return;
        }

        this.context.fillStyle = color;
        this.context.fillRect(0, 0, this.width, this.height);
    }

    // Draws one mesh, or several sorted together so they can pass in front of each other.
    draw(meshes: Mesh | Mesh[], camera: Camera, options: DrawOptions = {}) {
        const meshList = Array.isArray(meshes) ? meshes : [meshes];
        const lightTravel = options.light ?? [-0.4, -1, -0.5];
        const towardLight = normalize([-lightTravel[0], -lightTravel[1], -lightTravel[2]]);
        const ambient = options.ambient ?? 0.3;

        const screenFaces: ScreenFace[] = [];

        for (const mesh of meshList) {
            this.collectFaces(mesh, camera, { towardLight, ambient, fog: options.fog }, screenFaces);
        }

        // Painter's algorithm: far faces first, so near ones paint over them.
        screenFaces.sort((a, b) => b.depth - a.depth);

        for (const face of screenFaces) {
            this.fillFace(face);
        }

        this.drawnFaces = screenFaces.length;
    }

    private collectFaces(mesh: Mesh, camera: Camera, lighting: Lighting, output: ScreenFace[]) {
        const { towardLight, ambient, fog } = lighting;
        const fogColor = fog === undefined ? undefined : this.rgb(fog.color);

        const world = mesh.worldVertices();
        const view = world.map(point => camera.toView(point));
        const eye = camera.position;
        const focalLength = camera.focalLength(this.width, this.height);
        const centerX = this.width / 2;
        const centerY = this.height / 2;

        for (const face of mesh.faces) {
            const tooClose = face.indices.some(index => view[index][2] < NEAR_DEPTH);
            if (tooClose) continue;

            const first = world[face.indices[0]];
            const second = world[face.indices[1]];
            const third = world[face.indices[2]];
            const edgeA = subtract(second, first);
            const edgeB = subtract(third, first);
            let normal = normalize(cross(edgeA, edgeB));

            const towardEye = subtract(eye, first);
            const facesCamera = dot(normal, towardEye) > 0;

            if (!facesCamera) {
                if (!mesh.doubleSided) continue;
                normal = [-normal[0], -normal[1], -normal[2]];
            }

            const lit = Math.max(0, dot(normal, towardLight));
            const brightness = ambient + (1 - ambient) * lit;
            const baseColor = this.rgb(face.color ?? mesh.color);

            const points: number[] = [];
            let depthSum = 0;

            for (const index of face.indices) {
                const [x, y, depth] = view[index];
                points.push(centerX + (x * focalLength) / depth);
                points.push(centerY - (y * focalLength) / depth);
                depthSum += depth;
            }

            const depth = depthSum / face.indices.length;
            let fogAmount = 0;

            if (fog !== undefined) {
                const throughFog = (depth - fog.near) / (fog.far - fog.near);
                fogAmount = Math.max(0, Math.min(1, throughFog));
            }

            const fill = shade(baseColor, brightness, fogColor, fogAmount);
            output.push({ depth, points, fill });
        }
    }

    private fillFace(face: ScreenFace) {
        const context = this.context;
        const points = face.points;

        context.beginPath();
        context.moveTo(points[0], points[1]);

        for (let i = 2; i < points.length; i += 2) {
            context.lineTo(points[i], points[i + 1]);
        }

        context.closePath();
        context.fillStyle = face.fill;
        context.fill();

        // Anti-aliased edges leave hairline gaps between neighbors; a thin stroke in the same color covers them.
        context.strokeStyle = face.fill;
        context.lineWidth = 0.75;
        context.lineJoin = 'round';
        context.stroke();
    }

    private rgb(hex: string) {
        let color = this.colorCache.get(hex);

        if (color === undefined) {
            color = parseHex(hex);
            this.colorCache.set(hex, color);
        }

        return color;
    }
}
