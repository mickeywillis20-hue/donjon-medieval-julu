// Construction 3D des éléments du donjon : décor, pièges, trésors et créatures.
// Les textures peintes procédurales (portraits, tapisseries) sont dessinées dans des canvas.
import * as THREE from 'three';
import { add, geo, scaleBoxUV } from './materials.js';
import { createCreature } from './creatures.js';
import { hash2 } from './noise.js';

// ---- Petites textures peintes (portraits de rois et tapisseries) ----
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function paintPortrait(seed) {
  return canvasTexture(128, 160, (ctx, w, h) => {
    // fond
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2c1c12'); bg.addColorStop(1, '#120b07');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // cadre
    ctx.strokeStyle = '#b9882f'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.strokeStyle = '#ffd77a'; ctx.lineWidth = 2; ctx.strokeRect(11, 11, w - 22, h - 22);
    // cape
    ctx.fillStyle = seed % 2 ? '#6d1722' : '#1d3566';
    ctx.beginPath(); ctx.moveTo(24, h - 14); ctx.quadraticCurveTo(w / 2, h - 52, w - 24, h - 14); ctx.lineTo(w - 24, h - 6); ctx.lineTo(24, h - 6); ctx.closePath(); ctx.fill();
    // visage
    ctx.fillStyle = '#d9a678'; ctx.beginPath(); ctx.ellipse(w / 2, 70, 26, 32, 0, 0, Math.PI * 2); ctx.fill();
    // barbe
    ctx.fillStyle = seed % 3 === 0 ? '#e8e2d6' : '#4a2d17';
    ctx.beginPath(); ctx.moveTo(w / 2 - 24, 82); ctx.quadraticCurveTo(w / 2, 132, w / 2 + 24, 82); ctx.quadraticCurveTo(w / 2 + 10, 96, w / 2, 88); ctx.quadraticCurveTo(w / 2 - 10, 96, w / 2 - 24, 82); ctx.fill();
    // yeux et sourcils sévères
    ctx.fillStyle = '#1b110b'; ctx.fillRect(w / 2 - 16, 64, 10, 4); ctx.fillRect(w / 2 + 6, 64, 10, 4);
    ctx.strokeStyle = '#2b1a0e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(w / 2 - 19, 58); ctx.lineTo(w / 2 - 5, 62); ctx.moveTo(w / 2 + 19, 58); ctx.lineTo(w / 2 + 5, 62); ctx.stroke();
    // couronne
    ctx.fillStyle = '#f2bd43'; ctx.beginPath(); ctx.moveTo(w / 2 - 26, 44); ctx.lineTo(w / 2 - 28, 22); ctx.lineTo(w / 2 - 12, 34); ctx.lineTo(w / 2, 16); ctx.lineTo(w / 2 + 12, 34); ctx.lineTo(w / 2 + 28, 22); ctx.lineTo(w / 2 + 26, 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = seed % 2 ? '#d33' : '#36c'; ctx.beginPath(); ctx.arc(w / 2, 38, 4, 0, 7); ctx.fill();
    // craquelures
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) { const x = 14 + hash2(seed, i) * (w - 28), y = 14 + hash2(i, seed) * (h - 28); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (hash2(seed + i, 3) - 0.5) * 30, y + 12); ctx.stroke(); }
  });
}

function paintTapestry(seed) {
  return canvasTexture(96, 160, (ctx, w, h) => {
    // fond tissé
    ctx.fillStyle = '#5a1622'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { ctx.fillStyle = y % 8 ? 'rgba(255,200,120,.06)' : 'rgba(0,0,0,.12)'; ctx.fillRect(0, y, w, 2); }
    // bordure dorée
    ctx.strokeStyle = '#d9a63a'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, w - 8, h - 8);
    // blason central
    ctx.fillStyle = '#21386b'; ctx.beginPath(); ctx.moveTo(w / 2, 28); ctx.lineTo(w - 20, 48); ctx.lineTo(w - 20, 86); ctx.quadraticCurveTo(w / 2, 126, 20, 86); ctx.lineTo(20, 48); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f4c95a'; ctx.lineWidth = 3; ctx.stroke();
    // épée et tour
    ctx.fillStyle = '#e9e3d5'; ctx.fillRect(w / 2 - 3, 44, 6, 44); ctx.fillStyle = '#f4c95a'; ctx.fillRect(w / 2 - 13, 58, 26, 5);
    ctx.fillStyle = '#e9e3d5'; ctx.fillRect(w / 2 + 12, 70, 14, 22); ctx.fillRect(w / 2 + 10, 64, 18, 6);
    // motifs bas
    ctx.fillStyle = '#d9a63a';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(20 + i * 19, 138, 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, h - 16, w, 16);
  });
}

