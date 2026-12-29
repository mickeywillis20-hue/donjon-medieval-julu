// Créatures du donjon : dragon, squelette, gobelin, chauve-souris et gardien du trône (boss).
// Chaque créature est un groupe 3D avec des membres animés (userData.parts).
import * as THREE from 'three';
import { add, geo } from './materials.js';
import { ridged } from './noise.js';

function spike(r, h, seg = 6) { return new THREE.ConeGeometry(r, h, seg); }

function makeDragon(M) {
  const g = new THREE.Group();
  const bodyM = M.dragon, bellyM = M.dragonBelly, wingM = M.dragon;
  // corps le long de Z (tête vers +Z)
  const body = add(g, new THREE.CapsuleGeometry(0.55, 1.5, 5, 10), bodyM, 0, 1.15, 0, Math.PI / 2, 0, 0, 1.05, 1, 1.15);
  add(g, new THREE.SphereGeometry(0.5, 12, 8), bellyM, 0, 0.95, 0.1, 0, 0, 0, 0.9, 0.55, 1.6);
  // cou + tête
  add(g, new THREE.CapsuleGeometry(0.3, 0.85, 4, 8), bodyM, 0, 1.75, 1.15, -0.6, 0, 0);
  const head = new THREE.Group(); head.position.set(0, 2.25, 1.75); g.add(head);
  add(head, new THREE.BoxGeometry(0.62, 0.5, 0.85), bodyM, 0, 0, 0.12);
  add(head, new THREE.BoxGeometry(0.46, 0.3, 0.62), bodyM, 0, -0.1, 0.68);
  add(head, spike(0.09, 0.26), M.bone, -0.24, 0.1, 0.94, Math.PI / 2, 0, 0);
  add(head, spike(0.09, 0.26), M.bone, 0.24, 0.1, 0.94, Math.PI / 2, 0, 0);
  for (const s of [-1, 1]) {
    add(head, spike(0.12, 0.62), M.dragonBelly, s * 0.26, 0.42, -0.05, -0.45, 0, s * 0.3);
    add(head, new THREE.SphereGeometry(0.075, 8, 6), M.eye, s * 0.26, 0.14, 0.42);
  }
  // ailes membraneuses (battement)
  const wingGeo = geo('dragonWing', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(1.35, 0.35); s.lineTo(1.75, 1.15); s.lineTo(1.0, 0.95); s.lineTo(1.28, 1.65); s.lineTo(0.55, 1.25); s.lineTo(0.62, 1.95); s.lineTo(0, 1.2); s.lineTo(-0.25, 0.6); s.closePath();
    const w = new THREE.ShapeGeometry(s);
    w.setAttribute('uv2', w.attributes.uv.clone());
    return w;
  });
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.42, 1.6, 0.05); g.add(w);
    const mem = add(w, wingGeo, wingM, 0, 0, 0, 0, 0, 0, s * 1.05, 1.05, 1.05);
    mem.castShadow = true;
    add(w, new THREE.CylinderGeometry(0.045, 0.035, 1.5, 6), M.dragonBelly, s * 0.72, 0.26, 0.02, 0, 0, -s * 1.1);
    wings.push(w);
  }
  // queue
  const tail = [];
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group(); seg.position.set(0, 1.12 - i * 0.1, -1.05 - i * 0.5);
    add(seg, new THREE.CapsuleGeometry(0.4 - i * 0.08, 0.5, 4, 7), bodyM, 0, 0, 0, Math.PI / 2, 0, 0);
    g.add(seg); tail.push(seg);
  }
  add(g, spike(0.12, 0.46), M.bone, 0, 1.0, -3.15, -Math.PI / 2 - 0.4, 0, 0);
  // pattes
  const legs = [];
  for (const [x, z] of [[-0.55, 0.6], [0.55, 0.6], [-0.55, -0.55], [0.55, -0.55]]) {
    const lg = new THREE.Group(); lg.position.set(x, 0.78, z); g.add(lg);
    add(lg, new THREE.CapsuleGeometry(0.16, 0.42, 4, 7), bodyM, 0, -0.22, 0);
    add(lg, new THREE.BoxGeometry(0.3, 0.14, 0.38), M.dragonBelly, 0, -0.5, 0.1);
    legs.push(lg);
  }
  // crête dorsale
  for (let i = 0; i < 5; i++) add(g, spike(0.13, 0.4), M.bone, 0, 1.8 - i * 0.045, 0.5 - i * 0.42, -0.15, 0, 0);
  g.userData.parts = { wings, tail, legs, head };
  return g;
}

