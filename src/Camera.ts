import type { Vec3 } from './vector.ts';

export type CameraOptions = {
    fov?: number;
    distance?: number;
    yaw?: number;
    pitch?: number;
};

const PITCH_LIMIT = 1.45;

// An orbit camera: it sits on a sphere around the origin and always looks at it.
// Yaw goes around the vertical axis, pitch goes over the top. Angles in radians, fov in degrees.
export class Camera {
    fov: number;
    distance: number;
    yaw: number;
    pitch: number;

    constructor(options: CameraOptions = {}) {
        this.fov = options.fov ?? 55;
        this.distance = options.distance ?? 4;
        this.yaw = options.yaw ?? 0;
        this.pitch = options.pitch ?? 0.5;
    }

    orbit(deltaYaw: number, deltaPitch: number) {
        this.yaw += deltaYaw;

        const pitch = this.pitch + deltaPitch;
        this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch));
    }

    get position(): Vec3 {
        const horizontal = Math.cos(this.pitch) * this.distance;
        const x = Math.sin(this.yaw) * horizontal;
        const y = Math.sin(this.pitch) * this.distance;
        const z = Math.cos(this.yaw) * horizontal;

        return [x, y, z];
    }

    // World point to camera space: x right, y up, z = depth in front of the camera.
    toView(point: Vec3): Vec3 {
        const cosYaw = Math.cos(this.yaw);
        const sinYaw = Math.sin(this.yaw);
        const cosPitch = Math.cos(this.pitch);
        const sinPitch = Math.sin(this.pitch);

        const x = point[0] * cosYaw - point[2] * sinYaw;
        const zTurned = point[0] * sinYaw + point[2] * cosYaw;

        const y = point[1] * cosPitch - zTurned * sinPitch;
        const depth = this.distance - point[1] * sinPitch - zTurned * cosPitch;

        return [x, y, depth];
    }

    // Pixels from the screen center to the edge of the view, at depth 1.
    focalLength(screenWidth: number, screenHeight: number) {
        const halfFov = (this.fov * Math.PI) / 360;
        const halfScreen = Math.min(screenWidth, screenHeight) / 2;

        return halfScreen / Math.tan(halfFov);
    }
}
