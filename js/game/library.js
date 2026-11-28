import { N } from '../world/idtable.js';
import { TYPES } from '../world/world.js';
import { RECIPES, LOG, WOOLANY } from './recipes.js';
import { iconHTML } from '../ui/ui.js';
import * as FURN from '../ui/furnace.js';
import * as CONTENT from './content.js';
import * as ARM from './armor.js';
import * as GEAR from './gear.js';

// ---------- 1) Kitaplar (yapılışları aynı kaldı) ----------
// LOG: herhangi bir odun. WOOLANY: herhangi bir yün.
const BOOK_DEF = [
  { id: N.YEMEK_KITABI, tab: 'Yemek', r: [LOG, LOG, WOOLANY], desc: 'Yemek tarifleri ve yenen yiyeceklerin açlık değerleri' },
  { id: N.CRAFT_KITABI, tab: 'Craft', r: [N.TAHTA, N.TAHTA, WOOLANY], desc: 'Blok, yapı, ulaşım, mekanizma, boya ve malzeme tarifleri' },
  { id: N.ALET_KITABI, tab: 'Alet', r: [N.TAHTA, N.TAHTA, N.CUBUK], desc: 'Kazma, balta, kürek, çapa, kılıç, makas, olta, yay, ok ve kaplar' },
  { id: N.ZIRH_KITABI, tab: 'Zırh', r: [N.TAHTA, N.TAHTA, N.DEMIR_KULCE], desc: 'Deri, demir ve elmas zırh tarifleri, koruma ve dayanıklılık' },
  { id: N.FIRIN_KITABI, tab: 'Fırın', r: [LOG, LOG, N.KOMUR], desc: 'Ocakta ısıtılarak elde edilenler ve yakıt değerleri' },
  { id: N.REHBER_KITABI, tab: 'Rehber', r: [N.TOPRAK], desc: 'Kitapların nasıl yapıldığı ve ne içerdiği' }
];
const BOOK_IDS = BOOK_DEF.map(b => b.id);
BOOK_DEF.forEach(b => RECIPES.push({ out: [b.id, 1], shapeless: b.r }));
export const isBook = t => BOOK_IDS.includes(t);

// ---------- 2) Kategoriler (eşya adlarıyla) ----------
// Listede olmayan tarif "📦 Diğer" bölümüne düşer, hiçbir tarif kaybolmaz.
const ids = (...keys) => keys.map(k => N[k]).filter(v => v !== undefined);
const flat = secs => [].concat(...secs.map(s => s[1]));

const FOOD_CRAFT = ids('EKMEK', 'CIGKOFTE', 'HAMUR', 'KEK', 'SALATALIK_SALATASI', 'MARUL_SALATASI',
  'PANCAR_CORBASI', 'DOMATES_CORBASI', 'SEBZE_CORBASI', 'KOFTE_PATATES');

