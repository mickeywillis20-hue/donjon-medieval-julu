// Construction 3D des éléments du donjon posables dans l'éditeur :
// murs, sols, colonnes, torches, brasiers, tonneaux, caisses, herbes, toiles, portraits,
// tapisseries, vitraux, coffres, clés, or, sortie, pièges et créatures.
import * as THREE from 'three';
import { ITEM_TYPES } from './catalog.js';
import { add, geo, scaleBoxUV, scaleCylUV } from './materials.js';
import { createCreature } from './creatures.js';

// ---- Petites peintures procédurales (portrait, tapisserie, toile d'araignée, portail) ----
let propTex = null;
function makePropTextures() {
  if (propTex) return propTex;
  const mk = (w, h, draw, alpha) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!alpha) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); } else ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    if (!alpha) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  // Toile d'araignée (fond transparent)
  const cobweb = mk(256, 256, (ctx, W) => {
    ctx.strokeStyle = 'rgba(232,238,248,0.85)'; ctx.lineWidth = 1.8;
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * W, Math.sin(a) * W); ctx.stroke();
    }
    for (let ring = 1; ring <= 6; ring++) {
      const r = ring * W / 6.4;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI / 2;
        const rr = r * (0.88 + 0.12 * Math.sin(i * 2.3 + ring));
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // araignée au centre
    ctx.fillStyle = 'rgba(20,16,22,0.95)'; ctx.beginPath(); ctx.arc(40, 40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,22,0.9)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(40, 40); ctx.lineTo(24 - i * 4, 22 + i * 11); ctx.moveTo(40, 40); ctx.lineTo(56 + i * 4, 22 + i * 11); ctx.stroke(); }
  }, true);

  // Portrait de roi ancien, dans un cadre doré
  const portrait = mk(256, 340, (ctx, W, H) => {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#3a2416'); bg.addColorStop(1, '#140c08');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // buste
    ctx.fillStyle = '#6d1a24'; ctx.beginPath(); ctx.ellipse(W / 2, H + 20, 120, 150, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9b25a'; ctx.fillRect(W / 2 - 14, H - 150, 28, 80);
    // visage
    ctx.fillStyle = '#d6a77c'; ctx.beginPath(); ctx.ellipse(W / 2, 140, 56, 68, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b2a1c'; ctx.beginPath(); ctx.ellipse(W / 2, 190, 46, 26, 0, 0, Math.PI); ctx.fill(); // barbe
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(W / 2 - 34, 126, 20, 8); ctx.fillRect(W / 2 + 14, 126, 20, 8);
    ctx.fillRect(W / 2 - 8, 140, 16, 24);
    // couronne
    ctx.fillStyle = '#f0c24a'; ctx.beginPath(); ctx.moveTo(W / 2 - 58, 82); ctx.lineTo(W / 2 - 58, 42); ctx.lineTo(W / 2 - 30, 64); ctx.lineTo(W / 2, 30); ctx.lineTo(W / 2 + 30, 64); ctx.lineTo(W / 2 + 58, 42); ctx.lineTo(W / 2 + 58, 82); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b3263a'; ctx.beginPath(); ctx.arc(W / 2, 68, 7, 0, Math.PI * 2); ctx.fill();
    // craquelures du temps
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(20 + i * 37, 10 + i * 9); ctx.lineTo(50 + i * 31, 90 + i * 21); ctx.stroke(); }
  });

  // Tapisserie : blason rouge et or
  const tapestry = mk(256, 384, (ctx, W, H) => {
    ctx.fillStyle = '#6e1420'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e0b04a'; ctx.lineWidth = 10; ctx.strokeRect(12, 12, W - 24, H - 24);
    // écu
    ctx.fillStyle = '#1d3a6b'; ctx.beginPath(); ctx.moveTo(W / 2 - 58, 120); ctx.lineTo(W / 2 + 58, 120); ctx.lineTo(W / 2 + 58, 210); ctx.quadraticCurveTo(W / 2 + 50, 260, W / 2, 290); ctx.quadraticCurveTo(W / 2 - 50, 260, W / 2 - 58, 210); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f0c24a'; ctx.lineWidth = 7; ctx.stroke();
    // épée et couronne
    ctx.fillStyle = '#f0c24a'; ctx.fillRect(W / 2 - 6, 140, 12, 105); ctx.fillRect(W / 2 - 28, 182, 56, 9);
    ctx.beginPath(); ctx.moveTo(W / 2 - 34, 138); ctx.lineTo(W / 2 - 34, 118); ctx.lineTo(W / 2 - 16, 128); ctx.lineTo(W / 2, 110); ctx.lineTo(W / 2 + 16, 128); ctx.lineTo(W / 2 + 34, 118); ctx.lineTo(W / 2 + 34, 138); ctx.closePath(); ctx.fill();
    // franges
    ctx.fillStyle = '#e0b04a';
    for (let i = 0; i < 16; i++) ctx.fillRect(10 + i * 15.5, H - 26, 7, 22);
  });

  // Tourbillon du portail de sortie
  const swirl = mk(256, 256, (ctx, W, H) => {
    const cx = W / 2, cy = H / 2;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, W / 2);
    g.addColorStop(0, '#f2ffff'); g.addColorStop(0.35, '#6fe3ff'); g.addColorStop(0.75, '#1c6fb0'); g.addColorStop(1, '#081b33');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 6;
    for (let a = 0; a < 4; a++) {
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const t = i / 40, ang = a * Math.PI / 2 + t * 5.2, r = 8 + t * 112;
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });

  propTex = { cobweb, portrait, tapestry, swirl };
  return propTex;
}

