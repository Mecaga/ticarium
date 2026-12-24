// DOSYA: js/ui/adminpanel.js
import { db, ref, get, set, update, remove } from '../core/firebase.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { askChoice, askDialog } from './dialog.js';
import { toast } from './ui.js';

const ADMIN_PASS = 'mecaga2026';
const ADMIN_UID = 'i4YmSmjJuEPPCb5qbM7N1xWENL93';
const DB_URL = 'https://ticarium-c352c-default-rtdb.firebaseio.com';
const TEMP = ['arrows', 'mhits', 'mobhits', 'phits', 'feeds', 'cmd', 'spiderhits', 'undeadhits'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 6 }, () => CH[Math.floor(Math.random() * CH.length)]).join('');
const wait = ms => new Promise(r => setTimeout(r, ms));

const msgEl = document.getElementById('msg');
if (msgEl) msgEl.style.zIndex = '120';

const btn = document.createElement('div');
btn.className = 'btn'; btn.id = 'bAdminPanel'; btn.textContent = '🛠';
btn.style.cssText = 'position:fixed;right:10px;bottom:10px;width:44px;height:44px;font-size:22px;display:none;align-items:center;justify-content:center;z-index:45';
document.body.appendChild(btn);

const el = document.createElement('div');
el.id = 'admPanel';
el.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:70;display:none;align-items:center;justify-content:center;touch-action:pan-y';
document.body.appendChild(el);

const outB = document.createElement('div');
outB.textContent = 'Çıkış';
outB.style.cssText = 'position:fixed;top:10px;right:10px;padding:9px 16px;border-radius:10px;background:#b3261e;color:#fff;font:700 14px system-ui;z-index:75;display:none;touch-action:manipulation';
document.body.appendChild(outB);

const authEl = document.createElement('div');
authEl.id = 'admAuth';
authEl.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:80;display:none;align-items:center;justify-content:center;padding:16px';
authEl.innerHTML =
  '<div style="background:#1d2330;color:#fff;border-radius:14px;padding:18px;width:min(92vw,340px);display:flex;flex-direction:column;gap:10px">' +
    '<h3 style="margin:0;font-size:16px">🔐 Admin Girişi</h3>' +
    '<input id="admPassIn" type="password" placeholder="Admin şifresi" autocomplete="off" style="padding:10px;border-radius:8px;border:1px solid #fff3;background:#0f141d;color:#fff;font-size:16px">' +
    '<div id="admPassErr" style="color:#ff6b6b;font-size:12px;min-height:16px"></div>' +
    '<div style="display:flex;gap:8px">' +
      '<button id="admPassOk" style="flex:1;padding:10px;border:0;border-radius:8px;background:#1565c0;color:#fff;font-weight:700">Aç</button>' +
      '<button id="admPassCancel" style="padding:10px 14px;border:0;border-radius:8px;background:#444;color:#fff;font-weight:700">İptal</button>' +
    '</div></div>';
document.body.appendChild(authEl);

let unlocked = false, busy = false, closedTicks = 0, tab = 'acc', query = '';
let accounts = [], rooms = [], pubs = {}, stat = null;
const menuOpen = () => { const m = document.getElementById('menu'); return !!m && m.style.display !== 'none'; };
const panelShown = () => el.style.display !== 'none';

function closePanel() { el.style.display = 'none'; outB.style.display = 'none'; }
function logout(msg) { unlocked = false; closePanel(); authEl.style.display = 'none'; if (msg !== false) toast('Admin çıkışı yapıldı'); }
function openPanel() { el.style.display = 'flex'; outB.style.display = 'block'; refresh(false); }
function showAuth() {
  const inp = authEl.querySelector('#admPassIn');
  inp.value = ''; authEl.querySelector('#admPassErr').textContent = '';
  authEl.style.display = 'flex'; setTimeout(() => inp.focus(), 40);
}
function submitPass() {
  const inp = authEl.querySelector('#admPassIn');
  if (inp.value === ADMIN_PASS) { unlocked = true; authEl.style.display = 'none'; openPanel(); }
  else { authEl.querySelector('#admPassErr').textContent = 'Hatalı şifre'; inp.select(); }
}
authEl.querySelector('#admPassOk').addEventListener('click', submitPass);
authEl.querySelector('#admPassIn').addEventListener('keydown', e => { if (e.key === 'Enter') submitPass(); });
authEl.querySelector('#admPassCancel').addEventListener('click', () => { authEl.style.display = 'none'; });

