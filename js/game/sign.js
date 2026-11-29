import { N } from '../world/idtable.js';
import { TYPES, CATS, BOXES, BOXFN, get, set, rebuild, prev, target, solid, faceAt, eachBlock, isPlant } from '../world/world.js';
import { FACE_TILES, tileOf } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { toast, drawHud } from '../ui/ui.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';
import { db, ref, set as fbSet, remove as fbRemove, onValue } from '../core/firebase.js';
import { userName } from '../core/auth.js';

// Tabela: duvara konan, üzerine yazı yazılan blok.
// Yazı odadaysa Firebase'de (rooms/<kod>/signs), tek oyuncuysa cihazda saklanır.
// Blok değerinin yön bitleri (0-3): tabelanın yaslandığı duvarın yönü.

const SIGN = N.TABELA, SIGN_EYA = N.TABELA_EYA;
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];   // 0 kuzey, 1 doğu, 2 güney, 3 batı

// ---- Kayıtlar ve tarif ----
TYPES[SIGN] = { name: 'Tabela bloğu', color: 0x8c6434, base: 20 };
TYPES[SIGN_EYA] = { name: 'Tabela', color: 0x8c6434, base: 20 };
for (const id of [SIGN, SIGN_EYA]) { eco.inv[id] = eco.inv[id] || 0; eco.raw[id] = 20; eco.trend[id] = 0; }
if (!FACE_TILES[SIGN]) FACE_TILES[SIGN] = [tileOf('planks'), tileOf('planks'), tileOf('planks')];
if (!FACE_TILES[SIGN_EYA]) FACE_TILES[SIGN_EYA] = [tileOf('stick'), tileOf('stick'), tileOf('stick')];
if (!CATS[0][1].includes(SIGN)) CATS[0][1].push(SIGN);
if (!CATS[4][1].includes(SIGN_EYA)) CATS[4][1].push(SIGN_EYA);
RECIPES.push({ out: [SIGN_EYA, 3], pat: [[N.TAHTA, N.TAHTA, N.TAHTA], [N.TAHTA, N.TAHTA, N.TAHTA], [0, N.CUBUK, 0]] });

// Duvar plakası: duvarın olduğu yönde (f), 0.25–0.85 yükseklikte ince levha. Çarpışma da bu kutu.
const PLATE = [
  [0.05, 0.25, 0, 0.95, 0.85, 0.125],
  [0.875, 0.25, 0.05, 1, 0.85, 0.95],
  [0.05, 0.25, 0.875, 0.95, 0.85, 1],
  [0, 0.25, 0.05, 0.125, 0.85, 0.95]
];
BOXES[SIGN] = PLATE[0];
BOXFN[SIGN] = (x, y, z, f) => [PLATE[f & 3]];

const commit = (x, y, z, v) => { recordChange(x, y, z, v); if (G.online) G.online.sendBlock(x, y, z, v); };
export const isSign = t => t === SIGN;

// ---- Yazı saklama ----
const online = () => !!(G.room && !G.room.solo && G.room.code);
const LOCAL = 'bd_signs_solo';
const localMap = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '{}') || {}; } catch (e) { return {}; } };
const saveLocal = m => { try { localStorage.setItem(LOCAL, JSON.stringify(m)); } catch (e) {} };

let remote = {}, unsub = null, subKey = '';
setInterval(() => {   // odaya girince yazıları dinler, çıkınca bırakır
  const k = online() ? G.room.code : '';
  if (k === subKey) return;
  if (unsub) { unsub(); unsub = null; }
  subKey = k; remote = {};
  if (k) unsub = onValue(ref(db, 'rooms/' + k + '/signs'), s => {
    const v = s.val() || {}, next = {};
    for (const id in v) next[id.replace(/_/g, ',')] = v[id] || {};
    remote = next;
  });
}, 1000);

const textOf = key => (online() ? ((remote[key] && remote[key].t) || '') : (localMap()[key] || ''));

