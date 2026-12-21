// node render.mjs                -> render missing scenes, then join
// node render.mjs 02-mapa        -> re-render one scene only, then join
// node render.mjs --still 02-mapa 4.0 -> one test frame (build/still-…jpg)
import { createServer } from 'http'; import { readFile, mkdir, writeFile } from 'fs/promises'; import { existsSync } from 'fs';
import { spawn, execFileSync } from 'child_process'; import { createRequire } from 'module'; import path from 'path'; import os from 'os';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(new URL(import.meta.url).pathname), B = path.join(root, 'build'); await mkdir(B, { recursive: true });
const film = JSON.parse(await readFile(path.join(root, 'film.json'))), { fps } = film, args = process.argv.slice(2);
const mime = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const srv = createServer(async (q, r) => { try { const p = path.join(root, path.normalize(new URL(q.url, 'http://x').pathname)); const d = await readFile(p); r.writeHead(200, { 'content-type': mime[path.extname(p)] ?? 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
const open = async (id) => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('pageerror', e => { console.error(id, e.message); process.exit(1); }); p.on('console', m => m.type() === 'error' && console.error(id, m.text())); await p.goto(`${base}/src/page.html?scene=${id}`); await p.waitForFunction('window.ready', null, { timeout: 120000 }); return { b, p }; };
const shot = async (p, n) => Buffer.from((await p.evaluate(n => window.renderFrame(n), n)).split(',')[1], 'base64');

async function renderScene({ id, duration }) {
  const N = Math.round(duration * fps), workers = Math.min(4, os.cpus().length), t0 = Date.now(), slot = new Map(); let next = 0, write = 0;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', fps, '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-r', fps, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', path.join(B, `${id}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  await Promise.all(Array.from({ length: workers }, async () => { const { b, p } = await open(id); while (next < N) { const n = next++; slot.set(n, await shot(p, n)); while (slot.has(write)) { ff.stdin.write(slot.get(write)); slot.delete(write++); if (write % 30 === 0) console.log(id, `${write}/${N}`, `${((Date.now() - t0) / 1000).toFixed(0)}s`); } } await b.close(); }));
  ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
}
if (args[0] === '--still') { const { b, p } = await open(args[1]); for (const t of args.slice(2)) { const s = Date.now(); await writeFile(path.join(B, `still-${args[1]}-${t}.jpg`), await shot(p, Math.round(t * fps))); console.log(args[1], t, Date.now() - s, 'ms'); } await b.close(); }
else {
  for (const s of film.scenes) if (args.length ? args.includes(s.id) : !existsSync(path.join(B, `${s.id}.mp4`))) await renderScene(s);
  await writeFile(path.join(B, 'list.txt'), film.scenes.map(s => `file '${s.id}.mp4'`).join('\n'));
  execFileSync('python3', [path.join(root, 'tools/audio.py')], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', path.join(B, 'list.txt'), '-i', path.join(B, 'zvuk.wav'), '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(B, 'baric-uzorak.mp4')], { stdio: 'inherit' });
  console.log('done: build/baric-uzorak.mp4');
}
srv.close();
