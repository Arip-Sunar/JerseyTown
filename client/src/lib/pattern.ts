import type { Color, Pattern } from './types';

export const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160;
};

/**
 * Paints the torso texture for the 3D mockup. The horizontal axis wraps the body:
 * the front is centred at 25% of the width and the back at 75%.
 */
export function paintJersey(canvas: HTMLCanvasElement, colors: Color[], pattern: Pattern, playerName = '', playerNumber = '') {
  const ctx = canvas.getContext('2d')!;
  const { width: W, height: H } = canvas;
  const a = colors[0]?.hex ?? '#444444';
  const b = colors[1]?.hex ?? '#ffffff';

  ctx.fillStyle = a;
  if (pattern === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.25, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = b;
  const half = W / 2;
  if (pattern === 'stripes') for (let i = 0; i < 16; i++) ctx.fillRect((i + 0.5) * (W / 16) - W / 64, 0, W / 32, H);
  if (pattern === 'pinstripes') for (let i = 0; i < 44; i++) ctx.fillRect(i * (W / 44), 0, 6, H);
  if (pattern === 'hoops') for (let y = H * 0.24; y < H; y += H * 0.2) ctx.fillRect(0, y, W, H * 0.09);
  if (pattern === 'halves') { ctx.fillRect(half / 2, 0, half / 2, H); ctx.fillRect(half, 0, half / 2, H); }
  for (const centre of [W * 0.25, W * 0.75]) {
    if (pattern === 'sash') {
      ctx.beginPath();
      ctx.moveTo(centre - 250, 0); ctx.lineTo(centre - 90, 0); ctx.lineTo(centre + 250, H); ctx.lineTo(centre + 90, H);
      ctx.fill();
    }
    if (pattern === 'chevron') {
      ctx.beginPath();
      ctx.moveTo(centre - 260, H * 0.22); ctx.lineTo(centre, H * 0.42); ctx.lineTo(centre + 260, H * 0.22);
      ctx.lineTo(centre + 260, H * 0.34); ctx.lineTo(centre, H * 0.54); ctx.lineTo(centre - 260, H * 0.34);
      ctx.fill();
    }
  }

  // Fine knit texture.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 1.5);

  const ink = isLight(a) ? '#111111' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink === '#ffffff' ? '#111111' : '#ffffff';
  ctx.lineWidth = 12;
  ctx.lineJoin = 'round';
  const text = (value: string, y: number, size: number) => {
    ctx.font = `${size}px Anton, sans-serif`;
    ctx.strokeText(value, W * 0.75, y, W * 0.3);
    ctx.fillText(value, W * 0.75, y, W * 0.3);
  };
  if (playerName) text(playerName.toUpperCase(), H * 0.3, H * 0.095);
  if (playerNumber) text(playerNumber, H * 0.54, H * 0.33);
}
