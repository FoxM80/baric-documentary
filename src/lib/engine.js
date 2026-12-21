// Shared engine: loads one scene, draws any moment `t` on demand (deterministic).
import * as THREE from 'three';
import { EffectComposer } from '/vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '/vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/vendor/three/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '/vendor/three/postprocessing/OutputPass.js';
import { rng, smooth } from './util.js';

const film = await (await fetch('/film.json')).json();
const id = new URLSearchParams(location.search).get('scene');
const { duration } = film.scenes.find(s => s.id === id);
const { width: W, height: H, fps } = film;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const out = document.createElement('canvas'); out.width = W; out.height = H;
document.body.append(out);
const g = out.getContext('2d');

const mod = await import(`/src/scenes/${id}.js`);
await Promise.all(['400','500','600','700','800'].map(w => document.fonts.load(`${w} 40px Inter`)));
const stage = await mod.create({ THREE, renderer, W, H, duration });
renderer.toneMappingExposure = stage.exposure ?? 1;

const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(stage.scene, stage.camera));
const b = stage.bloom ?? [0.6, 0.6, 0.85];
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), ...b));
composer.addPass(new OutputPass());

// film grain tile
const grain = document.createElement('canvas'); grain.width = grain.height = 512;
{ const c = grain.getContext('2d'), d = c.createImageData(512, 512), r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 15; }
  c.putImageData(d, 0, 0); }
const vig = g.createRadialGradient(W/2, H*.47, H*.28, W/2, H*.5, H*.66);
vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.62)');

window.renderFrame = (n) => {
  const t = n / fps;
  stage.update(t);
  composer.render();
  g.globalAlpha = 1;
  g.drawImage(renderer.domElement, 0, 0);
  g.fillStyle = vig; g.fillRect(0, 0, W, H);
  const r = rng(n + 11), ox = r() * 512 | 0, oy = r() * 512 | 0;
  for (let y = -oy; y < H; y += 512) for (let x = -ox; x < W; x += 512) g.drawImage(grain, x, y);
  // every scene fades from/to black, so scenes can be joined without re-rendering neighbours
  const fade = Math.min(smooth(0, stage.fadeIn ?? .45, t), smooth(duration, duration - (stage.fadeOut ?? .45), t));
  g.fillStyle = `rgba(0,0,0,${1 - fade})`; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = fade; stage.overlay(g, t); g.restore();
  return out.toDataURL('image/jpeg', .96);
};
window.ready = true;
