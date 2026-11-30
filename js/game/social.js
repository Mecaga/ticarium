import { db, ref, get as fbGet, set as fbSet, update, remove, onValue } from '../core/firebase.js';
import { uid, userName } from '../core/auth.js';
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { hurt } from '../entities/health.js';
import { TYPES, get as blockAt, set as setBlock, rebuild, isLoaded, surfaceY, target } from '../world/world.js';
import { clock, gameClock } from '../world/sky.js';
import { eco } from './economy.js';
import { addItem, canAdd } from './inventory.js';
import { isCreative } from './creative.js';
import { recordChange } from './progress.js';
import { weatherKind } from './weather.js';
import { toast, drawHud } from '../ui/ui.js';

// Komut merkezi. Sohbet kutusunda komutu yazıp Enter'a basınca burası çalışır.
// Oyuncu argümanı boşsa (ya da '?') odadaki oyuncular listelenir, dokunarak seçilir.
// modes.js'in çağırdığı socialCmd de burada: tam metin gelmezse komut adıyla çalışır.

const inRoom = () => !!(G.room && !G.room.solo && G.room.code);
const host = () => !!(G.room && (G.room.solo || G.room.isOwner));
const gm1 = () => host() || isCreative();
const rk = p => 'rooms/' + G.room.code + '/' + p;
const say = m => toast(m);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fold = s => String(s).toLocaleLowerCase('tr')
  .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .replace(/[âá]/g, 'a').replace(/[îí]/g, 'i').replace(/[ûú]/g, 'u').replace(/\s+/g, ' ').trim();
const nameOf = id => (TYPES[id] && TYPES[id].name) || 'Eşya ' + id;

// ---- Ağ ----
function send(to, msg) {
  fbSet(ref(db, rk('cmd/' + to)), { ...msg, t: Date.now() })
    .catch(() => say('⚠ Komut gönderilemedi (Firebase kuralını kontrol et)'));
}
async function roster() {
  if (!inRoom()) return [];
  const snap = await fbGet(ref(db, rk('players')));
  const out = [];
  snap.forEach(c => {
    const v = c.val() || {};
    out.push({ id: c.key, name: String(v.name || '?'), x: v.x, y: v.y, z: v.z, dead: !!v.dead, gm: v.gm, me: c.key === uid });
  });
  return out;
}
const others = async () => (await roster()).filter(p => !p.me);

// ---- Oyuncu seçici ----
let pk = null;
function pick(title, list, done) {
  if (!list.length) return say('Odada seçilecek başka oyuncu yok');
  if (!pk) {
    pk = document.createElement('div');
    pk.style.cssText = 'position:fixed;inset:0;background:#000b;z-index:70;display:none;align-items:center;justify-content:center;padding:10px;box-sizing:border-box';
    pk.addEventListener('click', e => {
      if (e.target === pk || e.target.closest('[data-x]')) { pk.style.display = 'none'; return; }
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const cb = pk.cb, v = pk.opts[+b.dataset.i];
      pk.style.display = 'none';
      if (cb && v) cb(v);
    });
    document.body.appendChild(pk);
  }
  pk.opts = list; pk.cb = done;
  pk.innerHTML = '<div style="background:#1d2330;color:#fff;border-radius:14px;padding:14px;width:min(92vw,340px);max-height:85vh;overflow:auto;box-sizing:border-box">' +
    '<h3 style="margin:0 0 8px;font-size:16px">👥 ' + esc(title) + '</h3>' +
    list.map((p, i) => '<button data-i="' + i + '" style="display:block;width:100%;margin:5px 0;padding:11px;border:0;border-radius:8px;background:#1565c0;color:#fff;font-weight:700;font-size:14px;text-align:left">' +
      (p.dead ? '💀 ' : '') + (p.gm === 1 ? '🎨 ' : '') + esc(p.name) + '</button>').join('') +
    '<button data-x="1" style="display:block;width:100%;margin-top:6px;padding:11px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700">İptal</button></div>';
  pk.style.display = 'flex';
}
// Oyuncu argümanı: boşsa ya da '?' ise seçici açılır, isim yazılmışsa onu bulur
function withPlayer(arg, list, title, cb) {
  const a = String(arg || '').trim();
  if (!a || a === '?') return pick(title, list, cb);
  const q = fold(a);
  const hits = list.filter(p => fold(p.name) === q);
  const pool = hits.length ? hits : list.filter(p => fold(p.name).includes(q));
  if (!pool.length) return say('Oyuncu bulunamadı: ' + a);
  if (pool.length > 1) return say('Birden fazla eşleşme: ' + pool.map(p => p.name).join(', '));
  cb(pool[0]);
}

