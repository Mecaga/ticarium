import { iconHTML } from '../ui/ui.js';

// Komut panelleri ve ekran yazıları. social.js bu modülü kullanır.
// ctx (social.js sağlar): players(), items(), blocks(), nameOf(id), coords(metin), checkFill(a, b, t), posHint(), feetText(), defaultBlock()
// Panel: ortada Onayla / Çıkış butonlu pencere. Onayla'ya basılınca işlem 'delay' ms sonra çalışır.
// Sayım sırasında Çıkış işlemi iptal eder. Girdi alanları yazılırken yeniden çizilmez, odak kalır.

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let cssOn = false;
function css() {
  if (cssOn) return;
  cssOn = true;
  const st = document.createElement('style');
  st.textContent =
    '#cpSheet{position:fixed;inset:0;background:#000b;z-index:75;display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box}' +
    '.cp-box{background:#1d2330;color:#fff;border-radius:14px;padding:12px;width:min(94vw,400px);max-height:88vh;overflow:auto;box-sizing:border-box;font-size:13px}' +
    '.cp-box h3{margin:0 0 6px;font-size:16px}.cp-l{margin:10px 0 4px;color:#9ec3ff;font-weight:700;font-size:12px}' +
    '.cp-g{display:flex;flex-wrap:wrap;gap:5px}.cp-h{margin:6px 0;line-height:1.35}' +
    '.cp-p{padding:8px 10px;border:0;border-radius:8px;background:#2b3345;color:#dfe7f5;font-weight:700;font-size:13px}.cp-p.on{background:#1565c0;color:#fff}' +
    '.cp-in,.cp-sel{width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:0;font-size:14px;margin:3px 0;background:#2b3345;color:#fff}' +
    '.cp-row{display:flex;gap:6px;margin-top:10px}.cp-row button{flex:1;padding:12px;border:0;border-radius:8px;font-weight:700;font-size:14px;color:#fff}' +
    '.cp-ok{background:#2e7d32}.cp-ok:disabled{background:#455;opacity:.8}.cp-x{background:#b3261e}' +
    '.cp-st{min-height:18px;margin-top:6px;font-size:12px;opacity:.9}' +
    '.cp-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-height:34vh;overflow:auto;margin-top:4px}' +
    '.cp-gi{display:flex;flex-direction:column;align-items:center;padding:4px;border:0;border-radius:6px;background:#2b3345;color:#dfe7f5;font-size:10px;line-height:1.1}' +
    '.cp-gi img{width:26px;height:26px;image-rendering:pixelated}' +
    '.cp-bn{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);max-width:88vw;text-align:center;font:800 24px system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000,0 0 14px #000;z-index:160;pointer-events:none;opacity:0;transition:opacity .4s;line-height:1.3}';
  document.head.appendChild(st);
}

// Ekranın ortasında kısa süre kalan yazı. Sonuç ve bilgi mesajları için kullanılır.
let bn = null, bnT = 0;
export function banner(msg, ms = 4500) {
  css();
  if (!bn) { bn = document.createElement('div'); bn.className = 'cp-bn'; document.body.appendChild(bn); }
  bn.textContent = String(msg);
  bn.style.opacity = '1';
  clearTimeout(bnT);
  bnT = setTimeout(() => { bn.style.opacity = '0'; }, ms);
}

// ---- Panel çatısı ----
let sh = null;
export const sheetOpen = () => !!sh;

export function closeSheet() {
  if (!sh) return;
  clearInterval(sh.tick);
  sh.root.remove();
  sh = null;
}

function paint() {
  const { spec, s } = sh, wait = sh.wait > 0;
  const status = s.err ? '⚠ ' + esc(s.err) : wait ? '⏳ ' + sh.wait + ' sn sonra uygulanır (Çıkış iptal eder)' : (spec.hint || '');
  sh.box.innerHTML = '<h3>' + esc(spec.title) + '</h3>' + spec.body(s) +
    '<div class="cp-st">' + status + '</div><div class="cp-row">' +
    (spec.noOk ? '' : '<button class="cp-ok" data-act="ok"' + (wait ? ' disabled' : '') + '>' + esc(spec.ok || 'Onayla') + '</button>') +
    '<button class="cp-x" data-act="x">' + esc(spec.cancel || 'Çıkış') + '</button></div>';
}

