// DOSYA: js/world/textures/biome_tiles.js
import { N } from '../idtable.js';
import { hash } from './util.js';

export const tiles = {
  kaktus: { c: [60, 140, 60], px: (x, y) => {
    if (x < 2 || x > 13) return [40, 100, 40, 1];
    if (x === 7 || x === 8) return [90, 170, 80, 1];
    if (y % 5 === 2 && (x === 4 || x === 11)) return [240, 230, 160, 1];
    return [60, 140, 60, 0.92 + hash(x, y, 360) * 0.16];
  } },
  buz: { c: [168, 216, 240], px: (x, y) => {
    if ((x + y) % 7 === 0 || (x * 2 + y) % 11 === 0) return [235, 248, 255, 1];
    return [150, 205, 236, 0.9 + hash(x, y, 361) * 0.2];
  } },
  camur: { c: [88, 70, 50], px: (x, y) => {
    if (hash(x, y, 362) < 0.15) return [60, 46, 32, 1];
    return [90, 72, 52, 0.88 + hash(x, y, 363) * 0.24];
  } }
};
export const faces = { [N.KAKTUS]: 'kaktus', [N.BUZ]: 'buz', [N.CAMUR]: 'camur' };
export const flat = [];
