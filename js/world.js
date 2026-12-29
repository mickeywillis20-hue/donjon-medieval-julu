// Le monde du donjon : grille 24×24 cases (1 case = 4 m), salles posées par l'éditeur,
// murs et portes automatiques autour des salles, ponts au-dessus du gouffre, lagune souterraine.
import * as THREE from 'three';
import { PALETTE } from './textures.js';
import { add, geo, scaleBoxUV, scaleCylUV, mergeGeos } from './materials.js';
import { ROOM_TYPES, isRoomType } from './catalog.js';
import { fbm, valueNoise, mulberry32, clamp } from './noise.js';

export const GRID = 24;
export const TILE = 4;
export const HALF = (GRID * TILE) / 2;
export const WALL_H = 5.4;
export const WATER_Y = -0.1;
export const ABYSS_Y = -0.32;
const ABYSS_DEPTH = -4.5;

export function cellCenter(cx, cz) { return { x: (cx - GRID / 2 + 0.5) * TILE, z: (cz - GRID / 2 + 0.5) * TILE }; }
export function worldToCell(x, z) { return { cx: Math.floor(x / TILE + GRID / 2), cz: Math.floor(z / TILE + GRID / 2) }; }

// ---------------------------------------------------------------------------
// Grille logique de la carte (construite à partir des salles enregistrées)
// ---------------------------------------------------------------------------
function makeCell() {
  return { room: -1, type: 'vide', roomKind: null, walk: false, water: false, height: 0, bridge: false, abyss: false, wallN: false, wallS: false, wallE: false, wallW: false, door: null, wet: false, roofed: false };
}

function carveRoom(G, r) {
  const def = ROOM_TYPES[r.type];
  const w = r.w || def.w, d = r.d || def.d;
  const x0 = r.cx - Math.floor(w / 2), z0 = r.cz - Math.floor(d / 2);
  // la salle doit tenir entièrement dans la grille
  const bx0 = Math.max(0, x0), bz0 = Math.max(0, z0);
  const bx1 = Math.min(GRID - 1, x0 + w - 1), bz1 = Math.min(GRID - 1, z0 + d - 1);
  for (let z = bz0; z <= bz1; z++) {
    for (let x = bx0; x <= bx1; x++) {
      const c = G[z][x];
      if (c.room !== -1 && c.type !== 'couloir' && r.type === 'couloir') continue; // un couloir ne casse pas une salle
      c.room = r.id; c.type = r.type; c.roomKind = r.type;
      c.walk = true; c.height = r.height || 0;
      c.water = r.type === 'lagune';
      c.bridge = r.type === 'pont';
      c.abyss = r.type === 'pont';
      c.wet = r.type === 'lagune' || r.type === 'pont';
      c.roofed = r.type !== 'lagune';
      c.wallN = c.wallS = c.wallE = c.wallW = false; c.door = null;
      c.photoCx = x0; c.photoCz = z0;
    }
  }
  return { x0, z0, x1: x0 + w - 1, z1: z0 + d - 1 };
}

export function gridWalk(G, cx, cz) {
  if (cx < 0 || cz < 0 || cx >= GRID || cz >= GRID) return false;
  const c = G[cz][cx];
  if (!c.walk) return false;
  if (c.wallN || c.wallS || c.wallE || c.wallW) {
    // les murs ne bloquent pas entièrement : on laisse passer par les portes


  }
  return true;
}

