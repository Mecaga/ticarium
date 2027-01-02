// DOSYA: dokular.js
const DEFAULT_TEXTURE_PATHS = `Aletler (25 dosya) | 5 alet türü ve 5 malzeme için 2D eşya / elde model görselleri
js/world/textures/pick/wood.png
js/world/textures/pick/stone.png
js/world/textures/pick/iron.png
js/world/textures/pick/gold.png
js/world/textures/pick/diamond.png
js/world/textures/sword/wood.png
js/world/textures/sword/stone.png
js/world/textures/sword/iron.png
js/world/textures/sword/gold.png
js/world/textures/sword/diamond.png
js/world/textures/shovel/wood.png
js/world/textures/shovel/stone.png
js/world/textures/shovel/iron.png
js/world/textures/shovel/gold.png
js/world/textures/shovel/diamond.png
js/world/textures/axe/wood.png
js/world/textures/axe/stone.png
js/world/textures/axe/iron.png
js/world/textures/axe/gold.png
js/world/textures/axe/diamond.png
js/world/textures/hoe/wood.png
js/world/textures/hoe/stone.png
js/world/textures/hoe/iron.png
js/world/textures/hoe/gold.png
js/world/textures/hoe/diamond.png

Meşe Ağacı | Meşe odun, tahta, basamak ve yaprak dokuları
js/world/textures/blocks/oak_log/icon.png
js/world/textures/blocks/oak_log/side.png
js/world/textures/blocks/oak_log/top.png
js/world/textures/blocks/oak_planks/icon.png
js/world/textures/blocks/oak_planks/side.png
js/world/textures/blocks/oak_slab/icon.png
js/world/textures/blocks/oak_slab/side.png
js/world/textures/blocks/oak_leaves/icon.png
js/world/textures/blocks/oak_leaves/side.png

Huş Ağacı | Huş odun, tahta, basamak ve yaprak dokuları
js/world/textures/blocks/birch_log/icon.png
js/world/textures/blocks/birch_log/side.png
js/world/textures/blocks/birch_log/top.png
js/world/textures/blocks/birch_planks/icon.png
js/world/textures/blocks/birch_planks/side.png
js/world/textures/blocks/birch_slab/icon.png
js/world/textures/blocks/birch_slab/side.png
js/world/textures/blocks/birch_leaves/icon.png
js/world/textures/blocks/birch_leaves/side.png

Çam Ağacı | Çam odun, tahta, basamak ve yaprak dokuları
js/world/textures/blocks/spruce_log/icon.png
js/world/textures/blocks/spruce_log/side.png
js/world/textures/blocks/spruce_log/top.png
js/world/textures/blocks/spruce_planks/icon.png
js/world/textures/blocks/spruce_planks/side.png
js/world/textures/blocks/spruce_slab/icon.png
js/world/textures/blocks/spruce_slab/side.png
js/world/textures/blocks/spruce_leaves/icon.png
js/world/textures/blocks/spruce_leaves/side.png

Akasya & Büyük Orman | Yeni plan ağaç ve saman/redstone blokları
js/world/textures/blocks/acacia_log/icon.png
js/world/textures/blocks/acacia_log/top.png
js/world/textures/blocks/acacia_log/side.png
js/world/textures/blocks/acacia_leaves/icon.png
js/world/textures/blocks/acacia_leaves/side.png
js/world/textures/blocks/dark_oak_log/icon.png
js/world/textures/blocks/dark_oak_log/top.png
js/world/textures/blocks/dark_oak_log/side.png
js/world/textures/blocks/dark_oak_leaves/icon.png
js/world/textures/blocks/dark_oak_leaves/side.png
js/world/textures/blocks/hay_bale/icon.png
js/world/textures/blocks/hay_bale/top.png
js/world/textures/blocks/hay_bale/side.png
js/world/textures/blocks/redstone_ore/icon.png
js/world/textures/blocks/redstone_ore/side.png

Arazi & Doğal Bloklar | Toprak, çimen, taş, kum, çakıl, tuğla, kar, buz, çamur, kaktüs ve kil blokları
js/world/textures/blocks/dirt/icon.png
js/world/textures/blocks/dirt/side.png
js/world/textures/blocks/grass/icon.png
js/world/textures/blocks/grass/side.png
js/world/textures/blocks/grass/top.png
js/world/textures/blocks/stone/icon.png
js/world/textures/blocks/stone/side.png
js/world/textures/blocks/sand/icon.png
js/world/textures/blocks/sand/side.png
js/world/textures/blocks/gravel/icon.png
js/world/textures/blocks/gravel/side.png
js/world/textures/blocks/brick/icon.png
js/world/textures/blocks/brick/side.png
js/world/textures/blocks/snow/icon.png
js/world/textures/blocks/snow/side.png
js/world/textures/blocks/cactus/icon.png
js/world/textures/blocks/cactus/top.png
js/world/textures/blocks/cactus/side.png
js/world/textures/blocks/ice/icon.png
js/world/textures/blocks/ice/side.png
js/world/textures/blocks/mud/icon.png
js/world/textures/blocks/mud/side.png
js/world/textures/blocks/clay_block/icon.png
js/world/textures/blocks/clay_block/side.png

Maden, Cevher & Fırın Ürünleri | Maden blokları, cevherler, külçeler, elmas, kızıltaş ve kızgın metaller
js/world/textures/blocks/coal_block/icon.png
js/world/textures/blocks/coal_block/side.png
js/world/textures/blocks/iron_block/icon.png
js/world/textures/blocks/iron_block/side.png
js/world/textures/blocks/gold_block/icon.png
js/world/textures/blocks/gold_block/side.png
js/world/textures/blocks/diamond_block/icon.png
js/world/textures/blocks/diamond_block/side.png
js/world/textures/blocks/redstone_block/icon.png
js/world/textures/blocks/redstone_block/side.png
js/world/textures/blocks/coal_ore/icon.png
js/world/textures/blocks/coal_ore/side.png
js/world/textures/blocks/iron_ore/icon.png
js/world/textures/blocks/iron_ore/side.png
js/world/textures/blocks/gold_ore/icon.png
js/world/textures/blocks/gold_ore/side.png
js/world/textures/blocks/diamond_ore/icon.png
js/world/textures/blocks/diamond_ore/side.png
js/world/textures/blocks/coal/icon.png
js/world/textures/blocks/iron_ingot/icon.png
js/world/textures/blocks/gold_ingot/icon.png
js/world/textures/blocks/diamond/icon.png
js/world/textures/blocks/redstone/icon.png
js/world/textures/blocks/iron_hot/icon.png
js/world/textures/blocks/gold_hot/icon.png

Özel Yüzlü Bloklar | Sandık, fırın, çalışma masası ve müzik kutusu çok yüzlü dokuları
js/world/textures/blocks/chest/icon.png
js/world/textures/blocks/chest/top.png
js/world/textures/blocks/chest/bottom.png
js/world/textures/blocks/chest/side.png
js/world/textures/blocks/chest/front.png
js/world/textures/blocks/furnace/icon.png
js/world/textures/blocks/furnace/top.png
js/world/textures/blocks/furnace/bottom.png
js/world/textures/blocks/furnace/side.png
js/world/textures/blocks/furnace/front.png
js/world/textures/blocks/crafting_table/icon.png
js/world/textures/blocks/crafting_table/top.png
js/world/textures/blocks/crafting_table/bottom.png
js/world/textures/blocks/crafting_table/side.png
js/world/textures/blocks/crafting_table/front.png
js/world/textures/blocks/jukebox/icon.png
js/world/textures/blocks/jukebox/top.png
js/world/textures/blocks/jukebox/bottom.png
js/world/textures/blocks/jukebox/side.png

Yünler (16 Renk) | 16 renkte yün bloğu envanter ve yan yüzey dokuları
js/world/textures/blocks/wool_white/icon.png
js/world/textures/blocks/wool_white/side.png
js/world/textures/blocks/wool_orange/icon.png
js/world/textures/blocks/wool_orange/side.png
js/world/textures/blocks/wool_magenta/icon.png
js/world/textures/blocks/wool_magenta/side.png
js/world/textures/blocks/wool_light_blue/icon.png
js/world/textures/blocks/wool_light_blue/side.png
js/world/textures/blocks/wool_yellow/icon.png
js/world/textures/blocks/wool_yellow/side.png
js/world/textures/blocks/wool_lime/icon.png
js/world/textures/blocks/wool_lime/side.png
js/world/textures/blocks/wool_pink/icon.png
js/world/textures/blocks/wool_pink/side.png
js/world/textures/blocks/wool_gray/icon.png
js/world/textures/blocks/wool_gray/side.png
js/world/textures/blocks/wool_light_gray/icon.png
js/world/textures/blocks/wool_light_gray/side.png
js/world/textures/blocks/wool_cyan/icon.png
js/world/textures/blocks/wool_cyan/side.png
js/world/textures/blocks/wool_purple/icon.png
js/world/textures/blocks/wool_purple/side.png
js/world/textures/blocks/wool_blue/icon.png
js/world/textures/blocks/wool_blue/side.png
js/world/textures/blocks/wool_brown/icon.png
js/world/textures/blocks/wool_brown/side.png
js/world/textures/blocks/wool_green/icon.png
js/world/textures/blocks/wool_green/side.png
js/world/textures/blocks/wool_red/icon.png
js/world/textures/blocks/wool_red/side.png
js/world/textures/blocks/wool_black/icon.png
js/world/textures/blocks/wool_black/side.png

Redstone & Mekanik Bloklar | Piston, yapışkan piston, gözlemci, fırlatıcı, bırakıcı, huni, ray, şalter, yenileyici ve TNT
js/world/textures/blocks/piston/icon.png
js/world/textures/blocks/piston/top.png
js/world/textures/blocks/piston/bottom.png
js/world/textures/blocks/piston/side.png
js/world/textures/blocks/piston/front.png
js/world/textures/blocks/piston/button.png
js/world/textures/blocks/sticky_piston/icon.png
js/world/textures/blocks/sticky_piston/top.png
js/world/textures/blocks/sticky_piston/bottom.png
js/world/textures/blocks/sticky_piston/side.png
js/world/textures/blocks/sticky_piston/front.png
js/world/textures/blocks/sticky_piston/button.png
js/world/textures/blocks/piston_head/icon.png
js/world/textures/blocks/piston_head/side.png
js/world/textures/blocks/observer/icon.png
js/world/textures/blocks/observer/top.png
js/world/textures/blocks/observer/bottom.png
js/world/textures/blocks/observer/side.png
js/world/textures/blocks/observer/front.png
js/world/textures/blocks/observer/button.png
js/world/textures/blocks/dispenser/icon.png
js/world/textures/blocks/dispenser/top.png
js/world/textures/blocks/dispenser/bottom.png
js/world/textures/blocks/dispenser/side.png
js/world/textures/blocks/dispenser/front.png
js/world/textures/blocks/dispenser/button.png
js/world/textures/blocks/dropper/icon.png
js/world/textures/blocks/dropper/top.png
js/world/textures/blocks/dropper/bottom.png
js/world/textures/blocks/dropper/side.png
js/world/textures/blocks/dropper/front.png
js/world/textures/blocks/dropper/button.png
js/world/textures/blocks/hopper/icon.png
js/world/textures/blocks/hopper/top.png
js/world/textures/blocks/hopper/side.png
js/world/textures/blocks/rail/icon.png
js/world/textures/blocks/rail/side.png
js/world/textures/blocks/lever/icon.png
js/world/textures/blocks/lever/side.png
js/world/textures/blocks/repeater/icon.png
js/world/textures/blocks/repeater/top.png
js/world/textures/blocks/repeater/side.png
js/world/textures/blocks/tnt/icon.png
js/world/textures/blocks/tnt/top.png
js/world/textures/blocks/tnt/bottom.png
js/world/textures/blocks/tnt/side.png

Çit, Çit Kapısı, Tuzak Kapı & Merdiven | Ahşap ve taş mimari geçiş blokları (ortak PNG destekli)
js/world/textures/blocks/fence_oak/icon.png
js/world/textures/blocks/fence_oak/side.png
js/world/textures/blocks/fence_birch/icon.png
js/world/textures/blocks/fence_birch/side.png
js/world/textures/blocks/fence_spruce/icon.png
js/world/textures/blocks/fence_spruce/side.png
js/world/textures/blocks/fence_gate_oak/icon.png
js/world/textures/blocks/fence_gate_oak/side.png
js/world/textures/blocks/fence_gate_oak/front.png
js/world/textures/blocks/fence_gate_birch/icon.png
js/world/textures/blocks/fence_gate_birch/side.png
js/world/textures/blocks/fence_gate_birch/front.png
js/world/textures/blocks/fence_gate_spruce/icon.png
js/world/textures/blocks/fence_gate_spruce/side.png
js/world/textures/blocks/fence_gate_spruce/front.png
js/world/textures/blocks/trapdoor_oak/icon.png
js/world/textures/blocks/trapdoor_oak/side.png
js/world/textures/blocks/trapdoor_birch/icon.png
js/world/textures/blocks/trapdoor_birch/side.png
js/world/textures/blocks/trapdoor_spruce/icon.png
js/world/textures/blocks/trapdoor_spruce/side.png
js/world/textures/blocks/stairs_oak/icon.png
js/world/textures/blocks/stairs_oak/side.png
js/world/textures/blocks/stairs_birch/icon.png
js/world/textures/blocks/stairs_birch/side.png
js/world/textures/blocks/stairs_spruce/icon.png
js/world/textures/blocks/stairs_spruce/side.png
js/world/textures/blocks/stairs_stone/icon.png
js/world/textures/blocks/stairs_stone/side.png

Yapı & Özel Bloklar | Kapı, yatak, merdiven, tabela, meşale, şema bloğu ve hazır yapı blokları
js/world/textures/blocks/torch/icon.png
js/world/textures/blocks/torch/side.png
js/world/textures/blocks/ladder/icon.png
js/world/textures/blocks/ladder/side.png
js/world/textures/blocks/sign/icon.png
js/world/textures/blocks/sign/side.png
js/world/textures/blocks/blueprint_block/icon.png
js/world/textures/blocks/blueprint_block/side.png
js/world/textures/blocks/bed/icon.png
js/world/textures/blocks/bed/side.png
js/world/textures/blocks/door/icon.png
js/world/textures/blocks/door/side.png
js/world/textures/blocks/struct_castle/icon.png
js/world/textures/blocks/struct_castle/side.png
js/world/textures/blocks/struct_castle/front.png
js/world/textures/blocks/struct_field/icon.png
js/world/textures/blocks/struct_field/side.png
js/world/textures/blocks/struct_field/front.png
js/world/textures/blocks/struct_villa/icon.png
js/world/textures/blocks/struct_villa/side.png
js/world/textures/blocks/struct_villa/front.png
js/world/textures/blocks/struct_bighouse/icon.png
js/world/textures/blocks/struct_bighouse/side.png
js/world/textures/blocks/struct_bighouse/front.png
js/world/textures/blocks/struct_lodge/icon.png
js/world/textures/blocks/struct_lodge/side.png
js/world/textures/blocks/struct_lodge/front.png
js/world/textures/blocks/struct_mine/icon.png
js/world/textures/blocks/struct_mine/side.png
js/world/textures/blocks/struct_mine/front.png
js/world/textures/blocks/struct_manor/icon.png
js/world/textures/blocks/struct_manor/side.png
js/world/textures/blocks/struct_manor/front.png

Eşyalar, Aletler & Kaynaklar | Malzemeler, kovalar, vagon, kayık, kalkan, olta, yay, plak ve araç eşyaları
js/world/textures/blocks/stick/icon.png
js/world/textures/blocks/string/icon.png
js/world/textures/blocks/leather/icon.png
js/world/textures/blocks/bone/icon.png
js/world/textures/blocks/bone_meal/icon.png
js/world/textures/blocks/paper/icon.png
js/world/textures/blocks/clock/icon.png
js/world/textures/blocks/compass/icon.png
js/world/textures/blocks/map/icon.png
js/world/textures/blocks/rotten_flesh/icon.png
js/world/textures/blocks/flint/icon.png
js/world/textures/blocks/snowball/icon.png
js/world/textures/blocks/clay_ball/icon.png
js/world/textures/blocks/brick_item/icon.png
js/world/textures/blocks/fishing_rod/icon.png
js/world/textures/blocks/bow/icon.png
js/world/textures/blocks/arrow/icon.png
js/world/textures/blocks/shears/icon.png
js/world/textures/blocks/bucket/icon.png
js/world/textures/blocks/water_bucket/icon.png
js/world/textures/blocks/lava_bucket/icon.png
js/world/textures/blocks/milk_bucket/icon.png
js/world/textures/blocks/boat/icon.png
js/world/textures/blocks/minecart/icon.png
js/world/textures/blocks/shield/icon.png
js/world/textures/blocks/xp_bottle/icon.png
js/world/textures/blocks/encyclopedia/icon.png
js/world/textures/blocks/sign_item/icon.png
js/world/textures/blocks/disc_1/icon.png
js/world/textures/blocks/disc_2/icon.png
js/world/textures/blocks/disc_3/icon.png

Yiyecek, Tarım & Balıkçılık | Balıklar, pişmiş balıklar, ekinler, unlu mamuller, meyve ve sebzeler
js/world/textures/blocks/salmon/icon.png
js/world/textures/blocks/anchovy/icon.png
js/world/textures/blocks/pufferfish/icon.png
js/world/textures/blocks/blowfish/icon.png
js/world/textures/blocks/cooked_salmon/icon.png
js/world/textures/blocks/cooked_anchovy/icon.png
js/world/textures/blocks/cooked_blowfish/icon.png
js/world/textures/blocks/egg/icon.png
js/world/textures/blocks/wheat/icon.png
js/world/textures/blocks/wheat_seeds/icon.png
js/world/textures/blocks/bread/icon.png
js/world/textures/blocks/apple/icon.png
js/world/textures/blocks/meat/icon.png
js/world/textures/blocks/cooked_meat/icon.png
js/world/textures/blocks/potato/icon.png
js/world/textures/blocks/carrot/icon.png
js/world/textures/blocks/tomato/icon.png
js/world/textures/blocks/pepper/icon.png
js/world/textures/blocks/onion/icon.png
js/world/textures/blocks/dough/icon.png
js/world/textures/blocks/cake/icon.png

Yapı Eşyaları & Spawn Yumurtaları | Hazır yapı envanter ikonları ve yaratık yumurtaları
js/world/textures/blocks/struct_castle_item/icon.png
js/world/textures/blocks/struct_field_item/icon.png
js/world/textures/blocks/struct_villa_item/icon.png
js/world/textures/blocks/struct_bighouse_item/icon.png
js/world/textures/blocks/struct_lodge_item/icon.png
js/world/textures/blocks/struct_mine_item/icon.png
js/world/textures/blocks/struct_manor_item/icon.png
js/world/textures/blocks/egg_cow/icon.png
js/world/textures/blocks/egg_sheep/icon.png
js/world/textures/blocks/egg_chicken/icon.png
js/world/textures/blocks/egg_spider/icon.png

Zırhlar (16 Dosya) | Deri, demir, elmas ve altın zırh parçaları
js/world/textures/armor/leather_helmet.png
js/world/textures/armor/leather_chestplate.png
js/world/textures/armor/leather_leggings.png
js/world/textures/armor/leather_boots.png
js/world/textures/armor/iron_helmet.png
js/world/textures/armor/iron_chestplate.png
js/world/textures/armor/iron_leggings.png
js/world/textures/armor/iron_boots.png
js/world/textures/armor/diamond_helmet.png
js/world/textures/armor/diamond_chestplate.png
js/world/textures/armor/diamond_leggings.png
js/world/textures/armor/diamond_boots.png
js/world/textures/armor/gold_helmet.png
js/world/textures/armor/gold_chestplate.png
js/world/textures/armor/gold_leggings.png
js/world/textures/armor/gold_boots.png`;