const portraitMats = [];
const tapestryMats = [];

// ---- Éléments décoratifs ----
function makeTorch(M) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.09, 0.07, 0.7, 7), M.iron, 0, 0, 0);
  add(g, new THREE.CylinderGeometry(0.13, 0.09, 0.14, 8), M.iron, 0, 0.36, 0);
  const flameMat = M.fire.clone();
  const f1 = add(g, new THREE.ConeGeometry(0.13, 0.4, 7), flameMat, 0, 0.62, 0);
  const f2 = add(g, new THREE.ConeGeometry(0.075, 0.26, 6), M.lampGlow, 0, 0.68, 0);
  f1.castShadow = false; f2.castShadow = false;
  const light = new THREE.PointLight(0xffa64a, 7, 12, 1.8);
  light.position.set(0, 0.7, 0.18);
  g.add(light);
  g.userData = { flame: [f1, f2], flameMat, light, phase: Math.random() * 6.28, baseIntensity: 7, baseY: 0 };
  return g;
}

function makeBrazier(M) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    add(g, new THREE.CylinderGeometry(0.05, 0.07, 1.0, 6), M.iron, Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3, Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28);
  }
  add(g, new THREE.CylinderGeometry(0.48, 0.3, 0.32, 10), M.iron, 0, 1.02, 0);
  add(g, new THREE.TorusGeometry(0.47, 0.045, 6, 14), M.iron, 0, 1.18, 0, Math.PI / 2, 0, 0);
  const flameMat = M.fire.clone();
  const flames = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    const f = add(g, new THREE.ConeGeometry(0.2 - i * 0.02, 0.62 + (i % 2) * 0.22, 7), i === 0 ? M.lampGlow : flameMat, Math.cos(a) * 0.16, 1.5, Math.sin(a) * 0.16);
    f.castShadow = false; flames.push(f);
  }
  // braises
  for (let i = 0; i < 9; i++) add(g, new THREE.SphereGeometry(0.07, 6, 4), M.lampGlow, (hash2(i, 7) - 0.5) * 0.62, 1.15, (hash2(9, i) - 0.5) * 0.62).castShadow = false;
  const light = new THREE.PointLight(0xff8a3a, 12, 15, 1.8);
  light.position.set(0, 1.8, 0);
  g.add(light);
  g.userData = { flame: flames, flameMat, light, phase: Math.random() * 6.28, baseIntensity: 12, baseY: 0 };
  return g;
}

