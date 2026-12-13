// DOSYA: js/game/piston.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, BOXES, BOXFN, get, set, rebuild, prev, target, solid, faceAt, eachBlock, isPlant, WATER, LAVA } from '../world/world.js';
import { FACE_TILES, tileOf } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud } from '../ui/ui.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';

const PI = N.PISTON, SP = N.YAPISKAN_PISTON, KF = N.PISTON_KAFA, OB = N.GOZLEMCI;
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];   // 0 K, 1 D, 2 G, 3 B (yatay yönler)
const SRC = [78, N.REDSTONE_BLOK];                  // açık şalter, kızıltaş bloğu
const commit = (x, y, z, v) => { recordChange(x, y, z, v); if (G.online) G.online.sendBlock(x, y, z, v); };
const mine = () => !!(G.room && (G.room.solo || G.room.sim));

function reg(id, name, tiles, base) {
  TYPES[id] = { name, color: 0x8a8a8e, base };
  FACE_TILES[id] = tiles;
  eco.inv[id] = eco.inv[id] || 0; eco.raw[id] = base; eco.trend[id] = 0;
  if (id !== KF && !CATS[0][1].includes(id)) CATS[0][1].push(id);
}
const st = tileOf('stone'), pl = tileOf('planks'), fs = tileOf('furnaceSide');
reg(PI, 'Piston', [pl, fs, st], 40);
reg(SP, 'Yapışkan piston', [pl, fs, st], 60);
reg(KF, 'Piston kafası', [pl, pl, pl], 0);
reg(OB, 'Gözlemci', [st, fs, fs], 40);
const FLAT = [0, 0, 0, 1, 0.25, 1];
BOXES[KF] = [0, 0, 0, 1, 1, 0.25];
BOXFN[KF] = (x, y, z, f) => [[[0, 0, 0.75, 1, 1, 1], [0, 0, 0, 1, 1, 0.25], [0.75, 0, 0, 1, 1, 1], [0, 0, 0, 0.25, 1, 1]][f & 3]];
RECIPES.push({ out: [PI, 1], pat: [[N.TAHTA, N.TAHTA, N.TAHTA], [N.TAS, N.DEMIR_KULCE, N.TAS], [N.TAS, N.REDSTONE_BLOK, N.TAS]] });
RECIPES.push({ out: [SP, 1], pat: [[N.KIL], [PI]] });
RECIPES.push({ out: [OB, 1], pat: [[N.TAS, N.TAS, N.TAS], [N.REDSTONE_BLOK, N.REDSTONE_BLOK, N.TAS], [N.TAS, N.TAS, N.TAS]] });

export const isPiston = t => t === PI || t === SP || t === OB;
const facing = (x, z) => {
  const vx = P.x - (x + 0.5), vz = P.z - (z + 0.5);
  return Math.abs(vz) >= Math.abs(vx) ? (vz < 0 ? 0 : 2) : (vx > 0 ? 1 : 3);
};

export function placePiston(t) {
  if (!prev) return;
  const [x, y, z] = prev, here = get(x, y, z);
  if (here !== 0 && !isPlant(here)) return toast('Buraya konmaz');
  if (!isCreative() && (eco.inv[t] || 0) < 1) return;
  const f = (facing(x, z) + 2) & 3;   // yüzü oyuncudan uzağa bakar
  const v = t | (f << 8);
  set(x, y, z, v); commit(x, y, z, v);
  if (!isCreative()) eco.inv[t]--;
  sfx.place(); rebuild(); drawHud();
}

const movable = t => t !== 0 && t !== N.KATMAN_KAYASI && t !== N.OBSIDIYEN && t !== N.SANDIK && t !== N.OCAK && !isPiston(t) && t !== KF && t !== WATER && t !== LAVA;
const powered = (x, y, z) => {
  let on = false;
  eachBlock(SRC, (sx, sy, sz) => { if (Math.abs(sx - x) <= 3 && Math.abs(sy - y) <= 2 && Math.abs(sz - z) <= 3) on = true; });
  return on;
};
const full = (x, y, z) => get(x, y, z) | (faceAt(x, y, z) << 8);

const ext = new Map();   // "x,y,z" -> uzatılmış mı
function push(x, y, z, f) {
  const dx = DX[f], dz = DZ[f];
  let n = 0;
  while (n < 6 && movable(get(x + dx * (n + 1), y, z + dz * (n + 1)))) n++;
  const end = get(x + dx * (n + 1), y, z + dz * (n + 1));
  if (n >= 6 || (end !== 0 && !isPlant(end))) { if (n >= 6 || end !== 0) return false; }
  for (let i = n; i >= 1; i--) {   // uçtan başa kaydır
    const v = full(x + dx * i, y, z + dz * i);
    set(x + dx * (i + 1), y, z + dz * (i + 1), v); commit(x + dx * (i + 1), y, z + dz * (i + 1), v);
  }
  const kv = KF | (f << 8);
  set(x + dx, y, z + dz, kv); commit(x + dx, y, z + dz, kv);
  return true;
}
function pull(x, y, z, f, sticky) {
  const dx = DX[f], dz = DZ[f];
  if (get(x + dx, y, z + dz) === KF) { set(x + dx, y, z + dz, 0); commit(x + dx, y, z + dz, 0); }
  if (sticky && movable(get(x + dx * 2, y, z + dz * 2))) {
    const v = full(x + dx * 2, y, z + dz * 2);
    set(x + dx, y, z + dz, v); commit(x + dx, y, z + dz, v);
    set(x + dx * 2, y, z + dz * 2, 0); commit(x + dx * 2, y, z + dz * 2, 0);
  }
}

// Gözlemci: önündeki blok değişince güç verir
const obs = new Map();
setInterval(() => {
  if (!G.room || !mine()) return;
  const list = [], pis = [];
  eachBlock([PI, SP, OB], (x, y, z, t) => { (t === OB ? list : pis).push([x, y, z, t]); });
  for (const [x, y, z] of list) {
    const f = faceAt(x, y, z) & 3, k = x + ',' + y + ',' + z, c = get(x + DX[f], y, z + DZ[f]) + ':' + faceAt(x + DX[f], y, z + DZ[f]);
    const o = obs.get(k);
    if (o && o.c !== c) o.t = Date.now() + 500;
    obs.set(k, { c, t: o ? o.t : 0 });
  }
  let changed = false;
  for (const [x, y, z, t] of pis) {
    const f = faceAt(x, y, z) & 3, k = x + ',' + y + ',' + z;
    let on = powered(x, y, z);
    for (const [ox, oy, oz] of list) {   // yakın gözlemci aktifse piston da güçlü
      const o = obs.get(ox + ',' + oy + ',' + oz);
      if (o && o.t > Date.now() && Math.abs(ox - x) <= 1 && Math.abs(oy - y) <= 1 && Math.abs(oz - z) <= 1) on = true;
    }
    const was = ext.get(k) || false;
    if (on && !was) { if (push(x, y, z, f)) { ext.set(k, true); changed = true; } }
    else if (!on && was) { pull(x, y, z, f, t === SP); ext.set(k, false); changed = true; }
  }
  if (changed) { rebuild(4); sfx.place(); }
}, 250);
