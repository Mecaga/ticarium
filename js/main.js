// DOSYA: js/main.js
import { eco, startPriceTicker } from './game/economy.js';
import {
  generate, initRender, rebuild, updateTarget, isWater, updateChunks, chunksReady, chunksAround,
  get, target, surfaceY, view, cfg, cullChunks, cull, markAllDirty, chunkStats, CW
} from './world/world.js';
import { P, updatePlayer, jump } from './entities/player.js';
import { initInput } from './ui/input.js';
import { drawHud, drawMarket, toggleMarket, isMarketOpen, hooks, MARKET_ON } from './ui/ui.js';
import { toggleBag, isBagOpen } from './ui/bag.js';
import { initMenu, showMenu, isMenuOpen } from './ui/menu.js';
import { initItems, updateItems, dropFromInventory } from './entities/items.js';
import { killNow, tickHealth, isDead, hp } from './entities/health.js';
import { initSky, updateSky, setLights, gameClock } from './world/sky.js';
import { initMobs, updateMobs } from './entities/mobs.js';
import { initGravity, updateGravity } from './world/gravity.js';
import { G } from './core/state.js';
import { initAutosave } from './game/progress.js';
import './game/fishing.js'; // Sıralama kuralı: actions.js'ten Önce yüklenmeli
import { initActions, breakBlock, placeBlock, attack } from './game/actions.js';
import { swing } from './game/combat.js';
import { initMining, breakDown, breakUp, updateMining } from './game/mining.js';
import { initDeath, toSpawn } from './game/death.js';
import { enterGame, leave, requestLeave } from './game/session.js';
import { applyRoomUI, drawHearts, panelOpen, toggleSettings, togglePlayers, phooks } from './ui/panels.js';
import { initChat, isChatOpen, toggleChat } from './ui/chat.js';
import { tickHunger, canRegen } from './entities/hunger.js';
import { sfx } from './core/sound.js';
import { updateFluids } from './world/fluids.js';
import { initPaints, updatePaints } from './world/paints.js';
import { isDrawOpen } from './ui/draw.js';
import { isCraftOpen } from './ui/craft.js';
import { updateFurnace, isFurnaceOpen } from './ui/furnace.js';
import { isChestOpen } from './game/chests.js';
import { isStructOpen } from './game/structures.js';
import { isDispOpen } from './game/dispenser.js';
import { tickVitals } from './entities/vitals.js';
import { initPack } from './world/texturepack.js';
import { preloadBlocks, onBlockLoad } from './world/textures/blockmap.js';
import { clearIcons } from './world/textures.js';
import { placeCam } from './game/camview.js';
import './game/looks.js';
import './game/modes.js';
import './game/content.js'; // İçerik tanımlarının erkenden yüklenmesini sağlar
import './world/ids.js';

// Ek içerik ve sistem modülleri (sıralı yükleme)
import './game/eggs.js';
import './game/library.js';
import './game/chests.js';
import './game/spider.js';
import './game/arms.js'; // Kol/ekipman modülü
import './game/bow.js';  // Yay ve ok modülü
import { isCartBlock, rideCart } from './game/rails.js'; // Ray ve vagon modülü
import './game/boat.js';
import './game/structures.js';
import './game/doors.js'; // 🚪 Kapı ve Yatak Modülü
import './game/redstone.js'; // 🔌 Şalter ve Redstone Bloğu Modülü
import './game/hopper.js'; // 🔄 Huni Modülü
import './game/clay.js'; // 🧱 Kil ve Tuğla Modülü
import './game/stairs.js'; // 🪜 Basamak ve Merdiven Modülü
import './game/woodvar.js';
import './game/extra_blocks.js';
import './game/undead.js'; // 🧟 Zombi ve İskelet Modülü (Paket 17)
import './game/torch.js';
import './game/biomeblocks.js';
import './game/shield.js';
import './game/xp.js';
import './game/xpbottle.js';
import './game/snowball.js';
import './game/handview.js'; // Elde 3D eşya görünümü
import './game/navitems.js'; // 🧭 Saat, pusula, kağıt ve harita modülü
import './game/canvaslock.js'; // 🔒 Büyük tuval kilit çerçevesi

// Admin Paneli ve Oda Sahibi GM Modülü
import './ui/admin.js';
import './ui/adminpanel.js';
import './game/gmgrant.js';

