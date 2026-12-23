// DOSYA: js/game/rails.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, BOXES, MBOX, get, set, rebuild, prev, target, solid, isLoaded, TALL, variantHook } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud } from '../ui/ui.js';
import { P, freeSpotNear } from '../entities/player.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';
import { input } from '../ui/input.js';
import { isDead } from '../entities/health.js';
import { setSneak } from './modes.js';

// Dünyada saklanan numaralar: ray 151 (kuzey-güney), 156 (doğu-batı); vagon 157 ve 158.
// Ray şekli (düz, köşe) dünyada saklanmaz, komşulara bakılarak çizilir.
export const RAY_X = 156, CART_Z = 157, CART_X = 158;
const RAY = N.RAY;

const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];                          // 0 kuzey 1 doğu 2 güney 3 batı
const SHAPE_OPEN = [[0, 2], [1, 3], [0, 1], [0, 3], [2, 1], [2, 3]];   // 0 düz KG, 1 düz DB, 2 KD, 3 KB, 4 GD, 5 GB
const SHAPE_VAR = [159, 162, 163, 167, 168, 169];                      // görünüm numaraları
const SHAPE_TEX = ['railNS', 'railEW', 'railNE', 'railNW', 'railSE', 'railSW'];
const RAIL_BOX = [0, 0, 0, 1, 0.1, 1];
const CART_BOX = [0.1, 0, 0.1, 0.9, 0.56, 0.9];  // seçim ve çarpışma kutusu (kasa, ray altı dahil)
const CART_FLOOR = 0.3;                           // binenin ayağı: kasa tabanının üstü
const CART_SEAT = 0.8;                            // binince kamera yüksekliği
const SPEED = 3.5;                                // hücre / saniye

const tex = n => { const t = tileOf(n); return t === undefined ? tileOf('stone') : t; };

// Ray görünümleri ve kutuları
SHAPE_VAR.forEach((id, i) => { const t = tex(SHAPE_TEX[i]); FACE_TILES[id] = [t, t, t]; BOXES[id] = RAIL_BOX; });
BOXES[RAY] = BOXES[RAY_X] = RAIL_BOX;

// Vagon: açık kasa. Taban rayın üstünde durur, ray altta görünür kalır.
const CF = [tex('railCartTop'), tex('railCartSide'), tex('railCartSide')];
const CART_PARTS = [
  [[0.1, 0.2, 0.1, 0.9, 0.28, 0.9], CF],   // taban
  [[0.1, 0.2, 0.1, 0.9, 0.56, 0.2], CF],   // kuzey duvar
  [[0.1, 0.2, 0.8, 0.9, 0.56, 0.9], CF],   // güney duvar
  [[0.1, 0.2, 0.2, 0.2, 0.56, 0.8], CF],   // batı duvar
  [[0.8, 0.2, 0.2, 0.9, 0.56, 0.8], CF]    // doğu duvar
];
BOXES[CART_Z] = BOXES[CART_X] = CART_BOX;
FACE_TILES[CART_Z] = FACE_TILES[CART_X] = CF;
MBOX[CART_Z] = MBOX[CART_X] = (x, y, z) => {
  const rail = FACE_TILES[SHAPE_VAR[shapeOf(x, y, z, get(x, y, z) === CART_X ? RAY_X : RAY)]];
  return [[RAIL_BOX, rail], ...CART_PARTS];
};

function reg(id, name, color, base, tile, flat, cat) {
  TYPES[id] = { name, color, base };
  FACE_TILES[id] = [tex(tile), tex(tile), tex(tile)];
  eco.inv[id] = 0; eco.raw[id] = base; eco.trend[id] = 0;
  if (flat) addFlat(id);
  if (cat != null && !CATS[cat][1].includes(id)) CATS[cat][1].push(id);
}
reg(RAY, 'Ray', 0x9a9aa0, 20, 'railNS', false, 0);
reg(N.VAGON, 'Vagon', 0xb0b0b8, 80, 'railCartSide', true, 3);
FACE_TILES[RAY_X] = FACE_TILES[RAY];

const I = N.DEMIR_KULCE, S = N.CUBUK;
RECIPES.push({ out: [RAY, 16], pat: [[I, 0, I], [I, S, I], [I, 0, I]] });
RECIPES.push({ out: [N.VAGON, 1], pat: [[I, 0, I], [I, I, I]] });

const isCart = t => t === CART_Z || t === CART_X;
const isRail = t => t === RAY || t === RAY_X || isCart(t);
const axisOf = t => (t === RAY_X || t === CART_X ? 1 : 0);   // 1 = doğu-batı
export const isCartBlock = isCart;

