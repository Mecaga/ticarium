// Dosya : js/game/redstone.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, BOXES, get, set, rebuild, prev, solid, faceAt, eachBlock, isPlant, boxesOf } from '../world/world.js';
import { FACE_TILES, tileOf } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud } from '../ui/ui.js';
import { P, collides } from '../entities/player.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';
import { setDoor } from './doors.js';

// Tozsuz kızıltaş (kablo yok).
// Kaynaklar: açık şalter (78) ve kızıltaş bloğu (55). Her kaynağın etrafında 3 blok yatay, 2 blok dikey
// mesafedeki alıcılara güç verir. Alıcılar: kapılar (240-247 alt parça), çit kapıları, tuzak kapılar.
// Güç gelince açılır, kesilince kapanır. Yenileyici girişini 1 sn sonra çıkışa yansıtır, zincirlenir.
// Güç hesabını yalnızca oda sahibinin cihazı (ya da tek oyuncu) yapar. Değişiklikler kayıt ve ağ üzerinden gider.

export const LEVER_ON = 78;   // açık şalter (sadece blok)
const SALTER = N.SALTER, RB = N.REDSTONE_BLOK, REP = N.YENILEYICI;
const RX = 3, RY = 2;         // etki kutusu: yatay 3, dikey 2 blok
const DELAY = 1000;           // yenileyici gecikmesi (ms)
const GATES = [N.KAPI_CIT_MESE, N.KAPI_CIT_HUS, N.KAPI_CIT_SPRUCE];
const TRAPS = [N.TUZAK_MESE, N.TUZAK_HUS, N.TUZAK_SPRUCE];
const SCAN = [LEVER_ON, RB, REP, 240, 241, 242, 243, 244, 245, 246, 247, ...GATES, ...TRAPS];

// ---- Kayıtlar ----
function reg(id, name, color, base, tile, cat) {
  TYPES[id] = { name, color, base };
  FACE_TILES[id] = [tileOf(tile), tileOf(tile), tileOf(tile)];
  eco.inv[id] = eco.inv[id] || 0; eco.raw[id] = base; eco.trend[id] = 0;
  if (!CATS[cat][1].includes(id)) CATS[cat][1].push(id);
}
reg(SALTER, 'Şalter', 0x888888, 15, 'stick', 0);
reg(RB, 'Redstone blok', 0xc02020, 60, 'brick', 0);
reg(REP, 'Yenileyici', 0xb0b0b0, 30, 'stone', 0);
FACE_TILES[LEVER_ON] = [tileOf('brick'), tileOf('brick'), tileOf('brick')];   // looks2.js gerçek dokuyu verir
BOXES[SALTER] = [0.35, 0, 0.35, 0.65, 0.5, 0.65];
BOXES[LEVER_ON] = [0.35, 0, 0.35, 0.65, 0.75, 0.65];
BOXES[REP] = [0.05, 0, 0.05, 0.95, 0.35, 0.95];   // alçak yenileyici

// ---- Tarifler (çalışma masası 3×3) ----
RECIPES.push({ out: [SALTER, 1], pat: [[N.CUBUK], [N.TAS]] });   // çubuk üstte, taş altta
RECIPES.push({ out: [RB, 1], pat: [[N.KOMUR, N.KOMUR, N.KOMUR], [N.KOMUR, N.KOMUR, N.KOMUR], [N.KOMUR, N.KOMUR, N.KOMUR]] });
RECIPES.push({ out: [REP, 1], pat: [[N.TAS, N.CUBUK, N.TAS], [N.TAS, RB, N.TAS]] });   // 4 taş, çubuk, kızıltaş bloğu

// ---- Yardımcılar ----
const commit = (x, y, z, t) => { recordChange(x, y, z, t); if (G.online) G.online.sendBlock(x, y, z, t); };
const key = (x, y, z) => x + ',' + y + ',' + z;
const near = (a, b) => Math.abs(a[0] - b[0]) <= RX && Math.abs(a[1] - b[1]) <= RY && Math.abs(a[2] - b[2]) <= RX;
const mine = () => !!(G.room && (G.room.solo || G.room.sim));
const floorOk = (x, y, z) => solid(x, y - 1, z) || !!boxesOf(get(x, y - 1, z), x, y - 1, z);
export const isLever = t => t === SALTER || t === LEVER_ON;

// Yeni blok koyar. Oyuncunun gövdesiyle çakışırsa geri alır.
function place(x, y, z, v) {
  const oldV = get(x, y, z) | (faceAt(x, y, z) << 8), was = collides(P.x, P.y, P.z);
  set(x, y, z, v);
  if (!was && collides(P.x, P.y, P.z)) { set(x, y, z, oldV); toast('Oyuncunun üstüne konmaz'); return false; }
  commit(x, y, z, v);
  return true;
}

