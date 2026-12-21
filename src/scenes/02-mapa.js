// Map flight: Belgrade region -> Barič. Real water/border geometry (OpenStreetMap / Natural Earth).
import * as S from '../lib/sets.js'; import * as G from '../lib/graphics.js'; import { smooth, lerp, clamp, easeOut } from '../lib/util.js';
const C = [20.2594, 44.6522], KX = 79.2, KY = 111.2; // km per degree near Barič
const km = ([x, y]) => [(x - C[0]) * KX, (y - C[1]) * KY];
export async function create({ THREE, W, H, duration }) {
  const data = await (await fetch('/assets/map-data.json')).json();
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#070c13', 90, 330);
  scene.background = new THREE.Color('#070c13');
  const camera = new THREE.PerspectiveCamera(42, W / H, .1, 2000), V = (p, y = 0) => { const [a, b] = km(p); return new THREE.Vector3(a, y, -b); };
  scene.add(new THREE.HemisphereLight('#8fa8c4', '#1a2028', 1.3)); const sun = new THREE.DirectionalLight('#ffe2bd', 1.6); sun.position.set(-80, 60, 40); scene.add(sun);
  const land = S.ground('#3a4854', 12, 900); land.material.map.repeat.set(14, 14); land.position.y = -.12; scene.add(land);
  const wm = new THREE.MeshStandardMaterial({ color: '#2f7fb4', emissive: '#12456b', emissiveIntensity: .9, roughness: .3, metalness: .2, side: THREE.DoubleSide });
  // rivers as constant-width ribbons with soft banks
  const ribbon = (pts, w, y, mat) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(p, y))), P = c.getPoints(pts.length * 3), pos = [], ix = [];
    P.forEach((p, i) => { const d = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(); pos.push(p.x - d.z * w, y, p.z + d.x * w, p.x + d.z * w, y, p.z - d.x * w); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, mat));
  };
  const bank = new THREE.MeshBasicMaterial({ color: '#16466a', transparent: true, opacity: .4, side: THREE.DoubleSide, depthWrite: false });
  for (const [n, w] of [['Sava', .42], ['Dunav', .62]]) { ribbon(data.rivers[n], w * 2.1, .01, bank); ribbon(data.rivers[n], w, .03, wm); }
  for (const b of data.borders) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(b.map(p => V(p, .05))), new THREE.LineDashedMaterial({ color: '#c9d2dc', dashSize: 2, gapSize: 1.3, transparent: true, opacity: .6 })); l.computeLineDistances(); scene.add(l); }
  const gr = []; for (let i = -300; i <= 300; i += 10) gr.push(new THREE.Vector3(i, -.05, -300), new THREE.Vector3(i, -.05, 300), new THREE.Vector3(-300, -.05, i), new THREE.Vector3(300, -.05, i));
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gr), new THREE.LineBasicMaterial({ color: '#8aa0b5', transparent: true, opacity: .1 })));
  const ring = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 72), new THREE.MeshBasicMaterial({ color: '#ff4a3d', transparent: true, depthTest: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .1; scene.add(m); return m; });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5a48', transparent: true, opacity: .75, depthTest: false })); scene.add(beam);
  const places = [['Beograd', [20.4612, 44.8125], 46, 700], ['Obrenovac', [20.2, 44.6549], 34, 600], ['Novi Sad', [19.8444, 45.2551], 34, 600], ['Šabac', [19.69, 44.7467], 32, 600], ['Smederevo', [20.93, 44.6628], 32, 600]].map(([n, p, s, w]) => ({ n, v: V(p), s, w }));
  const rivers = [['SAVA', [19.95, 44.742]], ['DUNAV', [20.17, 45.10]]].map(([n, p]) => ({ n, v: V(p) }));
  const O = new THREE.Vector3(), look = new THREE.Vector3(), q = new THREE.Vector3(); let dist = 100;
  const proj = (v) => { q.copy(v).project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  return { scene, camera, exposure: 1.15, bloom: [.35, .5, .9],
    update(t) {
      const k = smooth(.5, 5.0, t); dist = Math.exp(lerp(Math.log(200), Math.log(90), k)); const a = lerp(1.42, .92, k), y = lerp(-.1, .04, k) + t * .012;
      look.set(lerp(8, 6.5, k), 0, lerp(-12, -4.5, k)); camera.position.set(look.x + Math.sin(y) * Math.cos(a) * dist, Math.sin(a) * dist, look.z + Math.cos(y) * Math.cos(a) * dist); camera.lookAt(look); camera.updateMatrixWorld();
      const s = dist / 72; ring.forEach((m, i) => { const p = ((t * .55 + i / 3) % 1); m.scale.setScalar((.5 + p * 4.4) * s); m.material.opacity = (1 - p) * .9 * smooth(1, 1.6, t); });
      const h = 6.2 * s * easeOut((t - 1.1) / .8); beam.scale.set(s, Math.max(h, .001), s); beam.position.y = h / 2; O.set(0, h, 0);
    },
    overlay(g, t) {
      for (const r of rivers) { const [x, y] = proj(r.v); if (y < 350) continue; G.text(g, r.n, x, y, { w: 600, size: 27, ls: 7, color: '#a5dbfa', align: 'center', a: .9 * smooth(.5, 1, t) }); }
      for (const p of places) { const [x, y] = proj(p.v); if (y < 400 || y > 1130) continue; const a = smooth(.6, 1.2, t); g.save(); g.globalAlpha *= a; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, p.s / 6, 0, 7); g.fill(); g.restore(); const left = p.n === 'Obrenovac'; G.text(g, p.n, x + (left ? -14 : 16), y + p.s * .35, { w: p.w, size: p.s, a, align: left ? 'right' : 'left' }); }
      const [x, y] = proj(O), a = smooth(1.5, 2, t); g.save(); g.globalAlpha *= a; G.font(g, 800, 52, 1); const w = g.measureText('BARIČ').width + 48; g.fillStyle = G.RED; g.fillRect(x - w / 2, y - 80, w, 76); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('BARIČ', x, y - 23); g.restore();
      G.text(g, 'GDE SE NALAZI', G.X, 274, { w: 700, size: 30, ls: 4, color: '#ff6a5e', a: smooth(.2, .7, t) });
      G.scrim(g, 1110, 1560, .82); G.bar(g, G.X, 1200, 120, 9, t, 2.4);
      G.reveal(g, 'Naselje na Savi,', G.X, 1282, t, 2.5, { w: 700, size: 58 }); G.reveal(g, 'oko 25 km od Beograda', G.X, 1350, t, 2.7, { w: 700, size: 58 });
      G.reveal(g, 'Lokacija fabrike „Prva iskra“', G.X, 1418, t, 3.4, { w: 500, size: 42, color: '#dfe5ec' });
      G.source(g, 'Podaci mape: © OpenStreetMap, Natural Earth · pojednostavljen prikaz', t, .8);
    } };
}
