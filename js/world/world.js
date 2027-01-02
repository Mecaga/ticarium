// DOSYA: js/world/world.js
import { N } from './idtable.js';
import { hash, atlas, FACE_TILES, T, initAtlas, tileOf } from './textures.js';
import { faceTexture, PNG_NAME, onBlockLoad } from './textures/blockmap.js';
import {
  BEDROCK, SAPLING, BIRCH_LOG, BIRCH_LEAF, WATER, GLASS, WATER_MAX, LAVA, LAVA_MAX, OBSIDIAN,
  COAL_ORE, IRON_ORE, GOLD_ORE, DIAMOND_ORE, FLOWER_MIN, TALL, CANVAS, isPlant, isCrop
} from './defs.js';
export * from './defs.js';
export { atlas, sideTile } from './textures.js';

import { genFlat } from './gen/flat.js';
import { genSky } from './gen/sky.js';
import { genNormal } from './gen/normal.js';

export const tgtOpts = { sneak: false };
export const BUILD = 23;
export const CW = 25, H = 128, YMIN = -128, YMAX = 128, YO = 128, HT = 256, SEA = 10, SNOW_H = 32;
export const cfg = { rd: 1, n: 24 };   // görüş mesafesi (blok): 16, 24, 32, 64, 128
export function setChunkSize(blocks) {
  cfg.n = blocks;
  cfg.rd = Math.min(4, Math.max(1, Math.floor(blocks / CW)));
  try { localStorage.setItem('bd_view', String(blocks)); } catch (e) {}
}
try { setChunkSize(+localStorage.getItem('bd_view') || 24); } catch (e) {}
export const view = { y0: -128, y1: 127, deep: false };   // main.js üst sınırı (y1) ve derinlik modu günceller

export const cull = { on: true, los: true };
try { const s = JSON.parse(localStorage.getItem('bd_cull') || 'null'); if (s) Object.assign(cull, s); } catch (e) {}
export function setCull(o) { Object.assign(cull, o); try { localStorage.setItem('bd_cull', JSON.stringify(cull)); } catch (e) {} }

const chunks = new Map();
const mods = new Map();
const urgent = new Set();
const ck = (cx, cz) => (cx + 4096) * 8192 + (cz + 4096);
let _seed = 1, _kind = 'normal', _sp = null, lcK = -1, lc = null;
let group = null, material, waterMat, lavaMat, glassMat, hl;

export function markAllDirty() {
  for (const c of chunks.values()) if (c.dirty === 0) c.dirty = 1;
}

export function chunkStats() {
  let dirty = 0, lod2 = 0;
  for (const c of chunks.values()) { if (c.dirty) dirty++; if (c.lod === 2) lod2++; }
  return { chunk: chunks.size, bekleyen: dirty, lod2, hedef: wantList.length };
}

const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _cullSp = new THREE.Sphere();
export function cullChunks(camera, py) {
  if (!cull.on) {
    for (const c of chunks.values()) for (const m of (c.ms || [])) m.visible = true;
    return;
  }
  camera.updateMatrixWorld();
  _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _fr.setFromProjectionMatrix(_pm);
  for (const c of chunks.values()) {
    const minY = view.deep ? YMIN : c.minY - YO;
    const maxY = Math.max(minY + 16, Math.ceil(c.top / (CW * CW)) - YO);
    const cy = Math.max(minY, Math.min(py, maxY));
    _cullSp.center.set(c.cx * CW + CW / 2, cy, c.cz * CW + CW / 2);
    _cullSp.radius = CW * 0.85 + (view.deep ? 30 : 12);
    const vis = _fr.intersectsSphere(_cullSp);
    for (const m of (c.ms || [])) m.visible = vis;
  }
}

function chunkAt(x, z) {
  const cx = Math.floor(x / CW), cz = Math.floor(z / CW), k = ck(cx, cz);
  if (k !== lcK) { lcK = k; lc = chunks.get(k) || null; }
  return lc;
}
export function surfAt(x, z) {
  const c = chunkAt(x, z);
  return c && c.surf ? c.surf[(z - c.cz * CW) * CW + (x - c.cx * CW)] : -999;
}
export const worldKind = () => _kind;
export const inBounds = (x, y, z) => y >= YMIN && y < YMAX;
export const isLoaded = (x, z) => !!chunkAt(x, z);
export const get = (x, y, z) => {
  if (y < YMIN || y >= YMAX) return 0;
  const c = chunkAt(x, z);
  return c ? c.b[((y + YO) * CW + (z - c.cz * CW)) * CW + (x - c.cx * CW)] : 0;
};
export const waterLvl = (x, y, z) => {
  if (y < YMIN || y >= YMAX) return 0;
  const c = chunkAt(x, z);
  return c ? c.l[((y + YO) * CW + (z - c.cz * CW)) * CW + (x - c.cx * CW)] : 0;
};
export const getRaw = (x, y, z) => {
  const t = get(x, y, z);
  return (t === WATER || t === LAVA) ? t + waterLvl(x, y, z) : t;
};
export const isWater = (x, y, z) => get(x, y, z) === WATER;
export const isLava = (x, y, z) => get(x, y, z) === LAVA;
export const BOXES = {};   // ince bloklar: id -> [x0,y0,z0,x1,y1,z1] (yatak, kapı)
export const BOXFN = {};   // yöne ya da komşuya bağlı şekiller: id -> (x, y, z, f) => [[x0,y0,z0,x1,y1,z1], ...]
// f = oyuncuya bakan yön (0 K, 1 D, 2 G, 3 B). Levha arkada, yani f'nin tersindeki kenarda.
const CV_PLATE = [[0, 0, 0.9, 1, 1, 1], [0, 0, 0, 0.1, 1, 1], [0, 0, 0, 1, 1, 0.1], [0.9, 0, 0, 1, 1, 1]];
BOXFN[CANVAS] = (x, y, z, f) => [CV_PLATE[f & 3]];
BOXES[CANVAS] = CV_PLATE[0];
export const MBOX = {};
for (let i = 0; i < 3; i++) {
  BOXES[N.KAR_1 + i] = [0, 0, 0, 1, 0.25 * (i + 1), 1];
  FACE_TILES[N.KAR_1 + i] = FACE_TILES[N.KAR];
}

