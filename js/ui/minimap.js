// DOSYA: js/ui/minimap.js
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { gameClock } from '../world/sky.js';
import { get, surfaceY, isLoaded, TYPES } from '../world/world.js';

const SIZE = 140, N = 70, RANGE = 35;   // piksel, hücre sayısı, yarıçap (blok)
const wrap = document.createElement('div');
wrap.style.cssText = 'position:fixed;right:8px;top:8px;width:' + SIZE + 'px;z-index:8;pointer-events:none;display:none';
const cv = document.createElement('canvas');
cv.width = cv.height = SIZE;
cv.style.cssText = 'width:' + SIZE + 'px;height:' + SIZE + 'px;border-radius:8px;background:#0008;border:2px solid #fff8;image-rendering:pixelated';
const info = document.createElement('div');
info.style.cssText = 'color:#fff;font:12px monospace;text-align:center;text-shadow:0 0 3px #000;margin-top:2px';
wrap.append(cv, info);
document.body.appendChild(wrap);
const g = cv.getContext('2d');

const trail = [];   // gidilen yol
let lastTx = 1e9, lastTz = 1e9;
const colCache = {};
const colOf = t => {
  if (colCache[t] !== undefined) return colCache[t];
  const i = TYPES[t];
  return (colCache[t] = i ? [(i.color >> 16) & 255, (i.color >> 8) & 255, i.color & 255] : [70, 70, 70]);
};

function compass() {
  const deg = ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360;
  const names = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  return names[Math.round(deg / 45) % 8] + ' ' + Math.round(deg) + '°';
}

function draw() {
  const r = G.room;
  wrap.style.display = r ? 'block' : 'none';
  if (!r) { trail.length = 0; return; }
  if (Math.hypot(P.x - lastTx, P.z - lastTz) > 2) {
    lastTx = P.x; lastTz = P.z;
    trail.push([P.x, P.z]);
    if (trail.length > 300) trail.shift();
  }
  const img = g.createImageData(N, N), d = img.data, cs = RANGE * 2 / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = Math.floor(P.x - RANGE + i * cs), z = Math.floor(P.z - RANGE + j * cs), k = (j * N + i) * 4;
    let c = [20, 20, 28], sh = 1;
    if (isLoaded(x, z)) {
      const y = surfaceY(x, z);
      if (y >= -128) {
        c = colOf(get(x, y, z));
        const yn = surfaceY(x - 1, z - 1);
        sh = yn > y ? 0.78 : yn < y ? 1.15 : 1;
      }
    }
    d[k] = Math.min(255, c[0] * sh); d[k + 1] = Math.min(255, c[1] * sh); d[k + 2] = Math.min(255, c[2] * sh); d[k + 3] = 255;
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = N;
  tmp.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, 0, 0, SIZE, SIZE);
  const s = SIZE / (RANGE * 2), px = x => (x - P.x + RANGE) * s, pz = z => (z - P.z + RANGE) * s;
  g.strokeStyle = '#ffe14a'; g.lineWidth = 2; g.beginPath();
  trail.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
  g.lineTo(px(P.x), pz(P.z)); g.stroke();
  const list = G.online && G.online.getPlayers ? G.online.getPlayers('') : [];
  g.fillStyle = '#5cf';
  for (const p of list) {
    if (p.me || p.dead) continue;
    const pos = G.online.playerPos ? G.online.playerPos(p.id) : null;
    if (!pos || Math.abs(pos.x - P.x) > RANGE || Math.abs(pos.z - P.z) > RANGE) continue;
    g.beginPath(); g.arc(px(pos.x), pz(pos.z), 3, 0, 6.3); g.fill();
  }
  g.save(); g.translate(SIZE / 2, SIZE / 2); g.rotate(-P.yaw);   // oyuncu oku bakış yönünü gösterir
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#ff5555'; g.font = 'bold 12px sans-serif'; g.fillText('K', SIZE / 2 - 4, 12);
  info.textContent = compass() + '  ' + Math.floor(P.x) + ' ' + Math.floor(P.z);
}
setInterval(draw, 400);
