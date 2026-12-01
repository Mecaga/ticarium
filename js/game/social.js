import { db, ref, get as fbGet, set as fbSet, update, remove, onValue } from '../core/firebase.js';
import { uid, userName } from '../core/auth.js';
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { hurt } from '../entities/health.js';
import { TYPES, get as blockAt, set as setBlock, rebuild, isLoaded, surfaceY, target } from '../world/world.js';
import { gameClock } from '../world/sky.js';
import { eco } from './economy.js';
import { addItem, canAdd } from './inventory.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { weatherKind } from './weather.js';
import { toast, drawHud } from '../ui/ui.js';
import * as UI from './cmdpanel.js';

// Komut merkezi (sürüm 2). Sonuçlar sohbete yazılır, yanlış kullanım yalnızca yazanın sohbetinde görünür.
// Kaldırılanlar: /gamemode, /saat, /pvp.

const inRoom = () => !!(G.room && !G.room.solo && G.room.code);
const host = () => !!(G.room && (G.room.solo || G.room.isOwner));
const gm1 = () => host() || isCreative();
const rk = p => 'rooms/' + G.room.code + '/' + p;
const fold = s => String(s).toLocaleLowerCase('tr')
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/\s+/g, ' ').trim();
const nameOf = id => (TYPES[id] && TYPES[id].name) || 'Eşya ' + id;

// ---- Sohbete yerel satır (yalnızca yazan görür) ----
const localLog = [];
function say(msg) {
  localLog.push(msg);
  try {
    const c = window.__chatLocal;
    if (typeof c === 'function') return c(msg);
  } catch (e) {}
  toast(msg);
  UI.banner(msg, 7000);
}
// Odaya herkese görünür mesaj
function shout(msg) {
  if (inRoom() && G.online && typeof G.online.sendChat === 'function') G.online.sendChat(msg);
  else say(msg);
}

// ---- Ağ ----
function send(to, msg) {
  fbSet(ref(db, rk('cmd/' + to)), { ...msg, t: Date.now() })
    .catch(() => say('⚠ Komut gönderilemedi (Firebase kuralını kontrol et)'));
}
let cache = [], cacheT = 0;
async function roster() {
  if (!inRoom()) return [{ id: uid || 'ben', name: userName || 'Ben', me: true }];
  const snap = await fbGet(ref(db, rk('players')));
  const out = [];
  snap.forEach(c => {
    const v = c.val() || {};
    out.push({ id: c.key, name: String(v.name || '?'), x: v.x, y: v.y, z: v.z, dead: !!v.dead, gm: v.gm, me: c.key === uid });
  });
  cache = out; cacheT = Date.now();
  return out;
}

// ---- Koordinat ve blok yardımcıları ----
const POS = { 1: null, 2: null };
function parseXYZ(t) {
  const a = String(t).trim().split(/\s+/);
  if (a.length !== 3) return null;
  const base = [Math.floor(P.x), Math.floor(P.y), Math.floor(P.z)], out = [];
  for (let i = 0; i < 3; i++) {
    if (a[i] === '~') out.push(base[i]);
    else if (/^~-?\d+$/.test(a[i])) out.push(base[i] + parseInt(a[i].slice(1), 10));
    else if (/^-?\d+$/.test(a[i])) out.push(parseInt(a[i], 10));
    else return null;
  }
  return out;
}
function resolvePos(s) {
  const q = fold(s);
  if (q === 'pos1') return POS[1];
  if (q === 'pos2') return POS[2];
  return parseXYZ(s);
}
const feet = () => [Math.floor(P.x), Math.floor(P.y), Math.floor(P.z)];
const MAXVOL = 2048;
const inPlayer = (x, y, z) => P.x + 0.3 > x && P.x - 0.3 < x + 1 && P.z + 0.3 > z && P.z - 0.3 < z + 1 && P.y + 1.7 > y && P.y < y + 1;

function blockList() {
  const out = [{ id: 0, name: 'Hava (sil)' }];
  for (const k of Object.keys(TYPES)) {
    const id = +k;
    if (id < 1 || id >= 256 || (id >= 240) || id === 160 || id === 161) continue;
    out.push({ id, name: TYPES[id].name });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}
function itemList() {
  return Object.keys(TYPES).map(Number).filter(id => id > 0 && id !== 161 && !(id >= 240 && id <= 255))
    .map(id => ({ id, name: TYPES[id].name })).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

function fillCheck(a, b, t) {
  const p1 = resolvePos(a), p2 = resolvePos(b);
  if (!p1) return '1. konum geçersiz (pos1 kayıtlı mı?)';
  if (!p2) return '2. konum geçersiz (pos2 kayıtlı mı?)';
  if (t === undefined || t === null || Number.isNaN(t)) return 'Blok seç';
  const vol = (Math.abs(p1[0] - p2[0]) + 1) * (Math.abs(p1[1] - p2[1]) + 1) * (Math.abs(p1[2] - p2[2]) + 1);
  if (vol > MAXVOL) return 'En fazla ' + MAXVOL + ' blok (bu ' + vol + ')';
  return '';
}

function doFill(p1, p2, t, mode) {
  const x1 = Math.min(p1[0], p2[0]), x2 = Math.max(p1[0], p2[0]);
  const z1 = Math.min(p1[2], p2[2]), z2 = Math.max(p1[2], p2[2]);
  const y1 = Math.max(0, Math.min(p1[1], p2[1])), y2 = Math.min(31, Math.max(p1[1], p2[1]));
  const cells = [];
  let skip = 0;
  for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) for (let z = z1; z <= z2; z++) {
    if (!isLoaded(x, z)) { skip++; continue; }
    const edge = x === x1 || x === x2 || y === y1 || y === y2 || z === z1 || z === z2, cur = blockAt(x, y, z);
    let want = null;
    if (mode === 'replace') want = t;
    else if (mode === 'keep') { if (cur === 0) want = t; }
    else if (mode === 'hollow') want = edge ? t : 0;
    else if (edge) want = t;
    if (want === null || want === cur) continue;
    if (want !== 0 && inPlayer(x, y, z)) { skip++; continue; }
    cells.push([x, y, z, want]);
  }
  for (const [x, y, z, v] of cells) {
    setBlock(x, y, z, v); recordChange(x, y, z, v);
    if (G.online) G.online.sendBlock(x, y, z, v);
  }
  rebuild(4);
  say('🧱 /fill: ' + cells.length + ' blok ' + nameOf(t) + (skip ? ' · ' + skip + ' atlandı' : ''));
}

const ctx = {
  players: () => cache,
  items: itemList,
  blocks: blockList,
  nameOf,
  coords: parseXYZ,
  checkFill: fillCheck,
  posHint: () => 'pos1: ' + (POS[1] ? POS[1].join(' ') : 'kayıtlı değil') + ' · pos2: ' + (POS[2] ? POS[2].join(' ') : 'kayıtlı değil'),
  feetText: () => feet().join(' '),
  defaultBlock: () => N_TAS
};
const N_TAS = 3;
