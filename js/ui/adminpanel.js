// DOSYA: js/ui/adminpanel.js
import { db, ref, get, set, update, remove } from '../core/firebase.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { askChoice } from './dialog.js';
import { toast } from './ui.js';

const ADMIN_PASS = 'mecaga2026'; // Kendi şifrenle değiştir
const DB_URL = 'https://ticarium-c352c-default-rtdb.firebaseio.com';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 6 }, () => CH[Math.floor(Math.random() * CH.length)]).join('');

// Köşede her zaman görünen 🛠 butonu
const btn = document.createElement('div');
btn.className = 'btn';
btn.id = 'bAdminPanel';
btn.textContent = '🛠';
btn.style.cssText = 'position:fixed;left:8px;top:250px;width:44px;height:44px;font-size:22px;display:flex;align-items:center;justify-content:center;z-index:45';
document.body.appendChild(btn);

// Ana panel overlay'i
const el = document.createElement('div');
el.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:70;display:none;align-items:center;justify-content:center';
document.body.appendChild(el);

// Özel şifre modalı (native prompt yerine)
const authEl = document.createElement('div');
authEl.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:80;display:none;align-items:center;justify-content:center;padding:16px';
authEl.innerHTML =
  '<div style="background:#1d2330;color:#fff;border-radius:14px;padding:18px;width:min(92vw,340px);display:flex;flex-direction:column;gap:10px">' +
    '<h3 style="margin:0;font-size:16px">🔐 Admin Girişi</h3>' +
    '<input id="admPassIn" type="password" placeholder="Admin şifresi" autocomplete="current-password" style="padding:10px;border-radius:8px;border:1px solid #fff3;background:#0f141d;color:#fff;font-size:15px">' +
    '<div id="admPassErr" style="color:#ff6b6b;font-size:12px;min-height:16px"></div>' +
    '<div style="display:flex;gap:8px">' +
      '<button id="admPassOk" style="flex:1;padding:10px;border:0;border-radius:8px;background:#1565c0;color:#fff;font-weight:700">Aç</button>' +
      '<button id="admPassCancel" style="padding:10px 14px;border:0;border-radius:8px;background:#444;color:#fff;font-weight:700">İptal</button>' +
    '</div>' +
  '</div>';
document.body.appendChild(authEl);

let unlocked = false;
let data = [];

function showAuthModal() {
  const inp = authEl.querySelector('#admPassIn');
  const err = authEl.querySelector('#admPassErr');
  inp.value = '';
  err.textContent = '';
  authEl.style.display = 'flex';
  setTimeout(() => inp.focus(), 40);
}

function hideAuthModal() {
  authEl.style.display = 'none';
}

function closePanel() {
  el.style.display = 'none';
}

function logoutAdmin() {
  unlocked = false;
  closePanel();
  toast('Admin çıkışı yapıldı');
}

function submitPass() {
  const inp = authEl.querySelector('#admPassIn');
  const err = authEl.querySelector('#admPassErr');
  if (inp.value === ADMIN_PASS) {
    unlocked = true;
    hideAuthModal();
    el.style.display = 'flex';
    refresh();
  } else {
    err.textContent = 'Hatalı şifre';
    inp.select();
  }
}

authEl.querySelector('#admPassOk').addEventListener('click', submitPass);
authEl.querySelector('#admPassIn').addEventListener('keydown', e => { if (e.key === 'Enter') submitPass(); });
authEl.querySelector('#admPassCancel').addEventListener('click', hideAuthModal);

// Kullanıcı listesi: users düğümünü tamamen indirmemek için yalnız anahtarları (shallow) alır
async function userIds() {
  const cur = getAuth().currentUser;
  if (!cur) throw new Error('Oturum açılmadı');
  const tok = await cur.getIdToken();
  const r = await fetch(DB_URL + '/users.json?shallow=true&auth=' + tok);
  if (!r.ok) throw new Error('Okunamadı (' + r.status + '): Firebase kurallarına admin yetkisi ekle');
  return Object.keys((await r.json()) || {});
}

