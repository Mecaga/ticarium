// DOSYA: js/game/bigcanvas.js
import { get, CANVAS, faceAt } from '../world/world.js';
import { getPaint, setPaint } from '../world/paints.js';
import { openDraw } from '../ui/draw.js';
import { recordPaint } from './progress.js';

// c: hücrenin artan eksendeki sırası (0..n-1). Panel sütunu (soldan sağa):
// f=0: sağ=+x -> artan; f=1: sağ=-z -> ters; f=2: sağ=-x -> ters; f=3: sağ=+z -> artan
const colOf = (f, c, n) => (f === 1 || f === 2) ? n - 1 - c : c;

// Aynı düzlemdeki bitişik tuvallerden n×n dolu kare bul (n = 5..2). Yoksa null.
export function findGroup(x, y, z) {
  const f = faceAt(x, y, z) & 3, ax = (f & 1) ? [0, 0, 1] : [1, 0, 0];   // yatay eksen
  const ok = (px, py, pz) => (get(px, py, pz) === CANVAS) && ((faceAt(px, py, pz) & 3) === f);
  for (const n of [5, 4, 3, 2]) {
    for (let oy = -(n - 1); oy <= 0; oy++) for (let oh = -(n - 1); oh <= 0; oh++) {
      let all = true; const cells = [];
      for (let r = 0; r < n && all; r++) for (let c = 0; c < n; c++) {
        const px = x + ax[0] * (oh + c), pz = z + ax[2] * (oh + c), py = y + oy + r;
        if (!ok(px, py, pz)) { all = false; break; }
        cells.push([px, py, pz, r, c]);
      }
      if (all) return { n, f, cells };
    }
  }
  return null;
}

// Büyük tuval: panel n*64 çözünürlükte açılır, kaydedince parçalar her tuvale basılır
export function openBig(g) {
  const n = g.n, S = 64, W = S * n;
  const big = document.createElement('canvas'); big.width = big.height = W;
  const c2 = big.getContext('2d');
  c2.fillStyle = '#fff'; c2.fillRect(0, 0, W, W);
  let pending = g.cells.length;
  const done = () => {
    openDraw(big.toDataURL(), data => {
      const im = new Image();
      im.onload = () => {
        for (const [px, py, pz, r, c] of g.cells) {
          const cc = colOf(g.f, c, n);
          const t = document.createElement('canvas'); t.width = t.height = S;
          t.getContext('2d').drawImage(im, cc * S, (n - 1 - r) * S, S, S, 0, 0, S, S);
          const d = t.toDataURL('image/png');
          setPaint(px, py, pz, d); recordPaint(px, py, pz, d);
        }
      };
      im.src = data;
    }, W);
  };
  for (const [px, py, pz, r, c] of g.cells) {
    const cc = colOf(g.f, c, n);
    const d = getPaint(px, py, pz);
    if (!d) { if (--pending === 0) done(); continue; }
    const im = new Image();
    im.onload = () => { c2.drawImage(im, cc * S, (n - 1 - r) * S, S, S); if (--pending === 0) done(); };
    im.src = d;
  }
}