const commit = (x, y, z, t) => { recordChange(x, y, z, t); if (G.online) G.online.sendBlock(x, y, z, t); };
const put = (x, y, z, t) => { set(x, y, z, t); commit(x, y, z, t); };

function slopeDir(x, y, z) {
  for (let d = 0; d < 4; d++) if (isRail(get(x + DX[d], y + 1, z + DZ[d]))) return d;
  return -1;
}

const SLOPE_BOX = (d) => {
  const out = [];
  for (let i = 0; i < 4; i++) {   // 4 basamaklı merdiven gibi ince levha
    const a = i / 4, b = (i + 1) / 4, h = 0.1 + a * 0.9;
    const bx = d === 1 ? [a, h - 0.1, 0, b, h, 1] : d === 3 ? [1 - b, h - 0.1, 0, 1 - a, h, 1] : d === 2 ? [0, h - 0.1, a, 1, h, b] : [0, h - 0.1, 1 - b, 1, h, 1 - a];
    out.push([bx, [FACE_TILES[RAY][0], FACE_TILES[RAY][0], FACE_TILES[RAY][0]]]);
  }
  return out;
};
MBOX[RAY] = MBOX[RAY_X] = (x, y, z) => {
  const d = slopeDir(x, y, z);
  return d < 0 ? [[RAIL_BOX, FACE_TILES[SHAPE_VAR[shapeOf(x, y, z, get(x, y, z))]]]] : SLOPE_BOX(d);
};
SHAPE_VAR.forEach(id => { MBOX[id] = MBOX[RAY]; });

// Komşu bitmaskesi: bit 0 kuzey, 1 doğu, 2 güney, 3 batı
function mask(x, y, z) {
  let m = 0;
  for (let d = 0; d < 4; d++) {
    const nx = x + DX[d], nz = z + DZ[d];
    if (isRail(get(nx, y, nz)) || isRail(get(nx, y + 1, nz)) || isRail(get(nx, y - 1, nz))) m |= 1 << d;
  }
  return m;
}
// Şekil komşulardan hesaplanır; komşu yoksa koyulduğu eksen kullanılır
function shapeOf(x, y, z, raw) {
  const m = mask(x, y, z), n = m & 1, e = m & 2, s = m & 4, w = m & 8;
  if (n && s) return 0;
  if (e && w) return 1;
  if ((n || s) && (e || w)) return n ? (e ? 2 : 3) : (e ? 4 : 5);
  if (n || s) return 0;
  if (e || w) return 1;
  return axisOf(raw);
}
variantHook.fn = (raw, x, y, z) => ((raw === RAY || raw === RAY_X) ? SHAPE_VAR[shapeOf(x, y, z, raw)] : raw);

// Ray: baktığın yöne göre konur
export function placeRail() {
  if (!prev) return;
  const [x, y, z] = prev, o = get(x, y, z);
  if ((o !== 0 && o !== TALL) || !solid(x, y - 1, z)) return toast('Ray sağlam zemine konur');
  if (!isCreative() && (eco.inv[RAY] || 0) < 1) return toast('Ray yok');
  const ax = Math.abs(Math.sin(P.yaw)) > Math.abs(Math.cos(P.yaw)) ? 1 : 0;
  put(x, y, z, ax ? RAY_X : RAY);
  if (!isCreative()) eco.inv[RAY]--;
  sfx.place(); rebuild(); drawHud();
}

// Vagon: rayın üstüne konur. Ray, vagonun altında görünmeye devam eder.
export function placeCart() {
  if (!target) return toast('Vagonu rayın üstüne bakarak koy');
  const [x, y, z] = target, t = get(x, y, z);
  if (isCart(t)) return toast('Burada zaten vagon var');
  if (t !== RAY && t !== RAY_X) return toast('Vagonu raya bakarak koy');
  if (!isCreative() && (eco.inv[N.VAGON] || 0) < 1) return toast('Vagon yok');
  put(x, y, z, axisOf(t) ? CART_X : CART_Z);
  if (!isCreative()) eco.inv[N.VAGON]--;
  sfx.place(); rebuild(); drawHud();
}
export const useCart = placeCart;

// ---- Sürüş ----
// ea, eb: vagonun girdiği ve çıktığı açık kenarlar. u: 0..1 konum (0 ea kenarı, 1 eb kenarı).
let ride = null;   // { x, y, z: vagon hücresi, ea, eb, u, base, moving }

