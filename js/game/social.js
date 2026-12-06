// DOSYA: js/game/social.js
import { db, ref, get as fbGet, set as fbSet, update, remove, onValue } from '../core/firebase.js';
import { uid, userName } from '../core/auth.js';
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { hurt } from '../entities/health.js';
import { TYPES, get as blockAt, set as setBlock, rebuild, isLoaded, surfaceY, target, YMIN, H } from '../world/world.js';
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
  fbSet(ref(db, rk('cmd/' + to)), { ...msg, ts: Date.now() })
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
  const y1 = Math.max(YMIN, Math.min(p1[1], p2[1])), y2 = Math.min(H - 1, Math.max(p1[1], p2[1]));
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

// ---- Komut tablosu ----
const CMD = {};
const usage = m => say('ℹ ' + m);   // yalnızca yazanın sohbetinde
const pickMe = async () => { await roster(); return cache; };

CMD['/yardim'] = () => UI.helpPanel(HELP);

CMD['/konum'] = () => say('📍 X ' + Math.floor(P.x) + ' · Y ' + Math.floor(P.y) + ' · Z ' + Math.floor(P.z));

CMD['/zar'] = a => {
  const n = Math.max(2, Math.min(100, parseInt(a[0], 10) || 6));
  shout('🎲 ' + (userName || 'Oyuncu') + ' zar attı: ' + (1 + Math.floor(Math.random() * n)) + ' (1-' + n + ')');
};

CMD['/say'] = a => {
  const m = a.join(' ').slice(0, 120);
  if (!m) return usage('Kullanım: /say mesajın');
  shout((userName || 'Oyuncu') + ': ' + m);
};

CMD['/bilgi'] = async () => {
  const hava = ['☀️ açık', '🌧️ yağmur', '⛈️ fırtına'][weatherKind()] || '?', saat = gameClock();
  if (!inRoom()) return say('🏠 Solo dünya · saat ' + saat + ' · hava ' + hava);
  const n = (await roster()).length;
  say('🏠 Oda ' + G.room.code + ' · ' + n + ' oyuncu · saat ' + saat + ' · hava ' + hava);
};

CMD['/oyuncular'] = async () => {
  if (!inRoom()) return usage('Çok oyunculu odada değilsin');
  const l = await roster();
  say('👥 ' + l.length + ' oyuncu: ' + l.map(p => p.name + (p.me ? ' (sen)' : '')).join(', '));
};

CMD['/tepe'] = () => {
  if (P.riding) return usage('Araçtayken ışınlanamazsın');
  const x = Math.floor(P.x), z = Math.floor(P.z), y = surfaceY(x, z);
  if (y < 0) return usage('Üstünde blok yok');
  P.y = y + 1; P.vy = 0; P.fallY = P.y;
  say('⬆ En üste çıktın');
};

// pos1/pos2: durduğun yerin bloğu (ayağının altı)
const setPos = k => () => {
  POS[k] = [Math.floor(P.x), Math.floor(P.y) - 1, Math.floor(P.z)];
  say('📌 pos' + k + ' = ' + POS[k].join(' '));
};
CMD['/pos1'] = setPos(1);
CMD['/pos2'] = setPos(2);

CMD['/fill'] = () => {
  if (!gm1()) return usage('🔒 /fill için oda sahibi ya da GM1 olmalısın');
  UI.fillPanel(ctx, {
    a: POS[1] ? 'pos1' : '', b: POS[2] ? 'pos2' : '',
    run: (a, b, t, m) => {
      const e = fillCheck(a, b, t);
      if (e) return say('⚠ ' + e);
      doFill(resolvePos(a), resolvePos(b), t, m);
    }
  });
};

CMD['/setblock'] = () => {
  if (!gm1()) return usage('🔒 /setblock için oda sahibi ya da GM1 olmalısın');
  UI.setblockPanel(ctx, {
    xyz: feet().join(' '),
    run: (c, t) => {
      const [x, y, z] = c;
      if (!isLoaded(x, z) || y < YMIN || y >= H) return say('⚠ Konum geçersiz ya da yüklü değil');
      if (t !== 0 && inPlayer(x, y, z)) return say('⚠ Oyuncunun içine blok konmaz');
      setBlock(x, y, z, t); recordChange(x, y, z, t);
      if (G.online) G.online.sendBlock(x, y, z, t);
      rebuild(2);
      say('🧱 /setblock: ' + x + ' ' + y + ' ' + z + ' → ' + nameOf(t));
    }
  });
};

