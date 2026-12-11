// DOSYA: js/entities/player.js
import { get, solid, WATER, spawnPos, isLoaded, boxesOf } from '../world/world.js';
import { input } from '../ui/input.js';
import { N } from '../world/idtable.js';

const R = 0.3, PH = 1.7;
const sp0 = spawnPos();

export const pHooks = { onFall: null };
// Merdiven tırmanma kancası (stairs.js doldurur): (dt, ileri, tuşlar) -> dikey hız, ya da null (yerçekimi)
export const climbHook = { fn: null };
// İçinden geçilen ama çarpmayan bloklar (merdiven). Hedeflenebilir kalır.
const NOCOLL = new Set([N.TIRMANMA_MERDIVEN]);
const RAILS = [N.RAY, 156, 157, 158];

export const P = {
  x: sp0.x, y: sp0.y, z: sp0.z,
  vy: 0, ground: false, yaw: 0, pitch: 0,
  kx: 0, kz: 0,
  sx: sp0.x, sy: sp0.y, sz: sp0.z,
  fallY: sp0.y,
  inWater: false, underWater: false,
  sneak: false, fly: false, ghost: false, up: false, down: false, fast: false,
  riding: false
};

// Gövde kutusu (0,6 × 1,7) ile blok kutularının kesişimi. İnce şekiller (çit kolu, tuzak kapı,
// kapı levhası, ray) doğru çarpar. Tam bloklar solid() ile kontrol edilir.
export function collides(x, y, z) {
  if (P.ghost || P.riding) return false;
  const x0 = x - R, x1 = x + R, y0 = y, y1 = y + PH, z0 = z - R, z1 = z + R;
  for (let i = Math.floor(x0); i < x1; i++)
    for (let k = Math.floor(z0); k < z1; k++)
      for (let j = Math.floor(y0); j < y1; j++) {
        const t = get(i, j, k);
        if (!t || NOCOLL.has(t)) continue;
        const bs = boxesOf(t, i, j, k);
        if (bs) {
          for (const b of bs) {
            if (x0 < i + b[3] && x1 > i + b[0] && y0 < j + b[4] && y1 > j + b[1] && z0 < k + b[5] && z1 > k + b[2]) return true;
          }
        } else if (solid(i, j, k)) return true;
      }
  return false;
}

export function jump() {
  if (P.fly) return;
  if (P.inWater) { P.vy = P.underWater ? 4.4 : 6.8; P.ground = false; return; }
  if (P.ground) { P.vy = 8; P.ground = false; }
}

export function knock(dx, dz) {
  if (P.ghost) return;
  const l = Math.hypot(dx, dz) || 1;
  P.kx = dx / l * 8;
  P.kz = dz / l * 8;
  P.vy = Math.max(P.vy, 5);
  P.ground = false;
}

// Eğilirken kenardan düşmeyi engeller
function edgeOk(nx, nz) {
  return !(P.sneak && P.ground && !P.fly && !collides(nx, P.y - 0.4, nz) && collides(P.x, P.y - 0.4, P.z));
}
// Üstünde ray olan blok: yanından ileri gidince tek blok yükseklikteki rayın üstüne çıkılır
function railAbove(x, z) { return RAILS.includes(get(x, Math.floor(P.y) + 1, z)); }
function mv(nx, nz) {
  if (!edgeOk(nx, nz)) return;
  if (!collides(nx, P.y, nz)) { P.x = nx; P.z = nz; return; }
  if (P.ground && !P.fly) {   // alçak basamaklar otomatik çıkılır; raylı blok 1.1 blok
    const hs = railAbove(Math.floor(nx), Math.floor(nz)) ? [0.3, 0.55, 0.8, 1.1] : [0.3, 0.55, 0.8];
    for (const h of hs) if (!collides(nx, P.y + h, nz)) { P.x = nx; P.z = nz; P.y += h; return; }
  }
}