export const solid = (x, y, z) => { const t = get(x, y, z); return t !== 0 && !BOXES[t] && !isPlant(t) && t !== WATER && t !== LAVA; };
export function boxesOf(t, x, y, z) {
  if (!t) return null;
  const fn = BOXFN[t];
  if (fn) return fn(x, y, z, faceAt(x, y, z));
  const b = BOXES[t];
  return b ? [b] : null;
}

export function pointHit(px, py, pz) {
  const x = Math.floor(px), y = Math.floor(py), z = Math.floor(pz);
  const bs = boxesOf(get(x, y, z), x, y, z);
  if (!bs) return false;
  const fx = px - x, fy = py - y, fz = pz - z;
  for (const b of bs) if (fx >= b[0] && fx <= b[3] && fy >= b[1] && fy <= b[4] && fz >= b[2] && fz <= b[5]) return true;
  return false;
}
const opaque = t => t !== 0 && !BOXES[t] && !isPlant(t) && t !== WATER && t !== LAVA && t !== GLASS;

const shutDoor = t => (t >= 240 && t <= 243) || (t >= 248 && t <= 251);
export const blocksSight = t => t !== 0 && t !== GLASS && t !== WATER && t !== LAVA && !isPlant(t) && (shutDoor(t) || !BOXES[t]);

export function sightClear(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const n = Math.ceil(Math.hypot(dx, dy, dz) / 0.12);
  for (let i = 1; i < n; i++) {
    const s = i / n;
    if (blocksSight(get(Math.floor(ax + dx * s), Math.floor(ay + dy * s), Math.floor(az + dz * s)))) return false;
  }
  return true;
}

export const wh = { fn: null };
export const variantHook = { fn: null };
export const wlHook = { fn: null };
export const ph = { fn: null };

function touch(c) { if (c.dirty === 0) { c.dirty = 2; urgent.add(ck(c.cx, c.cz)); } }
function markDirty(c, lx, lz) {
  touch(c);
  if (lx === 0) { const n = chunks.get(ck(c.cx - 1, c.cz)); if (n) touch(n); }
  if (lx === CW - 1) { const n = chunks.get(ck(c.cx + 1, c.cz)); if (n) touch(n); }
  if (lz === 0) { const n = chunks.get(ck(c.cx, c.cz - 1)); if (n) touch(n); }
  if (lz === CW - 1) { const n = chunks.get(ck(c.cx, c.cz + 1)); if (n) touch(n); }
}

export const set = (x, y, z, t) => {
  if (y < YMIN || y >= YMAX) return;
  const cx = Math.floor(x / CW), cz = Math.floor(z / CW), k = ck(cx, cz);
  const lx = x - cx * CW, lz = z - cz * CW, i = ((y + YO) * CW + lz) * CW + lx;
  let m = mods.get(k);
  if (!m) { m = new Map(); mods.set(k, m); }
  m.set(i, t);
  const c = chunks.get(k);
  if (!c) return;
  let tt = t & 255, fc = t >> 8, lv = 0;
  if (tt > WATER && tt <= WATER_MAX) { lv = tt - WATER; tt = WATER; }
  else if (tt >= LAVA && tt <= LAVA_MAX) { lv = tt - LAVA; tt = LAVA; }
  if (c.b[i] === tt && c.l[i] === lv && c.f[i] === fc) return;
  const old = c.b[i];
  c.b[i] = tt; c.l[i] = lv; c.f[i] = fc;
  if (c.cnt) { if (old) c.cnt[old]--; if (tt) c.cnt[tt]++; }
  if (tt && i >= c.top) c.top = i + 1;
  if (c.surf && tt && tt !== WATER && tt !== LAVA && y > c.surf[lz * CW + lx]) c.surf[lz * CW + lx] = y;
  markDirty(c, lx, lz);
  if (old && isPlant(old) && (tt === WATER || tt === LAVA) && ph.fn) ph.fn(x, y, z, old);
  if (wh.fn) wh.fn(x, y, z);
};

export function eachBlock(ids, fn) {
  const m = new Uint8Array(256), idl = [];
  for (const i of ids) { m[i] = 1; idl.push(i); }
  for (const c of chunks.values()) {
    const cnt = c.cnt;
    if (cnt) { let any = false; for (const i of idl) if (cnt[i] > 0) { any = true; break; } if (!any) continue; }
    const b = c.b;
    for (let i = 0; i < c.top; i++) {
      if (m[b[i]]) fn(c.cx * CW + (i % CW), Math.floor(i / (CW * CW)) - YO, c.cz * CW + (Math.floor(i / CW) % CW), b[i]);
    }
  }
}

