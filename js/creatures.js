// Créatures du donjon : dragon, squelette, gobelin, chauve-souris et boss gardien du trône.
// Chaque créature est un groupe articulé (jambes, bras, ailes) animé par updateCreature selon
// son état : repos, poursuite (marche / vol), attaque, mort.
import * as THREE from 'three';
import { add, geo } from './materials.js';

const ball = () => geo('crBall', () => new THREE.SphereGeometry(1, 12, 9));
const limb = (r, len) => geo('crLimb_' + r + '_' + len, () => { const c = new THREE.CapsuleGeometry(r, len, 4, 8); c.translate(0, -len / 2 - r * 0.4, 0); return c; });
const tube = (rt, rb, h) => geo('crTube_' + rt + '_' + rb + '_' + h, () => { const c = new THREE.CylinderGeometry(rt, rb, h, 8); c.translate(0, h / 2, 0); return c; });
const cone = (r, h) => geo('crCone_' + r + '_' + h, () => { const c = new THREE.ConeGeometry(r, h, 7); c.translate(0, h / 2, 0); return c; });
const box = (w, h, d) => geo('crBox_' + w + '_' + h + '_' + d, () => new THREE.BoxGeometry(w, h, d));

// ------ Squelette : os, crâne, épée rouillée ------
function buildSkeleton(M) {
  const g = new THREE.Group();
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.16, 0.86, 0); g.add(leg);
    add(leg, limb(0.07, 0.65), M.bone, 0, 0, 0);
    add(leg, box(0.2, 0.1, 0.34), M.bone, 0, -0.84, 0.07);
    legs.push(leg);
  }
  add(g, box(0.46, 0.16, 0.26), M.bone, 0, 0.9, 0);
  add(g, tube(0.06, 0.07, 0.5), M.bone, 0, 0.96, 0);
  // cage thoracique : 3 côtes et sternum
  for (let i = 0; i < 3; i++) add(g, geo('crRib', () => { const t = new THREE.TorusGeometry(0.24, 0.045, 5, 10); t.rotateX(Math.PI / 2); return t; }), M.bone, 0, 1.16 + i * 0.13, 0, 0, 0, 0, 1.1, 0.8, 0.75);
  add(g, box(0.09, 0.42, 0.06), M.bone, 0, 0.98, 0.18);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.36, 1.52, 0); g.add(arm);
    add(arm, limb(0.055, 0.46), M.bone, 0, 0, 0);
    add(arm, limb(0.05, 0.42), M.bone, 0, -0.56, 0.02);
    arms.push(arm);
  }
  add(g, ball(), M.bone, 0, 1.95, 0, 0, 0, 0, 0.24, 0.27, 0.25);
  add(g, box(0.26, 0.1, 0.2), M.bone, 0, 1.76, 0.05);
  add(g, ball(), M.eyeRed, -0.09, 1.98, 0.21, 0, 0, 0, 0.045, 0.045, 0.04);
  add(g, ball(), M.eyeRed, 0.09, 1.98, 0.21, 0, 0, 0, 0.045, 0.045, 0.04);
  // vieille épée dans la main droite
  add(arms[1], box(0.07, 1.0, 0.03), M.steel, 0, -1.1, 0.16, 0.25, 0, 0);
  add(arms[1], box(0.26, 0.06, 0.07), M.iron, 0, -0.62, 0.11, 0.25, 0, 0);
  g.userData.anim = { legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], kind: 'walk', phase: 0 };
  return g;
}

