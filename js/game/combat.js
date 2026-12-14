// DOSYA: js/game/combat.js
import { N } from '../world/idtable.js';
import { TYPES, solid } from '../world/world.js';
import { db, ref, push, remove, onValue } from '../core/firebase.js';
import { uid, userName } from '../core/auth.js';
import { G } from '../core/state.js';
import { P, knock } from '../entities/player.js';
import { hurt, isDead } from '../entities/health.js';
import { dropItems } from '../entities/items.js';
import * as MOB from '../entities/mobs.js';
import * as GEAR from './gear.js';
import * as SPD from './spider.js';
import * as UND from './undead.js';
import { fishList, hitFish } from './fish.js';
import { eco } from './economy.js';
import { isCreative } from './creative.js';
import { toast } from '../ui/ui.js';
import { sfx } from '../core/sound.js';
import { shieldDmg } from './shield.js';
import { addXp } from './xp.js';

// Vuruş sistemi. actions.js içindeki attack() ve F tuşu buraya gelir.
// Sıra: ışının çarptığı en yakın canavar ya da oyuncu, yoksa hayvan. İkisi de varsa en yakına vurulur.
// Yönetici cihaz canavara doğrudan vurur. Diğer cihazlar Firebase üzerinden iletir:
//   rooms/<kod>/mhits        uzak cihaz -> yönetici (canavar)
//   rooms/<kod>/phits/<uid>  vuran -> vurulan (PvP)
// SPD ve UND namespace import: köprü fonksiyonu eksikse oyun çökmez, yalnızca o hedef vurulamaz.

const REACH = 4.2, ANIMAL_RANGE = 4.8, COOLDOWN = 350;

// Eşya başına hasar. Eşya yoksa (boş el) 1.
const DMG = {};
[[N.AHSAP_KILIC, 3], [N.TAS_KILIC, 4], [N.DEMIR_KILIC, 5], [N.ELMAS_KILIC, 6],
 [N.AHSAP_BALTA, 2], [N.TAS_BALTA, 3], [N.DEMIR_BALTA, 4], [N.ELMAS_BALTA, 5],
 [N.AHSAP_KAZMA, 2], [N.TAS_KAZMA, 3], [N.DEMIR_KAZMA, 4], [N.ELMAS_KAZMA, 5],
 [N.AHSAP_KUREK, 2], [N.TAS_KUREK, 2], [N.DEMIR_KUREK, 3], [N.ELMAS_KUREK, 4]]
  .forEach(([t, d]) => { DMG[t] = d; });
const dmgOf = t => DMG[t] || 1;

const owner = () => !!(G.room && (G.room.solo || G.room.sim));
const inRoom = () => !!(G.room && !G.room.solo && G.room.code);

let plist = {};   // uzak oyuncular: uid -> { x, y, z, dead, name }
let pvpMeta;      // oda meta'sındaki pvp (undefined: henüz okunmadı)
// Yönetici kendi G.room.pvp değerini kullanır. Diğerleri meta'yı, yoksa G.room.pvp'yi.
const pvpOn = () => inRoom() && (owner() ? !!G.room.pvp : (pvpMeta !== undefined ? !!pvpMeta : !!G.room.pvp));

// Işın (göz, birim yön) ile dikey gövde arasında vuruş. Vurursa en yakın uzaklık, yoksa -1.
function rayHits(ox, oy, oz, dx, dy, dz, bx, by, bz, h, r) {
  let best = -1;
  for (let i = 0; i <= 6; i++) {
    const py = by + (h * i) / 6;
    let t = (bx - ox) * dx + (py - oy) * dy + (bz - oz) * dz;
    t = t < 0 ? 0 : t > REACH ? REACH : t;
    const qx = ox + dx * t - bx, qy = oy + dy * t - py, qz = oz + dz * t - bz;
    if (qx * qx + qy * qy + qz * qz <= r * r && (best < 0 || t < best)) best = t;
  }
  return best;
}

// Göz ile hedef arasında katı blok yok mu
function clearLine(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, n = Math.ceil(Math.hypot(dx, dy, dz) / 0.2);
  for (let i = 1; i < n; i++) {
    const s = i / n;
    if (solid(Math.floor(ax + dx * s), Math.floor(ay + dy * s), Math.floor(az + dz * s))) return false;
  }
  return true;
}