function setText(key, txt) {
  if (online()) {
    const r = ref(db, 'rooms/' + G.room.code + '/signs/' + key.replace(/,/g, '_'));
    (txt ? fbSet(r, { t: txt, by: userName || '', n: Date.now() }) : fbRemove(r))
      .catch(() => toast('Yazı kaydedilemedi'));
    return;
  }
  const m = localMap();
  if (txt) m[key] = txt; else delete m[key];
  saveLocal(m);
}

// ---- Yerleştirme ve düzenleme ----
export function placeSign() {
  if (!prev || !target) return toast('Tabelayı bir duvara bakarak koy');
  const [x, y, z] = prev, [tx, ty, tz] = target;
  let f = -1;
  if (ty === y) for (let d = 0; d < 4; d++) if (tx - x === DX[d] && tz - z === DZ[d]) f = d;
  if (f < 0) return toast('Tabelayı bir duvara bakarak koy');
  if (!solid(tx, ty, tz)) return toast('Tabelanın arkasında duvar olmalı');
  const here = get(x, y, z);
  if (here !== 0 && !isPlant(here)) return toast('Buraya konmaz');
  if (!isCreative() && (eco.inv[SIGN_EYA] || 0) < 1) return toast('Tabela yok');
  const v = SIGN | (f << 8);
  set(x, y, z, v); commit(x, y, z, v);
  setText(x + ',' + y + ',' + z, '');   // eski yazı kalmasın
  if (!isCreative()) eco.inv[SIGN_EYA]--;
  sfx.place(); rebuild(); drawHud();
  toast('Tabelaya bakıp Koy ile yazı yaz');
}

// Tabelaya (eğilmeden) bakıp Koy: yazı kutusu açılır
export function editSign(p) {
  const [x, y, z] = p, key = x + ',' + y + ',' + z;
  const txt = window.prompt('Tabela yazısı (en fazla 24 harf, iki satır için | koy):', textOf(key));
  if (txt === null) return;
  const clean = String(txt).replace(/[ \t]+/g, ' ').trim().slice(0, 24);
  setText(key, clean);
  toast(clean ? '🪧 Yazı kaydedildi' : '🪧 Yazı silindi');
}

// ---- Görünüm: yazılı tabelanın önüne yazı düzlemi ----
const views = new Map();   // "x,y,z" -> { mesh, tex, sig }

function drawText(txt) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c99a5b'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#5b3a1e'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
  g.fillStyle = '#2b1a0c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = String(txt).split('|').slice(0, 2);
  lines.forEach((l, i) => {
    let fs = lines.length === 1 ? 44 : 34;
    do { g.font = 'bold ' + fs + 'px sans-serif'; if (g.measureText(l).width <= 230) break; fs -= 2; } while (fs > 10);
    g.fillText(l, 128, lines.length === 1 ? 64 : 42 + i * 44);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  return tex;
}

function dropView(key) {
  const v = views.get(key);
  if (!v) return;
  if (G.scene) G.scene.remove(v.mesh);
  v.mesh.geometry.dispose(); v.mesh.material.dispose(); v.tex.dispose();
  views.delete(key);
}

function showView(key, x, y, z, f, txt) {
  const sig = txt + '|' + f, cur = views.get(key);
  if (cur && cur.sig === sig) return;
  dropView(key);
  if (!txt || !G.scene) return;
  const tex = drawText(txt);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.46),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  mesh.position.set(x + 0.5 + DX[f] * 0.37, y + 0.6, z + 0.5 + DZ[f] * 0.37);   // plakanın önüne
  mesh.rotation.y = Math.atan2(-DX[f], -DZ[f]);                                 // oyuncuya bakar
  G.scene.add(mesh);
  views.set(key, { mesh, tex, sig });
}

function scan() {
  if (!G.scene) return;
  const seen = new Set();
  eachBlock([SIGN], (x, y, z) => {
    const key = x + ',' + y + ',' + z;
    seen.add(key);
    showView(key, x, y, z, faceAt(x, y, z) & 3, textOf(key));
  });
  for (const k of [...views.keys()]) if (!seen.has(k)) dropView(k);
}
setInterval(scan, 1000);
