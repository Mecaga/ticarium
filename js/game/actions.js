// DOSYA: js/game/actions.js
import { N } from '../world/idtable.js';
import {
  get, set, rebuild, target, prev, wtarget, stgt, waterLvl, TYPES, H, inBounds, eachBlock, ph,
  BEDROCK, SAPLING, WATER, LAVA, BUCKET, WBUCKET, LBUCKET, CANVAS, APPLE, OBSIDIAN,
  CRAFT, FARM, FURNACE, SEEDS, WHEAT, STICK, COAL, INGOT_I, INGOT_G, GEM, COAL_ORE, DIAMOND_ORE,
  CROP_MIN, CROP_MAX, TALL, VEG, VCROP_MIN, VCROP_MAX, DYE_MIN, DYE_MAX,
  isCrop, planTree, isPlant, placeVal
} from '../world/world.js';
import { P, collides } from '../entities/player.js';
import { eco } from './economy.js';
import { drawHud, toast } from '../ui/ui.js';
import { queueFall, ghooks, isFalling } from '../world/gravity.js';
import { isDead } from '../entities/health.js';
import { recordChange, recordPaint } from './progress.js';
import { G } from '../core/state.js';
import { sfx } from '../core/sound.js';
import { food, eat } from '../entities/hunger.js';
import { findMob, hurtMob, mobKind, dyeMob } from '../entities/mobs.js';
import { getPaint, setPaint, removePaint, stack } from '../world/paints.js';
import { findGroup, findLocked, isLockedAt, openBig } from './bigcanvas.js';
import { openDraw, isDrawOpen } from '../ui/draw.js';
import { dropItems } from '../entities/items.js';
import { isCreative } from './creative.js';
import { isTool, TOOLS, hardTime } from './mining.js';
import { addItem } from './inventory.js';
import { isGear, wear } from './gear.js';
import { openCraft, isCraftOpen } from '../ui/craft.js';
import { openFurnace, isFurnaceOpen, furnaceBroken } from '../ui/furnace.js';
import { isArmor } from './armor.js';
import { useBed, BED } from './bed.js';
import { useJuke, JUKE, isDisc, useShears, SHEARS, useBlueprint, BPRINT } from './extras.js';
import { placeDoor, toggleDoor, placeBed, pairFix, EXTRA_DROPS, DOOR, isDoorBlock, BEDH } from './doors.js';
import { openChest, chestBroken, isChestOpen, CHEST } from './chests.js';
import { openBook, isBook } from './library.js';
import { isEgg, useEgg } from './eggs.js';
import { hitSpider } from './spider.js';
import { hitUndead, useBoneMeal, sendUndeadHit } from './undead.js'; // 🧟 Paket 17 & 18: Zombi vuruş senkronizasyonu eklendi
import { useRod, useFlint, isCasting } from './fishing.js';
import { shoot } from './bow.js';
import { placeRail, useCart } from './rails.js';
import { placeLever, placeRepeater, isLever, toggleLever } from './redstone.js';
import { placeStair, isSlab, LADDER } from './stairs.js';
import { placeBoat, rideBoat, isBoat } from './boat.js';
import { placeStructure, openStruct, isStructBlock, isStructItem, structDrops } from './structures.js';
import * as content from './content.js';
import { isFlat } from '../world/textures.js'; // ✨ Paket 22: Düz eşya kontrolü eklendi
import { placeWood, toggleWood, isWood, isWoodToggle } from './woodvar.js';
import { placeSign, editSign, isSign } from './sign.js';
import { swing } from './combat.js';
import { placeTorch } from './torch.js';
import { addXp, oreXp } from './xp.js';
import { throwBottle } from './xpbottle.js';
import { throwSnowball } from './snowball.js';
import { useMap } from './navitems.js';
import { gameClock } from '../world/sky.js';
import { feedAnimal } from './breeding.js';
import { placePiston } from './piston.js';
import { placeDisp, openDisp, isDisp } from './dispenser.js';

