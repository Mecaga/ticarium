// js/game/library.js
import { N, EMEKLI } from '../world/idtable.js';
import { TYPES, CATS } from '../world/world.js';
import { FACE_TILES, tileOf, addFlat, isFlat } from '../world/textures.js';
import { eco } from './economy.js';
import { RECIPES, LOG, WOOLANY, PLANK } from './recipes.js';
import { iconHTML } from '../ui/ui.js';
import * as FURN from '../ui/furnace.js';
import * as CONTENT from './content.js';
import * as ARM from './armor.js';
import * as GEAR from './gear.js';

/* ===== 1) Tek kitap: Ansiklopedi ===== */
const ANS = N.ANSIKLOPEDI;
TYPES[ANS] = { name: 'Ansiklopedi', color: 0x7846a0, base: 40 };
eco.inv[ANS] = eco.inv[ANS] || 0; eco.raw[ANS] = 40; eco.trend[ANS] = 0;
FACE_TILES[ANS] = [tileOf('book5'), tileOf('book5'), tileOf('book5')];
addFlat(ANS);
if (!CATS[4][1].includes(ANS)) CATS[4][1].push(ANS);
RECIPES.push({ out: [ANS, 1], shapeless: [N.TOPRAK] });   // tarif: ızgaraya tek toprak
export const isBook = t => t === ANS;

/* ===== 2) Veri yardımcıları ===== */
const SET = (...k) => new Set(k.map(n => N[n]).filter(v => v !== undefined));
const KEY_OF = {};
for (const k in N) KEY_OF[N[k]] = k;
const RAW_EAT = {   // actions.js FOOD değerlerinin kopyası (FOOD dışa açık değil)
  [N.ET]: 6, [N.ELMA]: 4, [N.EKMEK]: 5, [N.PISMIS_ET]: 10, [N.PATATES]: 3, [N.HAVUC]: 4,
  [N.DOMATES]: 3, [N.BIBER]: 2, [N.SOGAN]: 2, [N.CIGKOFTE]: 14
};
const eatVal = id => (CONTENT.FOODX || {})[id] || RAW_EAT[id] || 0;
const armor = () => ARM.ARMOR || {};
const maxdur = () => GEAR.MAXDUR || {};
const smelt = () => FURN.SMELT || {};
const FUEL = FURN.FUEL || { [N.KOMUR]: 8, [N.TAHTA]: 1.5, [N.ODUN]: 1.5, [N.HUS_ODUN]: 1.5, [N.CUBUK]: 0.5 };
const SLOT = { head: 'Miğfer', chest: 'Gövde', legs: 'Pantolon', feet: 'Bot' };
const nm = id => (TYPES[id] ? TYPES[id].name : 'Eşya ' + id);
const lc = s => String(s).toLocaleLowerCase('tr');
const byName = (a, b) => nm(a).localeCompare(nm(b), 'tr');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Otomatik sınıflandırma yardımcıları (SET yerine ad/kategori tabanlı)
const K = id => KEY_OF[id] || '';
const has = (id, ...parts) => parts.some(p => K(id).includes(p));
const YUMURTA = id => has(id, 'YUMURTASI') && id !== N.YUMURTA;
const REDS = id => has(id, 'PISTON', 'GOZLEMCI', 'FIRLATICI', 'BIRAKICI', 'SALTER', 'YENILEYICI', 'REDSTONE', 'HUNI', 'TNT', 'RAY', 'VAGON', 'KAYIK');
const NAVI = id => has(id, 'SAAT', 'PUSULA', 'HARITA', 'KAGIT', 'SEKER_KAMISI');
const DOGA = id => has(id, 'KAKTUS', 'BUZ', 'CAMUR', 'MESALE', 'KAR_TOPU', 'XP_SISESI');

