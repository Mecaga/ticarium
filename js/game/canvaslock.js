import { G } from '../core/state.js';
import { lockedCells } from './bigcanvas.js';
const grp = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color: 0x000000 });
let keyS = '';
setInterval(() => {
  if (!G.scene) return; if (!grp.parent) G.scene.add(grp);
  const s = [...lockedCells()].sort().join('|'); if (s === keyS) return; keyS = s;
  grp.clear();
  let raw = []; try { raw = JSON.parse(localStorage.getItem('bd_cvlock_' + ((G.room && (G.room.wid || G.room.code)) || 'x')) || '[]'); } catch (e) {}
  for (const L of raw) {
    const P = L.c.map(c => c.split('_').map(Number)), xs = P.map(p => p[0]), ys = P.map(p => p[1]), zs = P.map(p => p[2]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1;
    const g = new THREE.BufferGeometry(), v = [], e = 0.02;
    const ar = (a, b) => v.push(...a, ...b);
    const C = [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
    for (const [i, j] of [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]) ar(C[i], C[j]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); grp.add(new THREE.LineSegments(g, mat));
  }
}, 1000);
