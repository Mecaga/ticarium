// DOSYA: js/entities/handitem.js
import { iconURL, atlas, FACE_TILES, isFlat, iconCanvas, hasIcon } from '../world/textures.js';
import { onBlockLoad } from '../world/textures/blockmap.js';
import { TYPES } from '../world/world.js';

const vox = new Map();
let vt = 0;
onBlockLoad(() => { clearTimeout(vt); vt = setTimeout(() => { vox.clear(); }, 250); });

function voxel(id) {
  if (vox.has(id)) return vox.get(id);
  const T = 16, flat = isFlat(id) || hasIcon(id), g = new THREE.Group();
  const f = FACE_TILES[id], tile = f ? f[1] : 0;
  const ic = flat ? (hasIcon(id) ? iconCanvas(id) : null) : null;
  if (!flat) {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    c.getContext('2d').drawImage(atlas.cv, tile * 16, 0, 16, 16, 0, 0, 16, 16);
    const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ map: tx })));
  } else {
    const d = (ic || atlas.cv).getContext('2d').getImageData(ic ? 0 : tile * 16, 0, 16, 16).data;
    const geo = new THREE.BoxGeometry(1 / T, 1 / T, 2 / T), mats = new Map();
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = (y * T + x) * 4;
      if (d[i + 3] < 100) continue;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: k }));
      const m = new THREE.Mesh(geo, mats.get(k));
      m.position.set(x / T - 0.5, 0.5 - y / T, 0); g.add(m);
    }
    g.scale.setScalar(0.45);
  }
  vox.set(id, g);
  return g;
}

export function showHand(o, id) {
  if (localStorage.getItem('bd_hand') === '0') id = 0;
  id = +id || 0;
  if (o.handId === id && o.handMesh && vox.has(id)) return;
  if (o.handId === id && !id) return;
  const arm = o.mesh && o.mesh.userData && o.mesh.userData.armR;
  if (!arm) return;
  if (o.handMesh) { arm.remove(o.handMesh); o.handMesh = null; }
  o.handId = id;
  if (!id) return;
  const mesh = voxel(id).clone();
  mesh.position.set(0, -0.62, -0.2);
  mesh.rotation.set(0, Math.PI / 2, 0);
  arm.add(mesh);
  o.handMesh = mesh;
}

const shGeo = new THREE.BoxGeometry(0.06, 0.42, 0.34), shMat = new THREE.MeshLambertMaterial({ color: 0x9a7040 });
export function showShield(o, code) {
  const arm = o.mesh && o.mesh.userData && o.mesh.userData.armL;
  if (!arm) return;
  if (!code) {
    if (o.shMesh) { arm.remove(o.shMesh); o.shMesh = null; }
    o.shCode = 0;
    return;
  }
  if (!o.shMesh) { o.shMesh = new THREE.Mesh(shGeo, shMat); arm.add(o.shMesh); }
  o.shCode = code;
  o.shMesh.position.set(code === 2 ? -0.02 : -0.14, -0.4, code === 2 ? -0.3 : 0);
  o.shMesh.rotation.y = code === 2 ? Math.PI / 2 : 0;
}

const bobGeo = new THREE.SphereGeometry(0.07, 8, 6), bobMat = new THREE.MeshBasicMaterial({ color: 0xe53935 });
const lnMat = new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
export function showBob(o, fl, parent) {
  if (!fl) { if (o.bob) { parent.remove(o.bob); parent.remove(o.ln); o.bob = o.ln = null; } return; }
  const [x, y, z] = String(fl).split(',').map(Number);
  if (!o.bob) {
    o.bob = new THREE.Mesh(bobGeo, bobMat);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    o.ln = new THREE.Line(g, lnMat); o.ln.frustumCulled = false; o.ln.renderOrder = 5;
    parent.add(o.bob, o.ln);
  }
  o.bob.position.set(x, y, z);
  const p = o.mesh.position, a = o.ln.geometry.attributes.position;
  a.setXYZ(0, p.x, p.y + 1.1, p.z); a.setXYZ(1, x, y, z); a.needsUpdate = true;
  o.ln.geometry.computeBoundingSphere();
}