const TOOL_SECTIONS = [
  ['⛏️ Kazmalar', ids('AHSAP_KAZMA', 'TAS_KAZMA', 'DEMIR_KAZMA', 'ELMAS_KAZMA')],
  ['🪓 Baltalar', ids('AHSAP_BALTA', 'TAS_BALTA', 'DEMIR_BALTA', 'ELMAS_BALTA')],
  ['🥄 Kürekler', ids('AHSAP_KUREK', 'TAS_KUREK', 'DEMIR_KUREK', 'ELMAS_KUREK')],
  ['🌾 Çapalar', ids('AHSAP_CAPA', 'TAS_CAPA', 'DEMIR_CAPA', 'ELMAS_CAPA')],
  ['⚔️ Kılıçlar', ids('AHSAP_KILIC', 'TAS_KILIC', 'DEMIR_KILIC', 'ELMAS_KILIC')],
  ['🎣 Olta, yay, ok', ids('OLTA', 'YAY', 'OK')],
  ['🪣 Kaplar ve diğer', ids('KOVA', 'SU_KOVASI', 'LAV_KOVASI', 'TUVAL', 'MAKAS', 'CAKMAK_TASI')]
];
const ARMOR_SECTIONS = [
  ['🟫 Deri', ids('DERI_MIGFER', 'DERI_ZIRH', 'DERI_PANTOLON', 'DERI_BOT')],
  ['⬜ Demir', ids('DEMIR_MIGFER', 'DEMIR_ZIRH', 'DEMIR_PANTOLON', 'DEMIR_BOT')],
  ['💎 Elmas', ids('ELMAS_MIGFER', 'ELMAS_ZIRH', 'ELMAS_PANTOLON', 'ELMAS_BOT')],
  ['🟨 Altın', ids('ALTIN_MIGFER', 'ALTIN_ZIRH', 'ALTIN_PANTOLON', 'ALTIN_BOT')]
];
const CRAFT_SECTIONS = [
  ['🪵 Ahşap', ids('TAHTA', 'SPRUCE_TAHTA', 'CIT_MESE', 'CIT_HUS', 'CIT_SPRUCE', 'KAPI_CIT_MESE', 'KAPI_CIT_HUS',
    'KAPI_CIT_SPRUCE', 'TUZAK_MESE', 'TUZAK_HUS', 'TUZAK_SPRUCE', 'BASAMAK_MESE', 'BASAMAK_HUS', 'SPRUCE_BASAMAK',
    'KOSELI_MESE', 'KOSELI_HUS', 'KOSELI_SPRUCE', 'TIRMANMA_MERDIVEN', 'KAPI_BASI', 'YATAK_BASI')],
  ['🧱 Taş ve blok', ids('TUGLA', 'KIL_BLOK', 'KOSELI_TAS', 'BASAMAK_TAS', 'DEMIR_BLOK', 'ELMAS_BLOK', 'ALTIN_BLOK',
    'KOMUR_BLOK', 'CALISMA_MASASI', 'OCAK', 'SANDIK')],
  ['🏠 Yapı şemaları', ids('KALE_EYA', 'KOYLU_TARLA_EYA', 'VILLA_EYA', 'DEV_EV_EYA', 'DAG_KARAKOL_EYA',
    'MADEN_GIRIS_EYA', 'MALIKANE_EYA', 'SEMA_BLOGU')],
  ['🚂 Ulaşım', ids('RAY', 'VAGON', 'KAYIK')],
  ['⚙️ Mekanizma ve süs', ids('SALTER', 'REDSTONE_BLOK', 'HUNI', 'TNT', 'MUZIK_KUTUSU', 'DISK_1', 'DISK_2', 'DISK_3')],
  ['🎨 Boya ve yün', ids('MOR_BOYA', 'SARI_BOYA', 'KIRMIZI_BOYA', 'MAVI_BOYA', 'TURUNCU_BOYA', 'PEMBE_BOYA',
    'YESIL_BOYA', 'BEYAZ_BOYA', 'YUN', 'MOR_YUN', 'SARI_YUN', 'KIRMIZI_YUN', 'MAVI_YUN', 'TURUNCU_YUN',
    'PEMBE_YUN', 'YESIL_YUN', 'BEYAZ_YUN')],
  ['🐣 Mob yumurtaları', ids('INEK_YUMURTASI', 'KOYUN_YUMURTASI', 'TAVUK_YUMURTASI', 'ORUMCEK_YUMURTASI')],
  ['🧪 Malzeme', ids('CUBUK', 'DEMIR_KULCE', 'ALTIN_KULCE', 'ELMAS', 'KOMUR', 'KEMIK_TOZU')]
];
const TOOL_OUT = flat(TOOL_SECTIONS), ARMOR_OUT = flat(ARMOR_SECTIONS);
const otherBook = o => FOOD_CRAFT.includes(o) || TOOL_OUT.includes(o) || ARMOR_OUT.includes(o) || BOOK_IDS.includes(o);

