import { rotate } from './vector.ts';
import type { Vec3 } from './vector.ts';

// A flat polygon: three or more vertex indices, counter-clockwise when seen from the front.
export type Face = {
    indices: number[];
    color?: string;
};

export type MeshOptions = {
    color?: string;
    doubleSided?: boolean;
};

export class Mesh {
    readonly vertices: Vec3[];
    readonly faces: Face[];
    position: Vec3 = [0, 0, 0];
    rotation: Vec3 = [0, 0, 0];
    // Used for faces that have no color of their own.
    color: string;
    // Open shapes like terrain need their back faces drawn too.
    doubleSided: boolean;

    constructor(vertices: Vec3[], faces: Face[], options: MeshOptions = {}) {
        this.vertices = vertices;
        this.faces = faces;
        this.color = options.color ?? '#9a86ff';
        this.doubleSided = options.doubleSided ?? false;
    }

    worldVertices() {
        return this.vertices.map(vertex => {
            const turned = rotate(vertex, this.rotation);

            return [
                turned[0] + this.position[0],
                turned[1] + this.position[1],
                turned[2] + this.position[2],
            ] as Vec3;
        });
    }

    // Moves the vertices so the mesh sits on the origin and reaches out to `radius` at most.
    // Models from files come in any size; this makes them fit the camera.
    fit(radius = 1) {
        const center = this.boundsCenter();
        let farthest = 0;

        for (const vertex of this.vertices) {
            vertex[0] -= center[0];
            vertex[1] -= center[1];
            vertex[2] -= center[2];

            const distance = Math.hypot(vertex[0], vertex[1], vertex[2]);
            farthest = Math.max(farthest, distance);
        }

        const scale = radius / (farthest || 1);

        for (const vertex of this.vertices) {
            vertex[0] *= scale;
            vertex[1] *= scale;
            vertex[2] *= scale;
        }

        return this;
    }

    private boundsCenter(): Vec3 {
        const low: Vec3 = [Infinity, Infinity, Infinity];
        const high: Vec3 = [-Infinity, -Infinity, -Infinity];

        for (const vertex of this.vertices) {
            for (let axis = 0; axis < 3; axis++) {
                low[axis] = Math.min(low[axis], vertex[axis]);
                high[axis] = Math.max(high[axis], vertex[axis]);
            }
        }

        return [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];
    }
}