function makeSkeleton(M) {
  const g = new THREE.Group();
  const B = M.bone;
  const legs = [];
  for (const s of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(s * 0.15, 0.82, 0); g.add(lg);
    add(lg, new THREE.CylinderGeometry(0.05, 0.045, 0.66, 6), B, 0, -0.35, 0);
    add(lg, new THREE.SphereGeometry(0.08, 7, 5), B, 0, -0.7, 0);
    add(lg, new THREE.BoxGeometry(0.16, 0.07, 0.28), B, 0, -0.76, 0.06);
    legs.push(lg);
  }
  add(g, new THREE.SphereGeometry(0.24, 8, 6), B, 0, 0.86, 0, 0, 0, 0, 1.05, 0.65, 0.8);
  add(g, new THREE.CylinderGeometry(0.06, 0.07, 0.55, 7), B, 0, 1.2, 0);
  add(g, new THREE.CapsuleGeometry(0.24, 0.34, 4, 8), B, 0, 1.52, 0, 0, 0, 0, 1.1, 1, 0.7);
  for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(0.36, 0.05, 0.12), B, 0, 1.32 + i * 0.15, 0.12);
  // bras
  const arms = [];
  for (const s of [-1, 1]) {
    const ar = new THREE.Group(); ar.position.set(s * 0.36, 1.72, 0); g.add(ar);
    add(ar, new THREE.CapsuleGeometry(0.05, 0.38, 4, 6), B, 0, -0.24, 0);
    add(ar, new THREE.CapsuleGeometry(0.045, 0.34, 4, 6), B, 0, -0.62, 0.08, -0.35, 0, 0);
    arms.push(ar);
  }
  // tête + crâne
  add(g, new THREE.CylinderGeometry(0.08, 0.09, 0.14, 6), B, 0, 1.86, 0);
  add(g, new THREE.SphereGeometry(0.24, 12, 10), B, 0, 2.14, 0, 0, 0, 0, 1, 1.1, 1.05);
  add(g, new THREE.BoxGeometry(0.26, 0.12, 0.18), B, 0, 1.94, 0.13);
  for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.06, 8, 6), M.darkMetal, s * 0.095, 2.16, 0.19);
  add(g, new THREE.BoxGeometry(0.05, 0.06, 0.05), M.darkMetal, 0, 2.04, 0.23);
  // épée rouillée
  const sw = new THREE.Group(); sw.position.set(0.4, 1.35, 0.22); sw.rotation.x = -0.5; g.add(sw);
  add(sw, new THREE.BoxGeometry(0.075, 0.95, 0.03), M.iron, 0, 0.5, 0, 0, 0, 0);
  add(sw, new THREE.BoxGeometry(0.28, 0.06, 0.07), M.gold, 0, 0.02, 0);
  g.userData.parts = { legs, arms, sword: sw };
  return g;
}

