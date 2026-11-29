import { N } from '../world/idtable.js';

// Diğer oyuncuların üstündeki zırh kutuları. Geometri değişmedi, yalnızca renk eşlemesi
// yeni numaralara göre yapıldı. Deri 300-303, demir 304-307, altın 308-311, elmas 312-315.
const MATS = {};
const mat = c => MATS[c] || (MATS[c] = new THREE.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -1 }));

const LEATHER = new Set([N.DERI_MIGFER, N.DERI_ZIRH, N.DERI_PANTOLON, N.DERI_BOT]);
const GOLD = new Set([N.ALTIN_MIGFER, N.ALTIN_ZIRH, N.ALTIN_PANTOLON, N.ALTIN_BOT]);
const DIAMOND = new Set([N.ELMAS_MIGFER, N.ELMAS_ZIRH, N.ELMAS_PANTOLON, N.ELMAS_BOT]);
const colOf = id => (LEATHER.has(id) ? 0x8a5a2a : GOLD.has(id) ? 0xf0c040 : DIAMOND.has(id) ? 0x50e1d7 : 0xd0d0da);

export function showArmor(o, arm) {
  const key = arm || '';
  if (o.armKey === key) return;
  o.armKey = key;
  (o.armList || []).forEach(m => m.parent && m.parent.remove(m));
  o.armList = [];
  const ids = key.split(',').map(Number);
  if (!ids.some(Boolean)) return;
  const u = o.mesh.userData;
  const add = (par, w, h, d, x, y, z, id) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(colOf(id)));
    m.position.set(x, y, z);
    par.add(m);
    o.armList.push(m);
  };
  if (ids[0]) add(u.head, 0.46, 0.22, 0.46, 0, 0.12, 0, ids[0]);
  if (ids[1]) add(o.mesh, 0.68, 0.98, 0.42, 0, 0.85, 0, ids[1]);
  if (ids[2]) {
    add(u.legL, 0.31, 0.26, 0.31, 0, -0.13, 0, ids[2]);
    add(u.legR, 0.31, 0.26, 0.31, 0, -0.13, 0, ids[2]);
  }
  if (ids[3]) {
    add(u.legL, 0.31, 0.16, 0.33, 0, -0.34, 0, ids[3]);
    add(u.legR, 0.31, 0.16, 0.33, 0, -0.34, 0, ids[3]);
  }
}