async function playersOrLocal() {
  const l = await pickMe();
  return l;
}

const killCmd = async () => {
  if (!inRoom()) return usage('Bu komut çok oyunculu odada çalışır');
  if (!gm1()) return usage('🔒 /kill için oda sahibi ya da GM1 olmalısın');
  await playersOrLocal();
  UI.pickPanel(ctx, {
    title: '💀 Kimi öldürelim?', delay: 1000, hint: "Onayla'dan 1 sn sonra",
    run: id => {
      const p = cache.find(q => q.id === id);
      if (!p) return say('⚠ Oyuncu bulunamadı');
      if (p.me) { hurt(9999, { name: 'Komut' }); }
      else send(id, { k: 'kil', by: userName || 'Oda' });
      shout('💀 ' + (userName || 'Oyuncu') + ', ' + p.name + ' adlı oyuncuyu öldürdü');
    }
  });
};
CMD['/kill'] = killCmd;
CMD['/kil'] = killCmd;

CMD['/hg'] = async () => {
  if (!inRoom()) return usage('Bu komut çok oyunculu odada çalışır');
  if (!host()) return usage('🔒 /hg sadece oda sahibine açık');
  await playersOrLocal();
  UI.pickPanel(ctx, {
    title: '👋 Kimi karşılayalım?',
    run: id => { if (id === uid) big('Hoşgeldin reis 😎'); else send(id, { k: 'hg' }); }
  });
};

// Işınlama: a gidecek, b gidilecek. Her iki komut aynı paneli açar.
const tpCmd = who => async () => {
  if (!inRoom()) return usage('Işınlama çok oyunculu odada çalışır');
  if (!gm1()) return usage('🔒 Işınlama için oda sahibi ya da GM1 olmalısın');
  await playersOrLocal();
  UI.tpPanel(ctx, {
    a: who === 'tp' ? uid : '', b: who === 'here' ? uid : '',
    run: (a, b) => {
      const pb = cache.find(q => q.id === b), pa = cache.find(q => q.id === a);
      if (!pa || !pb) return say('⚠ Oyuncu bulunamadı');
      const tgt = b === uid ? { x: P.x, y: P.y, z: P.z } : pb;
      if (typeof tgt.x !== 'number') return say('⚠ ' + pb.name + ' konumu bilinmiyor');
      if (a === uid) startTp(tgt.x, tgt.y, tgt.z);
      else send(a, { k: 'tp', x: tgt.x, y: tgt.y, z: tgt.z });
      say('🌀 ' + pa.name + ' → ' + pb.name + ' ışınlanıyor');
    }
  });
};
CMD['/tp'] = tpCmd('tp');
CMD['/tphere'] = tpCmd('here');

CMD['/give'] = async () => {
  if (!inRoom()) return usage('Bu komut çok oyunculu odada çalışır');
  if (!gm1()) return usage('🔒 /give için oda sahibi ya da GM1 olmalısın');
  await playersOrLocal();
  UI.givePanel(ctx, {
    run: (id, t, c) => {
      const p = cache.find(q => q.id === id);
      if (!p) return say('⚠ Oyuncu bulunamadı');
      if (id === uid) { addItem(t, c, null); drawHud(); }
      else send(id, { k: 'give', t, c });
      say('🎁 ' + p.name + ' için ' + c + ' × ' + nameOf(t) + ' gönderildi');
    }
  });
};

CMD['/temizle'] = async () => {
  if (!inRoom()) return usage('Bu komut çok oyunculu odada çalışır');
  if (!gm1()) return usage('🔒 /temizle için oda sahibi ya da GM1 olmalısın');
  await playersOrLocal();
  UI.pickPanel(ctx, {
    title: '🧹 Kimin çantası boşalsın?',
    run: id => {
      if (id === uid) clearBag(); else send(id, { k: 'clear' });
      say('🧹 Çanta boşaltma gönderildi');
    }
  });
};

CMD['/duyuru'] = () => {
  if (!host()) return usage('🔒 /duyuru sadece oda sahibine açık');
  UI.duyuruPanel(ctx, {
    run: async m => {
      big(m); say('📢 ' + m);
      if (inRoom()) {
        shout('📢 DUYURU: ' + m);
        (await roster()).filter(p => !p.me).forEach(p => send(p.id, { k: 'duyuru', m }));
      }
    }
  });
};

