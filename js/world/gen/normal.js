// DOSYA: js/world/gen/normal.js
import { N } from '../idtable.js';
import { hash } from '../textures.js';
import { BEDROCK, OBSIDIAN, LAVA, WATER, TALL } from '../defs.js';

// Düzgün 3B değer gürültüsü (hücre kenarlarında kesik yok)
function vn3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const h = (a, b, c) => hash(xi + a + (yi + b) * 31, zi + c - (yi + b) * 17, s);
  const l = (p, q, t) => p + (q - p) * t;
  return l(
    l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 0, 1), h(1, 0, 1), u), w),
    l(l(h(0, 1, 0), h(1, 1, 0), u), l(h(0, 1, 1), h(1, 1, 1), u), w), v);
}

export function genNormal(c, X) {
  const { b, put, trees, x0, z0, CW, H, YMIN, YO, SEA, SNOW_H, seed, heightAt, oreAt, ruinAt, ruinCells, treeAt, treeCells, flowerAt, grassAt } = X;
  const yMax = X.YMAX || H;
  const hs = new Int16Array(CW * CW);
  const I = (x, y, z) => ((y + YO) * CW + z) * CW + x;
  const inb = (lx, y, lz) => lx >= 0 && lz >= 0 && lx < CW && lz < CW && y >= YMIN && y < yMax;

  const SEGW = 192;
  const SYS = cz => {
    const n = 1 + Math.floor(hash(0, cz, seed + 115) * 3);
    const a = [];
    for (let k = 0; k < n; k++) a.push(-12 - k * 14);
    return a;
  };
  const mineSeg = (sx, cz) => hash(sx, cz, seed + 110) <= 0.6;
  const shaftZ = cz => cz * 48 + 8 + Math.floor(hash(0, cz, seed + 112) * 32);
  const mod40 = x => ((x % 40) + 40) % 40;
  const shaftInfo = (x, z) => {
    const cz = Math.floor(z / 48);
    if (!mineSeg(Math.floor(x / SEGW), cz)) return null;
    const dz = z - shaftZ(cz);
    return Math.abs(dz) > 2 ? null : { cz, dz };
  };
  const shaft = (x, y, z) => {
    const s = shaftInfo(x, z);
    if (!s || Math.abs(s.dz) > 1) return false;
    const L = SYS(s.cz);
    for (const sy of L) if (y >= sy && y <= sy + 3) return true;
    return s.dz === 0 && mod40(x) === 10 && y >= L[L.length - 1] && y <= L[0] + 3;
  };

  // Biyom önbelleği: chunk + 3 blok kenar payı (ağaç döngüsü x0-2..x0+CW+1 okur)
  const PAD = 3, BW = CW + PAD * 2, bcache = new Uint8Array(BW * BW);
  const bio = (x, z) => {
    const big = hash(Math.floor(x / 160), Math.floor(z / 160), seed + 90);
    const small = hash(Math.floor(x / 40), Math.floor(z / 40), seed + 93);
    const t = hash(Math.floor(x / 32), Math.floor(z / 32), seed + 94) < 0.35 ? small : big;
    return t < 0.14 ? 1 : t < 0.26 ? 2 : t < 0.34 ? 3 : t < 0.46 ? 4 : t < 0.50 ? 5 : t < 0.60 ? 6 : t < 0.74 ? 7 : 0;
  };
  for (let dz = 0; dz < BW; dz++) for (let dx = 0; dx < BW; dx++) bcache[dz * BW + dx] = bio(x0 - PAD + dx, z0 - PAD + dz);
  const biome = (x, z) => {
    const dx = x - x0 + PAD, dz = z - z0 + PAD;
    return (dx >= 0 && dz >= 0 && dx < BW && dz < BW) ? bcache[dz * BW + dx] : bio(x, z);
  };

  // Mağara: kıvrımlı solucan tünelleri + geniş odalar + duvar pürüzü + küçük cepler
  const cave = (x, y, z) => {
    const a = vn3(x / 14, y / 9, z / 14, seed + 101);
    const b2 = vn3(x / 12 + 7, y / 8, z / 12 - 5, seed + 102);
    const thick = 0.035 + 0.06 * vn3(x / 30, y / 18, z / 30, seed + 106);
    const rough = (hash(x * 3 + y, z * 5 - y, seed + 107) - 0.5) * 0.02;
    const tube = Math.abs(a - 0.5) + Math.abs(b2 - 0.5) < thick * 2.2 + rough;
    const r = vn3(x / 22, y / 12, z / 22, seed + 103);
    const rr = (hash(x + y * 7, z - y * 3, seed + 108) - 0.5) * 0.06;
    const room = r + rr > 0.74 && vn3(x / 9, y / 6, z / 9, seed + 109) > 0.35;
    const pocket = vn3(x / 6, y / 5, z / 6, seed + 113) > 0.8 && vn3(x / 17, y / 11, z / 17, seed + 114) > 0.5;
    return tube || room || pocket;
  };

  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, z = z0 + lz, h = heightAt(x, z);
    hs[lz * CW + lx] = h;
    for (let y = YMIN; y <= h; y++) {
      let t;
      if (y === YMIN) t = BEDROCK;
      else if (y === YMIN + 1 && hash(x, z, seed + 17) < 0.5) t = BEDROCK;
      else if (y === h) {
        const bm = biome(x, z);
        t = h <= SEA ? (bm === 2 ? N.BUZ : N.KUM)
          : h >= SNOW_H || bm === 2 ? N.KAR
          : bm === 1 ? N.KUM
          : bm === 3 && h <= SEA + 2 ? N.CAMUR
          : bm === 5 ? N.CAMUR
          : bm === 6 ? N.KIL_BLOK
          : bm === 4 ? (hash(x, z, seed + 95) < 0.25 ? N.TOPRAK : N.CIM)
          : N.CIM;
      } else if (y >= h - 2) {
        const bm = biome(x, z);
        t = h <= SEA ? ((y === h - 2 && hash(x, z, seed + 40) < 0.5) ? N.KIL_BLOK : N.KUM)
          : bm === 1 ? N.KUM : bm === 6 ? (y === h - 1 && hash(x, z, seed + 96) < 0.5 ? N.TUGLA : N.KIL_BLOK) : N.TOPRAK;
      } else {
        t = N.TAS;
        if (y >= YMIN + 2 && y <= h - 3) {
          const o = oreAt(x, y, z);
          if (o) t = o;
          else if (y <= YMIN + 3 && hash(x * 5 + y, z * 3, seed + 6) < 0.004) t = OBSIDIAN;
          else if (y === YMIN + 4 && hash(x >> 1, z >> 1, seed + 5) < 0.012) t = LAVA;
        }
      }
      if (t !== BEDROCK && y > YMIN + 4 && y < h - 5) {
        if (shaft(x, y, z)) t = 0;
        else if (cave(x, y, z)) t = y <= YMIN + 12 ? LAVA : 0;
      }
      b[I(lx, y, lz)] = t;
    }
    for (let y = h + 1; y <= SEA; y++) b[I(lx, y, lz)] = WATER;
  }

  // Şelale kaynakları
  for (let lz = 1; lz < CW - 1; lz++) for (let lx = 1; lx < CW - 1; lx++) {
    const h = hs[lz * CW + lx], x = x0 + lx, z = z0 + lz;
    for (let y = YMIN + 20; y < Math.min(h - 8, SEA - 2); y++) {
      if (b[I(lx, y, lz)] !== 0) continue;
      if (b[I(lx, y - 1, lz)] !== 0 && y - 1 >= YMIN) continue;
      const roof = b[I(lx, y + 1, lz)];
      if (!roof || roof === WATER || roof === LAVA) continue;
      const wall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
        const t = b[I(lx + dx, y, lz + dz)]; return t && t !== WATER && t !== LAVA;
      });
      if (wall && hash(x * 7 + y, z * 11 - y, seed + 120) < 0.03) { b[I(lx, y, lz)] = WATER; }
    }
  }

  // Mineshaft: zemin, yan duvar, tavan ve destekler her zaman tamamlanır; ray, direk, sandık ve merdiven kesintisizdir
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, z = z0 + lz;
    const s = shaftInfo(x, z);
    if (!s) continue;
    const a = Math.abs(s.dz), L = SYS(s.cz), lo = L[L.length - 1], top = L[0] + 3;
    const m = mod40(x), ladder = s.dz === 0 && m === 10, post = ((x % 4) + 4) % 4 === 0;
    const rd = y => (inb(lx, y, lz) ? b[I(lx, y, lz)] : -1);
    const soft = y => { const v = rd(y); return v === 0 || v === WATER || v === LAVA; };
    const S = (y, t) => { if (inb(lx, y, lz)) b[I(lx, y, lz)] = t; };
    for (const sy of L) {
      if (a <= 1) {
        S(sy - 1, N.TAS);                                              // zemin
        for (let k = 2; k <= 5 && soft(sy - k); k++) S(sy - k, N.TAS); // altı boşsa destek
        if (soft(sy + 4)) S(sy + 4, N.TAS);                            // tavan
        if (s.dz === 0) S(sy, 156);                                    // ray (doğu-batı), direkte de devam eder
        if (post && a === 1) { S(sy, N.CIT_MESE); S(sy + 1, N.CIT_MESE); S(sy + 2, N.TAHTA); }
        if (post) S(sy + 3, N.TAHTA);                                  // tavan kirişi
        if (s.dz === -1 && x % 16 === 6) S(sy, N.SANDIK);
      } else {
        for (let y = sy - 1; y <= sy + 4; y++) if (soft(y)) S(y, N.TAS); // yan duvar boşluksuz
      }
    }
    if (a <= 2 && m >= 9 && m <= 11) {                                 // şaftın etrafını kapat
      for (let y = lo; y <= top; y++) {
        const inLevel = L.some(sy => y >= sy && y <= sy + 3);
        if (!ladder && (a === 2 || !inLevel) && soft(y)) S(y, N.TAS);
      }
    }
    if (ladder) for (let y = lo; y <= top; y++) S(y, N.TIRMANMA_MERDIVEN);   // katlar arası kesintisiz
  }

  // Tapınaklar: 96'lık hücre
  const T0x = Math.floor((x0 - 4) / 96), T1x = Math.floor((x0 + CW + 3) / 96);
  const T0z = Math.floor((z0 - 4) / 96), T1z = Math.floor((z0 + CW + 3) / 96);
  for (let tx = T0x; tx <= T1x; tx++) for (let tz = T0z; tz <= T1z; tz++) {
    if (hash(tx, tz, seed + 130) > 0.5) continue;
    const px = tx * 96 + 10 + Math.floor(hash(tx, tz, seed + 131) * 70), pz = tz * 96 + 10 + Math.floor(hash(tx, tz, seed + 132) * 70);
    if (px + 3 < x0 - 1 || px - 3 > x0 + CW || pz + 3 < z0 - 1 || pz - 3 > z0 + CW) continue;
    const bm = bio(px, pz); if (bm !== 1 && bm !== 7) continue;
    const ph = heightAt(px, pz); if (ph <= SEA + 1 || ph >= SNOW_H) continue;
    const wall = bm === 1 ? N.KUM : N.TAS, roof = bm === 1 ? N.TUGLA : N.SPRUCE_TAHTA;
    for (let dx = -3; dx <= 3; dx++) {
      const wx = px + dx; if (wx < x0 || wx >= x0 + CW) continue;
      for (let dz = -3; dz <= 3; dz++) {
        const wz = pz + dz; if (wz < z0 || wz >= z0 + CW) continue;
        const edge = Math.max(Math.abs(dx), Math.abs(dz)) === 3;
        put(wx, ph, wz, wall);
        for (let k = 1; k <= 4; k++) put(wx, ph + k, wz, edge && (k < 3 || dx % 2) ? wall : 0);
        put(wx, ph + 5, wz, roof);
      }
    }
    if (px >= x0 && px < x0 + CW) {
      if (pz - 3 >= z0 && pz - 3 < z0 + CW) { put(px, ph + 1, pz - 3, 0); put(px, ph + 2, pz - 3, 0); }
      if (pz >= z0 && pz < z0 + CW) put(px, ph + 1, pz, N.SANDIK);
    }
    if (px + 2 >= x0 && px + 2 < x0 + CW && pz + 2 >= z0 && pz + 2 < z0 + CW) put(px + 2, ph + 1, pz + 2, N.TAHTA);
  }

  for (let rx = Math.floor((x0 - 4) / 48); rx <= Math.floor((x0 + CW + 4) / 48); rx++) {
    for (let rz = Math.floor((z0 - 4) / 48); rz <= Math.floor((z0 + CW + 4) / 48); rz++) {
      const r = ruinAt(rx, rz);
      if (r) ruinCells(r, put);
    }
  }
  const list = [];
  for (let x = x0 - 2; x <= x0 + CW + 1; x++) for (let z = z0 - 2; z <= z0 + CW + 1; z++) {
    const bmt = biome(x, z);
    let tr = (bmt === 1 || bmt === 6 || bmt === 5 || bmt === 2) ? 0 : treeAt(x, z);
    if (bmt === 4 && tr && hash(x, z, seed + 97) < 0.7) tr = 0;
    if (tr) {
      const tc = treeCells(x, heightAt(x, z) + 1, z, tr === 2);
      if (bmt === 7) {
        tc.trunk.forEach(c => { c[3] = N.SPRUCE_ODUN; });
        tc.leaves.forEach(c => { c[3] = N.SPRUCE_YAPRAK; });
      }
      list.push(tc);
    }
  }
  trees(list);

  // Biyom yapıları: 64'lük hücre başına seyrek yerleşim
  const waterId = N.SU || WATER;
  const sput = (x, y, z, t) => {
    const lx = x - x0, lz = z - z0;
    if (lx >= 0 && lz >= 0 && lx < CW && lz < CW && inb(lx, y, lz)) b[I(lx, y, lz)] = t;
  };
  for (let gx = Math.floor((x0 - 8) / 64); gx <= Math.floor((x0 + CW + 8) / 64); gx++)
  for (let gz = Math.floor((z0 - 8) / 64); gz <= Math.floor((z0 + CW + 8) / 64); gz++) {
    if (hash(gx, gz, seed + 140) > 0.35) continue;
    const px = gx * 64 + 8 + Math.floor(hash(gx, gz, seed + 141) * 48);
    const pz = gz * 64 + 8 + Math.floor(hash(gx, gz, seed + 142) * 48);
    if (px < x0 - 8 || px > x0 + CW + 8 || pz < z0 - 8 || pz > z0 + CW + 8) continue;
    const bm = biome(px, pz), ph = heightAt(px, pz);
    if (ph <= SEA + 1 || ph >= SNOW_H) continue;
    if (bm === 1) {
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        const r = Math.max(Math.abs(dx), Math.abs(dz));
        if (r <= 2) { sput(px + dx, ph, pz + dz, waterId); sput(px + dx, ph + 1, pz + dz, 0); }
        else sput(px + dx, ph, pz + dz, N.CIM);
      }
      sput(px + 3, ph + 1, pz + 3, N.YAPRAK); sput(px + 3, ph + 2, pz + 3, N.YAPRAK);
    } else if (bm === 2) {
      for (let i = 0; i < 4; i++) {
        const sx = px + (i * 3 - 4), sz = pz + ((i * 5) % 7 - 3);
        const hh = 3 + Math.floor(hash(sx, sz, seed + 143) * 3);
        for (let k = 1; k <= hh; k++) sput(sx, heightAt(sx, sz) + k, sz, N.BUZ);
      }
    } else if (bm === 3) {
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++)
        if (dx * dx + dz * dz <= 5) { sput(px + dx, ph, pz + dz, N.CAMUR); sput(px + dx, ph + 1, pz + dz, 0); }
    } else if (bm === 6) {
      for (let i = 0; i < 3; i++) {
        const sx = px + i * 3, sz = pz + (i % 2) * 3;
        const hh = 4 + Math.floor(hash(sx, sz, seed + 144) * 5);
        for (let k = 1; k <= hh; k++) sput(sx, heightAt(sx, sz) + k, sz, k === hh ? N.TUGLA : N.KIL_BLOK);
      }
    } else if (bm === 7) {
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        sput(px + dx, ph, pz + dz, N.SPRUCE_TAHTA);
        if (Math.max(Math.abs(dx), Math.abs(dz)) === 2 && !(dx === 0 && dz === 2))
          for (let k = 1; k <= 3; k++) if (hash(px + dx + k, pz + dz, seed + 145) > 0.2) sput(px + dx, ph + k, pz + dz, N.SPRUCE_ODUN);
      }
      sput(px, ph + 1, pz, N.SANDIK);
    } else if (bm === 4) {
      for (let k = 1; k <= 7; k++) sput(px, ph + k, pz, N.ODUN);
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = 5; dy <= 9; dy++)
        if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy - 7) <= 4 && !(dx === 0 && dz === 0 && dy < 8))
          sput(px + dx, ph + dy, pz + dz, N.YAPRAK);
    }
  }

  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const h = hs[lz * CW + lx];
    if (h <= SEA || h >= SNOW_H || h + 1 >= yMax) continue;
    const bm = biome(x0 + lx, z0 + lz);
    if (bm === 1) {
      if (b[I(lx, h, lz)] === N.KUM && hash(x0 + lx, z0 + lz, seed + 91) < 0.012) {
        for (let k = 0; k < 2 + (hash(lx, lz, seed + 92) < 0.4 ? 1 : 0); k++) if (h + 1 + k < yMax) b[I(lx, h + 1 + k, lz)] = N.KAKTUS;
      }
      continue;
    }
    if (bm === 2) continue;
    if (bm === 6) continue;
    if (bm === 5) {
      if (b[I(lx, h, lz)] === N.CAMUR && hash(x0 + lx, z0 + lz, seed + 98) < 0.01 && h + 7 < yMax && lx > 2 && lx < CW - 3 && lz > 2 && lz < CW - 3) {
        for (let k = 1; k <= 4; k++) b[I(lx, h + k, lz)] = N.HUS_ODUN;
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) + Math.abs(dz) < 4) b[I(lx + dx, h + 5, lz + dz)] = N.KIRMIZI_YUN;
      }
      continue;
    }
    const ix = I(lx, h + 1, lz);
    if (b[ix] !== 0 || b[I(lx, h, lz)] !== N.CIM) continue;
    const f = flowerAt(x0 + lx, z0 + lz);
    if (f) b[ix] = f; else if (grassAt(x0 + lx, z0 + lz)) b[ix] = TALL;
  }
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const h = hs[lz * CW + lx], d = h - SNOW_H;
    if (d < 0 || d > 2 || h + 1 >= yMax) continue;
    const ix = I(lx, h + 1, lz);
    if (b[ix] === 0 && b[I(lx, h, lz)] === N.KAR) b[ix] = N.KAR_1 + d;
  }
}