// Çit kapısı ve tuzak kapı: açık bitini (4) değiştirir. Oyuncu içindeyken kapanmaz.
function setWood(x, y, z, open) {
  const t = get(x, y, z), f = faceAt(x, y, z);
  if (!!(f & 4) === open) return;
  const oldV = t | (f << 8), nf = open ? (f | 4) : (f & ~4), nv = t | (nf << 8), was = collides(P.x, P.y, P.z);
  set(x, y, z, nv);
  if (!was && collides(P.x, P.y, P.z)) { set(x, y, z, oldV); return; }
  commit(x, y, z, nv);
  rebuild();
}

// ---- Yerleştirme ve açma ----
export function placeLever() {
  if (!prev) return;
  const [x, y, z] = prev, o = get(x, y, z);
  if ((o !== 0 && !isPlant(o)) || !floorOk(x, y, z)) return toast('Şalter sağlam zemine konur');
  if (!isCreative() && (eco.inv[SALTER] || 0) < 1) return toast('Şalter yok');
  if (!place(x, y, z, SALTER)) return;
  if (!isCreative()) eco.inv[SALTER]--;
  sfx.place(); rebuild(); drawHud();
  powerTick();
}

export function placeRepeater() {
  if (!prev) return;
  const [x, y, z] = prev, o = get(x, y, z);
  if ((o !== 0 && !isPlant(o)) || !floorOk(x, y, z)) return toast('Yenileyici sağlam zemine konur');
  if (!isCreative() && (eco.inv[REP] || 0) < 1) return toast('Yenileyici yok');
  if (!place(x, y, z, REP)) return;
  if (!isCreative()) eco.inv[REP]--;
  sfx.place(); rebuild(); drawHud();
  toast('⏱ Yenileyici: gücü 1 sn gecikmeyle çevresine iletir');
  powerTick();
}

// Şalter açık ve kapalı arasında geçer. Bağlı kapılar güç değişince tepki verir.
export function toggleLever(p) {
  const [x, y, z] = p, on = get(x, y, z) === LEVER_ON, nt = on ? SALTER : LEVER_ON;
  set(x, y, z, nt); commit(x, y, z, nt);
  sfx.place(); rebuild();
  toast(on ? 'Şalter kapalı' : '🔴 Şalter açık');
  powerTick();
}

// ---- Güç ağı ----
const repState = new Map();   // yenileyici konumu -> { inp, out, t }
const rcvState = new Map();   // alıcı konumu -> son güç durumu (değişimi algılamak için)

function powerTick() {
  if (!mine()) return;
  const now = performance.now();
  const src = [], reps = [], recv = [];
  eachBlock(SCAN, (x, y, z, t) => {
    if (t === LEVER_ON || t === RB) src.push([x, y, z]);
    else if (t === REP) reps.push([x, y, z]);
    else recv.push([x, y, z, t]);
  });

  // Derinlik: kaynağın kutusundaki yenileyici 1, ondan beslenen 2, ... Besleme yalnızca derinlik artarak
  // gider, bu yüzden iki yenileyici birbirini ayakta tutan bir döngü kuramaz.
  const depth = new Map(), queue = [];
  for (const p of reps) if (src.some(s => near(p, s))) { depth.set(key(...p), 1); queue.push(p); }
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i], d = depth.get(key(...p));
    for (const r of reps) {
      const k = key(...r);
      if (!depth.has(k) && near(p, r)) { depth.set(k, d + 1); queue.push(r); }
    }
  }

  // Yenileyiciler: girişi değişince çıkışı 1 sn sonra değişir
  const alive = new Set(reps.map(p => key(...p)));
  for (const p of reps) {
    const k = key(...p);
    if (!repState.has(k)) repState.set(k, { inp: false, out: false, t: now });
  }
  for (const p of reps) {
    const k = key(...p), d = depth.get(k), s = repState.get(k);
    let inp = d === 1;
    if (d > 1) inp = reps.some(r => depth.get(key(...r)) === d - 1 && near(p, r) && repState.get(key(...r)).out);
    if (inp !== s.inp) { s.inp = inp; s.t = now; }
    if (s.out !== s.inp && now - s.t >= DELAY) s.out = s.inp;
  }
  for (const k of [...repState.keys()]) if (!alive.has(k)) repState.delete(k);

  // Alıcılar: kutusunda güç kaynağı ya da çıkış veren yenileyici varsa güçlüdür
  const live = src.concat(reps.filter(p => repState.get(key(...p)).out));
  for (const [x, y, z, t] of recv) {
    const k = key(x, y, z), on = live.some(q => near([x, y, z], q)), was = rcvState.get(k) === true;
    rcvState.set(k, on);
    if (on === was) continue;   // durum değişmedi: elle yapılan açma ya da kapamaya karışmaz
    if (t >= 240 && t <= 247) setDoor([x, y, z], on);
    else setWood(x, y, z, on);
  }
}
setInterval(powerTick, 500);
