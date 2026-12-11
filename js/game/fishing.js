// DOSYA: js/game/fishing.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, get, set, rebuild, wtarget, WATER } from '../world/world.js';
import { addFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { SMELT } from '../ui/furnace.js';
import { toast, drawHud } from '../ui/ui.js';
import { addItem, canAdd } from './inventory.js';
import { hurt, isDead } from '../entities/health.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { recordChange } from './progress.js';
import { sfx } from '../core/sound.js';
import { MAXDUR } from './gear.js';
import { FOODX } from './content.js';
import { dropItems } from '../entities/items.js';
import { setLure, lureBite } from './fish.js';
import { isCreative } from './creative.js';

// ---- Kayıtlar (dokular extra_items.js'ten gelir) ----
function reg(id, name, color, base, flat, cat) {
  TYPES[id] = { name, color, base };
  eco.inv[id] = 0; eco.raw[id] = base; eco.trend[id] = 0;
  if (flat) addFlat(id);
  if (cat != null && !CATS[cat][1].includes(id)) CATS[cat][1].push(id);
}
reg(N.OLTA, 'Olta', 0x8c6434, 40, true, 3);
reg(N.SOMON, 'Somon', 0xe8836a, 12, true, 2);
reg(N.HAMSI, 'Hamsi', 0xaab4c8, 8, true, 2);
reg(N.KIRPI_BALIGI, 'Kirpi balığı', 0xb89a50, 6, true, 2);
reg(N.BALON_BALIGI, 'Balon balığı', 0xd8d070, 10, true, 2);
reg(N.PISMIS_SOMON, 'Pişmiş somon', 0xc86a40, 24, true, 2);
reg(N.PISMIS_HAMSI, 'Pişmiş hamsi', 0x8a8a98, 16, true, 2);
reg(N.PISMIS_BALON_BALIGI, 'Pişmiş balon balığı', 0xb8b050, 20, true, 2);
reg(N.CAKMAK_TASI, 'Çakmaktaşı', 0x444448, 20, true, 4);
reg(N.TNT, 'TNT', 0xd03030, 60, false, 0);
MAXDUR[N.OLTA] = 64; MAXDUR[N.CAKMAK_TASI] = 64;

Object.assign(FOODX, { [N.SOMON]: 3, [N.HAMSI]: 2, [N.BALON_BALIGI]: 2, [N.PISMIS_SOMON]: 9, [N.PISMIS_HAMSI]: 6, [N.PISMIS_BALON_BALIGI]: 7 });
Object.assign(SMELT, { [N.SOMON]: N.PISMIS_SOMON, [N.HAMSI]: N.PISMIS_HAMSI, [N.BALON_BALIGI]: N.PISMIS_BALON_BALIGI });

const S = N.CUBUK, I = N.IP;
RECIPES.push({ out: [N.OLTA, 1], pat: [[0, 0, S], [0, S, I], [S, 0, I]] });
RECIPES.push({ out: [N.CAKMAK_TASI, 1], shapeless: [N.CAKIL, N.DEMIR_KULCE] });
RECIPES.push({ out: [N.TNT, 1], pat: [[N.KUM, N.CAKIL, N.KUM], [N.CAKIL, N.KUM, N.CAKIL], [N.KUM, N.CAKIL, N.KUM]] });

// ---- Olta: suya bakıp Koy ile atılır. Şamandıra fırlar, balık ısırınca Koy ile toplanır ----
const LINE_MAT = new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
const BOB_MAT = new THREE.MeshBasicMaterial({ color: 0xe53935 });
const linePos = new Float32Array(6);
let cast = null;   // { x, y, z: suyun hücresi, item, st: 'fly' | 'wait' | 'bite', t0, next, biteEnd, wait }
let bob = null, line = null;

export const isCasting = () => !!cast;

function ensureVisual() {
  if (bob || !G.scene) return;
  bob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), BOB_MAT);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  line = new THREE.Line(geo, LINE_MAT);
  line.frustumCulled = false;
  line.renderOrder = 5;
  bob.visible = false; line.visible = false;
  G.scene.add(bob);
  G.scene.add(line);
}

function hideVisual() { if (bob) { bob.visible = false; line.visible = false; } }

// Elin konumu: kameranın biraz sağ-altı ve önünde
function handPos() {
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  return [P.x + fx * 0.6 + rx * 0.3, P.y + 1.1, P.z + fz * 0.6 + rz * 0.3];
}