// Vurulabilecek canavarlar ve oyuncular
function candidates() {
  const out = [];
  if (owner()) {
    const sp = SPD.spiderList ? SPD.spiderList() : [];
    const un = UND.undeadList ? UND.undeadList() : [];
    for (const s of sp) out.push({ kind: 's', key: 's' + s.id, obj: s, name: 'Örümcek', x: s.x, y: s.y, z: s.z, h: 0.8, r: 0.5 });
    for (const m of un) out.push({ kind: 'u', key: 'u' + m.id, obj: m, name: m.kind === 'iskelet' ? 'İskelet' : 'Zombi', x: m.x, y: m.y, z: m.z, h: 1.8, r: 0.45 });
  } else {
    const rs = SPD.remoteSpiders ? SPD.remoteSpiders() : [];
    const ru = UND.remoteUndead ? UND.remoteUndead() : [];
    for (const [k, g] of rs) out.push({ kind: 's', key: k, name: 'Örümcek', x: g.position.x, y: g.position.y, z: g.position.z, h: 0.8, r: 0.5 });
    for (const [k, g] of ru) out.push({ kind: 'u', key: k, name: 'Canavar', x: g.position.x, y: g.position.y, z: g.position.z, h: 1.8, r: 0.45 });
  }
  if (pvpOn()) {
    for (const id in plist) {
      const v = plist[id];
      if (!v || v.dead || typeof v.x !== 'number' || typeof v.y !== 'number' || typeof v.z !== 'number') continue;
      out.push({ kind: 'p', key: id, name: v.name || 'Oyuncu', x: v.x, y: v.y, z: v.z, h: 1.7, r: 0.4 });
    }
  }
  return out;
}

// Işının ilk çarptığı hedef
function nearest(ox, oy, oz, dx, dy, dz) {
  let best = null, bt = Infinity;
  for (const c of candidates()) {
    const t = rayHits(ox, oy, oz, dx, dy, dz, c.x, c.y, c.z, c.h, c.r);
    if (t >= 0 && t < bt && clearLine(ox, oy, oz, c.x, c.y + c.h / 2, c.z)) { bt = t; best = c; }
  }
  return best;
}

// Hayvanlar alçak. Nişan birkaç derece aşağı kaydırılarak da denenir.
function animalAt(ox, oy, oz) {
  if (typeof MOB.findMob !== 'function') return null;
  for (const dp of [0, -0.1, -0.2, -0.32]) {
    const pit = Math.max(-1.5, Math.min(1.5, P.pitch + dp)), cp = Math.cos(pit);
    const m = MOB.findMob(ox, oy, oz, -Math.sin(P.yaw) * cp, Math.sin(pit), -Math.cos(P.yaw) * cp, ANIMAL_RANGE);
    if (m) return m;
  }
  return null;
}

// Yönetici cihazda yerel canavara doğrudan vuruş
function hitLocal(c, d) {
  const fn = c.kind === 's' ? SPD.hitSpiderObj : UND.hitUndeadObj;
  return typeof fn === 'function' && fn(c.obj, d) === true;
}

// Hayvana vuruş: yönetici doğrudan, diğerleri ağ üzerinden
function hitAnimal(m, d) {
  if (owner()) {
    if (typeof MOB.hurtMob !== 'function') return false;
    MOB.hurtMob(m.id, d, P.x, P.z);
    return true;
  }
  if (!G.online || typeof G.online.sendMobHit !== 'function') return false;
  G.online.sendMobHit(m.id, d, P.x, P.z);
  return true;
}

function sendPvp(victim, d) {
  push(ref(db, 'rooms/' + G.room.code + '/phits/' + victim), { d, ax: P.x, az: P.z, by: userName || 'Oyuncu' })
    .catch(() => toast('⚔️ Vuruş iletilemedi (Firebase kuralını kontrol et)'));
}
function sendMob(key, d) {
  push(ref(db, 'rooms/' + G.room.code + '/mhits'), { to: key, d })
    .catch(() => toast('⚔️ Vuruş iletilemedi (Firebase kuralını kontrol et)'));
}

// Vurulan oyuncu: PvP açıksa hasar alır
function applyPvp(v) {
  if (!inRoom() || !pvpOn() || isDead() || P.ghost || isCreative()) return;
  hurt(shieldDmg(v.d || 1), { name: v.by || 'Oyuncu' });
  if (typeof v.ax === 'number' && typeof v.az === 'number') knock(P.x - v.ax, P.z - v.az);
  toast('⚔️ ' + (v.by || 'Bir oyuncu') + ' sana vurdu');
}

// Yönetici: uzak cihazdan gelen canavar vuruşunu uygular
function applyMob(to, d) {
  if (typeof to !== 'string' || !to) return;
  const kind = to[0] === 's' ? 's' : 'u';
  const list = kind === 's' ? (SPD.spiderList ? SPD.spiderList() : []) : (UND.undeadList ? UND.undeadList() : []);
  const obj = list.find(q => kind + q.id === to);
  if (obj) hitLocal({ kind, obj }, d);
}

