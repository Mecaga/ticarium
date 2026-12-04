// DOSYA: js/game/weather.js
import { G } from '../core/state.js';
import { P } from '../entities/player.js';
import { db, ref, update, onValue } from '../core/firebase.js';
import { N } from '../world/idtable.js';
import { eachBlock, get, set, rebuild, surfaceY, SNOW_H, CROP_MIN, CROP_MAX, VCROP_MIN, VCROP_MAX } from '../world/world.js';
import { hurt, isDead } from '../entities/health.js';
import { recordChange } from './progress.js';
import { isCreative } from './creative.js';
import { toast } from '../ui/ui.js';

// Hava: 0 açık, 1 yağmur, 2 fırtına (yağmur + yıldırım).
// Kararı yalnızca oda sahibinin cihazı (ya da tek oyuncu) verir ve rooms/<kod>/time altına yazar.
// Diğer cihazlar oradan okur. Yağmurda ekinler hızlanır; bunu yalnızca yönetici hesaplar.
// Komutlar: /yagmur, /firtina, /hava (oda sahibi ya da GM1).

const NAME = ['☀️ Hava açtı', '🌧️ Yağmur başladı', '⛈️ Fırtına çıktı'];
const DROPS = 480;
const owner = () => !!(G.room && (G.room.solo || G.room.sim));
const inRoom = () => !!(G.room && !G.room.solo && G.room.code);

function durOf(k) {
  const r = Math.random();
  if (k === 0) return (3 + r * 5) * 60000;   // açık hava 3-8 dk
  if (k === 1) return (2 + r * 3) * 60000;   // yağmur 2-5 dk
  return (1.5 + r * 1.5) * 60000;            // fırtına 1,5-3 dk
}
const roll = () => { const r = Math.random(); return r < 0.6 ? 1 : r < 0.75 ? 2 : 0; };

let kind = 0, until = Date.now() + durOf(0);
export const weatherKind = () => kind;

// Yerel uygulama. quiet: mesajsız (odaya girerken ilk eşitleme)
function apply(k, u, quiet) {
  if (k === kind && u === until) return;
  const changed = k !== kind;
  kind = k; until = u;
  if (changed && !quiet) toast(NAME[k]);
}
function setWeather(k) {
  apply(k, Date.now() + durOf(k), false);
  if (inRoom()) update(ref(db, 'rooms/' + G.room.code + '/time'), { w: kind, u: until }).catch(() => {});
}

// Süre dolunca oda sahibi (ya da tek oyuncu) havayı değiştirir
setInterval(() => {
  if (G.room && owner() && Date.now() >= until) setWeather(kind === 0 ? roll() : 0);
}, 2000);

// Odadaki herkes aynı havayı görür
let subKey = '', unsub = null;
setInterval(() => {
  const k = inRoom() ? G.room.code : '';
  if (k === subKey) return;
  if (unsub) { unsub(); unsub = null; }
  if (!k && subKey) { kind = 0; until = Date.now() + durOf(0); }
  subKey = k;
  if (!k) return;
  let first = true;
  unsub = onValue(ref(db, 'rooms/' + k + '/time'), s => {
    const v = s.val() || {};
    if (typeof v.w === 'number' && typeof v.u === 'number') apply(v.w, v.u, first);
    first = false;
  });
}, 1000);

// Yağmurda ekinler hızlanır: 4 sn'de bir en fazla 60 ekin bir aşama ilerler (yalnızca yönetici)
const CROPS = [];
for (let t = CROP_MIN; t < CROP_MAX; t++) CROPS.push(t);
for (let t = VCROP_MIN; t <= VCROP_MAX; t++) if ((t - VCROP_MIN) % 4 !== 3) CROPS.push(t);
setInterval(() => {
  if (!G.room || kind < 1 || !owner()) return;
  const hit = [];
  eachBlock(CROPS, (x, y, z, t) => { if (hit.length < 60 && Math.random() < 0.3) hit.push([x, y, z, t]); });
  for (const [x, y, z, t] of hit) {
    set(x, y, z, t + 1);
    recordChange(x, y, z, t + 1);
    if (G.online) G.online.sendBlock(x, y, z, t + 1);
  }
  if (hit.length) rebuild(4);
}, 4000);

