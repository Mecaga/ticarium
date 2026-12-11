// DOSYA: js/game/camview.js
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { solid } from '../world/world.js';
import { makeAvatar, animateAvatar } from '../entities/avatars.js';

export const cam = { mode: 0 };   // 0: 1. şahıs, 1: 2. şahıs (önden), 2: 3. şahıs (arkadan)
let me = null, lx = 0, lz = 0;

const btn = document.createElement('div');
btn.className = 'btn';
btn.id = 'bCam';
btn.textContent = '👀';
btn.style.cssText = 'left:8px;top:140px;width:44px;height:44px;font-size:22px;display:none;z-index:25';
document.body.appendChild(btn);
const next = e => { e.preventDefault(); e.stopPropagation(); cam.mode = (cam.mode + 1) % 3; };
btn.addEventListener('touchstart', next, { passive: false });
btn.addEventListener('mousedown', next);
setInterval(() => { btn.style.display = G.room ? 'flex' : 'none'; if (!G.room) cam.mode = 0; }, 500);

// Kamerayı konumlandırır. eye: göz noktası. Dönüş: [x, y, z, yaw, pitch]
export function placeCam(eye, yaw, pitch) {
  if (!G.scene) return [eye[0], eye[1], eye[2], yaw, pitch];
  if (!me) { me = makeAvatar('', 'me'); me.visible = false; G.scene.add(me); me.userData.mats.forEach(m => { m.transparent = false; }); }
  if (cam.mode === 0) { me.visible = false; return [eye[0], eye[1], eye[2], yaw, pitch]; }
  const front = cam.mode === 1;
  const cp = Math.cos(pitch);
  // bakış yönü
  const dx = -Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = -Math.cos(yaw) * cp;
  const sign = front ? 1 : -1, want = 4;
  let t = want;
  for (let s = 0.3; s <= want; s += 0.25) {
    if (solid(Math.floor(eye[0] + sign * dx * s), Math.floor(eye[1] + sign * dy * s + 0.3), Math.floor(eye[2] + sign * dz * s))) { t = Math.max(0.6, s - 0.3); break; }
  }
  const cx = eye[0] + sign * dx * t, cy = eye[1] + sign * dy * t + (front ? 0 : 0.4), cz = eye[2] + sign * dz * t;
  // avatar
  me.visible = true;
  me.position.set(P.x, P.y, P.z);
  me.rotation.y = yaw;
  me.userData.head.rotation.x = pitch;
  me.scale.y = P.sneak ? 0.88 : 1;
  const sp = Math.hypot(P.x - lx, P.z - lz) * 60; lx = P.x; lz = P.z;
  animateAvatar({ mesh: me, phase: me.userData.ph || 0, swing: 0 }, Math.min(sp, 6), 1 / 60);
  // 2. şahıs: kamera önde, avatara bakar (yaw + π, pitch ters)
  return front ? [cx, cy, cz, yaw + Math.PI, -pitch] : [cx, cy, cz, yaw, pitch];
}