function makeGoblin(M) {
  const g = new THREE.Group();
  const G = M.goblin;
  const legs = [];
  for (const s of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(s * 0.16, 0.62, 0); g.add(lg);
    add(lg, new THREE.CapsuleGeometry(0.1, 0.3, 4, 7), M.goblinLeather, 0, -0.28, 0);
    add(lg, new THREE.BoxGeometry(0.2, 0.12, 0.32), G, 0, -0.56, 0.06);
    legs.push(lg);
  }
  add(g, new THREE.CapsuleGeometry(0.3, 0.38, 4, 10), G, 0, 1.05, 0, 0, 0, 0, 1.05, 1, 0.85);
  add(g, new THREE.CylinderGeometry(0.32, 0.36, 0.16, 10), M.goblinLeather, 0, 0.72, 0, 0, 0, 0, 1, 1, 0.85);
  // bras + massue
  const arms = [];
  for (const s of [-1, 1]) {
    const ar = new THREE.Group(); ar.position.set(s * 0.36, 1.34, 0); g.add(ar);
    add(ar, new THREE.CapsuleGeometry(0.085, 0.32, 4, 6), G, 0, -0.24, 0);
    add(ar, new THREE.SphereGeometry(0.1, 7, 5), G, 0, -0.48, 0.02);
    arms.push(ar);
  }
  const club = new THREE.Group(); club.position.set(0, -0.5, 0.05); arms[1].add(club);
  add(club, new THREE.CylinderGeometry(0.06, 0.045, 0.85, 7), M.woodDark, 0, 0.32, 0.1, 0.7, 0, 0);
  add(club, new THREE.SphereGeometry(0.17, 8, 6), M.woodDark, 0, 0.66, 0.36, 0, 0, 0, 1, 1.15, 1);
  for (const a of [0, 1.3, 2.6, 3.9]) add(club, spike(0.035, 0.17), M.iron, Math.cos(a) * 0.14, 0.72, 0.36 + Math.sin(a) * 0.14, Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3);
  // tête + grandes oreilles
  add(g, new THREE.SphereGeometry(0.27, 12, 9), G, 0, 1.62, 0.02, 0, 0, 0, 1.08, 0.95, 1);
  for (const s of [-1, 1]) {
    add(g, new THREE.ConeGeometry(0.11, 0.46, 5), G, s * 0.38, 1.68, -0.02, 0.1, 0, -s * 1.15);
    add(g, new THREE.SphereGeometry(0.05, 7, 5), M.eyeRed, s * 0.11, 1.66, 0.24);
  }
  add(g, new THREE.ConeGeometry(0.055, 0.2, 5), G, 0, 1.58, 0.29, Math.PI / 2, 0, 0);
  add(g, new THREE.BoxGeometry(0.2, 0.05, 0.06), M.bone, 0, 1.47, 0.23);
  g.userData.parts = { legs, arms, club };
  return g;
}

function makeBat(M) {
  const g = new THREE.Group();
  add(g, new THREE.SphereGeometry(0.2, 10, 8), M.bat, 0, 0, 0, 0, 0, 0, 1, 1.1, 1.25);
  const head = new THREE.Group(); head.position.set(0, 0.1, 0.22); g.add(head);
  add(head, new THREE.SphereGeometry(0.13, 9, 7), M.bat, 0, 0, 0);
  for (const s of [-1, 1]) {
    add(head, new THREE.ConeGeometry(0.05, 0.2, 5), M.bat, s * 0.09, 0.17, 0, 0, 0, -s * 0.25);
    add(head, new THREE.SphereGeometry(0.032, 6, 5), M.eyeRed, s * 0.055, 0.03, 0.105);
  }
  add(head, new THREE.ConeGeometry(0.025, 0.07, 4), M.eyeRed, 0, -0.02, 0.15, Math.PI / 2, 0, 0);
  const wGeo = geo('batWing', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.65, 0.3); s.lineTo(1.05, 0.05); s.lineTo(0.8, -0.25); s.lineTo(0.55, -0.15); s.lineTo(0.35, -0.5); s.lineTo(0.15, -0.3); s.lineTo(0, -0.45); s.closePath();
    const w = new THREE.ShapeGeometry(s); w.setAttribute('uv2', w.attributes.uv.clone()); return w;
  });
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.1, 0.06, 0); g.add(w);
    const m = add(w, wGeo, M.batWing, 0, 0, 0, 0, 0, 0, s * 1.1, 1.1, 1.1);
    m.castShadow = true;
    wings.push(w);
  }
  // petites pattes
  for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.018, 0.014, 0.16, 5), M.bat, s * 0.07, -0.22, -0.02);
  g.userData.parts = { wings, head };
  return g;
}

