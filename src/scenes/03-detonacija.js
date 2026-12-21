// Distant flash seen from a village street + clock and schematic seismogram.
import * as S from '../lib/sets.js'; import * as G from '../lib/graphics.js'; import { village } from '../lib/village.js'; import { smooth, lerp, rng, clamp } from '../lib/util.js';
export const HIT = 2.4; // seconds into the scene (tools/audio.py uses the same moment)
export function create({ THREE, W, H, duration }) {
  const { scene, sky, blast, far } = village({ skyOpt: { top: '#04070d', hor: '#141e2a', cloud: .7 }, fog: '#0f161f', hemi: ['#3a4d62', '#12110f', .8], key: ['#8fb0d6', .6] });
  const camera = new THREE.PerspectiveCamera(46, W / H, .1, 2000);
  const pl = S.plume(170, 31, { rise: 15, spread: 34, size: 34, life: 11 }); far.add(pl);
  const core = S.glow('#ffb066', 1); core.position.y = 16; far.add(core);
  const r = rng(77), nz = Array.from({ length: 400 }, () => r() * 2 - 1);
  const wave = (s) => { const n = nz[Math.floor(s * 60) % 400], e = s < HIT ? .035 : .035 + Math.exp(-(s - HIT) * 1.15) * (1 - Math.exp(-(s - HIT) * 22)); return n * e; };
  return { scene, camera, exposure: 1.2, bloom: [.6, .7, .8],
    update(t) {
      const a = t - HIT, on = a > 0 ? 1 : 0; // one single rise and slow decay: no strobing
      const f = on * smooth(0, .12, a) * (.22 + 1.5 * Math.exp(-a * 1.1)); sky.u.flash.value = f * .85; sky.u.time.value = t; blast.intensity = f * .95; blast.color.set('#ffb070');
      core.scale.setScalar(20 + 95 * f); core.material.opacity = clamp(f); pl.tick(a * 1.5, '#4a2c20', 1.1);
      const k = t / duration, sh = on * smooth(.55, .7, a) * Math.exp(-Math.max(0, a - .6) * 1.5) * .11;
      camera.position.set(lerp(-1.3, -.5, k) + sh * Math.sin(t * 61), lerp(2.3, 3.5, k) + sh * Math.sin(t * 73 + 1), lerp(20, 13, k)); camera.lookAt(lerp(1.5, 3, k) + sh * 3 * Math.sin(t * 57), lerp(9, 13.5, k) + sh * 3 * Math.sin(t * 67), -90);
    },
    overlay(g, t) {
      G.illustrative(g); G.scrim(g, 1010, 1570, .74);
      const s = 37 + Math.floor(t - HIT), clock = `03:40:${String(clamp(s, 34, 59)).padStart(2, '0')}`, frozen = t > HIT;
      G.bar(g, G.X, 1120, 120, 9, t, .3); g.save(); g.fontVariantNumeric = 'tabular-nums'; G.text(g, frozen ? '03:40:37' : clock, G.X, 1232, { w: 800, size: 128, ls: -2, a: smooth(.3, .8, t) }); g.restore();
      // seismogram
      const x0 = G.X, x1 = 940, y = 1302, n = 420, span = duration; g.save(); g.globalAlpha *= smooth(.4, .9, t); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.strokeStyle = '#ff5a4c'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const u = i / n * span; if (u > t) break; const X = x0 + (x1 - x0) * i / n, Y = y + wave(u) * 50; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); g.restore();
      G.reveal(g, 'Najjača u nizu detonacija', G.X, 1394, t, HIT + 1.0, { w: 700, size: 50 });
      G.reveal(g, 'Magnituda 2,8', G.X, 1444, t, HIT + 1.5, { w: 600, size: 40, color: '#ffc2ba' });
      G.source(g, 'Izvor: Republički seizmološki zavod · grafikon je šematski', t, .9, 1500);
    } };
}
