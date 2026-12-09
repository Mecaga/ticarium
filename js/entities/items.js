// DOSYA: js/entities/items.js
import { N } from '../world/idtable.js';
import { solid, atlas, TYPES, isLoaded } from '../world/world.js';
import { isFlat, FACE_TILES, iconCanvas, hasIcon } from '../world/textures.js';
import { TOOL_MAP } from '../world/textures/map.js';
import { PNG_NAME, BLOCK_FACES, faceTexture, onBlockLoad } from '../world/textures/blockmap.js';
import { eco } from '../game/economy.js';
import { P } from './player.js';
import { drawHud, toast } from '../ui/ui.js';
import { canAdd, addItem } from '../game/inventory.js';
import { isCreative } from '../game/creative.js';
import { isGear, MAXDUR, takeInstance } from '../game/gear.js';

export const hooks = { push: null, take: null, expire: null, myId: '' };

// Düz PNG eşyalar: eşya numarası -> js/world/textures/ altındaki yol (uzantısız).
// Alet tabloları (TOOL_MAP) otomatik eklenir. Yeni düz eşyanın PNG'sini buraya yaz.
const ITEM_PNG = {
  [N.KOMUR]: 'blocks/coal/icon',
  [N.DEMIR_KULCE]: 'blocks/iron_ingot/icon',
  [N.ALTIN_KULCE]: 'blocks/gold_ingot/icon',
  [N.ELMAS]: 'blocks/diamond/icon',
};
const pngPath = t => {
  if (ITEM_PNG[t]) return 'js/world/textures/' + ITEM_PNG[t] + '.png';
  if (TOOL_MAP[t]) return 'js/world/textures/' + TOOL_MAP[t][0] + '/' + TOOL_MAP[t][1] + '.png';
  return null;
};

const st = document.createElement('style');
st.textContent = '#bDrop{right:18px;bottom:234px;font-size:22px;background:#6a1b9acc}';
document.head.appendChild(st);

let group, cubeMat, sprMat, lastFull = 0;
const cubeGeo = {}, sprGeo = {};
const list = new Map();
let seq = 0;

// Düz PNG önbelleği: eşya numarası -> { mat, geo } | null
const pngCache = new Map();
const pngLoading = new Set();

// Blok PNG önbelleği: eşya numarası -> 6 materyal | null (hazır değilse null, sonra tekrar denenir)
const boxCache = new Map();
let boxGeo = null;

const sideTile = t => { const f = FACE_TILES[t], v = f ? f[1] : undefined; return Number.isInteger(v) ? v : 0; };

export function initItems(scene) {
  group = new THREE.Group();
  scene.add(group);
  cubeMat = new THREE.MeshLambertMaterial({ map: atlas.tex, alphaTest: 0.5 });
  crisp(atlas.tex);
  sprMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // Bir blok yüzü PNG'si yüklenince, yerdeki aynı türdeki blok eşyaları PNG yüzlerine geçer
  onBlockLoad(key => {
    if (key.endsWith('/icon')) return;
    const name = key.split('/')[0];
    for (const it of list.values()) {
      if (!it.flat && !it.png && PNG_NAME[it.t] === name) swapToBox(it);
    }
  });
}

function cubeGeometry(t) {
  if (cubeGeo[t]) return cubeGeo[t];
  const g = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  const uv = g.attributes.uv, tile = sideTile(t);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (tile + 0.02 + uv.getX(i) * 0.96) / atlas.T, 0.02 + uv.getY(i) * 0.96);
  }
  return (cubeGeo[t] = g);
}

function spriteGeometry(t) {
  if (sprGeo[t]) return sprGeo[t];
  const ic = iconCanvas(t);
  const px = ic ? ic.getContext('2d').getImageData(0, 0, 16, 16).data : atlas.cv.getContext('2d').getImageData(sideTile(t) * 16, 0, 16, 16).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 16 && px[(y * 16 + x) * 4 + 3] > 100;
  const S = 0.5 / 16, D = S * 2, pos = [], col = [], ind = [];
  let n = 0;
  const quad = (a, b, c, d, r, g, bl, sh) => {
    for (const p of [a, b, c, d]) { pos.push(p[0], p[1], p[2]); col.push(r * sh, g * sh, bl * sh); }
    ind.push(n, n + 1, n + 2, n, n + 2, n + 3);
    n += 4;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!on(x, y)) continue;
    const i = (y * 16 + x) * 4, r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
    const x0 = (x - 8) * S, x1 = x0 + S, y1 = (8 - y) * S, y0 = y1 - S, z0 = -D / 2, z1 = D / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], r, g, b, 1);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], r, g, b, 0.75);
    if (!on(x - 1, y)) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], r, g, b, 0.85);
    if (!on(x + 1, y)) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], r, g, b, 0.85);
    if (!on(x, y - 1)) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], r, g, b, 0.95);
    if (!on(x, y + 1)) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], r, g, b, 0.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(ind);
  geo.computeVertexNormals();
  return (sprGeo[t] = geo);
}

// PNG piksellerinden 1 piksel kalınlıklı hacim. Ön yüz 1.0, arka 0.8, kenarlar 0.55–0.65.
function buildThickGeometry(img) {
  const W = img.width, H = img.height;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g2 = cv.getContext('2d');
  g2.drawImage(img, 0, 0, W, H);
  const px = g2.getImageData(0, 0, W, H).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 100;

  const S = 0.42 / Math.max(W, H);
  const D = S;
  const pos = [], uv = [], col = [], ind = [];
  let n = 0;
  const quad = (a, b, c, d, u0, v0, u1, v1, sh, flip) => {
    const ps = [a, b, c, d];
    const uvs = flip ? [[u1, v1], [u0, v1], [u0, v0], [u1, v0]] : [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    for (let k = 0; k < 4; k++) {
      pos.push(ps[k][0], ps[k][1], ps[k][2]);
      uv.push(uvs[k][0], uvs[k][1]);
      col.push(sh, sh, sh);
    }
    ind.push(n, n + 1, n + 2, n, n + 2, n + 3);
    n += 4;
  };

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!on(x, y)) continue;
    const x0 = (x - W / 2) * S, x1 = x0 + S;
    const y1 = (H / 2 - y) * S, y0 = y1 - S;
    const z0 = -D / 2, z1 = D / 2;
    const u0 = x / W, u1 = (x + 1) / W, v0 = 1 - (y + 1) / H, v1 = 1 - y / H;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], u0, v0, u1, v1, 1.0, false);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], u0, v0, u1, v1, 0.8, true);
    const su0 = u0 + 0.001, sv0 = v0 + 0.001, su1 = u1 - 0.001, sv1 = v1 - 0.001;
    if (!on(x - 1, y)) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], su0, sv0, su1, sv1, 0.6, false);
    if (!on(x + 1, y)) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], su0, sv0, su1, sv1, 0.6, false);
    if (!on(x, y - 1)) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], su0, sv0, su1, sv1, 0.65, false);
    if (!on(x, y + 1)) quad([x