function makeBoss(M) {
  // Gardien du trône : grand chevalier démoniaque en armure sombre et or, cornes, cape, hallebarde.
  const g = new THREE.Group();
  const legs = [];
  for (const s of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(s * 0.32, 1.35, 0); g.add(lg);
    add(lg, new THREE.CapsuleGeometry(0.22, 0.78, 4, 8), M.bossArmor, 0, -0.5, 0);
    add(lg, new THREE.BoxGeometry(0.4, 0.3, 0.62), M.bossArmor, 0, -1.12, 0.1);
    add(lg, new THREE.BoxGeometry(0.42, 0.1, 0.14), M.bossTrim, 0, -0.2, 0.16);
    legs.push(lg);
  }
  add(g, new THREE.CylinderGeometry(0.7, 0.82, 0.55, 10), M.bossArmor, 0, 1.5, 0, 0, 0, 0, 1, 1, 0.8);
  add(g, new THREE.CapsuleGeometry(0.55, 0.75, 5, 10), M.bossArmor, 0, 2.36, 0, 0, 0, 0, 1.15, 1, 0.85);
  add(g, new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.bossTrim, 0, 2.86, 0.16, 0, 0, 0, 1.35, 0.8, 0.7);
  add(g, new THREE.BoxGeometry(0.9, 0.32, 0.2), M.bossTrim, 0, 1.98, 0.42);
  // cape déchirée
  const cape = add(g, new THREE.PlaneGeometry(1.45, 2.1, 3, 5), M.cloth, 0, 2.1, -0.56, 0.18, 0, 0);
  cape.material = M.cloth.clone(); cape.material.side = THREE.DoubleSide; cape.castShadow = false;
  // bras + hallebarde
  const arms = [];
  for (const s of [-1, 1]) {
    const ar = new THREE.Group(); ar.position.set(s * 0.86, 2.62, 0); g.add(ar);
    add(ar, new THREE.CapsuleGeometry(0.2, 0.56, 4, 8), M.bossArmor, 0, -0.38, 0);
    add(ar, new THREE.SphereGeometry(0.2, 9, 7), M.bossArmor, 0, -0.98, 0.08, 0, 0, 0, 1, 1.1, 1.05);
    add(ar, new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M.bossTrim, 0, -0.02, 0, 0, 0, s * 0.3, 1, 0.8, 1);
    arms.push(ar);
  }
  const halberd = new THREE.Group(); halberd.position.set(0, -0.95, 0.12); arms[1].add(halberd);
  add(halberd, new THREE.CylinderGeometry(0.055, 0.055, 3.3, 7), M.woodDark, 0, 0.5, 0);
  add(halberd, new THREE.BoxGeometry(0.62, 0.56, 0.06), M.chrome, 0.3, 1.72, 0);
  add(halberd, spike(0.11, 0.55, 6), M.chrome, 0, 2.42, 0, 0, 0, 0);
  add(halberd, new THREE.SphereGeometry(0.11, 8, 6), M.gold, 0, 1.28, 0);
  // tête casquée + cornes + yeux ardents
  add(g, new THREE.SphereGeometry(0.36, 14, 10), M.bossArmor, 0, 3.26, 0, 0, 0, 0, 1, 1.02, 1);
  add(g, new THREE.BoxGeometry(0.5, 0.09, 0.2), M.darkMetal, 0, 3.24, 0.29);
  for (const s of [-1, 1]) {
    add(g, spike(0.12, 0.78, 7), M.bossTrim, s * 0.34, 3.7, -0.04, -0.25, 0, -s * 0.62);
    add(g, spike(0.06, 0.32, 6), M.bossTrim, s * 0.5, 3.52, -0.02, -0.25, 0, -s * 1.15);
    add(g, new THREE.SphereGeometry(0.07, 8, 6), M.eyeRed, s * 0.15, 3.29, 0.34);
  }
  add(g, new THREE.ConeGeometry(0.1, 0.42, 6), M.bossTrim, 0, 3.82, 0);
  // épaulettes à pointes
  for (const s of [-1, 1]) {
    add(g, new THREE.SphereGeometry(0.36, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), M.bossArmor, s * 0.92, 2.86, 0, 0, 0, -s * 0.35, 1.1, 0.85, 1.05);
    add(g, spike(0.08, 0.42, 6), M.bossTrim, s * 1.05, 3.12, 0, 0, 0, -s * 0.45);
  }
  // couronne de gardien au-dessus du casque
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(g, spike(0.055, 0.26, 5), M.gold, Math.cos(a) * 0.26, 3.62, Math.sin(a) * 0.26);
  }
  g.userData.parts = { legs, arms, halberd };
  return g;
}

export function createCreature(type, M) {
  switch (type) {
    case 'dragon': return makeDragon(M);
    case 'squelette': return makeSkeleton(M);
    case 'gobelin': return makeGoblin(M);
    case 'chauve_souris': return makeBat(M);
    case 'boss': return makeBoss(M);
    default: return new THREE.Group();
  }
}

