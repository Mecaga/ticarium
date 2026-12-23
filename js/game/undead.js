// DOSYA: js/game/undead.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, get, set, rebuild, surfaceY, isLoaded, target, stgt, sightClear, WATER } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { FOODX } from './content.js';
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { hurt } from '../entities/health.js';
import { dropItems } from '../entities/items.js';
import { gamePhase } from '../world/sky.js';
import { isCreative } from './creative.js';
import { toast, drawHud } from '../ui/ui.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';
import { db, ref, set as fbSet, push, remove, update, onValue } from '../core/firebase.js';
import { uid } from '../core/auth.js';
import { seesPlayer, seesFrom, aimClear } from './sight.js';
let uSeq = 0;
let lastArrowSend = 0;

function reg(id, name, color, base, tile, cat) {
  TYPES[id] = { name, color, base };
  FACE_TILES[id] = [tileOf(tile), tileOf(tile), tileOf(tile)];
  eco.inv[id] = 0; eco.raw[id] = base; eco.trend[id] = 0;
  addFlat(id);
  if (!CATS[cat][1].includes(id)) CATS[cat][1].push(id);
}
reg(N.KEMIK, 'Kemik', 0xe8e8e0, 6, 'stick', 4);
reg(N.KEMIK_TOZU, 'Kemik tozu', 0xf5f5f0, 4, 'seeds', 4);
reg(N.ZOMBI_ETI, 'Zombi eti', 0x6a8a50, 6, 'cooked', 2);
FOODX[N.ZOMBI_ETI] = 2;
RECIPES.push({ out: [N.KEMIK_TOZU, 3], shapeless: [N.KEMIK] });

const grp = new THREE.Group();
let mobs = [], lastSpawn = 0;
const night = () => { const h = (gamePhase() * 24 + 6) % 24; return h >= 18 || h < 6; };

function build(kind) {
  const g = new THREE.Group(), z = kind === 'zombi';
  const M = c => new THREE.MeshLambertMaterial({ color: c });
  const skin = M(z ? 0x5a8a4a : 0xe6e6dc), skinD = M(z ? 0x477038 : 0xb8b8ae);
  const shirt = M(z ? 0x2f8a9a : 0xd8d8cc), pants = M(z ? 0x3a3f8a : 0xc4c4b8);
  const dark = M(0x151515), eyeM = M(z ? 0x101010 : 0x0a0a0a);
  const box = (w, h, d, m, x, y, zz, par = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, zz); par.add(b); return b; };
  // gövde
  if (z) box(0.5, 0.7, 0.26, shirt, 0, 1.05, 0);
  else { box(0.4, 0.7, 0.2, skin, 0, 1.05, 0); for (const y of [0.85, 1.05, 1.25]) box(0.44, 0.05, 0.22, skinD, 0, y, 0); box(0.07, 0.7, 0.07, skinD, 0, 1.05, 0.02); }
  // kafa
  const head = new THREE.Group(); head.position.set(0, 1.4, 0); g.add(head);
  box(0.46, 0.46, 0.46, skin, 0, 0.23, 0, head);
  box(0.1, 0.07, 0.03, eyeM, -0.12, 0.28, 0.235, head); box(0.1, 0.07, 0.03, eyeM, 0.12, 0.28, 0.235, head);
  box(0.16, 0.05, 0.03, dark, 0, 0.12, 0.235, head);
  if (!z) box(0.2, 0.1, 0.03, skinD, 0, 0.05, 0.235, head);
  // kollar (omuz ekseninden döner)
  const mkArm = sx => {
    const a = new THREE.Group(); a.position.set(sx * (z ? 0.37 : 0.31), 1.38, 0); g.add(a);
    box(z ? 0.24 : 0.14, 0.7, z ? 0.24 : 0.14, z ? skin : skinD, 0, -0.33, 0, a);
    if (z) box(0.24, 0.2, 0.24, shirt, 0, -0.05, 0, a);
    return a;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  if (z) { armL.rotation.x = armR.rotation.x = -1.45; }
  else {
    armR.rotation.x = -1.35; armL.rotation.x = -0.4;
    const bow = new THREE.Group(); bow.position.set(0, -0.62, -0.12); armR.add(bow);
    box(0.04, 0.5, 0.04, M(0x7a5230), 0, 0, 0, bow); box(0.02, 0.5, 0.02, M(0xdddddd), 0.06, 0, 0, bow);
  }
  // bacaklar
  const mkLeg = sx => {
    const l = new THREE.Group(); l.position.set(sx * 0.12, 0.7, 0); g.add(l);
    box(z ? 0.24 : 0.14, 0.7, z ? 0.24 : 0.14, z ? pants : skinD, 0, -0.35, 0, l);
    if (z) box(0.26, 0.14, 0.26, M(0x222222), 0, -0.63, 0, l);
    return l;
  };
  Object.assign(g.userData, { head, armL, armR, legL: mkLeg(-1), legR: mkLeg(1), z, ph: Math.random() * 6 });
  return g;
}