function cancel(msg) {
  cast = null; window.__rod = 0; setLure(false); hideVisual();
  if (msg) toast(msg);
}

function catchFish() {
  const t = cast.item;
  cancel(null);
  if (canAdd(t, 1)) addItem(t, 1);
  else dropItems([{ t, c: 1, x: P.x, y: P.y + 1.3, z: P.z, vx: 0, vy: 2, vz: 0 }]);
  sfx.splash(); drawHud();
  toast('🐟 ' + TYPES[t].name + ' tuttun!');
}

// Koy: atılıyken ya da beklerken oltayı geri çeker. Balık ısırmışsa toplar.
export function useRod() {
  ensureVisual();
  if (cast) return cast.st === 'bite' ? catchFish() : cancel('🎣 Olta toplandı');
  if (!wtarget || get(wtarget[0], wtarget[1], wtarget[2]) !== WATER) return toast('Oltayı suya bakarak kullan');
  cast = {
    x: wtarget[0], y: wtarget[1], z: wtarget[2],
    item: 0, st: 'fly', t0: performance.now(), next: 0, biteEnd: 0,
    wait: 3000 + Math.random() * 7000
  };
  toast('🎣 Olta atıldı. Balık ısırınca Koy\'a bas');
}

// Her karede: şamandıranın fırlaması, beklemesi ve ısırması. Çizgi elden şamandıraya uzanır.
function updateCast() {
  ensureVisual();
  if (!bob || !G.room || isDead() || eco.sel !== N.OLTA) return cancel(null);
  if (Math.hypot(P.x - (cast.x + 0.5), P.z - (cast.z + 0.5)) > 8) return cancel('🎣 Olta toplandı (çok uzaklaştın)');
  const c = cast, n = performance.now(), [hx, hy, hz] = handPos();
  const tx = c.x + 0.5, ty = c.y + 0.9, tz = c.z + 0.5;
  let bx = tx, by = ty, bz = tz;
  if (c.st === 'fly') {
    const k = Math.min(1, (n - c.t0) / 350);
    bx = hx + (tx - hx) * k; bz = hz + (tz - hz) * k;
    by = hy + (ty - hy) * k + Math.sin(k * Math.PI) * 0.6;
    if (k >= 1) { c.st = 'wait'; c.t0 = n; c.next = n + 250; setLure(true, c.x, c.z); }
  } else if (c.st === 'wait') {
    by = ty + Math.sin(n / 260) * 0.02;
    if (n >= c.next) {
      c.next = n + 250;
      if (n - c.t0 > c.wait) {
        const it = lureBite();
        if (it) { c.st = 'bite'; c.item = it; c.biteEnd = n + 1000; toast('❗ Balık ısırdı! Koy\'a bas'); }
        else if (n - c.t0 > 20000) return cancel('🎣 Balık gelmedi');
      }
    }
  } else {
    by = ty - 0.12 + Math.sin(n / 60) * 0.03;
    if (n > c.biteEnd) return cancel('🐟 Balık kaçtı');
  }
  bob.position.set(bx, by, bz); bob.visible = true;
  linePos.set([hx, hy, hz, bx, by, bz]);
  line.geometry.attributes.position.needsUpdate = true;
  line.geometry.computeBoundingSphere();
  line.visible = true;
  window.__rod = [Math.round(bx * 10) / 10, Math.round(by * 10) / 10, Math.round(bz * 10) / 10].join(',');
}

function tick() {
  requestAnimationFrame(tick);
  if (cast) updateCast();
}
requestAnimationFrame(tick);

// ---- TNT: çakmaktaşıyla yakılır, 3 sn sonra patlar. Komşu TNT itilir ve zincirleme patlar ----
const commit = (x, y, z, t) => { recordChange(x, y, z, t); if (G.online) G.online.sendBlock(x, y, z, t); };
const fx = [];   // aktif görsel efektler

