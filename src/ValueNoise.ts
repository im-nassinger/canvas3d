const TABLE_SIZE = 256;

// Smooth 2D noise: random heights on a grid of whole numbers, blended in between.
// Same seed, same landscape.
export class ValueNoise {
    private readonly values: number[] = [];
    private readonly permutation: number[] = [];

    constructor(seed = 1) {
        const random = mulberry32(seed);

        for (let i = 0; i < TABLE_SIZE; i++) {
            this.values.push(random());
            this.permutation.push(i);
        }

        for (let i = TABLE_SIZE - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            const swap = this.permutation[i];
            this.permutation[i] = this.permutation[j];
            this.permutation[j] = swap;
        }
    }

    // 0 to 1.
    at(x: number, y: number) {
        const cellX = Math.floor(x);
        const cellY = Math.floor(y);
        const blendX = smoothstep(x - cellX);
        const blendY = smoothstep(y - cellY);

        const topLeft = this.corner(cellX, cellY);
        const topRight = this.corner(cellX + 1, cellY);
        const bottomLeft = this.corner(cellX, cellY + 1);
        const bottomRight = this.corner(cellX + 1, cellY + 1);

        const top = lerp(topLeft, topRight, blendX);
        const bottom = lerp(bottomLeft, bottomRight, blendX);

        return lerp(top, bottom, blendY);
    }

    // Several layers, each twice as detailed and half as strong. Still 0 to 1.
    fractal(x: number, y: number, octaves: number) {
        let total = 0;
        let strength = 1;
        let detail = 1;
        let strengthSum = 0;

        for (let octave = 0; octave < octaves; octave++) {
            total += this.at(x * detail, y * detail) * strength;
            strengthSum += strength;
            strength /= 2;
            detail *= 2;
        }

        return total / strengthSum;
    }

    private corner(x: number, y: number) {
        const row = this.permutation[x & 255];
        const index = this.permutation[(row + y) & 255];

        return this.values[index];
    }
}

function smoothstep(amount: number) {
    return amount * amount * (3 - 2 * amount);
}

function lerp(from: number, to: number, amount: number) {
    return from + (to - from) * amount;
}

function mulberry32(seed: number) {
    let state = seed >>> 0;

    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let mixed = state;
        mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}
