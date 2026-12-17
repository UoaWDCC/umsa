export function mixColour(a: string, b: string, amount: number) {
  const channels = [1, 3, 5].map((i) =>
    Math.round(
      parseInt(a.slice(i, i + 2), 16) * (1 - amount) +
        parseInt(b.slice(i, i + 2), 16) * amount,
    ),
  );
  return "#" + channels.map((v) => v.toString(16).padStart(2, "0")).join("");
}
const luminance = (hex: string) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
export function contrast(a: string, b: string) {
  const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
}
export function readableColour(
  colour: string,
  background: string,
  minimum = 4.5,
) {
  if (contrast(colour, background) >= minimum) return colour;
  const toward =
    contrast("#000000", background) > contrast("#ffffff", background)
      ? "#000000"
      : "#ffffff";
  for (let step = 1; step <= 100; step++) {
    const candidate = mixColour(colour, toward, step / 100);
    if (contrast(candidate, background) >= minimum) return candidate;
  }
  return toward;
}
export function brandPalette(colour: string) {
  const shades: Record<number, string> = { 500: colour };
  for (const [shade, amount] of [
    [50, 0.9],
    [100, 0.8],
    [150, 0.7],
    [200, 0.6],
    [250, 0.5],
    [300, 0.4],
    [350, 0.3],
    [400, 0.2],
  ])
    shades[shade] = mixColour(colour, "#ffffff", amount);
  for (const [shade, amount] of [
    [600, 0.2],
    [700, 0.4],
    [800, 0.6],
    [900, 0.8],
  ])
    shades[shade] = mixColour(colour, "#000000", amount);
  return shades;
}
