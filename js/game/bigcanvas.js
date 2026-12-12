// DOSYA: js/game/bigcanvas.js

import { get, CANVAS, faceAt } from '../world/world.js';
import { getPaint, setPaint } from '../world/paints.js';
import { openDraw } from '../ui/draw.js';
import { recordPaint } from './progress.js';
import { toast } from '../ui/ui.js';

const S = 64;
const LK = 'bd_cvlock_';
const lkey = () => LK + ((window.G && G.room && (G.room.wid || G.room.code)) || 'x');
const locks = () => {
  try { return JSON.parse(localStorage.getItem(lkey()) || '[]'); } catch (e) { return []; }
};
const gid = g => g.cells[0].slice(0, 3).join('_');

export const lockedCells = () => {
  const s = new Set();
  for (const L of locks()) for (const c of L.c) s.add(c);
  return s;
};
export const isLockedAt = (x, y, z) => lockedCells().has(x + '_' + y + '_' + z);
export function isLockedGroup(g) {
  return locks().some(L => L.id === gid(g));
}
export function toggleLock(g) {
  let a = locks();
  if (a.some(L => L.id === gid(g))) a = a.filter(L => L.id !== gid(g));
  else a.push({ id: gid(g), n: g.n, f: g.f, c: g.cells.map(c => c.slice(0, 3).join('_')) });
  localStorage.setItem(lkey(), JSON.stringify(a));
}

export function findLocked(x, y, z) {
  const k = x + '_' + y + '_' + z;
  const L = locks().find(l => l.c.includes(k));
  return L
    ? {
        n: L.n,
        f: L.f,
        cells: L.c.map((s, i) => {
          const [a, b, c] = s.split('_').map(Number);
          return [a, b, c, Math.floor(i / L.n), i % L.n];
        }),
        locked: true
      }
    : null;
}

const ok = (x, y, z, f) => get(x, y, z) === CANVAS && (faceAt(x, y, z) & 3) === f && !isLockedAt(x, y, z);
// Soldan sağa dünya yönü: oyuncu tuvale bakınca sağ taraf
const RIGHT = [[-1, 0], [0, -1], [1, 0], [0, 1]]; // f=0..3 için (dx, dz)

let activeSession = 0;

export function findGroup(x, y, z) {
  const f = faceAt(x, y, z) & 3;
  const [rx, rz] = RIGHT[f];

  // Sol-alt köşeyi bul: sola ve aşağı doğru en fazla 5 hücre
  let l = 0;
  while (l < 5 && ok(x - rx * (l + 1), y, z - rz * (l + 1), f)) l++;
  let d = 0;
  while (d < 5 && ok(x, y - (d + 1), z, f)) d++;

  const bx = x - rx * l;
  const bz = z - rz * l;
  const by = y - d;

  // Genişlik/yükseklik: tam dolu en büyük kare (2..5)
  let n = 1;
  for (let k = 2; k <= 5; k++) {
    let all = true;
    for (let r = 0; r < k && all; r++) {
      for (let c = 0; c < k; c++) {
        if (!ok(bx + rx * c, by + r, bz + rz * c, f)) {
          all = false;
          break;
        }
      }
    }
    if (all) n = k;
    else break;
  }

  if (n < 2) return null;

  const cells = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      cells.push([bx + rx * c, by + r, bz + rz * c, r, c]);
    }
  }
  return { n, f, cells };
}

// c: soldan sağa sütun (ekranda), r: aşağıdan yukarı satır. Panel satırı yukarıdan başlar.
export function openBig(g) {
  const session = ++activeSession;
  const n = g.n;
  const W = S * n;

  const big = document.createElement('canvas');
  big.width = big.height = W;
  const c2 = big.getContext('2d');
  c2.fillStyle = '#fff';
  c2.fillRect(0, 0, W, W);

  let left = g.cells.length;
  let opened = false;

  const finish = () => {
    if (opened || session !== activeSession) return;
    opened = true;

    const lockInfo = {
      locked: () => isLockedGroup(g),
      toggle: () => toggleLock(g)
    };

    openDraw(big.toDataURL('image/png'), data => {
      if (isLockedGroup(g)) return toast('🔒 Kilitli');
      if (!data || session !== activeSession) return;
      const im = new Image();
      im.onload = () => {
        if (session !== activeSession) return;
        const t = document.createElement('canvas');
        t.width = t.height = S;
        const tx = t.getContext('2d');
        let i = 0;

        const step = () => {
          if (session !== activeSession) return;
          for (let k = 0; k < 3 && i < g.cells.length; k++, i++) {
            const [px, py, pz, r, c] = g.cells[i];
            tx.clearRect(0, 0, S, S);
            tx.drawImage(im, c * S, (n - 1 - r) * S, S, S, 0, 0, S, S);
            const cellData = t.toDataURL('image/png');
            setPaint(px, py, pz, cellData);
            recordPaint(px, py, pz, cellData);
          }
          if (i < g.cells.length) requestAnimationFrame(step);
        };

        step();
      };
      im.src = data;
    }, W, lockInfo);
  };

  if (left === 0) {
    finish();
    return;
  }

  for (const [px, py, pz, r, c] of g.cells) {
    const d = getPaint(px, py, pz);
    if (!d) {
      if (--left === 0) finish();
      continue;
    }
    const im = new Image();
    im.onload = () => {
      if (session !== activeSession) return;
      c2.drawImage(im, c * S, (n - 1 - r) * S, S, S);
      if (--left === 0) finish();
    };
    im.onerror = () => {
      if (session !== activeSession) return;
      if (--left === 0) finish();
    };
    im.src = d;
  }
}
