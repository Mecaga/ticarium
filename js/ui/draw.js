// DOSYA: js/ui/draw.js
const st = document.createElement('style');
st.textContent = `
#drawPanel{position:fixed;inset:0;background:#000c;z-index:28;display:none;align-items:center;justify-content:center;touch-action:none}
#drawBox{position:relative;background:#1d2330;color:#fff;border-radius:14px;padding:12px;width:min(96vw,380px);max-height:92vh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain}
#drawCv{display:block;margin:0 auto;width:min(86vw,320px);height:min(86vw,320px);image-rendering:pixelated;background:#fff;border-radius:4px;touch-action:none}
#drawCols{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
#drawCols i{width:30px;height:30px;border-radius:6px;border:3px solid #fff4;display:block}
#drawCols i.on{border-color:#ffd84a}
#drawTools{display:flex;flex-wrap:wrap;gap:6px}
#drawTools button{flex:1;min-width:92px;padding:10px 6px;border:0;border-radius:8px;background:#444;color:#fff;font-weight:700}
#drawTools button.on{background:#1565c0}
#drawSub{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding:8px;background:#141923;border-radius:8px;width:100%}
#drawSub button{flex:1;min-width:80px;padding:9px 6px;border:0;border-radius:6px;background:#3a4254;color:#fff;font-weight:700}
#drawSub button.on{background:#1565c0}
#drawLock{position:absolute;top:6px;right:6px;padding:6px 10px;border:0;border-radius:8px;background:#444;color:#fff;font-size:18px;z-index:5}
`;
document.head.appendChild(st);

let S = 64;
const COLORS = ['#000000', '#ffffff', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#8d6e63', '#ec407a', '#26c6da', '#9e9e9e'];
let el = null, cv = null, cx = null, open = false, color = '#000000', size = 2, tool = 'brush', cb = null, down = false, last = null, hist = [];
let shape = 'kare', fillOn = false, sp = null, txt = '', tsz = 12, tbold = false, curLock = null;
export const isDrawOpen = () => open;

const isLockedNow = () => !!(curLock && curLock.locked && curLock.locked());

function snap() { if (isLockedNow()) return; hist.push(cx.getImageData(0, 0, S, S)); if (hist.length > 20) hist.shift(); }
function undo() { if (isLockedNow()) return; const h = hist.pop(); if (h) cx.putImageData(h, 0, 0); }

function pt(e) {
  const r = cv.getBoundingClientRect();
  return [
    Math.max(0, Math.min(S - 1, Math.floor((e.clientX - r.left) / r.width * S))),
    Math.max(0, Math.min(S - 1, Math.floor((e.clientY - r.top) / r.height * S)))
  ];
}
function plot(x, y) {
  if (isLockedNow()) return;
  cx.fillStyle = tool === 'erase' ? '#ffffff' : color;
  cx.fillRect(x - (size >> 1), y - (size >> 1), size, size);
}
function line(a, b) {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
  for (let i = 0; i <= n; i++) plot(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n));
}
function fill(x, y) {
  if (isLockedNow()) return;
  const img = cx.getImageData(0, 0, S, S), d = img.data;
  const i0 = (y * S + x) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2];
  const nr = parseInt(color.slice(1, 3), 16), ng = parseInt(color.slice(3, 5), 16), nb = parseInt(color.slice(5, 7), 16);
  if (tr === nr && tg === ng && tb === nb) return;
  const st2 = [[x, y]];
  while (st2.length) {
    const [px, py] = st2.pop();
    if (px < 0 || py < 0 || px >= S || py >= S) continue;
    const i = (py * S + px) * 4;
    if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb) continue;
    d[i] = nr; d[i + 1] = ng; d[i + 2] = nb; d[i + 3] = 255;
    st2.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }
  cx.putImageData(img, 0, 0);
}
function clear() { cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, S, S); }
function close() { open = false; el.style.display = 'none'; cb = null; curLock = null; down = false; sp = null; }