// Açlık puanları: et, elma, ekmek, pişmiş et, patates, havuç, domates, biber, soğan, çiğköfte vb.
const FOOD = {
  [N.ET]: 6, [N.ELMA]: 4, [N.EKMEK]: 5, [N.PISMIS_ET]: 10, [N.PATATES]: 3, [N.HAVUC]: 4,
  [N.DOMATES]: 3, [N.BIBER]: 2, [N.SOGAN]: 2, [N.CIGKOFTE]: 14
};
if (content.FOODX) Object.assign(FOOD, content.FOODX);

const NOPLACE = new Set([STICK, WHEAT, COAL, INGOT_I, INGOT_G, GEM, N.OLTA, N.CAKMAK_TASI, N.YAY, N.OK, N.VAGON, N.KEMIK, N.KEMIK_TOZU]);
[N.IP, N.DERI, N.KIL, N.PISMIS_TUGLA, N.KEMIK, N.KEMIK_TOZU, N.CAKMAK_TASI, N.OLTA, N.YAY, N.OK, N.MAKAS, N.VAGON].forEach(i => NOPLACE.add(i)); // ✨ Paket 22: Yasaklı eşyalar listesi genişletildi
[N.KALE_EYA, N.KOYLU_TARLA_EYA, N.VILLA_EYA, N.DEV_EV_EYA, N.DAG_KARAKOL_EYA, N.MADEN_GIRIS_EYA, N.MALIKANE_EYA].forEach(i => NOPLACE.add(i));
if (content.NOPX) content.NOPX.forEach(i => NOPLACE.add(i));

const MOB_DMG = 3, PVP_DMG = 4;
const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
let lastAtk = 0;

// Ekilebilen ürünler: eşya -> ilk büyüme aşaması bloğu (tohum ve sebzeler)
const CROPS = { [SEEDS]: CROP_MIN };
VEG.forEach(([b, it]) => { CROPS[it] = b; });

// Eski çağrılar için (fidan ve ekinler artık tarama ile büyür)
export const clearSaplings = () => {};
export const trackSapling = () => {};

// Yaratıcı modda eşya harcanmaz, toplanmaz. Çanta doluysa fazlası yere düşer.
const give = (t, n = 1) => {
  if (isCreative()) return;
  const a = addItem(t, n);
  if (a < n) {
    toast('🎒 Çanta dolu');
    dropItems([{ t, c: n - a, x: P.x, y: P.y + 1.3, z: P.z, vx: (Math.random() - 0.5) * 2, vy: 2, vz: (Math.random() - 0.5) * 2 }]);
  }
};
const take = (t, n = 1) => { if (!isCreative()) eco.inv[t] -= n; };
const isLog = t => t === N.ODUN || t === N.HUS_ODUN;
const isLeaf = t => t === N.YAPRAK || t === N.HUS_YAPRAK;
const uiOpen = () => isDrawOpen() || isCraftOpen() || isFurnaceOpen() || isChestOpen();

function commit(x, y, z, t) {
  recordChange(x, y, z, t);
  if (G.online) G.online.sendBlock(x, y, z, t);
}

// Alet aşınır; kırılırsa haber verir
function afterWear(t, amt) {
  if (!isGear(t)) return;
  if (wear(t, amt)) { toast('💥 ' + TYPES[t].name + ' kırıldı!'); sfx.hit(); }
  drawHud();
}

