// News graphics. Kept inside the area Instagram's own buttons do not cover.
import { easeOut, smooth, clamp } from './util.js';
export const RED = '#d8322a', X = 84;
export const font = (g, w, s, ls = 0) => { g.font = `${w} ${s}px Inter`; g.letterSpacing = ls + 'px'; };

export function text(g, s, x, y, { w = 700, size = 48, color = '#fff', ls = 0, align = 'left', a = 1, shadow = 18 } = {}) {
  g.save(); font(g, w, size, ls); g.textAlign = align; g.fillStyle = color; g.globalAlpha *= a;
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = shadow; g.fillText(s, x, y); g.restore();
}
// line that slides up from behind a mask
export function reveal(g, s, x, y, t, t0, o = {}) {
  const k = easeOut((t - t0) / .7); if (k <= 0) return;
  const size = o.size ?? 48;
  g.save(); g.beginPath(); g.rect(0, y - size * 1.15, 1080, size * 1.5); g.clip();
  text(g, s, x, y + (1 - k) * size * 1.2, { ...o, a: (o.a ?? 1) * k }); g.restore();
}
export function bar(g, x, y, w, h, t, t0, color = RED) {
  g.fillStyle = color; g.fillRect(x, y, w * easeOut((t - t0) / .6), h);
}
// mandatory label on every reconstructed shot
export function illustrative(g, note = 'Prikaz nije tačan izgled lokacije') {
  g.save();
  font(g, 700, 25, 2); const s = 'ILUSTRATIVNA REKONSTRUKCIJA', w = g.measureText(s).width;
  g.fillStyle = 'rgba(8,11,16,.72)'; g.fillRect(X, 238, w + 62, 54);
  g.fillStyle = '#f2b632'; g.fillRect(X, 238, 7, 54);
  g.fillText(s, X + 30, 274);
  g.restore();
  text(g, note, X, 328, { w: 500, size: 25, color: '#d5dbe3', shadow: 10 });
}
export function source(g, s, t, t0 = .6, y = 1478) {
  text(g, s, X, y, { w: 500, size: 26, color: '#c3cbd6', a: smooth(t0, t0 + .6, t), shadow: 12 });
}
export function scrim(g, y0, y1, a = .7) {
  const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, 'rgba(4,7,12,0)'); l.addColorStop(.35, `rgba(4,7,12,${a})`);
  l.addColorStop(.8, `rgba(4,7,12,${a})`); l.addColorStop(1, 'rgba(4,7,12,0)'); g.fillStyle = l; g.fillRect(0, y0, 1080, y1 - y0);
}
export { clamp };