function vn(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function heightAt(x, z) {
  const f = 0.6 * vn(x / 38, z / 38, _seed) + 0.3 * vn(x / 17, z / 17, _seed + 1) + 0.1 * vn(x / 7, z / 7, _seed + 2);
  const g = Math.max(0, Math.min(1, 0.5 + (f - 0.5) * 1.7));
  return Math.max(3, Math.min(YMAX - 9, Math.floor(3 + g * 36)));
}

function oreAt(x, y, z) {
  const d = y + YO, cx = x >> 1, cy = d >> 1, cz = z >> 1;
  const r = (a, b, s) => hash(cx * a + cy * b, cz * 7 + 1, _seed + s);
  const p = s => hash(x * 3 + d, z * 11 + s, _seed + s) < 0.8;
  if (y <= -60 && r(7, 5, 31) < 0.012 && p(35)) return DIAMOND_ORE;
  if (y <= -10 && r(5, 3, 32) < 0.03 && p(36)) return GOLD_ORE;
  if (y <= 50 && r(3, 5, 33) < 0.06 && p(37)) return IRON_ORE;
  if (r(11, 1, 34) < 0.11 && p(38)) return COAL_ORE;
  return 0;
}

export function treeCells(x, y, z, birch) {
  const th = birch ? 5 : 4, log = birch ? BIRCH_LOG : N.ODUN, leaf = birch ? BIRCH_LEAF : N.YAPRAK;
  const trunk = [], leaves = [];
  for (let i = 0; i < th; i++) trunk.push([x, y + i, z, log]);
  const top = y + th - 1;
  for (let L = top - 1; L <= top + 1; L++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const m = Math.abs(dx) + Math.abs(dz);
    if (m > 3 || (L === top + 1 && m > 1)) continue;
    if (dx === 0 && dz === 0 && L <= top) continue;
    leaves.push([x + dx, L, z + dz, leaf]);
  }
  return { trunk, leaves };
}
function treeAt(x, z) {
  if (hash(x, z, _seed + 7) > 0.012) return 0;
  const h = heightAt(x, z);
  if (h <= SEA || h >= SNOW_H) return 0;
  return hash(x, z, _seed + 8) < 0.3 ? 2 : 1;
}
function flowerAt(x, z) {
  const px = Math.floor(x / 10), pz = Math.floor(z / 10);
  if (hash(px, pz, _seed + 9) > 0.3) return 0;
  const n = 2 + Math.floor(hash(px, pz, _seed + 12) * 3);
  const kind = FLOWER_MIN + Math.floor(hash(px, pz, _seed + 11) * 7);
  for (let i = 0; i < n; i++) {
    const fx = px * 10 + 1 + Math.floor(hash(px * 7 + i, pz, _seed + 13) * 8);
    const fz = pz * 10 + 1 + Math.floor(hash(px, pz * 7 + i, _seed + 14) * 8);
    if (fx === x && fz === z) return kind;
  }
  return 0;
}
function grassAt(x, z) {
  return hash(x >> 1, z >> 1, _seed + 21) < 0.22 && hash(x, z, _seed + 22) < 0.5;
}
function ruinAt(rx, rz) {
  if (hash(rx, rz, _seed + 12) > 0.22) return null;
  const x = rx * 48 + 6 + Math.floor(hash(rx, rz, _seed + 13) * 36), z = rz * 48 + 6 + Math.floor(hash(rx, rz, _seed + 14) * 36);
  const hc = heightAt(x, z);
  return (hc < SEA + 2 || hc >= SNOW_H) ? null : { x, z, hc };
}
function ruinCells(r, put) {
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(r.x + dx, r.hc, r.z + dz, N.TUGLA);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== 2 || (dx === 0 && dz === 2)) continue;
    const x = r.x + dx, z = r.z + dz, hs = heightAt(x, z);
    const top = r.hc + 2 + (hash(x, z, _seed + 15) < 0.5 ? 1 : 0);
    for (let y = hs + 1; y <= top; y++) {
      if (hash(x + y * 3, z, _seed + 16) < 0.12) continue;
      const win = y === r.hc + 2 && (dx === 0 || dz === 0) && hash(x, z + y, _seed + 19) < 0.6;
      put(x, y, z, win ? N.CAM : N.TUGLA);
    }
  }
}
const SKY_CUBES = [[-3, -3], [0, -3], [-3, 0]];
export function skyTops() {
  const a = [];
  for (const [ox, oz] of SKY_CUBES) for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) a.push([ox + dx, 12, oz + dz]);
  return a;
}

export function surfaceY(x, z) {
  for (let y = YMAX - 1; y >= YMIN; y--) {
    const t = get(x, y, z);
    if (t && !isPlant(t) && t !== WATER && t !== LAVA) return y;
  }
  return -1;
}

export function spawnPos() {
  if (_sp) return _sp;
  if (_kind === 'flat') return (_sp = { x: 0.5, y: 3.05, z: 0.5 });
  if (_kind === 'sky') return (_sp = { x: 1.5, y: 13.05, z: -1.5 });
  for (let r = 0; r < 200 && !_sp; r++) {
    for (let dx = -r; dx <= r && !_sp; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const h = heightAt(dx, dz);
      if (h >= SEA + 2 && h < SNOW_H) { _sp = { x: dx + 0.5, y: h + 2, z: dz + 0.5 }; break; }
    }
  }
  return _sp || { x: 0.5, y: 20, z: 0.5 };
}

export function planTree(x, y, z, birch) {
  const { trunk, leaves } = treeCells(x, y, z, birch);
  const out = [];
  for (const [tx, ty, tz, t] of trunk) {
    if (ty >= YMAX) return null;
    const c = get(tx, ty, tz);
    if (c !== 0 && !isPlant(c) && c !== N.YAPRAK && c !== BIRCH_LEAF) return null;
    out.push({ x: tx, y: ty, z: tz, t });
  }
  for (const [lx, ly, lz, t] of leaves) if (ly < YMAX && get(lx, ly, lz) === 0) out.push({ x: lx, y: ly, z: lz, t });
  return out;
}

export function losBlocked(ex, ey, ez, dx, dy, dz, t) {
  for (let s = 0.3; s < t; s += 0.25) {
    if (solid(Math.floor(ex + dx * s), Math.floor(ey + dy * s), Math.floor(ez + dz * s))) return true;
  }
  return false;
}

function newChunk(cx, cz) {
  return { cx, cz, b: new Uint8Array(CW * HT * CW), l: new Uint8Array(CW * HT * CW), f: new Uint8Array(CW * HT * CW), surf: null, dirty: 1, lod: 0, cnt: null, ms: null, top: 0, minY: 0, mt: null, mw: null, ml: null, mg: null };
}

