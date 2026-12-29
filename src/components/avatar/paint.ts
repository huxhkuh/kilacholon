// Blend two palette colours (six-digit hex) for local highlights and shadows.
export function mix(base: string, tint: string, amount: number): string {
  const a = parseInt(base.slice(1), 16);
  const b = parseInt(tint.slice(1), 16);
  const channel = (shift: number) => Math.round(((a >> shift) & 255) * (1 - amount) + ((b >> shift) & 255) * amount);
  const rgb = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return "#" + rgb.toString(16).padStart(6, "0");
}
