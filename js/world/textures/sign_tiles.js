import { N } from '../idtable.js';

// Tabela: blok kaplaması mevcut planks dokusu, eşya ikonu 16x16. PNG gerekmez.
const S = (c, px) => ({ c, spr: true, px });

export const tiles = {
  signEya: S([176, 132, 76], (x, y) => {
    if (y >= 2 && y <= 9 && x >= 1 && x <= 14) {
      if (y === 2 || y === 9 || x === 1 || x === 14) return [96, 66, 34];   // çerçeve
      if (y >= 4 && y <= 7 && x >= 3 && x <= 12) return [236, 226, 200];    // yazı alanı
      return [176, 132, 76];
    }
    if (x >= 7 && x <= 8 && y >= 10 && y <= 14) return [110, 74, 40];       // direk
    return null;
  })
};

export const faces = { [N.TABELA]: 'planks', [N.TABELA_EYA]: 'signEya' };
export const flat = [N.TABELA_EYA];
