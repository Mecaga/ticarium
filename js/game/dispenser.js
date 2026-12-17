// DOSYA: js/game/dispenser.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, get, set, rebuild, prev, faceAt, eachBlock, isPlant } from '../world/world.js';
import { FACE_TILES, tileOf } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud, iconHTML } from '../ui/ui.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';
import { dropItems } from '../entities/items.js';
import { loadAt, saveAt, canStore } from './store.js';
import { addItem } from './inventory.js';
import { shootProjectile } from './bow.js';

const FI = N.FIRLATICI, BI = N.BIRAKICI;
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
const DXf = [0, 1, 0, -1], DZf = [-1, 0, 1, 0];
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const commit = (x, y, z, v) => { recordChange(x, y, z, v); if (G.online) G.online.sendBlock(x, y, z, v); };
const mine = () => !!(G.room && (G.room.solo || G.room.sim));
const baseId = raw => (raw ?? 0) & 255;

function reg(id, name, base) {
  TYPES[id] = { name, color: 0x777780, base };
  const st = tileOf('stone'), fs = tileOf('furnaceSide'), ft = tileOf('furnaceTop');
  FACE_TILES[id] = [ft, fs, st];
  eco.inv[id] = eco.inv[id] || 0; eco.raw[id] = base; eco.trend[id] = 0;
  if (Array.isArray(CATS?.[0]?.[1]) && !CATS[0][1].includes(id)) CATS[0][1].push(id);
}
reg(FI, 'Fırlatıcı', 50); reg(BI, 'Bırakıcı', 40);
RECIPES.push({ out: [BI, 1], pat: [[N.TAS, N.TAS, N.TAS], [N.TAS, 0, N.TAS], [N.TAS, N.REDSTONE_BLOK, N.TAS]] });
RECIPES.push({ out: [FI, 1], pat: [[N.TAS, N.TAS, N.TAS], [N.TAS, N.YAY, N.TAS], [N.TAS, N.REDSTONE_BLOK, N.TAS]] });

export const isDisp = t => {
  const b = baseId(t);
  return b === FI || b === BI;
};
const facing = (x, z) => {
  const vx = P.x - (x + 0.5), vz = P.z - (z + 0.5);
  return Math.abs(vz) >= Math.abs(vx) ? (vz < 0 ? 0 : 2) : (vx > 0 ? 1 : 3);
};

export function placeDisp(t) {
  if (!prev) return;
  const [x, y, z] = prev, here = baseId(get(x, y, z));
  if (here !== 0 && !isPlant(here)) return toast('Buraya konmaz');
  if (!isCreative() && (eco.inv[t] || 0) < 1) return;
  const v = baseId(t) | (((facing(x, z) + 2) & 3) << 8);
  set(x, y, z, v); commit(x, y, z, v);
  if (!isCreative()) eco.inv[t]--;
  sfx.place(); rebuild(); drawHud();
}

// ---- İçerik paneli ----
const el = document.createElement('div');
el.style.cssText = 'position:fixed;inset:0;background:#000b;z-index:26;display:none;align-items:center;justify-content:center';
document.body.appendChild(el);
let open = false, pos = null, cur = {};
export const isDispOpen = () => open;
const save = () => saveAt('d', pos, Object.keys(cur).length ? cur : null);
const norm = d => { const o = {}; if (d) for (const t in d) o[t] = +d[t] || 0; return o; };

function draw() {
  const mineI = Object.keys(TYPES).map(Number).filter(t => isCreative() || (eco.inv[t] || 0) > 0);
  const cell = (t, n, a) => `<div data-${a}="${t}" style="width:48px;height:48px;background:#0006;border:2px solid #fff3;border-radius:6px;position:relative;display:inline-flex;align-items:center;justify-content:center;margin:2px">${iconHTML(t)}<b style="position:absolute;right:2px;bottom:0;font-size:11px;color:#fff">${n}</b></div>`;
  el.innerHTML = '<div style="background:#1d2330;color:#fff;border-radius:14px;padding:14px;width:min(94vw,430px);max-height:90vh;overflow:auto"><h3 style="margin:0 0 6px">🎯 İçerik</h3>' +
    '<div>' + (Object.keys(cur).map(t => cell(t, cur[t], 'o')).join('') || '<small>Boş</small>') + '</div>' +
    '<h4>Çantan (dokun: 1 koy)</h4><div style="max-height:26vh;overflow:auto">' + mineI.map(t => cell(t, isCreative() ? '∞' : eco.inv[t], 'i')).join('') + '</div>' +
    '<button data-x="1" style="width:100%;margin-top:10px;padding:11px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700">Kapat</button></div>';
}
el.addEventListener('click', e => {
  if (e.target.closest('[data-x]')) { open = false; el.style.display = 'none'; return; }
  const i = e.target.closest('[data-i]'), o = e.target.closest('[data-o]');
  if (i) {
    const t = +i.dataset.i;
    if (!isCreative() && (eco.inv[t] || 0) < 1) return;
    if (!cur[t] && Object.keys(cur).length >= 9) return toast('Dolu');
    if (!isCreative()) eco.inv[t]--;
    cur[t] = (cur[t] || 0) + 1; save(); drawHud(); draw();
  } else if (o) {
    const t = +o.dataset.o;
    if (addItem(t, 1) < 1) return toast('🎒 Çanta dolu');
    cur[t]--; if (cur[t] <= 0) delete cur[t]; save(); drawHud(); draw();
  }
});
export async function openDisp(p) {
  if (!canStore()) return toast('Yalnızca kayıtlı dünyada çalışır');
  pos = p.slice(0, 3); cur = norm(await loadAt('d', pos)); open = true;
  el.style.display = 'flex'; draw();
}

// ---- Tetikleme ----
const prevOn = new Map();
const THROW = new Set([N.XP_SISESI]);
async function fire(x, y, z, t) {
  const f = faceAt(x, y, z) & 3, p = [x, y, z], d = norm(await loadAt('d', p)), keys = Object.keys(d);
  if (!keys.length) return;
  const it = +keys[Math.floor(Math.random() * keys.length)];
  d[it]--; if (d[it] <= 0) delete d[it];
  await saveAt('d', p, Object.keys(d).length ? d : null);
  const ox = x + 0.5 + DX[f] * 0.8, oz = z + 0.5 + DZ[f] * 0.8;
  const kind = baseId(t);
  if (kind === FI && (it === N.OK || it === N.KAR_TOPU)) {
    shootProjectile(ox, y + 0.5, oz, DX[f], DZ[f], it === N.OK ? 'ok' : 'kar');
    sfx.place();
    return;
  }
  const vel = kind === FI && THROW.has(it) ? 9 : 2;
  dropItems([{ t: it, c: 1, x: ox, y: y + 0.5, z: oz, vx: DX[f] * vel, vy: 2, vz: DZ[f] * vel }]);
  sfx.place();
}
setInterval(() => {
  if (!G.room || !mine() || !canStore()) return;
  const ds = [];
  eachBlock([FI, BI], (x, y, z, t) => ds.push([x, y, z, baseId(t)]));
  if (!ds.length) return;
  for (const [x, y, z, t] of ds) {
    const f = faceAt(x, y, z) & 3;
    const on = N6.some(([a, b, c]) => {
      if (a === DXf[f] && c === DZf[f] && b === 0) return false;
      const q = baseId(get(x + a, y + b, z + c));
      return q === 78 || q === N.REDSTONE_BLOK || q === N.GOZLEMCI;
    });
    const k = x + ',' + y + ',' + z;
    if (on && !prevOn.get(k)) fire(x, y, z, t);
    prevOn.set(k, on);
  }
}, 300);
