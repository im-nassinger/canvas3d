export type Rgb = [number, number, number];

// '#rrggbb' to [red, green, blue].
export function parseHex(hex: string): Rgb {
    const value = Number.parseInt(hex.slice(1, 7), 16);
    const red = (value >> 16) & 255;
    const green = (value >> 8) & 255;
    const blue = value & 255;

    return [red, green, blue];
}

export function shade(color: Rgb, brightness: number) {
    const red = Math.round(color[0] * brightness);
    const green = Math.round(color[1] * brightness);
    const blue = Math.round(color[2] * brightness);

    return `rgb(${red},${green},${blue})`;
}