// ---- Yardımcılar ----
function coords(t) {
  const base = [Math.floor(P.x), Math.floor(P.y), Math.floor(P.z)], out = [];
  for (let i = 0; i < 3; i++) {
    const s = String(t[i]);
    if (s === '~') out.push(base[i]);
    else if (/^~-?\d+$/.test(s)) out.push(base[i] + parseInt(s.slice(1), 10));
    else if (/^-?\d+$/.test(s)) out.push(parseInt(s, 10));
    else return null;
  }
  return out;
}
function tpTo(x, y, z) {
  P.x = x; P.y = y; P.z = z;
  P.vy = 0; P.fallY = y; P.ground = false; P.kx = P.kz = 0;
}
function findType(name) {
  const q = fold(name);
  if (!q) return 0;
  if (/^\d+$/.test(q)) return TYPES[+q] ? +q : 0;
  const ids = Object.keys(TYPES).map(Number);
  const exact = ids.find(id => fold(TYPES[id].name) === q);
  if (exact !== undefined) return exact;
  const hits = ids.filter(id => fold(TYPES[id].name).includes(q));
  return hits.length === 1 ? hits[0] : 0;
}
function blockId(name) {
  const q = fold(name);
  if (q === 'hava') return 0;
  if (/^\d+$/.test(q)) return (+q === 0 || TYPES[+q]) ? +q : null;
  return findType(name) || null;
}
function clearBag() {
  for (const k of Object.keys(eco.inv)) eco.inv[k] = 0;
  drawHud();
}
const chat = msg => {
  if (inRoom() && G.online && typeof G.online.sendChat === 'function') G.online.sendChat(msg);
  else say('💬 ' + msg);
};
let bigEl = null, bigT = 0;
function big(msg) {
  if (!bigEl) {
    bigEl = document.createElement('div');
    bigEl.style.cssText = 'position:fixed;left:50%;top:34%;transform:translate(-50%,-50%);font:800 26px system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000,0 0 14px #000;z-index:160;pointer-events:none;opacity:0;transition:opacity .4s;white-space:nowrap';
    document.body.appendChild(bigEl);
  }
  bigEl.textContent = msg;
  bigEl.style.opacity = '1';
  clearTimeout(bigT);
  bigT = setTimeout(() => { bigEl.style.opacity = '0'; }, 3000);
}

// ---- /fill ve /setblock ----
const MODES = ['replace', 'keep', 'hollow', 'outline'];
const MODE_MSG = { replace: 'dolduruldu', keep: 'dolduruldu (yalnızca boşluklara)', hollow: 'boş kutu olarak dolduruldu', outline: 'kenar olarak dolduruldu' };
const MAXVOL = 2048;
const POS = [null, null, null];
const inPlayer = (x, y, z) => P.x + 0.3 > x && P.x - 0.3 < x + 1 && P.z + 0.3 > z && P.z - 0.3 < z + 1 && P.y + 1.7 > y && P.y < y + 1;

function doFill(p1, p2, mode, name) {
  if (!name) return say('Blok adı yaz (boşluk için: hava)');
  const id = blockId(name);
  if (id === null) return say('Blok bulunamadı: ' + name);
  if (id >= 256) return say(nameOf(id) + ' bir eşya, blok olarak koyulamaz');
  if (id >= 240 || id === 160 || id === 161) return say('Kapı ve yatak iki parçalıdır, /fill ile koyulmaz');
  const x1 = Math.min(p1[0], p2[0]), x2 = Math.max(p1[0], p2[0]);
  const z1 = Math.min(p1[2], p2[2]), z2 = Math.max(p1[2], p2[2]);
  const y1 = Math.max(0, Math.min(p1[1], p2[1])), y2 = Math.min(31, Math.max(p1[1], p2[1]));
  if (y1 > y2) return say('Yükseklik 0-31 aralığında olmalı');
  const vol = (x2 - x1 + 1) * (y2 - y1 + 1) * (z2 - z1 + 1);
  if (vol > MAXVOL) return say('En fazla ' + MAXVOL + ' blok doldurulabilir (bu ' + vol + ')');
  const cells = [];
  let skip = 0;
  for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) for (let z = z1; z <= z2; z++) {
    if (!isLoaded(x, z)) { skip++; continue; }
    const edge = x === x1 || x === x2 || y === y1 || y === y2 || z === z1 || z === z2;
    const cur = blockAt(x, y, z);
    let want = null;
    if (mode === 'replace') want = id;
    else if (mode === 'keep') { if (cur === 0) want = id; }
    else if (mode === 'hollow') want = edge ? id : 0;
    else if (edge) want = id;   // outline
    if (want === null || want === cur) continue;
    if (want !== 0 && inPlayer(x, y, z)) { skip++; continue; }
    cells.push([x, y, z, want]);
  }
  for (const [x, y, z, v] of cells) {
    setBlock(x, y, z, v);
    recordChange(x, y, z, v);
    if (G.online) G.online.sendBlock(x, y, z, v);
  }
  rebuild(4);
  say('🧱 ' + cells.length + ' blok ' + MODE_MSG[mode] + (skip ? ' · ' + skip + ' atlandı' : ''));
}