setInterval(() => {
  const m = menuOpen();
  btn.style.display = m ? 'flex' : 'none';
  closedTicks = m ? 0 : closedTicks + 1;
  if (closedTicks >= 3 && !busy && (unlocked || panelShown() || authEl.style.display !== 'none')) logout();
}, 400);

const OURS = new Set([el, outB, authEl, btn]);
function liftDialogs() {
  for (const n of document.body.children) {
    if (OURS.has(n) || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'CANVAS') continue;
    const cs = getComputedStyle(n);
    if (cs.position === 'fixed' && cs.display !== 'none' && (parseInt(cs.zIndex, 10) || 0) < 100 && n.id !== 'menu' && n.id !== 'msg') {
      if ((n.offsetWidth >= innerWidth * 0.9 && n.offsetHeight >= innerHeight * 0.9) || /dlg|dialog|modal|ask/i.test(n.id + n.className)) n.style.zIndex = '100';
    }
  }
}
async function modal(fn) { const iv = setInterval(liftDialogs, 120); try { return await fn(); } finally { clearInterval(iv); } }

// Aktif token ile shallow okuma: büyük düğümleri indirmeden anahtarları verir
async function shallow(path) {
  const cur = getAuth().currentUser;
  if (!cur) throw new Error('Oturum açılmadı');
  if (cur.uid !== ADMIN_UID) throw new Error('Bu cihazın UID\'si admin değil: ' + cur.uid);
  const tok = await cur.getIdToken();
  const r = await fetch(DB_URL + path + '.json?shallow=true&auth=' + encodeURIComponent(tok));
  if (!r.ok) throw new Error('Okunamadı ' + path + ' (' + r.status + '): Firebase kurallarını kontrol et');
  return (await r.json()) || {};
}
const count = o => (o && typeof o === 'object' ? Object.keys(o).length : 0);

async function loadAccounts() {
  const ids = Object.keys(await shallow('/users'));
  return Promise.all(ids.map(async u => {
    const [p, w] = await Promise.all([get(ref(db, `users/${u}/profile`)), get(ref(db, `users/${u}/worlds`))]);
    const worlds = [];
    w.forEach(c => { worlds.push({ id: c.key, ...(c.val() || {}) }); });
    worlds.sort((a, b) => (b.lastIn || 0) - (a.lastIn || 0));
    return { u, name: (p.val() || {}).name || '(adsız)', username: (p.val() || {}).username || '', worlds };
  }));
}

async function loadRooms(accs) {
  const codes = Object.keys(await shallow('/rooms'));
  const link = new Map();
  for (const a of accs) for (const w of a.worlds) if (w.room) link.set(w.room, { u: a.u, w: w.id, wn: w.name, an: a.name });
  const list = await Promise.all(codes.map(async code => {
    const [meta, pl, bl] = await Promise.all([
      get(ref(db, `rooms/${code}/meta`)), shallow(`/rooms/${code}/players`), shallow(`/rooms/${code}/blocks`)
    ]);
    const m = meta.val(), lk = link.get(code) || null;
    const st = !m ? 'nometa' : m.closed ? 'closed' : !lk ? 'unref' : count(pl) ? 'live' : 'idle';
    return { code, m, lk, players: count(pl), blocks: count(bl), st, orphan: st === 'nometa' || st === 'closed' || st === 'unref' };
  }));
  return list;
}

async function loadAll() {
  accounts = await loadAccounts();
  rooms = await loadRooms(accounts);
  const pp = await get(ref(db, 'publicRooms'));
  pubs = pp.val() || {};
  const ghostPub = Object.keys(pubs).filter(c => !rooms.some(r => r.code === c && !r.orphan));
  const stale = [];
  for (const a of accounts) for (const w of a.worlds) if (w.room && !rooms.some(r => r.code === w.room && !r.orphan)) stale.push({ u: a.u, w: w.id });
  stat = {
    acc: accounts.length, worlds: accounts.reduce((n, a) => n + a.worlds.length, 0),
    live: rooms.filter(r => r.st === 'live' || r.st === 'idle').length,
    orphan: rooms.filter(r => r.orphan).length, total: rooms.length, ghostPub, stale
  };
}

async function closeRoomA(code, u, w) {
  await update(ref(db, `rooms/${code}/meta`), { closed: true }).catch(() => {});
  await remove(ref(db, `publicRooms/${code}`)).catch(() => {});
  if (u && w) await update(ref(db, `users/${u}/worlds/${w}`), { room: null });
  await wait(2500);   // oyuncular closed bayrağıyla atılsın, sonra sil
  await remove(ref(db, `rooms/${code}`));
}