// Blok kırılınca düşen eşyalar [[eşya, adet], ...]
function dropsOf(t) {
  const b = t & 255;
  if (b === N.PISTON_KAFA) return [];
  if (b === N.FIRLATICI || b === N.BIRAKICI) return [[b, 1]];
  if (t === 157 || t === 158) return [[N.VAGON, 1]];
  if (t === N.TABELA) return [[N.TABELA_EYA, 1]];
  if (t === N.KAYIK_BLOK) return [[N.KAYIK, 1]];
  if (t === 78) return [[N.SALTER, 1]]; // Açık şalter kırıldığında normal şalter eşyası düşer
  if (t === N.KIL_BLOK) return [[N.KIL, 4]]; // Kil blok kırılınca 4 adet kil eşyası düşer
  if (t >= N.KAR_1 && t <= N.KAR_3) {
    const kurek = [N.AHSAP_KUREK, N.TAS_KUREK, N.DEMIR_KUREK, N.ELMAS_KUREK].includes(eco.sel);
    return kurek ? [[N.KAR_TOPU, t - N.KAR_1 + 1]] : [];
  }
  if (EXTRA_DROPS[t]) return EXTRA_DROPS[t];
  if (t === FARM) return [[N.TOPRAK, 1]];
  if (t === COAL_ORE) return [[COAL, 1]];
  if (t === DIAMOND_ORE) return [[GEM, 1]];
  if (t === TALL) {   // uzun ot: %30 tohum, %4 rastgele sebze
    const r = Math.random();
    if (r < 0.04) return [[VEG[Math.floor(Math.random() * VEG.length)][1], 1]];
    return r < 0.34 ? [[SEEDS, 1]] : [];
  }
  const vg = VEG.find(([b]) => t >= b && t < b + 4);
  if (vg) { const s = t - vg[0]; return s < 3 ? [[vg[1], 1]] : [[vg[1], 1 + Math.floor(Math.random() * 3)]]; }
  if (isCrop(t)) {
    if (t < CROP_MAX) return [[SEEDS, 1]];
    return [[WHEAT, 1], [SEEDS, 1 + Math.floor(Math.random() * 2)]];
  }
  if (t === N.CIM && Math.random() < 0.12) return [[N.CIM, 1], [SEEDS, 1]];
  return [[t, 1]];
}

function dropAt(arr, x, y, z) {
  if (!arr.length) return;
  dropItems(arr.map(([it, n]) => ({
    t: it, c: n, x: x + 0.5, y: y + 0.5, z: z + 0.5,
    vx: (Math.random() - 0.5) * 2, vy: 2.5, vz: (Math.random() - 0.5) * 2
  })));
}

// Altındaki blok kırılınca üstteki bitki yere düşer
function popPlant(x, y, z) {
  const a = get(x, y, z);
  if (!isPlant(a)) return;
  set(x, y, z, 0);
  commit(x, y, z, 0);
  if (!isCreative()) dropAt(dropsOf(a), x, y, z);
}

// Kar katmanının düşmesi için eklenen fonksiyon
function popSnow(x, y, z) {
  const a = get(x, y, z);
  if (a < N.KAR_1 || a > N.KAR_3) return;
  set(x, y, z, 0); commit(x, y, z, 0);
  if (!isCreative()) dropAt([[N.KAR, 1]], x, y, z);
}

ph.fn = (x, y, z, old) => {
  const r = G.room;
  if (!r || !r.sim) return;
  dropAt(dropsOf(old), x, y, z);
};

// ---- Büyüme: fidanlar, buğday ve sebzeler ----
const GROW = [SAPLING, N.BUGDAY_0, N.BUGDAY_1, N.BUGDAY_2];
VEG.forEach(([b]) => { for (let s = 0; s < 3; s++) GROW.push(b + s); });

function wetNear(x, y, z) {   // 4 blok yarıçapında su var mı
  for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
    if (get(x + dx, y - 1, z + dz) === WATER || get(x + dx, y, z + dz) === WATER) return true;
  }
  return false;
}

function growTick() {
  const r = G.room;
  if (!r || !r.sim) return;
  eachBlock(GROW, (x, y, z, t) => {
    if (t === SAPLING) {
      if (Math.random() > 0.06) return;
      if (![N.CIM, N.TOPRAK, N.KUM, N.KAR].includes(get(x, y - 1, z))) return;
      const plan = planTree(x, y, z, Math.random() < 0.35);
      if (!plan) return;
      for (const b of plan) { set(b.x, b.y, b.z, b.t); commit(b.x, b.y, b.z, b.t); }
      return;
    }
    if (get(x, y - 1, z) !== FARM) { popPlant(x, y, z); return; }
    if (Math.random() < (wetNear(x, y, z) ? 0.2 : 0.07)) { set(x, y, z, t + 1); commit(x, y, z, t + 1); }
  });
  rebuild();
}