// ---- Komutlar ----
const CMD = {};
const HOURS = { sabah: 6, ogle: 12, gunduz: 12, aksam: 18, gece: 0 };
const WX = ['☀️ açık', '🌧️ yağmur', '⛈️ fırtına'];

CMD['/yardim'] = () => help();

CMD['/kil'] = async a => {
  if (!inRoom()) return say('Bu komut çok oyunculu odada çalışır');
  if (!gm1()) return say('🔒 /kil için oda sahibi ya da GM1 olmalısın');
  withPlayer(a.join(' '), await others(), 'Kimi öldürelim?', p => {
    send(p.id, { k: 'kil' });
    say('💀 ' + p.name + ' için /kil gönderildi');
  });
};

CMD['/hg'] = async a => {
  if (!inRoom()) return say('Bu komut çok oyunculu odada çalışır');
  if (!host()) return say('🔒 /hg sadece oda sahibine açık');
  withPlayer(a.join(' '), await others(), 'Kimi karşılayalım?', p => {
    send(p.id, { k: 'hg' });
    say('👋 ' + p.name + ' için karşılama gönderildi');
  });
};

CMD['/tp'] = async a => {
  if (P.riding) return say('Vagon ya da kayıktayken ışınlanamazsın');
  const c = a.length >= 3 ? coords(a.slice(0, 3)) : null;
  if (c) {
    if (c[1] < 0 || c[1] > 31) return say('Yükseklik 0-31 arası olmalı');
    if (!isLoaded(c[0], c[2])) return say('Hedef alan yüklenmedi');
    tpTo(c[0] + 0.5, c[1], c[2] + 0.5);
    return say('🌀 ' + c.join(' ') + ' konumuna ışınlandın');
  }
  if (!inRoom()) return say('Oyuncuya ışınlanmak için çok oyunculu odada ol');
  if (!gm1()) return say('🔒 /tp <oyuncu> için oda sahibi ya da GM1 olmalısın');
  withPlayer(a.join(' '), await others(), 'Kimin yanına ışınlanalım?', p => {
    if (typeof p.x !== 'number') return say(p.name + ' konumu bilinmiyor');
    tpTo(p.x, p.y, p.z);
    say('🌀 ' + p.name + ' yanına ışınlandın');
  });
};

CMD['/tphere'] = async a => {
  if (!inRoom()) return say('Bu komut çok oyunculu odada çalışır');
  if (!host()) return say('🔒 /tphere sadece oda sahibine açık');
  withPlayer(a.join(' '), await others(), 'Kimi yanına çağıralım?', p => {
    send(p.id, { k: 'tp', x: P.x, y: P.y, z: P.z });
    say('📥 ' + p.name + ' yanına çağrıldı');
  });
};

CMD['/tepe'] = () => {
  if (P.riding) return say('Vagon ya da kayıktayken ışınlanamazsın');
  const x = Math.floor(P.x), z = Math.floor(P.z);
  if (!isLoaded(x, z)) return say('Alan yüklenmedi');
  const y = surfaceY(x, z);
  if (y < 0) return say('Üstünde blok yok');
  tpTo(P.x, y + 1, P.z);
  say('⬆ En üst bloğun üstüne çıktın');
};