async function openRoomA(u, w, wv, ownerName) {
  const code = genCode();
  if ((await get(ref(db, `rooms/${code}/meta`))).exists()) throw new Error('Kod çakıştı, tekrar dene');
  const now = Date.now();
  await set(ref(db, `rooms/${code}/meta`), { owner: u, wid: w, name: wv.name || 'Dünya', public: true, seed: wv.seed, kind: wv.kind || 'normal', created: now, pvp: false, max: 8, keep: false, closed: false });
  const ch = (await get(ref(db, `users/${u}/wdata/${w}/changes`))).val() || {}, keys = Object.keys(ch);
  for (let i = 0; i < keys.length; i += 300) {
    const part = {};
    keys.slice(i, i + 300).forEach(k => { part[k] = ch[k]; });
    await update(ref(db, `rooms/${code}/blocks`), part);
  }
  const pn = (await get(ref(db, `users/${u}/wdata/${w}/paints`))).val();
  if (pn) await update(ref(db, `rooms/${code}/paints`), pn);
  await set(ref(db, `publicRooms/${code}`), { owner: u, name: wv.name || 'Dünya', ownerName, created: now, updated: now, max: 8, count: 0, kind: wv.kind || 'normal' });
  await update(ref(db, `users/${u}/worlds/${w}`), { room: code });
  return code;
}

// Toplu temizlik: yetim odalar + sahipsiz liste kayıtları + kırık dünya bağlantıları
async function cleanOrphans() {
  let n = 0;
  for (const r of rooms.filter(x => x.orphan)) {
    await remove(ref(db, `rooms/${r.code}`)).catch(() => {});
    await remove(ref(db, `publicRooms/${r.code}`)).catch(() => {});
    n++;
  }
  for (const c of stat.ghostPub) await remove(ref(db, `publicRooms/${c}`)).catch(() => {});
  for (const s of stat.stale) await update(ref(db, `users/${s.u}/worlds/${s.w}`), { room: null }).catch(() => {});
  return { rooms: n, pubs: stat.ghostPub.length, links: stat.stale.length };
}
// Açık odalardaki geçici düğümler
async function cleanTemp() {
  const nul = {}; TEMP.forEach(k => { nul[k] = null; });
  let n = 0;
  for (const r of rooms.filter(x => !x.orphan)) { await update(ref(db, `rooms/${r.code}`), nul).catch(() => {}); n++; }
  return n;
}

const STX = {
  live: '🟢 açık', idle: '💤 bekliyor', closed: '🚫 kapalı', nometa: '❓ meta yok', unref: '👻 bağlantısız'
};
const bt = (a, cls, extra) => '<button data-a="' + a + '"' + (cls ? ' class="' + cls + '"' : '') + (extra || '') + '>';

