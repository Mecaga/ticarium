// DOSYA: js/game/shield.js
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

export const isShield = t => t === T;
eco.off = eco.off || 0;   // ikinci el slotu: kalkan numarası ya da 0

// İkinci el slotundaki kalkan envanterde var mı
export const hasShield = () => isCreative() ? eco.off === T : (eco.off === T && (eco.inv[T] || 0) > 0);
export const shieldUp = () => P.sneak && hasShield();
export const shieldDmg = d => (shieldUp() ? Math.ceil(d / 2) : d);
export const shieldCode = () => (hasShield() ? (P.sneak ? 2 : 1) : 0);   // ağ için: 0 yok, 1 kenarda, 2 açık

export function setOffhand(t) { eco.off = (t === T) ? T : 0; }