CMD['/give'] = async a => {
  if (!inRoom()) return say('Bu komut çok oyunculu odada çalışır');
  if (!gm1()) return say('🔒 /give için oda sahibi ya da GM1 olmalısın');
  const first = a[0] && a[0] !== '?' ? a[0] : '';
  withPlayer(first, await others(), 'Kime eşya verelim?', p => {
    const words = a.slice(1);
    let n = 1;
    if (words.length && /^\d+$/.test(words[words.length - 1])) n = Math.min(64, parseInt(words.pop(), 10)) || 1;
    const item = words.join(' ') || window.prompt('Hangi eşya? (örn: Elmas)', '') || '';
    const id = findType(item);
    if (!id) return say('Eşya bulunamadı: ' + (item || '-'));
    send(p.id, { k: 'give', t: id, c: n });
    say('🎁 ' + p.name + ' için ' + n + ' × ' + nameOf(id) + ' gönderildi');
  });
};

CMD['/temizle'] = async a => {
  if (!a.length) {
    if (!window.confirm('Çantadaki her şey silinsin mi?')) return;
    clearBag();
    return say('🧹 Çanta boşaltıldı');
  }
  if (!inRoom()) return say('Başkasının çantası için çok oyunculu odada ol');
  if (!gm1()) return say('🔒 /temizle <oyuncu> için oda sahibi ya da GM1 olmalısın');
  withPlayer(a.join(' '), await others(), 'Kimin çantası boşalsın?', p => {
    if (!window.confirm(p.name + ' adlı oyuncunun çantası boşaltılsın mı?')) return;
    send(p.id, { k: 'clear' });
    say('🧹 ' + p.name + ' için komut gönderildi');
  });
};

CMD['/gamemode'] = async a => {
  if (!inRoom()) return say('Bu komut çok oyunculu odada çalışır');
  if (!host()) return say('🔒 /gamemode sadece oda sahibine açık');
  if (a[0] !== '0' && a[0] !== '1') return say('Kullanım: /gamemode 0|1 [oyuncu]  (0 hayatta kalma, 1 yaratıcı)');
  const mode = +a[0];
  withPlayer(a.slice(1).join(' '), await others(), 'Hangi oyuncunun modu değişsin?', p => {
    update(ref(db, rk('players/' + p.id)), { gm: mode }).catch(() => say('⚠ Mod değiştirilemedi'));
    say('🎮 ' + p.name + ': GM' + mode);
  });
};

CMD['/saat'] = a => {
  if (!host()) return say('🔒 /saat sadece oda sahibine açık');
  const q = fold(a.join(' ')), h = HOURS[q] !== undefined ? HOURS[q] : parseFloat(q);
  if (!Number.isFinite(h) || h < 0 || h >= 24) return say('Kullanım: /saat 0-23  ya da sabah, ogle, aksam, gece');
  clock.off = (((h - 6 + 24) % 24) / 24 * 480) - ((Date.now() / 1000) % 480);
  if (inRoom()) update(ref(db, rk('time')), { off: clock.off }).catch(() => {});
  say('🕐 Saat ' + h + ' olarak ayarlandı');
};

CMD['/pvp'] = a => {
  if (!inRoom()) return say('PvP ayarı çok oyunculu odada değiştirilir');
  if (!G.room.isOwner) return say('🔒 /pvp sadece oda sahibine açık');
  const q = fold(a[0] || '');
  if (q !== 'ac' && q !== 'kapa') return say('Kullanım: /pvp ac  ya da  /pvp kapa');
  const on = q === 'ac';
  G.room.pvp = on;
  update(ref(db, rk('meta')), { pvp: on }).catch(() => say('⚠ PvP kaydedilemedi'));
  say(on ? '⚔️ PvP açıldı' : '🕊️ PvP kapatıldı');
};

CMD['/duyuru'] = async a => {
  if (!host()) return say('🔒 /duyuru sadece oda sahibine açık');
  const m = a.join(' ').slice(0, 60);
  if (!m) return say('Kullanım: /duyuru mesajın');
  big(m);
  if (!inRoom()) return;
  const list = await others();
  list.forEach(p => send(p.id, { k: 'duyuru', m }));
  say('📢 ' + list.length + ' oyuncuya gönderildi');
};

CMD['/say'] = a => {
  const m = a.join(' ').slice(0, 120);
  if (!m) return say('Kullanım: /say mesajın');
  chat(m);
};

CMD['/zar'] = a => {
  const n = Math.max(2, Math.min(100, parseInt(a[0], 10) || 6));
  chat('🎲 ' + (userName || 'Oyuncu') + ' zar attı: ' + (1 + Math.floor(Math.random() * n)) + ' (1-' + n + ')');
};

