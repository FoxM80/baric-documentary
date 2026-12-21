// Blue hour, distant smoke; status of the investigation.
import * as S from '../lib/sets.js'; import * as G from '../lib/graphics.js'; import { village } from '../lib/village.js'; import { smooth, lerp } from '../lib/util.js';
export function create({ THREE, W, H, duration }) {
  const { scene, sky, far } = village({ skyOpt: { top: '#1a2a3d', hor: '#6c7b88', cloud: .75 }, fog: '#4d5b68', hemi: ['#8ba4bd', '#2a2824', 1.5], key: ['#b9cce0', .7] });
  const camera = new THREE.PerspectiveCamera(46, W / H, .1, 2000);
  const pl = S.plume(150, 41, { rise: 17, spread: 42, size: 40, life: 14 }); far.add(pl); far.position.y = 8;
  const mist = S.mist(16, [120, 5, -140, 110], 9, .13, '#a9b7c4'); scene.add(mist); sky.u.fcol.value.set('#c77a4a'); sky.u.flash.value = .1;
  return { scene, camera, exposure: .95, bloom: [.3, .6, .9], fadeOut: .9,
    update(t) { const k = t / duration; pl.tick(20 + t * .8, '#454a51', .3, .5); mist.tick(t); sky.u.time.value = 20 + t; camera.position.set(-.5, lerp(4, 6.5, k), lerp(14, 11, k)); camera.lookAt(3, lerp(14, 16, k), -90); },
    overlay(g, t) {
      G.illustrative(g); G.scrim(g, 1060, 1570, .74); G.bar(g, G.X, 1170, 120, 9, t, .4);
      G.reveal(g, 'Uzrok još nije', G.X, 1262, t, .5, { w: 800, size: 78, ls: -1 }); G.reveal(g, 'zvanično utvrđen.', G.X, 1346, t, .65, { w: 800, size: 78, ls: -1 });
      G.reveal(g, 'Istraga je u toku.', G.X, 1420, t, 1.2, { w: 500, size: 46, color: '#dfe5ec' });
      G.source(g, 'Stanje na dan 21. decembar 2026.', t, 1.4);
    } };
}