// Eşyaya özel kullanım notları (anahtar: idtable adı)
const NOTE = {
  ANSIKLOPEDI: "Elinde tut, 🧎 ile eğil ve Koy'a bas. Eğilmeden açılmaz.",
  KAPI_BASI: 'İki blok yüksek. Kapıya bakıp Koy ile açılır ya da kapanır.',
  YATAK_BASI: 'İki blok uzunluğunda. Geceleyin yatağa bakıp Koy ile yatarsın.',
  SANDIK: 'Koy ile yere konur. İçindeki eşyalar herkese aynı görünür.',
  OCAK: 'Koy ile açılır. Pişirilecek eşyayı ve yakıtı koy.',
  KOVA: "Suya ya da lava bakıp Koy ile doldurursun. Boş kovayla ineğe bakıp Koy'a basıp 1,5 sn beklersen süt alırsın.",
  OLTA: 'Suya bakıp Koy ile atılır. Balık ısırınca yine Koy ile toplarsın.',
  YAY: 'Seçiliyken Koy ile ok atar. Her atışta bir ok harcanır.',
  CAKMAK_TASI: "TNT'ye bakıp Koy ile yakarsın. 3 saniye sonra patlar.",
  TNT: "Çakmaktaşı ile yakılır. Patlayınca yanındaki TNT'leri de tetikler.",
  RAY: 'Baktığın yöne göre konur. Üstüne vagon konabilir.',
  VAGON: 'Rayın üstüne koy, vagona bakıp Koy ile bin. İleri tuşu ilerletir.',
  KAYIK: 'Suya bakıp Koy ile koyarsın. Binince bakış yönüne süzülür.',
  TIRMANMA_MERDIVEN: 'Bir duvara bakarak koy. İleri tuşuyla tırmanırsın.',
  SALTER: 'Koy ile açılıp kapanır. Yakındaki kapıları da açar ya da kapatır.',
  HUNI: 'Üstündeki sandıktan eşya alır, altındaki sandığa aktarır.',
  PISTON: 'Güç gelince önündeki en fazla 5 bloğu iter. Ön yüzünden güç almaz.',
  YAPISKAN_PISTON: 'Piston gibi iter, çekilirken öndeki bloğu geri çeker.',
  GOZLEMCI: 'Önündeki blok değişince kısa süre güç verir.',
  FIRLATICI: 'Güç gelince içindekini önüne atar. İçeriği panelden doldurulur.',
  BIRAKICI: 'Güç gelince içindeki bir eşyayı önüne bırakır.',
  REDSTONE_BLOK: 'Yalnız bitişik bloklara güç verir.',
  MESALE: 'Çevresini aydınlatır, elde de yanar.',
  KALKAN: 'İkinci ele koy, 🧎 ile eğilince gelen hasarı yarıya indirir.',
  XP_SISESI: 'Fırlat: çarpınca XP verir. Tarif: cam + elmas.',
  SAAT: 'Gün saatini gösterir.',
  PUSULA: 'İğne doğma noktasını (yatak) gösterir.',
  HARITA: 'Bulunduğun bölgenin üstten görünümünü açar.',
  KAGIT: 'Şeker kamışından yapılır (3 kamış = 3 kağıt).',
  KURT_YUMURTASI: 'Kurt çağırır. Kemikle evcilleşir.',
  KEDI_YUMURTASI: 'Kedi çağırır. Çiğ balıkla evcilleşir.',
  ZOMBI_YUMURTASI: 'Zombi çağırır.',
  ISKELET_YUMURTASI: 'İskelet çağırır.',
  ORUMCEK_YUMURTASI: 'Örümcek çağırır.',
  KAKTUS: 'Çölde yetişir.',
  BUZ: 'Üstünde yürürken hızlanırsın.',
  CAMUR: 'Bataklık zemini.',
  TABELA: 'Duvara konur, Koy ile yazı yazılır.',
  TUVAL: 'Çizim yapılır. 2×2…5×5 birleşince büyük resim olur, 🔒 ile kilitlenir.'
};