// Animation procédurale selon l'état : 'idle', 'move', 'attack', 'dead'
// t : temps (s), speedMul : vitesse de déplacement (avance plus vite quand la créature court)
export function animateCreature(g, type, state, t, moveAmt = 0, attackT = 0) {
  const P = g.userData.parts; if (!P) return;
  const walk = state === 'move' ? moveAmt : (state === 'idle' ? moveAmt * 0.35 : 0);
  if (type === 'dragon') {
    const flap = Math.sin(t * (state === 'attack' ? 7 : 2.2) + 0.4);
    for (let i = 0; i < P.wings.length; i++) {
      const s = i === 0 ? -1 : 1;
      P.wings[i].rotation.z = s * (0.25 + flap * 0.42 + (state === 'attack' ? 0.35 : 0));
      P.wings[i].rotation.x = Math.sin(t * 1.9) * 0.12;
    }
    P.head.rotation.x = Math.sin(t * 1.4) * 0.08 - (state === 'attack' ? -0.35 * Math.abs(Math.sin(attackT * 6)) : 0);
    P.head.rotation.y = Math.sin(t * 0.7) * 0.2;
    for (let i = 0; i < P.tail.length; i++) {
      P.tail[i].rotation.y = Math.sin(t * 2.0 - i * 0.7) * 0.3;
      P.tail[i].rotation.x = Math.sin(t * 1.3 - i * 0.5) * 0.08;
    }
    for (let i = 0; i < P.legs.length; i++) P.legs[i].rotation.x = walk > 0.05 ? Math.sin(t * 8.5 + (i % 2) * Math.PI + (i > 1 ? Math.PI / 2 : 0)) * 0.45 * walk : 0;
    if (state === 'attack') P.wings.forEach((w, i) => { w.rotation.x = -0.4 * Math.abs(Math.sin(attackT * 5)); });
  } else if (type === 'squelette') {
    for (let i = 0; i < P.legs.length; i++) P.legs[i].rotation.x = walk > 0.05 ? Math.sin(t * 8 + i * Math.PI) * 0.55 * walk : 0;
    P.arms[0].rotation.x = reachClamp(P.arms[0], -0.1 + Math.sin(t * 1.1) * 0.1 - walk * 0.3);
    P.arms[1].rotation.x = -0.7 - (state === 'attack' ? 0.95 * Math.abs(Math.sin(attackT * 9)) : 0) + Math.sin(t * 1.2) * 0.06;
    P.arms[1].rotation.z = 0.12;
    P.sword.visible = true;
  } else if (type === 'gobelin') {
    for (let i = 0; i < P.legs.length; i++) P.legs[i].rotation.x = walk > 0.05 ? Math.sin(t * 11 + i * Math.PI) * 0.7 * walk : 0;
    P.arms[0].rotation.x = 0.25 * Math.sin(t * 2.2) - walk * 0.5;
    P.arms[1].rotation.x = -0.35 - (state === 'attack' ? 1.25 * Math.abs(Math.sin(attackT * 9)) : 0.15 * Math.sin(t * 2.4));
    g.position.y += 0;
  } else if (type === 'chauve_souris') {
    const flap = Math.sin(t * 13 + 0.2);
    P.wings[0].rotation.z = -0.15 - flap * 0.65;
    P.wings[1].rotation.z = 0.15 + flap * 0.65;
    P.head.rotation.x = Math.sin(t * 3.1) * 0.15;
  } else if (type === 'boss') {
    for (let i = 0; i < P.legs.length; i++) P.legs[i].rotation.x = walk > 0.05 ? Math.sin(t * 5.2 + i * Math.PI) * 0.42 * walk : 0;
    P.arms[0].rotation.x = 0.2 * Math.sin(t * 1.6) - walk * 0.35;
    P.arms[1].rotation.x = -0.3 - (state === 'attack' ? 1.2 * Math.abs(Math.sin(attackT * 5)) : 0.08 * Math.sin(t * 1.7)) - walk * 0.25;
    P.halberd.rotation.x = state === 'attack' ? 0.5 * Math.abs(Math.sin(attackT * 5)) : 0.1;
  }
}

function reachClamp(obj, v) { obj.rotation.x = v; return v; }
