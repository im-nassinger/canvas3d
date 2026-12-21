export type Vec3 = [number, number, number];

export function subtract(a: Vec3, b: Vec3): Vec3 {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
    const x = a[1] * b[2] - a[2] * b[1];
    const y = a[2] * b[0] - a[0] * b[2];
    const z = a[0] * b[1] - a[1] * b[0];

    return [x, y, z];
}

export function dot(a: Vec3, b: Vec3) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function normalize(vector: Vec3): Vec3 {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;

    return [vector[0] / length, vector[1] / length, vector[2] / length];
}

// Turns a point around the x axis, then y, then z (angles in radians).
export function rotate(point: Vec3, rotation: Vec3): Vec3 {
    let [x, y, z] = point;

    const cosX = Math.cos(rotation[0]);
    const sinX = Math.sin(rotation[0]);
    const yAfterX = y * cosX - z * sinX;
    z = y * sinX + z * cosX;
    y = yAfterX;

    const cosY = Math.cos(rotation[1]);
    const sinY = Math.sin(rotation[1]);
    const xAfterY = x * cosY + z * sinY;
    z = -x * sinY + z * cosY;
    x = xAfterY;

    const cosZ = Math.cos(rotation[2]);
    const sinZ = Math.sin(rotation[2]);
    const xAfterZ = x * cosZ - y * sinZ;
    y = x * sinZ + y * cosZ;
    x = xAfterZ;

    return [x, y, z];
}

export function add(a: Vec3, b: Vec3): Vec3 {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scale(vector: Vec3, factor: number): Vec3 {
    return [vector[0] * factor, vector[1] * factor, vector[2] * factor];
}