// Yenen yiyecekler: temel değerler (actions.js ile aynı) + content.js'e sonradan eklenenler
const RAW_EAT = { [N.ET]: 6, [N.ELMA]: 4, [N.EKMEK]: 5, [N.PISMIS_ET]: 10, [N.PATATES]: 3, [N.HAVUC]: 4,
  [N.DOMATES]: 3, [N.BIBER]: 2, [N.SOGAN]: 2, [N.CIGKOFTE]: 14 };

// ---------- 3) Yardımcılar ----------
const nm = id => (TYPES[id] ? TYPES[id].name : 'Eşya ' + id);
const head = t => '<div class="bk-h">' + t + '</div>';
const pool = pred => RECIPES.filter(r => r.out && TYPES[r.out[0]] && pred(r.out[0]));
const EMPTY = '<div class="bk-p">Eşleşen tarif yok.</div>';
let QUERY = '', CUR = 0;
const match = r => !QUERY || nm(r.out[0]).toLowerCase().includes(QUERY);

const cellHTML = t => (!t ? '<span class="bk-e"></span>' : iconHTML(t === LOG ? N.ODUN : t === WOOLANY ? N.YUN : t));

function gridOf(r) {
  if (r.pat) {
    const cols = Math.max(1, ...r.pat.map(row => row.length)), cells = [];
    for (const row of r.pat) for (let c = 0; c < cols; c++) cells.push(row[c] === undefined ? 0 : row[c]);
    return { cols, cells, shaped: true, size: r.pat.length <= 2 && cols <= 2 ? '2×2' : '3×3' };
  }
  const n = r.shapeless.length;
  return { cols: n <= 3 ? Math.max(1, n) : n === 4 ? 2 : 3, cells: r.shapeless, shaped: false, size: n <= 4 ? '2×2' : '3×3' };
}

function rowHTML(r, note) {
  const g = gridOf(r), o = r.out, tags = [g.shaped ? 'Şekilli' : 'Sırasız', g.size + ' ızgara'];
  if (g.cells.includes(LOG)) tags.push('herhangi odun');
  if (g.cells.includes(WOOLANY)) tags.push('herhangi yün');
  if (o[2]) tags.push(nm(o[2]) + ' geri gelir');
  const extra = note ? note(o[0]) : '';
  if (extra) tags.push(extra);
  return '<div class="bk-r"><div class="bk-g" style="grid-template-columns:repeat(' + g.cols + ',26px)">' +
    g.cells.map(cellHTML).join('') + '</div><div class="bk-a">→</div>' +
    '<div class="bk-o">' + (o[1] > 1 ? o[1] + '× ' : '') + iconHTML(o[0]) + ' ' + nm(o[0]) + '</div>' +
    '<div class="bk-n">' + tags.join(' · ') + '</div></div>';
}

function sectioned(sections, list, note) {
  const left = list.filter(match), used = new Set();
  let h = '';
  for (const [title, members] of sections) {
    const rs = left.filter(r => members.includes(r.out[0]) && !used.has(r));
    rs.forEach(r => used.add(r));
    if (rs.length) h += head(title) + rs.map(r => rowHTML(r, note)).join('');
  }
  const rest = left.filter(r => !used.has(r));
  if (rest.length) h += head('📦 Diğer') + rest.map(r => rowHTML(r, note)).join('');
  return h || EMPTY;
}

// ---------- 4) Kitap sayfaları ----------
const eatChips = () => {
  const eat = Object.assign({}, RAW_EAT, CONTENT.FOODX || {});
  return Object.keys(eat).map(Number).filter(id => TYPES[id]).sort((a, b) => eat[b] - eat[a])
    .map(id => '<span class="bk-chip">' + iconHTML(id) + nm(id) + ' <b>+' + eat[id] + '</b></span>').join('');
};
const foodBody = () => head('🍳 Yemek tarifleri') +
  (pool(o => FOOD_CRAFT.includes(o)).filter(match).map(r => rowHTML(r)).join('') || EMPTY) +
  head('🍖 Doğrudan yenenler') + eatChips() +
  '<div class="bk-p">Sayılar açlık puanıdır. Yiyeceği elinde tutup Koy ile yersin.</div>' +
  '<div class="bk-p">Yenmezler: kirpi balığı, hamur, süt kovası, yumurta. Tariflerde kullanılırlar.</div>';
