// Grille du donjon et murs automatiques.
// - Chaque salle posée occupe des cases de la grille (24 × 24 cases de 4 m).
// - Les murs sont construits tout seuls autour des cases occupées.
// - Une porte apparaît entre deux salles différentes ; le reste de la frontière est un mur.
// - La lagune reçoit un plan d'eau (reflet planaire géré dans main.js) et le pont un gouffre sombre.
import * as THREE from 'three';
import { ROOM_TYPES } from './catalog.js';
import { add, geo, scaleBoxUV, scaleCylUV, mergeGeos } from './materials.js';

export const GRID = 24;
export const TILE = 4;
export const WALL_H = 4.8;
export const WATER_Y = -0.1;      // surface de la lagune souterraine
export const ABYSS_Y = -0.32;     // fond noir du gouffre sous le pont
export const WORLD_HALF = GRID * TILE / 2;

export function cellToWorld(c, r) {
  return { x: (c - GRID / 2 + 0.5) * TILE, z: (r - GRID / 2 + 0.5) * TILE };
}
export function worldToCell(x, z) {
  return { c: Math.floor(x / TILE + GRID / 2), r: Math.floor(z / TILE + GRID / 2) };
}
export function inGrid(c, r) { return c >= 0 && r >= 0 && c < GRID && r < GRID; }

// Emprise d'une salle : la rotation à 90° échange largeur et profondeur.
export function footprint(room) {
  const t = ROOM_TYPES[room.type];
  if (!t) return { w: 1, d: 1 };
  const quarter = Math.abs(Math.sin(room.rotY || 0)) > 0.7;
  return (quarter && t.w !== t.d) ? { w: t.d, d: t.w } : { w: t.w, d: t.d };
}

// Liste des cases couvertes par une salle centrée sur (cx, cz)
export function cellsOf(room) {
  const fp = footprint(room);
  const c0 = room.cx - Math.floor(fp.w / 2), r0 = room.cz - Math.floor(fp.d / 2);
  const out = [];
  for (let r = r0; r < r0 + fp.d; r++) for (let c = c0; c < c0 + fp.w; c++) out.push([c, r]);
  return out;
}

// Construit la grille d'occupation à partir des salles (les cases déjà prises sont ignorées).
export function buildGrid(rooms) {
  const roomAt = new Int16Array(GRID * GRID);
  const typeAt = new Array(GRID * GRID).fill(null);
  const roomEntries = [null]; // index 1..n → entrée salle
  rooms.forEach((room) => {
    if (!ROOM_TYPES[room.type]) return;
    const id = roomEntries.length;
    let used = false;
    for (const [c, r] of cellsOf(room)) {
      if (!inGrid(c, r)) continue;
      const i = r * GRID + c;
      if (roomAt[i]) continue;
      roomAt[i] = id; typeAt[i] = room.type; used = true;
    }
    if (used) roomEntries.push(room); else roomEntries.push(room);
  });
  return { roomAt, typeAt, roomEntries };
}

export function occupied(grid, c, r) {
  return inGrid(c, r) && grid.roomAt[r * GRID + c] > 0;
}

// Le personnage (cercle de rayon r) peut-il se tenir à (x, z) ? On teste 5 points.
export function gridWalk(grid, x, z, r) {
  const pts = [[x, z], [x + r, z], [x - r, z], [x, z + r], [x, z - r]];
  for (const [px, pz] of pts) {
    const c = Math.floor(px / TILE + GRID / 2), rr = Math.floor(pz / TILE + GRID / 2);
    if (!occupied(grid, c, rr)) return false;
  }
  return true;
}

// Peut-on poser une salle ici (toutes les cases libres et dans la grille) ?
export function canPlaceRoom(grid, room, ignoreEntry) {
  const fp = footprint(room);
  const c0 = room.cx - Math.floor(fp.w / 2), r0 = room.cz - Math.floor(fp.d / 2);
  // cases appartenant à cette même salle (si on la déplace) : on les ignore
  const own = new Set();
  if (ignoreEntry) for (const [c, r] of cellsOf(ignoreEntry)) own.add(r * GRID + c);
  for (let r = r0; r < r0 + fp.d; r++) {
    for (let c = c0; c < c0 + fp.w; c++) {
      if (!inGrid(c, r)) return false;
      const i = r * GRID + c;
      if (grid.roomAt[i] && !own.has(i)) return false;
    }
  }
  return true;
}