function animUndead(g, dt, moving, aimDx, aimDz) {
  const u = g.userData;
  if (!u || !u.legL || !u.legR) return;
  u.ph += dt * (moving ? 7 : 0);
  const sw = moving ? Math.sin(u.ph) * 0.7 : 0;
  u.legL.rotation.x = sw;
  u.legR.rotation.x = -sw;
  if (!u.z) u.armL.rotation.x = -0.4 + sw * 0.3;
  else { u.armL.rotation.x = -1.45 + sw * 0.1; u.armR.rotation.x = -1.45 - sw * 0.1; }
  if (u.head && aimDx !== undefined && aimDz !== undefined) {
    u.head.rotation.y = Math.max(-0.5, Math.min(0.5, Math.atan2(-aimDx, -aimDz) - g.rotation.y)) * 0.3;
  }
}

export function spawnUndead(kind, x, y, z) {
  const g = build(kind);
  g.position.set(x, y, z); grp.add(g);
  mobs.push({ id: ++uSeq, g, kind, x, y, z, hp: kind === 'zombi' ? 10 : 8, cd: 0 });
}

function spawn() {
  const a = Math.random() * 6.28, d = 16 + Math.random() * 10;
  const x = Math.floor(P.x + Math.cos(a) * d), z = Math.floor(P.z + Math.sin(a) * d);
  if (!isLoaded(x, z)) return;
  const y = surfaceY(x, z);
  if (y < 0 || get(x, y, z) === WATER || get(x, y + 1, z) === WATER) return;   // suya doğmaz
  const kind = Math.random() < 0.55 ? 'zombi' : 'iskelet';
  spawnUndead(kind, x + 0.5, y + 1, z + 0.5);
}

const arrows = [];
function launch(x, y, z, vx, vy, vz) {
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), new THREE.MeshBasicMaterial({ color: 0xcccccc }));
  a.position.set(x, y, z);
  a.lookAt(new THREE.Vector3(x + vx, y + vy, z + vz));
  grp.add(a);
  arrows.push({ a, v: new THREE.Vector3(vx, vy, vz), life: 2 });
}
function shootAt(m) {
  const dx = P.x - m.x, dy = P.y + 1.2 - (m.y + 1.4), dz = P.z - m.z, l = Math.hypot(dx, dy, dz) || 1;
  const v = [dx / l * 14, dy / l * 14, dz / l * 14];
  launch(m.x, m.y + 1.4, m.z, ...v);
  const k = roomU();
  if (k && ownerU() && Date.now() - lastArrowSend > 400) {
    lastArrowSend = Date.now();
    push(ref(db, 'rooms/' + k + '/arrows'), { x: m.x, y: m.y + 1.4, z: m.z, vx: v[0], vy: v[1], vz: v[2], n: Date.now() }).catch(() => {});
  }
}

function die(m) {
  grp.remove(m.g); mobs = mobs.filter(k => k !== m);
  const t = m.kind === 'zombi' ? N.ZOMBI_ETI : N.KEMIK;
  dropItems([{ t, c: 1 + Math.floor(Math.random() * 2), x: m.x, y: m.y + 0.6, z: m.z, vx: 0, vy: 2, vz: 0 }]);
}

export function hitUndead(dx, dy, dz, dmg) {
  let best = null, bt = 5.5;
  for (const m of mobs) {
    const vx = m.x - P.x, vy = m.y + 0.9 - (P.y + 1.6), vz = m.z - P.z;
    const t = vx * dx + vy * dy + vz * dz;
    if (t < 0.2 || t > bt) continue;
    if (Math.hypot(vx - dx * t, vy - dy * t, vz - dz * t) > 1.2) continue;
    bt = t; best = m;
  }
  if (!best) return false;
  best.hp -= dmg;
  if (best.hp <= 0) die(best);
  return true;
}

