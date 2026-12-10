// DOSYA: js/game/xpbottle.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, solid } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { isCreative } from './creative.js';
import { drawHud } from '../ui/ui.js';
import { addXp } from './xp.js';
import { sfx } from '../core/sound.js';

const T = N.XP_SISESI;
TYPES[T] = { name: 'XP şişesi', color: 0x7bd936, base: 30 };
eco.inv[T] = eco.inv[T] || 0; eco.raw[T] = 30; eco.trend[T] = 0;
const tl = tileOf('glass') !== undefined ? tileOf('glass') : 0;
FACE_TILES[T] = [tl, tl, tl];
addFlat(T);
if (!CATS[4][1].includes(T)) CATS[4][1].push(T);
RECIPES.push({ out: [T, 1], shapeless: [N.CAM, N.ELMAS] });

const flying = [];
export function throwBottle() {
  if (!G.scene) return;
  if (!isCreative()) { if ((eco.inv[T] || 0) < 1) return; eco.inv[T]--; drawHud(); }
  const cp = Math.cos(P.pitch);
  const d = new THREE.Vector3(-Math.sin(P.yaw) * cp, Math.sin(P.pitch) + 0.15, -Math.cos(P.yaw) * cp);
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x7bd936 }));
  m.position.set(P.x, P.y + 1.5, P.z);
  G.scene.add(m);
  flying.push({ m, v: d.multiplyScalar(14) });
  sfx.place();
}

function burst(p) {
  const parts = [];
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9cff4a : 0xffffff, transparent: true }));
    s.position.copy(p);
    s.userData.v = new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 5, (Math.random() - 0.5) * 5);
    G.scene.add(s); parts.push(s);
  }
  let t = 0;
  const iv = setInterval(() => {
    t += 0.05;
    parts.forEach(s => { s.position.addScaledVector(s.userData.v, 0.05); s.userData.v.y -= 0.4; s.material.opacity = Math.max(0, 1 - t * 1.6); });
    if (t > 0.7) { clearInterval(iv); parts.forEach(s => G.scene.remove(s)); }
  }, 50);
}

let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i], p = f.m.position;
    f.v.y -= 18 * dt;
    p.addScaledVector(f.v, dt);
    f.m.rotation.x += dt * 8;
    if (solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) || p.y < -132) {
      burst(p.clone());
      G.scene.remove(f.m); flying.splice(i, 1);
      addXp(3 + Math.floor(Math.random() * 9));
      sfx.splash?.();
    }
  }
})(last);