CMD['/konum'] = () => say('📍 X ' + Math.floor(P.x) + ' · Y ' + Math.floor(P.y) + ' · Z ' + Math.floor(P.z));

CMD['/oyuncular'] = async () => {
  if (!inRoom()) return say('Çok oyunculu odada değilsin');
  const list = await roster();
  say('👥 ' + list.length + ' oyuncu: ' + list.map(p => p.name + (p.me ? ' (sen)' : '')).join(', '));
};

CMD['/bilgi'] = async () => {
  const hava = WX[weatherKind()] || '?', saat = gameClock();
  if (!inRoom()) return say('🏠 Solo dünya · saat ' + saat + ' · hava ' + hava);
  const n = (await roster()).length;
  say('🏠 Oda ' + G.room.code + ' · ' + n + ' oyuncu · PvP ' + (G.room.pvp ? 'açık' : 'kapalı') + ' · saat ' + saat + ' · hava ' + hava);
};

const setPos = k => () => {
  if (!target) return say('Seçmek istediğin bloğa bak');
  POS[k] = target.slice();
  say('📌 pos' + k + ' = ' + POS[k].join(' '));
};
CMD['/pos1'] = setPos(1);
CMD['/pos2'] = setPos(2);

CMD['/fill'] = a => {
  if (!gm1()) return say('🔒 /fill için oda sahibi ya da GM1 olmalısın');
  let args = a, mode = 'replace';
  const last = fold(args[args.length - 1] || '');
  if (MODES.includes(last)) { mode = last; args = args.slice(0, -1); }
  const c1 = args.length >= 6 ? coords(args.slice(0, 3)) : null;
  const c2 = args.length >= 6 ? coords(args.slice(3, 6)) : null;
  if (c1 && c2) return doFill(c1, c2, mode, args.slice(6).join(' '));
  if (!POS[1] || !POS[2]) return say('Kullanım: /fill x1 y1 z1 x2 y2 z2 blok [mod]  ya da /pos1 + /pos2 ile seç');
  doFill(POS[1], POS[2], mode, args.join(' '));
};

CMD['/setblock'] = a => {
  if (!gm1()) return say('🔒 /setblock için oda sahibi ya da GM1 olmalısın');
  const c = a.length >= 4 ? coords(a.slice(0, 3)) : null;
  if (!c) return say('Kullanım: /setblock x y z blok  (~ göreli olabilir)');
  doFill(c, c, 'replace', a.slice(3).join(' '));
};

// ---- Hedef cihaz: gelen komutu uygular ----
let lastT = 0, subKey = '', unsubCmd = null;
function handle(k, v) {
  if (!v || v.t === lastT) return;
  lastT = v.t;
  remove(ref(db, 'rooms/' + k + '/cmd/' + uid)).catch(() => {});
  if (Date.now() - (v.t || 0) > 15000) return;
  if (v.k === 'kil') { toast('💀 Oda komutuyla öldürüldün'); hurt(9999, { name: 'Komut' }); }
  else if (v.k === 'hg') big('Hoşgeldin reis 😎');
  else if (v.k === 'duyuru') big(String(v.m || '').slice(0, 60));
  else if (v.k === 'tp') {
    if (P.riding) return;
    tpTo(v.x, v.y, v.z);
    toast('📥 Oda sahibi seni yanına çağırdı');
  }
  else if (v.k === 'give') {
    if (!canAdd(v.t, v.c)) return toast('🎒 Çanta dolu, eşya verilemedi');
    addItem(v.t, v.c, null);
    drawHud();
    toast('🎁 ' + v.c + ' × ' + nameOf(v.t) + ' aldın');
  }
  else if (v.k === 'clear') { clearBag(); toast('🧹 Çantan oda sahibi tarafından boşaltıldı'); }
}
setInterval(() => {
  const k = (inRoom() && uid) ? G.room.code : '';
  if (k === subKey) return;
  if (unsubCmd) { unsubCmd(); unsubCmd = null; }
  subKey = k; lastT = 0;
  if (k) unsubCmd = onValue(ref(db, 'rooms/' + k + '/cmd/' + uid), s => handle(k, s.val()));
}, 1000);