function makeBarrel(M) {
  const g = new THREE.Group();
  add(g, geo('barrel', () => { const c = new THREE.CylinderGeometry(0.44, 0.44, 1.0, 12); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + 0.16 * (1 - Math.pow(y / 0.5, 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } c.computeVertexNormals(); return c; }), M.wood, 0, 0.5, 0);
  for (const y of [0.18, 0.82]) add(g, new THREE.TorusGeometry(0.49, 0.035, 5, 14), M.iron, 0, y, 0, Math.PI / 2, 0, 0);
  add(g, new THREE.CylinderGeometry(0.4, 0.4, 0.04, 12), M.woodDark, 0, 1.01, 0);
  return g;
}

function makeCrate(M) {
  const g = new THREE.Group();
  add(g, scaleBoxUV(new THREE.BoxGeometry(0.95, 0.95, 0.95), 0.8, 0.8), M.wood, 0, 0.475, 0);
  for (const [x, y] of [[-0.4, 0.075], [0.4, 0.075], [-0.4, 0.875], [0.4, 0.875]]) {
    add(g, new THREE.BoxGeometry(0.12, 0.12, 1.0), M.woodDark, x, y, 0);
  }
  for (const x of [-0.4, 0.4]) add(g, new THREE.BoxGeometry(0.12, 1.0, 0.12), M.woodDark, x, 0.475, 0.44);
  add(g, new THREE.BoxGeometry(1.0, 0.12, 0.12), M.woodDark, 0, 0.475, 0.44);
  return g;
}

function makeColumn(M) {
  const g = new THREE.Group();
  add(g, scaleBoxUV(new THREE.BoxGeometry(1.15, 0.32, 1.15), 1, 0.5), M.stone, 0, 0.16, 0);
  add(g, new THREE.TorusGeometry(0.46, 0.1, 6, 14), M.stone, 0, 0.36, 0, Math.PI / 2, 0, 0);
  add(g, geo('colShaft', () => { const c = new THREE.CylinderGeometry(0.36, 0.4, 4.3, 14); c.setAttribute('uv2', c.attributes.uv.clone()); return c; }), M.stone, 0, 2.55, 0);
  add(g, new THREE.TorusGeometry(0.42, 0.12, 6, 14), M.stone, 0, 4.72, 0, Math.PI / 2, 0, 0);
  add(g, scaleBoxUV(new THREE.BoxGeometry(1.2, 0.34, 1.2), 1, 0.5), M.stone, 0, 5.0, 0);
  return g;
}

function makeWall(M) {
  // Pan de mur autonome (2 cases de large sur toute la hauteur du donjon)
  const g = new THREE.Group();
  add(g, scaleBoxUV(new THREE.BoxGeometry(4.2, 4.4, 0.7), 4.2 / 2.2, 4.4 / 2.2), M.stone, 0, 2.2, 0);
  add(g, scaleBoxUV(new THREE.BoxGeometry(4.4, 0.5, 1.0), 4.4 / 2.2, 0.5 / 2.2), M.stoneDark, 0, 0.25, 0);
  for (let i = -1; i <= 1; i++) add(g, new THREE.BoxGeometry(0.9, 0.7, 0.8), M.stone, i * 1.4, 4.7, 0);
  return g;
}

function makeFloor(M) {
  const g = new THREE.Group();
  add(g, scaleBoxUV(new THREE.BoxGeometry(4.0, 0.24, 4.0), 4 / 2.6, 4 / 2.6), M.floor, 0, 0.02, 0);
  return g;
}

function makeHerbs(M) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const a = hash2(i, 1) * 6.28, r = 0.1 + hash2(i, 2) * 0.36;
    const h = 0.28 + hash2(i, 3) * 0.26;
    add(g, new THREE.ConeGeometry(0.07, h, 5), i % 3 === 0 ? M.leavesDeep : M.leaves, Math.cos(a) * r, h / 2, Math.sin(a) * r, (hash2(i, 4) - 0.5) * 0.5, a, (hash2(i, 5) - 0.5) * 0.5);
  }
  // petites fleurs
  for (let i = 0; i < 4; i++) add(g, new THREE.SphereGeometry(0.045, 5, 4), M.lampGlow, (hash2(i, 8) - 0.5) * 0.6, 0.38, (hash2(i, 9) - 0.5) * 0.6).castShadow = false;
  return g;
}

function makeWeb(M) {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: 0xdfe6ee, transparent: true, opacity: 0.55 });
  const pts = [];
  const N = 7;
  const corner = (i) => new THREE.Vector3((i === 0 || i === 3 ? -1 : 1) * 0.95, 0, (i < 2 ? -1 : 1) * 0.95);
  const cornerList = [corner(0), corner(1), corner(3), corner(2)];
  for (let c = 0; c < 4; c++) {
    const a = cornerList[c], b = cornerList[(c + 1) % 4];
    for (let k = 1; k < N; k++) { const t = k / N; const pA = a.clone().lerp(b, t * 0.92); const pB = b.clone().lerp(a, (1 - t) * 0.92); pts.push(pA, pB); }
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 1.2, 0.02 * Math.sin(a * 3), Math.sin(a) * 1.2)); }
  // spirale centrale
  for (let r = 0.2; r < 1.25; r += 0.22) { for (let i = 0; i < 6; i++) { const a1 = (i / 6) * Math.PI * 2, a2 = ((i + 1) / 6) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a1) * r, 0.01, Math.sin(a1) * r), new THREE.Vector3(Math.cos(a2) * r, 0.01, Math.sin(a2) * r)); } }
  const line = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat);
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.02;
  g.add(line);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ color: 0xcfd6de, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  plane.rotation.x = -Math.PI / 2; plane.position.y = 0.01; g.add(plane);
  return g;
}

function makePortrait(M, seed) {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.08, 1.36, 0.1), M.gold, 0, 0, 0);
  const tex = paintPortrait(seed % 6);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0, emissive: 0x221108, emissiveIntensity: 0.35 });
  portraitMats.push({ mat, base: 0.35 });
  add(g, new THREE.PlaneGeometry(0.92, 1.2), mat, 0, 0, 0.056);
  return g;
}