function draw() {
  const keep = el.firstElementChild ? el.firstElementChild.scrollTop : 0;
  let h = '<div id="admBox" style="background:#1d2330;color:#fff;border-radius:14px;padding:12px;width:min(96vw,540px);max-height:88vh;margin-top:44px;overflow:auto;touch-action:pan-y;font-size:13px">';
  h += '<h3 style="margin:0 0 6px">🛠 Admin</h3>';
  if (stat) h += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">' +
    [['👤', stat.acc, 'hesap'], ['🌍', stat.worlds, 'dünya'], ['🟢', stat.live, 'açık oda'], ['👻', stat.orphan, 'yetim oda'], ['🗂', stat.total, 'toplam oda']]
      .map(([i, n, t]) => '<span style="background:#0005;border-radius:8px;padding:4px 8px">' + i + ' <b>' + esc(n) + '</b> ' + t + '</span>').join('') + '</div>';
  h += '<div style="display:flex;gap:6px;margin-bottom:6px">' + bt('tabacc', tab === 'acc' ? 'on' : '') + '👤 Hesaplar</button>' + bt('tabroom', tab === 'room' ? 'on' : '') + '🗂 Odalar</button>' + bt('reload', 'gr') + '🔄</button></div>';
  h += '<input id="admQ" placeholder="Ara: hesap, dünya, oda kodu..." value="' + esc(query) + '" style="width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid #fff3;background:#0f141d;color:#fff;font-size:16px;margin-bottom:6px">';
  if (tab === 'acc') {
    for (const a of accounts) {
      const s = (a.name + ' ' + a.username + ' ' + a.u + ' ' + a.worlds.map(w => w.name + ' ' + (w.room || '')).join(' ')).toLowerCase();
      h += '<div class="it" data-s="' + esc(s) + '" style="background:#0004;border-radius:8px;padding:8px;margin:8px 0"><b>' + esc(a.name) + '</b> <small>' + esc(a.username) + ' · ' + esc(a.u.slice(0, 6)) + ' · ' + esc(a.worlds.length) + ' dünya</small>' +
        '<div>' + '<button data-a="ru" data-u="' + esc(a.u) + '">✏️ Ad</button><button data-a="du" data-u="' + esc(a.u) + '" class="dn">🗑 Hesabı sil</button></div>';
      for (const w of a.worlds) {
        h += '<div style="border-top:1px solid #fff2;padding:6px 0">🌍 <b>' + esc(w.name) + '</b> <small>' + esc(w.kind) + ' · seed ' + esc(w.seed) + (w.room ? ' · 🟢 ' + esc(w.room) : ' · ⚫ kapalı') + '</small><br>' +
          '<button data-a="rw" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '">✏️ Ad</button>' +
          (w.room ? '<button data-a="cw" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '" data-r="' + esc(w.room) + '">⛔ Kapat</button>'
                  : '<button data-a="ow" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '">🟢 Çevrim içi aç</button>') +
          '<button data-a="dw" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '" data-r="' + esc(w.room || '') + '" class="dn">🗑 Sil</button></div>';
      }
      h += '</div>';
    }
  } else {
    h += '<div style="margin:4px 0">' + bt('cleano', 'dn') + '🧹 Yetim odaları temizle (' + esc(stat.orphan + stat.ghostPub.length + stat.stale.length) + ')</button>' + bt('cleant') + '🧽 Geçici verileri temizle</button></div>';
    for (const r of rooms) {
      const s = (r.code + ' ' + (r.m ? r.m.name : '') + ' ' + (r.lk ? r.lk.an + ' ' + r.lk.wn : '') + ' ' + STX[r.st]).toLowerCase();
      h += '<div class="it" data-s="' + esc(s) + '" style="background:#0004;border-radius:8px;padding:8px;margin:6px 0"><b>' + esc(r.code) + '</b> ' + esc(STX[r.st]) +
        ' <small>' + esc(r.m ? r.m.name : '—') + ' · 👥 ' + esc(r.players) + ' · 🧱 ' + esc(r.blocks) + (r.lk ? ' · ' + esc(r.lk.an) + ' / ' + esc(r.lk.wn) : '') + '</small><br>' +
        '<button data-a="delroom" data-r="' + esc(r.code) + '" class="dn">🗑 Zorla sil</button></div>';
    }
  }
  h += '<button data-a="x" class="gr" style="width:100%;padding:11px;margin-top:8px">Paneli kapat</button></div>';
  el.innerHTML = h;
  el.querySelectorAll('button').forEach(b => {
    const bg = b.classList.contains('dn') ? '#b3261e' : b.classList.contains('gr') ? '#444' : b.classList.contains('on') ? '#2e7d32' : '#1565c0';
    b.style.cssText += ';padding:7px 10px;border:0;border-radius:7px;background:' + bg + ';color:#fff;font-weight:700;margin:2px';
  });
  if (el.firstElementChild) el.firstElementChild.scrollTop = keep;
  filter();
}
function filter() {
  const q = query.trim().toLowerCase();
  el.querySelectorAll('.it').forEach(n => { n.style.display = !q || n.dataset.s.includes(q) ? '' : 'none'; });
}
el.addEventListener('input', e => { if (e.target.id === 'admQ') { query = e.target.value; filter(); } });

async function refresh(silent) {
  if (!silent && !el.firstElementChild) el.innerHTML = '<div style="color:#fff;font-weight:700">Yükleniyor...</div>';
  try { await loadAll(); draw(); }
  catch (e) {
    toast('❌ ' + (e.code || e.message));
    if (!stat) el.innerHTML = '<div style="background:#1d2330;color:#fff;padding:14px;border-radius:12px;max-width:90vw">❌ ' + esc(e.message || e.code) + '<br><br><button data-a="x" style="padding:9px;border:0;border-radius:8px;background:#444;color:#fff">Kapat</button></div>';
  }
}

el.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b || busy) return;
  const { a, u, w, r } = b.dataset;
  if (a === 'x') return closePanel();
  if (a === 'tabacc') { tab = 'acc'; return draw(); }
  if (a === 'tabroom') { tab = 'room'; return draw(); }
  const acc = accounts.find(x => x.u === u), wv = acc && acc.worlds.find(x => x.id === w);
  busy = true; el.style.pointerEvents = 'none';
  try {
    if (a === 'reload') { /* yalnızca yenile */ }
    else if (a === 'ru' || a === 'rw') {
      const isU = a === 'ru';
      const res = await modal(() => askDialog({ title: isU ? 'Hesap adı' : 'Dünya adı', text: isU ? acc.username : '', input: isU ? acc.name : wv.name, buttons: [['Kaydet', 'save', 'ok'], ['İptal', 'cancel']] }));
      const name = res && res.key === 'save' ? String(res.value || '').trim() : '';
      if (!name) { toast('İptal edildi'); return; }
      if (isU) await update(ref(db, `users/${u}/profile`), { name: name.slice(0, 14) });
      else await update(ref(db, `users/${u}/worlds/${w}`), { name: name.slice(0, 24), updated: Date.now() });
      toast('✅ Ad değişti');
    } else if (a === 'dw') {
      if (await modal(() => askChoice('Dünya silinsin mi?', '"' + wv.name + '" kalıcı silinir.', [['Evet, sil', 'y', 'danger'], ['İptal', 'n']])) !== 'y') { toast('İptal edildi'); return; }
      if (r) await closeRoomA(r, u, w);
      await remove(ref(db, `users/${u}/worlds/${w}`)); await remove(ref(db, `users/${u}/wdata/${w}`));
      toast('🗑 Dünya silindi');
    } else if (a === 'du') {
      if (await modal(() => askChoice('Hesap silinsin mi?', acc.name + ' ve ' + acc.worlds.length + ' dünyası kalıcı silinir.', [['Evet, sil', 'y', 'danger'], ['İptal', 'n']])) !== 'y') { toast('İptal edildi'); return; }
      for (const x of acc.worlds) if (x.room) await closeRoomA(x.room, u, x.id);
      await remove(ref(db, `users/${u}`));
      toast('🗑 Hesap silindi');
    } else if (a === 'cw') {
      await closeRoomA(r, u, w); toast('⛔ Oda kapatıldı');
    } else if (a === 'ow') {
      toast('🟢 Oda açıldı: ' + await openRoomA(u, w, wv, acc.name));
    } else if (a === 'delroom') {
      const room = rooms.find(x => x.code === r);
      if (await modal(() => askChoice('Oda silinsin mi?', r + ' ve içindeki tüm veriler silinir.', [['Evet, sil', 'y', 'danger'], ['İptal', 'n']])) !== 'y') { toast('İptal edildi'); return; }
      await closeRoomA(r, room && room.lk ? room.lk.u : null, room && room.lk ? room.lk.w : null);
      toast('🗑 Oda silindi');
    } else if (a === 'cleano') {
      const n = stat.orphan + stat.ghostPub.length + stat.stale.length;
      if (!n) { toast('Temizlenecek bir şey yok'); return; }
      if (await modal(() => askChoice('Yetim kayıtlar silinsin mi?', stat.orphan + ' oda, ' + stat.ghostPub.length + ' liste kaydı, ' + stat.stale.length + ' kırık dünya bağlantısı.', [['Temizle', 'y', 'danger'], ['İptal', 'n']])) !== 'y') { toast('İptal edildi'); return; }
      const t = await cleanOrphans();
      toast('🧹 ' + t.rooms + ' oda, ' + t.pubs + ' liste kaydı, ' + t.links + ' bağlantı temizlendi');
    } else if (a === 'cleant') {
      toast('🧽 ' + await cleanTemp() + ' odanın geçici verisi temizlendi');
    }
  } catch (err) {
    toast('❌ ' + (err.code || err.message));
  } finally {
    busy = false; el.style.pointerEvents = '';
    if (unlocked) await refresh(true);
  }
});

const press = fn => ev => { ev.preventDefault(); ev.stopPropagation(); fn(); };
const onBtn = () => (unlocked ? openPanel() : showAuth());
btn.addEventListener('touchstart', press(onBtn), { passive: false });
btn.addEventListener('mousedown', press(onBtn));
outB.addEventListener('touchstart', press(() => logout()), { passive: false });
outB.addEventListener('mousedown', press(() => logout()));