// Dünya görünüm blokları ve yapı blokları listelenmez (yerine eşyaları listelenir)
const HIDE = new Set([
  ...SET('KAR_1', 'KAR_2', 'KAR_3', 'YATAK_SONU', 'KAYIK_BLOK', 'KALE_BLOK', 'KOYLU_TARLA_BLOK', 'VILLA_BLOK',
    'DEV_EV_BLOK', 'DAG_KARAKOL_BLOK', 'MADEN_GIRIS_BLOK', 'MALIKANE_BLOK', 'PISTON_KAFA'),
  75, 76, 78, 156, 157, 158, 159, 162, 163, 167, 168, 169
]);
const shown = () => Object.keys(TYPES).map(Number).filter(id => TYPES[id] && !HIDE.has(id));

/* ===== 3) Bölümler (eşya -> bölüm) ===== */
const YAPI = SET('CIM', 'TOPRAK', 'TAS', 'KUM', 'CAKIL', 'KAR', 'CAM', 'TUGLA', 'KIL_BLOK', 'OBSIDIYEN', 'ODUN', 'YAPRAK',
  'HUS_ODUN', 'HUS_YAPRAK', 'AKASYA_ODUN', 'AKASYA_YAPRAK', 'BUYUK_ORMAN_ODUN', 'BUYUK_ORMAN_YAPRAK', 'SPRUCE_ODUN',
  'SPRUCE_YAPRAK', 'TAHTA', 'SPRUCE_TAHTA', 'BASAMAK_MESE', 'BASAMAK_HUS', 'BASAMAK_TAS', 'SPRUCE_BASAMAK', 'KOSELI_MESE',
  'KOSELI_HUS', 'KOSELI_SPRUCE', 'KOSELI_TAS', 'CIT_MESE', 'CIT_HUS', 'CIT_SPRUCE', 'KAPI_CIT_MESE', 'KAPI_CIT_HUS',
  'KAPI_CIT_SPRUCE', 'TUZAK_MESE', 'TUZAK_HUS', 'TUZAK_SPRUCE', 'KAPI_BASI', 'YATAK_BASI', 'CALISMA_MASASI', 'SANDIK',
  'SAMANLIK', 'ALTIN_BLOK', 'DEMIR_BLOK', 'ELMAS_BLOK', 'KOMUR_BLOK', 'KOMUR_CEVHERI', 'DEMIR_CEVHERI', 'ALTIN_CEVHERI',
  'ELMAS_CEVHERI', 'REDSTONE_CEVHERI', 'TABELA', 'TABELA_EYA',
  'PISTON_KAFA', 'KAKTUS', 'BUZ', 'CAMUR', 'MESALE');
const SEMA = SET('KALE_EYA', 'KOYLU_TARLA_EYA', 'VILLA_EYA', 'DEV_EV_EYA', 'DAG_KARAKOL_EYA', 'MADEN_GIRIS_EYA',
  'MALIKANE_EYA', 'SEMA_BLOGU');
const MEK = SET('SALTER', 'REDSTONE_BLOK', 'YENILEYICI', 'HUNI', 'TNT', 'RAY', 'VAGON', 'KAYIK', 'TIRMANMA_MERDIVEN',
  'PISTON', 'YAPISKAN_PISTON', 'GOZLEMCI', 'FIRLATICI', 'BIRAKICI');
const TARIM = SET('FIDAN', 'LAVANTA', 'PAPATYA', 'GELINCIK', 'MAVI_GELINCIK', 'TURUNCU_LALE', 'PEMBE_LALE', 'BEYAZ_LALE',
  'AMBER', 'BUGDAY_TOHUMU', 'BUGDAY', 'KEMIK_TOZU', 'INEK_YUMURTASI', 'KOYUN_YUMURTASI', 'TAVUK_YUMURTASI', 'ORUMCEK_YUMURTASI');
