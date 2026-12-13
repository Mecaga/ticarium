// DOSYA: js/game/handview.js
import { TYPES, BOXES } from '../world/world.js';
import { FACE_TILES, atlas, isFlat, iconCanvas, hasIcon } from '../world/textures.js';
import { onBlockLoad, ICON_ITEM } from '../world/textures/blockmap.js';
import { G } from '../core/state.js';
import { eco } from './economy.js';
import { isCreative } from './creative.js';
import { P } from '../entities/player.js';
import { isDead } from '../entities/health.js';
import { cam } from './camview.js';

const T = 16;
const root = new THREE.Group();
let cameraObj = null, curId = -1, mesh = null, swingT = 0;
const cache = new Map();
const pngPix = new Map();
const pngLoading = new Set();

function sideTile(t) { const f = FACE_TILES[t]; return f ? f[1] : 0; }

function flatModel(id, customSrc = null) {
  const ic = hasIcon(id) ? iconCanvas(id) : null;
  const src = customSrc
    || (ic ? ic.getContext('2d').getImageData(0, 0, T, T).data
      : atlas.cv.getContext('2d').getImageData(sideTile(id) * 16, 0, 16, 16).data);
  const on = (x, y) => x >= 0 && y >= 0 && x < T && y < T && src[(y * T + x) * 4 + 3] > 100;
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(1 / T, 1 / T, 3 / T);
  const mats = new Map(), col = new THREE.Color();
  const mat = k => { if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: k })); return mats.get(k); };
  const dark = mat(0x1a1410);
  for (let y = -1; y <= T; y++) for (let x = -1; x <= T; x++) {
    let m;
    if (on(x, y)) {
      const i = (y * T + x) * 4;
      col.setRGB(src[i] / 255, src[i + 1] / 255, src[i + 2] / 255);
      m = new THREE.Mesh(geo, mat(col.getHex()));
    } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) {
      m = new THREE.Mesh(geo, dark);   // 1 piksel dış kenar çizgisi
    } else continue;
    m.position.set(x / T - 0.5, 0.5 - y / T, 0);
    g.add(m);
  }
  g.rotation.set(0.1, -0.9, 0.35);
  return g;
}

function blockModel(id) {
  const ft = FACE_TILES[id] || [0, 0, 0];
  const mk = t => {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    c.getContext('2d').drawImage(atlas.cv, t * 16, 0, 16, 16, 0, 0, 16, 16);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    return new THREE.MeshLambertMaterial({ map: tex });
  };
  const side = mk(ft[1]), top = mk(ft[0]), bot = mk(ft[2]);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), [side, side, top, bot, side, side]);
  m.rotation.set(0.2, 0.7, 0);
  const g = new THREE.Group(); g.add(m);
  return g;
}

function ensureItemPng(id, path) {
  if (!path || pngPix.has(id) || pngLoading.has(path)) return;
  pngLoading.add(path);
  const img = new Image();
  img.onload = () => {
    pngLoading.delete(path);
    const cv = document.createElement('canvas');
    cv.width = cv.height = T;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, T, T);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, T, T);
    pngPix.set(id, ctx.getImageData(0, 0, T, T).data);
    cache.delete(id);
    if (curId === id) curId = -1;
  };
  img.onerror = () => { pngLoading.delete(path); };
  img.src = path;
}

function build(id) {
  if (cache.has(id)) return cache.get(id);
  const path = ICON_ITEM[id] ? 'js/world/textures/blocks/' + ICON_ITEM[id] + '/icon.png' : null;
  if (path) ensureItemPng(id, path);
  let m;
  try {
    if (pngPix.has(id)) m = flatModel(id, pngPix.get(id));
    else m = (isFlat(id) || hasIcon(id)) ? flatModel(id) : blockModel(id);
  } catch (e) { m = null; }
  cache.set(id, m);
  return m;
}

let rt = 0;
const refresh = () => { clearTimeout(rt); rt = setTimeout(() => { cache.clear(); curId = -1; }, 250); };
onBlockLoad(refresh);
setInterval(() => { if (eco.sel !== curId && curId !== -1) return; }, 1000);

export const kickHand = () => { swingT = 0.3; };
addEventListener('mousedown', kickHand);
addEventListener('touchstart', e => { if (e.target && e.target.id && /bBreak|bAttack|bPlace/.test(e.target.id)) kickHand(); }, { passive: true });

let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!G.scene) return;
  if (!cameraObj) {
    cameraObj = G.camera;
    if (!cameraObj) return;
    cameraObj.add(root); G.scene.add(cameraObj);
  }
  const id = eco.sel;
  const handOn = localStorage.getItem('bd_hand') !== '0';
  const has = handOn && cam.mode === 0 && G.room && !isDead() && TYPES[id] && (isCreative() || (eco.inv[id] || 0) > 0);
  if (!has || P.riding) { root.visible = false; return; }
  root.visible = true;
  if (id !== curId) {
    if (mesh) root.remove(mesh);
    curId = id;
    const src = build(id);
    mesh = src ? src.clone() : null;
    if (mesh) root.add(mesh);
  }
  swingT = Math.max(0, swingT - dt);
  const s = Math.sin((1 - swingT / 0.3) * Math.PI) * (swingT > 0 ? 1 : 0);
  const sink = P.sneak ? 0.1 : 0;
  root.position.set(0.42, -0.4 - sink - s * 0.1, -0.7 + s * -0.15);
  root.rotation.set(-s * 0.9, 0, 0);
  root.scale.setScalar(0.5);
});
