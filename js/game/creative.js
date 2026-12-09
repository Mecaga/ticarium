// DOSYA: js/game/creative.js
import { eco } from './economy.js';
import { TYPES } from '../world/world.js';
import { hp, healFull } from '../entities/health.js';
import { drawHud } from '../ui/ui.js';
import { syncLayout } from './inventory.js';

const mode = { creative: false, saved: null, dur: null };
export const isCreative = () => mode.creative;

// Kalıcı mod: '0' hayatta kalma, '1' yaratıcı
export const savedMode = () => { try { return localStorage.getItem('bd_gm') || '0'; } catch (e) { return '0'; } };
const store = on => { try { localStorage.setItem('bd_gm', on ? '1' : '0'); } catch (e) {} };
export function setSavedGm(val) {
  try { localStorage.setItem('bd_gm', String(val)); } catch (e) {}
}
const refreshPanels = () => { import('../ui/panels.js').then(m => m.applyRoomUI && m.applyRoomUI()).catch(() => {}); };

export function setCreative(on) {
  if (on === mode.creative) { store(on); refreshPanels(); return; }
  if (on) {
    mode.saved = Object.assign({}, eco.inv);
    mode.dur = JSON.parse(JSON.stringify(eco.dur || {}));
    for (const t in TYPES) eco.inv[t] = 64;
    hp.god = true;
    healFull();
  } else {
    for (const t in TYPES) eco.inv[t] = (mode.saved && mode.saved[t]) || 0;
    eco.dur = mode.dur || {};
    mode.saved = null; mode.dur = null;
    hp.god = false;
    eco.layout = null;
    eco.sel = eco.hotbar[eco.hsel];
  }
  mode.creative = on;
  store(on);
  if (!on) syncLayout();
  drawHud();
  refreshPanels();
}

// Kayıt yüklendikten sonra: yüklenen çanta gerçek çantadır, GM1 ise onu sakla ve sahte 64'leri tekrar yaz
export function reapplyMode() {
  if (!mode.creative) return;
  mode.saved = Object.assign({}, eco.inv);
  mode.dur = JSON.parse(JSON.stringify(eco.dur || {}));
  for (const t in TYPES) eco.inv[t] = 64;
  hp.god = true;
  drawHud();
}

export const survivalInv = () => (mode.creative && mode.saved ? mode.saved : eco.inv);

// Mod KORUNUR: yalnızca bellekteki durum sıfırlanır, kayıtlı mod değişmez
export function resetMode() {
  mode.creative = false; mode.saved = null; mode.dur = null;
  hp.god = false;
}
