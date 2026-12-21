// Reusable 3D building blocks. Generic industrial / village set – NOT a survey of the real site.
import * as THREE from 'three';
import { rng, smooth } from './util.js';

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

export function speckle(g, w, h, r, n, a, max = 5) {
  for (let i = 0; i < n; i++) { const v = r() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * a})`; const s = 1 + r() * max; g.fillRect(r() * w, r() * h, s, s); }
}
export function wallTex(kind, seed = 1) {
  const r = rng(seed);
  return cv(1024, 512, (g, w, h) => {
    if (kind === 'metal') { for (let x = 0; x < w; x += 16) { const l = g.createLinearGradient(x, 0, x + 16, 0); l.addColorStop(0, '#59636b'); l.addColorStop(.5, '#89939a'); l.addColorStop(1, '#4c555c'); g.fillStyle = l; g.fillRect(x, 0, 16, h); } }
    else if (kind === 'brick') { g.fillStyle = '#4b3b35'; g.fillRect(0, 0, w, h); for (let y = 0, k = 0; y < h; y += 12, k++) for (let x = -(k % 2) * 16; x < w; x += 32) { const v = 75 + r() * 45; g.fillStyle = `rgb(${v + 28},${v * .72},${v * .58})`; g.fillRect(x, y, 30, 10); } }
    else { g.fillStyle = kind === 'plaster' ? '#a7a095' : '#777a7b'; g.fillRect(0, 0, w, h); if (kind === 'concrete') { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (let x = 0; x < w; x += 170) g.strokeRect(x, -5, 170, h + 10); } }
    speckle(g, w, h, r, 5000, .09);
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h * .5, l = g.createLinearGradient(0, y, 0, y + 260); l.addColorStop(0, `rgba(22,16,10,${.08 + r() * .25})`); l.addColorStop(1, 'rgba(22,16,10,0)'); g.fillStyle = l; g.fillRect(x, y, 2 + r() * 14, 260); }
    const l = g.createLinearGradient(0, h * .72, 0, h); l.addColorStop(0, 'rgba(10,8,6,0)'); l.addColorStop(1, 'rgba(10,8,6,.6)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  });
}
const glowMap = tex(cv(128, 128, (g) => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.12, 'rgba(255,255,255,.5)'); l.addColorStop(.4, 'rgba(255,255,255,.1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }));
export function puffTex(seed) {
  const r = rng(seed);
  return tex(cv(256, 256, (g) => { for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.pow(r(), .7) * 82, R = 14 + r() * 40 * (1 - d / 110), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = 120 + r() * 135 - (y - 128) * .5; const l = g.createRadialGradient(x, y, 0, x, y, R); l.addColorStop(0, `rgba(${v},${v},${v},.2)`); l.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = l; g.fillRect(0, 0, 256, 256); } }));
}
export function glow(color, size, a = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: a, fog: false }));
  s.scale.setScalar(size); return s;
}
export function pool(color, size, a) { // light pool on the ground
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowMap, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: a }));
  m.rotation.x = -Math.PI / 2; m.position.y = .04; return m;
}
export function sky({ top = '#04070d', hor = '#15202c', cloud = .5 } = {}) {
  const u = { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(hor) }, cloud: { value: cloud }, time: { value: 0 }, fdir: { value: new THREE.Vector3(0, .02, -1).normalize() }, flash: { value: 0 }, fcol: { value: new THREE.Color('#ff8a3c') } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,fdir,fcol;uniform float cloud,time,flash;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.55,e),.6));
    vec2 q=v.xz/(e+.18)*1.5+vec2(time*.012,0.);float k=smoothstep(.35,.85,fbm(q+fbm(q*1.7)*.8));
    c=mix(c,hor*1.25,k*cloud*smoothstep(0.,.12,e));
    float a=acos(clamp(dot(v,fdir),-1.,1.));
    c+=fcol*flash*(exp(-a*7.)*1.6+exp(-a*2.4)*.42*(.35+k*1.5));
    gl_FragColor=vec4(c,1.);}` }));
  m.u = u; m.renderOrder = -10; return m;
}
export function ground(color, seed, size = 700) {
  const r = rng(seed);
  const t = tex(cv(1024, 1024, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 26000, .1, 7); for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 150, l = g.createRadialGradient(x, y, 0, x, y, R); l.addColorStop(0, `rgba(0,0,0,${r() * .3})`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); } }), size / 24, size / 24);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
