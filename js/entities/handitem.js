import { iconURL } from '../world/textures.js';
import { TYPES } from '../world/world.js';

// Avatarın sağ koluna eldeki eşyayı takar. Geometri ortak, materyal eşya başına bir kez.
const geo = new THREE.PlaneGeometry(0.36, 0.36);
const mats = new Map();

function matOf(id) {
  if (mats.has(id)) return mats.get(id);
  const url = iconURL(id);
  if (!url) {
    const m = new THREE.MeshBasicMaterial({
      color: (TYPES[id] && TYPES[id].color) || 0xcccccc,
      side: THREE.DoubleSide
    });
    mats.set(id, m);
    return m;
  }
  const tex = new THREE.TextureLoader().load(url);
  tex.magFilter = THREE.NearestFilter;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  mats.set(id, m);
  return m;
}

export function showHand(o, id) {
  id = +id || 0;
  if (o.handId === id && (o.handMesh || !id)) return;
  const arm = o.mesh && o.mesh.userData && o.mesh.userData.armR;
  if (!arm) return;
  if (o.handMesh) { arm.remove(o.handMesh); o.handMesh = null; }
  o.handId = id;
  if (!id) return;
  const m = matOf(id);
  if (!m) { o.handId = -1; return; }
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(0, -0.62, -0.2);
  mesh.rotation.y = Math.PI / 2;
  arm.add(mesh);
  o.handMesh = mesh;
}

const shGeo = new THREE.BoxGeometry(0.06, 0.42, 0.34), shMat = new THREE.MeshLambertMaterial({ color: 0x9a7040 });
export function showShield(o, code) {
  const arm = o.mesh && o.mesh.userData && o.mesh.userData.armL;
  if (!arm) return;
  if (!code) { if (o.shMesh) { arm.remove(o.shMesh); o.shMesh = null; } return; }
  if (!o.shMesh) { o.shMesh = new THREE.Mesh(shGeo, shMat); arm.add(o.shMesh); }
  o.shMesh.position.set(code === 2 ? 0.0 : -0.1, -0.6, code === 2 ? -0.28 : 0);
  o.shMesh.rotation.y = code === 2 ? Math.PI / 2 : 0;
}

const bobGeo = new THREE.SphereGeometry(0.07, 8, 6), bobMat = new THREE.MeshBasicMaterial({ color: 0xe53935 });
export function showBob(o, fl, parent) {
  if (!fl) { if (o.bob) { parent.remove(o.bob); o.bob = null; } return; }
  const [x, y, z] = String(fl).split(',').map(Number);
  if (!o.bob) { o.bob = new THREE.Mesh(bobGeo, bobMat); parent.add(o.bob); }
  o.bob.position.set(x, y, z);
}