export function initActions() {
  ghooks.onChange = (x, y, z, t) => commit(x, y, z, t);
  setInterval(growTick, 3000);
}

// ---- Yapraklar ----
function leafDrop(x, y, z, t) {
  const r = Math.random(), arr = [];
  if (r < 0.09) arr.push([SAPLING, 1]);
  else if (t === N.YAPRAK && r < 0.16) arr.push([APPLE, 1]);
  dropAt(arr, x, y, z);
}

function decayLeaves(cx, cy, cz) {
  const R = 6, key = (x, y, z) => x + ',' + y + ',' + z;
  const dist = new Map(), queue = [];
  for (let x = cx - R - 2; x <= cx + R + 2; x++) for (let z = cz - R - 2; z <= cz + R + 2; z++) {
    for (let y = cy - R - 2; y <= cy + R + 2; y++) {
      if (isLog(get(x, y, z))) { dist.set(key(x, y, z), 0); queue.push([x, y, z, 0]); }
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const [x, y, z, d] = queue[i];
    if (d >= 4) continue;
    for (const [dx, dy, dz] of D6) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      if (!isLeaf(get(nx, ny, nz))) continue;
      const k = key(nx, ny, nz);
      if (dist.has(k)) continue;
      dist.set(k, d + 1);
      queue.push([nx, ny, nz, d + 1]);
    }
  }
  for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) {
    for (let y = cy - R; y <= cy + R; y++) {
      const t = get(x, y, z);
      if (!isLeaf(t) || dist.has(key(x, y, z))) continue;
      setTimeout(() => {
        if (!G.room || get(x, y, z) !== t) return;
        set(x, y, z, 0);
        commit(x, y, z, 0);
        if (!isCreative()) leafDrop(x, y, z, t);
        rebuild();
      }, 1500 + Math.random() * 10500);
    }
  }
}

export function breakBlock(canDrop = true) {
  if (isDead() || uiOpen() || !target) return;
  const [x, y, z] = target;
  const t = get(x, y, z);
  if (t === CANVAS && isLockedAt(x, y, z)) return toast('🔒 Tuval kilitli');
  if (isStructBlock(t)) {
    const d = structDrops(t, x, y, z) || [];
    set(x, y, z, 0);
    commit(x, y, z, 0);
    if (!isCreative()) for (const [it, n] of d) dropAt([[it, n]], x, y, z);
    sfx.breakB();
    rebuild(); drawHud();
    return;
  }
  if (t === BEDROCK && !isCreative()) return toast('Katman kayası kırılamaz');
  if (t === CANVAS) {
    const d = getPaint(x, y, z);
    if (d) {
      stack.push(d);
      if (stack.length > 12) stack.shift();
      removePaint(x, y, z);
      recordPaint(x, y, z, null);
    }
  }
  set(x, y, z, (t === 157) ? N.RAY : (t === 158 ? 156 : 0));
  if (canDrop) for (const [it, n] of dropsOf(t)) give(it, n);
  else toast('⚠️ Bu blok için daha iyi kazma gerekir, eşya düşmedi');
  commit(x, y, z, get(x, y, z));
  popPlant(x, y + 1, z);
  popSnow(x, y + 1, z);
  pairFix(x, y, z, t);
  if (t === CHEST) chestBroken(x, y, z);
  if (t === FURNACE) furnaceBroken(x, y, z);
  if (isLeaf(t) && canDrop && !isCreative()) leafDrop(x, y, z, t);
  if (isLog(t)) decayLeaves(x, y, z);
  queueFall(x, y + 1, z);
  const sel = eco.sel;
  if (isGear(sel) && hardTime(t) >= 0.5) afterWear(sel, TOOLS[sel] && TOOLS[sel][0] === 'sword' ? 2 : 1);
  const ox = oreXp(t); if (ox) addXp(ox);
  sfx.breakB();
  rebuild(); drawHud();
}