const craftBody = () => sectioned(CRAFT_SECTIONS, pool(o => !otherBook(o)));
const toolNote = o => (GEAR.MAXDUR && GEAR.MAXDUR[o] ? 'dayanıklılık ' + GEAR.MAXDUR[o] : '');
const toolBody = () => sectioned(TOOL_SECTIONS, pool(o => TOOL_OUT.includes(o)), toolNote);
const armorNote = o => {
  const a = (ARM.ARMOR || {})[o], d = GEAR.MAXDUR ? GEAR.MAXDUR[o] : 0;
  return [a ? '🛡 koruma +' + a[1] : '', d ? 'dayanıklılık ' + d : ''].filter(Boolean).join(' · ');
};
const armorBody = () => sectioned(ARMOR_SECTIONS, pool(o => ARMOR_OUT.includes(o)), armorNote);
const furnaceBody = () => {
  const SM = FURN.SMELT || {};
  const FUEL = FURN.FUEL || { [N.KOMUR]: 8, [N.TAHTA]: 1.5, [N.ODUN]: 1.5, [N.HUS_ODUN]: 1.5, [N.CUBUK]: 0.5 };
  const rows = Object.keys(SM).map(Number)
    .filter(i => TYPES[i] && TYPES[SM[i]] && (match({ out: [i] }) || match({ out: [SM[i]] })))
    .map(i => '<div class="bk-r"><div class="bk-o">' + iconHTML(i) + ' ' + nm(i) + '</div><div class="bk-a">→</div>' +
      '<div class="bk-o">' + iconHTML(SM[i]) + ' ' + nm(SM[i]) + '</div></div>').join('');
  const fuel = Object.keys(FUEL).map(Number).filter(i => TYPES[i])
    .map(i => '<span class="bk-chip">' + iconHTML(i) + nm(i) + ' <b>1 adet = ' + String(FUEL[i]).replace('.', ',') + ' eşya</b></span>').join('');
  return head('🔥 Ocakta ısıtılanlar') + (rows || EMPTY) + head('⛽ Yakıtlar') + fuel +
    '<div class="bk-p">Her eşya 3 sn sürer. Ocak kapalıyken de çalışır. Ocak kırılınca içindekiler düşer.</div>';
};
const guideBody = () => head('📚 Kitapların tarifi') + pool(o => BOOK_IDS.includes(o)).map(r => rowHTML(r)).join('') +
  head('📖 İçerikler') + BOOK_DEF.map(b => '<div class="bk-p"><b>' + nm(b.id) + ':</b> ' + b.desc + '</div>').join('') +
  head('👀 Nasıl açılır') + '<div class="bk-p">Kitabı elinde tut, 🧎 ile eğil ve Koy\'a bas. Eğilmeden Koy kitabı açmaz.</div>' +
  head('🔲 Izgara') + '<div class="bk-p">2×2 ızgarada 4 kutu, çalışma masasında 9 kutu vardır. Şekilli tariflerde yerleşim önemlidir, sırasız tariflerde önemli değildir.</div>' +
  head('🪣 Kova') + '<div class="bk-p">Hamur ve kek tariflerindeki kova, tarif bitince geri gelir.</div>';
const BODY = {
  [N.YEMEK_KITABI]: foodBody, [N.CRAFT_KITABI]: craftBody, [N.ALET_KITABI]: toolBody,
  [N.ZIRH_KITABI]: armorBody, [N.FIRIN_KITABI]: furnaceBody, [N.REHBER_KITABI]: guideBody
};
function body(id) {
  try { return BODY[id](); }
  catch (e) { console.error(e); return '<div class="bk-p">Kitap yüklenemedi: ' + e.message + '</div>'; }
}