// Paket 21: Ek doku yükleyici
import './game/looks2.js';
import './game/weather.js';
import './game/migrate2.js';

// Paket 22: Mini harita ve pusula modülü
import './ui/minimap.js';
import './game/breeding.js';
import './game/piston.js';
import './game/seasons.js';
import './game/recipes2.js';

const $ = id => document.getElementById(id);

const scene = new THREE.Scene();
G.scene = scene;
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 14, 32);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 120);
camera.rotation.order = 'YXZ';
G.camera = camera;
scene.add(camera);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
const amb = new THREE.AmbientLight(0xffffff, 0.7);
scene.add(amb);
const sunL = new THREE.DirectionalLight(0xffffff, 0.55);
sunL.position.set(0.5, 0.75, 0.4);
scene.add(sunL);
setLights(amb, sunL);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 250));

if (!MARKET_ON) {
  if ($('bMarket')) $('bMarket').style.display = 'none';
  if ($('coins')) $('coins').style.display = 'none';
}

const bDrop = document.createElement('div');
bDrop.className = 'btn';
bDrop.id = 'bDrop';
bDrop.textContent = '⬇️';
document.body.appendChild(bDrop);

// 🚃 Vagon için "Otur" Düğmesi
const sitB = document.createElement('div');
sitB.className = 'btn';
sitB.textContent = '🚃 Otur';
sitB.style.cssText = 'right:92px;bottom:216px;display:none';
document.body.appendChild(sitB);
setInterval(() => {
  const on = G.room && target && isCartBlock(get(target[0], target[1], target[2]));
  sitB.style.display = on ? 'flex' : 'none';
}, 150);
sitB.addEventListener('touchstart', e => { e.preventDefault(); if (target) rideCart(target); }, { passive: false });
sitB.addEventListener('mousedown', () => { if (target) rideCart(target); });

const loadEl = document.createElement('div');
loadEl.style.cssText = 'position:fixed;inset:0;background:#2b1d12 repeating-linear-gradient(45deg,#3a2818 0 16px,#2b1d12 16px 32px);color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;z-index:50;opacity:1;transition:opacity .5s;touch-action:none';
loadEl.innerHTML = '<style>@keyframes bdb{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-14px) rotate(90deg)}}' +
  '@keyframes bdp{0%{width:5%}100%{width:96%}}.bdc{display:flex;gap:10px;margin-bottom:22px}' +
  '.bdc i{width:26px;height:26px;background:#5fae45;border:3px solid #2f6b22;box-shadow:inset 0 -6px #8b5a2b;animation:bdb 1.1s ease-in-out infinite}' +
  '.bdc i:nth-child(2){animation-delay:.18s;background:#969490;border-color:#555;box-shadow:inset 0 -6px #6d6b68}' +
  '.bdc i:nth-child(3){animation-delay:.36s;background:#c8a050;border-color:#7a5a20;box-shadow:inset 0 -6px #8b6a28}' +
  '.bdc i:nth-child(4){animation-delay:.54s;background:#50e1d7;border-color:#1c8a82;box-shadow:inset 0 -6px #2cb0a8}' +
  '#bdbar{width:min(70vw,300px);height:12px;background:#0008;border:2px solid #fff6;margin-top:6px}#bdbar b{display:block;height:100%;background:#7bd936;animation:bdp 6s ease-out forwards}</style>' +
  '<div class="bdc"><i></i><i></i><i></i><i></i></div><div id="bdloadtxt" style="font:700 20px system-ui;text-shadow:0 2px #000">Dünya oluşturuluyor...</div><div id="bdbar"><b></b></div>';
document.body.appendChild(loadEl);
let loadShown = false, loadSince = 0;
function setLoading(on, label) {
  const txt = loadEl.querySelector('#bdloadtxt');
  if (txt && label) txt.textContent = label;
  if (on && !loadShown) {
    loadShown = true; loadSince = performance.now();
    loadEl.style.display = 'flex'; loadEl.style.opacity = '1';
    const b = loadEl.querySelector('#bdbar b'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  } else if (!on && loadShown && performance.now() - loadSince > 900) {
    loadShown = false; loadEl.style.opacity = '0';
    setTimeout(() => { if (!loadShown) loadEl.style.display = 'none'; }, 500);
  }
}

function chunksAroundCount(px, pz, r) {
  const cx0 = Math.floor(px / CW), cz0 = Math.floor(pz / CW);
  let readyCount = 0;
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    if (chunksReady(cx0 * CW + dx * CW + 1, cz0 * CW + dz * CW + 1)) readyCount++;
  }
  return readyCount;
}