let lastSwing = 0;
// ⚔️ ve F. Vuramazsa sebebini ekranda yazar.
export function swing() {
  if (!G.room) return toast('⚔️ Önce bir dünyaya gir');
  if (P.ghost || isDead()) return toast('⚔️ Bu durumda vuramazsın');
  const now = performance.now();
  if (now - lastSwing < COOLDOWN) return;
  lastSwing = now;

  const held = (isCreative() || (eco.inv[eco.sel] || 0) > 0) ? eco.sel : 0;
  const d = dmgOf(held);
  const cp = Math.cos(P.pitch);
  const dx = -Math.sin(P.yaw) * cp, dy = Math.sin(P.pitch), dz = -Math.cos(P.yaw) * cp;
  const ox = P.x, oy = P.y + (P.sneak ? 1.3 : 1.6), oz = P.z;

  const c = nearest(ox, oy, oz, dx, dy, dz);
  const m = animalAt(ox, oy, oz);
  const dc = c ? Math.hypot(c.x - P.x, c.z - P.z) : Infinity;
  const dm = (m && Number.isFinite(m.x) && Number.isFinite(m.z)) ? Math.hypot(m.x - P.x, m.z - P.z) : Infinity;

  let what = null, note = '';
  if (m && (!c || dm <= dc)) {
    if (hitAnimal(m, d)) what = 'Hayvan';
    else note = ' (hayvan API eksik)';
  }
  if (!what && c) {
    if (c.kind === 'p') { sendPvp(c.key, d); what = c.name + ' (PvP)'; }
    else if (owner()) { if (hitLocal(c, d)) what = c.name; else note = ' (köprü eksik)'; }
    else { sendMob(c.key, d); what = c.name; }
  }
  if (!what) {
    for (const f of fishList()) {
      const vx = f.x - ox, vy = f.y - oy, vz = f.z - oz, t = vx * dx + vy * dy + vz * dz;
      if (t > 0.2 && t < REACH && Math.hypot(vx - dx * t, vy - dy * t, vz - dz * t) < 0.6) {
        const it = hitFish(f, d); what = 'Balık';
        if (it) dropItems([{ t: it, c: 1, x: f.x, y: f.y, z: f.z, vx: 0, vy: 2, vz: 0 }]);
        break;
      }
    }
  }
  if (!what) {
    if (!c && !m) return toast('⚔️ Yakında hedef yok: canavar, oyuncu ya da hayvana yaklaş');
    return toast('⚔️ Vuramadım' + note + ': hedefe tam bak, 4 blok içinde ol');
  }
  addXp(what.includes('PvP') ? 0 : 3);
  let msg = '⚔️ ' + what + ' vuruldu';
  if (held && GEAR.isGear && GEAR.isGear(held) && GEAR.wear && GEAR.wear(held, 1)) {
    msg += ' · ' + (TYPES[held] ? TYPES[held].name : 'Eşya') + ' kırıldı!';
  }
  sfx.hit?.();
  toast(msg);
}

// Firebase çocuk olaylarını dinler. Odaya girerken kalan eski kayıtlar işlenmez, silinir.
function listen(path, onNew) {
  const seen = new Set();
  let first = true;
  return onValue(ref(db, path), s => {
    s.forEach(c => {
      if (seen.has(c.key)) return;
      seen.add(c.key);
      remove(ref(db, path + '/' + c.key)).catch(() => {});
      if (!first) onNew(c.val() || {});
    });
    first = false;
  });
}

let roomKey = '', ownKey = '', unsubs = [], unsubOwn = null;
function resubscribe() {
  const r = G.room;
  const k = (inRoom() && uid) ? r.code : '';
  if (k !== roomKey) {
    unsubs.forEach(u => u()); unsubs = [];
    roomKey = k; plist = {}; pvpMeta = undefined;
    if (k) {
      unsubs.push(onValue(ref(db, 'rooms/' + k + '/meta'), s => { pvpMeta = (s.val() || {}).pvp; }));
      unsubs.push(onValue(ref(db, 'rooms/' + k + '/players'), s => {
        const next = {};
        s.forEach(c => { if (c.key !== uid) next[c.key] = c.val() || {}; });
        plist = next;
      }));
      unsubs.push(listen('rooms/' + k + '/phits/' + uid, v => applyPvp(v)));
    }
  }
  const ok = (owner() && inRoom() && uid) ? r.code : '';
  if (ok !== ownKey) {
    if (unsubOwn) { unsubOwn(); unsubOwn = null; }
    ownKey = ok;
    if (ok) unsubOwn = listen('rooms/' + ok + '/mhits', v => applyMob(v.to, v.d));
  }
}
setInterval(resubscribe, 1000);

// Tanı (🐞 panelinde): hangi bağlantı var, hangi hedefler görülüyor
window.__combat = {
  swing,
  info: () => ({
    oda: G.room ? (G.room.solo ? 'solo' : G.room.code) : 'yok',
    sahip: owner(),
    pvpAktif: pvpOn(),
    pvpLokal: G.room ? !!G.room.pvp : null,
    pvpMeta: pvpMeta === undefined ? 'okunmadı' : !!pvpMeta,
    hedefler: candidates().map(c => c.kind + ':' + c.key),
    oyuncular: Object.keys(plist),
    hayvanFindMob: typeof MOB.findMob === 'function',
    hayvanHurtMob: typeof MOB.hurtMob === 'function',
    joinerSendMobHit: !!(G.online && typeof G.online.sendMobHit === 'function'),
    orumcekKopru: typeof SPD.hitSpiderObj === 'function',
    zombiKopru: typeof UND.hitUndeadObj === 'function'
  })
};
