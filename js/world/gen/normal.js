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
  const hs = new Int16Array(CW * CW);
  const I = (x, y, z) => ((y + YO) * CW + z) * CW + x;
  const inb = (lx, y, lz) => lx >= 0 && lz >= 0 && lx < CW && lz < CW && y >= YMIN && y < H;
  const SY = (cx, cz) => -12 + Math.floor(hash(cx, cz, seed + 111) * 10);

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
    // tünel: iki gürültünün orta çizgisi kesişir, kalınlık yavaşça değişir
    const a = vn3(x / 14, y / 9, z / 14, seed + 101);
    const b2 = vn3(x / 12 + 7, y / 8, z / 12 - 5, seed + 102);
    const thick = 0.035 + 0.06 * vn3(x / 30, y / 18, z / 30, seed + 106);
    const rough = (hash(x * 3 + y, z * 5 - y, seed + 107) - 0.5) * 0.02;   // duvar çıkıntısı
    const tube = Math.abs(a - 0.5) + Math.abs(b2 - 0.5) < thick * 2.2 + rough;
    // oda: yavaş gürültü yüksekse, tavanı düzensiz
    const r = vn3(x / 22, y / 12, z / 22, seed + 103);
    const rr = (hash(x + y * 7, z - y * 3, seed + 108) - 0.5) * 0.06;
    const room = r + rr > 0.74 && vn3(x / 9, y / 6, z / 9, seed + 109) > 0.35;
    // küçük cep mağaralar
    const pocket = vn3(x / 6, y / 5, z / 6, seed + 113) > 0.8 && vn3(x / 17, y / 11, z / 17, seed + 114) > 0.5;
    return tube || room || pocket;
  };

  // Mineshaft (x ekseninde tünel, 48'lik hücre başına, -12..-3 zemin arası)
  const shaft = (x, y, z) => {
    const cx = Math.floor(x / 48), cz = Math.floor(z / 48);
    if (hash(cx, cz, seed + 110) > 0.55) return null;
    const sy = SY(cx, cz);
    const sz = cz * 48 + 8 + Math.floor(hash(cx, cz, seed + 112) * 32);
    if (Math.abs(z - sz) > 1 || y < sy || y > sy + 2) return null;
    return { sy, sz };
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
      // mağara ve mineshaft oyması (yüzeyden 5 blok aşağıda, tabandan 4 yukarıda)
      if (t !== BEDROCK && y > YMIN + 4 && y < h - 5) {
        if (shaft(x, y, z)) t = 0;
        else if (cave(x, y, z)) t = y <= YMIN + 12 ? LAVA : 0;   // derinde lav gölü, yukarıda boşluk
      }
      b[I(lx, y, lz)] = t;
    }
    for (let y = h + 1; y <= SEA; y++) b[I(lx, y, lz)] = WATER;
  }

  // Şelale kaynakları: boş hücre + üstü katı + yan duvar katı + altı boş, tek kaynak
  for (let lz = 1; lz < CW - 1; lz++) for (let lx = 1; lx < CW - 1; lx++) {
    const h = hs[lz * CW + lx], x = x0 + lx, z = z0 + lz;
    for (let y = YMIN + 20; y < Math.min(h - 8, SEA - 2); y++) {
      if (b[I(lx, y, lz)] !== 0) continue;
      if (b[I(lx, y - 1, lz)] !== 0 && y - 1 >= YMIN) continue;   // altı açıksa şelale akar
      const roof = b[I(lx, y + 1, lz)];
      if (!roof || roof === WATER || roof === LAVA) continue;
      const wall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
        const t = b[I(lx + dx, y, lz + dz)]; return t && t !== WATER && t !== LAVA;
      });
      if (wall && hash(x * 7 + y, z * 11 - y, seed + 120) < 0.03) { b[I(lx, y, lz)] = WATER; }
    }
  }

  // Mineshaft: 5 geniş tünel, her 5 blokta direk çifti, yan kol, tavan kirişi, ray, sandık, fener, zincir
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, z = z0 + lz, h = hs[lz * CW + lx];
    const cx0 = Math.floor(x / 48), cz0 = Math.floor(z / 48);
    if (hash(cx0, cz0, seed + 110) > 0.55) continue;
    const sy = SY(cx0, cz0), sz = cz0 * 48 + 8 + Math.floor(hash(cx0, cz0, seed + 112) * 32), dz = z - sz;
    if (sy + 5 >= h || Math.abs(dz) > 2 || !inb(lx, sy + 4, lz)) continue;
    const set = (y, t) => { if (inb(lx, y, lz)) b[I(lx, y, lz)] = t; };
    const post = x % 5 === 0, a = Math.abs(dz);
    if (a <= 2) for (let k = 0; k < 4; k++) { const i = I(lx, sy + k, lz); if (a < 2 ? true : false) b[i] = 0; }   // 3 geniş, 4 yüksek tünel
    if (a <= 1) set(sy - 1, b[I(lx, sy - 1, lz)] === 0 ? N.TAHTA : b[I(lx, sy - 1, lz)]);   // boşlukta köprü zemini
    if (dz === 0) set(sy, (x % 9 === 4) ? N.TAHTA : N.RAY);                                   // ray
    if (post && a === 1) for (let k = 0; k < 3; k++) set(sy + k, N.TAHTA);                    // dikey direk
    if (post && a <= 1) set(sy + 3, N.TAHTA);                                                 // tavan kirişi
    if (a === 1 && x % 5 === 2) set(sy + 1, N.CIT_MESE);                                      // yan destek kolu
    if (post && dz === 0) { set(sy + 2, N.CAM); }                                              // fener (cam ışık)
    if (dz === -1 && x % 19 === 7) set(sy, N.SANDIK);                                         // sandık
    if (a <= 1 && x % 11 === 3 && b[I(lx, sy + 4, lz)] !== 0) for (let k = 4; k < 7 && inb(lx, sy + k, lz); k++) if (b[I(lx, sy + k, lz)] === 0) set(sy + k, N.CIT_MESE);   // sarkan zincir/dikme
    if (a <= 1 && x % 13 === 5) for (let k = 1; k <= 3; k++) { if (b[I(lx, sy + 3 - k, lz)] === 0 && k > 1) set(sy + 3 - k, N.YAPRAK); }   // sarmaşık
  }

  // Tapınaklar: 96'lık hücre, tek seferde hesap; yalnız bu chunk'a değen hücreler
  const T0x = Math.floor((x0 - 4) / 96), T1x = Math.floor((x0 + CW + 3) / 96);
  const T0z = Math.floor((z0 - 4) / 96), T1z = Math.floor((z0 + CW + 3) / 96);
  for (let tx = T0x; tx <= T1x; tx++) for (let tz = T0z; tz <= T1z; tz++) {
    if (hash(tx, tz, seed + 130) > 0.5) continue;
    const px = tx * 96 + 10 + Math.floor(hash(tx, tz, seed + 131) * 70), pz = tz * 96 + 10 + Math.floor(hash(tx, tz, seed + 132) * 70);
    if (px + 3 < x0 - 1 || px - 3 > x0 + CW || pz + 3 < z0 - 1 || pz - 3 > z0 + CW) continue;   // bu chunk'a değmiyor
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
    if (bmt === 4 && tr && hash(x, z, seed + 97) < 0.7) tr = 0;   // savana: seyrek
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
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const h = hs[lz * CW + lx];
    if (h <= SEA || h >= SNOW_H || h + 1 >= H) continue;
    const bm = biome(x0 + lx, z0 + lz);
    if (bm === 1) {
      if (b[I(lx, h, lz)] === N.KUM && hash(x0 + lx, z0 + lz, seed + 91) < 0.012) {
        for (let k = 0; k < 2 + (hash(lx, lz, seed + 92) < 0.4 ? 1 : 0); k++) if (h + 1 + k < H) b[I(lx, h + 1 + k, lz)] = N.KAKTUS;
      }
      continue;
    }
    if (bm === 2) continue;
    if (bm === 6) continue;
    if (bm === 5) {   // mantar adası: dev mantar
      if (b[I(lx, h, lz)] === N.CAMUR && hash(x0 + lx, z0 + lz, seed + 98) < 0.01 && h + 7 < H && lx > 2 && lx < CW - 3 && lz > 2 && lz < CW - 3) {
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
    if (d < 0 || d > 2 || h + 1 >= H) continue;
    const ix = I(lx, h + 1, lz);
    if (b[ix] === 0 && b[I(lx, h, lz)] === N.KAR) b[ix] = N.KAR_1 + d;
  }
}