// ------ Gobelin : peau verte, grandes oreilles, massue ------
function buildGoblin(M) {
  const g = new THREE.Group();
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.18, 0.6, 0); g.add(leg);
    add(leg, limb(0.1, 0.32), M.goblin, 0, 0, 0);
    add(leg, box(0.22, 0.12, 0.34), M.goblinLeather, 0, -0.58, 0.06);
    legs.push(leg);
  }
  add(g, new THREE.CapsuleGeometry(0.3, 0.34, 4, 10), M.goblin, 0, 1.02, 0, 0.12, 0, 0, 1.05, 1, 0.85);
  add(g, new THREE.CylinderGeometry(0.33, 0.35, 0.16, 10), M.goblinLeather, 0, 0.74, 0, 0, 0, 0, 1, 1, 0.85);
  add(g, ball(), M.goblinLeather, 0, 1.28, 0.08, 0, 0, 0, 0.34, 0.24, 0.3); // ceinture / pagne
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.42, 1.28, 0); g.add(arm);
    add(arm, limb(0.09, 0.34), M.goblin, 0, 0, 0);
    add(arm, limb(0.08, 0.3), M.goblin, 0, -0.42, 0.02);
    arms.push(arm);
  }
  add(g, ball(), M.goblin, 0, 1.68, 0.04, 0, 0, 0, 0.34, 0.32, 0.32);
  add(g, cone(0.11, 0.5), M.goblin, -0.36, 1.68, 0, 0, 0, 1.25);
  add(g, cone(0.11, 0.5), M.goblin, 0.36, 1.68, 0, 0, 0, -1.25);
  add(g, cone(0.07, 0.22), M.goblin, 0, 1.62, 0.32, 1.4, 0, 0); // nez
  add(g, ball(), M.eye, -0.13, 1.74, 0.3, 0, 0, 0, 0.06, 0.05, 0.04);
  add(g, ball(), M.eye, 0.13, 1.74, 0.3, 0, 0, 0, 0.06, 0.05, 0.04);
  // massue cloutée
  const club = new THREE.Group(); club.position.set(0, -0.72, 0.06); arms[1].add(club);
  add(club, tube(0.07, 0.045, 0.95), M.woodDark, 0, -0.15, 0, Math.PI, 0, 0);
  add(club, ball(), M.wood, 0, -1.05, 0, 0, 0, 0, 0.2, 0.24, 0.2);
  g.userData.anim = { legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], kind: 'walk', phase: 0 };
  return g;
}

// ------ Chauve-souris : petit corps et grandes ailes membraneuses ------
function buildBat(M) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  add(body, ball(), M.bat, 0, 0, 0, 0, 0, 0, 0.26, 0.22, 0.3);
  add(body, ball(), M.bat, 0, 0.14, 0.24, 0, 0, 0, 0.17, 0.16, 0.17);
  add(body, cone(0.06, 0.24), M.bat, -0.1, 0.25, 0.22, 0, 0, 0.35);
  add(body, cone(0.06, 0.24), M.bat, 0.1, 0.25, 0.22, 0, 0, -0.35);
  add(body, ball(), M.eyeRed, -0.07, 0.18, 0.36, 0, 0, 0, 0.038, 0.038, 0.03);
  add(body, ball(), M.eyeRed, 0.07, 0.18, 0.36, 0, 0, 0, 0.038, 0.038, 0.03);
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0); wingShape.lineTo(0.7, 0.42); wingShape.lineTo(1.35, 0.28); wingShape.lineTo(1.0, 0.02);
  wingShape.lineTo(1.3, -0.28); wingShape.lineTo(0.62, -0.22); wingShape.lineTo(0.3, -0.42); wingShape.closePath();
  const wingGeo = geo('batWing', () => new THREE.ShapeGeometry(wingShape));
  const wingL = new THREE.Group(); wingL.position.set(-0.16, 0.05, 0); body.add(wingL);
  const wl = add(wingL, wingGeo, M.batWing, 0, 0, 0, -Math.PI / 2, 0, 0, 1, 1, 1); wl.scale.x = -1;
  const wingR = new THREE.Group(); wingR.position.set(0.16, 0.05, 0); body.add(wingR);
  add(wingR, wingGeo, M.batWing, 0, 0, 0, -Math.PI / 2, 0, 0);
  g.userData.anim = { wingL, wingR, body, kind: 'fly', phase: 0 };
  return g;
}

