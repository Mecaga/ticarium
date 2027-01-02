// DOSYA: js/world/textures/blockmap.js
import { N } from '../idtable.js';

// Blok yüz ve ikon PNG'lerini yükler. Her dosya ayrı THREE.Texture olarak önbelleğe alınır.
// Dosya yoksa null döner; çağıran taraf atlas dokusunu kullanır.

const BASE = 'js/world/textures/blocks/';
const cache = new Map();   // "ad/yuz" -> THREE.Texture | null (404 ise null)
const loading = new Set();
const listeners = [];

// Bir dosya yüklendiğinde (ya da yüklenemediğinde) fn(anahtar) çağrılır
export function onBlockLoad(fn) { listeners.push(fn); }

// Oyun blok numarası -> PNG klasör adı
export const PNG_NAME = {
  // Arazi & doğal bloklar
  ...(N.TOPRAK !== undefined ? { [N.TOPRAK]: 'dirt' } : {}),
  ...(N.CIMEN !== undefined ? { [N.CIMEN]: 'grass' } : {}),
  ...(N.TAS !== undefined ? { [N.TAS]: 'stone' } : {}),

  [N.ODUN]: 'oak_log', [N.YAPRAK]: 'oak_leaves', [N.TAHTA]: 'oak_planks',
  [N.HUS_ODUN]: 'birch_log', [N.HUS_YAPRAK]: 'birch_leaves',
  [N.KATMAN_KAYASI]: 'bedrock',
  [N.OBSIDIYEN]: 'obsidian', [N.SAMANLIK]: 'hay_bale', [N.REDSTONE_CEVHERI]: 'redstone_ore',
  [N.AKASYA_ODUN]: 'acacia_log', [N.AKASYA_YAPRAK]: 'acacia_leaves',
  [N.BUYUK_ORMAN_ODUN]: 'dark_oak_log', [N.BUYUK_ORMAN_YAPRAK]: 'dark_oak_leaves', [N.SEMA_BLOGU]: 'blueprint_block',
  [N.KUM]: 'sand', [N.CAKIL]: 'gravel', [N.TUGLA]: 'brick', [N.KAR]: 'snow',
  [N.KOMUR_CEVHERI]: 'coal_ore', [N.DEMIR_CEVHERI]: 'iron_ore', [N.ALTIN_CEVHERI]: 'gold_ore', [N.ELMAS_CEVHERI]: 'diamond_ore',
  [N.ALTIN_BLOK]: 'gold_block', [N.DEMIR_BLOK]: 'iron_block', [N.ELMAS_BLOK]: 'diamond_block', [N.REDSTONE_BLOK]: 'redstone_block',
  [N.SANDIK]: 'chest', [N.OCAK]: 'furnace', [N.MUZIK_KUTUSU]: 'jukebox',
  // Yün eşlemeleri
  [N.YUN]: 'wool_white', [N.SIYAH_YUN]: 'wool_black', [N.MOR_YUN]: 'wool_purple', [N.SARI_YUN]: 'wool_yellow',
  [N.KIRMIZI_YUN]: 'wool_red', [N.MAVI_YUN]: 'wool_blue', [N.TURUNCU_YUN]: 'wool_orange',
  [N.PEMBE_YUN]: 'wool_pink', [N.YESIL_YUN]: 'wool_green',
  // Yarım blok, çit, kapı, tuzak kapı ve merdiven eşlemeleri
  [N.KAR_1]: 'snow', [N.KAR_2]: 'snow', [N.KAR_3]: 'snow',
  [N.KOMUR_BLOK]: 'coal_block', [N.SPRUCE_ODUN]: 'spruce_log', [N.SPRUCE_TAHTA]: 'spruce_planks',
  [N.SPRUCE_YAPRAK]: 'spruce_leaves',
  [N.CIT_MESE]: 'oak_planks', [N.KAPI_CIT_MESE]: 'oak_planks', [N.TUZAK_MESE]: 'oak_planks', [N.KOSELI_MESE]: 'oak_planks', [N.BASAMAK_MESE]: 'oak_planks',
  [N.CIT_HUS]: 'birch_planks', [N.KAPI_CIT_HUS]: 'birch_planks', [N.TUZAK_HUS]: 'birch_planks', [N.KOSELI_HUS]: 'birch_planks', [N.BASAMAK_HUS]: 'birch_planks',
  [N.CIT_SPRUCE]: 'spruce_planks', [N.KAPI_CIT_SPRUCE]: 'spruce_planks', [N.TUZAK_SPRUCE]: 'spruce_planks', [N.KOSELI_SPRUCE]: 'spruce_planks', [N.SPRUCE_BASAMAK]: 'spruce_planks',
  [N.KOSELI_TAS]: 'stone', [N.BASAMAK_TAS]: 'stone',
  [N.TIRMANMA_MERDIVEN]: 'ladder',
  // Yapı blokları
  [N.KALE_BLOK]: 'struct_castle', [N.KOYLU_TARLA_BLOK]: 'struct_field', [N.VILLA_BLOK]: 'struct_villa',
  [N.DEV_EV_BLOK]: 'struct_bighouse', [N.DAG_KARAKOL_BLOK]: 'struct_lodge', [N.MADEN_GIRIS_BLOK]: 'struct_mine',
  [N.MALIKANE_BLOK]: 'struct_manor',
  // Redstone ve ek bloklar
  [N.PISTON]: 'piston', [N.YAPISKAN_PISTON]: 'sticky_piston', [N.PISTON_KAFA]: 'piston_head',
  [N.GOZLEMCI]: 'observer', [N.FIRLATICI]: 'dispenser', [N.BIRAKICI]: 'dropper',
  [N.SALTER]: 'lever', [N.YENILEYICI]: 'repeater',
  [N.TNT]: 'tnt', [N.HUNI]: 'hopper', [N.TABELA]: 'sign', [N.MESALE]: 'torch',
  [N.KAKTUS]: 'cactus', [N.BUZ]: 'ice', [N.CAMUR]: 'mud', [N.KIL_BLOK]: 'clay_block', [N.CALISMA_MASASI]: 'crafting_table'
};