const FIRIN = SET('OCAK', 'KOMUR', 'DEMIR_KULCE', 'ALTIN_KULCE', 'PISMIS_TUGLA');
const BOYA = SET('MOR_BOYA', 'SARI_BOYA', 'KIRMIZI_BOYA', 'MAVI_BOYA', 'TURUNCU_BOYA', 'PEMBE_BOYA', 'YESIL_BOYA',
  'SIYAH_BOYA', 'YUN', 'MOR_YUN', 'SARI_YUN', 'KIRMIZI_YUN', 'MAVI_YUN', 'TURUNCU_YUN', 'PEMBE_YUN', 'YESIL_YUN',
  'SIYAH_YUN', 'MUZIK_KUTUSU', 'DISK_1', 'DISK_2', 'DISK_3', 'TUVAL');
const MALZ = SET('CUBUK', 'IP', 'DERI', 'KEMIK', 'KIL', 'HAMUR', 'SUT_KOVASI', 'YUMURTA', 'ELMAS', 'KAR_TOPU', 'ANSIKLOPEDI',
  'KAGIT', 'SEKER_KAMISI', 'XP_SISESI', 'SAAT', 'PUSULA', 'HARITA', 'KALKAN');
const ALET_X = SET('OK', 'KOVA', 'SU_KOVASI', 'LAV_KOVASI', 'KALKAN');
const YIYECEK_X = SET('KIRPI_BALIGI');

const BOLUM = [
  { key: 'yapi', tab: '🧱 Yapı', title: '🧱 Yapı ve Bloklar', has: id => YAPI.has(id) || has(id, 'KOSELI', 'CIT_', 'TUZAK', 'TABELA', 'KAKTUS'),
    use: 'Çoğu koyularak yere konur. Kırılınca kendisi ya da bir eşya düşer.' },
  { key: 'sema', tab: '🏠 Şemalar', title: '🏠 Yapı Şemaları', has: id => SEMA.has(id),
    use: 'Yere konunca blok olur. Bloğa bakıp Koy ile malzeme verirsin, Kur ile dikilir.' },
  { key: 'mek', tab: '⚙️ Mekanizma', title: '⚙️ Mekanizma ve Ulaşım', has: id => MEK.has(id) || REDS(id),
    use: 'Şalter, huni, ray, vagon, kayık, TNT ve merdiven gibi parçalar.' },
  { key: 'yiyecek', tab: '🍎 Yiyecek', title: '🍎 Yiyecek', has: id => eatVal(id) > 0 || YIYECEK_X.has(id),
    use: 'Elinde tutup Koy ile yersin. Sayılar açlık puanıdır.' },
  { key: 'tarim', tab: '🌾 Tarım', title: '🌾 Tarım ve Doğa', has: id => TARIM.has(id) || YUMURTA(id),
    use: 'Tohumu tarlaya ekersin. Mob yumurtaları yere konunca hayvan çıkarır.' },
  { key: 'firin', tab: '🔥 Fırın', title: '🔥 Fırın ve Yakıt', has: id => FIRIN.has(id),
    use: 'Ocağa eşyayı ve yakıtı koyarsın. Her eşya 3 saniyede pişer.' },
  { key: 'alet', tab: '⚔️ Alet', title: '⚔️ Alet ve Silah', has: id => !armor()[id] && (!!maxdur()[id] || ALET_X.has(id)),
    use: 'Kullandıkça dayanıklılığı azalır, bitince kırılır.' },
  { key: 'zirh', tab: '🛡️ Zırh', title: '🛡️ Zırh ve Savunma', has: id => !!armor()[id],
    use: 'Giyilen zırh hasarı azaltır. Koruma değeri büyüdükçe az hasar alırsın.' },
  { key: 'boya', tab: '🎨 Boya', title: '🎨 Boya ve Süs', has: id => BOYA.has(id),
    use: 'Boyalar, yünler, müzik kutusu ve diskler.' },
  { key: 'malz', tab: '🧪 Malzeme', title: '🧪 Malzeme ve Ara Ürünler', has: id => MALZ.has(id) || NAVI(id) || DOGA(id),
    use: 'Tariflerde kullanılan ara malzemeler ve ansiklopedinin kendisi.' },
  { key: 'yarat', tab: '🐾 Yaratık', title: '🐾 Yaratıklar', has: () => false,
    use: 'Dünyadaki canlılar ve nasıl etkileşilir.' },
  { key: 'diger', tab: '📦 Diğer', title: '📦 Sınıflanmamış', has: () => true,
    use: 'Yukarıdaki bölümlere girmeyen eşyalar. Bu bölüm boş olmalı.' }
];