export function road(w, len, z, seed = 4) {
  const r = rng(seed);
  const c = cv(512, 2048, (g, W, H) => { g.fillStyle = '#2b2d30'; g.fillRect(0, 0, W, H); speckle(g, W, H, r, 30000, .13, 3); g.strokeStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 26; i++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let j = 0; j < 9; j++) g.lineTo(x += (r() - .5) * 70, y += r() * 60); g.stroke(); } g.fillStyle = 'rgba(190,190,180,.5)'; for (let y = 0; y < H; y += 256) g.fillRect(W / 2 - 6, y, 12, 120); });
  const rough = cv(512, 2048, (g, W, H) => { g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H, R = 40 + r() * 110, a = .3 + r() * .35; for (const dy of [-H, 0, H]) for (const dx of [-W, 0, W]) { g.save(); g.translate(x + dx, y + dy); g.scale(1, 2.6); const l = g.createRadialGradient(0, 0, 0, 0, 0, R); l.addColorStop(0, `rgba(64,64,64,${a})`); l.addColorStop(.5, `rgba(64,64,64,${a * .5})`); l.addColorStop(1, 'rgba(64,64,64,0)'); g.fillStyle = l; g.fillRect(-R, -R, 2 * R, 2 * R); g.restore(); } } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshStandardMaterial({ map: tex(c, 1, len / 32), roughnessMap: tex(rough, 1, len / 32, false), roughness: 1, metalness: .15 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, .025, z); m.receiveShadow = true; return m;
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
export { box, std, tex, cv };

export function gable(w, h, d, rise, wall, roof, eave = .5) {
  const o = new THREE.Group(), s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(0, h + rise), new THREE.Vector2(-w / 2, h)]);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
  const b = new THREE.Mesh(geo, wall); b.castShadow = b.receiveShadow = true; o.add(b);
  const L = Math.hypot(w / 2, rise) + eave, a = Math.atan2(rise, w / 2);
  for (const k of [-1, 1]) { const p = box(L, .22, d + eave * 2, roof, k * Math.cos(a) * L / 2, h + rise - Math.sin(a) * L / 2 + .14, 0); p.rotation.z = -k * a; o.add(p); }
  return o;
}
export function windowMat(warm, on) { return on ? new THREE.MeshBasicMaterial({ color: new THREE.Color(warm).multiplyScalar(1.5) }) : std({ color: '#0b1016', roughness: .15, metalness: .6 }); }

