/**
 * Interpolates a color along a Green -> Yellow -> Red gradient.
 *
 * The input value must be a finite number between 0 and 1:
 * - 0.0: Green   (#00FF00)
 * - 0.5: Yellow  (#FFFF00)
 * - 1.0: Red     (#FF0000)
 *
 * The transition is performed in two phases:
 * - 0.0 to 0.5: Red increases while Green remains at 255.
 * - 0.5 to 1.0: Green decreases while Red remains at 255.
 *
 * @param value A normalized value between 0 and 1.
 * @returns The interpolated color as a HEX string.
 * @throws Error if the value is not finite or is outside the [0, 1] range.
 */
export function interpolateColor(value: number): string {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
        throw new Error("Value must be a finite number between 0 and 1");
    }

    const maxRed = 230;
    const maxGreen = 190;

    let r: number;
    let g: number;
    const b = 40;

    if (value <= 0.5) {
        // Green -> Yellow
        const ratio = value / 0.5;

        r = Math.round(maxRed * ratio);
        g = maxGreen;
    } else {
        // Yellow -> Red
        const ratio = (value - 0.5) / 0.5;

        r = maxRed;
        g = Math.round(maxGreen * (1 - ratio));
    }

    const toHex = (channel: number): string =>
        channel.toString(16).padStart(2, "0");

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}