const SHARED_FOLDER_MAP = {
  fence_oak: 'oak_planks',
  fence_gate_oak: 'oak_planks',
  trapdoor_oak: 'oak_planks',
  stairs_oak: 'oak_planks',
  oak_slab: 'oak_planks',
  fence_birch: 'birch_planks',
  fence_gate_birch: 'birch_planks',
  trapdoor_birch: 'birch_planks',
  stairs_birch: 'birch_planks',
  birch_slab: 'birch_planks',
  fence_spruce: 'spruce_planks',
  fence_gate_spruce: 'spruce_planks',
  trapdoor_spruce: 'spruce_planks',
  stairs_spruce: 'spruce_planks',
  spruce_slab: 'spruce_planks',
  stairs_stone: 'stone'
};

const $ = id => document.getElementById(id);
let entries = [];
let groupMetaMap = {};
let tex3dOpen = true;
let activeItemsOnly = false;
let currentPage = 0;
let listPage = 0;
let selectedBagItem = null;
let selectedFace = 'side';
const customUploadedImgs = new Map();
const previouslyAddedPaths = new Set();

const TR_NAMES = {
  pick: 'Kazma', sword: 'Kılıç', shovel: 'Kürek', axe: 'Balta', hoe: 'Çapa',
  wood: 'Ahşap', stone: 'Taş', iron: 'Demir', gold: 'Altın', diamond: 'Elmas',
  oak_log: 'Meşe Odun', oak_planks: 'Meşe Tahta', oak_slab: 'Meşe Basamak', oak_leaves: 'Meşe Yaprak',
  birch_log: 'Huş Odun', birch_planks: 'Huş Tahta', birch_slab: 'Huş Basamak', birch_leaves: 'Huş Yaprak',
  spruce_log: 'Çam Odun', spruce_planks: 'Çam Tahta', spruce_slab: 'Çam Basamak', spruce_leaves: 'Çam Yaprak',
  acacia_log: 'Akasya Odun', acacia_leaves: 'Akasya Yaprak',
  dark_oak_log: 'Büyük Orman Odun', dark_oak_leaves: 'Büyük Orman Yaprak',
  hay_bale: 'Saman Balyası', redstone_ore: 'Redstone Cevheri',
  dirt: 'Toprak', grass: 'Çimen', sand: 'Kum', gravel: 'Çakıl', brick: 'Tuğla', snow: 'Kar',
  coal_block: 'Kömür Bloğu', iron_block: 'Demir Blok', gold_block: 'Altın Blok',
  diamond_block: 'Elmas Blok', redstone_block: 'Kızıltaş Blok',
  coal_ore: 'Kömür Cevheri', iron_ore: 'Demir Cevheri', gold_ore: 'Altın Cevheri', diamond_ore: 'Elmas Cevheri',
  coal: 'Kömür', iron_ingot: 'Demir Külçe', gold_ingot: 'Altın Külçe', diamond: 'Elmas', redstone: 'Kızıltaş',
  iron_hot: 'Kızgın Demir', gold_hot: 'Kızgın Altın',
  chest: 'Sandık', furnace: 'Fırın', jukebox: 'Müzik Kutusu',
  wool_white: 'Beyaz Yün', wool_orange: 'Turuncu Yün', wool_magenta: 'Eflatun Yün',
  wool_light_blue: 'Açık Mavi Yün', wool_yellow: 'Sarı Yün', wool_lime: 'Limon Yeşili Yün',
  wool_pink: 'Pembe Yün', wool_gray: 'Gri Yün', wool_light_gray: 'Açık Gri Yün',
  wool_cyan: 'Camgöbeği Yün', wool_purple: 'Mor Yün', wool_blue: 'Mavi Yün',
  wool_brown: 'Kahverengi Yün', wool_green: 'Yeşil Yün', wool_red: 'Kırmızı Yün', wool_black: 'Siyah Yün',
  piston: 'Piston', sticky_piston: 'Yapışkan Piston', piston_head: 'Piston Kafası',
  observer: 'Gözlemci', dispenser: 'Fırlatıcı', dropper: 'Bırakıcı',
  cactus: 'Kaktüs', ice: 'Buz', mud: 'Çamur', torch: 'Meşale',
  fence_oak: 'Meşe Çit', fence_birch: 'Huş Çit', fence_spruce: 'Çam Çit',
  fence_gate_oak: 'Meşe Çit Kapısı', fence_gate_birch: 'Huş Çit Kapısı', fence_gate_spruce: 'Çam Çit Kapısı',
  trapdoor_oak: 'Meşe Tuzak Kapı', trapdoor_birch: 'Huş Tuzak Kapı', trapdoor_spruce: 'Çam Tuzak Kapı',
  stairs_oak: 'Meşe Merdiven', stairs_birch: 'Huş Merdiven', stairs_spruce: 'Çam Merdiven', stairs_stone: 'Taş Merdiven',
  ladder: 'Tırmanma Merdiveni', sign: 'Tabela', hopper: 'Huni',
  rail: 'Ray', lever: 'Şalter', repeater: 'Yenileyici', tnt: 'TNT',
  clay_block: 'Kil Bloğu', crafting_table: 'Çalışma Masası', blueprint_block: 'Şema Bloğu',
  bed: 'Yatak', door: 'Kapı',
  struct_castle: 'Kale Yapı Bloğu', struct_field: 'Tarla Yapı Bloğu', struct_villa: 'Villa Yapı Bloğu',
  struct_bighouse: 'Büyük Ev Yapı Bloğu', struct_lodge: 'Kulübe Yapı Bloğu', struct_mine: 'Maden Yapı Bloğu', struct_manor: 'Malikane Yapı Bloğu',
  stick: 'Çubuk', string: 'İp', leather: 'Deri', bone: 'Kemik', bone_meal: 'Kemik Tozu',
  paper: 'Kağıt', clock: 'Saat', compass: 'Pusula', map: 'Harita',
  rotten_flesh: 'Zombi Eti', flint: 'Çakmaktaşı', snowball: 'Kar Topu', clay_ball: 'Kil', brick_item: 'Pişmiş Tuğla',
  fishing_rod: 'Olta', bow: 'Yay', arrow: 'Ok', shears: 'Makas',
  bucket: 'Kova', water_bucket: 'Su Kovası', lava_bucket: 'Lav Kovası', milk_bucket: 'Süt Kovası',
  boat: 'Kayık', minecart: 'Vagon', shield: 'Kalkan', xp_bottle: 'XP Şişesi',
  encyclopedia: 'Ansiklopedi', sign_item: 'Tabela Eşyası',
  disc_1: 'Plak 1', disc_2: 'Plak 2', disc_3: 'Plak 3',
  salmon: 'Somon', anchovy: 'Hamsi', pufferfish: 'Kirpi Balığı', blowfish: 'Balon Balığı',
  cooked_salmon: 'Pişmiş Somon', cooked_anchovy: 'Pişmiş Hamsi', cooked_blowfish: 'Pişmiş Balon Balığı',
  egg: 'Yumurta', wheat: 'Buğday', wheat_seeds: 'Buğday Tohumu', bread: 'Ekmek', apple: 'Elma',
  meat: 'Çiğ Et', cooked_meat: 'Pişmiş Et', potato: 'Patates', carrot: 'Havuç',
  tomato: 'Domates', pepper: 'Biber', onion: 'Soğan', dough: 'Hamur', cake: 'Pasta',
  struct_castle_item: 'Kale Eşyası', struct_field_item: 'Tarla Eşyası', struct_villa_item: 'Villa Eşyası',
  struct_bighouse_item: 'Büyük Ev Eşyası', struct_lodge_item: 'Kulübe Eşyası', struct_mine_item: 'Maden Eşyası', struct_manor_item: 'Malikane Eşyası',
  egg_cow: 'İnek Yumurtası', egg_sheep: 'Koyun Yumurtası', egg_chicken: 'Tavuk Yumurtası', egg_spider: 'Örümcek Yumurtası',
  leather_helmet: 'Deri Kask', leather_chestplate: 'Deri Göğüslük', leather_leggings: 'Deri Pantolon', leather_boots: 'Deri Bot',
  iron_helmet: 'Demir Kask', iron_chestplate: 'Demir Göğüslük', iron_leggings: 'Demir Pantolon', iron_boots: 'Demir Bot',
  diamond_helmet: 'Elmas Kask', diamond_chestplate: 'Elmas Göğüslük', diamond_leggings: 'Elmas Pantolon', diamond_boots: 'Elmas Bot',
  gold_helmet: 'Altın Kask', gold_chestplate: 'Altın Göğüslük', gold_leggings: 'Altın Pantolon', gold_boots: 'Altın Bot'
};

