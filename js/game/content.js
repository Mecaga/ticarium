// Dosya : js/game/content.js
import { N } from '../world/idtable.js';
import { RECIPES, WOOLANY } from './recipes.js';
import { SMELT } from '../ui/furnace.js';

// Yenebilenler: numara -> açlık puanı. NOPX: yerleştirilemeyenler.
export const FOODX = {
  [N.KEK]: 10, [N.MARUL]: 2, [N.PANCAR]: 3, [N.SALATALIK]: 2, [N.SALATALIK_SALATASI]: 6, [N.MARUL_SALATASI]: 5,
  [N.PANCAR_CORBASI]: 7, [N.DOMATES_CORBASI]: 7, [N.SEBZE_CORBASI]: 9, [N.PATATES_KIZARTMASI]: 8
};
export const NOPX = [N.YUMURTA, N.SUT_KOVASI, N.HAMUR];

// Ocak: eski numaralar silinir, yenileri yazılır
for (const k in SMELT) delete SMELT[k];
Object.assign(SMELT, {
  [N.DEMIR_CEVHERI]: N.DEMIR_KULCE, [N.ALTIN_CEVHERI]: N.ALTIN_KULCE, [N.KUM]: N.CAM,
  [N.ET]: N.PISMIS_ET, [N.PATATES]: N.PATATES_KIZARTMASI
});

const R = (out, shapeless) => RECIPES.push({ out, shapeless });
RECIPES.push({ out: [N.DEMIR_BLOK, 1], pat: [[N.DEMIR_KULCE, N.DEMIR_KULCE, N.DEMIR_KULCE], [N.DEMIR_KULCE, N.DEMIR_KULCE, N.DEMIR_KULCE], [N.DEMIR_KULCE, N.DEMIR_KULCE, N.DEMIR_KULCE]] });
RECIPES.push({ out: [N.ELMAS_BLOK, 1], pat: [[N.ELMAS, N.ELMAS, N.ELMAS], [N.ELMAS, N.ELMAS, N.ELMAS], [N.ELMAS, N.ELMAS, N.ELMAS]] });
R([N.DEMIR_KULCE, 9], [N.DEMIR_BLOK]);
R([N.ELMAS, 9], [N.ELMAS_BLOK]);
R([N.YESIL_BOYA, 2], [N.SARI_BOYA, N.MAVI_BOYA]);
R([N.TURUNCU_BOYA, 2], [N.SARI_BOYA, N.KIRMIZI_BOYA]);
R([N.MOR_BOYA, 2], [N.KIRMIZI_BOYA, N.MAVI_BOYA]);
R([N.HAMUR, 1, N.KOVA], [N.BUGDAY, N.BUGDAY, N.BUGDAY, N.SU_KOVASI]);
R([N.KEK, 1, N.KOVA], [N.SUT_KOVASI, N.HAMUR, N.YUMURTA]);
R([N.SALATALIK_SALATASI, 1], [N.DOMATES, N.SALATALIK]);
R([N.MARUL_SALATASI, 1], [N.MARUL, N.SOGAN]);
R([N.PANCAR_CORBASI, 1], [N.PANCAR, N.PANCAR, N.SOGAN]);
R([N.DOMATES_CORBASI, 1], [N.DOMATES, N.DOMATES, N.SOGAN]);
R([N.SEBZE_CORBASI, 1], [N.HAVUC, N.SOGAN, N.PATATES]);