function computeWalls(G) {
  // Un mur est posé sur chaque bord de case de salle qui touche une case non-salle (ou le bord du monde).
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
    const c = G[z][x];
    if (!c.walk) continue;
    if (c.type === 'pont' || c.type === 'lagune') continue;
    const n = z > 0 ? G[z - 1][x] : null;
    const s = z < GRID - 1 ? G[z + 1][x] : null;
    const e = x < GRID - 1 ? G[z][x + 1] : null;
    const w = x > 0 ? G[z][x - 1] : null;
    if (!n || !n.walk) c.wallN = true;
    if (!s || !s.walk) c.wallS = true;
    if (!e || !e.walk) c.wallE = true;
    if (!w || !w.walk) c.wallW = true;
  }
  // Portes : entre deux salles différentes, au milieu de la frontière commune.
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
    const c = G[z][x];
    if (!c.walk || c.type === 'pont' || c.type === 'lagune') continue;
    if (x < GRID - 1) {
      const o = G[z][x + 1];
      if (o.walk && o.room !== c.room && o.type !== 'pont' && o.type !== 'lagune' && c.wallE && o.wallW) {
        // porte uniquement si c'est le milieu du mur partagé (1 porte par paire de salles)
        const isMidRow = (z === 0 || G[z - 1][x].room !== c.room || G[z - 1][x + 1].room !== o.room) && (z === GRID - 1 || G[z + 1][x].room !== c.room || G[z + 1][x + 1].room !== o.room);
        if (isMidRow || !o.door) { c.wallE = false; o.wallW = false; c.door = c.door || 'E'; o.door = o.door || 'W'; }
      }
    }
    if (z < GRID - 1) {
      const o = G[z + 1][x];
      if (o.walk && o.room !== c.room && o.type !== 'pont' && o.type !== 'lagune' && c.wallS && o.wallN) {
        const isMidCol = (x === 0 || G[z][x - 1].room !== c.room || G[z + 1][x - 1].room !== o.room) && (x === GRID - 1 || G[z][x + 1].room !== c.room || G[z + 1][x + 1].room !== o.room);
        if (isMidCol || !o.door) { c.wallS = false; o.wallN = false; c.door = c.door || 'S'; o.door = o.door || 'N'; }
      }
    }
  }
}

export function buildGrid(items) {
  const G = [];
  for (let z = 0; z < GRID; z++) { const row = []; for (let x = 0; x < GRID; x++) row.push(makeCell()); G.push(row); }
  const rooms = items.filter(it => it.kind === 'room');
  for (const r of rooms) {
    if (!ROOM_TYPES[r.type]) continue;
    carveRoom(G, r);
    if (r.roomEdits && r.roomEdits.length) {
      for (const e of r.roomEdits) { if (G[e.cz] && G[e.cz][e.cx]) { G[e.cz][e.cx].type = e.type; } }
    }
  }
  computeWalls(G);
  return G;
}

// ---------------------------------------------------------------------------
// Construction des géométries du donjon (murs fusionnés pour la fluidité sur téléphone)
// ---------------------------------------------------------------------------
function wallGeo() {
  return mergeGeos([
    { geo: scaleBoxUV(new THREE.BoxGeometry(TILE, WALL_H, 0.62), TILE / 2.2, WALL_H / 2.2), p: [TILE / 2, WALL_H / 2, 0] }
  ]);
}

function floorGeo() {
  const b = scaleBoxUV(new THREE.BoxGeometry(TILE, 0.4, TILE), TILE / 2.6, TILE / 2.6);
  b.translate(TILE / 2, -0.2, TILE / 2);
  return b;
}

function buildWalls(G, S) {
  const list = [];
  const addPiece = (g, x, y, z, ry) => {
    g.rotateY(ry); g.translate(x, y, z);
    list.push({ geo: g });
  };
  const base = wallGeo();
  // murs nord/sud : le mur est placé le long du bord de la case
  const piece = (px, pz, ry) => {
    const g = base.clone();
    addPiece(g, px, 0, pz, ry);
  };
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
    const c = G[z][x];
    if (!c.wallN && !c.wallS && !c.wallE && !c.wallW) continue;
    const cx = (x - GRID / 2) * TILE, cz = (z - GRID / 2) * TILE;
    if (c.wallN) piece(cx + TILE / 2, cz, 0);
    if (c.wallS) piece(cx + TILE / 2, cz + TILE, 0);
    if (c.wallW) piece(cx, cz + TILE / 2, Math.PI / 2);
    if (c.wallE) piece(cx + TILE, cz + TILE / 2, Math.PI / 2);
  }
  const merged = mergeGeos(list);
  const mesh = new THREE.Mesh(merged, S.stone);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

