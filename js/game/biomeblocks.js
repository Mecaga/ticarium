// DOSYA: js/game/biomeblocks.js
import { N } from '../world/idtable.js';
import { TYPES, CATS } from '../world/world.js';
import { FACE_TILES, tileOf } from '../world/textures.js';
import { eco } from './economy.js';

// Kaktüs, buz, çamur. Dokular mevcut dokulardan ödünç (gerçek dokular sonra).
const def = (id, name, color, tile) => {
  TYPES[id] = { name, color, base: 6 };
  eco.inv[id] = eco.inv[id] || 0; eco.raw[id] = 6; eco.trend[id] = 0;
  const t = tileOf(tile) !== undefined ? tileOf(tile) : 0;
  FACE_TILES[id] = [t, t, t];
  if (!CATS[0][1].includes(id)) CATS[0][1].push(id);
};
def(N.KAKTUS, 'Kaktüs', 0x3c8c3c, 'leaves');
def(N.BUZ, 'Buz', 0xa8d8f0, 'glass');
def(N.CAMUR, 'Çamur', 0x5a4632, 'dirt');
