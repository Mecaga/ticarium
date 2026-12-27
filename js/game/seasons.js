// DOSYA: js/game/seasons.js
import { G } from '../core/state.js';
import { N } from '../world/idtable.js';
import { get, set, rebuild, surfaceY, isLoaded, SNOW_H, WATER, SEA } from '../world/world.js';
import { recordChange } from './progress.js';
import { clock, setSkyTint } from '../world/sky.js';
import { P } from '../entities/player.js';
import { toast } from '../ui/ui.js';

const own = () => !!(G.room && (G.room.solo || G.room.sim));
const DAY = 480;                                   // bir oyun günü (sn)
const SEASON_DAYS = 7;
const SEASONS = [
  { label: '🌸 İlkbahar', tint: 0xd8f3dc, strength: 0.10 },
  { label: '☀️ Yaz',      tint: 0xfff3b0, strength: 0.08 },
  { label: '🍂 Sonbahar', tint: 0xffb77a, strength: 0.16 },
  { label: '❄️ Kış',      tint: 0xcfe8ff, strength: 0.16 }
];
export const dayNo = () => Math.floor((Date.now() / 1000 + clock.off) / DAY);
const seasonIdx = () => Math.floor(dayNo() / SEASON_DAYS) % 4;
export const season = () => SEASONS[seasonIdx()].label;   // 7 günde bir
export const seasonRemainingSec = () => {
  const secInCycle = (((Date.now() / 1000 + clock.off) % (DAY * SEASON_DAYS)) + DAY * SEASON_DAYS) % (DAY * SEASON_DAYS);
  return Math.max(0, Math.ceil(DAY * SEASON_DAYS - secInCycle));
};
export const moonPhase = () => dayNo() % 8;       // 0 dolunay .. 4 yeni ay
export const fullMoon = () => moonPhase() === 0;

let lastS = '';
const applySeasonTint = () => {
  const s = SEASONS[seasonIdx()];
  setSkyTint(s.tint, s.strength);
};
setInterval(() => {
  if (!G.room) { lastS = ''; setSkyTint(0xffffff, 0); return; }
  const cur = season();
  if (cur !== lastS) {
    if (lastS) toast(cur + ' başladı');
    lastS = cur;
    applySeasonTint();
  }
}, 5000);

// Kışın göl yüzeyi donar, diğer mevsimlerde erir (yalnız yönetici; rastgele örnekleme, her turda en fazla 40 hücre)
const commit = (x, y, z, t) => { set(x, y, z, t); recordChange(x, y, z, t); if (G.online) G.online.sendBlock(x, y, z, t); };
const rn = n => Math.floor(Math.random() * n);
setInterval(() => {
  if (!G.room || !own()) return;
  const winter = season().includes('Kış');
  let n = 0;
  for (let i = 0; i < 150 && n < 40; i++) {
    const x = Math.floor(P.x) + rn(121) - 60, z = Math.floor(P.z) + rn(121) - 60;
    if (!isLoaded(x, z)) continue;
    const t = get(x, SEA, z);
    if (winter && t === WATER && get(x, SEA + 1, z) === 0) { commit(x, SEA, z, N.BUZ); n++; }
    else if (!winter && t === N.BUZ) { commit(x, SEA, z, WATER); n++; }
  }
  if (n) rebuild(2);
}, 4000);

// Kum fırtınası: çölde (KUM zemin) yağmurla aynı sıklıkta turuncu sis, yavaşlatma
const el = document.createElement('div');
el.style.cssText = 'position:fixed;inset:0;background:rgba(210,160,80,.45);pointer-events:none;z-index:3;display:none';
document.body.appendChild(el);
let storm = false, stormUntil = 0;
setInterval(() => {
  if (!G.room) { el.style.display = 'none'; return; }
  const y = surfaceY(Math.floor(P.x), Math.floor(P.z)), onSand = y >= 0 && get(Math.floor(P.x), y, Math.floor(P.z)) === N.KUM;
  if (!storm && onSand && Math.random() < 0.02) { storm = true; stormUntil = Date.now() + 40000; toast('🌪️ Kum fırtınası'); }
  if (storm && (!onSand || Date.now() > stormUntil)) storm = false;
  el.style.display = storm ? 'block' : 'none';
  P.fast = P.fast && !storm;   // fırtınada hız artışı kapalı
}, 2000);
export const sandStorm = () => storm;

// Çığ (tundra ve karlı dağ)
const rnd = n => Math.floor(Math.random() * n);
const avalanche = () => {
  for (let i = 0; i < 20; i++) {
    const x = Math.floor(P.x) + rnd(41) - 20, z = Math.floor(P.z) + rnd(41) - 20;
    const y = surfaceY(x, z);
    if (y < SNOW_H - 2 || get(x, y, z) !== N.KAR) continue;
    // eğim: komşular arasında en alçak olan
    let best = null, by = y;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ny = surfaceY(x + dx, z + dz);
      if (ny >= 0 && ny < by - 1) { by = ny; best = [dx, dz]; }
    }
    if (!best) continue;
    toast('⚠️ Çığ!');
    let k = 0;
    const iv = setInterval(() => {
      const cx = x + best[0] * k, cz = z + best[1] * k, cy = surfaceY(cx, cz);
      if (cy >= 0 && k < 8) { commit(cx, cy, cz, 0); commit(cx + best[0], surfaceY(cx + best[0], cz + best[1]) + 1, cz + best[1], N.KAR_2); rebuild(2); k++; }
      else clearInterval(iv);
    }, 250);
    return;
  }
};
setInterval(() => { if (G.room && own() && Math.random() < 0.05) avalanche(); }, 10000);

// Meteor (gece)
const meteor = () => {
  if (!G.scene) return;
  const hr = ((((Date.now() / 1000 + clock.off) % DAY) / DAY) * 24 + 6) % 24;
  if (hr < 18 && hr > 6) return;
  const tx = Math.floor(P.x) + rnd(61) - 30, tz = Math.floor(P.z) + rnd(61) - 30, ty = surfaceY(tx, tz);
  if (ty < 0) return;
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshBasicMaterial({ color: 0xff7a20 }));
  m.position.set(tx + 40, ty + 80, tz + 20);
  G.scene.add(m);
  const t0 = performance.now(), from = m.position.clone(), to = { x: tx + 0.5, y: ty + 1, z: tz + 0.5 };
  (function fall(now) {
    const k = Math.min(1, (now - t0) / 3500);
    m.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, from.z + (to.z - from.z) * k);
    m.rotation.x += 0.1; m.rotation.y += 0.07;
    if (k < 1) return requestAnimationFrame(fall);
    G.scene.remove(m);
    if (!own()) return;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
      if (dx * dx + dz * dz > 5) continue;
      const y = surfaceY(tx + dx, tz + dz);
      if (y >= 0) commit(tx + dx, y, tz + dz, 0);
    }
    commit(tx, ty - 1, tz, N.DEMIR_CEVHERI);
    if (Math.random() < 0.5) commit(tx + 1, ty - 1, tz, N.DEMIR_CEVHERI);
    rebuild(3);
  })(t0);
};
setInterval(() => { if (G.room && Math.random() < 0.04) meteor(); }, 15000);
