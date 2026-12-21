export type Rgb = [number, number, number];

// '#rrggbb' to [red, green, blue].
export function parseHex(hex: string): Rgb {
    const value = Number.parseInt(hex.slice(1, 7), 16);
    const red = (value >> 16) & 255;
    const green = (value >> 8) & 255;
    const blue = value & 255;

    return [red, green, blue];
}

// Lit color, optionally pulled toward a fog color: fogAmount 0 keeps the color, 1 gives pure fog.
export function shade(color: Rgb, brightness: number, fog?: Rgb, fogAmount = 0) {
    let red = color[0] * brightness;
    let green = color[1] * brightness;
    let blue = color[2] * brightness;

    if (fog !== undefined) {
        red += (fog[0] - red) * fogAmount;
        green += (fog[1] - green) * fogAmount;
        blue += (fog[2] - blue) * fogAmount;
    }

    red = Math.round(red);
    green = Math.round(green);
    blue = Math.round(blue);

    return `rgb(${red},${green},${blue})`;
}