function buildFloors(G, S) {
  const grp = new THREE.Group();
  const slabs = [];
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
    const c = G[z][x];
    if (!c.walk) continue;
    const wx = (x - GRID / 2) * TILE, wz = (z - GRID / 2) * TILE;
    if (c.type === 'pont') {
      // tablier de bois au-dessus du gouffre
      const deck = add(grp, scaleBoxUV(new THREE.BoxGeometry(TILE, 0.22, TILE * 0.62), 1.2, 0.3), S.wood, wx + TILE / 2, 0.06, wz + TILE / 2);
      deck.receiveShadow = true; deck.castShadow = true;
      for (const s of [-1, 1]) {
        add(grp, new THREE.BoxGeometry(TILE, 0.14, 0.14), S.woodDark, wx + TILE / 2, 1.0, wz + TILE / 2 + s * TILE * 0.3);
        for (const ox of [-1.3, 0, 1.3]) add(grp, new THREE.BoxGeometry(0.14, 1.05, 0.14), S.woodDark, wx + TILE / 2 + ox, 0.5, wz + TILE / 2 + s * TILE * 0.3);
      }
      continue;
    }
    if (c.type === 'lagune') continue; // l'eau est dessinée à part
    if (c.type === 'escalier') {
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        add(grp, scaleBoxUV(new THREE.BoxGeometry(TILE, 0.45, TILE / steps), TILE / 2.6, 0.4), S.floor, wx + TILE / 2, 0.22 + i * 0.42, wz + TILE / steps * (i + 0.5));
      }
      continue;
    }
    const f = add(grp, floorGeo(), c.wet ? S.floorWet : S.floor, wx, 0, wz);
    f.receiveShadow = true; f.castShadow = false;
    slabs.push(f);
  }
  return grp;
}

function buildCeilings(G, S) {
  // voûtes au-dessus des salles (plafonds à caissons simples) pour l'ambiance « donjon »
  const list = [];
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
    const c = G[z][x];
    if (!c.walk || c.type === 'pont' || c.type === 'lagune' || c.type === 'escalier' || !c.roofed) continue;
    const wx = (x - GRID / 2) * TILE, wz = (z - GRID / 2) * TILE;
    const ceil = scaleBoxUV(new THREE.BoxGeometry(TILE, 0.35, TILE), TILE / 2.4, TILE / 2.4);
    ceil.translate(wx + TILE / 2, WALL_H + 0.18, wz + TILE / 2);
    list.push({ geo: ceil });
  }
  if (!list.length) return null;
  const mesh = new THREE.Mesh(mergeGeos(list), S.stoneDark);
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  return mesh;
}

// Lagune : plan d'eau réfléchissante (shader repris du jeu existant, avec reflet planaire).
function buildWater(G, S, waterShaderMat) {
  const pts = [];
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) if (G[z][x].walk && G[z][x].type === 'lagune') pts.push([x, z]);
  if (!pts.length) return null;
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const [x, z] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  // Un seul plan d'eau couvrant la lagune (légèrement plus grand que la zone d'eau)
  const w = (maxX - minX + 1) * TILE, d = (maxZ - minZ + 1) * TILE;
  const geo = new THREE.PlaneGeometry(w, d, 24, 24);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, waterShaderMat);
  mesh.position.set((minX - GRID / 2) * TILE + w / 2, WATER_Y, (minZ - GRID / 2) * TILE + d / 2);
  mesh.receiveShadow = true;
  mesh.renderOrder = 2;
  mesh.userData.water = { minX: (minX - GRID / 2) * TILE, maxX: (minX - GRID / 2) * TILE + w, minZ: (minZ - GRID / 2) * TILE, maxZ: (minZ - GRID / 2) * TILE + d };
  return mesh;
}

