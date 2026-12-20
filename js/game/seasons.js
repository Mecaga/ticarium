import { G } from '../core/state.js';
import { N } from '../world/idtable.js';
import { eachBlock, get, set, rebuild, surfaceY, WATER } from '../world/world.js';
import { recordChange } from './progress.js';
import { clock } from '../world/sky.js';
import { P } from '../entities/player.js';
import { toast } from '../ui/ui.js';

const own = () => !!(G.room && (G.room.solo || G.room.sim));
const DAY = 480;                                   // bir oyun günü (sn)
export const dayNo = () => Math.floor((Date.now() / 1000 + clock.off) / DAY);
export const season = () => ['🌸 İlkbahar', '☀️ Yaz', '🍂 Sonbahar', '❄️ Kış'][Math.floor(dayNo() / 7) % 4];   // 7 günde bir
export const moonPhase = () => dayNo() % 8;       // 0 dolunay .. 4 yeni ay
export const fullMoon = () => moonPhase() === 0;

let lastS = '';
setInterval(() => { if (G.room && season() !== lastS) { if (lastS) toast(season() + ' başladı'); lastS = season(); } }, 5000);

// Kışın göl yüzeyi donar, diğer mevsimlerde erir (yalnız yönetici; her turda en fazla 40 hücre)
const commit = (x, y, z, t) => { set(x, y, z, t); recordChange(x, y, z, t); if (G.online) G.online.sendBlock(x, y, z, t); };
setInterval(() => {
  if (!G.room || !own()) return;
  const winter = season().includes('Kış'), a = [];
  eachBlock([winter ? WATER : N.BUZ], (x, y, z) => { if (a.length < 400) a.push([x, y, z]); });
  let n = 0;
  for (const [x, y, z] of a) {
    if (n >= 40 || Math.hypot(x - P.x, z - P.z) > 60) continue;
    if (winter) { if (get(x, y + 1, z) === 0 && y <= 11) { commit(x, y, z, N.BUZ); n++; } }
    else if (y <= 11 && get(x, y - 1, z) !== 0) { commit(x, y, z, WATER); n++; }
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