async function load() {
  const ids = await userIds();
  return Promise.all(ids.map(async u => {
    const [p, w] = await Promise.all([get(ref(db, `users/${u}/profile`)), get(ref(db, `users/${u}/worlds`))]);
    const worlds = [];
    w.forEach(c => { worlds.push({ id: c.key, ...(c.val() || {}) }); });
    worlds.sort((a, b) => (b.lastIn || 0) - (a.lastIn || 0));
    return { u, name: (p.val() || {}).name || '(adsız)', username: (p.val() || {}).username || '', worlds };
  }));
}

async function closeRoomA(code, u, w) {
  await update(ref(db, `rooms/${code}/meta`), { closed: true }).catch(() => {});
  await remove(ref(db, `publicRooms/${code}`)).catch(() => {});
  await update(ref(db, `users/${u}/worlds/${w}`), { room: null });
  setTimeout(() => remove(ref(db, `rooms/${code}`)).catch(() => {}), 8000);
}

// Başkasının dünyasını çevrim içi açar: oda sahibi dünyanın sahibidir, girince mevcut odayı kullanır
async function openRoomA(u, w, wv, ownerName) {
  const code = genCode();
  if ((await get(ref(db, `rooms/${code}/meta`))).exists()) throw new Error('Kod çakıştı, tekrar dene');
  const now = Date.now();
  await set(ref(db, `rooms/${code}/meta`), {
    owner: u, wid: w, name: wv.name || 'Dünya', public: true, seed: wv.seed, kind: wv.kind || 'normal',
    created: now, pvp: false, max: 8, keep: false, closed: false
  });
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

function draw(list) {
  let h = '<div style="background:#1d2330;color:#fff;border-radius:14px;padding:12px;width:min(96vw,520px);max-height:92vh;overflow:auto;touch-action:pan-y;font-size:13px">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">' +
      '<h3 style="margin:0">🛠 Admin · ' + list.length + ' hesap</h3>' +
      '<button data-a="out" style="background:#b3261e">Çıkış Yap</button>' +
    '</div>';
  for (const a of list) {
    h += '<div style="background:#0004;border-radius:8px;padding:8px;margin:8px 0"><b>' + esc(a.name) + '</b> <small>' + esc(a.username) + ' · ' + esc(a.u.slice(0, 6)) + ' · ' + a.worlds.length + ' dünya</small>' +
      '<div style="margin:4px 0"><button data-a="ru" data-u="' + esc(a.u) + '">✏️ Ad</button> <button data-a="du" data-u="' + esc(a.u) + '" style="background:#b3261e">🗑 Hesabı sil</button></div>';
    for (const w of a.worlds) {
      h += '<div style="border-top:1px solid #fff2;padding:6px 0">🌍 <b>' + esc(w.name) + '</b> <small>' + esc(w.kind) + ' · seed ' + esc(w.seed) + (w.room ? ' · 🟢 ' + esc(w.room) : ' · ⚫ kapalı') + '</small><br>' +
        '<button data-a="rw" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '">✏️ Ad</button> ' +
        (w.room ? '<button data-a="cw" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '" data-r="' + esc(w.room) + '">⛔ Kapat</button> '
                : '<button data-a="ow" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '">🟢 Çevrim içi aç</button> ') +
        '<button data-a="dw" data-u="' + esc(a.u) + '" data-w="' + esc(w.id) + '" data-r="' + esc(w.room || '') + '" style="background:#b3261e">🗑 Sil</button></div>';
    }
    h += '</div>';
  }
  h += '<div style="display:flex;gap:8px;margin-top:8px">' +
    '<button data-a="x" style="flex:1;padding:11px;border:0;border-radius:8px;background:#444;color:#fff;font-weight:700">Kapat</button>' +
    '<button data-a="out" style="padding:11px 14px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700">Çıkış Yap</button>' +
  '</div></div>';
  el.innerHTML = h;
  el.querySelectorAll('button').forEach(b => {
    const isDanger = b.style.background && b.style.background.includes('b3261e');
    const isNeutral = b.style.background && b.style.background.includes('444');
    const bg = isDanger ? '#b3261e' : (isNeutral ? '#444' : '#1565c0');
    b.style.cssText += ';padding:6px 9px;border:0;border-radius:7px;background:' + bg + ';color:#fff;font-weight:700;margin:2px';
  });
}

async function refresh() {
  el.innerHTML = '<div style="color:#fff;font-weight:700">Yükleniyor...</div>';
  try { data = await load(); draw(data); } catch (e) {
    el.innerHTML = '<div style="background:#1d2330;color:#fff;padding:14px;border-radius:12px;max-width:90vw">❌ ' + esc(e.message || e.code) + '<br><br>' +
      '<button data-a="x" style="padding:9px;border:0;border-radius:8px;background:#444;color:#fff;margin-right:6px">Kapat</button>' +
      '<button data-a="out" style="padding:9px;border:0;border-radius:8px;background:#b3261e;color:#fff">Çıkış Yap</button></div>';
  }
}

el.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { a, u, w, r } = b.dataset;
  try {
    if (a === 'x') { closePanel(); return; }
    if (a === 'out') { logoutAdmin(); return; }
    const acc = data.find(x => x.u === u), wv = acc && acc.worlds.find(x => x.id === w);
    if (a === 'ru') {
      const res = await askChoice ? null : null;
      void res;
    }
    if (a === 'ru') {
      const { askDialog } = await import('./dialog.js');
      const res = await askDialog({ title: 'Hesap adı', text: acc.username, input: acc.name, buttons: [['Kaydet', 'save', 'ok'], ['İptal', 'cancel']] });
      if (res.key === 'save' && (res.value || '').trim()) await update(ref(db, `users/${u}/profile`), { name: res.value.trim().slice(0, 14) });
    } else if (a === 'rw') {
      const { askDialog } = await import('./dialog.js');
      const res = await askDialog({ title: 'Dünya adı', text: '', input: wv.name, buttons: [['Kaydet', 'save', 'ok'], ['İptal', 'cancel']] });
      if (res.key === 'save' && (res.value || '').trim()) await update(ref(db, `users/${u}/worlds/${w}`), { name: res.value.trim().slice(0, 24), updated: Date.now() });
    } else if (a === 'dw') {
      if (await askChoice('Dünya silinsin mi?', '"' + wv.name + '" kalıcı silinir.', [['Evet, sil', 'y', 'danger'], ['İptal', 'n']]) !== 'y') return;
      if (r) await closeRoomA(r, u, w);
      await remove(ref(db, `users/${u}/worlds/${w}`)); await remove(ref(db, `users/${u}/wdata/${w}`));
    } else if (a === 'du') {
      if (await askChoice('Hesap silinsin mi?', acc.name + ' ve ' + acc.worlds.length + ' dünyası kalıcı silinir.', [['Evet, sil', 'y', 'danger'], ['İptal', 'n']]) !== 'y') return;
      for (const x of acc.worlds) if (x.room) await closeRoomA(x.room, u, x.id);
      await remove(ref(db, `users/${u}`));
    } else if (a === 'cw') {
      await closeRoomA(r, u, w); toast('Oda kapatıldı');
    } else if (a === 'ow') {
      const code = await openRoomA(u, w, wv, acc.name); toast('Oda açıldı: ' + code);
    }
    await refresh();
  } catch (err) { toast('❌ ' + (err.code || err.message)); }
});

const onBtnClick = ev => {
  ev.preventDefault();
  ev.stopPropagation();
  if (unlocked) {
    el.style.display = 'flex';
    refresh();
  } else {
    showAuthModal();
  }
};
btn.addEventListener('touchstart', onBtnClick, { passive: false });
btn.addEventListener('mousedown', onBtnClick);
