import { Mesh } from './Mesh.ts';
import type { Face } from './Mesh.ts';
import type { Vec3 } from './vector.ts';

// Reads the vertex (`v`) and face (`f`) lines of a Wavefront OBJ file. Everything else is skipped.
// Face entries like `3/1/2` keep only the vertex index; negative indices count from the end.
export function parseOBJ(text: string) {
    const vertices: Vec3[] = [];
    const faces: Face[] = [];

    for (const line of text.split('\n')) {
        const parts = line.trim().split(/\s+/);
        const keyword = parts[0];

        if (keyword === 'v') {
            const x = Number(parts[1]);
            const y = Number(parts[2]);
            const z = Number(parts[3]);
            vertices.push([x, y, z]);
        }

        if (keyword === 'f') {
            const entries = parts.slice(1);
            const indices = entries.map(entry => toVertexIndex(entry, vertices.length));
            if (indices.length >= 3) faces.push({ indices });
        }
    }

    return new Mesh(vertices, faces);
}

function toVertexIndex(entry: string, vertexCount: number) {
    const number = Number.parseInt(entry, 10);

    if (number < 0) return vertexCount + number;

    return number - 1;
}
