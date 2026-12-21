// Night drive-in through a generic industrial complex.
import * as S from '../lib/sets.js'; import * as G from '../lib/graphics.js'; import { smooth, lerp, rng } from '../lib/util.js';
export function create({ THREE, W, H, duration }) {
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#131c26', .0105);
  const camera = new THREE.PerspectiveCamera(50, W / H, .1, 2000);
  const sky = S.sky({ top: '#050a13', hor: '#1c2a38', cloud: .8 }); scene.add(sky);
  scene.add(new THREE.HemisphereLight('#41586f', '#14120f', .9));
  const moon = new THREE.DirectionalLight('#9dbde0', 1.1); moon.position.set(-60, 80, 10); moon.target.position.set(0, 0, -50); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, far: 260 }); moon.shadow.bias = -.0008; scene.add(moon, moon.target);
  scene.add(S.ground('#2c2d29', 2), S.road(8, 220, -70));
  const put = (o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; scene.add(o); return o; };
  put(S.hall(16, 9, 42, 3), -17, -28); put(S.hall(15, 8, 36, 4), 17, -26); put(S.hall(20, 13, 38, 5), -20, -78); put(S.hall(18, 11, 40, 7), 24, -92);
  put(S.chimney(50, 2.6, 3), -9.5, -104); put(S.chimney(40, 2.2, 8), 13, -128);
  for (let i = 0; i < 3; i++) put(S.silo(3.1, 15, 20 + i), 10.5 + (i % 2) * 6.8, -56 - i * 5.2);
  // pipe bridge across the road
  const m = S.std({ color: '#59646b', metalness: .55, roughness: .45 }), st = S.std({ color: '#3a4349', metalness: .4 });
  for (const z of [-46, -48.4]) for (const x of [-7, 7]) scene.add(S.box(.4, 9, .4, st, x, 4.5, z));
  scene.add(S.box(16, .3, 2.8, st, 0, 8.4, -47.2));
  [[.42, 9], [.3, 9], [.52, 9.2]].forEach(([r, y], i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 34, 16), m); p.rotation.z = Math.PI / 2; p.position.set(0, y, -46.3 - i); p.castShadow = true; scene.add(p); });
  for (let x = -7; x < 7; x += 2) { const d = S.box(.1, 2.6, .1, st, x + 1, 7.4, -45.9); d.rotation.z = (x / 2 % 2 ? .9 : -.9); scene.add(d); }
  // long pipes along the left hall
  for (const y of [3.4, 4.1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 60, 12), m); p.rotation.x = Math.PI / 2; p.position.set(-7.6, y, -32); scene.add(p); }
  for (let z = -60; z < 0; z += 7.5) scene.add(S.box(.2, 4.2, .2, st, -7.6, 2.1, z));
  // fence + posts near camera
  for (const x of [-6.2, 6.2]) for (let z = 4; z < 34; z += 2.6) scene.add(S.box(.14, 2.6, .14, st, x, 1.3, z));
  for (const x of [-6.2, 6.2]) for (const y of [.5, 1.2, 1.9, 2.5]) scene.add(S.box(.04, .04, 32, st, x, y, 19));
  [[-5.4, -4, 1], [5.4, -18, -1], [-5.4, -34, 1], [5.4, -52, -1], [-5.4, -70, 1], [5.4, -90, -1]].forEach(([x, z, s], i) => put(S.lamp('#ffb062', 7.4, s, i < 5, 130), x, z));
  const r = rng(5), l = []; for (let i = 0; i < 230; i++) { const s = r() > .5 ? 1 : -1; l.push([s * (38 + r() * 90), 0, -r() * 190 + 10, 1.3 + r() * 1.5]); } for (let i = 0; i < 90; i++) l.push([(r() - .5) * 200, 0, -165 - r() * 40, 1.6 + r() * 1.6]);
  l.sort(() => r() - .5); scene.add(S.trees(l, 3));
  const mist = S.mist(26, [110, 6, -130, 130], 6, .09); scene.add(mist);
  const look = new THREE.Vector3();
  return { scene, camera, exposure: 1.25, bloom: [.55, .7, .8], fadeIn: .9,
    update(t) { const k = smooth(-1.5, duration + 1.2, t); camera.position.set(lerp(2.6, .4, k), lerp(1.7, 8.2, k), lerp(26, -7, k)); look.set(lerp(-1, 0, k), lerp(9.5, 13, k), -70); camera.lookAt(look); sky.u.time.value = t * 2; mist.tick(t); },
    overlay(g, t) {
      G.illustrative(g); G.scrim(g, 1090, 1560, .6);
      G.bar(g, G.X, 1190, 120, 9, t, .7);
      G.reveal(g, 'BARIČ', G.X, 1330, t, .8, { w: 800, size: 144, ls: -3 });
      G.reveal(g, 'Obrenovac, Srbija', G.X, 1394, t, 1.1, { w: 500, size: 46, color: '#dfe5ec' });
      G.reveal(g, '12. decembar 2026.', G.X, 1466, t, 1.5, { w: 700, size: 46 });
    } };
}
