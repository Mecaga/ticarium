// DOSYA: js/game/snowball.js
import { N } from '../world/idtable.js';
import { solid } from '../world/world.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { eco } from './economy.js';
import { isCreative } from './creative.js';
import { drawHud } from '../ui/ui.js';
import { sfx } from '../core/sound.js';
import { addNotify } from './snowhit.js';

const T = N.KAR_TOPU, flying = [];
const mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), geo = new THREE.SphereGeometry(0.12, 8, 6);

export function throwSnowball() {
  if (!G.scene) return;
  if (!isCreative()) { if ((eco.inv[T] || 0) < 1) return; eco.inv[T]--; drawHud(); }
  const cp = Math.cos(P.pitch);
  const d = new THREE.Vector3(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(P.x + d.x * 0.5, P.y + 1.5, P.z + d.z * 0.5);
  G.scene.add(m);
  flying.push({ m, v: d.multiplyScalar(18), life: 3 });
  sfx.place();
}

let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i], p = f.m.position;
    f.v.y -= 9 * dt; f.life -= dt;
    p.addScaledVector(f.v, dt);
    let hit = f.life <= 0 || solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z));
    if (!hit) hit = addNotify(p);          // canlıya çarptı mı (snowhit.js)
    if (hit) { G.scene.remove(f.m); flying.splice(i, 1); }
  }
})(last);