function buildAbyss(G, S) {
  const hasAbyss = G.some(row => row.some(c => c.abyss));
  if (!hasAbyss) return null;
  const grp = new THREE.Group();
  // fond très sombre sous les ponts
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(GRID * TILE, GRID * TILE), S.abyss);
  plane.rotation.x = -Math.PI / 2; plane.position.y = ABYSS_DEPTH;
  grp.add(plane);
  // piliers de pierre sous les ponts + eau noire
  for (let z = 0; z < GRID; z++) for (let x = 0; x < GRID; x++) {
    if (!G[z][x].bridge) continue;
    const wx = (x - GRID / 2) * TILE, wz = (z - GRID / 2) * TILE;
    for (const ox of [0.8, TILE - 0.8]) for (const oz of [TILE * 0.3, TILE * 0.7]) {
      add(grp, scaleCylUV(new THREE.CylinderGeometry(0.32, 0.42, 4.6, 7), 1.5, 2.4), S.stoneDark, wx + ox, -2.4, wz + oz);
    }
    // eau sombre au fond du gouffre
    const w = add(grp, new THREE.PlaneGeometry(TILE, TILE * 0.7), S.abyss, wx + TILE / 2, ABYSS_Y, wz + TILE / 2, -Math.PI / 2, 0, 0);
    w.receiveShadow = false; w.castShadow = false;
  }
  return grp;
}

// ---------------------------------------------------------------------------
// Environnement : caverne rocheuse, sol, ciel et rochers
// ---------------------------------------------------------------------------
export function buildEnvironment(scene, S, tex) {
  const env = new THREE.Group();
  scene.add(env);

  // Sol de la caverne autour du donjon (sable / terre claire, procédural)
  const groundGeo = new THREE.PlaneGeometry(360, 360, 150, 150);
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const r = Math.hypot(x, z);
    const h = (fbm(x * 0.014 + 3.1, z * 0.014 - 1.7, 4) - 0.5) * 7.5 * clamp((r - 16) / 24, 0, 1)
            + (fbm(x * 0.05 + 7.0, z * 0.05 + 2.0, 3) - 0.5) * 1.1 * clamp((r - 10) / 12, 0, 1);
    gp.setY(i, h - 0.32);
  }
  groundGeo.computeVertexNormals();
  groundGeo.setAttribute('uv2', groundGeo.attributes.uv.clone());
  const ground = new THREE.Mesh(groundGeo, S.ground);
  ground.receiveShadow = true;
  env.add(ground);

  // Anneau de rochers autour du donjon : « dents » de caverne déformées par le bruit procédural
  const rng = mulberry32(20241229);
  const rockGrp = new THREE.Group(); env.add(rockGrp);
  const rockGeos = [];
  for (let i = 0; i < 7; i++) rockGeos.push(geo('rock' + i, () => {
    const g = new THREE.IcosahedronGeometry(1.35, 2);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      const n = 0.7 + 0.55 * valueNoise(x * 1.6 + i * 3.1, z * 1.6 + y * 0.9 - i) + 0.18 * valueNoise(x * 4.3 - i, y * 4.3 + z * 2.5);
      p.setXYZ(j, x * n, y * n * 0.85, z * n);
    }
    g.computeVertexNormals();
    g.setAttribute('uv2', g.attributes.uv.clone());
    return g;
  }));
  const ringR = HALF + 14;
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + (rng() - 0.5) * 0.09;
    const r = ringR + rng() * 12;
    const s = 2.2 + rng() * 4.2;
    const rk = new THREE.Mesh(rockGeos[i % rockGeos.length], S.rock);
    rk.position.set(Math.cos(a) * r, -0.6 + rng() * 1.6 + s * 0.32, Math.sin(a) * r);
    rk.rotation.set(rng() * 0.5, rng() * 6.28, rng() * 0.5);
    rk.scale.set(s * (0.8 + rng() * 0.5), s * (0.75 + rng() * 0.7), s * (0.8 + rng() * 0.5));
    rk.castShadow = true; rk.receiveShadow = true;
    rockGrp.add(rk);
  }
  // quelques gros rochers plus lointains pour fermer l'horizon
  for (let i = 0; i < 18; i++) {
    const a = rng() * Math.PI * 2, r = ringR + 24 + rng() * 30, s = 6 + rng() * 9;
    const rk = new THREE.Mesh(rockGeos[i % rockGeos.length], S.rock);
    rk.position.set(Math.cos(a) * r, s * 0.28 - 0.5, Math.sin(a) * r);
    rk.rotation.set(rng() * 0.4, rng() * 6.28, rng() * 0.4);
    rk.scale.set(s, s * (0.7 + rng() * 0.6), s);
    rk.castShadow = false; rk.receiveShadow = true;
    rockGrp.add(rk);
  }

  // Ciel : grande sphère avec la texture HDR procédurale (fin de journée)
  const skyGeo = new THREE.SphereGeometry(240, 40, 24);
  const skyMat = new THREE.MeshBasicMaterial({ map: tex.sky, side: THREE.BackSide, fog: false, depthWrite: false });
  tex.sky.mapping = THREE.EquirectangularReflectionMapping;
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  env.add(sky);

  // Soleil visible (disque lumineux bas sur l'horizon) + nuages procéduraux simples
  const sunMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.5), transparent: true, opacity: 0.9, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 28), sunMat);
  sun.position.set(150 * 0.55, 150 * 0.42, 150 * 0.6);
  sun.lookAt(0, 1.5, 0);
  sun.renderOrder = -9;
  env.add(sun);

  return { env, sky, ground, rockGrp };
}