let milking = 0;
function lookMob() {
  const cp = Math.cos(P.pitch);
  return findMob(P.x, P.y + 1.6, P.z, -Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp, 4.5);
}
function milkCow(id) {
  if (milking) return;
  milking = 1;
  toast('🥛 Sağılıyor... ineğe bakmaya devam et');
  setTimeout(() => {
    milking = 0;
    const m = lookMob();
    if (!m || m.id !== id) return toast('Sağma yarıda kaldı');
    if (eco.inv[BUCKET] < 1) return;
    take(BUCKET); give(N.SUT_KOVASI); sfx.splash(); drawHud();
    toast('🥛 Süt kovası doldu');
  }, 1500);
}

function useBucket() {
  if (eco.inv[BUCKET] < 1) return toast('Kova yok.');
  const cm = lookMob();
  if (cm && mobKind(cm.id) === 'cow') return milkCow(cm.id);
  if (!wtarget) return toast('Bir su ya da lav kaynağına bak (akan sıvı alınamaz)');
  const [x, y, z] = wtarget;
  const t = get(x, y, z);
  if ((t !== WATER && t !== LAVA) || waterLvl(x, y, z) !== 0) return toast('Sadece kaynak blok alınır');
  set(x, y, z, 0);
  commit(x, y, z, 0);
  take(BUCKET); give(t === LAVA ? LBUCKET : WBUCKET);
  sfx.splash();
  toast(t === LAVA ? '🪣 Lav kovası doldu' : '🪣 Su kovası doldu');
  rebuild(); drawHud();
}

function pour(item) {
  if (eco.inv[item] < 1) return toast('Kova boş.');
  if (!prev) return toast('Dökmek için bir yüzeye bak');
  const [x, y, z] = prev;
  if (!inBounds(x, y, z)) return toast('Dünya sınırı');
  const fl = item === LBUCKET ? LAVA : WATER;
  const c = get(x, y, z);
  if (c !== 0 && !isPlant(c) && c !== WATER && c !== LAVA) return;
  let res = fl;
  if ((c === WATER || c === LAVA) && c !== fl) res = (c === LAVA && waterLvl(x, y, z) === 0) ? OBSIDIAN : N.TAS;
  set(x, y, z, res);
  commit(x, y, z, res);
  take(item); give(BUCKET);
  sfx.splash();
  rebuild(); drawHud();
}

function useCanvas() {
  if (target && get(target[0], target[1], target[2]) === CANVAS) {
    const lg = findLocked(target[0], target[1], target[2]);
    if (lg) return openBig(lg);
    const g = findGroup(target[0], target[1], target[2]);
    if (g) return openBig(g);
    const [x, y, z] = target;
    return openDraw(getPaint(x, y, z), data => {
      setPaint(x, y, z, data);
      recordPaint(x, y, z, data);
      toast('🖼 Çizim kaydedildi');
    });
  }
  if (eco.inv[CANVAS] < 1) return toast('Tuval yok.');
  if (!prev) return;
  const [x, y, z] = prev;
  if (!inBounds(x, y, z)) return toast(y >= H ? 'Yükseklik sınırı (' + H + ')' : 'Dünya sınırı');
  const place = data => {
    if (eco.inv[CANVAS] < 1) return toast('Tuval yok.');
    const c = get(x, y, z);
    if (c !== 0 && !isPlant(c) && c !== WATER) return toast('Orası doldu');
    const vx = P.x - (x + 0.5), vz = P.z - (z + 0.5);
    const f = Math.abs(vz) >= Math.abs(vx) ? (vz < 0 ? 0 : 2) : (vx > 0 ? 1 : 3);
    const cv = CANVAS | (f << 8);
    set(x, y, z, cv);
    if (collides(P.x, P.y, P.z)) { set(x, y, z, 0); return toast('Oyuncunun üstüne konmaz'); }
    commit(x, y, z, cv);
    setPaint(x, y, z, data);
    recordPaint(x, y, z, data);
    take(CANVAS);
    sfx.place();
    rebuild(); drawHud();
  };
  if (stack.length) place(stack.pop());
  else openDraw(null, place);
}