function buckets() {
  const b = {};
  BOLUM.forEach(c => { b[c.key] = []; });
  for (const id of shown()) b[BOLUM.find(c => c.has(id)).key].push(id);
  for (const k in b) b[k].sort(byName);
  return b;
}

/* ===== 4) Tarif ve kart çizimi ===== */
const recipesOf = id => RECIPES.filter(r => r.out && r.out[0] === id);
const tokHit = (t, id) => t === id ||
  (t === LOG && (id === N.ODUN || id === N.HUS_ODUN || id === N.AKASYA_ODUN || id === N.BUYUK_ORMAN_ODUN)) ||
  (t === PLANK && (id === N.TAHTA || id === N.SPRUCE_TAHTA)) ||
  (t === WOOLANY && (id === N.YUN || (id >= N.MOR_YUN && id <= N.SIYAH_YUN)));
const usesOf = id => {
  const out = new Set();
  for (const r of RECIPES) {
    const toks = r.pat ? [].concat(...r.pat) : (r.shapeless || []);
    if (r.out && toks.some(t => t && tokHit(t, id))) out.add(r.out[0]);
  }
  return [...out].filter(o => TYPES[o] && !HIDE.has(o));
};
const cell = t => (t ? iconHTML(t === LOG ? N.ODUN : t === PLANK ? N.TAHTA : t === WOOLANY ? N.YUN : t) : '<span class="an-e0"></span>');

function rowHTML(r) {
  const shaped = !!r.pat;
  let cols, cells, size;
  if (shaped) {
    cols = Math.max(1, ...r.pat.map(row => row.length));
    cells = [];
    for (const row of r.pat) for (let c = 0; c < cols; c++) cells.push(row[c] || 0);
    size = r.pat.length <= 2 && cols <= 2 ? '2×2' : '3×3';
  } else {
    const n = r.shapeless.length;
    cells = r.shapeless;
    cols = n <= 3 ? Math.max(1, n) : n === 4 ? 2 : 3;
    size = n <= 4 ? '2×2' : '3×3';
  }
  const tags = [shaped ? 'Şekilli' : 'Sırasız', size + ' ızgara'];
  if (cells.includes(LOG)) tags.push('herhangi odun');
  if (cells.includes(PLANK)) tags.push('herhangi tahta');
  if (cells.includes(WOOLANY)) tags.push('herhangi yün');
  if (r.out[2]) tags.push(nm(r.out[2]) + ' geri gelir');
  return '<div class="an-r"><div class="an-g" style="grid-template-columns:repeat(' + cols + ',24px)">' +
    cells.map(c => cell(c)).join('') + '</div><span class="an-a">→</span><span class="an-o">' +
    (r.out[1] > 1 ? r.out[1] + '× ' : '') + iconHTML(r.out[0]) + ' ' + nm(r.out[0]) +
    '</span><div class="an-t">' + tags.join(' · ') + '</div></div>';
}

