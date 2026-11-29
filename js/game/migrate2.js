import { TYPES } from '../world/world.js';
import { eco } from './economy.js';

// Numara tablosu sürüm 2 geçişi.
// 1) Bir kez: sayı anahtarlı eski yerel kayıtlar silinir (yapı ve şema stokları, düz metin şifre kaydı).
// 2) Sürekli: çanta, kısayol ve yerleşimde yeni tabloda olmayan numaralar temizlenir (oyun çökmez).

const VER = 'bd_numver', NOW = '2';
try {
  if (localStorage.getItem(VER) !== NOW) {
    const drop = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('bd_st_') || k.startsWith('bd_bp_') || k === 'bd_cred')) drop.push(k);
    }
    drop.forEach(k => localStorage.removeItem(k));
    localStorage.setItem(VER, NOW);
    if (drop.length) console.log('Numara sürümü 2: ' + drop.length + ' eski yerel kayıt silindi');
  }
} catch (e) {}

const known = n => !!TYPES[n];
const stale = v => (typeof v === 'number' && v > 0 && !known(v)) || (!!v && typeof v === 'object' && !!v.t && !known(v.t));

function sweep() {
  let n = 0;
  for (const k of Object.keys(eco.inv)) if (!known(+k)) { delete eco.inv[k]; n++; }
  for (const name of ['hotbar', 'layout']) {
    const arr = eco[name];
    if (!Array.isArray(arr)) continue;
    arr.forEach((v, i) => { if (stale(v)) { arr[i] = name === 'hotbar' ? 1 : 0; n++; } });
  }
  if (eco.sel && !known(eco.sel)) { eco.sel = 1; n++; }
  if (n) console.warn('Eski numaralı eşya temizlendi: ' + n);
}
setInterval(sweep, 1500);