const MAT_COLORS = {
  wood: '#c88a4b', stone: '#9aa5b1', iron: '#e6edf3',
  diamond: '#58e6ff', gold: '#ffd147', leather: '#b56936'
};

const SPECIFIC_COLORS = {
  wool_white: '#f3f4f6', wool_orange: '#f97316', wool_magenta: '#d946ef',
  wool_light_blue: '#38bdf8', wool_yellow: '#facc15', wool_lime: '#84cc16',
  wool_pink: '#f472b6', wool_gray: '#6b7280', wool_light_gray: '#d1d5db',
  wool_cyan: '#06b6d4', wool_purple: '#9333ea', wool_blue: '#2563eb',
  wool_brown: '#78350f', wool_green: '#16a34a', wool_red: '#dc2626',
  wool_black: '#1f2937', piston: '#9ca3af', sticky_piston: '#22c55e',
  piston_head: '#d97706', observer: '#64748b', dispenser: '#475569',
  dropper: '#52525b', coal: '#374151', coal_ore: '#4b5563',
  coal_block: '#1f2937', redstone: '#ef4444', redstone_ore: '#dc2626',
  redstone_block: '#b91c1c', apple: '#ef4444', carrot: '#f97316',
  tomato: '#dc2626', pepper: '#22c55e', onion: '#c084fc',
  wheat: '#eab308', bread: '#d97706', cake: '#fda4af',
  salmon: '#fb7185', anchovy: '#93c5fd', pufferfish: '#facc15',
  blowfish: '#fb923c', water_bucket: '#3b82f6', lava_bucket: '#f97316',
  milk_bucket: '#f8fafc', tnt: '#ef4444', cactus: '#22c55e',
  ice: '#7dd3fc', mud: '#57534e', grass: '#4ade80',
  dirt: '#92400e', sand: '#fde047', hay_bale: '#eab308',
  fence_gate_oak: '#c88a4b', fence_gate_birch: '#e2c992', fence_gate_spruce: '#7c5332'
};