// Blok adı -> dosyası olabilecek yüzler (ön yükleme için)
export const BLOCK_FACES = {
  dirt: ['side'],
  grass: ['top', 'bottom', 'side'],
  stone: ['side'],
  oak_log: ['top', 'side'], oak_planks: ['side'], oak_slab: ['side'], oak_leaves: ['side'],
  birch_log: ['top', 'side'], birch_planks: ['side'], birch_slab: ['side'], birch_leaves: ['side'],
  bedrock: ['side'],
  obsidian: ['side'], hay_bale: ['top', 'side'], redstone_ore: ['side'],
  acacia_log: ['top', 'side'], acacia_leaves: ['side'],
  dark_oak_log: ['top', 'side'], dark_oak_leaves: ['side'], blueprint_block: ['side'],
  spruce_log: ['top', 'side'], spruce_planks: ['side'], spruce_slab: ['side'], spruce_leaves: ['side'],
  stone_slab: ['side'],
  fence_oak: ['side'], fence_birch: ['side'], fence_spruce: ['side'],
  fence_gate_oak: ['side'], fence_gate_birch: ['side'], fence_gate_spruce: ['side'],
  trapdoor_oak: ['side'], trapdoor_birch: ['side'], trapdoor_spruce: ['side'],
  stairs_oak: ['side'], stairs_birch: ['side'], stairs_spruce: ['side'], stairs_stone: ['side'],
  ladder: ['side'],
  struct_castle: ['top', 'side', 'front'], struct_field: ['top', 'side', 'front'], struct_villa: ['top', 'side', 'front'],
  struct_bighouse: ['top', 'side', 'front'], struct_lodge: ['top', 'side', 'front'], struct_mine: ['top', 'side', 'front'],
  struct_manor: ['top', 'side', 'front'],
  sand: ['side'], gravel: ['side'], brick: ['side'], snow: ['side'],
  coal_block: ['side'], iron_block: ['side'], gold_block: ['side'], diamond_block: ['side'], redstone_block: ['side'],
  coal_ore: ['side'], iron_ore: ['side'], gold_ore: ['side'], diamond_ore: ['side'],
  chest: ['top', 'bottom', 'side', 'front'],
  furnace: ['top', 'bottom', 'side', 'front'],
  jukebox: ['top', 'bottom', 'side'],
  wool_white: ['side'], wool_orange: ['side'], wool_magenta: ['side'], wool_light_blue: ['side'],
  wool_yellow: ['side'], wool_lime: ['side'], wool_pink: ['side'], wool_gray: ['side'],
  wool_light_gray: ['side'], wool_cyan: ['side'], wool_purple: ['side'], wool_blue: ['side'],
  wool_brown: ['side'], wool_green: ['side'], wool_red: ['side'], wool_black: ['side'],
  // Redstone ve ek blok yüzleri
  piston: ['top', 'bottom', 'side', 'front'],
  sticky_piston: ['top', 'bottom', 'side', 'front'],
  piston_head: ['side'],
  observer: ['top', 'bottom', 'side', 'front'],
  dispenser: ['top', 'bottom', 'side', 'front'],
  dropper: ['top', 'bottom', 'side', 'front'],
  lever: ['side'],
  repeater: ['top', 'side'],
  tnt: ['top', 'bottom', 'side'],
  hopper: ['top', 'side'],
  sign: ['side'],
  torch: ['side'],
  cactus: ['top', 'side'],
  ice: ['side'],
  mud: ['side'],
  clay_block: ['side'],
  crafting_table: ['top', 'bottom', 'side', 'front']
};

