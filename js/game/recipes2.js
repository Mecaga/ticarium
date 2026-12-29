// DOSYA: js/game/recipes2.js
import { N } from '../world/idtable.js';
import { TYPES, CATS } from '../world/world.js';
import { FACE_TILES, tileOf } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES, LOG, PLANK } from './recipes.js';

// ---- Eksik blokları kaydet (yalnız TYPES'ta yoksa) ----
const tl = (...names) => { for (const n of names) { const t = tileOf(n); if (t !== undefined) return t; } return tileOf('stone'); };
function addBlock(key, name, color, base, top, side, bottom) {
  const id = N[key];
  if (id === undefined || TYPES[id]) return;
  TYPES[id] = { name, color, base };
  FACE_TILES[id] = [top, side, bottom];
  eco.inv[id] = 0; eco.raw[id] = base; eco.trend[id] = 0;
  if (!CATS[0][1].includes(id)) CATS[0][1].push(id);
}
const logT = tl('logSide', 'log', 'wood', 'planks'), leafT = tl('leaves', 'leaf', 'stone');
addBlock('AKASYA_ODUN', 'Akasya odun', 0xa85a32, 25, logT, logT, logT);
addBlock('AKASYA_YAPRAK', 'Akasya yaprak', 0x6aa335, 5, leafT, leafT, leafT);
addBlock('BUYUK_ORMAN_ODUN', 'Büyük orman odun', 0x3e2b18, 25, logT, logT, logT);
addBlock('BUYUK_ORMAN_YAPRAK', 'Büyük orman yaprak', 0x2f6a2a, 5, leafT, leafT, leafT);
addBlock('SAMANLIK', 'Saman balyası', 0xd6b83c, 20, tl('hay', 'seeds', 'planks'), tl('hay', 'seeds', 'planks'), tl('hay', 'seeds', 'planks'));
addBlock('REDSTONE_CEVHERI', 'Redstone cevheri', 0x8a8a8e, 60, tl('redOre', 'stone'), tl('redOre', 'stone'), tl('redOre', 'stone'));

// ---- Tarif ekleme: çıktısı zaten tarifli ise ya da geçersizse atlar ----
const have = new Set(RECIPES.map(r => r.out[0]));
const skipped = [];
function add(r) {
  const o = r.out[0];
  if (have.has(o)) return;
  const toks = r.pat ? [].concat(...r.pat) : r.shapeless;
  const bad = !TYPES[o] || toks.some(t => t === undefined || (typeof t === 'number' && t !== 0 && !TYPES[t]));
  if (bad) { skipped.push(TYPES[o] ? TYPES[o].name : String(o)); return; }
  RECIPES.push(r); have.add(o);
}

const P = N.TAHTA, S = N.CUBUK, T = N.TAS, I = N.DEMIR_KULCE, G = N.ELMAS, K = N.KOMUR;

// Ahşap
add({ out: [N.SPRUCE_TAHTA, 4], shapeless: [N.SPRUCE_ODUN] });
add({ out: [N.BASAMAK_MESE, 6], pat: [[P, P, P]] });
add({ out: [N.BASAMAK_HUS, 6], pat: [[N.HUS_ODUN, N.HUS_ODUN, N.HUS_ODUN]] });
add({ out: [N.SPRUCE_BASAMAK, 6], pat: [[N.SPRUCE_TAHTA, N.SPRUCE_TAHTA, N.SPRUCE_TAHTA]] });
add({ out: [N.BASAMAK_TAS, 6], pat: [[T, T, T]] });
add({ out: [N.TIRMANMA_MERDIVEN, 3], pat: [[S, 0, S], [S, S, S], [S, 0, S]] });
add({ out: [N.TABELA_EYA, 3], pat: [[P, P, P], [P, P, P], [0, S, 0]] });

// Madenler: 9'lu blok ve geri dönüşüm
add({ out: [N.DEMIR_BLOK, 1], pat: [[I, I, I], [I, I, I], [I, I, I]] });
add({ out: [N.ELMAS_BLOK, 1], pat: [[G, G, G], [G, G, G], [G, G, G]] });
add({ out: [N.KOMUR_BLOK, 1], pat: [[K, K, K], [K, K, K], [K, K, K]] });
add({ out: [I, 9], shapeless: [N.DEMIR_BLOK] });
add({ out: [G, 9], shapeless: [N.ELMAS_BLOK] });
add({ out: [K, 9], shapeless: [N.KOMUR_BLOK] });

// Çiftlik
add({ out: [N.SAMANLIK, 1], pat: [[N.BUGDAY, N.BUGDAY, N.BUGDAY], [N.BUGDAY, N.BUGDAY, N.BUGDAY], [N.BUGDAY, N.BUGDAY, N.BUGDAY]] });
add({ out: [N.BUGDAY, 9], shapeless: [N.SAMANLIK] });
add({ out: [N.SEKER, 1], shapeless: [N.SEKER_KAMISI] });
add({ out: [N.HAMUR, 2, N.KOVA], shapeless: [N.BUGDAY, N.BUGDAY, N.SU_KOVASI] });
add({ out: [N.KEK, 1, N.KOVA], pat: [[N.SUT_KOVASI, N.SUT_KOVASI, N.SUT_KOVASI], [N.SEKER, N.YUMURTA, N.SEKER], [N.BUGDAY, N.BUGDAY, N.BUGDAY]] });

// Kar, kil, tuğla, alet, müzik
add({ out: [N.KAR_TOPU, 4], shapeless: [N.KAR] });
add({ out: [N.KAR, 1], pat: [[N.KAR_TOPU, N.KAR_TOPU], [N.KAR_TOPU, N.KAR_TOPU]] });
add({ out: [N.KIL_BLOK, 1], pat: [[N.KIL, N.KIL], [N.KIL, N.KIL]] });
add({ out: [N.TUGLA, 1], pat: [[N.PISMIS_TUGLA, N.PISMIS_TUGLA], [N.PISMIS_TUGLA, N.PISMIS_TUGLA]] });
add({ out: [N.MAKAS, 1], pat: [[0, I], [I, 0]] });
add({ out: [N.MUZIK_KUTUSU, 1], pat: [[P, P, P], [P, G, P], [P, P, P]] });
add({ out: [N.DISK_1, 1], pat: [[0, K, 0], [K, N.SARI_BOYA, K], [0, K, 0]] });
add({ out: [N.DISK_2, 1], pat: [[0, K, 0], [K, N.KIRMIZI_BOYA, K], [0, K, 0]] });
add({ out: [N.DISK_3, 1], pat: [[0, K, 0], [K, N.MAVI_BOYA, K], [0, K, 0]] });
add({ out: [N.HUNI, 1], pat: [[I, 0, I], [I, N.SANDIK, I], [0, I, 0]] });

setTimeout(() => { if (skipped.length) console.warn('recipes2.js: atlanan tarifler (girdi/çıktı oyunda yok): ' + skipped.join(', ')); }, 2500);