function useHoe() {
  const t = eco.sel;
  if (eco.inv[t] < 1) return toast('Çapa yok.');
  if (!stgt && !target) return toast('Çapayla çimen ya da toprak bloğuna bak');
  const [x, y, z] = stgt || target, b = get(x, y, z);
  if (b !== N.CIM && b !== N.TOPRAK) return toast('Çapa, çimen ya da toprak bloğunu işler');
  const a = get(x, y + 1, z);
  if (a !== 0) {
    if (isCrop(a)) return toast('Burada ekin var');
    if (!isPlant(a)) return toast('Üstü dolu');
    popPlant(x, y + 1, z);
  }
  set(x, y, z, FARM);
  commit(x, y, z, FARM);
  sfx.place();
  afterWear(t, 1);
  rebuild(); drawHud();
}

function plantCrop(item) {
  const first = CROPS[item];
  if (eco.inv[item] < 1) return false;
  if (target) {
    const [tx, ty, tz] = target;
    const vg = VEG.find(([b, it]) => it === item && get(tx, ty, tz) === b + 3 && get(tx, ty - 1, tz) === FARM);
    if (vg || (item === SEEDS && get(tx, ty, tz) === CROP_MAX && get(tx, ty - 1, tz) === FARM)) {
      const targetBlock = get(tx, ty, tz);
      for (const [it, n] of dropsOf(targetBlock)) give(it, n);
      const newBlock = vg ? vg[0] : CROP_MIN;
      set(tx, ty, tz, newBlock);
      commit(tx, ty, tz, newBlock);
      take(item);
      sfx.breakB();
      toast('🌾 Hasat edildi, yeniden ekildi');
      rebuild(); drawHud();
      return true;
    }
  }
  const s = stgt;
  if (!s || get(s[0], s[1], s[2]) !== FARM) return false;
  const [x, y, z] = s, a = get(x, y + 1, z);
  if (isCrop(a)) { toast('🌱 Burada ekin var. Olgunlaşınca hasat edip yeniden ekersin'); return true; }
  if (a !== 0 && !isPlant(a)) { toast('Üstü dolu'); return true; }
  set(x, y + 1, z, first);
  commit(x, y + 1, z, first);
  take(item);
  sfx.place();
  if (a !== 0) toast('Bitki kırıldı, ekildi');
  rebuild(); drawHud();
  return true;
}

function useDye(t) {
  if (eco.inv[t] < 1) return toast('Boya yok.');
  const cp = Math.cos(P.pitch);
  const dx = -Math.sin(P.yaw) * cp, dy = Math.sin(P.pitch), dz = -Math.cos(P.yaw) * cp;
  const m = findMob(P.x, P.y + 1.6, P.z, dx, dy, dz, 4.5);
  if (!m || mobKind(m.id) !== 'sheep') return toast('Boyayı bir koyuna bakarak kullan');
  const idx = t - DYE_MIN, room = G.room;
  if (room.solo || room.sim) dyeMob(m.id, idx);
  else if (G.online) G.online.sendMobHit(m.id, -(idx + 1), P.x, P.z);
  take(t);
  sfx.splash();
  toast('🎨 Koyun boyandı');
  drawHud();
}