export function updatePlayer(dt, frozen) {
  if (frozen) return;
  if (P.riding) return;
  if (!isLoaded(Math.floor(P.x), Math.floor(P.z))) return;
  if (collides(P.x, P.y, P.z)) {   // üstümüze blok konduysa dışarı çık
    let ok = false;
    for (let r = 0.25; r <= 1.25 && !ok; r += 0.25) for (let a = 0; a < 8 && !ok; a++) {
      const nx = P.x + Math.cos(a * 0.785) * r, nz = P.z + Math.sin(a * 0.785) * r;
      if (!collides(nx, P.y, nz)) { P.x = nx; P.z = nz; ok = true; }
    }
    for (let dy = 0.25; dy <= 2.5 && !ok; dy += 0.25) if (!collides(P.x, P.y + dy, P.z)) { P.y += dy; ok = true; }
    P.vy = 0;
  }
  const wx = Math.floor(P.x), wz = Math.floor(P.z);
  P.inWater = get(wx, Math.floor(P.y + 0.4), wz) === WATER;
  P.underWater = get(wx, Math.floor(P.y + 1.6), wz) === WATER;
  if (P.ghost) { P.inWater = false; P.underWater = false; }

  const k = input.keys;
  let f = -input.jy, s = input.jx;
  if (k.KeyW) f += 1; if (k.KeyS) f -= 1;
  if (k.KeyD) s += 1; if (k.KeyA) s -= 1;
  if (k.Space) jump();

  const under = get(wx, Math.floor(P.y - 0.1), wz);
  const onIce = P.ground && under === N.BUZ;

  const decay = Math.max(0, 1 - (get(Math.floor(P.x), Math.floor(P.y - 0.1), Math.floor(P.z)) === N.BUZ ? 1.2 : 5) * dt);
  P.kx *= decay; P.kz *= decay;

  let sp = P.fly ? (P.ghost ? 10 : 7) : P.inWater ? 2.6 : 4.5;
  if (P.fast) sp *= 2;
  if (onIce && !P.sneak) sp *= 1.5;   // buzda hızlı, buzdan inince normal
  if (P.sneak && !P.fly) sp *= 0.4;
  const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw);
  const vx = (-sn * f + cs * s) * sp + P.kx, vz = (-cs * f - sn * s) * sp + P.kz;
  mv(P.x + vx * dt, P.z);
  mv(P.x, P.z + vz * dt);

  if (P.fly) {   // uçuş: yerçekimi yok
    const up = P.up || k.Space, dn = P.down || k.ShiftLeft || P.sneak;
    P.vy = (up ? 8 : 0) - (dn ? 8 : 0);
    P.fallY = P.y; P.ground = false;
    const ny = P.y + P.vy * dt;
    if (P.ghost || !collides(P.x, ny, P.z)) P.y = ny; else P.vy = 0;
    return;
  }

  // Merdiven: yerçekimi yerine tırmanma hızı (null dönerse normal fizik çalışır)
  const cv = climbHook.fn ? climbHook.fn(dt, f, k) : null;
  if (cv !== null) {
    P.vy = cv; P.ground = false; P.fallY = P.y;
    const cy = P.y + P.vy * dt;
    if (!collides(P.x, cy, P.z)) P.y = cy; else P.vy = 0;
    return;
  }

  if (P.inWater) {
    P.vy = Math.max(-3, P.vy - 7 * dt);
    P.vy *= Math.max(0, 1 - 2.5 * dt);
    P.fallY = P.y;
  } else {
    P.vy = Math.max(-40, P.vy - 22 * dt);
  }
  const ny = P.y + P.vy * dt;
  let landed = false;
  if (!collides(P.x, ny, P.z)) { P.y = ny; P.ground = false; }
  else { if (P.vy < 0) { P.ground = true; landed = true; } P.vy = 0; }

  if (P.ground) {
    const d = P.fallY - P.y;
    if (landed && d > 3 && pHooks.onFall) pHooks.onFall(Math.floor(d - 3));
    P.fallY = P.y;
  } else if (P.y > P.fallY) {
    P.fallY = P.y;
  }

  if (P.ground) { P.sx = P.x; P.sy = P.y; P.sz = P.z; }
}

// Araçtan inince: hücrenin yanında, altı katı ve gövdeye yeri olan ilk nokta. Yoksa null.
export function freeSpotNear(bx, by, bz) {
  P.riding = false;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = bx + dx, z = bz + dz;
    if (!solid(x, by - 1, z)) continue;
    if (collides(x + 0.5, by, z + 0.5)) continue;
    return { x: x + 0.5, y: by, z: z + 0.5 };
  }
  return null;
}
