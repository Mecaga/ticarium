// DOSYA: js/game/xp.js
import { G } from '../core/state.js';
import { N } from '../world/idtable.js';
import { toast } from '../ui/ui.js';
import { hp, healFull } from '../entities/health.js';

const need = lv => 10 + lv * 8;   // seviye başına gereken XP
let xp = 0, lv = 0;
export const level = () => lv;

const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;left:50%;bottom:118px;transform:translateX(-50%);width:min(60vw,260px);height:8px;background:#000a;border-radius:4px;overflow:hidden;z-index:6;pointer-events:none;display:none';
const fill = document.createElement('div');
fill.style.cssText = 'height:100%;width:0;background:#7bd936';
bar.appendChild(fill);
const num = document.createElement('div');
num.style.cssText = 'position:fixed;left:50%;bottom:128px;transform:translateX(-50%);font:700 14px system-ui;color:#9cff4a;text-shadow:0 0 3px #000;z-index:6;pointer-events:none;display:none';
document.body.append(bar, num);

function draw() {
  const on = !!G.room;
  bar.style.display = num.style.display = on ? 'block' : 'none';
  fill.style.width = Math.min(100, xp / need(lv) * 100) + '%';
  num.textContent = lv;
}

export function addXp(n) {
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

setInterval(() => { if (G.room) draw(); else { xp = 0; lv = 0; bar.style.display = num.style.display = 'none'; } }, 1000);