function entryHTML(id, food) {
  const a = armor()[id], d = maxdur()[id], e = eatVal(id), sm = smelt();
  const recs = recipesOf(id), ins = Object.keys(sm).map(Number).filter(k => sm[k] === id), uses = usesOf(id);
  const tag = a ? '🛡 +' + a[1] : e ? '+' + e + ' açlık' : d ? 'Alet' : YUMURTA(id) ? 'Yumurta' : REDS(id) ? 'Mekanizma' : isFlat(id) ? 'Eşya' : 'Blok';
  const L = [];
  if (NOTE[KEY_OF[id]]) L.push('<div class="an-n">' + NOTE[KEY_OF[id]] + '</div>');
  if (recs.length) L.push('<div class="an-l">🛠 Tarif</div>' + recs.map(r => rowHTML(r)).join(''));
  else if (!ins.length) L.push('<div class="an-l">🌍 Tarifi yok: doğada bulunur ya da yaratıktan düşer.</div>');
  if (sm[id] !== undefined) L.push('<div class="an-l">🔥 Fırında → ' + iconHTML(sm[id]) + ' ' + nm(sm[id]) + '</div>');
  if (ins.length) L.push('<div class="an-l">🔥 Fırında elde edilir: ' + ins.map(k => iconHTML(k) + ' ' + nm(k)).join(', ') + '</div>');
  if (e) L.push('<div class="an-l">🍖 Yiyecek: +' + e + ' açlık</div>');
  else if (food) L.push('<div class="an-l">🚫 Yenmez, sadece tariflerde kullanılır.</div>');
  if (FUEL[id]) L.push('<div class="an-l">⛽ Yakıt: 1 adet ocakta ' + String(FUEL[id]).replace('.', ',') + ' eşya pişirir.</div>');
  if (d) L.push('<div class="an-l">🔧 Dayanıklılık: ' + d + '</div>');
  if (a) L.push('<div class="an-l">🛡 Koruma: +' + a[1] + ' (' + (SLOT[a[0]] || a[0]) + ')</div>');
  if (uses.length) L.push('<div class="an-l">🧩 Kullanıldığı tarifler: ' + uses.slice(0, 18).map(u => iconHTML(u)).join('') + '</div>');
  return '<details class="an-e"><summary>' + iconHTML(id) + '<b>' + nm(id) + '</b><small>' + tag + '</small></summary>' +
    '<div class="an-d">' + L.join('') + '</div></details>';
}

const chip = (id, extra) => '<span class="an-c">' + iconHTML(id) + ' ' + nm(id) + (extra ? ' <b>' + extra + '</b>' : '') + '</span>';
function extraHTML(key) {
  if (key === 'firin') {
    return '<div class="an-h">⛽ Yakıtlar</div>' +
      Object.keys(FUEL).map(Number).filter(i => TYPES[i]).map(i => chip(i, String(FUEL[i]).replace('.', ','))).join('');
  }
  if (key === 'yiyecek') {
    return '<div class="an-h">🍖 Açlık değerleri</div>' +
      shown().filter(i => eatVal(i) > 0).sort((a, b) => eatVal(b) - eatVal(a)).map(i => chip(i, '+' + eatVal(i))).join('');
  }
  return '';
}

function guideHTML() {
  const h = t => '<div class="an-h">' + t + '</div>', p = t => '<div class="an-p">' + t + '</div>';
  return h('📖 Ansiklopedi nedir?') +
    p('Blokların, eşyaların, aletlerin, zırhların, yiyeceklerin ve fırın bilgilerinin tek kitapta toplandığı yer. Bir bölüm seç, bir eşyaya dokununca tarifi ve özellikleri açılır.') +
    h('🛠 Nasıl yapılır?') + recipesOf(ANS).map(r => rowHTML(r)).join('') +
    p('Tek toprağı ızgaranın herhangi bir yerine koyman yeterli.') +
    h('👀 Nasıl açılır?') + p("Elinde tut, 🧎 ile eğil ve Koy'a bas. Eğilmeden açılmaz.") +
    h('🔎 Arama') + p('Üstteki kutuya yazınca tüm bölümlerdeki eşyalar tek listede çıkar.') +
    h('🔲 Izgara') + p('2×2 ya da 3×3 ızgara. Şekilli tariflerde kutuların yeri önemlidir, sırasız tariflerde önemli değildir. "Geri gelir" yazan tariflerde ilgili eşya boş olarak geri verilir.') +
    h('📚 Eski kitaplar') + p('Eski yemek, craft, alet, zırh, fırın ve rehber kitapları oyundan kaldırıldı. Eski kayıtlarda kalan kopyalar ansiklopediye dönüştürülür.');
}