function getVersionSuffix() {
  const fn = window.BLOKDIYAR_PANEL_CONFIG && window.BLOKDIYAR_PANEL_CONFIG.getVersionQuery;
  const q = typeof fn === 'function' ? fn() : '?v=162';
  return q || '';
}

function getSharedFallbackPath(itemPath, folderName, fileName) {
  const targetFolder = SHARED_FOLDER_MAP[folderName];
  if (!targetFolder || fileName === 'icon.png') return null;
  const candidateFace = fileName === 'front.png' ? 'side.png' : fileName;
  return `js/world/textures/blocks/${targetFolder}/${candidateFace}`;
}

function resolveCanvasColor(key, itemPath) {
  if (SPECIFIC_COLORS[key]) return SPECIFIC_COLORS[key];
  for (const [k, col] of Object.entries(SPECIFIC_COLORS)) {
    if (key.startsWith(k + '_')) return col;
  }
  for (const [m, col] of Object.entries(MAT_COLORS)) {
    if (key.includes(m) || itemPath.includes('/' + m + '.png')) return col;
  }
  return '#60a5fa';
}

function buildOldCanvasDataUrl(item) {
  const gridSize = (item.imgEl && item.imgEl.naturalWidth > 0 && item.imgEl.naturalWidth === item.imgEl.naturalHeight)
    ? Math.min(64, Math.max(16, item.imgEl.naturalWidth))
    : 64;
  const c = document.createElement('canvas');
  c.width = gridSize; c.height = gridSize;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0f1622';
  ctx.fillRect(0, 0, gridSize, gridSize);
  const scale = gridSize / 16;
  const px = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(gx * scale), Math.floor(gy * scale), Math.max(1, Math.round(gw * scale)), Math.max(1, Math.round(gh * scale)));
  };
  const key = (item.folderName || item.fileName.replace(/\.png$/i, '')).toLowerCase();
  const mainCol = resolveCanvasColor(key, item.path);
  px(3, 3, 10, 10, mainCol);
  return { url: c.toDataURL('image/png'), size: gridSize };
}

