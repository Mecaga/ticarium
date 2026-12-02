import { iconURL } from '../world/textures.js';

// Avatarın sağ koluna eldeki eşyayı takar. Geometri ortak, materyal eşya başına bir kez.
const geo = new THREE.PlaneGeometry(0.36, 0.36);
const mats = new Map();

function matOf(id) {
  if (mats.has(id)) return mats.get(id);
  const url = iconURL(id);
  if (!url) return null;   // ikon henüz hazır değil, sonraki güncellemede denenir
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
  if (!m) { o.handId = -1; return; }   // sonra tekrar denenir
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(0, -0.62, -0.2);
  mesh.rotation.y = Math.PI / 2;
  arm.add(mesh);
  o.handMesh = mesh;
}