/* ===== 5) Kabuk, sekmeler ve arama ===== */
let TAB = 'yapi', QUERY = '';
const tabBtn = (k, label) => '<button class="an-tab' + (TAB === k ? ' on' : '') + '" data-t="' + k + '">' + label + '</button>';
const tabsHTML = () => BOLUM.map(c => tabBtn(c.key, c.tab)).join('') + tabBtn('rehber', '📖 Rehber');

function bodyHTML() {
  if (QUERY) {
    const hits = shown().filter(id => lc(nm(id)).includes(QUERY) || lc(NOTE[KEY_OF[id]] || '').includes(QUERY)).sort(byName);
    return '<div class="an-h">🔎 "' + esc(QUERY) + '" · ' + hits.length + ' sonuç</div>' +
      (hits.map(id => entryHTML(id, false)).join('') || '<div class="an-p">Eşleşen eşya yok.</div>');
  }
  if (TAB === 'rehber') return guideHTML();
  if (TAB === 'yarat') {
    const row = (n, t) => '<div class="an-n"><b>' + n + '</b><br>' + t + '</div>';
    return '<div class="an-h">🐾 Yaratıklar</div>' +
      row('🐄 İnek / 🐑 Koyun / 🐔 Tavuk', 'Buğday (tavukta tohum) ile beslenirse aşk moduna girer; iki hayvan yanyana gelince yavru doğar, ~5,5 dk sonra büyür.') +
      row('🐺 Kurt', 'Kemikle evcilleşir, sahibini takip eder.') +
      row('🐱 Kedi', 'Çiğ balıkla evcilleşir.') +
      row('🧟 Zombi / 💀 İskelet / 🕷️ Örümcek', 'Geceleri çıkar. Duvar arkasındaki oyuncuyu görmezler. İskelet ok atar.') +
      row('🐟 Balık', 'Doğal deniz ve göllerde yaşar. Olta ile tutulur ya da vurulur.');
  }
  const cat = BOLUM.find(c => c.key === TAB) || BOLUM[0], list = buckets()[cat.key];
  return '<div class="an-h">' + cat.title + ' · ' + list.length + '</div><div class="an-p">' + cat.use + '</div>' +
    extraHTML(cat.key) +
    (list.map(id => entryHTML(id, cat.key === 'yiyecek')).join('') || '<div class="an-p">Bu bölümde eşya yok.</div>');
}

const el = document.createElement('div');
el.id = 'anP';
document.body.appendChild(el);

function shell() {
  return '<div id="anB"><div class="an-top"><b>📖 Ansiklopedi</b> <small>Tarif Kitabı</small></div>' +
    '<div class="an-tabs" id="anTabs">' + tabsHTML() + '</div>' +
    '<input id="anQ" class="an-q" placeholder="Eşya ara..." value="' + esc(QUERY) + '">' +
    '<div class="an-body" id="anBody">' + bodyHTML() + '</div>' +
    '<button class="an-x" data-x="1">Kapat</button></div>';
}

el.addEventListener('click', e => {
  if (e.target === el || e.target.closest('[data-x]')) { el.style.display = 'none'; return; }
  const t = e.target.closest('[data-t]');
  if (!t) return;
  TAB = t.dataset.t; QUERY = '';
  el.querySelector('#anQ').value = '';
  el.querySelector('#anTabs').innerHTML = tabsHTML();
  const body = el.querySelector('#anBody');
  body.innerHTML = bodyHTML();
  body.scrollTop = 0;
});
el.addEventListener('input', e => {
  if (e.target.id !== 'anQ') return;
  QUERY = lc(e.target.value.trim());
  el.querySelector('#anBody').innerHTML = bodyHTML();
});

export function openBook() {
  const left = buckets().diger;
  if (left.length) console.warn('Ansiklopedi sınıflanmamış eşya: ' + left.map(id => nm(id)).join(', '));
  QUERY = '';
  el.innerHTML = shell();
  el.style.display = 'flex';
}