function makeTapestry(M, seed) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), M.woodDark, 0, 1.28, 0, 0, 0, Math.PI / 2);
  const tex = paintTapestry(seed % 4);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
  const cloth = add(g, new THREE.PlaneGeometry(1.3, 2.2, 6, 1), mat, 0, 0.1, 0.02);
  // plis : on déforme légèrement la géométrie
  const p = cloth.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 9) * 0.05); }
  cloth.geometry.computeVertexNormals();
  return g;
}

function makeVitrail(M) {
  // Grande verrière gothique à 3 lancettes surmontées d'une rosace, en plein cintre brisé.
  const g = new THREE.Group();
  const glass = M.glass;
  // cadre en pierre
  const frame = new THREE.Group(); g.add(frame);
  add(frame, new THREE.BoxGeometry(3.6, 0.35, 0.5), M.stone, 0, 0.18, 0);
  for (const s of [-1, 1]) add(frame, scaleBoxUV(new THREE.BoxGeometry(0.35, 4.6, 0.46), 0.4, 2.2), M.stone, s * 1.65, 2.5, 0);
  // ogive : deux arcs de cercle en pierre
  for (const s of [-1, 1]) {
    const arc = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(0.34, 2.3, 0.46), 0.4, 1.2), M.stone);
    arc.position.set(s * 1.05, 5.45, 0); arc.rotation.z = s * -0.5; frame.add(arc);
    const arc2 = new THREE.Mesh(scaleBoxUV(new THREE.BoxGeometry(0.34, 1.3, 0.46), 0.4, 0.8), M.stone);
    arc2.position.set(s * 0.38, 6.05, 0); arc2.rotation.z = s * -1.05; frame.add(arc2);
  }
  // verres : panneau inférieur + ogive (shader translucide)
  add(g, new THREE.PlaneGeometry(2.95, 4.2), glass, 0, 2.4, 0);
  const top = new THREE.Shape();
  top.moveTo(-1.475, 4.5); top.quadraticCurveTo(-1.2, 5.9, 0, 6.55); top.quadraticCurveTo(1.2, 5.9, 1.475, 4.5); top.closePath();
  const topGeo = new THREE.ShapeGeometry(top, 12);
  const uvA = topGeo.attributes.uv;
  for (let i = 0; i < uvA.count; i++) uvA.setXY(i, 0.5 + uvA.getX(i) * 0.12, uvA.getY(i) * 0.115);
  add(g, topGeo, glass, 0, 0, 0.001);
  // meneaux de pierre verticaux + traverse
  for (const x of [-0.5, 0.5]) add(g, new THREE.BoxGeometry(0.1, 4.2, 0.14), M.stoneDark, x, 2.4, 0.03);
  add(g, new THREE.BoxGeometry(3.0, 0.1, 0.14), M.stoneDark, 0, 3.4, 0.03);
  add(g, new THREE.TorusGeometry(0.42, 0.07, 6, 16), M.stoneDark, 0, 5.15, 0.04);
  // faisceau de lumière du soleil à travers le vitrail
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 2.1, 9.5, 14, 1, true), M.beam([1.0, 0.72, 0.42], 0.085));
  beam.geometry.translate(0, -4.75, 0);
  beam.position.set(0, 6.2, 0.05); beam.rotation.x = -0.6; beam.rotation.z = 0.08;
  beam.renderOrder = 5; beam.frustumCulled = false;
  g.add(beam);
  g.userData = { beam };
  return g;
}

// ---- Trésors ----
function makeChest(M, locked) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  add(body, scaleBoxUV(new THREE.BoxGeometry(1.0, 0.55, 0.66), 0.6, 0.35), M.wood, 0, 0.275, 0);
  for (const x of [-0.44, 0.44]) add(body, new THREE.BoxGeometry(0.1, 0.6, 0.7), M.iron, x, 0.3, 0);
  add(body, new THREE.BoxGeometry(1.04, 0.08, 0.7), M.iron, 0, 0.56, 0);
  // couvercle qui pivote à l'ouverture
  const lid = new THREE.Group(); lid.position.set(0, 0.57, -0.33); g.add(lid);
  add(lid, new THREE.CylinderGeometry(0.33, 0.33, 1.0, 12, 1, false, 0, Math.PI), M.woodDark, 0, 0, 0.33, 0, 0, Math.PI / 2);
  for (const x of [-0.44, 0.44]) add(lid, new THREE.TorusGeometry(0.335, 0.04, 5, 12, Math.PI), M.iron, x, 0, 0.33, 0, Math.PI / 2, Math.PI / 2);
  add(g, new THREE.BoxGeometry(0.18, 0.22, 0.08), locked ? M.iron : M.gold, 0, 0.5, 0.35);
  // scintillement doré à l'intérieur
  const glow = add(g, new THREE.PlaneGeometry(0.84, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, side: THREE.DoubleSide }), 0, 0.5, 0);
  glow.rotation.x = -Math.PI / 2; glow.visible = false; glow.castShadow = false;
  g.userData = { lid, glow };
  return g;
}