export function hall(w, h, d, seed) {
  const r = rng(seed), kind = ['metal', 'brick', 'concrete'][seed % 3];
  const t = tex(wallTex(kind, seed), .06, .1);
  const o = gable(w, h, d, w * .16, std({ map: t }), std({ color: '#3a4147', map: tex(wallTex('metal', seed + 9), 1, 1), metalness: .3, roughness: .6 }));
  const frame = std({ color: '#23282c' });
  for (const s of [-1, 1]) for (let z = -d / 2 + 3; z < d / 2 - 2; z += 4.6) {
    const on = r() > .62, x = s * (w / 2 + .04);
    o.add(box(.16, 2.5, 3.2, frame, x, h * .66, z));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) o.add(box(.2, 1.08, .68, windowMat(r() > .3 ? '#ffb35c' : '#cfe3ff', on), x + s * .03, h * .66 - .58 + j * 1.16, z - 1.14 + i * .76));
    o.add(box(.35, h, .35, frame, x, h / 2, z + 2.3));
  }
  o.add(box(4.2, 4.8, .2, std({ map: tex(wallTex('metal', 3), .5, .5), color: '#7f8b93' }), 0, 2.4, d / 2 + .1));
  for (let z = -d / 2 + 6; z < d / 2; z += 9) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 1.8, 14), std({ color: '#5c666d', metalness: .5, roughness: .5 })); v.position.set(0, h + w * .16 + .7, z); o.add(v); }
  return o;
}
export function chimney(H, R, seed) {
  const o = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(R * .62, R, H, 28), std({ map: tex(wallTex('brick', seed), 2, H / 9) })); m.position.y = H / 2; m.castShadow = true; o.add(m);
  for (const k of [.45, .75, .97]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.12 * (1 - .38 * k), R * 1.12 * (1 - .38 * k), .5, 28), std({ color: '#33383c' })); c.position.y = H * k; o.add(c); }
  for (const s of [-1, 1]) { const g = glow('#ff2a1c', 5, .9); g.position.set(s * R * .75, H * .97, R * .4); o.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(.22), new THREE.MeshBasicMaterial({ color: '#ff5040' })); b.position.copy(g.position); o.add(b); }
  return o;
}
export function silo(R, H, seed) {
  const o = new THREE.Group(), m = std({ map: tex(wallTex('concrete', seed), 3, 1), metalness: .25, roughness: .55 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 32), m); c.position.y = H / 2 + 1; c.castShadow = c.receiveShadow = true; o.add(c);
  const k = new THREE.Mesh(new THREE.ConeGeometry(R * 1.03, R * .5, 32), m); k.position.y = H + 1 + R * .25; o.add(k);
  for (let i = 1; i < 6; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + .03, .06, 6, 40), std({ color: '#3d4449' })); t.rotation.x = Math.PI / 2; t.position.y = 1 + H * i / 6; o.add(t); }
  for (let i = 0; i < 28; i++) o.add(box(.7, .05, .05, std({ color: '#888' }), 0, 1.2 + i * (H / 28), R + .25));
  return o;
}
export function lamp(color = '#ffb56a', H = 7, side = 1, light = true, pI = 90) {
  const o = new THREE.Group(), m = std({ color: '#30363b', metalness: .5 });
  o.add(box(.16, H, .16, m, 0, H / 2, 0), box(1.7, .1, .1, m, side * .8, H, 0));
  o.add(box(.7, .1, .3, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3.5) }), side * 1.5, H - .1, 0));
  const g = glow(color, 7, .55); g.position.set(side * 1.5, H - .15, 0); o.add(g);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(3.4, H, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'varying float y;varying vec3 n,v;void main(){y=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float y;varying vec3 n,v;uniform vec3 c;void main(){float f=pow(abs(dot(n,v)),2.);gl_FragColor=vec4(c*f*pow(y,1.6)*.22,1.);}' }));
  cone.position.set(side * 1.5, H / 2, 0); o.add(cone);
  const p = pool(color, 15, .22); p.position.x = side * 1.5; o.add(p);
  if (light) { const l = new THREE.PointLight(color, pI, 34, 1.7); l.position.set(side * 1.5, H - .5, 0); o.add(l); }
  return o;
}
export function trees(list, seed, color = '#1c241d') { // bare winter trees + conifers, instanced
  const r = rng(seed), half = Math.ceil(list.length / 2), g = new THREE.Group();
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const con = list.slice(0, half), bare = list.slice(half), mat = std({ color, roughness: 1, flatShading: true });
  for (let k = 0; k < 6; k++) { const m = new THREE.InstancedMesh(new THREE.ConeGeometry(1.9 - k * .27, 2.6, 9, 1), mat, con.length); con.forEach(([x, y, z, s], i) => { q.setFromAxisAngle(up, i + k); M.compose(new THREE.Vector3(x, y + (1.9 + k * 1.35) * s, z), q, new THREE.Vector3(s, s, s)); m.setMatrixAt(i, M); }); m.castShadow = true; g.add(m); }
  // bare tree geometry from recursive branches
  const segs = []; const br = (p, d, l, w, n) => { const e = p.clone().addScaledVector(d, l); segs.push([p, e, w]); if (n) for (let i = 0; i < 3; i++) br(e, d.clone().add(new THREE.Vector3(r() - .5, r() * .5, r() - .5).multiplyScalar(1.35)).normalize(), l * (.62 + r() * .18), w * .58, n - 1); };
  br(new THREE.Vector3(), up.clone(), 2.6, .17, 4);
  const bm = std({ color: '#2a2723', roughness: 1 }), T = new THREE.Matrix4();
  const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, 1, 1, 4, 1, true), bm, segs.length * bare.length); let n = 0;
  const loc = segs.map(([a, b, w]) => { const d = b.clone().sub(a), L = d.length(); return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(w, L, w)); });
  bare.forEach(([x, y, z, s], i) => { T.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, i * 2.4), new THREE.Vector3(s, s, s)); for (const l of loc) inst.setMatrixAt(n++, M.multiplyMatrices(T, l)); });
  g.add(inst); return g;
}
export function mist(n, area, seed, a = .1, color = '#8fa3b5') {
  const r = rng(seed), t = [puffTex(seed), puffTex(seed + 1)], g = new THREE.Group();
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t[i % 2], color, transparent: true, opacity: a * (.5 + r()), depthWrite: false, rotation: r() * 6 })); const k = 16 + r() * 26; s.scale.set(k * 1.7, k * .6, 1); s.material.rotation = (r() - .5) * .3; s.position.set((r() - .5) * area[0], 1 + r() * area[1], area[2] + r() * area[3]); s.userData = { x: s.position.x, v: .4 + r() * .9 }; g.add(s); }
  g.tick = (t) => g.children.forEach(s => s.position.x = s.userData.x + t * s.userData.v); return g;
}
// smoke / fire column whose state is a pure function of time since ignition
export function plume(n, seed, { rise = 9, spread = 26, size = 30, life = 9 } = {}) {
  const r = rng(seed), t = [puffTex(seed), puffTex(seed + 1), puffTex(seed + 2)], g = new THREE.Group(), hot = new THREE.Color('#ff8a35'), mid = new THREE.Color('#5a2f1c'), c = new THREE.Color();
  const P = Array.from({ length: n }, (_, i) => ({ d: i / n * life, a: r() * 6.28, s: .6 + r() * .8, k: r(), rot: r() * 6 }));
  P.forEach((p, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t[i % 3], transparent: true, depthWrite: false, fog: false })); g.add(s); });
  g.tick = (T, smoke = '#1d1b1c', gain = 1, alpha = .7) => P.forEach((p, i) => {
    const s = g.children[i], a0 = T - p.d; s.visible = a0 > 0; if (a0 <= 0) return; const a = a0 % life; // each puff is re-emitted, so the column stays fed
    const h = rise * (.7 + p.s * .5) * 13 * (1 - Math.exp(-a * .16)), w = spread * (.12 + h / (rise * 13) * .9);
    s.position.set(Math.cos(p.a) * w * p.k + h * h * .0028, h - 6, Math.sin(p.a) * 4);
    s.scale.setScalar(size * (.45 + h / (rise * 13) * 1.5) * p.s); s.material.rotation = p.rot + a * .08 * (p.k - .5);
    const heat = Math.exp(-a * 1.05) * Math.min(1, gain); c.set(smoke).lerp(mid, Math.min(1, heat * 2.2)); c.lerp(hot, Math.pow(heat, 1.4)); c.multiplyScalar((1 + heat * 2.4 * gain) * (.7 + p.k * .6));
    s.material.color.copy(c); s.material.opacity = smooth(0, .3, a) * smooth(life, life * .7, a) * alpha * (1 - .55 * Math.min(1, h / (rise * 11)));
  }); return g;
}