function genChunk(c) {
  const b = c.b, x0 = c.cx * CW, z0 = c.cz * CW;
  const put = (x, y, z, t) => {
    const lx = x - x0, lz = z - z0;
    if (y < YMIN || y >= YMAX || lx < 0 || lz < 0 || lx >= CW || lz >= CW) return;
    b[((y + YO) * CW + lz) * CW + lx] = t;
  };
  const at = (x, y, z) => {
    const lx = x - x0, lz = z - z0;
    if (y < YMIN || y >= YMAX || lx < 0 || lz < 0 || lx >= CW || lz >= CW) return -1;
    return b[((y + YO) * CW + lz) * CW + lx];
  };
  const trees = list => {
    for (const tr of list) for (const l of tr.leaves) if (at(l[0], l[1], l[2]) === 0) put(l[0], l[1], l[2], l[3]);
    for (const tr of list) for (const t of tr.trunk) put(t[0], t[1], t[2], t[3]);
  };

  const X = {
    b, put, at, trees, x0, z0, CW, H, YMIN, YMAX, YO, HT, SEA, SNOW_H, seed: _seed, heightAt, oreAt, ruinAt, ruinCells,
    treeAt, treeCells, flowerAt, grassAt, SKY_CUBES
  };
  if (_kind === 'sky') genSky(c, X);
  else if (_kind === 'flat') genFlat(c, X);
  else genNormal(c, X);

  const flows = [];
  const m = mods.get(ck(c.cx, c.cz));
  if (m) {
    m.forEach((raw, i) => {
      let tt = raw & 255, lv = 0;
      const fc = raw >> 8;
      if (tt > WATER && tt <= WATER_MAX) { lv = tt - WATER; tt = WATER; }
      else if (tt >= LAVA && tt <= LAVA_MAX) { lv = tt - LAVA; tt = LAVA; }
      b[i] = tt; c.l[i] = lv; c.f[i] = fc;
      if (lv > 0) flows.push(i);
    });
  }
  const base = (y, lx, lz) => ((y + YO) * CW + lz) * CW + lx;
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) for (let y = YMIN + 20; y < SEA - 2; y++) {
    const i = base(y, lx, lz);
    if (b[i] === WATER && c.l[i] === 0 && y > YMIN && b[base(y - 1, lx, lz)] === 0) flows.push(i);
  }
  let top = b.length; while (top > 0 && !b[top - 1]) top--;
  c.top = top;

  const cnt = new Uint32Array(256);
  for (let i = 0; i < top; i++) if (b[i]) cnt[b[i]]++;
  c.cnt = cnt;

  const surf = new Int16Array(CW * CW);
  let minY = HT, caveMin = HT;
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    let seenSurface = false, s = YMIN;
    for (let yi = HT - 1; yi >= 0; yi--) {
      const t = b[(yi * CW + lz) * CW + lx];
      if (!seenSurface) {
        if (t && t !== WATER && t !== LAVA) {
          seenSurface = true;
          s = yi - YO;
          minY = Math.min(minY, Math.max(0, yi - 14));
        }
      } else if (!t && yi > 2 && yi >= minY - 40) {
        caveMin = Math.min(caveMin, Math.max(0, yi - 2));
      }
    }
    surf[lz * CW + lx] = s;
  }
  c.surf = surf;
  c.minY = minY === HT ? 0 : Math.min(minY, caveMin === HT ? minY : caveMin);
  return flows;
}

function disposeChunk(c) {
  for (const f of ['mt', 'mw', 'ml', 'mg']) {
    if (c[f]) { if (group) group.remove(c[f]); c[f].geometry.dispose(); c[f] = null; }
  }
  for (const k of Object.keys(c)) {
    if (k.startsWith('p_') && c[k]) {
      if (group) group.remove(c[k]);
      c[k].geometry.dispose();
      c[k] = null;
    }
  }
  c.ms = null;
}

export function generate(seed = 1, kind = 'normal') {
  for (const c of chunks.values()) disposeChunk(c);
  chunks.clear(); mods.clear(); urgent.clear();
  lcK = -1; lc = null;
  _seed = (seed | 0) || 1;
  _kind = (kind === 'flat' || kind === 'sky') ? kind : 'normal';
  _sp = null;
}

export function eachFlow(fn) {
  for (const c of chunks.values()) {
    for (let i = 0; i < c.top; i++) {
      if ((c.b[i] === WATER || c.b[i] === LAVA) && c.l[i] > 0) {
        fn(c.cx * CW + (i % CW), Math.floor(i / (CW * CW)) - YO, c.cz * CW + (Math.floor(i / CW) % CW));
      }
    }
  }
}

let wantKey = '', wantList = [], _skip = 0;
export function updateChunks(px, pz, budgetMs = 4, yaw = 0) {
  if (!group) return 0;
  const cx0 = Math.floor(px / CW), cz0 = Math.floor(pz / CW), t0 = performance.now();
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const key = cx0 + ',' + cz0 + ',' + Math.round(yaw * 2) + ',' + cfg.n;
  if (key !== wantKey) {
    wantKey = key; wantList = [];
    const R = cfg.rd;
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      if (dx * dx + dz * dz > (R + 0.4) * (R + 0.4)) continue;
      const d2 = dx * dx + dz * dz;
      wantList.push([cx0 + dx, cz0 + dz, d2 * 4 - ((dx * fx + dz * fz) / (Math.sqrt(d2) || 1)) * 0.5]);
    }
    wantList.sort((a, b) => a[2] - b[2]);
  }
  let did = 0;
  for (const [cx, cz] of wantList) {
    if (did >= 1 || (did && performance.now() - t0 > budgetMs)) break;
    const k = ck(cx, cz);
    let c = chunks.get(k);
    const d2c = (cx - cx0) ** 2 + (cz - cz0) ** 2;
    const wantLod = d2c > 8 ? 2 : d2c > 2 ? 1 : 0;
    if (c && c.dirty === 0 && c.lod !== wantLod && !did) c.dirty = 1;
    if (!c) {
      c = newChunk(cx, cz);
      const flows = genChunk(c);
      chunks.set(k, c); lcK = -1;
      for (const [ax, az] of D4) { const n = chunks.get(ck(cx + ax, cz + az)); if (n) touch(n); }
      if (wh.fn) for (const i of flows) wh.fn(cx * CW + (i % CW), Math.floor(i / (CW * CW)) - YO, cz * CW + (Math.floor(i / CW) % CW));
      did++;
      break;
    } else if (c.dirty === 1) {
      if ((cx - cx0) ** 2 + (cz - cz0) ** 2 > 4 && (++_skip + (performance.now() | 0)) % 2) continue;
      c.lod = wantLod;
      buildChunk(c); did++; break;
    }
  }
  if (!did) {
    const R2 = cfg.rd + 1;
    for (const [k, c] of chunks) {
      if (Math.abs(c.cx - cx0) > R2 || Math.abs(c.cz - cz0) > R2) {
        disposeChunk(c); chunks.delete(k); urgent.delete(k); lcK = -1;
      }
    }
  }
  return did;
}