export function openSheet(spec) {
  css();
  closeSheet();
  const root = document.createElement('div');
  root.id = 'cpSheet';
  const box = document.createElement('div');
  box.className = 'cp-box';
  root.appendChild(box);
  document.body.appendChild(root);
  sh = { root, box, spec, s: spec.state || {}, wait: 0, tick: 0 };
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  paint();
}

function onClick(e) {
  const el = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!el || !sh) return;
  const act = el.dataset.act;
  if (act === 'x') return closeSheet();
  if (act === 'ok') return runOk();
  if (sh.wait > 0) return;
  if (sh.spec.click && sh.spec.click(act, el.dataset, sh.s)) paint();
}

function onInput(e) {
  const el = e.target;
  if (!sh || !el || !el.dataset || !el.dataset.in || !sh.spec.input) return;
  sh.spec.input(el.dataset.in, el.value, sh.s, sh.box);
}

function runOk() {
  if (!sh || sh.wait > 0) return;
  const { spec, s } = sh;
  s.err = (spec.check && spec.check(s)) || '';
  if (s.err) return paint();
  if (!spec.delay) { closeSheet(); return spec.run(s); }
  const me = sh;
  me.wait = Math.ceil(spec.delay / 1000);
  paint();
  me.tick = setInterval(() => {
    if (sh !== me) return clearInterval(me.tick);
    me.wait -= 1;
    if (me.wait > 0) return paint();
    clearInterval(me.tick);
    closeSheet();
    spec.run(s);
  }, 1000);
}

// ---- Yardımcı parçalar ----
const chip = (act, id, label, on) =>
  '<button class="cp-p' + (on ? ' on' : '') + '" data-act="' + act + '" data-id="' + esc(id) + '">' + label + '</button>';

const plist = (ctx, act, sel) => '<div class="cp-g">' + ctx.players().map(p =>
  chip(act, p.id, (p.dead ? '💀 ' : '') + (p.gm === 1 ? '🎨 ' : '') + esc(p.name) + (p.me ? ' (sen)' : ''), p.id === sel)
).join('') + '</div>';

