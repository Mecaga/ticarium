// DOSYA: js/game/eggs.js
import { N } from '../world/idtable.js';
import { prev, target, TYPES, CATS } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat, ICON_PX } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud } from '../ui/ui.js';
import { spawnMob } from '../entities/mobs.js';
import { spawnUndead } from './undead.js';
import { spawnSpider } from './spider.js';
import { isCreative } from './creative.js';
import { G } from '../core/state.js';

const egg = (c, d) => (x, y) => {
  const dx = (x - 7.5) / 5, dy = (y - 8.5) / 6.5;
  if (dx * dx + dy * dy > 1) return null;
  return ((x * 7 + y * 3) % 11 < 3) ? d : c;
};

// [numara, tür, tarif malzemesi]
const E = [
  [N.INEK_YUMURTASI, 'cow', N.ET], [N.KOYUN_YUMURTASI, 'sheep', N.YUN], [N.TAVUK_YUMURTASI, 'chicken', N.BUGDAY_TOHUMU],
  [N.KURT_YUMURTASI, 'wolf', N.KEMIK], [N.KEDI_YUMURTASI, 'cat', N.SOMON],
  [N.ZOMBI_YUMURTASI, 'zombi', N.ZOMBI_ETI], [N.ISKELET_YUMURTASI, 'iskelet', N.KEMIK_TOZU], [N.ORUMCEK_YUMURTASI, 'spider', N.IP]
];
const NAMES = { wolf: 'Kurt', cat: 'Kedi', zombi: 'Zombi', iskelet: 'İskelet', spider: 'Örümcek' };
const COLS = { wolf: 0xcfcfcf, cat: 0xd9a066, zombi: 0x5a8a4a, iskelet: 0xe6e6dc, spider: 0x2a2a2e };

for (const [id, kind] of E) {
  if (!TYPES[id]) {
    TYPES[id] = { name: (NAMES[kind] || kind) + ' yumurtası', color: COLS[kind] || 0xcccccc, base: 30 };
    const t = tileOf('seeds'); FACE_TILES[id] = [t, t, t];
    eco.inv[id] = 0; eco.raw[id] = 30; eco.trend[id] = 0;
    addFlat(id);
    const c = COLS[kind] || 0xcccccc, rgb = [(c >> 16) & 255, (c >> 8) & 255, c & 255], dk = rgb.map(v => v * 0.55 | 0);
    ICON_PX[id] = egg(rgb, dk);
    if (!CATS[4][1].includes(id)) CATS[4][1].push(id);
  }
}

E.forEach(([id, , ing]) => RECIPES.push({ out: [id, 1], shapeless: [N.YUMURTA, ing] }));
export const isEgg = t => E.some(e => e[0] === t);

export function useEgg(t) {
  const r = G.room;
  if (!r) return;
  if (!(r.solo || r.sim)) return toast('Yumurtayı odada sadece oda yönetimi olan oyuncu kullanabilir');
  if (!isCreative() && (eco.inv[t] || 0) < 1) return toast('Yumurta yok');
  const p = prev || (target ? [target[0], target[1] + 1, target[2]] : null);
  if (!p) return toast('Yere bakıp Koy\'a bas');
  const kind = E.find(e => e[0] === t)[1], x = p[0] + 0.5, y = p[1] + 0.05, z = p[2] + 0.5;
  if (kind === 'zombi' || kind === 'iskelet') spawnUndead(kind, x, y, z);
  else if (kind === 'spider') spawnSpider(x, y, z);
  else spawnMob(kind, x, y, z);
  if (!isCreative()) eco.inv[t]--;
  drawHud();
}