function makeKey(M) {
  const g = new THREE.Group();
  add(g, new THREE.TorusGeometry(0.11, 0.035, 6, 12), M.gold, 0, 0.12, 0);
  add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6), M.gold, 0, -0.2, 0);
  add(g, new THREE.BoxGeometry(0.14, 0.05, 0.04), M.gold, 0.06, -0.34, 0);
  add(g, new THREE.BoxGeometry(0.1, 0.05, 0.04), M.gold, 0.045, -0.24, 0);
  return g;
}

function makeGold(M) {
  const g = new THREE.Group();
  const c = geo('coin', () => new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12));
  const rng = (i, j) => hash2(i + 1.3, j + 2.7);
  for (let i = 0; i < 9; i++) {
    const m = add(g, c, M.gold, (rng(i, 1) - 0.5) * 0.42, 0.04 + Math.floor(i / 4) * 0.045, (rng(i, 2) - 0.5) * 0.42, (rng(i, 3) - 0.5) * 0.3, 0, (rng(i, 4) - 0.5) * 0.3);
    m.castShadow = false;
  }
  // gemme
  add(g, new THREE.OctahedronGeometry(0.09), M.crystal, 0.2, 0.2, -0.16, 0, 0.6, 0);
  return g;
}

function makeExit(M) {
  // Portail de sortie : arche de pierre + tourbillon lumineux bleu
  const g = new THREE.Group();
  for (const s of [-1, 1]) add(g, scaleBoxUV(new THREE.BoxGeometry(0.42, 3.1, 0.6), 0.5, 1.4), M.stone, s * 0.95, 1.55, 0);
  add(g, scaleBoxUV(new THREE.BoxGeometry(2.6, 0.5, 0.72), 1.1, 0.3), M.stone, 0, 3.2, 0);
  add(g, new THREE.TorusGeometry(0.62, 0.15, 8, 18), M.gold, 0, 3.62, 0, 0, 0, 0);
  add(g, new THREE.OctahedronGeometry(0.3), M.crystal, 0, 3.62, 0);
  const swirl = new THREE.Group(); swirl.position.set(0, 1.55, 0); g.add(swirl);
  const mat1 = new THREE.MeshBasicMaterial({ color: 0x37b8ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const mat2 = new THREE.MeshBasicMaterial({ color: 0xa7f0ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const ring = add(swirl, new THREE.TorusGeometry(0.42 + i * 0.12, 0.045, 6, 22), i % 2 ? mat2 : mat1, 0, 0, 0);
    ring.castShadow = false; rings.push(ring);
  }
  const disc = add(swirl, new THREE.CircleGeometry(0.55, 22), new THREE.MeshBasicMaterial({ color: 0x1a6dff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), 0, 0, -0.02);
  disc.castShadow = false;
  const light = new THREE.PointLight(0x46b8ff, 9, 12, 1.8); light.position.set(0, 1.6, 0.4); g.add(light);
  g.userData = { swirl, rings, disc, light };
  return g;
}

// ---- Pièges ----
function makeSpikes(M) {
  const g = new THREE.Group();
  add(g, scaleBoxUV(new THREE.BoxGeometry(1.9, 0.16, 1.9), 0.8, 0.2), M.stoneDark, 0, 0.08, 0);
  const spikes = new THREE.Group(); g.add(spikes);
  const sg = geo('spike', () => new THREE.ConeGeometry(0.11, 0.72, 6));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    add(spikes, sg, M.steel, -0.68 + i * 0.34, 0.5, -0.68 + j * 0.34);
  }
  spikes.position.y = -0.78;
  g.userData = { spikes, up: false, t: 0 };
  return g;
}

function makeSlabTrap(M) {
  const g = new THREE.Group();
  // plafond de pierre suspendu (visible), ombre au sol, et dalle qui tombe
  const slab = add(g, scaleBoxUV(new THREE.BoxGeometry(1.7, 0.55, 1.7), 0.75, 0.3), M.stone, 0, 3.2, 0);
  add(g, new THREE.BoxGeometry(1.75, 0.1, 1.75), M.iron, 0, 3.5, 0, 0, 0, 0).parent = slab;
  const shadow = add(g, new THREE.CircleGeometry(0.85, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }), 0, 0.03, 0, -Math.PI / 2, 0, 0);
  shadow.castShadow = false; shadow.receiveShadow = false;
  // repère : plaque de pression au sol
  add(g, new THREE.CylinderGeometry(0.5, 0.55, 0.06, 12), M.stoneDark, 0, 0.03, 0);
  g.userData = { slab, shadow, shadowMat: shadow.material, falling: false, t: 0, cd: 0, hit: false, baseY: 3.2 };
  return g;
}

// ---- Point d'entrée : construit un élément et renvoie { group, kind } ----
// kind : 'creature' | 'trap' | 'chest' | 'key' | 'gold' | 'exit' | 'flame' | 'herbs' | 'exitAnim' | 'normal'
export function createItem(item, M) {
  const type = item.type;
  let g;
  let kind = 'normal';
  switch (type) {
    case 'mur': g = makeWall(M); break;
    case 'sol': g = makeFloor(M); break;
    case 'colonne': g = makeColumn(M); break;
    case 'torche': g = makeTorch(M); kind = 'flame'; break;
    case 'brasier': g = makeBrazier(M); kind = 'flame'; break;
    case 'tonneau': g = makeBarrel(M); break;
    case 'caisse': g = makeCrate(M); break;
    case 'herbes': g = makeHerbs(M); kind = 'herbs'; break;
    case 'toile': g = makeWeb(M); break;
    case 'portrait': g = makePortrait(M, item.seed || 0); break;
    case 'tapisserie': g = makeTapestry(M, item.seed || 0); break;
    case 'vitrail': g = makeVitrail(M); kind = 'vitrail'; break;
    case 'coffre': g = makeChest(M, !!item.lock); kind = 'chest'; break;
    case 'cle': g = makeKey(M); kind = 'key'; break;
    case 'or': g = makeGold(M); kind = 'gold'; break;
    case 'sortie': g = makeExit(M); kind = 'exit'; break;
    case 'piques': g = makeSpikes(M); kind = 'trap'; break;
    case 'dalle': g = makeSlabTrap(M); kind = 'trap'; break;
    case 'dragon': case 'squelette': case 'gobelin': case 'chauve_souris': case 'boss':
      g = createCreature(type, M); kind = 'creature'; break;
    default: g = new THREE.Group();
  }
  g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; } });
  if (kind !== 'creature' && kind !== 'trap' && kind !== 'herbs' && kind !== 'key' && kind !== 'gold') {
    g.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial && o.material.type !== 'LineBasicMaterial' && !o.material.transparent) o.castShadow = true; });
  }
  if (kind === 'key' || kind === 'gold') g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return { group: g, kind };
}

// Ouvre le couvercle d'un coffre (0 = fermé, 1 = ouvert)
export function setChestOpen(g, t) {
  const u = g.userData; if (!u || !u.lid) return;
  u.lid.rotation.x = -t * 1.9;
  if (u.glow) u.glow.visible = t > 0.25;
}

// Fait scintiller portraits et lumières selon le temps
export function flickerLights(list, t, fireOn) {
  for (const it of list) {
    const u = it.ud;
    const fl = fireOn ? (0.82 + 0.18 * Math.sin(t * 11 + u.phase) * Math.sin(t * 7.3 + u.phase * 2)) : 0.65;
    if (u.light) u.light.intensity = u.baseIntensity * fl;
    if (u.flame) {
      for (let i = 0; i < u.flame.length; i++) {
        const f = u.flame[i];
        f.scale.y = 0.86 + 0.22 * Math.sin(t * 13 + i * 1.7 + u.phase);
        f.rotation.z = 0.08 * Math.sin(t * 9 + i + u.phase);
      }
      if (u.flameMat) u.flameMat.emissiveIntensity = 2.4 + 1.0 * fl;
    }
  }
  for (const p of portraitMats) p.mat.emissiveIntensity = p.base + 0.12 * Math.sin(t * 2.1);
}
