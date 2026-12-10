// DOSYA: js/world/gen/normal.js — Paket 1: Mağara, Kontrollü Su/Lav ve Mineshaft
import { N } from '../idtable.js';
import { hash } from '../textures.js';
import { BEDROCK, OBSIDIAN, LAVA, WATER, TALL } from '../defs.js';

export function genNormal(c, X) {
  const { b, put, trees, x0, z0, CW, H, YMIN, YO, SEA, SNOW_H, seed, heightAt, oreAt, ruinAt, ruinCells, treeAt, treeCells, flowerAt, grassAt } = X;
  const hs = new Int16Array(CW * CW);
  const I = (x, y, z) => ((y + YO) * CW + z) * CW + x;
  const postMat = N.CIT || N.TAHTA;
  const cartMat = N.VAGON || null;

  // Mağara: hem dar/küçük kısımlar hem geniş, uzun tüneller ve büyük odalar
  const cave = (x, y, z) => {
    const nLong1 = hash((x >> 4) * 3 + (y >> 3), (z >> 3) * 5 - (y >> 4), seed + 101);
    const nLong2 = hash((x >> 3) - (y >> 4), (z >> 4) * 7 + (y >> 3), seed + 102);
    const nDetail = hash((x >> 2) + y * 3, (z >> 2) - y * 2, seed + 106);

    const catBoost = ((y >> 4) & 1) ? 0.14 : 0.085;
    const longTunnel = Math.abs(nLong1 - 0.5) < catBoost && Math.abs(nLong2 - 0.5) < 0.24;
    const branchTunnel = Math.abs(nDetail - 0.5) < 0.055 && Math.abs(nLong1 - 0.5) < 0.16;

    // Büyük mağara odaları ve küçük cepler
    const bigRoom = hash((x >> 4) * 5 + (y >> 3), (z >> 4) * 3, seed + 103) < 0.045 && hash(x >> 1, (y >> 1) + (z >> 1), seed + 104) < 0.88;
    const smallPocket = hash((x >> 2) * 7 + y, (z >> 2) * 3 - y, seed + 107) < 0.018;

    return longTunnel || branchTunnel || bigRoom || smallPocket;
  };

  // Mineshaft: 48'lik hücre başına x ekseninde 3 genişlikte tünel (sy..sy+2)
  const shaft = (x, y, z) => {
    const cx = Math.floor(x / 48), cz = Math.floor(z / 48);
    if (hash(cx, cz, seed + 110) > 0.35) return 0;
    const sy = YMIN + 12 + Math.floor(hash(cx, cz, seed + 111) * 50);
    const sz = cz * 48 + 8 + Math.floor(hash(cx, cz, seed + 112) * 32);
    if (Math.abs(z - sz) > 1 || y < sy || y > sy + 2) return 0;
    return { cx, cz, sy, sz };
  };

  const biome = (x, z) => {
    const t = hash(Math.floor(x / 48), Math.floor(z / 48), seed + 90);
    return t < 0.18 ? 1 : t < 0.32 ? 2 : t < 0.42 ? 3 : 0;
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
          : bm === 3 && h <= SEA + 2 ? N.CAMUR : N.CIM;
      } else if (y >= h - 2) {
        const bm = biome(x, z);
        t = h <= SEA ? ((y === h - 2 && hash(x, z, seed + 40) < 0.5) ? N.KIL_BLOK : N.KUM)
          : bm === 1 ? N.KUM : N.TOPRAK;
      } else {
        t = N.TAS;
        if (y >= YMIN + 2 && y <= h - 3) {
          const o = oreAt(x, y, z);
          if (o) t = o;
          else if (y <= YMIN + 3 && hash(x * 5 + y, z * 3, seed + 6) < 0.004) t = OBSIDIAN;
          else if (y === YMIN + 4 && hash(x >> 1, z >> 1, seed + 5) < 0.012) t = LAVA;
        }
      }

      const sf = shaft(x, y, z);
      if (sf && sf.sy < h - 6) {
        t = 0;
      } else if (y > YMIN + 4 && y < h - 5 && t !== BEDROCK && cave(x, y, z)) {
        // Kontrollü su: 8x8 gölet hücrelerinde ve derinlikte; lav: alt göller ve tavandan/köşeden damla
        const pondPool = hash(x >> 3, z >> 3, seed + 105) < 0.25 && y <= (h - 12);
        const roofDrip = !cave(x, y + 1, z) && hash(x * 3 + y, z * 5 - y, seed + 108) < 0.02;
        if (y <= YMIN + 18) t = LAVA;
        else if (y < SEA - 2 && pondPool) t = WATER;
        else {
          t = 0;
          if (roofDrip && y + 1 < h - 4) {
            const upIdx = I(lx, y + 1, lz);
            if (b[upIdx] === N.TAS) b[upIdx] = LAVA;
          }
        }
      }

      b[I(lx, y, lz)] = t;
    }

    for (let y = h + 1; y <= SEA; y++) b[I(lx, y, lz)] = WATER;

    // Mineshaft süslemesi: odun + çit kolonlar, tavan kirişi, ray, vagon ve ganimet sandığı
    const cx0 = Math.floor(x / 48), cz0 = Math.floor(z / 48);
    if (hash(cx0, cz0, seed + 110) <= 0.35) {
      const sy = YMIN + 12 + Math.floor(hash(cx0, cz0, seed + 111) * 50);
      const sz = cz0 * 48 + 8 + Math.floor(hash(cx0, cz0, seed + 112) * 32);
      if (sy < h - 6 && Math.abs(z - sz) <= 1) {
        if (z === sz && (x % 2 === 0)) b[I(lx, sy, lz)] = N.RAY;
        if (cartMat && z === sz && Math.abs(x % 29) === 11) b[I(lx, sy, lz)] = cartMat;
        if (Math.abs(z - sz) === 1 && x % 5 === 0) {
          b[I(lx, sy, lz)] = N.TAHTA;
          b[I(lx, sy + 1, lz)] = postMat;
          b[I(lx, sy + 2, lz)] = postMat;
        }
        if (z === sz && x % 5 === 0) b[I(lx, sy + 3, lz)] = N.TAHTA;
        if (z === sz - 1 && x % 23 === 7) b[I(lx, sy, lz)] = N.SANDIK;
      }
    }
  }

  for (let rx = Math.floor((x0 - 4) / 48); rx <= Math.floor((x0 + CW + 4) / 48); rx++) {
    for (let rz = Math.floor((z0 - 4) / 48); rz <= Math.floor((z0 + CW + 4) / 48); rz++) {
      const r = ruinAt(rx, rz);
      if (r) ruinCells(r, put);
    }
  }

  const list = [];
  for (let x = x0 - 2; x <= x0 + CW + 1; x++) for (let z = z0 - 2; z <= z0 + CW + 1; z++) {
    const tr = biome(x, z) === 1 ? 0 : treeAt(x, z);
    if (tr) list.push(treeCells(x, heightAt(x, z) + 1, z, tr === 2));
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