export function chunksReady(px, pz) {
  const cx0 = Math.floor(px / CW), cz0 = Math.floor(pz / CW);
  const c = chunks.get(ck(cx0, cz0));
  return !!c && c.dirty !== 1;
}

export function chunksAround(px, pz, r) {
  const cx0 = Math.floor(px / CW), cz0 = Math.floor(pz / CW);
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    const c = chunks.get(ck(cx0 + dx, cz0 + dz));
    if (!c || c.dirty === 1) return false;
  }
  return true;
}

let refreshQueued = false;
export function refreshAllChunks() {
  if (refreshQueued) return;
  refreshQueued = true;
  setTimeout(() => {
    refreshQueued = false;
    for (const [k, c] of chunks) if (c.dirty === 0) { c.dirty = 2; urgent.add(k); }
  }, 300);
}
onBlockLoad(k => { if (!k.endsWith('/icon')) refreshAllChunks(); });

const AOV = [0.5, 0.68, 0.84, 1.0];
const ORD_P = [[0, 0], [1, 0], [1, 1], [0, 1]];
const ORD_N = [[0, 0], [0, 1], [1, 1], [1, 0]];
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const occ = (x, y, z) => opaque(get(x, y, z)) ? 1 : 0;

let worldLight = 1;
const pngMats = new Map();
function pngMat(name, face) {
  const key = name + '/' + face;
  if (pngMats.has(key)) return pngMats.get(key);
  const tex = faceTexture(name, face);
  if (!tex) return null;
  const m = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  m.color.setScalar(worldLight);
  pngMats.set(key, m);
  return m;
}

export function setWorldLight(v) {
  worldLight = v;
  if (material) material.color.setScalar(v);
  if (waterMat) waterMat.color.setScalar(v);
  if (glassMat) glassMat.color.setRGB(0.81 * v, 0.92 * v, 0.95 * v);
  for (const m of pngMats.values()) m.color.setScalar(v);
  if (wlHook.fn) wlHook.fn(v);
}

export function initRender(scene) {
  initAtlas();
  material = new THREE.MeshBasicMaterial({ map: atlas.tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  waterMat = new THREE.MeshBasicMaterial({
    map: atlas.tex, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide
  });
  lavaMat = new THREE.MeshBasicMaterial({ map: atlas.tex, vertexColors: true, side: THREE.DoubleSide });
  glassMat = new THREE.MeshBasicMaterial({
    color: 0xcfeaf3, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide
  });
  group = new THREE.Group();
  scene.add(group);
  hl = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)),
    new THREE.LineBasicMaterial({ color: 0x000000 })
  );
  hl.visible = false;
  scene.add(hl);
}

function putMesh(c, f, pos, uv, col, ind, mat, order) {
  if (!ind.length) {
    if (c[f]) { group.remove(c[f]); c[f].geometry.dispose(); c[f] = null; }
    return;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ind);
  g.computeBoundingSphere();
  if (c[f]) { c[f].geometry.dispose(); c[f].geometry = g; }
  else {
    const mesh = new THREE.Mesh(g, mat);
    if (order) mesh.renderOrder = order;
    group.add(mesh);
    c[f] = mesh;
  }
}

function fluidH(x, y, z, t) {
  if (get(x, y + 1, z) === t) return 1;
  const l = waterLvl(x, y, z);
  if (l === 0) return 0.88;
  return t === WATER ? Math.max(0.16, 0.86 - l * 0.13) : Math.max(0.25, 0.84 - l * 0.2);
}

const sink = () => ({ pos: [], uv: [], col: [], ind: [], n: 0 });

function pushPngQ(s, pts, brs, uvs, flipInd) {
  for (let k = 0; k < 4; k++) {
    s.pos.push(pts[k][0], pts[k][1], pts[k][2]);
    const br = Math.min(1, brs[k]);
    s.col.push(br, br, br);
    s.uv.push(uvs[k][0], uvs[k][1]);
  }
  if (!flipInd) s.ind.push(s.n, s.n + 1, s.n + 2, s.n, s.n + 2, s.n + 3);
  else s.ind.push(s.n + 1, s.n + 2, s.n + 3, s.n + 1, s.n + 3, s.n);
  s.n += 4;
}

