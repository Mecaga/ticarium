// DOSYA: js/game/breeding.js
import { N } from '../world/idtable.js';
import { MOBS, _create, findMob, hurtMob } from '../entities/mobs.js';
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { eco } from './economy.js';
import { isCreative } from './creative.js';
import { toast, drawHud } from '../ui/ui.js';
import { solid, get } from '../world/world.js';
import { sfx } from '../core/sound.js';
import * as UND from './undead.js';
import * as SPD from './spider.js';

const own = () => !!(G.room && (G.room.solo || G.room.sim));
const FOOD = { cow: N.BUGDAY, sheep: N.BUGDAY, chicken: N.BUGDAY_TOHUMU };
const fish = t => t === N.SOMON || t === N.HAMSI || t === N.BALON_BALIGI;

// Kalp efekti: kısa süre yükselen kırmızı küpler
function hearts(m) {
  if (!G.scene) return;
  const hs = [];
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xff3060, transparent: true }));
    h.position.set(m.x + (Math.random() - 0.5) * 0.8, m.y + 1.2, m.z + (Math.random() - 0.5) * 0.8);
    G.scene.add(h); hs.push(h);
  }
  let t = 0;
  const iv = setInterval(() => {
    t += 0.05; hs.forEach(h => { h.position.y += 0.03; h.material.opacity = Math.max(0, 1 - t * 1.3); });
    if (t > 0.8) { clearInterval(iv); hs.forEach(h => G.scene.remove(h)); }
  }, 50);
}

// Elde yiyecek varken hayvana Koy: aşk modu ya da evcilleştirme
export function feedAnimal(t) {
  if (!own() && !(G.online)) return false;
  const cp = Math.cos(P.pitch);
  const hit = findMob(P.x, P.y + 1.6, P.z, -Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp, 4);
  if (!hit) return false;
  const m = MOBS.get(hit.id);
  if (!m) return false;
  const k = m.kind;
  const ok = (FOOD[k] === t) || (k === 'wolf' && t === N.KEMIK) || (k === 'cat' && fish(t));
  if (!ok) return false;
  if (!isCreative()) { eco.inv[t]--; drawHud(); }
  if (!own()) {
    if (G.online && G.online.sendFeed) G.online.sendFeed(hit.id, t);
    toast('🌾 Beslendi');
    return true;
  }
  if (k === 'wolf' || k === 'cat') {
    if (m.owner) return toast('Zaten evcil'), true;
    if (Math.random() < 0.4) { m.owner = 'me'; hearts(m); toast('💚 Evcilleşti!'); }
    else toast('Güvenmedi, tekrar dene');
    return true;
  }
  if (m.baby || (m.cool || 0) > Date.now()) { toast('Şimdi olmaz'); return true; }
  m.love = Date.now() + 30000; hearts(m); sfx.eat?.();
  return true;
}

function spawnBaby(a, b) {
  const id = a.kind + Date.now().toString(36) + Math.floor(Math.random() * 99);
  const y = _create(id, (a.x + b.x) / 2, a.y, (a.z + b.z) / 2, 0, -1);
  y.baby = true; y.scale = 0.5; y.grow = Date.now() + 330000;
  a.love = b.love = 0; a.cool = b.cool = Date.now() + 60000;
  hearts(a);
}

// Üreme, büyüme ve evcil takibi (yalnız yönetici)
setInterval(() => {
  if (!G.room || !own()) return;
  const now = Date.now(), list = [...MOBS.values()];
  for (const m of list) {
    if (m.baby && now > m.grow) { m.baby = false; m.scale = 1; }
    if (m.baby) m.scale = 0.5 + 0.5 * (1 - (m.grow - now) / 330000);
  }
  for (const a of list) {
    if (!a.love || a.love < now || a.baby) continue;
    for (const b of list) {
      if (b === a || b.kind !== a.kind || !b.love || b.love < now || b.baby) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) < 4) {
        a.dir = Math.atan2(-(b.x - a.x), -(b.z - a.z)); b.dir = Math.atan2(-(a.x - b.x), -(a.z - a.z));
        a.yaw = a.dir; b.yaw = b.dir; a.moving = b.moving = false; a.timer = b.timer = 3;
        a.x += (b.x - a.x) * 0.3; a.z += (b.z - a.z) * 0.3; b.x += (a.x - b.x) * 0.3; b.z += (a.z - b.z) * 0.3;
        setTimeout(() => { if (MOBS.has(a.id) && MOBS.has(b.id)) spawnBaby(a, b); }, 3000);
        a.love = b.love = 0;
        break;
      }
    }
  }
}, 1000);

// Evcil takip: sahibine (oyuncuya) yürür, çok uzaksa yanına gelir
setInterval(() => {
  if (!G.room || !own()) return;
  for (const m of MOBS.values()) {
    if (!m.owner) continue;
    const dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz);
    if (d > 28) { m.x = P.x + 1; m.z = P.z + 1; m.y = P.y; continue; }
    if (d > 3) { m.dir = Math.atan2(-dx, -dz); m.moving = true; m.timer = 1.2; m.panic = d > 8 ? 1 : 0; }
    else m.moving = false;
  }
}, 400);

// Evcil kurt savaşı: oyuncunun yakınındaki zombi/iskelet/örümceğe saldırır
setInterval(() => {
  if (!G.room || !own()) return;
  for (const w of MOBS.values()) {
    if (w.kind !== 'wolf' || !w.owner) continue;
    let best = null, bd = 12;
    const foes = [
      ...UND.undeadList().map(o => ({ o, h: UND.hitUndeadObj })),
      ...SPD.spiderList().map(o => ({ o, h: SPD.hitSpiderObj }))
    ];
    for (const f of foes) {
      const d = Math.hypot(f.o.x - w.x, f.o.z - w.z);
      if (d < bd && Math.hypot(f.o.x - P.x, f.o.z - P.z) < 16) { bd = d; best = f; }
    }
    if (!best) continue;
    if (bd > 1.6) {
      w.dir = Math.atan2(-(best.o.x - w.x), -(best.o.z - w.z));
      w.moving = true; w.timer = 1; w.panic = 1;
    } else if (!w.hitCd || w.hitCd < Date.now()) {
      w.hitCd = Date.now() + 1000;
      best.h(best.o, 2);
    }
  }
}, 400);

window.__spawnPet = kind => {
  const id = kind + Date.now().toString(36);
  _create(id, P.x + 2, P.y + 1, P.z, 0, -1);
};

window.__applyFeed = (id, t) => {
  const m = MOBS.get(id);
  if (!m || !own()) return;
  const k = m.kind;
  const ok = (FOOD[k] === t) || (k === 'wolf' && t === N.KEMIK) || (k === 'cat' && fish(t));
  if (!ok) return;
  if (k === 'wolf' || k === 'cat') {
    if (!m.owner && Math.random() < 0.4) { m.owner = 'me'; hearts(m); }
    return;
  }
  if (m.baby || (m.cool || 0) > Date.now()) return;
  m.love = Date.now() + 30000; hearts(m);
};