// ---- Ekran yazısı, ışınlanma, çanta ----
function big(m) { UI.banner(m, 6000); }
function clearBag() { for (const k of Object.keys(eco.inv)) eco.inv[k] = 0; drawHud(); }

let tpBusy = false;
function startTp(x, y, z) {
  if (tpBusy || P.riding) return;
  tpBusy = true;
  let n = 3;
  UI.banner('🌀 Işınlanıyorsunuz... ' + n, 1100);
  const t = setInterval(() => {
    n--;
    if (n > 0) return UI.banner('🌀 Işınlanıyorsunuz... ' + n, 1100);
    clearInterval(t);
    P.x = x; P.y = y; P.z = z; P.vy = 0; P.fallY = y; P.ground = false; P.kx = P.kz = 0;
    tpBusy = false;
  }, 1000);
}

// ---- Gelen komutlar ----
let lastT = 0, subKey = '', unsubCmd = null;
function handle(k, v) {
  if (!v || v.ts === lastT) return;
  lastT = v.ts;
  remove(ref(db, 'rooms/' + k + '/cmd/' + uid)).catch(() => {});
  if (Date.now() - (v.ts || 0) > 15000) return;
  if (v.k === 'kil') hurt(9999, { name: 'Komut' });
  else if (v.k === 'hg') big('Hoşgeldin reis 😎');
  else if (v.k === 'duyuru') { big(String(v.m || '')); say('📢 ' + v.m); }
  else if (v.k === 'tp') startTp(v.x, v.y, v.z);
  else if (v.k === 'give') {
    if (!canAdd(v.t, v.c)) return say('🎒 Çanta dolu, eşya verilemedi');
    addItem(v.t, v.c, null); drawHud();
    say('🎁 ' + v.c + ' × ' + nameOf(v.t) + ' aldın');
  } else if (v.k === 'clear') { clearBag(); say('🧹 Çantan boşaltıldı'); }
}
setInterval(() => {
  const k = (inRoom() && uid) ? G.room.code : '';
  if (k === subKey) return;
  if (unsubCmd) { unsubCmd(); unsubCmd = null; }
  subKey = k; lastT = 0;
  if (k) unsubCmd = onValue(ref(db, 'rooms/' + k + '/cmd/' + uid), s => handle(k, s.val()));
}, 1000);

// ---- Yardım listesi ----
const HELP = [
  ['/fill', 'Panel açar: iki konum, blok ve mod seçilir, onaylanınca doldurur'],
  ['/setblock', 'Panel açar: konum ve blok seçilir'],
  ['/pos1  /pos2', 'Durduğun konumu kaydeder'],
  ['/tp  /tphere', 'Panel: kim kimin yanına ışınlansın'],
  ['/kill  /kil', 'Panel: oyuncu seçilir, 1 sn sonra ölür'],
  ['/hg', 'Panel: karşılama yazısı gösterir (oda sahibi)'],
  ['/give', 'Panel: alıcı, eşya ve adet seçilir'],
  ['/temizle', 'Panel: seçilen oyuncunun çantasını boşaltır'],
  ['/duyuru', 'Panel: herkese duyuru (oda sahibi)'],
  ['/say mesaj', 'Odaya mesaj yazar'],
  ['/zar [n]', 'Zar atar'],
  ['/konum  /bilgi  /oyuncular  /tepe', 'Bilgi komutları'],
  ['/yagmur  /firtina  /hava', 'Hava (oda sahibi ya da GM1)'],
  ['/gm0 /gm1 /gm2 /gunduz /gece /konfeti /ver /ev /hiz', 'Eski komutlar']
];

// ---- Enter ile komut çalıştırma ----
async function run(text) {
  const parts = text.split(/\s+/), f = CMD[parts[0].toLowerCase()];
  if (!f) return;
  try { await f(parts.slice(1)); }
  catch (err) { say('⚠ Komut hatası: ' + (err && err.message ? err.message : err)); }
}
document.addEventListener('keydown', e => {
  if (e.isComposing || (e.key !== 'Enter' && e.keyCode !== 13)) return;
  const el = e.target;
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
  const text = String(el.value || '').trim();
  if (text.charAt(0) !== '/' || !CMD[text.split(/\s+/)[0].toLowerCase()]) return;
  e.preventDefault(); e.stopImmediatePropagation();
  el.value = '';
  run(text);
}, true);

export function socialCmd(cmd) {
  const text = String(cmd || '').trim(), w = text.split(/\s+/)[0].toLowerCase();
  if (!CMD[w]) return null;
  run(text);
  return [];
}