// 1'den yüksek parçalar (çit direği) resme sığacak şekilde kaydırılır
const vr = (a, b) => (b > 1 ? [Math.max(0, 1 - (b - a)), 1] : [a, b]);
function boxPng(sinkFor, name, b, x, y, z) {
  if (!pngMat(name, 'side')) return false;
  const topN = pngMat(name, 'top') ? 'top' : 'side', botN = pngMat(name, 'bottom') ? 'bottom' : 'side';
  const [x0, y0, z0, x1, y1, z1] = b;
  const X0 = x + x0, Y0 = y + y0, Z0 = z + z0, X1 = x + x1, Y1 = y + y1, Z1 = z + z1;
  const [v0, v1] = vr(y0, y1);
  const q = (f, p, sh, u) => pushPngQ(sinkFor(name + '/' + f), p, [sh, sh, sh, sh], u, false);
  const flat = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ux = [[x0, v0], [x1, v0], [x1, v1], [x0, v1]];
  const uz = [[z0, v0], [z1, v0], [z1, v1], [z0, v1]];
  q(topN, [[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], 1, flat);
  if (!opaque(get(x, y - 1, z))) q(botN, [[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]], 0.55, flat);
  q('side', [[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0]], 0.68, ux);
  q('side', [[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], 0.68, ux);
  q('side', [[X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0]], 0.82, uz);
  q('side', [[X1, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X1, Y1, Z0]], 0.82, uz);
  return true;
}

function pushQ(s, tile, p, sh) {
  for (let k = 0; k < 4; k++) {
    s.pos.push(p[k][0], p[k][1], p[k][2]);
    s.col.push(sh, sh, sh);
    s.uv.push((tile + 0.02 + (k === 1 || k === 2 ? 0.96 : 0)) / T, 0.02 + (k >= 2 ? 0.96 : 0));
  }
  s.ind.push(s.n, s.n + 1, s.n + 2, s.n, s.n + 2, s.n + 3);
  s.n += 4;
}

function boxMesh(mq, ft, b, x, y, z) {
  const X0 = x + b[0], Y0 = y + b[1], Z0 = z + b[2], X1 = x + b[3], Y1 = y + b[4], Z1 = z + b[5];
  mq(ft[0], [[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], 1);
  mq(ft[2], [[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]], 0.55);
  mq(ft[1], [[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0]], 0.68);
  mq(ft[1], [[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], 0.68);
  mq(ft[1], [[X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0]], 0.82);
  mq(ft[1], [[X1, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X1, Y1, Z0]], 0.82);
}

function buildFar(c) {
  const mt = sink(), mw = sink(), ST = 2, NC = Math.ceil(CW / ST);
  const x0 = c.cx * CW, z0 = c.cz * CW;
  const idx = (y, lx, lz) => ((y + YO) * CW + lz) * CW + lx;
  const WT = FACE_TILES[WATER] ? FACE_TILES[WATER][0] : 0;
  const H2 = new Int16Array(NC * NC), T2 = new Uint8Array(NC * NC), W2 = new Int16Array(NC * NC).fill(-999);
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) {
    const lx = Math.min(CW - 1, i * ST), lz = Math.min(CW - 1, j * ST);
    let y = c.surf[lz * CW + lx], t = y > YMIN ? c.b[idx(y, lx, lz)] : 0;
    if (t && isPlant(t) && y > YMIN) { y--; t = c.b[idx(y, lx, lz)]; }
    H2[j * NC + i] = y; T2[j * NC + i] = t;
    for (let yy = y + 1; yy <= SEA + 1 && yy < YMAX; yy++) if (c.b[idx(yy, lx, lz)] === WATER) W2[j * NC + i] = yy;
  }
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) {
    const k = j * NC + i, y = H2[k], t = T2[k], ft = t ? FACE_TILES[t] : null;
    if (!ft) continue;
    const xa = x0 + i * ST, xb = Math.min(x0 + CW, xa + ST), za = z0 + j * ST, zb = Math.min(z0 + CW, za + ST);
    pushQ(mt, ft[0], [[xa, y + 1, za], [xb, y + 1, za], [xb, y + 1, zb], [xa, y + 1, zb]], 1);
    const E = i + 1 < NC ? k + 1 : -1, S = j + 1 < NC ? k + NC : -1;
    const hE = E >= 0 ? H2[E] : y - 6, hS = S >= 0 ? H2[S] : y - 6;
    const ftE = E >= 0 && T2[E] ? FACE_TILES[T2[E]] : null;
    const ftS = S >= 0 && T2[S] ? FACE_TILES[T2[S]] : null;
    if (hE < y) pushQ(mt, ft[1], [[xb, hE + 1, za], [xb, hE + 1, zb], [xb, y + 1, zb], [xb, y + 1, za]], 0.8);
    else if (hE > y && ftE) pushQ(mt, ftE[1], [[xb, y + 1, za], [xb, y + 1, zb], [xb, hE + 1, zb], [xb, hE + 1, za]], 0.8);
    if (hS < y) pushQ(mt, ft[1], [[xa, hS + 1, zb], [xb, hS + 1, zb], [xb, y + 1, zb], [xa, y + 1, zb]], 0.7);
    else if (hS > y && ftS) pushQ(mt, ftS[1], [[xa, y + 1, zb], [xb, y + 1, zb], [xb, hS + 1, zb], [xa, hS + 1, zb]], 0.7);
    if (i === 0) pushQ(mt, ft[1], [[xa, y - 5, za], [xa, y - 5, zb], [xa, y + 1, zb], [xa, y + 1, za]], 0.8);   // chunk kenarı: çatlak kapatma
    if (j === 0) pushQ(mt, ft[1], [[xa, y - 5, za], [xb, y - 5, za], [xb, y + 1, za], [xa, y + 1, za]], 0.7);
    if (W2[k] > -999) pushQ(mw, WT, [[xa, W2[k] + 0.88, za], [xb, W2[k] + 0.88, za], [xb, W2[k] + 0.88, zb], [xa, W2[k] + 0.88, zb]], 1);
  }
  c.dirty = 0;
  putMesh(c, 'mt', mt.pos, mt.uv, mt.col, mt.ind, material, 0);
  putMesh(c, 'mw', mw.pos, mw.uv, mw.col, mw.ind, waterMat, 2);
  putMesh(c, 'ml', [], [], [], [], lavaMat, 1);
  putMesh(c, 'mg', [], [], [], [], glassMat, 3);
  for (const k of Object.keys(c)) if (k.startsWith('p_') && c[k]) { group.remove(c[k]); c[k].geometry.dispose(); c[k] = null; }
  c.ms = [];
  for (const k of ['mt', 'mw']) if (c[k]) c.ms.push(c[k]);
}

function buildChunk(c) {
  if (c.lod === 2 && c.surf) return buildFar(c);
  const pos = [], uv = [], col = [], ind = [];
  const wS = sink(), lS = sink(), gS = sink();
  const pngS = new Map();
  const sinkFor = key => pngS.get(key) || (pngS.set(key, sink()), pngS.get(key));
  const maxPng = c.lod ? 0 : 3;   // yakın chunk'ta en fazla 3 PNG mesh, uzakta 0
  let vc = 0;
  const WT = FACE_TILES[WATER] ? FACE_TILES[WATER][0] : 0;
  const LT = FACE_TILES[LAVA] ? FACE_TILES[LAVA][0] : 0;
  const GE = tileOf('glassEdge');
  const mq = (tile, p, sh) => {
    for (let k = 0; k < 4; k++) {
      pos.push(p[k][0], p[k][1], p[k][2]);
      col.push(sh, sh, sh);
      uv.push((tile + 0.02 + (k === 1 || k === 2 ? 0.96 : 0)) / T, 0.02 + (k >= 2 ? 0.96 : 0));
    }
    ind.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
    vc += 4;
  };
  const GW = 0.07, EPS = 0.004;
  const glass = (x, y, z) => {
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const n = [x, y, z]; n[a] += s;
      const nt = get(n[0], n[1], n[2]);
      if (nt === GLASS || opaque(nt)) continue;
      const u = (a + 1) % 3, v = (a + 2) % 3;
      const sh = a === 1 ? (s > 0 ? 1 : 0.55) : a === 0 ? 0.82 : 0.68;
      const pts = (u0, u1, v0, v1, off) => {
        const out = [];
        for (const [fu, fv] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) {
          const p = [x, y, z];
          p[a] += (s > 0 ? 1 : 0) + s * off;
          p[u] += fu; p[v] += fv;
          out.push(p);
        }
        return out;
      };
      pushQ(gS, GE, pts(0, 1, 0, 1, 0), 1);
      for (const e of [u, v]) for (let d = -1; d <= 1; d += 2) {
        const A = [x, y, z]; A[e] += d;
        const B = [A[0], A[1], A[2]]; B[a] += s;
        const at = get(A[0], A[1], A[2]), bt = get(B[0], B[1], B[2]);
        if (at === GLASS && !(bt === GLASS || opaque(bt))) continue;
        const lo = d < 0 ? 0 : 1 - GW, hi = d < 0 ? GW : 1;
        if (e === u) mq(GE, pts(lo, hi, 0, 1, EPS), sh);
        else mq(GE, pts(0, 1, lo, hi, EPS), sh);
      }
    }
  };
  const x0 = c.cx * CW, z0 = c.cz * CW;
  const lowBand = view.deep ? 0 : c.minY;
  const yLo = Math.max(0, lowBand, cull.los ? view.y0 + YO - 1 : 0);
  const yHi = Math.min(Math.ceil(c.top / (CW * CW)), view.y1 + YO + 2);
  for (let yi = yLo; yi < yHi; yi++) for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const y = yi - YO;
    if (!view.deep && c.surf && y < c.surf[lz * CW + lx] - 12) continue;
    if (c.lod && c.surf && y < c.surf[lz * CW + lx] - 1) continue; // uzakta yüzeyin altı çizilmez
    const raw = c.b[(yi * CW + lz) * CW + lx];
    if (!raw) continue;
    const x = x0 + lx, z = z0 + lz;
    const t = variantHook.fn ? variantHook.fn(raw, x, y, z) : raw;
    if (c.lod && isPlant(t)) continue;                            // uzakta çimen ve çiçek çizilmez

    if (t === WATER || t === LAVA) {
      const S = t === WATER ? wS : lS, tile = t === WATER ? WT : LT;
      const h = fluidH(x, y, z, t);
      const up = get(x, y + 1, z);
      if (up !== t && !opaque(up)) pushQ(S, tile, [[x, y + h, z], [x + 1, y + h, z], [x + 1, y + h, z + 1], [x, y + h, z + 1]], 1);
      for (const [dx, dz] of D4) {
        const nx = x + dx, nz = z + dz, nt = get(nx, y, nz);
        if (opaque(nt)) continue;
        let y0 = y;
        if (nt === t) {
          const hn = fluidH(nx, y, nz, t);
          if (hn >= h - 0.001) continue;
          y0 = y + hn;
        }
        const y1 = y + h;
        if (dx) { const xx = dx > 0 ? x + 1 : x; pushQ(S, tile, [[xx, y0, z], [xx, y0, z + 1], [xx, y1, z + 1], [xx, y1, z]], 0.86); }
        else { const zz = dz > 0 ? z + 1 : z; pushQ(S, tile, [[x, y0, zz], [x + 1, y0, zz], [x + 1, y1, zz], [x, y1, zz]], 0.74); }
      }
      continue;
    }

    if (t === GLASS) { glass(x, y, z); continue; }

    const bfn = BOXFN[t];
    if (bfn) {
      const fv = c.f[(yi * CW + lz) * CW + lx], bn = PNG_NAME[t];
      for (const bb of bfn(x, y, z, fv)) {
        if (!(bn && boxPng(sinkFor, bn, bb, x, y, z))) boxMesh(mq, FACE_TILES[t], bb, x, y, z);
      }
      continue;
    }

    const mbx = MBOX[t];
    if (mbx) { const fy = c.f[(yi * CW + lz) * CW + lx]; for (const [bb, ftm] of mbx(x, y, z, fy)) boxMesh(mq, ftm, bb, x, y, z); continue; }

    if (BOXES[t] && FACE_TILES[t]) {
      const bn = PNG_NAME[t];
      if (!(bn && boxPng(sinkFor, bn, BOXES[t], x, y, z))) boxMesh(mq, FACE_TILES[t], BOXES[t], x, y, z);
      continue;
    }

    const ft = FACE_TILES[t];
    if (!ft) continue;

    if (isPlant(t)) {
      const tile = ft[1];
      const quads = [[x, z, x + 1, z + 1], [x + 1, z, x, z + 1]];
      for (const q of quads) {
        pos.push(q[0], y, q[1], q[2], y, q[3], q[2], y + 1, q[3], q[0], y + 1, q[1]);
        for (let k = 0; k < 4; k++) col.push(0.95, 0.95, 0.95);
        uv.push((tile + 0.02) / T, 0.02, (tile + 0.98) / T, 0.02, (tile + 0.98) / T, 0.98, (tile + 0.02) / T, 0.98);
        ind.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
        vc += 4;
      }
      continue;
    }

    const pn = PNG_NAME[t];
    const fcur = c.f[(yi * CW + lz) * CW + lx];

    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const b = [x, y, z]; b[a] += s;
      if (opaque(get(b[0], b[1], b[2]))) continue;
      const tile = a === 1 ? (s > 0 ? ft[0] : ft[2]) : ft[1];
      const shade = a === 1 ? (s > 0 ? 1 : 0.55) : a === 0 ? 0.82 : 0.68;
      const u = (a + 1) % 3, v = (a + 2) % 3;
      const order = s > 0 ? ORD_P : ORD_N;
      const aoS = [];
      const qPts = [], qBrs = [], qUvs = [];

      const pface = a === 1 ? (s > 0 ? 'top' : 'bottom') : (isFront(t, fcur, a, s) ? 'front' : 'side');
      const pkey = pn ? (pn + '/' + pface) : null;
      const pm = pkey ? pngMat(pn, pface) : null;
      const S2 = pm && (pngS.has(pkey) || pngS.size < maxPng)
        ? (pngS.get(pkey) || (pngS.set(pkey, sink()), pngS.get(pkey)))
        : null;

      for (let k = 0; k < 4; k++) {
        const cu = order[k][0], cv = order[k][1];
        const p = [x, y, z];
        if (s > 0) p[a] += 1;
        p[u] += cu; p[v] += cv;
        const du = cu ? 1 : -1, dv = cv ? 1 : -1;
        const q1 = [b[0], b[1], b[2]]; q1[u] += du;
        const q2 = [b[0], b[1], b[2]]; q2[v] += dv;
        const q3 = [b[0], b[1], b[2]]; q3[u] += du; q3[v] += dv;
        const s1 = occ(q1[0], q1[1], q1[2]), s2 = occ(q2[0], q2[1], q2[2]), s3 = occ(q3[0], q3[1], q3[2]);
        const ao = (s1 && s2) ? 0 : 3 - (s1 + s2 + s3);
        aoS.push(ao);
        const tu = a === 0 ? cv : cu, tv = a === 0 ? cu : cv;

        if (S2) {
          qPts.push(p);
          qBrs.push(AOV[ao] * shade);
          qUvs.push([tu, tv]);
        } else {
          const br = AOV[ao] * shade;
          pos.push(p[0], p[1], p[2]);
          col.push(br, br, br);
          uv.push((tile + 0.02 + tu * 0.96) / T, 0.02 + tv * 0.96);
        }
      }

      const flipInd = !(aoS[0] + aoS[2] >= aoS[1] + aoS[3]);
      if (S2) {
        pushPngQ(S2, qPts, qBrs, qUvs, flipInd);
      } else {
        if (!flipInd) ind.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
        else ind.push(vc + 1, vc + 2, vc + 3, vc + 1, vc + 3, vc);
        vc += 4;
      }
    }
  }
  putMesh(c, 'mt', pos, uv, col, ind, material, 0);
  putMesh(c, 'ml', lS.pos, lS.uv, lS.col, lS.ind, lavaMat, 1);
  putMesh(c, 'mw', wS.pos, wS.uv, wS.col, wS.ind, waterMat, 2);
  putMesh(c, 'mg', gS.pos, gS.uv, gS.col, gS.ind, glassMat, 3);
  for (const [key, s] of pngS) {
    const m = pngMat(...key.split('/'));
    putMesh(c, 'p_' + key, s.pos, s.uv, s.col, s.ind, m, 0);
  }
  for (const k of Object.keys(c)) {
    if (k.startsWith('p_') && c[k] && !pngS.has(k.slice(2))) {
      group.remove(c[k]); c[k].geometry.dispose(); c[k] = null;
    }
  }
  const ms = [];
  for (const k of Object.keys(c)) {
    if ((k === 'mt' || k === 'ml' || k === 'mw' || k === 'mg' || k.startsWith('p_')) && c[k]) ms.push(c[k]);
  }
  c.ms = ms;
  c.dirty = 0;
}