const blockOpts = (ctx, sel) => ctx.blocks().map(b =>
  '<option value="' + b.id + '"' + (b.id === sel ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('');

const MODES = [['replace', 'Değiştir (her yeri)'], ['keep', 'Sadece boş yerlere'], ['hollow', 'Boş kutu (içi boş)'], ['outline', 'Sadece kenarlar']];
const modeOpts = sel => MODES.map(([v, l]) => '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + l + '</option>').join('');

// Eşya seçici: arama kutusuyla filtrelenen ızgara (ilk 300 sonuç)
const grid = (ctx, q) => {
  const f = String(q || '').trim().toLocaleLowerCase('tr');
  const list = ctx.items().filter(i => !f || i.name.toLocaleLowerCase('tr').includes(f)).slice(0, 300);
  return list.map(i => '<button class="cp-gi" data-act="pick" data-id="' + i.id + '">' + iconHTML(i.id) +
    '<span>' + esc(i.name) + '</span></button>').join('') || '<div class="cp-st">Eşleşen eşya yok</div>';
};

// ---- Paneller ----

// Tek oyuncu seçimi: /kill, /hg, /temizle
export function pickPanel(ctx, o) {
  openSheet({
    title: o.title, ok: o.ok || 'Onayla', delay: o.delay || 0, hint: o.hint,
    state: { id: o.sel || '' },
    body: s => (o.note ? '<div class="cp-h">' + esc(o.note) + '</div>' : '') +
      '<div class="cp-l">Oyuncu seç</div>' + plist(ctx, 'pick', s.id),
    click: (act, d, s) => { if (act !== 'pick') return false; s.id = d.id; return true; },
    check: s => (ctx.players().some(p => p.id === s.id) ? '' : 'Bir oyuncu seç'),
    run: s => o.run(s.id)
  });
}

// Bölge doldurma: 1. konum, 2. konum (pos1/pos2 ya da X Y Z), blok, mod
export function fillPanel(ctx, o) {
  openSheet({
    title: '🧱 Bölge doldur (/fill)', ok: 'Onayla', delay: 1500,
    hint: "Onayla'dan 1,5 sn sonra uygulanır",
    state: { a: o.a, b: o.b, t: o.t !== undefined ? o.t : ctx.defaultBlock(), m: o.m || 'replace' },
    body: s => '<div class="cp-h">' + esc(ctx.posHint()) + '</div>' +
      '<div class="cp-l">1. Konum (X Y Z ya da pos1 / pos2)</div>' +
      '<input class="cp-in" data-in="a" value="' + esc(s.a) + '">' +
      '<div class="cp-g">' + chip('setA', 'pos1', 'pos1') + chip('setA', 'pos2', 'pos2') + '</div>' +
      '<div class="cp-l">2. Konum (X Y Z ya da pos1 / pos2)</div>' +
      '<input class="cp-in" data-in="b" value="' + esc(s.b) + '">' +
      '<div class="cp-g">' + chip('setB', 'pos1', 'pos1') + chip('setB', 'pos2', 'pos2') + '</div>' +
      '<div class="cp-l">Blok türü</div><select class="cp-sel" data-in="t">' + blockOpts(ctx, s.t) + '</select>' +
      '<div class="cp-l">Mod</div><select class="cp-sel" data-in="m">' + modeOpts(s.m) + '</select>',
    click: (act, d, s) => {
      if (act === 'setA') s.a = d.id;
      else if (act === 'setB') s.b = d.id;
      else return false;
      return true;
    },
    input: (k, v, s) => {
      if (k === 'a') s.a = v;
      else if (k === 'b') s.b = v;
      else if (k === 't') s.t = +v;
      else if (k === 'm') s.m = v;
    },
    check: s => ctx.checkFill(s.a, s.b, s.t),
    run: s => o.run(s.a, s.b, s.t, s.m)
  });
}

// Tek blok koyma: konum (varsayılan bulunduğun yer, değiştirilebilir) ve blok
export function setblockPanel(ctx, o) {
  openSheet({
    title: '🧱 Blok koy (/setblock)', ok: 'Onayla', delay: 1500,
    hint: "Onayla'dan 1,5 sn sonra konur",
    state: { xyz: o.xyz, t: o.t !== undefined ? o.t : ctx.defaultBlock() },
    body: s => '<div class="cp-l">Bulunduğun konum: ' + esc(ctx.feetText()) + '</div>' +
      '<div class="cp-l">Konum (X Y Z, değiştirebilirsin)</div>' +
      '<input class="cp-in" data-in="xyz" value="' + esc(s.xyz) + '">' +
      '<div class="cp-l">Eklenecek blok</div><select class="cp-sel" data-in="t">' + blockOpts(ctx, s.t) + '</select>',
    input: (k, v, s) => { if (k === 'xyz') s.xyz = v; else if (k === 't') s.t = +v; },
    check: s => (ctx.coords(s.xyz) ? '' : 'Konum X Y Z biçiminde olmalı'),
    run: s => o.run(ctx.coords(s.xyz), s.t)
  });
}

// Işınlanma: gidecek kişi ve gidilecek kişi. Onayla anında çalışır, hedefte 3 sn sayım gösterilir.
export function tpPanel(ctx, o) {
  openSheet({
    title: '🌀 Işınla (/tp · /tphere)', ok: 'Onayla', delay: 0,
    hint: 'Işınlanacak kişide 3 sn "Işınlanıyorsunuz..." yazısı çıkar',
    state: { a: o.a, b: o.b },
    body: s => '<div class="cp-l">Gidecek kişi (ışınlanacak)</div>' + plist(ctx, 'pa', s.a) +
      '<div class="cp-l">Gidilecek kişi (nereye)</div>' + plist(ctx, 'pb', s.b),
    click: (act, d, s) => {
      if (act === 'pa') s.a = d.id;
      else if (act === 'pb') s.b = d.id;
      else return false;
      return true;
    },
    check: s => (!s.a || !s.b) ? 'İki kişi de seç' : (s.a === s.b ? 'Aynı kişi seçildi' : ''),
    run: s => o.run(s.a, s.b)
  });
}

// Eşya verme: alıcı, eşya (ızgaradan seçilir), adet. Onayla ile gider.
export function givePanel(ctx, o) {
  openSheet({
    title: '🎁 Eşya ver (/give)', ok: 'Onayla', delay: 0,
    hint: 'Onayla ile eşya alıcıya gider',
    state: { r: o.r, t: o.t || 0, c: o.c || 1, open: false, q: '' },
    body: s => '<div class="cp-l">Alıcı</div>' + plist(ctx, 'pr', s.r) +
      '<div class="cp-l">Eşya</div>' +
      '<button class="cp-p' + (s.open ? ' on' : '') + '" data-act="tog">' +
      (s.t ? iconHTML(s.t) + ' ' + esc(ctx.nameOf(s.t)) : '🎁 Eşya seç (dokun)') + '</button>' +
      (s.open ? '<input class="cp-in" data-in="q" placeholder="Eşya ara..." value="' + esc(s.q) + '">' +
        '<div class="cp-grid" id="cpGrid">' + grid(ctx, s.q) + '</div>' : '') +
      '<div class="cp-l">Adet</div><div class="cp-g">' +
      [1, 8, 16, 32, 64].map(n => chip('cnt', n, String(n), s.c === n)).join('') + '</div>' +
      '<input class="cp-in" type="number" min="1" max="64" data-in="c" value="' + s.c + '">',
    click: (act, d, s) => {
      if (act === 'pr') s.r = d.id;
      else if (act === 'tog') s.open = !s.open;
      else if (act === 'pick') { s.t = +d.id; s.open = false; }
      else if (act === 'cnt') s.c = +d.id;
      else return false;
      return true;
    },
    input: (k, v, s, box) => {
      if (k === 'q') { s.q = v; const g = box.querySelector('#cpGrid'); if (g) g.innerHTML = grid(ctx, v); }
      else if (k === 'c') s.c = Math.max(1, Math.min(64, parseInt(v, 10) || 1));
    },
    check: s => (!s.r || !ctx.players().some(p => p.id === s.r)) ? 'Alıcıyı seç' : (s.t ? '' : 'Eşya seç'),
    run: s => o.run(s.r, s.t, s.c)
  });
}

// Duyuru metni. Onayla'dan 1 sn sonra herkese gider.
export function duyuruPanel(ctx, o) {
  openSheet({
    title: '📢 Duyuru (/duyuru)', ok: 'Onayla', delay: 1000,
    hint: "Onayla'dan 1 sn sonra herkesin sohbetinde ve ekranında görünür",
    state: { m: o.m || '' },
    body: s => '<div class="cp-l">Duyuru mesajı (en fazla 60 karakter)</div>' +
      '<input class="cp-in" data-in="m" maxlength="60" placeholder="Mesajını yaz" value="' + esc(s.m) + '">',
    input: (k, v, s) => { if (k === 'm') s.m = v; },
    check: s => (s.m.trim() ? '' : 'Mesaj yaz'),
    run: s => o.run(s.m.trim().slice(0, 60))
  });
}

// Yardım penceresi (yalnızca kapatma butonu)
export function helpPanel(lines) {
  openSheet({
    title: '📖 Komutlar', noOk: true, cancel: 'Kapat',
    state: {},
    body: () => lines.map(([c, d]) => '<div class="cp-h"><b>' + esc(c) + '</b><br>' + esc(d) + '</div>').join(''),
    run: () => {}
  });
}