// ------ Dragon : corps, cou, tête cornue, queue, ailes battantes ------
function buildDragon(M) {
  const g = new THREE.Group();
  const hide = M.dragon;
  add(g, ball(), hide, 0, 2.0, 0, 0, 0, 0, 0.95, 0.9, 2.2);
  add(g, ball(), M.dragonBelly, 0, 1.65, 0.2, 0, 0, 0, 0.72, 0.55, 1.85);
  add(g, ball(), hide, 0, 2.65, 1.4, 0, 0, 0, 0.55, 0.6, 0.8);
  add(g, ball(), hide, 0, 3.35, 1.95, 0, 0, 0, 0.48, 0.55, 0.72);
  const head = new THREE.Group(); head.position.set(0, 3.85, 2.45); g.add(head);
  add(head, box(0.72, 0.62, 1.15), hide, 0, 0, 0.25);
  add(head, ball(), M.dragonBelly, 0, -0.1, 0.82, 0, 0, 0, 0.34, 0.26, 0.5);
  add(head, cone(0.1, 0.7), M.gold, -0.24, 0.32, 0, 0.4, 0, 0.25);
  add(head, cone(0.1, 0.7), M.gold, 0.24, 0.32, 0, 0.4, 0, -0.25);
  add(head, ball(), M.eye, -0.33, 0.08, 0.62, 0, 0, 0, 0.075, 0.075, 0.06);
  add(head, ball(), M.eye, 0.33, 0.08, 0.62, 0, 0, 0, 0.075, 0.075, 0.06);
  // cornes arrière
  add(head, cone(0.08, 0.6), M.bone, -0.22, 0.25, -0.1, -0.9, 0, 0.2);
  add(head, cone(0.08, 0.6), M.bone, 0.22, 0.25, -0.1, -0.9, 0, -0.2);
  // queue
  add(g, ball(), hide, 0, 1.75, -2.2, 0.3, 0, 0, 0.55, 0.55, 1.1);
  add(g, ball(), hide, 0, 1.3, -3.3, 0.45, 0, 0, 0.36, 0.36, 0.9);
  add(g, cone(0.26, 1.3), hide, 0, 0.95, -4.1, 1.15, 0, 0);
  // pattes
  const legGeo = geo('crDragonLeg', () => { const c = new THREE.CylinderGeometry(0.2, 0.26, 1.3, 7); c.translate(0, 0.65, 0); return c; });
  const legL = new THREE.Group(); legL.position.set(-0.7, 0.05, 1.15); g.add(legL);
  add(legL, legGeo, hide, 0, 0, 0);
  const legR = new THREE.Group(); legR.position.set(0.7, 0.05, 1.15); g.add(legR);
  add(legR, legGeo, hide, 0, -0.05, 0, 0.1, 0, 0.18);
  add(g, legGeo, hide, -0.75, 0.05, -1.25, -0.2, 0, -2.95);
  add(g, legGeo, hide, 0.75, 0.05, -1.25, -0.2, 0, 2.95);
  // ailes
  const wingGeo = geo('crDragonWing', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(2.9, 1.5); s.lineTo(4.4, 0.6); s.lineTo(3.7, -0.5); s.lineTo(2.4, -1.0); s.lineTo(1.6, -1.6); s.lineTo(0, -0.6); s.closePath();
    const eg = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
    eg.setAttribute('uv2', eg.attributes.uv.clone());
    return eg;
  });
  const wingL = new THREE.Group(); wingL.position.set(-0.62, 2.72, 0.65); g.add(wingL);
  add(wingL, wingGeo, hide, 0, 0, 0, 0.2, -Math.PI / 2 + 0.25, 0.35, 0.72, 0.68, 0.72);
  const wingR = new THREE.Group(); wingR.position.set(0.62, 2.72, 0.65); g.add(wingR);
  add(wingR, wingGeo, hide, 0, 0, 0, 0.2, Math.PI / 2 - 0.25, -0.35, 0.72, 0.68, 0.72);
  g.userData.anim = { wingL, wingR, legL, legR, head, kind: 'fly', phase: 0 };
  return g;
}

