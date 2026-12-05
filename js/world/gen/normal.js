// DOSYA: js/world/gen/normal.js
import { N } from '../idtable.js';
import { hash } from '../textures.js';
import { BEDROCK, OBSIDIAN, LAVA, WATER, TALL } from '../defs.js';

export function genNormal(c, X) {
  const { b, put, trees, x0, z0, CW, H, SEA, SNOW_H, seed, heightAt, oreAt, ruinAt, ruinCells, treeAt, treeCells, flowerAt, grassAt } = X;
  const hs = new Int16Array(CW * CW);
  // Biyom: yumuşak sıcaklık gürültüsü. 0 normal, 1 çöl, 2 tundra, 3 bataklık
  const biome = (x, z) => {
    const t = hash(Math.floor(x / 48), Math.floor(z / 48), seed + 90);
    return t < 0.18 ? 1 : t < 0.32 ? 2 : t < 0.42 ? 3 : 0;
  };
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, z = z0 + lz, h = heightAt(x, z);
    hs[lz * CW + lx] = h;
    for (let y = 0; y <= h; y++) {
      let t;
      if (y === 0) t = BEDROCK;
      else if (y === 1 && hash(x, z, seed + 17) < 0.5) t = BEDROCK;
      else if (y === h) {
        const bm = biome(x, z);
        t = h <= SEA ? (bm === 2 ? N.BUZ : N.KUM)
          : h >= SNOW_H || bm === 2 ? N.KAR
          : bm === 1 ? N.KUM
          : bm === 3 && h <= SEA + 2 ? N.CAMUR : N.CIM;
      }
      else if (y >= h - 2) {
        const bm = biome(x, z);
        t = h <= SEA ? ((y === h - 2 && hash(x, z, seed + 40) < 0.5) ? N.KIL_BLOK : N.KUM)
          : bm === 1 ? N.KUM : N.TOPRAK; // 🧱 Paket 15: Su/göl tabanında kumun altında kil bloğu oluşumu
      }
      else {
        t = N.TAS;
        if (y >= 2 && y <= h - 3) {
          const o = oreAt(x, y, z);
          if (o) t = o;
          else if (y <= 3 && hash(x * 5 + y, z * 3, seed + 6) < 0.004) t = OBSIDIAN;
          else if (y === 3 && h >= 9 && hash(x >> 1, z >> 1, seed + 5) < 0.012) t = LAVA;
        }
      }
      b[(y * CW + lz) * CW + lx] = t;
    }
    for (let y = h + 1; y <= SEA; y++) b[(y * CW + lz) * CW + lx] = WATER;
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
    if (bm === 1) {   // çölde seyrek kaktüs
      if (b[(h * CW + lz) * CW + lx] === N.KUM && hash(x0 + lx, z0 + lz, seed + 91) < 0.012) {
        for (let k = 0; k < 2 + (hash(lx, lz, seed + 92) < 0.4 ? 1 : 0); k++) if (h + 1 + k < H) b[((h + 1 + k) * CW + lz) * CW + lx] = N.KAKTUS;
      }
      continue;
    }
    if (bm === 2) continue;
    const ix = ((h + 1) * CW + lz) * CW + lx;
    if (b[ix] !== 0 || b[(h * CW + lz) * CW + lx] !== N.CIM) continue;
    const f = flowerAt(x0 + lx, z0 + lz);
    if (f) b[ix] = f; else if (grassAt(x0 + lx, z0 + lz)) b[ix] = TALL;
  }
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {   // dağ tepesi: basamak basamak kar
    const h = hs[lz * CW + lx], d = h - SNOW_H;
    if (d < 0 || d > 2 || h + 1 >= H) continue;
    const ix = ((h + 1) * CW + lz) * CW + lx;
    if (b[ix] === 0 && b[(h * CW + lz) * CW + lx] === N.KAR) b[ix] = N.KAR_1 + d;
  }
}
