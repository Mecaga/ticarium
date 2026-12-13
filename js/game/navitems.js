// DOSYA: js/game/navitems.js
import { N } from '../world/idtable.js';
import { TYPES, CATS, get, surfaceY, isLoaded, spawnPos } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat, iconCanvas } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES } from './recipes.js';
import { gameClock, gamePhase } from '../world/sky.js';
import { bedSpawnPos } from './bed.js';
import { P } from '../entities/player.js';
import { G } from '../core/state.js';
import { toast } from '../ui/ui.js';
import { ICON_PX } from '../world/textures.js';

function reg(id, name, color, base) {
  TYPES[id] = { name, color, base };
  eco.inv[id] = eco.inv[id] || 0; eco.raw[id] = base; eco.trend[id] = 0;
  const t = tileOf('stick'); FACE_TILES[id] = [t, t, t];
  addFlat(id);
  if (!CATS[3][1].includes(id)) CATS[3][1].push(id);
}
reg(N.KAGIT, 'Kağıt', 0xf0f0e0, 6);
reg(N.SEKER_KAMISI, 'Şeker kamışı', 0x8fd070, 5);
reg(N.SAAT, 'Saat', 0xe0b040, 60);
reg(N.PUSULA, 'Pusula', 0xc0c0c8, 60);
reg(N.HARITA, 'Harita', 0xe8d8a0, 40);
RECIPES.push({ out: [N.KAGIT, 3], pat: [[N.SEKER_KAMISI, N.SEKER_KAMISI, N.SEKER_KAMISI]] });
RECIPES.push({ out: [N.HARITA, 1], pat: [[N.KAGIT, N.KAGIT, N.KAGIT], [N.KAGIT, N.PUSULA, N.KAGIT], [N.KAGIT, N.KAGIT, N.KAGIT]] });
RECIPES.push({ out: [N.SAAT, 1], pat: [[0, N.ALTIN_KULCE, 0], [N.ALTIN_KULCE, N.KOMUR, N.ALTIN_KULCE], [0, N.ALTIN_KULCE, 0]] });
RECIPES.push({ out: [N.PUSULA, 1], pat: [[0, N.DEMIR_KULCE, 0], [N.DEMIR_KULCE, N.KOMUR, N.DEMIR_KULCE], [0, N.DEMIR_KULCE, 0]] });

// Animasyonlu ikonlar: saat ibresi gün saatini, pusula iğnesi spawn yönünü gösterir
const dial = (draw) => (x, y) => draw(x - 7.5, y - 7.5);
const ring = (dx, dy) => Math.hypot(dx, dy);
function needle(dx, dy, ang, len) {
  const px = Math.sin(ang), py = -Math.cos(ang), t = dx * px + dy * py;
  return t > 0 && t < len && Math.abs(dx * py - dy * px) < 0.7;
}
function spawnAngle() {
  const s = bedSpawnPos() || spawnPos();
  return Math.atan2(s.x - P.x, -(s.z - P.z)) + P.yaw;   // ekran yukarısına göre
}
ICON_PX[N.SAAT] = dial((dx, dy) => {
  const r = ring(dx, dy);
  if (r > 7) return null;
  const a = gamePhase() * Math.PI * 2;
  if (needle(dx, dy, a, 6)) return [30, 30, 30];
  return r > 6 ? [120, 80, 20] : [235, 205, 120];
});
ICON_PX[N.PUSULA] = dial((dx, dy) => {
  const r = ring(dx, dy);
  if (r > 7) return null;
  if (needle(dx, dy, spawnAngle(), 6)) return [220, 40, 40];
  if (needle(dx, dy, spawnAngle() + Math.PI, 4)) return [240, 240, 240];
  return r > 6 ? [60, 60, 70] : [150, 155, 170];
});
// ikonlar önbellekli: ikon yenilemek için ikon önbelleğini sıfırla
setInterval(() => { if (G.room && (eco.sel === N.SAAT || eco.sel === N.PUSULA)) { import('../world/textures.js').then(m => m.clearIcons && m.clearIcons()); import('../ui/ui.js').then(m => m.drawHud()); } }, 1000);

// Harita: bulunduğun chunk'ın üstten görünümü
const COL = {};
export function useMap() {
  const CW = 25, cx = Math.floor(P.x / CW) * CW, cz = Math.floor(P.z / CW) * CW;
  const S = 12, cv = document.createElement('canvas'); cv.width = cv.height = CW * S;
  const g = cv.getContext('2d');
  for (let dz = 0; dz < CW; dz++) for (let dx = 0; dx < CW; dx++) {
    const x = cx + dx, z = cz + dz;
    let c = '#222';
    if (isLoaded(x, z)) {
      const y = surfaceY(x, z), t = y >= 0 || y < 0 ? get(x, y, z) : 0;
      const info = TYPES[t];
      c = '#' + ((info ? info.color : 0x444444) | 0).toString(16).padStart(6, '0');
      const sh = 0.75 + 0.25 * ((y + 32) % 8) / 8; g.globalAlpha = 1;
      g.fillStyle = c; g.fillRect(dx * S, dz * S, S, S);
      g.fillStyle = `rgba(0,0,0,${1 - sh})`; g.fillRect(dx * S, dz * S, S, S);
    } else { g.fillStyle = c; g.fillRect(dx * S, dz * S, S, S); }
  }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1;
  for (let i = 0; i <= CW; i += 5) {
    g.beginPath();
    g.moveTo(i * S, 0); g.lineTo(i * S, CW * S);
    g.moveTo(0, i * S); g.lineTo(CW * S, i * S);
    g.stroke();
  }
  g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText('K ↑', 6, 18);
  g.fillStyle = '#fff'; g.beginPath(); g.arc((P.x - cx) * S, (P.z - cz) * S, 5, 0, 7); g.fill();
  g.strokeStyle = '#000'; g.stroke();
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;gap:8px';
  cv.style.cssText = 'width:min(88vw,330px);image-rendering:pixelated;border:4px solid #c9a96e;border-radius:6px';
  const b = document.createElement('button'); b.textContent = 'Kapat'; b.style.cssText = 'padding:10px 24px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700';
  b.onclick = () => el.remove();
  el.append(cv, b); document.body.appendChild(el);
}