// Yağmur çizgileri: oyuncunun etrafında, oyuncuyla birlikte hareket eder
const ox = new Float32Array(DROPS), oy = new Float32Array(DROPS), oz = new Float32Array(DROPS);
let rainGeo = null, rainMat = null, rainLines = null;
function resetDrop(i) {
  ox[i] = (Math.random() - 0.5) * 26;
  oz[i] = (Math.random() - 0.5) * 26;
  oy[i] = 6 + Math.random() * 12;
}
function ensureRain() {
  rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 6), 3));
  rainMat = new THREE.LineBasicMaterial({ color: 0xbcd6f5, transparent: true, opacity: 0.5, fog: false });
  rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  G.scene.add(rainLines);
  for (let i = 0; i < DROPS; i++) { resetDrop(i); oy[i] -= Math.random() * 18; }
}
const isCold = () => P.y >= SNOW_H - 1;
function updateRain(dt) {
  if (!G.scene) return;
  const want = kind >= 1 && !!G.room;
  if (!rainLines) { if (!want) return; ensureRain(); }
  rainLines.visible = want;
  if (!want) return;
  const cold = isCold(), storm = kind === 2;
  const speed = cold ? 3.2 : (storm ? 24 : 15), wind = cold ? 0.9 : (storm ? 5 : 0.8), len = cold ? 0.14 : 0.7;
  rainMat.color.setHex(cold ? 0xffffff : 0xbcd6f5);
  rainMat.opacity = cold ? 0.9 : (storm ? 0.7 : 0.5);
  const a = rainGeo.attributes.position.array;
  for (let i = 0; i < DROPS; i++) {
    oy[i] -= speed * dt;
    ox[i] += wind * dt;
    if (oy[i] < -4 || Math.abs(ox[i]) > 14 || Math.abs(oz[i]) > 14) resetDrop(i);
    const x = P.x + ox[i], y = P.y + oy[i], z = P.z + oz[i], k = i * 6;
    a[k] = x; a[k + 1] = y + len; a[k + 2] = z;
    a[k + 3] = x - wind * 0.03; a[k + 4] = y; a[k + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true;
}

// Yıldırım: beyaz çakma, gecikmeli gök gürültüsü, kısa süreli çizgi. 1,8 blok içine düşerse hasar.
let flashEl = null, bolt = null, boltT = 0, nextBolt = 0, ac = null;
function flash() {
  if (!flashEl) {
    flashEl = document.createElement('div');
    flashEl.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:6';
    document.body.appendChild(flashEl);
  }
  flashEl.style.transition = 'none';
  flashEl.style.opacity = '0.8';
  setTimeout(() => { flashEl.style.transition = 'opacity .3s'; flashEl.style.opacity = '0'; }, 70);
}
function thunder() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = ac || new AC();
    if (ac.state === 'suspended') ac.resume();
    const n = Math.floor(ac.sampleRate * 1.8), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    src.buffer = buf; src.connect(lp); lp.connect(ac.destination); src.start();
  } catch (e) {}
}
function clearBolt() {
  if (!bolt) return;
  G.scene.remove(bolt); bolt.geometry.dispose(); bolt.material.dispose(); bolt = null;
}
function drawBolt(x, groundY, z) {
  clearBolt();
  const top = Math.min(40, Math.max(P.y + 18, groundY + 14)), n = 10, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, j = (i === 0 || i === n) ? 0 : 0.7;
    pts.push(x + (Math.random() - 0.5) * j, top + (groundY - top) * t, z + (Math.random() - 0.5) * j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  bolt = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff6c0, fog: false }));
  G.scene.add(bolt);
  boltT = 0.3;
}
function strike() {
  const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 10;
  const sx = P.x + Math.cos(a) * d, sz = P.z + Math.sin(a) * d;
  let gy = surfaceY(Math.floor(sx), Math.floor(sz));
  if (gy < 0) gy = P.y - 1;
  flash();
  setTimeout(thunder, 250 + Math.random() * 1100);
  drawBolt(sx, gy + 1, sz);
  if (!P.ghost && !isCreative() && !isDead() && Math.hypot(P.x - sx, P.z - sz) < 1.8) hurt(6, { name: 'Yıldırım' });
}

// /yagmur, /firtina, /hava: oda sahibi ya da GM1. modes.js extraCmd buraya bağlanır.
export function weatherCmd(cmd) {
  const w = String(cmd || '').trim().split(/\s+/)[0].toLowerCase();
  if (w !== '/yagmur' && w !== '/firtina' && w !== '/hava') return null;
  if (!G.room) return ['Bu komut bir dünyada çalışır'];
  if (!(owner() || isCreative())) return ['🔒 Hava sadece oda sahibi ya da GM1 tarafından değişir'];
  const k = w === '/yagmur' ? 1 : w === '/firtina' ? 2 : 0;
  setWeather(k);
  return [NAME[k]];
}

// Her kare: yağmur, yıldırım çizgisinin süresi ve fırtınada yıldırım zamanlaması
let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  updateRain(dt);
  if (bolt) { boltT -= dt; if (boltT <= 0) clearBolt(); }
  if (kind === 2 && G.room && now > nextBolt) { strike(); nextBolt = now + 5000 + Math.random() * 9000; }
})(last);

// Kar birikmesi ve erimesi. Yalnızca yönetici hesaplar, bloklar normal yoldan herkese gider.
const commitSnow = (x, y, z, t) => { set(x, y, z, t); recordChange(x, y, z, t); if (G.online) G.online.sendBlock(x, y, z, t); };
const LAYER = t => t >= N.KAR_1 && t <= N.KAR_3;
const BASE = new Set([N.CIM, N.TOPRAK, N.TAS, N.KAR, N.YAPRAK, N.HUS_YAPRAK, N.KUM]);

function snowTick() {
  if (!G.room || !owner()) return;
  let changed = 0;
  const tries = kind >= 1 ? 14 : 5;
  for (let i = 0; i < tries; i++) {
    const x = Math.floor(P.x + (Math.random() * 2 - 1) * 18), z = Math.floor(P.z + (Math.random() * 2 - 1) * 18);
    const y = surfaceY(x, z);
    if (y < 0) continue;
    const t = get(x, y, z);
    if (kind >= 1) {                                   // yağış: soğuk yerde biriktir
      if (y < SNOW_H - 1) continue;
      if (LAYER(t)) { if (t < N.KAR_3) { commitSnow(x, y, z, t + 1); changed++; } }
      else if (BASE.has(t) && get(x, y + 1, z) === 0) { commitSnow(x, y + 1, z, N.KAR_1); changed++; }
    } else if (LAYER(t) && Math.random() < 0.5) {      // açık hava: erit
      commitSnow(x, y, z, t === N.KAR_1 ? 0 : t - 1);
      changed++;
    }
  }
  if (changed) rebuild(4);
}
setInterval(snowTick, 3000);