let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!G.scene) return;
  if (!grp.parent) G.scene.add(grp);
  const on = G.room && (G.room.solo || G.room.sim);
  if (!on) { mobs.forEach(m => grp.remove(m.g)); mobs = []; return; }
  const nt = night(), calm = P.ghost || isCreative();
  if (nt && mobs.length < 5 && now - lastSpawn > 5000) { lastSpawn = now; spawn(); }
  for (const m of [...mobs]) {
    if (get(Math.floor(m.x), Math.floor(m.y + 0.5), Math.floor(m.z)) === WATER) {   // suda yavaş boğulur
      m.hp -= dt * 1.2;
      if (m.hp <= 0) { die(m); continue; }
    }
    if (!nt) { m.hp -= dt * 3; if (m.hp <= 0) { grp.remove(m.g); mobs = mobs.filter(k => k !== m); continue; } }
    const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz);
    m.cd -= dt;
    if (!calm && d < 24 && seesPlayer(m, 1.5)) {
      const keep = m.kind === 'iskelet' ? 7 : 0.9;
      if (d > keep) { m.x += dx / d * 2.2 * dt; m.z += dz / d * 2.2 * dt; }
      m.g.rotation.y = Math.atan2(-dx, -dz);
      if (m.kind === 'zombi' && d < 1.3 && m.cd <= 0 && Math.abs(P.y - m.y) < 2) { m.cd = 1; hurt(2, { name: 'Zombi' }); }
      if (m.kind === 'iskelet' && d < 16 && m.cd <= 0 && aimClear(m.x, m.y, m.z, 1.4)) { m.cd = 2; shootAt(m); }
    }
    if (isLoaded(Math.floor(m.x), Math.floor(m.z))) { const gy = surfaceY(Math.floor(m.x), Math.floor(m.z)); if (gy >= 0) m.y = gy + 1; }
    m.g.position.set(m.x, m.y, m.z);
    animUndead(m.g, dt, d < 24 && d > 1, dx, dz);
    if (d > 70) { grp.remove(m.g); mobs = mobs.filter(k => k !== m); }
  }
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i], p = a.a.position, ox = p.x, oy = p.y, oz = p.z;
    p.addScaledVector(a.v, dt); a.life -= dt;
    if (!sightClear(ox, oy, oz, p.x, p.y, p.z)) a.life = 0;                       // duvara ya da kapalı kapıya çarptı
    else if (!calm && Math.hypot(P.x - p.x, P.y + 1 - p.y, P.z - p.z) < 0.8) { hurt(3, { name: 'İskelet' }); a.life = 0; }
    if (a.life <= 0) { grp.remove(a.a); arrows.splice(i, 1); }
  }
})(last);

// Kemik tozu: bakılan ekini bir aşama büyütür
import('../world/defs.js').then(d => {
  window.__boneMeal = () => {
    const s = target;
    if (!s) return false;
    const [x, y, z] = s, t = get(x, y, z), vg = d.VEG.find(([b]) => t >= b && t < b + 3);
    const nt = (t >= d.CROP_MIN && t < d.CROP_MAX) || vg ? t + 1 : 0;
    if (!nt) return false;
    set(x, y, z, nt); recordChange(x, y, z, nt);
    if (G.online) G.online.sendBlock(x, y, z, nt);
    rebuild(); return true;
  };
});
export function useBoneMeal() {
  if (!window.__boneMeal || !window.__boneMeal()) return toast('Kemik tozunu büyüyen ekine bakarak kullan');
  if (!isCreative()) eco.inv[N.KEMIK_TOZU]--;
  sfx.place(); drawHud();
}

// ---- Canavar ağı (sürüm 2) ----
const remoteU = new Map(), seenU = new Map();
let unSubs = [], unKey = '', hitUSub = null, hitUKey = '', pubUKey = '', pubUEmpty = true, lastRU = 0, lastUm = performance.now();
const roomU = () => (G.room && !G.room.solo && G.room.code) ? G.room.code : '';
const ownerU = () => !!(G.room && (G.room.solo || G.room.sim));

setInterval(() => {   // yönetici: canavar konumlarını yazar
  const k = ownerU() ? roomU() : '';
  if (pubUKey && pubUKey !== k) { fbSet(ref(db, 'rooms/' + pubUKey + '/undead'), null).catch(() => {}); pubUEmpty = true; }
  pubUKey = k;
  if (!k) return;
  if (!mobs.length) {
    if (!pubUEmpty) { pubUEmpty = true; fbSet(ref(db, 'rooms/' + k + '/undead'), null).catch(() => {}); }
    return;
  }
  pubUEmpty = false;
  const o = {};
  for (const m of mobs) o['u' + m.id] = { x: +m.x.toFixed(2), y: +m.y.toFixed(2), z: +m.z.toFixed(2), r: +m.g.rotation.y.toFixed(2), k: m.kind === 'zombi' ? 0 : 1 };
  fbSet(ref(db, 'rooms/' + k + '/undead'), o).catch(() => {});
}, 500);

