// js/game/xp.js — Plan Adım 1: GM1/GM2 XP Bar Gizleme ve Koruma
import { G } from '../core/state.js';
import { N } from '../world/idtable.js';
import { toast } from '../ui/ui.js';
import { hp } from '../entities/health.js';
import { isCreative } from './creative.js';
import { P } from '../entities/player.js';

const need = lv => 10 + lv * 8;   // seviye başına gereken XP
let xp = 0, lv = 0;
export const level = () => lv;

const isHiddenMode = () => !!(isCreative() || P.ghost);

const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;left:50%;bottom:72px;transform:translateX(-50%);width:min(70vw,300px);height:9px;display:none;gap:2px;z-index:6;pointer-events:none';
const segs = [];
for (let i = 0; i < 10; i++) {
  const s = document.createElement('div');
  s.style.cssText = 'flex:1;background:#0009;border:1px solid #1b3a10';
  bar.appendChild(s);
  segs.push(s);
}
const num = document.createElement('div');
num.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);font:700 15px system-ui;color:#9cff4a;text-shadow:0 0 3px #000,0 0 3px #000;z-index:6;pointer-events:none;display:none';
document.body.append(bar, num);

export function draw() {
  const on = !!G.room && !isHiddenMode();
  bar.style.display = on ? 'flex' : 'none';
  num.style.display = on ? 'block' : 'none';
  if (!on) return;
  const f = xp / need(lv) * 10;
  segs.forEach((s, i) => {
    s.style.background = i + 1 <= Math.floor(f) ? '#7bd936' : '#0009';
  });
  num.textContent = lv + ' · ' + xp + '/' + need(lv);
}

export function addXp(n) {
  if (isHiddenMode()) {
    draw();
    return;
  }
  xp += n;
  while (xp >= need(lv)) {
    xp -= need(lv); lv++;
    toast('⭐ Seviye ' + lv);
    hp.cur = Math.min(hp.max || 20, (hp.cur || 0) + 4);
  }
  draw();
}

// Cevher kırılınca XP: blok numarasına göre
const ORE = { [N.KOMUR_CEVHERI]: 2, [N.DEMIR_CEVHERI]: 3, [N.ALTIN_CEVHERI]: 4, [N.ELMAS_CEVHERI]: 8 };
export const oreXp = t => ORE[t] || 0;

setInterval(() => {
  if (G.room) draw();
  else { xp = 0; lv = 0; bar.style.display = num.style.display = 'none'; }
}, 1000);