function describeFile(cleanPath, folderName, fileName) {
  if (cleanPath.includes('/textures/pick/') || cleanPath.includes('/textures/sword/') ||
      cleanPath.includes('/textures/shovel/') || cleanPath.includes('/textures/axe/') ||
      cleanPath.includes('/textures/hoe/')) {
    const parts = cleanPath.split('/');
    const toolKey = parts[parts.length - 2];
    const matKey = fileName.replace(/\.png$/i, '');
    return { title: `${TR_NAMES[matKey] || matKey} ${TR_NAMES[toolKey] || toolKey}`, role: '2D Alet & Kalınlıklı Model' };
  }
  if (cleanPath.includes('/textures/armor/')) {
    const key = fileName.replace(/\.png$/i, '');
    return { title: TR_NAMES[key] || key, role: 'Zırh Görseli (armor)' };
  }
  const trObj = TR_NAMES[folderName] || folderName;
  const roleMap = {
    'icon.png': '2.5D Envanter İkonu',
    'side.png': '3D Yan / Çevre Yüzey',
    'top.png': '3D Üst Yüzey',
    'bottom.png': '3D Alt Yüzey',
    'front.png': '3D Ön Yüzey',
    'button.png': 'Buton / Şalter Yüzeyi'
  };
  return { title: `${trObj} — ${fileName}`, role: roleMap[fileName] || 'Doku Görseli' };
}