setInterval(() => {   // diğer cihazlar: okur, çizer, oda değişince eski aboneliği kapatır
  const k = ownerU() ? '' : roomU();
  if (unKey === k) return;
  unSubs.forEach(u => u()); unSubs = [];
  remoteU.forEach(g => grp.remove(g)); remoteU.clear();
  unKey = k;
  if (!k) return;
  unSubs.push(onValue(ref(db, 'rooms/' + k + '/undead'), s => {
    if (unKey !== k) return;
    const v = s.val() || {};
    for (const id in v) {
      let g = remoteU.get(id);
      if (!g) { g = build(v[id].k === 0 ? 'zombi' : 'iskelet'); g.position.set(v[id].x, v[id].y, v[id].z); g.rotation.y = v[id].r; grp.add(g); remoteU.set(id, g); }
      Object.assign(g.userData, { tx: v[id].x, ty: v[id].y, tz: v[id].z, tr: v[id].r });
    }
    for (const [id, g] of remoteU) if (!(id in v)) { grp.remove(g); remoteU.delete(id); }
  }));
}, 1000);

(function smoothU(now) {   // uzak canavarlar hedefe doğru kayar
  requestAnimationFrame(smoothU);
  const dt = Math.min(0.1, (now - lastUm) / 1000); lastUm = now;
  const a = 1 - Math.pow(0.0005, dt);
  for (const g of remoteU.values()) {
    const u = g.userData;
    if (u.tx === undefined) continue;
    const dist = Math.hypot(u.tx - g.position.x, u.tz - g.position.z);
    g.position.x += (u.tx - g.position.x) * a;
    g.position.y += (u.ty - g.position.y) * a;
    g.position.z += (u.tz - g.position.z) * a;
    g.rotation.y += Math.atan2(Math.sin(u.tr - g.rotation.y), Math.cos(u.tr - g.rotation.y)) * a;
    animUndead(g, dt, dist > 0.02, P.x - g.position.x, P.z - g.position.z);
  }
})(lastUm);

export function sendUndeadHit(dx, dy, dz, d) {   // yönetici değilsen vuruşu yöneticiye yollar
  const k = roomU();
  if (!k || ownerU()) return;
  update(ref(db, 'rooms/' + k + '/undeadhits/' + uid), { dx, dy, dz, d, px: P.x, py: P.y, pz: P.z, n: Date.now() }).catch(() => {});
}
setInterval(() => {   // yönetici: her vuruş isteğini yalnızca bir kez uygular
  const k = ownerU() ? roomU() : '';
  if (hitUKey === k) return;
  if (hitUSub) { hitUSub(); hitUSub = null; }
  seenU.clear(); hitUKey = k;
  if (!k) return;
  hitUSub = onValue(ref(db, 'rooms/' + k + '/undeadhits'), s => {
    s.forEach(c => {
      const v = c.val();
      if (!v || c.key === uid || v.n <= (seenU.get(c.key) || 0)) return;
      seenU.set(c.key, v.n);
      if (Date.now() - v.n > 1500) return;
      const ox = P.x, oy = P.y, oz = P.z;
      P.x = v.px; P.y = v.py; P.z = v.pz;
      hitUndead(v.dx, v.dy, v.dz, v.d);
      P.x = ox; P.y = oy; P.z = oz;
    });
  });
}, 1000);

setInterval(() => {   // uzak cihazda: yakın canavar bana vurur
  if (!G.room || G.room.solo || ownerU() || P.ghost || isCreative() || Date.now() - lastRU < 1000) return;
  for (const g of remoteU.values()) {
    if (Math.hypot(P.x - g.position.x, P.z - g.position.z) < 1.3 && Math.abs(P.y - g.position.y) < 2 && seesFrom(g.position.x, g.position.y, g.position.z, 1.5)) {
      lastRU = Date.now(); hurt(2, { name: 'Zombi' }); return;
    }
  }
}, 500);

// ---- Vuruş köprüsü (combat.js kullanır) ----
export const undeadList = () => mobs;                       // yönetici: yerel zombi ve iskeletler
export const remoteUndead = () => [...remoteU.entries()];   // diğer cihazlar: çizilenler [anahtar, grup]
export function hitUndeadObj(m, dmg) {
  if (!m || !mobs.includes(m)) return false;
  m.hp -= dmg;
  if (m.hp <= 0) die(m);
  return true;
}
