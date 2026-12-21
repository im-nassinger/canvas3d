import { Mesh } from './Mesh.ts';
import type { Face } from './Mesh.ts';
import { add, cross, dot, normalize, scale, subtract } from './vector.ts';
import type { Vec3 } from './vector.ts';

const TAU = Math.PI * 2;

export function box(size = 1) {
    const half = size / 2;
    const vertices: Vec3[] = [];

    for (const x of [-half, half]) {
        for (const y of [-half, half]) {
            for (const z of [-half, half]) {
                vertices.push([x, y, z]);
            }
        }
    }

    // Vertex index = x * 4 + y * 2 + z, with 0 for the negative side and 1 for the positive.
    const faces: Face[] = [
        { indices: [0, 1, 3, 2] },
        { indices: [4, 6, 7, 5] },
        { indices: [0, 4, 5, 1] },
        { indices: [2, 3, 7, 6] },
        { indices: [0, 2, 6, 4] },
        { indices: [1, 5, 7, 3] },
    ];

    return new Mesh(vertices, faces);
}

// A globe of quads with triangle fans at the poles.
export function sphere(radius = 1, segments = 16, rings = 10) {
    const vertices: Vec3[] = [[0, radius, 0]];

    for (let ring = 1; ring < rings; ring++) {
        const polar = (ring / rings) * Math.PI;
        const ringRadius = Math.sin(polar) * radius;
        const y = Math.cos(polar) * radius;

        for (let segment = 0; segment < segments; segment++) {
            const angle = (segment / segments) * TAU;
            vertices.push([Math.cos(angle) * ringRadius, y, Math.sin(angle) * ringRadius]);
        }
    }

    const bottomPole = vertices.length;
    vertices.push([0, -radius, 0]);

    const ringStart = (ring: number) => 1 + (ring - 1) * segments;
    const faces: Face[] = [];

    for (let segment = 0; segment < segments; segment++) {
        const next = (segment + 1) % segments;
        const firstRing = ringStart(1);
        const lastRing = ringStart(rings - 1);

        faces.push({ indices: [0, firstRing + next, firstRing + segment] });
        faces.push({ indices: [bottomPole, lastRing + segment, lastRing + next] });

        for (let ring = 1; ring < rings - 1; ring++) {
            const upper = ringStart(ring);
            const lower = ringStart(ring + 1);
            faces.push({ indices: [upper + segment, upper + next, lower + next, lower + segment] });
        }
    }

    return new Mesh(vertices, faces);
}

// A ring of `segments` quads around, each band `sides` quads around the tube.
export function torus(radius = 1, tube = 0.4, segments = 32, sides = 16) {
    const vertices: Vec3[] = [];

    for (let segment = 0; segment < segments; segment++) {
        const around = (segment / segments) * TAU;

        for (let side = 0; side < sides; side++) {
            const angle = (side / sides) * TAU;
            const distanceFromCenter = radius + Math.cos(angle) * tube;
            const x = Math.cos(around) * distanceFromCenter;
            const y = Math.sin(angle) * tube;
            const z = Math.sin(around) * distanceFromCenter;
            vertices.push([x, y, z]);
        }
    }

    const faces: Face[] = [];

    for (let segment = 0; segment < segments; segment++) {
        const nextSegment = (segment + 1) % segments;

        for (let side = 0; side < sides; side++) {
            const nextSide = (side + 1) % sides;
            const a = segment * sides + side;
            const b = segment * sides + nextSide;
            const c = nextSegment * sides + nextSide;
            const d = nextSegment * sides + side;
            faces.push({ indices: [a, b, c, d] });
        }
    }

    return new Mesh(vertices, faces);
}

// A tube that winds p times around the axis while it loops q times through the hole, like a pretzel.
// p = 2, q = 3 is the trefoil knot. Faces go segment by segment along the tube, `sides` per segment.
export function torusKnot(p = 2, q = 3, radius = 1, tube = 0.15, segments = 120, sides = 8) {
    const vertices: Vec3[] = [];

    for (let segment = 0; segment < segments; segment++) {
        const along = (segment / segments) * TAU;
        const center = knotPoint(along, p, q, radius);
        const ahead = knotPoint(along + 0.01, p, q, radius);
        const tangent = normalize(subtract(ahead, center));

        // The direction from the middle of the knot out to the curve, made square to the tangent.
        const outward = normalize(subtract(center, scale(tangent, dot(center, tangent))));
        const sideways = cross(tangent, outward);

        for (let side = 0; side < sides; side++) {
            const angle = (side / sides) * TAU;
            const offsetOut = scale(outward, Math.cos(angle) * tube);
            const offsetSide = scale(sideways, Math.sin(angle) * tube);
            vertices.push(add(add(center, offsetOut), offsetSide));
        }
    }

    const faces: Face[] = [];

    for (let segment = 0; segment < segments; segment++) {
        const nextSegment = (segment + 1) % segments;

        for (let side = 0; side < sides; side++) {
            const nextSide = (side + 1) % sides;
            const a = segment * sides + side;
            const b = segment * sides + nextSide;
            const c = nextSegment * sides + nextSide;
            const d = nextSegment * sides + side;
            faces.push({ indices: [a, b, c, d] });
        }
    }

    return new Mesh(vertices, faces);
}

function knotPoint(along: number, p: number, q: number, radius: number): Vec3 {
    const ringRadius = (radius * (2 + Math.cos(q * along))) / 3;
    const x = ringRadius * Math.cos(p * along);
    const y = (-radius * Math.sin(q * along)) / 3;
    const z = ringRadius * Math.sin(p * along);

    return [x, y, z];
}