/* ===== 6) Eski kitap dönüşümü ===== */
// Çantadaki, kısayoldaki ya da seçili eşyadaki eski kitap kopyaları ansiklopediye çevrilir. Hiçbir eşya kaybolmaz.
const fixSlot = s => {
  if (typeof s === 'number') return EMEKLI.includes(s) ? ANS : s;
  if (s && typeof s === 'object' && EMEKLI.includes(s.t)) s.t = ANS;
  return s;
};
const fixAll = arr => { if (Array.isArray(arr)) for (let i = 0; i < arr.length; i++) arr[i] = fixSlot(arr[i]); };
function migrate() {
  let n = 0;
  for (const id of EMEKLI) {
    const c = eco.inv[id] || 0;
    if (c > 0) { eco.inv[ANS] = (eco.inv[ANS] || 0) + c; delete eco.inv[id]; n += c; }
  }
  fixAll(eco.hotbar); fixAll(eco.layout);
  if (EMEKLI.includes(eco.sel)) eco.sel = ANS;
  if (n) console.log('Eski kitap dönüşümü: ' + n + ' kopya ansiklopediye çevrildi');
}
migrate();
setInterval(migrate, 500);

/* ===== 7) Stil ===== */
const st = document.createElement('style');
st.textContent =
  '#anP{position:fixed;inset:0;background:#000c;z-index:27;display:none;align-items:center;justify-content:center;padding:8px;box-sizing:border-box}' +
  '#anB{background:#1d2330;color:#fff;border-radius:14px;width:min(96vw,480px);max-height:92vh;display:flex;flex-direction:column;box-sizing:border-box;padding:10px;font-size:13px}' +
  '.an-top{font-size:16px}.an-top small{opacity:.7}' +
  '.an-tabs{display:flex;gap:4px;overflow-x:auto;padding:6px 0;flex:0 0 auto}' +
  '.an-tab{flex:0 0 auto;padding:7px 9px;border:0;border-radius:8px;background:#2b3345;color:#cfd8ea;font-size:12px;font-weight:700}' +
  '.an-tab.on{background:#1565c0;color:#fff}' +
  '.an-q{flex:0 0 auto;width:100%;box-sizing:border-box;margin:2px 0 4px;padding:9px;border-radius:8px;border:0;font-size:14px}' +
  '.an-body{flex:1 1 auto;min-height:0;overflow:auto}' +
  '.an-h{margin:10px 0 2px;color:#9ec3ff;font-weight:700}' +
  '.an-p{font-size:12px;opacity:.85;margin:4px 0;line-height:1.35}' +
  '.an-e{background:#0004;border-radius:8px;margin:5px 0;padding:6px 8px}' +
  '.an-e>summary{cursor:pointer;display:flex;align-items:center;gap:6px;list-style:none}' +
  '.an-e>summary::-webkit-details-marker{display:none}' +
  '.an-e>summary small{margin-left:auto;opacity:.7;font-size:11px}' +
  '.an-e img,.an-g img,.an-o img,.an-c img{width:24px;height:24px;image-rendering:pixelated;vertical-align:middle}' +
  '.an-d{margin-top:6px;padding-top:6px;border-top:1px solid #fff2}' +
  '.an-n{margin:4px 0 6px;padding:6px;background:#2b3345;border-radius:6px;font-size:12px}' +
  '.an-l{margin:5px 0;font-size:12px}' +
  '.an-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:5px 0;padding:5px;background:#0003;border-radius:6px}' +
  '.an-g{display:grid;gap:2px}.an-e0{display:inline-block;width:24px;height:24px}' +
  '.an-a{opacity:.7}.an-o{flex:1 1 110px;min-width:0}.an-t{width:100%;opacity:.7;font-size:11px}' +
  '.an-c{display:inline-flex;align-items:center;gap:4px;margin:3px;padding:4px 6px;background:#0004;border-radius:8px;font-size:12px}' +
  '.an-x{flex:0 0 auto;margin-top:8px;padding:11px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700}';
document.head.appendChild(st);