// ------ Boss : le gardien du trône, géant en armure sombre et dorée, marteau de guerre ------
function buildBoss(M) {
  const g = new THREE.Group();
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.46, 1.5, 0); g.add(leg);
    add(leg, limb(0.24, 0.95), M.bossArmor, 0, 0, 0);
    add(leg, box(0.46, 0.26, 0.78), M.bossArmor, 0, -1.28, 0.14);
    add(leg, box(0.5, 0.14, 0.14), M.bossTrim, 0, -0.42, 0.28);
    legs.push(leg);
  }
  add(g, new THREE.CapsuleGeometry(0.82, 0.85, 4, 12), M.bossArmor, 0, 2.75, 0, 0, 0, 0, 1.12, 1, 0.86);
  add(g, box(1.5, 0.24, 1.1), M.bossTrim, 0, 1.9, 0.02); // ceinture
  add(g, geo('crBossEmblem', () => new THREE.OctahedronGeometry(0.3, 0)), M.bossTrim, 0, 2.95, 0.74);
  for (const s of [-1, 1]) {
    add(g, ball(), M.bossArmor, s * 0.98, 3.45, 0, 0, 0, 0, 0.52, 0.44, 0.52);
    const arm = new THREE.Group(); arm.position.set(s * 1.12, 3.3, 0); g.add(arm);
    add(arm, limb(0.19, 0.62), M.bossArmor, 0, 0, 0);
    add(arm, limb(0.17, 0.55), M.bossArmor, 0, -0.82, 0.03);
    add(arm, ball(), M.bossArmor, 0, 0, 0, 0, 0, 0, 0.26, 0.26, 0.26);
    arms.push(arm);
  }
  // tête casquée + couronne d'or + yeux rouges
  const head = new THREE.Group(); head.position.set(0, 4.05, 0.05); g.add(head);
  add(head, ball(), M.bossArmor, 0, 0, 0, 0, 0, 0, 0.46, 0.5, 0.44);
  add(head, box(0.5, 0.09, 0.12), M.bossTrim, 0, 0.02, 0.4);
  add(head, ball(), M.eyeRed, -0.17, 0.12, 0.38, 0, 0, 0, 0.075, 0.06, 0.05);
  add(head, ball(), M.eyeRed, 0.17, 0.12, 0.38, 0, 0, 0, 0.075, 0.06, 0.05);
  add(head, geo('crCrownRing', () => new THREE.CylinderGeometry(0.4, 0.42, 0.18, 12)), M.gold, 0, 0.44, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    add(head, cone(0.09, 0.38), M.gold, Math.sin(a) * 0.36, 0.52, Math.cos(a) * 0.36);
  }
  // cape
  const cape = add(g, new THREE.PlaneGeometry(1.9, 2.7, 1, 4), M.cloth, 0, 2.7, -0.95, 0.14, 0, 0);
  cape.castShadow = false;
  // marteau de guerre dans la main droite
  const hammer = new THREE.Group(); hammer.position.set(0, -1.55, 0.12); arms[1].add(hammer);
  add(hammer, tube(0.1, 0.12, 2.1), M.woodDark, 0, 0, 0, Math.PI, 0, 0);
  add(hammer, box(1.05, 0.72, 0.62), M.iron, 0, -2.15, 0);
  add(hammer, box(1.12, 0.2, 0.7), M.bossTrim, 0, -2.15, 0);
  g.userData.anim = { legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head, kind: 'walk', phase: 0 };
  return g;
}