// ------------------------------------------------------------------ Construction visuelle du donjon
function wallGeo() {
  // mur + plinthe + corniche fondus en une seule géométrie (un seul dessin par mur)
  return geo('dWall', () => {
    const wall = new THREE.BoxGeometry(TILE + 0.16, WALL_H, 0.6);
    wall.translate(0, WALL_H / 2, 0); scaleBoxUV(wall, 1.15, 1.35);
    const plinth = new THREE.BoxGeometry(TILE + 0.2, 0.55, 0.82);
    plinth.translate(0, 0.275, 0); scaleBoxUV(plinth, 1.15, 0.35);
    const cornice = new THREE.BoxGeometry(TILE + 0.3, 0.32, 0.86);
    cornice.translate(0, WALL_H - 0.16, 0); scaleBoxUV(cornice, 1.15, 0.3);
    return mergeGeos([{ geo: wall }, { geo: plinth }, { geo: cornice }]);
  });
}
function floorGeo() {
  return geo('dFloor', () => {
    const g = new THREE.BoxGeometry(TILE, 0.4, TILE);
    g.translate(0, -0.2, 0);
    scaleBoxUV(g, 1.25, 1.25);
    return g;
  });
}
function plankGeo() {
  return geo('dPlank', () => {
    const g = new THREE.BoxGeometry(0.82, 0.2, TILE - 0.1);
    scaleBoxUV(g, 0.4, 1.1);
    return g;
  });
}
function railGeo() {
  return geo('dRail', () => {
    const g = new THREE.BoxGeometry(TILE, 0.12, 0.14);
    scaleBoxUV(g, 0.6, 0.2);
    return g;
  });
}
function postGeo() {
  return geo('dPost', () => {
    const g = new THREE.BoxGeometry(0.22, 1.1, 0.22);
    g.translate(0, 0.55, 0);
    return g;
  });
}

// Porte automatique : deux montants + linteau en bois clouté, passage libre au milieu.
function buildDoor(M) {
  const g = new THREE.Group();
  const jamb = geo('doorJamb', () => { const b = new THREE.BoxGeometry(0.55, 3.5, 0.85); b.translate(0, 1.75, 0); scaleBoxUV(b, 0.35, 0.8); return b; });
  const lintel = geo('doorLintel', () => { const b = new THREE.BoxGeometry(3.9, 0.8, 1.0); b.translate(0, 3.9, 0); scaleBoxUV(b, 0.7, 0.35); return b; });
  add(g, jamb, M.stoneDark, -1.55, 0, 0);
  add(g, jamb, M.stoneDark, 1.55, 0, 0);
  add(g, lintel, M.woodDark, 0, 0, 0);
  // vantaux ouverts, repliés contre les montants
  const leaf = geo('doorLeaf', () => { const b = new THREE.BoxGeometry(0.16, 3.1, 1.35); b.translate(0, 1.55, 0.68); scaleBoxUV(b, 0.2, 0.7); return b; });
  const l1 = add(g, leaf, M.wood, -1.25, 0, 0, 0, -1.15, 0);
  const l2 = add(g, leaf, M.wood, 1.25, 0, 0, 0, Math.PI + 1.15, 0);
  l1.castShadow = false; l2.castShadow = false;
  // ferrures dorées
  const band = geo('doorBand', () => new THREE.BoxGeometry(0.19, 0.16, 1.1));
  add(g, band, M.iron, -1.25, 2.2, 0, 0, -1.15, 0);
  add(g, band, M.iron, 1.25, 2.2, 0, 0, Math.PI + 1.15, 0);
  return g;
}