function drawShape(a, b) {
  if (isLockedNow()) return;
  const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]) + 1, h = Math.abs(b[1] - a[1]) + 1;
  const cxm = x + w / 2, cym = y + h / 2;
  cx.fillStyle = cx.strokeStyle = color; cx.lineWidth = size; cx.beginPath();
  if (shape === 'kare') cx.rect(x, y, w, h);
  else if (shape === 'daire') cx.ellipse(cxm, cym, w / 2, h / 2, 0, 0, 7);
  else if (shape === 'ucgen') { cx.moveTo(cxm, y); cx.lineTo(x + w, y + h); cx.lineTo(x, y + h); cx.closePath(); }
  else if (shape === 'cizgi') { cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); }
  else if (shape === 'ok') { cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); const an = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const s of [-0.5, 0.5]) { cx.moveTo(b[0], b[1]); cx.lineTo(b[0] - Math.cos(an + s) * 6, b[1] - Math.sin(an + s) * 6); } }
  else if (shape === 'yildiz') { for (let i = 0; i < 10; i++) { const r = i % 2 ? Math.min(w, h) / 4 : Math.min(w, h) / 2, t = -Math.PI / 2 + i * Math.PI / 5; cx[i ? 'lineTo' : 'moveTo'](cxm + Math.cos(t) * r, cym + Math.sin(t) * r); } cx.closePath(); }
  else if (shape === 'kalp') { cx.moveTo(cxm, y + h); cx.bezierCurveTo(x - w / 4, cym, x + w / 4, y - h / 4, cxm, y + h / 4); cx.bezierCurveTo(x + w * 0.75, y - h / 4, x + w * 1.25, cym, cxm, y + h); }
  fillOn ? cx.fill() : cx.stroke();
}

