// DOSYA: js/game/torch.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, BOXES, get, set, rebuild, prev, target, solid, eachBlock, isPlant } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud } from '../ui/ui.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';

// Meşale: küçük sütun blok, çevresinde sıcak ışık. Elde tutulunca da yanar.
const T = N.MESALE;
TYPES[T] = { name: 'Meşale', color: 0xffb030, base: 6 };
eco.inv[T] = eco.inv[T] || 0; eco.raw[T] = 6; eco.trend[T] = 0;
const st = tileOf('stick') !== undefined ? tileOf('stick') : 0;
FACE_TILES[T] = [st, st, st];
BOXES[T] = [0.4, 0, 0.4, 0.6, 0.65, 0.6];
addFlat(T);
if (!CATS[0][1].includes(T)) CATS[0][1].push(T);
RECIPES.push({ out: [T, 4], pat: [[N.KOMUR], [N.CUBUK]] });

const commit = (x, y, z, v) => { recordChange(x, y, z, v); if (G.online) G.online.sendBlock(x, y, z, v); };

export function placeTorch() {
  if (!prev) return;
  const [x, y, z] = prev, here = get(x, y, z);
  if (here !== 0 && !isPlant(here)) return toast('Buraya konmaz');
  if (!solid(x, y - 1, z)) return toast('Meşale sağlam zemine konur');
  if (!isCreative() && (eco.inv[T] || 0) < 1) return;
  set(x, y, z, T); commit(x, y, z, T);
  if (!isCreative()) eco.inv[T]--;
  sfx.place(); rebuild(); drawHud();
}

// ---- Işık: yakındaki meşalelere sıcak parlama, elde tutana ışık ----
const lights = new Map();
let hand = null;
function mkLight() {
  const l = new THREE.PointLight(0xffa048, 1.1, 9, 2);
  G.scene.add(l); return l;
}
setInterval(() => {
  if (!G.scene || !G.room) return;
  const seen = new Set();
  let n = 0;
  eachBlock([T], (x, y, z) => {
    if (n >= 8 || Math.hypot(x - P.x, z - P.z) > 24) return;
    n++;
    const k = x + ',' + y + ',' + z;
    seen.add(k);
    if (!lights.has(k)) { const l = mkLight(); l.position.set(x + 0.5, y + 0.9, z + 0.5); lights.set(k, l); }
  });
  for (const [k, l] of lights) if (!seen.has(k)) { G.scene.remove(l); l.dispose && l.dispose(); lights.delete(k); }
}, 700);

(function loop() {
  requestAnimationFrame(loop);
  if (!G.scene) return;
  const holding = G.room && eco.sel === T && (isCreative() || (eco.inv[T] || 0) > 0);
  if (holding) {
    if (!hand) hand = mkLight();
    hand.position.set(P.x, P.y + 1.4, P.z);
    hand.intensity = 1.0 + Math.sin(performance.now() / 120) * 0.1;
  } else if (hand) { G.scene.remove(hand); hand = null; }
  const f = 1 + Math.sin(performance.now() / 150) * 0.12;
  lights.forEach(l => { l.intensity = 1.1 * f; });
})();
