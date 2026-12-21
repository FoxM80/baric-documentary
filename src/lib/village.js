// Village street with a wooded ridge; the event happens far behind the ridge. Used by scenes 03 and 04.
import * as THREE from 'three'; import * as S from './sets.js'; import { rng } from './util.js';
export function village({ skyOpt, fog, hemi, key }) {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(fog, .0055);
  const sky = S.sky(skyOpt); scene.add(sky); scene.add(new THREE.HemisphereLight(...hemi));
  const moon = new THREE.DirectionalLight(...key); moon.position.set(-50, 60, 30); scene.add(moon);
  const blast = new THREE.DirectionalLight('#ff9a50', 0); blast.position.set(14, 26, -140); blast.target.position.set(0, 0, 0); blast.castShadow = true; blast.shadow.mapSize.set(2048, 2048); Object.assign(blast.shadow.camera, { left: -70, right: 70, top: 60, bottom: -60, near: 1, far: 320 }); blast.shadow.bias = -.001; scene.add(blast, blast.target);
  scene.add(S.ground('#2b2e26', 9), S.road(6.4, 240, -80, 8));
  const r = rng(21), walls = [1, 2, 3, 4].map(i => S.tex(S.wallTex('plaster', i), .09, .16)), roofT = S.cv(512, 512, (g) => { for (let y = 0; y < 512; y += 24) for (let x = -(y / 24 % 2) * 14; x < 512; x += 28) { const v = 70 + r() * 40; g.fillStyle = `rgb(${v + 38},${v * .62},${v * .5})`; g.fillRect(x, y, 27, 22); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y + 19, 27, 5); } });
  const frame = S.std({ color: '#d8d4cb' });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const w = 8 + r() * 2, d = 9 + r() * 3, h = 3.4 + (r() > .55 ? 2.7 : 0), c = new THREE.Color().setHSL(.09, .1 + r() * .18, .55 + r() * .25);
    const o = S.gable(w, h, d, 2.7, S.std({ map: walls[i % 4], color: c }), S.std({ map: S.tex(roofT, .35, .35) }), .6);
    for (let y = 1.9; y < h; y += 2.7) {
      for (const x of [-w / 4, w / 4]) { const on = r() > .78; o.add(S.box(1.5, 1.5, .1, frame, x, y, d / 2 + .05), S.box(1.26, 1.26, .12, S.windowMat('#ffb868', on), x, y, d / 2 + .08), S.box(.08, 1.3, .16, frame, x, y, d / 2 + .1)); }
      for (const z of [-d / 4, d / 4]) { const on = r() > .78, X = -s * (w / 2); o.add(S.box(.1, 1.5, 1.5, frame, X, y, z), S.box(.14, 1.26, 1.26, S.windowMat('#ffb868', on), X, y, z), S.box(.2, 1.3, .08, frame, X, y, z)); }
    }
    o.add(S.box(.8, 2.2, .8, S.std({ map: S.tex(S.wallTex('brick', 5), .3, .5) }), w * .22, h + 2.6, -d * .2));
    o.position.set(s * (11.5 + r() * 2), 0, 6 - i * 15 - r() * 3); scene.add(o);
    for (let z = -6; z < 6; z += 1.1) scene.add(S.box(.08, 1.15, .7, S.std({ color: '#4b4034' }), s * 5.1, .6, o.position.z + z));
  }
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, l = S.lamp('#ffb873', 6.6, -s, i < 4, 70); l.position.set(s * 4.4, 0, -2 - i * 19); scene.add(l); }
  // wooden poles and sagging wires
  const pm = S.std({ color: '#3a3128' }), wire = new THREE.LineBasicMaterial({ color: '#0c0e11' });
  for (let i = 0; i < 7; i++) { const z = 10 - i * 24; scene.add(S.box(.22, 9, .22, pm, 5.6, 4.5, z), S.box(1.7, .12, .12, pm, 5.6, 8.5, z)); if (i) for (const x of [4.9, 5.6, 6.3]) { const p = []; for (let k = 0; k <= 16; k++) p.push(new THREE.Vector3(x, 8.6 - Math.sin(k / 16 * Math.PI) * .9, z + 24 * (1 - k / 16))); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), wire)); } }
  // ridge
  const hgt = (x, z) => { const k = Math.max(0, Math.min(1, (-z - 135) / 60)); return k * (13 + 5 * Math.sin(x * .021 + 1) + 3 * Math.sin(x * .057)); };
  const geo = new THREE.PlaneGeometry(700, 160, 120, 30); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -200); const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, hgt(P.getX(i), P.getZ(i)) - .3); geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, S.std({ color: '#171c17', roughness: 1 })));
  const l = []; for (let i = 0; i < 420; i++) { const x = (r() - .5) * 330, z = -140 - r() * 62; l.push([x, hgt(x, z) - .5, z, 1 + r() * 1.1]); } for (let i = 0; i < 26; i++) { const s = r() > .5 ? 1 : -1; l.push([s * (21 + r() * 20), 0, -r() * 120, 1 + r() * .7]); }
  l.sort(() => r() - .5); scene.add(S.trees(l, 14, '#141a15'));
  const far = new THREE.Group(); far.position.set(14, 6, -330); scene.add(far); // where the distant event is staged
  sky.u.fdir.value.set(14, 22, -330).normalize();
  return { scene, sky, blast, far };
}