function bindBtn(id, fn) {
  const el = $(id);
  if (!el) return;
  el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
  el.addEventListener('mousedown', e => { e.stopPropagation(); fn(); });
}

const panelsOpen = () => isDrawOpen() || isCraftOpen() || isFurnaceOpen() || isChestOpen() || isStructOpen() || isDispOpen();

hooks.bag = toggleBag;
phooks.leave = leave;
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || isMenuOpen() || panelsOpen()) return;
  if (e.code === 'KeyB') toggleBag();
  if (e.code === 'KeyF') swing();
  if (e.code === 'KeyP') togglePlayers();
  if (e.code === 'KeyT' && G.room) { e.preventDefault(); toggleChat(); }
  if (e.code === 'KeyQ' && !isDead()) dropFromInventory(eco.sel, 1);
});

generate(1);
initRender(scene);
initPack();
let iconT = 0;
onBlockLoad(k => {
  if (!k.endsWith('/icon')) return;
  clearTimeout(iconT);
  iconT = setTimeout(() => { clearIcons(); drawHud(); }, 200);
});
preloadBlocks();
initItems(scene);
initMobs(scene);
initSky(scene);
initGravity(scene);
initPaints(scene);
initActions();
initMining(scene, breakBlock);
initDeath();
initAutosave();
initChat();

initInput(renderer.domElement, {
  jump, breakDown, breakUp, placeBlock,
  market: toggleMarket,
  select: n => {
    if (n < 1 || n > eco.hotbar.length) return;
    eco.hsel = n - 1; eco.sel = eco.hotbar[n - 1]; drawHud();
  }
});

bindBtn('bLeave', requestLeave);
bindBtn('bSettings', toggleSettings);
bindBtn('bPlayers', togglePlayers);
bindBtn('bDrop', () => { if (!isDead()) dropFromInventory(eco.sel, 1); });
bindBtn('bAttack', () => { if (!isMenuOpen() && !panelsOpen() && !isBagOpen() && !isChatOpen() && !panelOpen()) swing(); });

initMenu(enterGame);
showMenu();
applyRoomUI();
if (MARKET_ON) startPriceTicker(() => { if (isMarketOpen()) drawMarket(); });
drawHud();
drawHearts(20, 20);