export function rideCart(p) {
  if (ride || P.riding) return;
  const [x, y, z] = p, t = get(x, y, z);
  if (!isCart(t)) return;
  const o = SHAPE_OPEN[shapeOf(x, y, z, t === CART_X ? RAY_X : RAY)];
  ride = { x, y, z, ea: o[0], eb: o[1], u: 0.5, base: 1, moving: false };
  P.riding = true; P.seatH = CART_SEAT; P.kx = P.kz = 0;
  seat();
  toast('🚃 İleri tuşuyla ilerle, 🧎 ile in');
}

// Oyuncuyu kasanın tabanına oturtur ve yol üzerindeki konumunu ayarlar
function seat() {
  const cx = ride.x + 0.5, cz = ride.z + 0.5, u = ride.u, a = ride.ea, b = ride.eb;
  let px, pz;
  if (b === ((a + 2) & 3)) {                     // düz yol
    px = cx + DX[a] * (0.5 - u); pz = cz + DZ[a] * (0.5 - u);
  } else if (u <= 0.5) {                         // köşe: giriş kenarından merkeze
    const k = 0.5 * (1 - u * 2); px = cx + DX[a] * k; pz = cz + DZ[a] * k;
  } else {                                       // köşe: merkezden çıkış kenarına
    const k = 0.5 * (u - 0.5) * 2; px = cx + DX[b] * k; pz = cz + DZ[b] * k;
  }
  const sd = slopeDir(ride.x, ride.y, ride.z);
  let lift = 0;
  if (sd >= 0) {
    const dirOut = (b === sd) ? 1 : (a === sd ? 0 : -1);
    lift = dirOut === 1 ? u : dirOut === 0 ? 1 - u : 0;
  }
  P.x = px; P.z = pz; P.y = ride.y + CART_FLOOR + lift; P.vy = 0; P.fallY = P.y; P.ground = true;
}

// Hareket başlarken bakış yönüne en yakın çıkış (ileri +1, geri -1)
function chooseBase() {
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const cx = DX[ride.eb] - DX[ride.ea], cz = DZ[ride.eb] - DZ[ride.ea];
  return fx * cx + fz * cz >= 0 ? 1 : -1;
}

// Vagonu komşu hücreye geçirir. Geçemezse false (duvar, boşluk, başka vagon, yüklü değil).
function step(side, over, forward) {
  let y = ride.y;
  const nx = ride.x + DX[side], nz = ride.z + DZ[side];
  let nt = get(nx, y, nz);
  if (!isRail(nt)) {
    if (isRail(get(nx, y + 1, nz))) { y++; nt = get(nx, y, nz); }
    else if (isRail(get(nx, y - 1, nz))) { y--; nt = get(nx, y, nz); }
  }
  if (!isRail(nt) || isCart(nt) || !isLoaded(nx, nz)) return false;
  const entry = (side + 2) & 3;
  const o = SHAPE_OPEN[shapeOf(nx, y, nz, nt)];
  if (o[0] !== entry && o[1] !== entry) return false;
  const other = o[0] === entry ? o[1] : o[0];
  put(ride.x, ride.y, ride.z, axisOf(get(ride.x, ride.y, ride.z)) ? RAY_X : RAY);
  put(nx, y, nz, axisOf(nt) ? CART_X : CART_Z);
  ride.x = nx; ride.z = nz; ride.y = y;
  if (forward) { ride.ea = entry; ride.eb = other; ride.u = over; }
  else { ride.eb = entry; ride.ea = other; ride.u = 1 - over; }
  return true;
}

function advance(d) {
  ride.u += d;
  if (ride.u > 1) { if (!step(ride.eb, ride.u - 1, true)) ride.u = 1; }
  else if (ride.u < 0) { if (!step(ride.ea, -ride.u, false)) ride.u = 0; }
}

// Vagondan in: yanındaki destekli boş yere. Yer yoksa kasanın üstüne.
function dismount() {
  if (!ride) return;
  const s = freeSpotNear(ride.x, ride.y, ride.z);
  P.seatH = 0; setSneak(false);
  if (s) { P.x = s.x; P.y = s.y; P.z = s.z; }
  else P.y = ride.y + 0.5;
  P.vy = 0; P.fallY = P.y; P.ground = false;
  ride = null;
}

let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!ride) return;
  if (!G.room || isDead() || P.sneak || !isCart(get(ride.x, ride.y, ride.z))) return dismount();
  const f = -input.jy + (input.keys.KeyW ? 1 : 0) - (input.keys.KeyS ? 1 : 0);
  const mv = Math.abs(f) > 0.2;
  if (mv && !ride.moving) ride.base = chooseBase();
  ride.moving = mv;
  if (mv) advance((f > 0 ? ride.base : -ride.base) * SPEED * dt);
  seat();
})(last);
