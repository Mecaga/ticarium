// DOSYA: js/game/shield.js (yeni)
import { N } from '../world/idtable.js';
import { TYPES, CATS } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { MAXDUR } from './gear.js';
import { P } from '../entities/player.js';
import { isCreative } from './creative.js';

const T = N.KALKAN;
TYPES[T] = { name: 'Kalkan', color: 0x9a7040, base: 40 };
eco.inv[T] = eco.inv[T] || 0; eco.raw[T] = 40; eco.trend[T] = 0;
const tl = tileOf('planks') !== undefined ? tileOf('planks') : 0;
FACE_TILES[T] = [tl, tl, tl];
addFlat(T);
MAXDUR[T] = 336;
if (!CATS[3][1].includes(T)) CATS[3][1].push(T);
RECIPES.push({ out: [T, 1], pat: [[N.TAHTA, N.DEMIR_KULCE, N.TAHTA], [N.TAHTA, N.TAHTA, N.TAHTA], [0, N.TAHTA, 0]] });

// Kalkan açık mı: elde ve eğilmiş
export const shieldUp = () => P.sneak && eco.sel === T && (isCreative() || (eco.inv[T] || 0) > 0);
// Gelen hasarı azaltır (yarıya)
export const shieldDmg = d => (shieldUp() ? Math.ceil(d / 2) : d);
