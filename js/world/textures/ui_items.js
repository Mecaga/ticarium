import { hash } from './util.js';

// Disk, baskı şeması ve ansiklopedi dokuları. Eski kitap dokuları kaldırıldı.
const ANS_C = [140, 80, 190];
export const tiles = {
  disc: { c: [30, 30, 36], spr: true, px: (x, y) => {
    const r = Math.hypot(x - 7.5, y - 7.5);
    if (r > 6.5) return null;
    if (r < 1.6) return [200, 200, 205];
    if (r < 3) return [190, 60, 70];
    return r > 5.6 ? [60, 60, 70] : [24, 24, 30];
  } },
  bprint: { c: [60, 120, 200], px: (x, y) => {
    if (y >= 8 && y <= 11 && x >= 7 && x <= 8) return [60, 120, 200, 1];
    if (y >= 5 && y <= 11 && x >= 4 && x <= 11) return [240, 240, 250, 1];
    if (x % 4 === 0 || y % 4 === 0) return [150, 190, 240, 1];
    return [60, 120, 200, 0.95 + hash(x, y, 147) * 0.08];
  } },
  book5: { c: ANS_C, spr: true, px: (x, y) => {
    if (x < 3 || x > 12 || y < 2 || y > 13) return null;
    if (x === 3) return ANS_C.map(v => Math.round(v * 0.55));
    if (y >= 12) return [240, 235, 220];
    return (x === 5 && y >= 4 && y <= 8) ? [250, 230, 150] : ANS_C;
  } }
};
export const faces = { 143: 'disc', 144: 'disc', 145: 'disc', 146: 'bprint' };
export const flat = [143, 144, 145];
