import { hash } from './textures/util.js';
import * as base from './textures/base_blocks.js';
import * as func from './textures/functional_blocks.js';
import * as bld from './textures/building_blocks.js';
import * as min from './textures/minerals.js';
import * as flo from './textures/flora_dye.js';
import * as mob from './textures/mobs.js';
import * as ply from './textures/player.js';
import * as tls from './textures/tools.js';
import * as fod from './textures/foods.js';
import * as crp from './textures/crops.js';
import * as arm from './textures/armor.js';
import * as ui from './textures/ui_items.js';
import * as ext from './textures/extra_items.js';
import * as ext2 from './textures/extra_items2.js';
import * as spr from './textures/spruce_blocks.js';
import * as snw from './textures/snow_items.js';
import * as rl from './textures/rail_tiles.js';
import * as boat from './textures/boat_items.js';
import * as sb from './textures/structure_blocks.js';
import * as dev from './textures/devev_tiles.js';
import * as kk from './textures/karakol_tiles.js';
import * as mal from './textures/malikane_tiles.js';
import * as sg from './textures/sign_tiles.js';
import * as bt from './textures/biome_tiles.js';
import { TOOL_MAP, toolImage } from './textures/map.js';
import { iconTexture, PNG_NAME, ICON_ITEM } from './textures/blockmap.js';
import * as wood from './textures/wood_icons.js';

export { hash };
// [klasör adı, Türkçe ad, modül]. PNG yolu: textures/<klasör>/<doku adı>.png
const MODS = [
  ['base_blocks', 'Temel bloklar', base], ['functional_blocks', 'İşleme giren bloklar', func],
  ['building_blocks', 'Yapı blokları', bld], ['minerals', 'Madenler', min], ['flora_dye', 'Çiçekler ve boyalar', flo],
  ['mobs', 'Mob görünümleri', mob], ['player', 'Oyuncu görünümü', ply], ['tools', 'Aletler ve ekipmanlar', tls],
  ['foods', 'Yemekler', fod], ['crops', 'Tarla ürünleri', crp], ['armor', 'Zırhlar', arm], ['ui_items', 'Kitaplar ve arayüz', ui],
  ['extra_items', 'Ek eşyalar', ext],
  ['extra_items2', 'Ek eşyalar 2', ext2],
  ['spruce_blocks', 'Çam ve kömür blokları', spr],
  ['snow_items', 'Kar eşyaları', snw],
  ['rail_tiles', 'Raylar ve vagon', rl],
  ['boat_items', 'Kayık', boat],
  ['structure_blocks', 'Yapı şemaları', sb],
  ['devev_tiles', 'Dev ev', dev],
  ['karakol_tiles', 'Karakol ve maden', kk],
  ['malikane_tiles', 'Büyük malikâne', mal],
  ['sign_tiles', 'Tabela', sg],
  ['biome_tiles', 'Biyom blokları', bt]
];

const TILE_NAMES = [], DEF = {}, CAT = {}, TI = {};
export const CAT_NAMES = {};
for (const [dir, label, m] of MODS) {
  CAT_NAMES[dir] = label;
  for (const n in m.tiles) {
    if (DEF[n]) { console.warn('Çift doku adı: ' + n); continue; }
    DEF[n] = m.tiles[n]; CAT[n] = dir; TI[n] = TILE_NAMES.length; TILE_NAMES.push(n);
  }
}
export const T = TILE_NAMES.length;
export const tileOf = n => TI[n];
export const tileNames = TILE_NAMES;
export const categoryOf = n => CAT[n] || 'diger';

export const FACE_TILES = {};
export const ICON_PX = {};   // atlas dışı ikonlar: numara -> (x, y) => renk | null
for (const id in wood.iconPx) ICON_PX[id] = wood.iconPx[id];
const FLAT = new Set();
for (const [dir, , m] of MODS) {
  for (const id in m.faces) {
    const f = m.faces[id], a = typeof f === 'string' ? [f, f, f] : f, t = a.map(n => TI[n]);
    if (t.some(v => v === undefined)) console.warn('Eksik doku: ' + dir + ' id ' + id + ' -> ' + a.join(','));
    else FACE_TILES[id] = t;
  }
  (m.flat || []).forEach(i => FLAT.add(i));
}
export const isFlat = t => FLAT.has(t);
export const addFlat = (...a) => a.forEach(i => FLAT.add(i));