// Point d'entrée : construit la créature demandée
export function createCreature(type, M) {
  let g;
  if (type === 'squelette') g = buildSkeleton(M);
  else if (type === 'gobelin') g = buildGoblin(M);
  else if (type === 'chauve_souris') g = buildBat(M);
  else if (type === 'dragon') g = buildDragon(M);
  else if (type === 'boss') g = buildBoss(M);
  else g = new THREE.Group();
  g.userData.type = type;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Anime la créature selon son état (rt.state : 'idle' | 'chase' | 'attack' | 'dead').
// Retourne le décalage de hauteur à ajouter à la position de base (vol du dragon et de la chauve-souris).
export function updateCreature(entry, dt, time) {
  const g = entry.group, a = g.userData.anim, rt = entry.rt;
  if (!a || !rt) return 0;
  const kind = a.kind;
  a.phase += dt * (rt.state === 'chase' ? (entry.type === 'gobelin' ? 13 : 8.5) : (rt.state === 'attack' ? 6 : 2.0));
  const ph = a.phase;
  let hover = 0;

  if (rt.state === 'dead') {
    rt.deadT = (rt.deadT || 0) + dt;
    const k = Math.min(1, rt.deadT / 0.55);
    g.rotation.z = (rt.fallDir || 1) * k * 1.45;                  // chute sur le côté
    g.position.y = entry.y + (kind === 'fly' ? Math.max(0, (1 - k)) * 1.4 + 0.22 * entry.scale : 0.12 * k);
    if (a.wingL) a.wingL.rotation.z = (rt.fallDir || 1) * (kind === 'fly' ? 0.9 + k * 0.7 : 0.22);
    if (a.wingR) a.wingR.rotation.z = -(rt.fallDir || 1) * (kind === 'fly' ? 0.9 + k * 0.7 : 0.22);
    if (a.armL) a.armL.rotation.x = 0.3;
    if (a.armR) a.armR.rotation.x = 0.3;
    return 0;
  }
  g.rotation.z = 0;

  if (kind === 'fly') {
    // vol : ailes battantes + flottement
    const baseHover = entry.type === 'chauve_souris' ? 0.35 * Math.sin(time * 2.6 + ph * 0.3) : 0.28 * Math.sin(time * 1.4 + ph * 0.25) + 0.18;
    hover = rt.state === 'idle' ? baseHover : baseHover * 0.7;
    const flapSpeed = rt.state === 'idle' ? 0.55 : 1.0;
    const flap = Math.sin(time * (entry.type === 'chauve_souris' ? 13 : 5.2) * flapSpeed + ph * 0.2);
    if (entry.type === 'dragon') {
      if (a.wingL) a.wingL.rotation.z = 0.22 + flap * 0.45;
      if (a.wingR) a.wingR.rotation.z = -0.22 - flap * 0.45;
      if (a.head) a.head.rotation.x = rt.state === 'attack' ? 0.45 : Math.sin(time * 1.7 + ph * 0.2) * 0.12;
      if (a.legL) a.legL.rotation.x = Math.sin(time * 2.2 + ph * 0.2) * 0.18;
      if (a.legR) a.legR.rotation.x = -Math.sin(time * 2.2 + ph * 0.2) * 0.18;
    } else {
      if (a.wingL) a.wingL.rotation.y = flap * 0.85;
      if (a.wingR) a.wingR.rotation.y = -flap * 0.85;
      if (a.body) a.body.position.y = Math.sin(time * 3.1 + ph * 0.2) * 0.07;
    }
    return hover;
  }

  // Créatures au sol : marche, attaque, repos
  if (rt.state === 'attack') {
    const k = Math.min(1, (rt.attackT || 0) / 0.45);
    const swing = Math.sin(k * Math.PI); // 0 → 1 → 0
    if (a.armR) a.armR.rotation.x = -2.3 * swing;
    if (a.armL) a.armL.rotation.x = 0.4 * swing;
    if (a.legL) a.legL.rotation.x = 0;
    if (a.legR) a.legR.rotation.x = 0;
    if (a.head) a.head.rotation.x = 0.25 * swing;
  } else if (rt.state === 'chase') {
    const sw = Math.sin(ph);
    if (a.legL) a.legL.rotation.x = sw * 0.7;
    if (a.legR) a.legR.rotation.x = -sw * 0.7;
    if (a.armL) a.armL.rotation.x = -sw * 0.55;
    if (a.armR) a.armR.rotation.x = sw * 0.4;
    if (a.head) a.head.rotation.x = 0.08;
  } else if (rt.state === 'rest') {
    // repose près de son point de départ : petites respirations
    const sw = Math.sin(ph * 0.5) * 0.08;
    if (a.legL) a.legL.rotation.x = 0;
    if (a.legR) a.legR.rotation.x = 0;
    if (a.armL) a.armL.rotation.x = sw;
    if (a.armR) a.armR.rotation.x = -sw;
    if (a.head) a.head.rotation.x = 0.05;
  } else {
    const sw = Math.sin(ph * 0.6) * 0.05;
    if (a.legL) a.legL.rotation.x = 0;
    if (a.legR) a.legR.rotation.x = 0;
    if (a.armL) a.armL.rotation.x = sw;
    if (a.armR) a.armR.rotation.x = -sw;
    if (a.head) a.head.rotation.x = Math.sin(ph * 0.4) * 0.06;
  }
  g.position.y = entry.y;
  return hover;
}