// ---------------------------------------------------------------------------
// Assemble le donjon complet à partir de la liste d'éléments
// ---------------------------------------------------------------------------
export function buildDungeon(items, S, tex, waterShaderMat) {
  const G = buildGrid(items);
  const group = new THREE.Group();
  group.name = 'dungeon';
  const walls = buildWalls(G, S);
  group.add(walls);
  group.add(buildFloors(G, S));
  const ceil = buildCeilings(G, S);
  if (ceil) group.add(ceil);
  const abyss = buildAbyss(G, S);
  if (abyss) group.add(abyss);
  const water = buildWater(G, S, waterShaderMat);
  if (water) group.add(water);
  return { G, group, water, walls };
}

export function defaultDungeon() {
  // Donjon de départ : toutes les salles du catalogue, reliées, avec un parcours complet.
  const rooms = [
    { id: 'r1', kind: 'room', type: 'entree',   cx: 4,  cz: 20, w: 3, d: 3 },
    { id: 'r2', kind: 'room', type: 'couloir',  cx: 8,  cz: 20, w: 4, d: 1 },
    { id: 'r3', kind: 'room', type: 'salle',    cx: 12, cz: 20, w: 5, d: 5 },
    { id: 'r4', kind: 'room', type: 'couloir',  cx: 12, cz: 16, w: 1, d: 4 },
    { id: 'r5', kind: 'room', type: 'pont',     cx: 12, cz: 13, w: 3, d: 3 },
    { id: 'r6', kind: 'room', type: 'couloir',  cx: 12, cz: 10, w: 1, d: 2 },
    { id: 'r7', kind: 'room', type: 'trone',    cx: 11, cz: 6,  w: 5, d: 5 },
    { id: 'r8', kind: 'room', type: 'couloir',  cx: 7,  cz: 6,  w: 4, d: 1 },
    { id: 'r9', kind: 'room', type: 'tresor',   cx: 3,  cz: 6,  w: 3, d: 3 },
    { id: 'r10', kind: 'room', type: 'couloir', cx: 3,  cz: 9,  w: 1, d: 4 },
    { id: 'r11', kind: 'room', type: 'cachot',  cx: 3,  cz: 12, w: 3, d: 3 },
    { id: 'r12', kind: 'room', type: 'couloir', cx: 7,  cz: 12, w: 4, d: 1 },
    { id: 'r13', kind: 'room', type: 'lagune',  cx: 20, cz: 8,  w: 5, d: 5 },
    { id: 'r14', kind: 'room', type: 'couloir', cx: 16, cz: 8,  w: 3, d: 1 },
    { id: 'r15', kind: 'room', type: 'escalier',cx: 18, cz: 12, w: 2, d: 2 },
    { id: 'r16', kind: 'room', type: 'couloir', cx: 18, cz: 15, w: 1, d: 3 }
  ];
  const items = rooms.map(r => ({ ...r, kind: 'room' }));
  // Éléments de départ (id générés simplement)
  let n = 100;
  const el = (type, x, y, z, extra = {}) => ({ id: 'd' + (n++), kind: 'item', type, x, y, z, rot: 0, scale: 1, ...extra });
  // Salle du trône (9..13, 4..8) : tapis, trône, brasiers, boss, porte de sortie
  items.push(el('tapisserie', 9, 1.4, 2, { rot: 0 }));
  items.push(el('portrait', 13, 1.5, 4.5)); items.push(el('portrait', 9, 1.5, 7.5));
  items.push(el('brasier', 10.6, 0, 5.0)); items.push(el('brasier', 13.4, 0, 5.0));
  items.push(el('boss', 11.6, 0, 4.6));
  items.push(el('sortie', 12, 0, 4.8));
  // Grande salle (10..14, 18..22) : colonnes, torches, piques, caisses, gobelins, squelette
  for (const [x, z] of [[10.2, 18.2], [13.8, 18.2], [10.2, 21.8], [13.8, 21.8]]) items.push(el('colonne', x, 0, z));
  items.push(el('torche', 13.8, 2.4, 20)); items.push(el('torche', 10.2, 2.4, 20));
  items.push(el('piques', 12, 0, 19.5)); items.push(el('piques', 12, 0, 21.5));
  items.push(el('caisse', 12, 0, 20));
  items.push(el('gobelin', 11, 0, 19)); items.push(el('gobelin', 13, 0, 21));
  items.push(el('squelette', 12, 0, 18.6));
  items.push(el('toile', 10.2, 0.2, 17.8));
  // Salle au trésor (3..5, 4..6) : coffres, or, clés, chauve-souris
  items.push(el('coffre', 4, 0, 5, { lock: 1 }));
  items.push(el('or', 3.4, 0, 6.2)); items.push(el('or', 5.6, 0, 6.2));
  items.push(el('cle', 4, 0, 6.4));
  items.push(el('chauve_souris', 4.4, 1.9, 4.6));
  // Cachot (3..5, 11..13) : tonneaux, squelette, dalle
  items.push(el('tonneau', 3.4, 0, 11.4)); items.push(el('tonneau', 5.6, 0, 11.4));
  items.push(el('squelette', 4.4, 0, 12.6));
  items.push(el('dalle', 4, 0, 12.2));
  // Pont (11..13, 12..14) : rien sur le tablier, dragon de l'autre côté
  items.push(el('dragon', 12, 0, 10.6));
  // Lagune (18..22, 6..8) : vitrail, dragon, or
  items.push(el('vitrail', 22, 2.2, 8));
  items.push(el('dragon', 20, 0, 8.0));
  items.push(el('or', 19, 0, 6.6)); items.push(el('or', 21, 0, 6.6));
  // Escalier (17..18, 11..12) : ras
  items.push(el('torche', 17.2, 2.4, 11.2));
  // Entrée : herbes et torche pour commencer
  items.push(el('herbes', 4.4, 0, 19.4));
  items.push(el('torche', 5.6, 2.4, 19.2));
  return items;
}
