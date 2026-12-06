// DOSYA: js/world/gen/flat.js
import { N } from '../idtable.js';
import { BEDROCK, TALL } from '../defs.js';
export function genFlat(c, X) {
  const { put, x0, z0, CW, YMIN, flowerAt, grassAt } = X;
  for (let lz = 0; lz < CW; lz++) for (let lx = 0; lx < CW; lx++) {
    const x = x0 + lx, z = z0 + lz;
    put(x, YMIN, z, BEDROCK);
    for (let y = YMIN + 1; y <= 0; y++) put(x, y, z, N.TAS);
    put(x, 1, z, N.TOPRAK); put(x, 2, z, N.CIM);
    const f = flowerAt(x, z);
    if (f) put(x, 3, z, f); else if (grassAt(x, z)) put(x, 3, z, TALL);
  }
}