function addBlast(x, y, z) {
  if (!G.scene) return;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0.85, fog: false }));
  ball.position.set(x + 0.5, y + 0.5, z + 0.5);
  G.scene.add(ball);
  const puffs = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x555555 : 0xffd060, transparent: true, opacity: 0.9, fog: false }));
    m.position.copy(ball.position);
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6);
    G.scene.add(m); puffs.push(m);
  }
  fx.push({ t: 0, ball, puffs });
}
function addFlying(x, y, z, dx, dz) {   // itilen TNT: havada uçan kutu
  if (!G.scene) return null;
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshLambertMaterial({ color: 0xd03030 }));
  m.position.set(x + 0.5, y + 0.5, z + 0.5);
  G.scene.add(m);
  const f = { t: 0, fly: true, m, v: new THREE.Vector3(dx * 5, 5, dz * 5) };
  fx.push(f);
  return f;
}
(function loop(prev) {
  requestAnimationFrame(now => {
    const dt = Math.min(0.1, (now - prev) / 1000);
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i]; e.t += dt;
      if (e.fly) {
        e.v.y -= 14 * dt;
        e.m.position.addScaledVector(e.v, dt);
        e.m.rotation.x += dt * 5; e.m.rotation.z += dt * 4;
        if (e.t > 0.5 && e.done) { G.scene.remove(e.m); fx.splice(i, 1); }
        continue;
      }
      const k = e.t / 0.6;
      e.ball.scale.setScalar(0.5 + k * 3.2);
      e.ball.material.opacity = Math.max(0, 0.85 - k);
      for (const p of e.puffs) {
        p.position.addScaledVector(p.userData.v, dt);
        p.userData.v.y -= 6 * dt;
        p.material.opacity = Math.max(0, 0.9 - k);
      }
      if (k >= 1) {
        G.scene.remove(e.ball);
        e.puffs.forEach(p => G.scene.remove(p));
        fx.splice(i, 1);
      }
    }
    loop(now);
  });
})(performance.now());

function boom(x, y, z) {
  if (get(x, y, z) !== N.TNT) return;
  set(x, y, z, 0); commit(x, y, z, 0);
  addBlast(x, y, z);
  const R = 3;
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) {
    if (dx * dx + dy * dy + dz * dz > R * R + 1) continue;
    const bx = x + dx, by = y + dy, bz = z + dz, t = get(bx, by, bz);
    if (!t || t === N.KATMAN_KAYASI || t === N.OBSIDIYEN) continue;
    if (t === N.TNT) {
      // Komşu TNT: bloktan kalkar, patlamadan uzağa fırlar, 0,5-1,2 sn sonra patlar
      set(bx, by, bz, 0); commit(bx, by, bz, 0);
      const l = Math.hypot(dx, dz) || 1, f = addFlying(bx, by, bz, dx / l, dz / l);
      setTimeout(() => {
        if (f) f.done = true;
        const px = Math.round(bx + (dx / l) * 2), pz = Math.round(bz + (dz / l) * 2);
        set(px, by, pz, N.TNT); boom(px, by, pz);
      }, 500 + Math.random() * 700);
      continue;
    }
    set(bx, by, bz, 0); commit(bx, by, bz, 0);
  }
  const d = Math.hypot(P.x - x, P.y - y, P.z - z);
  if (d < 6 && !P.ghost && !isCreative()) {
    hurt(Math.round((6 - d) * 2), { name: 'TNT' });
    P.kx += (P.x - x) / (d || 1) * 6; P.kz += (P.z - z) / (d || 1) * 6; P.vy = Math.max(P.vy, 5);
  }
  sfx.hit(); rebuild();
}

function fuse(x, y, z, sec) {
  if (G.scene) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, fog: false }));
    box.position.set(x + 0.5, y + 0.5, z + 0.5);
    G.scene.add(box);
    const sparks = [];
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xffc040, fog: false }));
      G.scene.add(s); sparks.push(s);
    }
    const t0 = performance.now();
    const iv = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      if (el >= sec || get(x, y, z) !== N.TNT) {
        clearInterval(iv);
        G.scene.remove(box); sparks.forEach(s => G.scene.remove(s));
        return;
      }
      const on = Math.floor(el * 4) % 2 === 0;
      box.material.color.setHex(on ? 0xffffff : 0xff3020);
      const k = 1 + el * 0.04;
      box.scale.setScalar(k);
      sparks.forEach((s, i) => {
        const a = el * 9 + i * 1.05, r = 0.25 + (el * 3 + i * 0.3) % 0.4;
        s.position.set(x + 0.5 + Math.cos(a) * r, y + 1.1 + (el * 2.5 + i * 0.2) % 0.7, z + 0.5 + Math.sin(a) * r);
      });
    }, 50);
  }
  setTimeout(() => boom(x, y, z), sec * 1000);
}

// Çakmaktaşı ile TNT'ye bakıp Koy: 3 sn sonra patlar
export function useFlint(tb) {
  if (!tb || get(tb[0], tb[1], tb[2]) !== N.TNT) return false;
  toast('💥 3 saniye!');
  fuse(tb[0], tb[1], tb[2], 3);
  return true;
}