export function placeBlock() {
  if (isDead() || uiOpen() || P.ghost) return;
  if (isCasting() && eco.sel === N.OLTA) return useRod();

  // 1. Önce masaya, fırına, sandığa, kapıya, yatağa veya şaltere tıklama kontrolü
  if (isBook(eco.sel)) {
    if (!isCreative() && (eco.inv[eco.sel] || 0) < 1) return;
    if (P.sneak) openBook(eco.sel);
    return;
  }
  if (isEgg(eco.sel) && (isCreative() || (eco.inv[eco.sel] || 0) > 0)) return useEgg(eco.sel);
  if (target) {
    const tb = get(target[0], target[1], target[2]);
    if (tb === CRAFT) return openCraft(3);
    if (tb === FURNACE) return openFurnace(target);
    if (tb === BED || tb === BEDH) return useBed(target);
    if (isDoorBlock(tb)) return toggleDoor(target);
    if (tb === CHEST) return openChest(target);
    if (tb === JUKE) return useJuke(target, eco.sel);
    if (tb === BPRINT) return useBlueprint(target);
    if (isLever(tb)) return toggleLever(target);
    if (isBoat(tb)) return rideBoat(target);
    if (isStructBlock(tb)) return openStruct(target[0], target[1], target[2], tb);
    if (isSign(tb) && !P.sneak) return editSign(target);
    if (isWoodToggle(tb) && !P.sneak) return toggleWood(target);   // 🧎 ile eğilince üstüne ya da yanına koyulur
    if (isDisp(tb) && !P.sneak) return openDisp(target);
  }

  const t = eco.sel;
  if (t === N.MESALE) return placeTorch();
  if (t === N.PISTON || t === N.YAPISKAN_PISTON || t === N.GOZLEMCI) return placePiston(t);
  if (t === N.FIRLATICI || t === N.BIRAKICI) return placeDisp(t);
  if (t === N.XP_SISESI) return throwBottle();
  if (t === N.KAR_TOPU) return throwSnowball();
  if (t === N.HARITA) return useMap();
  if (t === N.SAAT) return toast('🕐 ' + gameClock());
  if (t === N.PUSULA) return toast('🧭 İğne doğma noktanı gösterir');
  if (!isCreative() && (eco.inv[t] || 0) < 1 && t !== N.KOVA) return;

  if (t === N.TABELA_EYA) return placeSign();
  if (isStructItem(t)) return placeStructure(t);
  if (t === N.OLTA) return useRod();
  if (t === N.YAY) return shoot();
  if (t === N.RAY) return placeRail();
  if (t === N.VAGON) return useCart();
  if (t === N.CAKMAK_TASI) { if (!useFlint(target)) toast('Çakmaktaşını TNT\'ye bakarak kullan'); return; }

  if (t === N.KAPI_BASI || t === DOOR) return placeDoor();
  if (t === N.YATAK_BASI || t === N.YATAK_SONU || t === BED) return placeBed();
  if (t === N.SALTER) return placeLever();
  if (t === N.YENILEYICI) return placeRepeater();
  if (t === SHEARS) return useShears();
  if (isDisc(t)) return toast('Diski müzik kutusuna bakıp Koy ile yerleştir');

  if (isSlab(t) || t === LADDER) return placeStair(t);
  if (t === N.KEMIK_TOZU) return useBoneMeal();
  if (t === N.KAYIK) return placeBoat();

  if (isWood(t)) return placeWood(t);

  const tl = TOOLS[t];
  if (tl && tl[0] === 'hoe') return useHoe();
  if (isTool(t)) return toast('Bu bir alet: bloğa basılı tutup kır, kılıçla vur');
  if (isArmor(t)) return toast('Zırhı çantadan giy: eşyaya dokun → 🛡 Giy');
  if (feedAnimal(t)) return;
  if (t === SEEDS) {
    if (!plantCrop(t)) toast(eco.inv[t] < 1 ? 'Tohum yok.' : 'Tohum işlenmiş toprağa ekilir. Önce çapayla toprağı işle.');
    return;
  }
  if (t >= DYE_MIN && t <= DYE_MAX) return useDye(t);
  if (CROPS[t] && plantCrop(t)) return;
  if (NOPLACE.has(t)) return toast('Bu eşya yerleştirilemez');
  if (feedAnimal(t)) return;
  if (FOOD[t]) {
    if (eco.inv[t] < 1) return toast(TYPES[t].name + ' yok.');
    if (food.cur >= food.max) return toast('Karnın tok');
    take(t);
    eat(FOOD[t]);
    sfx.eat();
    drawHud();
    return toast('🍗 Yedin (+' + FOOD[t] + ')');
  }
  if (t === BUCKET) return useBucket();
  if (t === WBUCKET || t === LBUCKET) return pour(t);
  if (t === CANVAS) return useCanvas();

  if (isFlat(t) && !isPlant(t)) return toast('Bu bir eşya, blok gibi yerleştirilemez'); // ✨ Paket 22: Düz eşya koruması

  const pc = prev;
  if (!pc) return;
  if (!isCreative() && eco.inv[t] < 1) return toast(TYPES[t].name + ' yok.');
  const [x, y, z] = pc;
  if (!inBounds(x, y, z)) return toast(y >= H ? 'Yükseklik sınırı (' + H + ')' : 'Dünya sınırı');
  const old = get(x, y, z);
  if (isPlant(old) && old !== TALL && !(old >= N.LAVANTA && old <= N.AMBER) && old !== 47) return toast('Burada ekin var');
  if (isPlant(t)) {
    if (old !== 0 && old !== TALL) return;
    const g = get(x, y - 1, z);
    if (t === SAPLING && ![N.CIM, N.TOPRAK, N.KUM, N.KAR].includes(g)) return toast('Fidan çimene, toprağa, kuma ya da kara dikilir');
    if (t !== SAPLING && ![N.CIM, N.TOPRAK].includes(g)) return toast('Çiçek çimene ya da toprağa dikilir');
  }
  set(x, y, z, placeVal(t));
  if (collides(P.x, P.y, P.z)) { set(x, y, z, old); return; }
  commit(x, y, z, placeVal(t));
  if (isFalling(t)) queueFall(x, y, z);
  take(t);
  sfx.place();
  rebuild(); drawHud();
}

