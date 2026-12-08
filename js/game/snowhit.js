// DOSYA: js/game/snowhit.js
import * as SPD from './spider.js';
import * as UND from './undead.js';
import { db, ref, push } from '../core/firebase.js';
import { G } from '../core/state.js';
import { userName } from '../core/auth.js';
import { findMob, hurtMob } from '../entities/mobs.js';
import { P } from '../entities/player.js';

// Dünya konumu p'de canlı var mı: vur ve true dön
export function addNotify(p) {
  const own = !!(G.room && (G.room.solo || G.room.sim));
  const near = (x, y, z, h, r) => Math.hypot(p.x - x, p.z - z) < r && p.y > y - 0.2 && p.y < y + h;
  if (own) {
    for (const s of SPD.spiderList()) if (near(s.x, s.y, s.z, 0.8, 0.6)) return SPD.hitSpiderObj(s, 1);
    for (const m of UND.undeadList()) if (near(m.x, m.y, m.z, 1.8, 0.5)) return UND.hitUndeadObj(m, 1);
  } else if (G.room && G.room.code && !G.room.solo) {
    for (const [k, g] of UND.remoteUndead()) if (near(g.position.x, g.position.y, g.position.z, 1.8, 0.5)) {
      push(ref(db, 'rooms/' + G.room.code + '/mhits'), { to: k, d: 1 }).catch(() => {}); return true;
    }
    for (const [k, g] of SPD.remoteSpiders()) if (near(g.position.x, g.position.y, g.position.z, 0.8, 0.6)) {
      push(ref(db, 'rooms/' + G.room.code + '/mhits'), { to: k, d: 1 }).catch(() => {}); return true;
    }
  }
  // hayvan: p'den önüne doğru kısa ışın
  const m = findMob(p.x, p.y + 0.8, p.z, 0, 0, 1, 0.6) || findMob(p.x, p.y + 0.8, p.z, 1, 0, 0, 0.6);
  if (m) {
    if (own) hurtMob(m.id, 1, P.x, P.z); else if (G.online) G.online.sendMobHit(m.id, 1, P.x, P.z);
    return true;
  }
  // oyuncu: yalnız PvP açıksa
  if (G.online && G.room && G.room.pvp) {
    const o = G.online.findPlayer(p.x, p.y + 1, p.z, 0, -1, 0, 1.2);
    if (o) { G.online.hitPlayer(o.id, 1); return true; }
  }
  return false;
}