function meshMat(tex, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ map: tex, roughness: 0.85, metalness: 0.0 }, extra || {}));
}

// ------------------------------------------------------------------ Fabrique d'un élément
export function createItem(type, M) {
  const info = ITEM_TYPES[type];
  let g;
  // Créatures : déléguées à creatures.js
  if (info && info.cat === 'monstre') {
    g = createCreature(type, M);
    g.userData.radius = info.radius;
    return g;
  }

  g = new THREE.Group();
  g.userData.type = type;
  g.userData.radius = info ? info.radius : 1;
  const PT = makePropTextures();

  switch (type) {
    case 'mur': {
      add(g, geo('itWall', () => { const b = new THREE.BoxGeometry(4.0, 4.4, 0.55); b.translate(0, 2.2, 0); scaleBoxUV(b, 0.55, 0.65); return b; }), M.stone);
      add(g, geo('itWallPlinth', () => { const b = new THREE.BoxGeometry(4.1, 0.5, 0.78); b.translate(0, 0.25, 0); scaleBoxUV(b, 0.55, 0.2); return b; }), M.stoneDark);
      add(g, geo('itWallTop', () => { const b = new THREE.BoxGeometry(4.16, 0.3, 0.82); b.translate(0, 4.25, 0); scaleBoxUV(b, 0.55, 0.2); return b; }), M.stoneDark);
      break;
    }
    case 'sol': {
      const m = add(g, geo('itFloor', () => { const b = new THREE.BoxGeometry(4, 0.3, 4); b.translate(0, -0.15, 0); scaleBoxUV(b, 1.25, 1.25); return b; }), M.floor);
      m.castShadow = false;
      break;
    }
    case 'colonne': {
      add(g, geo('itColBase', () => { const c = new THREE.CylinderGeometry(0.72, 0.82, 0.35, 10); c.translate(0, 0.175, 0); scaleCylUV(c, 2, 0.3); return c; }), M.stoneDark);
      add(g, geo('itColShaft', () => { const c = new THREE.CylinderGeometry(0.42, 0.5, 3.5, 12); c.translate(0, 2.1, 0); scaleCylUV(c, 2.2, 2.8); return c; }), M.stone);
      add(g, geo('itColCap', () => { const c = new THREE.CylinderGeometry(0.78, 0.48, 0.42, 10); c.translate(0, 4.06, 0); scaleCylUV(c, 2, 0.4); return c; }), M.stoneDark);
      add(g, geo('itColTop', () => { const b = new THREE.BoxGeometry(1.5, 0.22, 1.5); scaleBoxUV(b, 0.4, 0.2); return b; }), M.stoneDark, 0, 4.38, 0);
      break;
    }
    case 'torche': {
      add(g, geo('itTorchPole', () => { const c = new THREE.CylinderGeometry(0.055, 0.11, 2.15, 7); c.translate(0, 1.075, 0); return c; }), M.iron);
      add(g, geo('itTorchBowl', () => { const c = new THREE.CylinderGeometry(0.34, 0.16, 0.3, 9); c.translate(0, 2.22, 0); return c; }), M.iron);
      const flame = add(g, geo('itTorchFlame', () => { const c = new THREE.ConeGeometry(0.22, 0.62, 7); c.translate(0, 0.31, 0); return c; }), M.fire, 0, 2.36, 0);
      flame.castShadow = false;
      const core = add(g, geo('itTorchCore', () => new THREE.SphereGeometry(0.1, 8, 6)), M.eye, 0, 2.55, 0);
      core.castShadow = false;
      g.userData.flicker = flame;
      break;
    }
    case 'brasier': {
      // trois pieds en fer, cuve de braises, et faisceau tournant (effet 10)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        add(g, geo('itBrazLeg', () => { const c = new THREE.CylinderGeometry(0.05, 0.07, 2.0, 6); c.translate(0, 1.0, 0); return c; }), M.iron, Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42, Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22);
      }
      add(g, geo('itBrazBowl', () => { const c = new THREE.CylinderGeometry(0.68, 0.4, 0.45, 12); c.translate(0, 2.15, 0); return c; }), M.iron);
      add(g, geo('itBrazRing', () => { const t = new THREE.TorusGeometry(0.68, 0.07, 6, 16); t.rotateX(Math.PI / 2); return t; }), M.gold, 0, 2.38, 0);
      const flame = add(g, geo('itBrazFlame', () => { const c = new THREE.ConeGeometry(0.46, 1.0, 8); c.translate(0, 0.5, 0); return c; }), M.fire, 0, 2.38, 0);
      flame.castShadow = false;
      add(g, geo('itBrazCore', () => new THREE.OctahedronGeometry(0.2, 0)), M.eye, 0, 2.72, 0).castShadow = false;
      g.userData.flicker = flame;
      g.userData.beamDefs = [{ kind: 'lighthouse', pos: [0, 2.85, 0], length: 20, radiusTop: 0.55, radiusBottom: 3.4, color: [1.0, 0.62, 0.3], intensity: 0.3 }];
      break;
    }
    case 'tonneau': {
      add(g, geo('itBarrelBody', () => { const c = new THREE.CylinderGeometry(0.5, 0.56, 1.15, 12, 1); c.translate(0, 0.575, 0); scaleCylUV(c, 2, 1.2); return c; }), M.wood);
      for (const y of [0.26, 0.9]) add(g, geo('itBarrelHoop', () => { const c = new THREE.CylinderGeometry(0.575, 0.575, 0.09, 12); return c; }), M.iron, 0, y, 0);
      add(g, geo('itBarrelTop', () => new THREE.CylinderGeometry(0.47, 0.47, 0.06, 12)), M.woodDark, 0, 1.16, 0);
      break;
    }
    case 'caisse': {
      add(g, geo('itCrateBox', () => { const b = new THREE.BoxGeometry(1.02, 1.02, 1.02); b.translate(0, 0.51, 0); scaleBoxUV(b, 0.35, 0.35); return b; }), M.wood);
      const edge = geo('itCrateEdge', () => new THREE.BoxGeometry(0.12, 1.08, 0.12));
      for (const x of [-0.48, 0.48]) for (const z of [-0.48, 0.48]) add(g, edge, M.woodDark, x, 0.54, z);
      for (const y of [0.06, 1.02]) { add(g, geo('itCrateBandX', () => new THREE.BoxGeometry(1.1, 0.13, 0.13)), M.woodDark, 0, y, -0.48); add(g, geo('itCrateBandX', () => new THREE.BoxGeometry(1.1, 0.13, 0.13)), M.woodDark, 0, y, 0.48); }
      add(g, geo('itCrateDiag', () => new THREE.BoxGeometry(1.25, 0.11, 0.06)), M.woodDark, 0, 0.52, 0.53, 0, 0, 0.78);
      add(g, geo('itCrateDiag', () => new THREE.BoxGeometry(1.25, 0.11, 0.06)), M.woodDark, 0, 0.52, -0.53, 0, 0, -0.78);
      break;
    }
    case 'herbes': {
      // herbes médicinales (soignent 12 PV en jeu) et petits champignons luisants
      const blade = geo('itHerbBlade', () => { const c = new THREE.ConeGeometry(0.08, 0.95, 5); c.translate(0, 0.475, 0); return c; });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 3 / 10, r = 0.18 + (i % 3) * 0.12;
        add(g, blade, i % 2 ? M.leaves : M.leavesDeep, Math.cos(a) * r, 0, Math.sin(a) * r, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, 1, 0.8 + (i % 3) * 0.15, 1);
      }
      add(g, geo('itHerbStem', () => { const c = new THREE.CylinderGeometry(0.04, 0.055, 0.3, 6); c.translate(0, 0.15, 0); return c; }), M.bone, 0.3, 0, 0.15);
      add(g, geo('itHerbCap', () => new THREE.SphereGeometry(0.16, 10, 7)), M.crystal, 0.3, 0.33, 0.15, 0, 0, 0, 1, 0.55, 1).castShadow = false;
      break;
    }
    case 'toile': {
      const mat = new THREE.MeshBasicMaterial({ map: PT.cobweb, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.95 });
      const web = add(g, geo('itWeb', () => { const p = new THREE.PlaneGeometry(2.5, 2.5); p.translate(1.25, -1.25, 0); return p; }), mat, 0, 0, 0);
      web.castShadow = false; web.receiveShadow = false;
      break;
    }
    case 'portrait': {
      add(g, geo('itPortraitFrame', () => { const b = new THREE.BoxGeometry(1.55, 2.0, 0.14); b.translate(0, 0.98, 0); return b; }), M.gold);
      add(g, geo('itPortraitInner', () => { const b = new THREE.BoxGeometry(1.34, 1.78, 0.1); b.translate(0, 0.98, 0.04); return b; }), M.woodDark);
      const canvas = add(g, geo('itPortraitArt', () => new THREE.PlaneGeometry(1.22, 1.66)), meshMat(PT.portrait, { roughness: 0.8 }), 0, 0.98, 0.1);
      canvas.castShadow = false;
      add(g, geo('itPortraitFinial', () => new THREE.SphereGeometry(0.12, 8, 6)), M.gold, 0, 2.08, 0);
      break;
    }
    case 'tapisserie': {
      add(g, geo('itTapRod', () => { const c = new THREE.CylinderGeometry(0.055, 0.055, 2.35, 8); c.rotateZ(Math.PI / 2); return c; }), M.woodDark, 0, 3.0, 0);
      add(g, geo('itTapKnob', () => new THREE.SphereGeometry(0.1, 8, 6)), M.gold, -1.2, 3.0, 0);
      add(g, geo('itTapKnob', () => new THREE.SphereGeometry(0.1, 8, 6)), M.gold, 1.2, 3.0, 0);
      const cloth = add(g, geo('itTapCloth', () => { const p = new THREE.PlaneGeometry(1.9, 2.8); p.translate(0, -1.4, 0); return p; }), meshMat(PT.tapestry, { side: THREE.DoubleSide, roughness: 0.9 }), 0, 2.98, 0.04);
      cloth.castShadow = true;
      break;
    }
    case 'vitrail': {
      add(g, geo('itGlassBase', () => { const b = new THREE.BoxGeometry(4.4, 0.42, 0.55); b.translate(0, 0.21, 0); scaleBoxUV(b, 0.6, 0.2); return b; }), M.stoneDark);
      add(g, geo('itGlassTop', () => { const b = new THREE.BoxGeometry(4.2, 0.42, 0.55); b.translate(0, 5.72, 0); scaleBoxUV(b, 0.6, 0.2); return b; }), M.stoneDark);
      add(g, geo('itGlassPost', () => { const b = new THREE.BoxGeometry(0.46, 5.7, 0.55); b.translate(0, 2.85, 0); scaleBoxUV(b, 0.2, 0.8); return b; }), M.stoneDark, -2.0, 0, 0);
      add(g, geo('itGlassPost', () => { const b = new THREE.BoxGeometry(0.46, 5.7, 0.55); b.translate(0, 2.85, 0); scaleBoxUV(b, 0.2, 0.8); return b; }), M.stoneDark, 2.0, 0, 0);
      const pane = add(g, geo('itGlassPane', () => { const p = new THREE.PlaneGeometry(3.7, 5.1); p.translate(0, 2.9, 0); return p; }), M.glass, 0, 0, 0);
      pane.castShadow = false; pane.receiveShadow = false;
      // faîte en pierre
      add(g, geo('itGlassArch', () => { const t = new THREE.TorusGeometry(1.75, 0.26, 6, 14, Math.PI); t.setAttribute('uv2', t.attributes.uv.clone()); return t; }), M.stoneDark, 0, 5.85, 0);
      // faisceau du soleil à travers le vitrail (effet 10)
      g.userData.beamDefs = [{ kind: 'sun', pos: [0, 2.9, 0.15], radiusTop: 1.15, radiusBottom: 3.2, length: 13, color: [1.0, 0.62, 0.34], intensity: 0.5 }];
      break;
    }
    case 'coffre': {
      add(g, geo('itChestBase', () => { const b = new THREE.BoxGeometry(1.05, 0.6, 0.72); b.translate(0, 0.3, 0); scaleBoxUV(b, 0.35, 0.22); return b; }), M.wood);
      for (const x of [-0.36, 0.36]) add(g, geo('itChestBand', () => new THREE.BoxGeometry(0.1, 0.63, 0.76)), M.iron, x, 0.31, 0);
      const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.36); g.add(lid);
      add(lid, geo('itChestLid', () => { const b = new THREE.BoxGeometry(1.05, 0.28, 0.72); b.translate(0, 0.14, 0.36); scaleBoxUV(b, 0.35, 0.12); return b; }), M.wood);
      for (const x of [-0.36, 0.36]) add(lid, geo('itChestLidBand', () => { const b = new THREE.BoxGeometry(0.1, 0.3, 0.76); b.translate(0, 0.14, 0.36); return b; }), M.iron);
      add(lid, geo('itChestLock', () => new THREE.BoxGeometry(0.2, 0.22, 0.09)), M.gold, 0, 0.05, 0.74);
      g.userData.lid = lid;
      break;
    }
    case 'cle': {
      add(g, geo('itKeyRing', () => new THREE.TorusGeometry(0.19, 0.06, 8, 16)), M.gold, 0, 1.18, 0);
      add(g, geo('itKeyShaft', () => new THREE.BoxGeometry(0.075, 0.72, 0.075)), M.gold, 0, 0.63, 0);
      add(g, geo('itKeyTooth1', () => new THREE.BoxGeometry(0.24, 0.08, 0.07)), M.gold, 0.11, 0.34, 0);
      add(g, geo('itKeyTooth2', () => new THREE.BoxGeometry(0.18, 0.08, 0.07)), M.gold, 0.09, 0.5, 0);
      g.userData.anim = 'spin';
      break;
    }
    case 'or': {
      const coin = geo('itCoin', () => new THREE.CylinderGeometry(0.13, 0.13, 0.035, 10));
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4, r = 0.12 + (i % 3) * 0.14;
        add(g, coin, M.gold, Math.cos(a) * r, 0.04 + (i % 2) * 0.035, Math.sin(a) * r, (i % 3) * 0.12, a, 0);
      }
      add(g, geo('itGoldPile', () => new THREE.SphereGeometry(1, 10, 7)), M.gold, 0, 0.18, 0, 0, 0, 0, 0.34, 0.2, 0.34);
      add(g, geo('itGoldCup', () => { const c = new THREE.CylinderGeometry(0.16, 0.09, 0.32, 8); c.translate(0, 0.16, 0); return c; }), M.gold, 0.28, 0.02, -0.2);
      g.userData.anim = 'bob';
      break;
    }
    case 'sortie': {
      add(g, geo('itExitPillar', () => { const b = new THREE.BoxGeometry(0.72, 3.5, 0.85); b.translate(0, 1.75, 0); scaleBoxUV(b, 0.35, 0.8); return b; }), M.stoneDark, -1.55, 0, 0);
      add(g, geo('itExitPillar', () => { const b = new THREE.BoxGeometry(0.72, 3.5, 0.85); b.translate(0, 1.75, 0); scaleBoxUV(b, 0.35, 0.8); return b; }), M.stoneDark, 1.55, 0, 0);
      add(g, geo('itExitLintel', () => { const b = new THREE.BoxGeometry(3.9, 0.72, 0.95); b.translate(0, 3.85, 0); scaleBoxUV(b, 0.7, 0.3); return b; }), M.stoneDark);
      add(g, geo('itExitArch', () => { const t = new THREE.TorusGeometry(1.25, 0.24, 6, 14, Math.PI); t.setAttribute('uv2', t.attributes.uv.clone()); return t; }), M.gold, 0, 3.5, 0.05);
      const disc = add(g, geo('itExitDisc', () => new THREE.CircleGeometry(1.12, 28)), new THREE.MeshBasicMaterial({ map: PT.swirl, side: THREE.DoubleSide }), 0, 1.75, 0.04);
      disc.castShadow = false; disc.receiveShadow = false;
      add(g, geo('itExitCrystal', () => new THREE.OctahedronGeometry(0.2, 0)), M.crystal, -1.55, 3.65, 0).castShadow = false;
      add(g, geo('itExitCrystal', () => new THREE.OctahedronGeometry(0.2, 0)), M.crystal, 1.55, 3.65, 0).castShadow = false;
      g.userData.disc = disc;
      g.userData.beamDefs = [{ kind: 'sun', pos: [0, 1.8, 0.2], radiusTop: 0.9, radiusBottom: 2.2, length: 8, color: [0.35, 0.8, 1.0], intensity: 0.4 }];
      break;
    }
    case 'piques': {
      add(g, geo('itSpikePlate', () => { const b = new THREE.BoxGeometry(2.0, 0.12, 2.0); b.translate(0, 0.06, 0); scaleBoxUV(b, 0.45, 0.45); return b; }), M.stoneDark);
      const spikes = new THREE.Group(); g.add(spikes);
      const spikeGeo = geo('itSpike', () => { const c = new THREE.ConeGeometry(0.12, 0.85, 6); c.translate(0, 0.425, 0); return c; });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = -0.66 + i * 0.44, z = -0.66 + j * 0.44;
        const sp = add(spikes, spikeGeo, M.steel, x, 0, z);
        sp.scale.y = 0.85 + ((i * 7 + j * 3) % 4) * 0.06;
      }
      spikes.position.y = -0.8;
      g.userData.spikes = spikes;
      break;
    }
    case 'dalle': {
      // plaque de déclenchement au sol
      add(g, geo('itSlabPlate', () => { const b = new THREE.BoxGeometry(1.9, 0.09, 1.9); b.translate(0, 0.045, 0); scaleBoxUV(b, 0.5, 0.5); return b; }), M.stoneDark);
      add(g, geo('itSlabRune', () => new THREE.RingGeometry(0.35, 0.5, 16).rotateX(-Math.PI / 2)), M.eyeRed, 0, 0.1, 0).castShadow = false;
      // la grosse dalle suspendue prête à tomber
      const slab = new THREE.Group();
      add(slab, geo('itSlabBlock', () => { const b = new THREE.BoxGeometry(2.0, 0.75, 2.0); b.translate(0, 0.375, 0); scaleBoxUV(b, 0.55, 0.25); return b; }), M.stoneDark);
      add(slab, geo('itSlabTooth', () => { const c = new THREE.ConeGeometry(0.12, 0.35, 5); c.rotateX(Math.PI); c.translate(0, -0.17, 0); return c; }), M.iron, -0.6, 0, -0.6);
      add(slab, geo('itSlabTooth', () => { const c = new THREE.ConeGeometry(0.12, 0.35, 5); c.rotateX(Math.PI); c.translate(0, -0.17, 0); return c; }), M.iron, 0.6, 0, 0.6);
      slab.position.y = 3.3;
      g.add(slab);
      g.userData.slab = slab;
      break;
    }
    default: {
      // élément inconnu : simple cube de pierre pour ne jamais casser l'éditeur
      add(g, geo('itFallback', () => new THREE.BoxGeometry(1, 1, 1)), M.stone, 0, 0.5, 0);
    }
  }

  g.traverse(o => {
    if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.uv && !o.geometry.attributes.uv2) {
      o.geometry.setAttribute('uv2', o.geometry.attributes.uv.clone());
    }
  });
  return g;
}
