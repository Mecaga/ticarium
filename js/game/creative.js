// js/game/creative.js — Plan Adım 1: GM Kalıcılığı
import { eco } from './economy.js';
import { TYPES } from '../world/world.js';
import { hp, healFull } from '../entities/health.js';
import { drawHud } from '../ui/ui.js';
import { syncLayout } from './inventory.js';

const GM_KEY = 'bd_gm';
const mode = { creative: false, saved: null, dur: null };

export const isCreative = () => mode.creative;
export const savedMode = () => {
  try { return localStorage.getItem(GM_KEY) || '0'; } catch (e) { return '0'; }
};
export function setSavedGm(val) {
  try { localStorage.setItem(GM_KEY, String(val)); } catch (e) {}
}

// Yaratıcı: tüm eşyalar çantada, hasar yok. Normale dönünce eski çanta geri gelir.
export function setCreative(on, opts = {}) {
  const target = !!on;
  if (!opts.persistGm !== false) {
    if (!target) setSavedGm('0');
    else if (savedMode() !== '2') setSavedGm('1');
  }
  if (target === mode.creative) {
    if (target) hp.god = true;
    drawHud();
    return;
  }
  if (target) {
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