export function rebuild(max = 2) {
  if (!group || !urgent.size) return;
  let n = 0;
  for (const k of urgent) {
    urgent.delete(k);
    const c = chunks.get(k);
    if (c && c.dirty === 2) { buildChunk(c); if (++n >= max) break; }
  }
}

export let target = null, prev = null, wtarget = null, stgt = null;

export function updateTarget(camera) {
  if (!camera || !FACE_TILES) return;
  const d = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
  facX = -d.x; facZ = -d.z;
  const o = camera.position;
  let lx = -1e9, ly = -1e9, lz = -1e9;
  target = prev = wtarget = stgt = null;
  for (let s = 0; s < 6; s += 0.04) {
    const px = o.x + d.x * s, py = o.y + d.y * s, pz = o.z + d.z * s;
    const x = Math.floor(px), y = Math.floor(py), z = Math.floor(pz);
    const t = get(x, y, z), same = x === lx && y === ly && z === lz;
    let hit = false;
    if (t === WATER || t === LAVA) {
      if (!same && !wtarget && waterLvl(x, y, z) === 0) wtarget = [x, y, z];
    } else if (t) {
      if (isPlant(t)) {
        if (!target && (tgtOpts.sneak || !isCrop(t))) { target = [x, y, z]; prev = lx === -1e9 ? null : [lx, ly, lz]; }
      } else if (BOXES[t]) hit = pointHit(px, py, pz);
      else hit = true;
    }
    if (hit) {
      if (!target) { target = [x, y, z]; prev = lx === -1e9 ? null : [lx, ly, lz]; }
      stgt = [x, y, z];
      if (stgt && !prev) prev = null;
      break;
    }
    const boxed = !!t && t !== WATER && t !== LAVA && !isPlant(t) && !!(BOXES[t] || BOXFN[t]);
    if (!same && !boxed) { lx = x; ly = y; lz = z; }
  }
  if (!hl) return;
  hl.visible = !!target;
  if (target) hl.position.set(target[0] + 0.5, target[1] + 0.5, target[2] + 0.5);
}

let facX = 0, facZ = 1;
const FRONT = [[2, -1], [0, 1], [2, 1], [0, -1]];
const FRONTS = new Set([N.SANDIK, N.OCAK, N.PISTON, N.YAPISKAN_PISTON, N.GOZLEMCI, N.FIRLATICI, N.BIRAKICI]);
const isFront = (t, f, a, s) => {
  if (!FRONTS.has(t)) return false;
  const g = (t === N.SANDIK || t === N.OCAK) ? (f & 3) : ((f + 2) & 3);
  return a === FRONT[g][0] && s === FRONT[g][1];
};

export function placeVal(t) {
  if (t !== N.SANDIK && t !== N.OCAK) return t;
  let f;
  if (Math.abs(facX) > Math.abs(facZ)) f = facX > 0 ? 1 : 3;
  else f = facZ > 0 ? 2 : 0;
  return t | (f << 8);
}

export const faceAt = (x, y, z) => {
  if (y < YMIN || y >= YMAX) return 0;
  const c = chunkAt(x, z);
  return c ? c.f[((y + YO) * CW + (z - c.cz * CW)) * CW + (x - c.cx * CW)] : 0;
};