// ---------- 5) Gösterim ----------
const st = document.createElement('style');
st.textContent =
  '#lbP{position:fixed;inset:0;background:#000c;z-index:27;display:none;align-items:center;justify-content:center;padding:8px;box-sizing:border-box}' +
  '#lbB{background:#1d2330;color:#fff;border-radius:14px;padding:12px;width:min(96vw,460px);max-height:92vh;overflow:auto;box-sizing:border-box;font-size:13px}' +
  '#lbB h3{margin:4px 0 2px}' +
  '.bk-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}' +
  '.bk-tab{flex:1 1 30%;padding:7px 4px;border:0;border-radius:8px;background:#2b3345;color:#cfd8ea;font-size:12px;font-weight:700}' +
  '.bk-tab.on{background:#1565c0;color:#fff}' +
  '.bk-h{margin:12px 0 4px;color:#9ec3ff;font-weight:700}' +
  '.bk-p{font-size:12px;opacity:.85;margin:4px 0;line-height:1.35}' +
  '.bk-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0;padding:6px;background:#0004;border-radius:8px}' +
  '.bk-g{display:grid;gap:2px}' +
  '.bk-g img,.bk-o img,.bk-chip img{width:26px;height:26px;image-rendering:pixelated;vertical-align:middle}' +
  '.bk-chip img{width:22px;height:22px}' +
  '.bk-e{display:inline-block;width:26px;height:26px}' +
  '.bk-a{opacity:.7;font-size:16px}' +
  '.bk-o{flex:1 1 120px;min-width:0}' +
  '.bk-n{width:100%;opacity:.7;font-size:11px}' +
  '.bk-chip{display:inline-flex;align-items:center;gap:4px;margin:3px;padding:4px 6px;background:#0004;border-radius:8px;font-size:12px}' +
  '#lbB .bk-x{width:100%;margin-top:12px;padding:11px;border:0;border-radius:8px;background:#b3261e;color:#fff;font-weight:700}';
document.head.appendChild(st);

const el = document.createElement('div');
el.id = 'lbP';
document.body.appendChild(el);

const closeBook = () => { el.style.display = 'none'; el.innerHTML = ''; };

function show(id) {
  const b = BOOK_DEF.find(x => x.id === id);
  if (!b) return;
  CUR = id; QUERY = '';
  const search = id === N.REHBER_KITABI ? '' :
    '<input class="bk-q" placeholder="Eşya ara..." style="width:100%;box-sizing:border-box;margin:6px 0;padding:8px;border-radius:8px;border:0;font-size:14px">';
  el.style.display = 'flex';
  el.innerHTML = '<div id="lbB"><div class="bk-tabs">' +
    BOOK_DEF.map(x => '<button class="bk-tab' + (x.id === id ? ' on' : '') + '" data-b="' + x.id + '">' + x.tab + '</button>').join('') +
    '</div><h3>📖 ' + nm(id) + '</h3><div class="bk-p">' + b.desc + '</div>' + search +
    '<div id="lbBody">' + body(id) + '</div><button class="bk-x" data-x="1">Kapat</button></div>';
}
function refresh() {
  const box = el.querySelector('#lbBody');
  if (box) box.innerHTML = body(CUR);
}

el.addEventListener('click', e => {
  if (e.target === el) return closeBook();
  const tab = e.target.closest('[data-b]');
  if (tab) return show(+tab.dataset.b);
  if (e.target.closest('[data-x]')) closeBook();
});
el.addEventListener('input', e => {
  if (!e.target.classList || !e.target.classList.contains('bk-q')) return;
  QUERY = e.target.value.trim().toLowerCase();
  refresh();
});

export function openBook(t) { show(+t); }