// ---- Yardım penceresi ----
const HELP = [
  ['/yardim', 'Bu listeyi açar'],
  ['/fill x1 y1 z1 x2 y2 z2 blok [mod]', 'Bölgeyi bloğla doldurur. Mod: replace, keep, hollow, outline. ~ göreli olabilir'],
  ['/fill blok [mod]', '/pos1 ve /pos2 ile seçtiğin bölgeyi doldurur'],
  ['/setblock x y z blok', 'Tek bir blok koyar (~ göreli)'],
  ['/pos1  /pos2', 'Baktığın bloğu bölge köşesi yapar'],
  ['/tp [oyuncu]  veya  /tp x y z', 'Oyuncunun yanına ya da koordinata ışınlanır'],
  ['/tphere [oyuncu]', 'Oyuncuyu yanına çağırır (oda sahibi)'],
  ['/tepe', 'Bulunduğun yerin en üstüne çıkar'],
  ['/kil [oyuncu]', 'Oyuncuyu öldürür (oda sahibi ya da GM1)'],
  ['/hg [oyuncu]', 'Karşılama yazısı gösterir (oda sahibi)'],
  ['/give [oyuncu] [eşya] [sayı]', 'Oyuncuya eşya verir (oda sahibi ya da GM1)'],
  ['/temizle [oyuncu]', 'Çantayı boşaltır'],
  ['/gamemode 0|1 [oyuncu]', 'Oyuncunun modunu değiştirir (oda sahibi)'],
  ['/saat 0-23  veya  sabah ogle aksam gece', 'Gün saatini ayarlar (oda sahibi)'],
  ['/pvp ac | kapa', 'PvP ayarını değiştirir (oda sahibi)'],
  ['/duyuru mesaj', 'Herkesin ekranında büyük yazı çıkarır (oda sahibi)'],
  ['/say mesaj', 'Odaya sohbet mesajı yazar'],
  ['/zar [n]', 'n yüzlü zar atar (varsayılan 6)'],
  ['/konum', 'Koordinatını gösterir'],
  ['/oyuncular', 'Odadaki oyuncuları listeler'],
  ['/bilgi', 'Oda, saat, PvP ve hava bilgisi'],
  ['/yagmur  /firtina  /hava', 'Hava kontrolü (oda sahibi ya da GM1)'],
  ['/gm0 /gm1 /gm2 /gunduz /gece /konfeti /ver /ev /hiz', 'Eski komutlar']
];
function help() {
  let h = document.getElementById('cmdHelp');
  if (!h) {
    h = document.createElement('div');
    h.id = 'cmdHelp';
    h.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:72;display:none;align-items:center;justify-content:center;padding:8px;box-sizing:border-box';
    h.addEventListener('click', e => { if (e.target === h || e.target.closest('[data-x]')) h.style.display = 'none'; });
    document.body.appendChild(h);
  }
  h.innerHTML = '<div style="background:#1d2330;color:#fff;border-radius:14px;padding:12px;width:min(96vw,460px);max-height:90vh;overflow:auto;font-size:12.5px;line-height:1.4;box-sizing:border-box">' +
    '<h3 style="margin:0 0 6px">📖 Komutlar</h3>' +
    HELP.map(([c, d]) => '<div style="margin:6px 0"><b style="color:#9ec3ff">' + esc(c) + '</b><br>' + esc(d) + '</div>').join('') +
    '<button data-x="1" style="width:100%;margin-top:8px;padding:10px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700">Kapat</button></div>';
  h.style.display = 'flex';
}

// ---- Giriş: Enter'a basınca komut kutusundaki metni alır ----
document.addEventListener('keydown', e => {
  if (e.isComposing || (e.key !== 'Enter' && e.keyCode !== 13)) return;
  const el = e.target;
  if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
  const text = String(el.value || '').trim();
  if (text.charAt(0) !== '/' || !CMD[text.split(/\s+/)[0].toLowerCase()]) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  el.value = '';
  run(text);
}, true);

async function run(text) {
  const parts = text.split(/\s+/), f = CMD[parts[0].toLowerCase()];
  if (!f) return;
  try { await f(parts.slice(1)); }
  catch (err) { say('⚠ Komut hatası: ' + (err && err.message ? err.message : err)); }
}

// modes.js bu fonksiyonu çağırır. Tam metin gelmezse komut adıyla çalışır, boş liste döner.
export function socialCmd(cmd) {
  const w = String(cmd || '').trim().split(/\s+/)[0].toLowerCase();
  if (!CMD[w]) return null;
  run(w);
  return [];
    }