export function buildDungeon(rooms, grid, M) {
  const group = new THREE.Group();
  group.name = 'dungeon';
  const { roomAt, typeAt } = grid;
  const occ = (c, r) => occupied(grid, c, r);

  // 1) récolte des frontières : murs (vide ou autre salle) et portes (une seule par paire de salles)
  const DIRS = [[0, -1, 0], [1, 0, Math.PI / 2], [0, 1, 0], [-1, 0, Math.PI / 2]];
  const edges = [];
  const pairEdges = new Map();
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const idx = r * GRID + c;
      if (!roomAt[idx]) continue;
      for (const [dc, dr, ry] of DIRS) {
        const nc = c + dc, nr = r + dr;
        const nidx = nr * GRID + nc;
        const same = occ(nc, nr) && roomAt[nidx] === roomAt[idx];
        if (same) continue;
        const kind = occ(nc, nr) ? 'door' : 'wall';
        const e = { c, r, dc, dr, ry, kind, type: typeAt[idx], id: roomAt[idx], nid: occ(nc, nr) ? roomAt[nidx] : 0 };
        edges.push(e);
        if (kind === 'door') {
          const key = Math.min(e.id, e.nid) + '-' + Math.max(e.id, e.nid);
          if (!pairEdges.has(key)) pairEdges.set(key, []);
          pairEdges.get(key).push(e);
        }
      }
    }
  }
  // choix de la porte : l'arête du milieu pour chaque paire de salles
  const doorSet = new Set();
  for (const list of pairEdges.values()) {
    list.sort((a, b) => (a.dc !== 0 ? a.r - b.r : a.c - b.c));
    doorSet.add(list[Math.floor((list.length - 1) / 2)]);
  }

  // 2) sols, ponts, lagune
  let lag = null, bridge = null;
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const idx = r * GRID + c;
      if (!roomAt[idx]) continue;
      const type = typeAt[idx];
      const p = cellToWorld(c, r);
      const box = (min, max, pt) => { if (!pt) return { minC: c, maxC: c, minR: r, maxR: r }; pt.minC = Math.min(pt.minC, c); pt.maxC = Math.max(pt.maxC, c); pt.minR = Math.min(pt.minR, r); pt.maxR = Math.max(pt.maxR, r); return pt; };

      if (type === 'pont') {
        // tablier de planches au-dessus du gouffre
        for (let i = 0; i < 4; i++) {
          const m = add(group, plankGeo(), M.wood, p.x - 1.42 + i * 0.95, -0.1, p.z);
          m.receiveShadow = true;
        }
        // poutres sous le tablier
        add(group, geo('dBeamX', () => { const b = new THREE.BoxGeometry(TILE, 0.22, 0.3); return b; }), M.woodDark, p.x, -0.3, p.z - 1.55, 0, 0, 0);
        add(group, geo('dBeamX', () => { const b = new THREE.BoxGeometry(TILE, 0.22, 0.3); return b; }), M.woodDark, p.x, -0.3, p.z + 1.55, 0, 0, 0);
        bridge = box(0, 0, bridge);
      } else if (type === 'lagune') {
        // sol mouillé, un peu plus bas que le reste
        const m = add(group, floorGeo(), M.floorWet, p.x, -0.32, p.z);
        m.receiveShadow = true;
        lag = box(0, 0, lag);
      } else {
        const m = add(group, floorGeo(), M.floor, p.x, 0, p.z);
        m.receiveShadow = true; m.castShadow = false;
      }

      // escalier décoratif : quelques marches de pierre sur le côté
      if (type === 'escalier') {
        for (let i = 0; i < 4; i++) {
          const st = add(group, geo('dStep', () => { const b = new THREE.BoxGeometry(1.1, 0.18, 3.0); scaleBoxUV(b, 0.4, 1.0); return b; }), M.stoneDark, p.x - 1.4 + i * 0.9, 0.09 + i * 0.16, p.z - 0.2 * (3 - i));
          st.castShadow = true; st.receiveShadow = true;
        }
      }
    }
  }

  // 3) murs, portes, garde-corps du pont
  const wg = wallGeo(), rg = railGeo(), postg = postGeo();
  for (const e of edges) {
    const p = cellToWorld(e.c, e.r);
    const px = p.x + e.dc * (TILE / 2), pz = p.z + e.dr * (TILE / 2);
    if (e.kind === 'door' && doorSet.has(e)) {
      const d = buildDoor(M);
      d.position.set(px, 0, pz);
      d.rotation.y = e.ry; // mur le long de X → porte tournée de 90°
      group.add(d);
      continue;
    }
    if (e.type === 'pont' && e.kind === 'wall') {
      // garde-corps ajouré sur le côté du pont
      const rail = new THREE.Group();
      add(rail, rg, M.wood, 0, 0.95, 0);
      add(rail, rg, M.wood, 0, 0.55, 0);
      for (let i = -1; i <= 1; i++) add(rail, postg, M.woodDark, i * 1.75, 0, 0);
      rail.position.set(px, 0, pz); rail.rotation.y = e.ry;
      group.add(rail);
      continue;
    }
    const wall = add(group, wg, M.stone, px + e.dc * 0.06, 0, pz + e.dr * 0.06, 0, e.ry, 0);
    wall.name = 'wall';
  }

  // 4) gouffre sombre sous le pont (plan noir au niveau du sol, débordant d'une case)
  if (bridge) {
    const x0 = cellToWorld(bridge.minC, bridge.minR), x1 = cellToWorld(bridge.maxC, bridge.maxR);
    const w = (bridge.maxC - bridge.minC + 1 + 3) * TILE, d = (bridge.maxR - bridge.minR + 1 + 3) * TILE;
    const cx = (x0.x + x1.x) / 2, cz = (x0.z + x1.z) / 2;
    const pit = new THREE.Mesh(geo('dAbyss', () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }), M.abyss);
    pit.position.set(cx, ABYSS_Y, cz); pit.scale.set(w, 1, d);
    group.add(pit);
    // piliers de pierre sous les coins du pont
    const pil = geo('dBridgePillar', () => { const c = new THREE.CylinderGeometry(0.45, 0.6, 2.4, 8); scaleCylUV(c, 1, 1); return c; });
    for (let r = bridge.minR; r <= bridge.maxR; r += 2) {
      for (const c of [bridge.minC, bridge.maxC]) {
        const q = cellToWorld(c, r);
        add(group, pil, M.stoneDark, q.x - 1.8, -1.5, q.z - 1.5);
        add(group, pil, M.stoneDark, q.x + 1.8, -1.5, q.z + 1.5);
      }
    }
  }

  // 5) rectangle d'eau de la lagune (le maillage d'eau est créé par main.js)
  let waterRect = null;
  if (lag) {
    const a = cellToWorld(lag.minC, lag.minR), b = cellToWorld(lag.maxC, lag.maxR);
    waterRect = {
      x: (a.x + b.x) / 2, z: (a.z + b.z) / 2,
      w: (lag.maxC - lag.minC + 1) * TILE, d: (lag.maxR - lag.minR + 1) * TILE
    };
  }

  return { group, waterRect };
}