function groupThemeClass(groupName) {
  const g = groupName.toLowerCase();
  if (g.includes('alet')) return 'g-tools';
  if (g.includes('meşe')) return 'g-oak';
  if (g.includes('huş')) return 'g-birch';
  if (g.includes('çam')) return 'g-spruce';
  if (g.includes('akasya') || g.includes('arazi') || g.includes('maden')) return 'g-ore';
  if (g.includes('özel yüzlü')) return 'g-util';
  if (g.includes('yün')) return 'g-wool';
  if (g.includes('redstone')) return 'g-redstone';
  if (g.includes('çit') || g.includes('merdiven')) return 'g-newblk';
  if (g.includes('zırh')) return 'g-armor';
  return 'g-other';
}

function parseLines(raw) {
  const lines = raw.split(/\r?\n/);
  let currentGroup = 'Diğer Dokular';
  const out = [];
  groupMetaMap = {};
  for (const line of lines) {
    const s = line.trim();
    if (!s) continue;
    if (!s.includes('/') && !s.includes('.')) {
      const [gTitle, gDesc] = s.split('|').map(x => x.trim());
      currentGroup = gTitle || 'Diğer Dokular';
      groupMetaMap[currentGroup] = gDesc || 'Özel doku grubu';
      continue;
    }
    const cleanPath = s.replace(/^\/+/, '');
    const parts = cleanPath.split('/');
    const fileName = parts.pop() || cleanPath;
    const folderName = parts[parts.length - 1] || '';
    const info = describeFile(cleanPath, folderName, fileName);
    if (!groupMetaMap[currentGroup]) groupMetaMap[currentGroup] = 'Özel doku grubu';
    out.push({
      group: currentGroup, folderName, title: info.title, role: info.role,
      fileName, path: cleanPath,
      sharedPath: getSharedFallbackPath(cleanPath, folderName, fileName),
      exists: false, shared: false, imgEl: null
    });
  }
  return out;
}

function getGroupCounts(groupName) {
  const items = entries.filter(e => e.group === groupName);
  const ok = items.filter(e => e.exists || e.shared).length;
  return { ok, total: items.length };
}

