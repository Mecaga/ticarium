// DOSYA: js/game/creative.js
import { eco } from './economy.js';
import { TYPES } from '../world/world.js';
import { hp, healFull } from '../entities/health.js';
import { drawHud } from '../ui/ui.js';
import { syncLayout } from './inventory.js';

const mode = { creative: false, saved: null, dur: null };
export const isCreative = () => mode.creative;

// Yaratıcı: tüm eşyalar çantada, hasar yok. Normale dönünce eski çanta geri gelir.
export function setCreative(on) {
  if (on === mode.creative) return;
  if (on) {
    mode.saved = Object.assign({}, eco.inv);
    mode.dur = JSON.parse(JSON.stringify(eco.dur || {}));
    for (const t in TYPES) eco.inv[t] = 64;
    hp.god = true;
    healFull();
    mode.creative = true;
  } else {
    // Geri dönüş: gerçek çanta ve dayanıklılıklar yüklenir, elde olmayan eşya kalmaz
    for (const t in TYPES) eco.inv[t] = (mode.saved && mode.saved[t]) || 0;
    eco.dur = mode.dur || {};
    mode.saved = null; mode.dur = null;
    hp.god = false;
    eco.layout = null;   // yerleşim sıfırlanır, syncLayout eşyaları ilk boş slota dizer
    eco.sel = eco.hotbar[eco.hsel];
    mode.creative = false;
    syncLayout();
  }
  drawHud();
}

// Kayıt için gerçek (survival) çanta
export const survivalInv = () => (mode.creative && mode.saved ? mode.saved : eco.inv);

export function resetMode() {
  mode.creative = false;
  mode.saved = null; mode.dur = null;
  hp.god = false;
}