function attackOld() {
  const room = G.room;
  if (isDead() || uiOpen() || !room || P.ghost) return;
  const now = Date.now();
  if (now - lastAtk < 450) return;
  lastAtk = now;

  const t = eco.sel;

  const cp = Math.cos(P.pitch);
  const ex = P.x, ey = P.y + 1.6, ez = P.z;
  const dx = -Math.sin(P.yaw) * cp, dy = Math.sin(P.pitch), dz = -Math.cos(P.yaw) * cp;
  const o = G.online;
  if (o) o.swing();

  const has = isCreative() || (eco.inv[t] > 0);
  const tl = TOOLS[t];
  const isSword = !!tl && tl[0] === 'sword' && has;

  // Hasar hesabı: Kılıçsa kılıç gücü, aletse hafif bonus, boş el/bloksa net 1 hasar!
  const bonus = isSword ? tl[1] : (tl ? 1 : 0);
  const finalDmg = 1 + bonus;

  if (G.room && !G.room.solo && !G.room.sim && G.online) {
    import('./spider.js').then(m => m.sendSpiderHit && m.sendSpiderHit(dx, dy, dz, MOB_DMG + finalDmg - 1));
  }

  // 🧟 Paket 18: Çok oyunculu modda undead vuruş sinyali gönder
  if (G.room && !G.room.solo && !G.room.sim) {
    sendUndeadHit(dx, dy, dz, MOB_DMG + bonus);
  }

  if (hitUndead(dx, dy, dz, MOB_DMG + bonus)) {
    sfx.hit();
    if (isGear(t) && has) afterWear(t, isSword ? 1 : 2);
    return;
  }
  if (hitSpider(dx, dy, dz, MOB_DMG + finalDmg - 1)) {
    sfx.hit();
    if (isGear(t) && has) afterWear(t, isSword ? 1 : 2);
    return;
  }

  const m = findMob(ex, ey, ez, dx, dy, dz, 4.5);
  const p = (o && room.pvp) ? o.findPlayer(ex, ey, ez, dx, dy, dz, 4.5) : null;

  if (p && (!m || p.t <= m.t)) {
    o.hitPlayer(p.id, PVP_DMG + finalDmg - 1);
    sfx.hit();
    if (isGear(t) && has) afterWear(t, isSword ? 1 : 2);
    return toast('Vurdun!');
  }

  if (m) {
    sfx.hit();
    const dmg = MOB_DMG + finalDmg - 1;
    if (room.solo || room.sim) hurtMob(m.id, dmg, P.x, P.z);
    else if (o) o.sendMobHit(m.id, dmg, P.x, P.z);
    if (isGear(t) && has) afterWear(t, isSword ? 1 : 2);
  }
}

// ⚔️ ve F tuşu artık combat.js'teki vuruş sistemine gider
export function attack() { swing(); }