function populateCategorySelect() {
  const sel = $('catSelect');
  const prev = sel.value;
  const groups = [...new Set(entries.map(e => e.group))];
  const totalOk = entries.filter(e => e.exists || e.shared).length;
  sel.innerHTML = `<option value="ALL">Tüm Kategoriler (${totalOk}/${entries.length})</option>`;
  for (const g of groups) {
    const { ok, total } = getGroupCounts(g);
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = `${g} (${ok}/${total})`;
    sel.appendChild(opt);
  }
  if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
}

function populateFaceBlockSelect() {
  const sel = $('faceBlockSelect');
  if (!sel) return;
  const prev = sel.value;
  const blockFolders = [...new Set(entries.filter(e => e.path.includes('/textures/blocks/') && e.folderName).map(e => e.folderName))];
  sel.innerHTML = '';
  for (const folder of blockFolders) {
    const opt = document.createElement('option');
    opt.value = folder;
    opt.textContent = `${TR_NAMES[folder] || folder} (${folder})`;
    sel.appendChild(opt);
  }
  if (prev && blockFolders.includes(prev)) sel.value = prev;
  else if (blockFolders.includes('piston')) sel.value = 'piston';
}

function getSelectedFaceTarget() {
  const folder = ($('faceBlockSelect') && $('faceBlockSelect').value) || 'piston';
  const fileName = `${selectedFace}.png`;
  const path = `js/world/textures/blocks/${folder}/${fileName}`;
  const customImg = customUploadedImgs.get(path) || null;
  const matched = entries.find(e => e.path === path);
  const activeImg = customImg || (matched && (matched.exists || matched.shared) ? matched.imgEl : null);
  const exists = Boolean(activeImg);
  return { folder, face: selectedFace, fileName, path, activeImg, exists, isCustom: Boolean(customImg) };
}

function renderFaceQuickResult() {
  const strip = $('faceResultStrip');
  if (!strip) return;
  const info = getSelectedFaceTarget();
  const thumbHtml = info.exists && info.activeImg ? `<img src="${info.activeImg.src}" alt="${info.folder} ${info.fileName}" />` : `<span>✕</span>`;
  const statusText = info.isCustom ? 'EKLİ (Özel)' : (info.exists ? 'EKLİ' : 'EKSİK');
  strip.innerHTML = `
    <div class="drawer-preview">
      <div class="drawer-thumb">${thumbHtml}</div>
      <div class="drawer-meta">
        <div><b>${TR_NAMES[info.folder] || info.folder}</b> • <b>${info.face}</b> → <code>${info.fileName}</code></div>
        <div class="drawer-path">${info.path}</div>
      </div>
    </div>
    <span class="badge ${info.exists ? 'ok' : 'miss'}">${statusText}</span>
  `;
}

function checkSinglePath(path) {
  return new Promise(resolve => {
    if (customUploadedImgs.has(path)) {
      resolve({ ok: true, img: customUploadedImgs.get(path) });
      return;
    }
    const img = new Image();
    img.onload = () => resolve({ ok: img.naturalWidth > 0, img });
    img.onerror = () => resolve({ ok: false, img: null });
    img.src = path + getVersionSuffix();
  });
}

async function checkItem(item) {
  const direct = await checkSinglePath(item.path);
  if (direct.ok) return { exists: true, shared: false, img: direct.img };
  if (item.sharedPath) {
    const fallback = await checkSinglePath(item.sharedPath);
    if (fallback.ok) return { exists: false, shared: true, img: fallback.img };
  }
  return { exists: false, shared: false, img: null };
}

function updateDoneCounterButton() {
  const doneCount = entries.filter(e => e.exists).length;
  if ($('doneBtnCount')) $('doneBtnCount').textContent = doneCount;
}

function isActiveIconItem(e) {
  return (e.exists || e.shared) && (
    e.fileName === 'icon.png' ||
    e.path.includes('/textures/pick/') ||
    e.path.includes('/textures/sword/') ||
    e.path.includes('/textures/shovel/') ||
    e.path.includes('/textures/axe/') ||
    e.path.includes('/textures/hoe/') ||
    e.path.includes('/textures/armor/')
  );
}

function renderEnvBag() {
  const bagGrid = $('bagGrid');
  if (!bagGrid) return;
  bagGrid.innerHTML = '';
  const bagItems = entries.filter(isActiveIconItem);
  if ($('bagCount')) $('bagCount').textContent = `${bagItems.length} eşya`;
  if (!bagItems.length) {
    bagGrid.innerHTML = '<div class="sub">Çantada gösterilecek ekli ikon bulunamadı.</div>';
    return;
  }
  if (!selectedBagItem || !bagItems.includes(selectedBagItem)) selectedBagItem = bagItems[0];
  for (const item of bagItems) {
    const slot = document.createElement('div');
    slot.className = 'bag-slot' + (selectedBagItem === item ? ' selected' : '');
    const img = document.createElement('img');
    img.src = item.imgEl.src;
    img.alt = item.title;
    const lbl = document.createElement('div');
    lbl.className = 'bag-label';
    lbl.textContent = TR_NAMES[item.folderName] || item.title;
    slot.append(img, lbl);
    slot.addEventListener('click', () => {
      selectedBagItem = item;
      renderEnvBag();
      if ($('bookItemTitle')) {
        const oldData = buildOldCanvasDataUrl(item);
        $('bookItemTitle').textContent = `Kitap — ${item.title}`;
        $('bookOldImg').src = oldData.url;
        $('bookNewImg').src = item.imgEl.src;
        $('bookNewPath').textContent = item.shared ? `${item.path} (Ortak: ${item.sharedPath})` : item.path;
        $('bookStatusBadge').textContent = item.exists ? 'EKLİ' : 'ORTAK';
        $('bookStatusBadge').className = `badge ${item.exists ? 'ok' : 'shared'}`;
        $('modalBook').classList.add('open');
      }
    });
    bagGrid.appendChild(slot);
  }
}