function sub(k) {
  const d = el.querySelector('#drawSub');
  if (!k) { d.style.display = 'none'; return; }
  d.style.display = 'flex';
  const B = (a, v, l, on) => '<button data-a="' + a + '" data-v="' + v + '"' + (on ? ' class="on"' : '') + '>' + l + '</button>';
  d.innerHTML = k === 'shape'
    ? [['kare', '⬛ Kare'], ['daire', '⚪ Daire'], ['ucgen', '🔺 Üçgen'], ['cizgi', '➖ Çizgi'], ['ok', '➡ Ok'], ['yildiz', '⭐ Yıldız'], ['kalp', '❤ Kalp']]
        .map(([v, l]) => B('shp', v, l, shape === v)).join('') + B('fillt', 0, fillOn ? '■ Dolu' : '□ Çerçeve', fillOn)
    : '<input id="drawTxt" maxlength="20" placeholder="Yazı" value="' + txt.replace(/"/g, '&quot;') + '" style="width:100%;padding:8px;font-size:16px;border-radius:6px;border:0">' +
      B('tsz', -2, 'A−') + '<span style="color:#fff"> ' + tsz + ' </span>' + B('tsz', 2, 'A+') + B('tbd', 0, 'Kalın', tbold) + B('tput', 0, '✔ Yaz');
  d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function refresh() {
  el.querySelectorAll('#drawTools button').forEach(b => {
    const a = b.dataset.a;
    b.classList.toggle('on', a === tool);
    if (a === 'size') b.textContent = 'Kalınlık: ' + size;
  });
  el.querySelectorAll('#drawCols i').forEach(i => i.classList.toggle('on', i.dataset.c === color && tool !== 'erase'));
}

function build() {
  el = document.createElement('div');
  el.id = 'drawPanel';
  el.innerHTML = '<div id="drawBox"><canvas id="drawCv" width="64" height="64"></canvas><div id="drawCols"></div><div id="drawTools">' +
    '<button data-a="brush">🖌 Fırça</button><button data-a="erase">🧽 Silgi</button><button data-a="fill">🪣 Doldur</button>' +
    '<button data-a="shape">🔷 Şekil</button><button data-a="text">🔤 Yazı</button>' +
    '<button data-a="undo">↩ Geri al</button><button data-a="size">Kalınlık: 2</button><button data-a="clear">Temizle</button>' +
    '<button data-a="save" style="background:#2e7d32">✔ Kaydet ve çık</button>' +
    '<button data-a="cancel" style="background:#b3261e">✖ İptal</button>' +
    '<div id="drawSub" style="display:none;width:100%"></div></div></div>';
  document.body.appendChild(el);
  cv = el.querySelector('#drawCv');
  cx = cv.getContext('2d');
  cx.imageSmoothingEnabled = false;
  const cols = el.querySelector('#drawCols');
  COLORS.forEach(c => { const i = document.createElement('i'); i.style.background = c; i.dataset.c = c; cols.appendChild(i); });
  cols.addEventListener('click', e => {
    const i = e.target.closest('i');
    if (!i) return;
    color = i.dataset.c;
    if (tool === 'erase') tool = 'brush';
    refresh();
  });
  el.querySelector('#drawTools').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'save') { const data = cv.toDataURL('image/png'); const f = cb; close(); if (f) f(data); return; }
    if (a === 'cancel') { close(); return; }
    if (isLockedNow()) return;
    if (a === 'brush' || a === 'erase' || a === 'fill') { tool = a; sub(); }
    else if (a === 'shape') { sub('shape'); return; }
    else if (a === 'text') { sub('text'); return; }
    else if (a === 'shp') { shape = b.dataset.v; tool = 'shape'; sub(); refresh(); return; }
    else if (a === 'fillt') { fillOn = !fillOn; sub('shape'); return; }
    else if (a === 'tsz') { tsz = Math.max(6, Math.min(S / 2, tsz + (+b.dataset.v))); sub('text'); return; }
    else if (a === 'tbd') { tbold = !tbold; sub('text'); return; }
    else if (a === 'tput') {
      const t = el.querySelector('#drawTxt'); txt = t ? t.value : '';
      if (txt) { snap(); cx.fillStyle = color; cx.textBaseline = 'middle'; cx.textAlign = 'center';
        cx.font = (tbold ? 'bold ' : '') + tsz + 'px sans-serif'; cx.fillText(txt, S / 2, S / 2); }
      sub(); return;
    }
    else if (a === 'undo') undo();
    else if (a === 'size') size = size === 1 ? 2 : size === 2 ? 4 : 1;
    else if (a === 'clear') { snap(); clear(); }
    refresh();
  });
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (isLockedNow()) return;
    cv.setPointerCapture(e.pointerId);
    if (tool === 'shape') { sp = pt(e); return; }
    const p = pt(e);
    snap();
    if (tool === 'fill') { fill(p[0], p[1]); return; }
    down = true; last = p; plot(p[0], p[1]);
  });
  cv.addEventListener('pointermove', e => {
    if (!down || isLockedNow()) return;
    e.preventDefault();
    const p = pt(e);
    line(last, p);
    last = p;
  });
  const up = e => {
    if (tool === 'shape' && sp && !isLockedNow()) { snap(); drawShape(sp, pt(e)); sp = null; }
    down = false;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
}

// initial: kayıtlı çizim (data URL) ya da null. onSave(dataURL) kaydedilince çağrılır.
export function openDraw(initial, onSave, newSize, lockInfo) {
  if (!el) build();
  S = newSize || 64;
  cv.width = cv.height = S;
  cx.imageSmoothingEnabled = false;
  cb = onSave;
  curLock = lockInfo || null;
  tool = 'brush'; down = false; sp = null;

  let lb = el.querySelector('#drawLock');
  if (!lb) {
    lb = document.createElement('button');
    lb.id = 'drawLock';
    el.querySelector('#drawBox').appendChild(lb);
  }
  lb.style.display = curLock ? 'block' : 'none';
  if (curLock) {
    lb.textContent = curLock.locked() ? '🔒' : '🔓';
    lb.onclick = () => {
      curLock.toggle();
      lb.textContent = curLock.locked() ? '🔒' : '🔓';
    };
  }

  sub();
  clear();
  hist = [];
  open = true;
  if (initial) {
    const im = new Image();
    im.onload = () => { if (open) cx.drawImage(im, 0, 0, S, S); };
    im.src = initial;
  }
  el.style.display = 'flex';
  refresh();
}