let last = performance.now(), lastCoord = '', lx = P.x, lz = P.z, wasWater = false;
let fpsN = 0, fpsT = 0, fps = 0, cf = 0;
let firstReady = false, lastRoom = null, enterAt = 0, lastViewY = 1e9, lastSurfAt = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000;
  const dt = Math.min(0.05, raw);
  last = now;
  fpsN++; fpsT += raw;
  if (fpsT >= 0.5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }

  const room = G.room;
  if (room !== lastRoom) {
    lastRoom = room;
    firstReady = false;
    enterAt = performance.now();
    lastViewY = 1e9;
    lastSurfAt = 0;
    view.deep = false;
  }
  let ready = true;
  let didChunk = 0;
  let ready3x3 = 0;
  if (room) {
    const viewN = cfg.n || 24;
    const wantFar = Math.max(60, viewN * 1.4);
    if (Math.abs(camera.far - wantFar) > 1) {
      camera.far = wantFar;
      camera.updateProjectionMatrix();
    }
    if (scene.fog) {
      scene.fog.far = Math.max(24, viewN * 1.0);
    }
    const ny0 = cull.los ? Math.min(-48, Math.floor((P.y - 32) / 16) * 16) : -128;
    const ny1 = Math.ceil((P.y + 24) / 16) * 16;
    let dirtyNeeded = false;
    if (ny0 !== view.y0 || ny1 !== view.y1) {
      view.y0 = ny0;
      view.y1 = ny1;
      lastViewY = ny1;
      dirtyNeeded = true;
    }
    if (now - lastSurfAt >= 250) {
      lastSurfAt = now;
      const sy0 = surfaceY(Math.floor(P.x), Math.floor(P.z));
      const deep = sy0 >= 0 && P.y < sy0 - 6;
      if (deep !== view.deep) {
        view.deep = deep;
        dirtyNeeded = true;
      }
    }
    if (dirtyNeeded) markAllDirty();
    didChunk = updateChunks(P.x, P.z, 4, P.yaw);
    if (!firstReady) {
      ready3x3 = chunksAroundCount(P.x, P.z, 1);
      const elapsed = performance.now() - enterAt;
      const centerReady = chunksReady(P.x, P.z);
      const areaReady = centerReady && chunksAround(P.x, P.z, 1) && elapsed > 1500;
      const fallbackReady = centerReady && ready3x3 >= 5 && elapsed > 3500;
      const timeoutReady = elapsed > 6000;
      firstReady = areaReady || fallbackReady || timeoutReady;
    }
    ready = firstReady;
  }
  setLoading(!!room && !firstReady, room && !firstReady ? `Dünya oluşturuluyor... (${ready3x3}/9)` : undefined);

  const frozen = isMarketOpen() || isMenuOpen() || isBagOpen() || panelOpen() || isChatOpen() || panelsOpen() || isDead() || (!!room && !ready);
  updatePlayer(dt, frozen);
  if (!frozen && P.y <= -135) {
    const sx = Math.floor(P.x), sz = Math.floor(P.z), sy = surfaceY(sx, sz);
    if (sy >= 0) { P.y = sy + 1.05; P.vy = 0; P.fallY = P.y; P.kx = P.kz = 0; }
    else toSpawn();
  }
  if (room) {
    const moved = Math.hypot(P.x - lx, P.z - lz) / Math.max(dt, 0.001) > 0.5;
    tickHealth(dt, canRegen());
    tickHunger(dt, moved, !isDead());
    tickVitals(dt, !isDead());
    updateMobs(dt, !!room.sim);
    updateGravity(dt);
    updateFluids(dt);
    updatePaints(dt);
    updateFurnace(dt);
    if (P.inWater && !wasWater) sfx.splash();
    const c = 'X ' + Math.floor(P.x) + '  Y ' + Math.floor(P.y) + '  Z ' + Math.floor(P.z) + '  ' + gameClock() + '  ' + fps + ' FPS';
    if (c !== lastCoord) { $('coord').textContent = c; lastCoord = c; }
  }
  wasWater = P.inWater; lx = P.x; lz = P.z;
  if (G.online) G.online.updateOthers(dt);
  updateItems(dt, !frozen);
  if (!didChunk) rebuild(1);
  else rebuild(1);
  const eyeY = P.y + (P.riding && P.seatH ? P.seatH : (P.sneak ? 1.3 : 1.6));
  const pc = placeCam([P.x, eyeY, P.z], P.yaw, P.pitch);
  camera.position.set(pc[0], pc[1], pc[2]);
  camera.rotation.set(pc[4], pc[3], 0);
  const uw = isWater(Math.floor(camera.position.x), Math.floor(camera.position.y), Math.floor(camera.position.z));
  updateSky(dt, camera, uw);
  if (++cf % 3 === 0) cullChunks(camera, P.y);
  const keepP = camera.position.clone(), keepR = camera.rotation.clone();
  camera.position.set(P.x, eyeY, P.z); camera.rotation.set(P.pitch, P.yaw, 0);
  updateTarget(camera);
  camera.position.copy(keepP); camera.rotation.copy(keepR);
  updateMining(dt, !frozen && !!room && !P.ghost);
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);

document.addEventListener('touchmove', e => {
  if (!e.target.closest('#menu,#bagBox,#chBox,#furnBox,#panel,#setBox,#plBox,#cpSheet,#anB,#chatHist,#drawBox,#admPanel,#admAuth,#admBox')) e.preventDefault();
}, { passive: false });

window.P = P; window.eco = eco; window.G = G;

window.__perf = () => {
  const k = {}; let tri = 0, mesh = 0, vis = 0;
  G.scene.traverse(o => {
    if (!o.isMesh || !o.geometry.index) return;
    mesh++; const t = o.geometry.index.count / 3; tri += t;
    if (o.visible) { vis++; k.gorunur = (k.gorunur || 0) + t; }
  });
  return {
    fps, view: cfg.n, rd: cfg.rd, mesh, gorunurMesh: vis,
    ucgen: Math.round(tri), gorunurUcgen: Math.round(k.gorunur || 0),
    pixelRatio: renderer.getPixelRatio(),
    calls: renderer.info.render.calls,
    cizilenUcgen: renderer.info.render.triangles,
    ...chunkStats()
  };
};