function render3dBlockTextures() {
  const grid = $('tex3dGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const blockMap = new Map();
  for (const e of entries) {
    if ((!e.exists && !e.shared) || !e.path.includes('/textures/blocks/')) continue;
    if (!['side.png', 'top.png', 'bottom.png', 'front.png', 'button.png'].includes(e.fileName)) continue;
    if (!blockMap.has(e.folderName)) {
      blockMap.set(e.folderName, { folder: e.folderName, name: TR_NAMES[e.folderName] || e.folderName, faces: {} });
    }
    blockMap.get(e.folderName).faces[e.fileName] = e.imgEl;
  }
  const blocks = [...blockMap.values()];
  if ($('tex3dCount')) $('tex3dCount').textContent = `${blocks.length} blok`;
  for (const b of blocks) {
    const card = document.createElement('div');
    card.className = 'cube-card';
    const canvas = document.createElement('canvas');
    canvas.width = 96; canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const faceImg = b.faces['side.png'] || b.faces['top.png'] || Object.values(b.faces)[0];
    if (faceImg) ctx.drawImage(faceImg, 0, 0, 96, 96);
    const cname = document.createElement('div');
    cname.className = 'cube-name';
    cname.textContent = b.name;
    card.append(canvas, cname);
    grid.appendChild(card);
  }
}

function getFilteredEntries() {
  const q = ($('q')?.value || '').trim().toLowerCase();
  const cat = $('catSelect')?.value || 'ALL';
  const filter = $('filter')?.value || 'all';
  return entries.filter(e => {
    if (activeItemsOnly && !isActiveIconItem(e)) return false;
    if (cat !== 'ALL' && e.group !== cat) return false;
    const isIcon = e.fileName === 'icon.png';
    if (filter === 'shared' && !e.shared) return false;
    if (filter === 'icons' && !isIcon) return false;
    if (filter === 'icons_miss' && (!isIcon || e.exists || e.shared)) return false;
    if (filter === 'ok' && !e.exists) return false;
    if (filter === 'miss' && (e.exists || e.shared)) return false;
    if (!q) return true;
    return e.title.toLowerCase().includes(q) || e.role.toLowerCase().includes(q) || e.path.toLowerCase().includes(q) || e.group.toLowerCase().includes(q);
  });
}

function render() {
  const okCount = entries.filter(e => e.exists).length;
  const sharedCount = entries.filter(e => !e.exists && e.shared).length;
  const missCount = entries.length - okCount - sharedCount;
  if ($('sTotal')) $('sTotal').textContent = entries.length;
  if ($('sOk')) $('sOk').textContent = okCount;
  if ($('sShared')) $('sShared').textContent = sharedCount;
  if ($('sMiss')) $('sMiss').textContent = missCount;

  const filtered = getFilteredEntries();
  const groupOrder = [...new Set(filtered.map(e => e.group))];
  const totalPages = Math.max(1, groupOrder.length);
  if (currentPage >= totalPages) currentPage = totalPages - 1;
  if (currentPage < 0) currentPage = 0;

  const activeGroup = groupOrder[currentPage] || '';
  const pageItems = activeGroup ? filtered.filter(e => e.group === activeGroup) : [];
  if ($('pageInfo')) $('pageInfo').textContent = `Sayfa ${currentPage + 1} / ${totalPages}${activeGroup ? ' — ' + activeGroup : ''}`;
  if ($('prevPageBtn')) $('prevPageBtn').disabled = currentPage <= 0;
  if ($('nextPageBtn')) $('nextPageBtn').disabled = currentPage >= totalPages - 1;

  const grid = $('grid');
  if (!grid) return;
  grid.innerHTML = '';
  if (!pageItems.length) {
    grid.innerHTML = '<div class="sub">Bu filtrede gösterilecek öğe bulunamadı.</div>';
    return;
  }

  for (const item of pageItems) {
    const stateCls = item.exists ? 'ok' : (item.shared ? 'shared' : 'miss');
    const stateText = item.exists ? 'EKLİ' : (item.shared ? 'ORTAK' : 'EKSİK');
    const card = document.createElement('div');
    card.className = `item ${stateCls}`;

    const badge = document.createElement('span');
    badge.className = `badge ${stateCls}`;
    badge.textContent = stateText;

    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    if ((item.exists || item.shared) && item.imgEl) thumb.appendChild(item.imgEl.cloneNode());
    else thumb.textContent = '✕';

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = item.title;

    const path = document.createElement('div');
    path.className = 'path';
    path.textContent = item.shared ? `${item.path} (← ${item.sharedPath})` : item.path;

    card.append(badge, thumb, title, path);
    grid.appendChild(card);
  }
}

async function scanAll() {
  entries = parseLines($('pathList').value);
  populateCategorySelect();
  populateFaceBlockSelect();
  renderFaceQuickResult();

  await Promise.all(entries.map(async item => {
    const res = await checkItem(item);
    item.exists = res.exists;
    item.shared = res.shared;
    item.imgEl = res.img;
  }));

  for (const item of entries) {
    if (item.exists) previouslyAddedPaths.add(item.path);
  }

  populateCategorySelect();
  populateFaceBlockSelect();
  renderFaceQuickResult();
  updateDoneCounterButton();
  render();
  renderEnvBag();
  if (tex3dOpen) render3dBlockTextures();
}

$('pathList').value = DEFAULT_TEXTURE_PATHS;
$('prevPageBtn')?.addEventListener('click', () => { if (currentPage > 0) { currentPage--; render(); } });
$('nextPageBtn')?.addEventListener('click', () => { currentPage++; render(); });
$('tex3dBtn')?.addEventListener('click', () => {
  tex3dOpen = !tex3dOpen;
  $('tex3dPanel')?.classList.toggle('open', tex3dOpen);
  if (tex3dOpen) render3dBlockTextures();
});
$('q')?.addEventListener('input', () => { currentPage = 0; render(); });
$('catSelect')?.addEventListener('change', () => { currentPage = 0; render(); });
$('filter')?.addEventListener('change', () => { currentPage = 0; render(); });
$('verInput')?.addEventListener('change', scanAll);
$('scanBtn')?.addEventListener('click', scanAll);
$('applyBtn')?.addEventListener('click', scanAll);

scanAll();