function load(key, path) {
  if (cache.has(key)) return cache.get(key);
  if (!loading.has(key)) {
    loading.add(key);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loading.delete(key);
      const tex = new THREE.Texture(img);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      cache.set(key, tex);
      listeners.forEach(f => f(key));
    };
    img.onerror = () => {
      loading.delete(key);
      cache.set(key, null);
      listeners.forEach(f => f(key));
    };
    img.src = path;
  }
  return null;
}

export function faceTexture(block, face) {
  const have = BLOCK_FACES[block] || ['side'];
  const f = have.includes(face) ? face : 'side';
  const get = k => {
    const key = block + '/' + k;
    const v = cache.get(key);
    if (v !== undefined) return v;
    load(key, BASE + key + '.png');
    return undefined;
  };
  const v = get(f);
  if (v) return v;
  if (v === undefined) return null;                               // yükleniyor
  if (f !== 'side') { const s = get('side'); if (s) return s; }   // dosya yok: yan yüze düş
  return null;
}

// Blok ikonu (envanter). İkon dosyası yoksa yan yüze DÜŞMEZ, null döner.
export function iconTexture(block) {
  const key = block + '/icon';
  const v = cache.get(key);
  if (v !== undefined) return v;
  load(key, BASE + key + '.png');
  return null;
}

export function preloadBlocks() {
  for (const b in BLOCK_FACES) {
    for (const f of BLOCK_FACES[b]) faceTexture(b, f);
    iconTexture(b);
  }
}

// Blok olmayan eşyaların 2.5D ikon klasörleri: eşya numarası -> klasör adı
export const ICON_ITEM = {
  [N.KOMUR]: 'coal', [N.DEMIR_KULCE]: 'iron_ingot', [N.ALTIN_KULCE]: 'gold_ingot', [N.ELMAS]: 'diamond',
  [N.CUBUK]: 'stick', [N.IP]: 'string', [N.DERI]: 'leather', [N.KEMIK]: 'bone', [N.KEMIK_TOZU]: 'bone_meal',
  [N.KAGIT]: 'paper', [N.SEKER_KAMISI]: 'sugar_cane', [N.SAAT]: 'clock', [N.PUSULA]: 'compass',
  [N.HARITA]: 'map', [N.KALKAN]: 'shield', [N.XP_SISESI]: 'xp_bottle', [N.KAYIK]: 'boat',
  [N.VAGON]: 'minecart', [N.OLTA]: 'fishing_rod', [N.YAY]: 'bow', [N.OK]: 'arrow',
  [N.MAKAS]: 'shears', [N.KOVA]: 'bucket', [N.CAKMAK_TASI]: 'flint', [N.KAR_TOPU]: 'snowball',
  ...(N.KIZILTAS !== undefined ? { [N.KIZILTAS]: 'redstone' } : {}),
  ...(N.DEMIR_HOT !== undefined ? { [N.DEMIR_HOT]: 'iron_hot' } : {}),
  ...(N.ALTIN_HOT !== undefined ? { [N.ALTIN_HOT]: 'gold_hot' } : {}),
  ...(N.TUGLA_ITEM !== undefined ? { [N.TUGLA_ITEM]: 'brick_item' } : {})
};

// Tanı: hangi PNG yüklü, hangisi eksik, hangisi hâlâ yükleniyor
export function blockStatus() {
  const s = { yuklu: [], yok: [], bekliyor: [] };
  const look = key => {
    const v = cache.get(key);
    if (v === undefined) { load(key, BASE + key + '.png'); s.bekliyor.push(key); }
    else if (v) s.yuklu.push(key);
    else s.yok.push(key);
  };
  for (const b in BLOCK_FACES) {
    for (const f of BLOCK_FACES[b]) look(b + '/' + f);
    look(b + '/icon');
  }
  for (const k in ICON_ITEM) look(ICON_ITEM[k] + '/icon');
  return s;
}