export const atlas = { tex: null, T, cv: null };
export const sideTile = t => FACE_TILES[t][1];

function buildAtlas() {
  const cv = document.createElement('canvas');
  cv.width = 16 * T; cv.height = 16;
  const ctx = cv.getContext('2d');
  TILE_NAMES.forEach((name, i) => {
    const d = DEF[name];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let k = d.spr ? 0.93 + hash(x, y, i) * 0.14 : 0.86 + hash(x, y, i) * 0.28;
      let col = d.c;
      if (d.px) {
        const r = d.px(x, y, i, k);
        if (r === null) continue;
        if (r) { col = r; if (r.length > 3) k = r[3]; }
      }
      ctx.fillStyle = 'rgb(' + (Math.min(255, col[0] * k) | 0) + ',' + (Math.min(255, col[1] * k) | 0) + ',' + (Math.min(255, col[2] * k) | 0) + ')';
      ctx.fillRect(i * 16 + x, y, 1, 1);
    }
  });
  atlas.cv = cv;
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}
export function initAtlas() { atlas.tex = buildAtlas(); return atlas.tex; }

const icons = new Map();
const toolImgs = new Map();
const pendingTools = new Set();
export const clearIcons = () => icons.clear();
export const iconHooks = { onToolLoaded: null };

function queueToolIcon(t) {
  const numT = Number(t);
  if (!TOOL_MAP[numT] || toolImgs.has(numT) || pendingTools.has(numT)) return;
  pendingTools.add(numT);
  toolImage(numT).then(img => {
    pendingTools.delete(numT);
    if (!img) return;
    toolImgs.set(numT, img);
    icons.delete(numT);
    icons.delete(t);
    if (iconHooks.onToolLoaded) iconHooks.onToolLoaded(numT);
  }).catch(() => {
    pendingTools.delete(numT);
  });
}

export function iconURL(t) {
  if (icons.has(t)) return icons.get(t);
  const ic = iconCanvas(t);
  if (ic) {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(ic, 0, 0, 32, 32);
    const u = c.toDataURL();
    icons.set(t, u);
    return u;
  }
  const bn = PNG_NAME[Number(t)] || ICON_ITEM[Number(t)];
  if (bn) {
    const tex = iconTexture(bn);
    if (tex && tex.image) {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(tex.image, 0, 0, 32, 32);
      const u = c.toDataURL();
      icons.set(t, u);
      return u;
    }
  }
  const numT = Number(t);
  if (TOOL_MAP[numT]) {
    if (toolImgs.has(numT)) {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(toolImgs.get(numT), 0, 0, 32, 32);
      const u = c.toDataURL();
      icons.set(t, u);
      return u;
    }
    queueToolIcon(numT);
  }
  if (!atlas.cv || !FACE_TILES[t]) return '';
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const ft = FACE_TILES[t];
  if (FLAT.has(t)) {
    g.drawImage(atlas.cv, ft[1] * 16, 0, 16, 16, 0, 0, 32, 32);
  } else {
    const face = (tile, m, shade) => {
      g.save();
      g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      g.drawImage(atlas.cv, tile * 16, 0, 16, 16, 0, 0, 16, 16);
      if (shade) { g.fillStyle = 'rgba(0,0,0,' + shade + ')'; g.fillRect(0, 0, 16, 16); }
      g.restore();
    };
    face(ft[0], [0.875, 0.4375, -0.875, 0.4375, 16, 2], 0);
    face(ft[1], [0.875, 0.4375, 0, 0.875, 2, 9], 0.22);
    face(ft[1], [0.875, -0.4375, 0, 0.875, 16, 16], 0.42);
  }
  const u = c.toDataURL();
  icons.set(t, u);
  return u;
}

// Atlas dışı 16x16 ikonlar (ahşap yapılar). Önbelleklenir.
const ovCv = new Map();
export const hasIcon = t => ICON_PX[Number(t)] !== undefined;
export function iconCanvas(t) {
  const id = Number(t), px = ICON_PX[id];
  if (!px) return null;
  if (ovCv.has(id)) return ovCv.get(id);
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d'), img = g.createImageData(16, 16), d = img.data;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const col = px(x, y);
    if (!col) continue;
    const i = (y * 16 + x) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  ovCv.set(id, c);
  return c;
}
