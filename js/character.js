// Le chevalier de Julu : armure chrome, cape, épée. Repris du jeu Dynamic Dungeon Editor.
// Les membres sont des groupes séparés pour que main.js les anime (marche, attaque, dégâts).
import * as THREE from 'three';
import { add } from './materials.js';

export function createCharacter(M) {
  const g = new THREE.Group();
  const rig = new THREE.Group(); g.add(rig);

  // jambes
  const legGeo = () => new THREE.CapsuleGeometry(0.16, 0.62, 4, 8);
  const bootGeo = () => new THREE.BoxGeometry(0.26, 0.2, 0.42);
  const legL = new THREE.Group(); legL.position.set(-0.2, 0.92, 0); rig.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.2, 0.92, 0); rig.add(legR);
  add(legL, legGeo(), M.steel, 0, -0.38, 0); add(legL, bootGeo(), M.darkMetal, 0, -0.82, 0.07);
  add(legR, legGeo(), M.steel, 0, -0.38, 0); add(legR, bootGeo(), M.darkMetal, 0, -0.82, 0.07);

  // torse en armure chrome
  add(rig, new THREE.CapsuleGeometry(0.32, 0.5, 4, 10), M.chrome, 0, 1.52, 0, 0, 0, 0, 1.05, 1, 0.8);
  add(rig, new THREE.CylinderGeometry(0.34, 0.38, 0.22, 10), M.steel, 0, 1.02, 0, 0, 0, 0, 1, 1, 0.82);
  add(rig, new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome, -0.4, 1.82, 0, 0, 0, 0.25, 1, 0.85, 1);
  add(rig, new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.chrome, 0.4, 1.82, 0, 0, 0, -0.25, 1, 0.85, 1);

  // bras
  const armGeo = () => new THREE.CapsuleGeometry(0.11, 0.52, 4, 8);
  const armL = new THREE.Group(); armL.position.set(-0.46, 1.78, 0); rig.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.46, 1.78, 0); rig.add(armR);
  add(armL, armGeo(), M.steel, 0, -0.36, 0); add(armL, new THREE.SphereGeometry(0.11, 8, 6), M.chrome, 0, -0.68, 0.02);
  add(armR, armGeo(), M.steel, 0, -0.36, 0); add(armR, new THREE.SphereGeometry(0.11, 8, 6), M.chrome, 0, -0.68, 0.02);

  // tête + heaume chrome
  add(rig, new THREE.SphereGeometry(0.22, 14, 10), M.skin, 0, 2.12, 0);
  add(rig, new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M.chrome, 0, 2.16, 0);
  add(rig, new THREE.BoxGeometry(0.36, 0.07, 0.1), M.darkMetal, 0, 2.14, 0.24);
  add(rig, new THREE.ConeGeometry(0.07, 0.3, 6), M.gold, 0, 2.44, -0.02);

  // cape
  const cape = add(rig, new THREE.PlaneGeometry(0.7, 1.08, 1, 4), M.cloth, 0, 1.5, -0.33, 0.16, 0, 0, 1, 1, 1);
  cape.material = M.cloth.clone(); cape.material.side = THREE.DoubleSide;
  cape.castShadow = false;

  // épée à la main droite (elle pivote avec le bras lors de l'attaque)
  const sword = new THREE.Group(); sword.position.set(0, -0.66, 0.04); armR.add(sword);
  add(sword, new THREE.BoxGeometry(0.09, 1.15, 0.035), M.chrome, 0, 0.68, 0);
  add(sword, new THREE.BoxGeometry(0.34, 0.07, 0.08), M.gold, 0, 0.08, 0);
  add(sword, new THREE.CylinderGeometry(0.035, 0.04, 0.24, 6), M.woodDark, 0, -0.06, 0);

  g.userData.rig = rig;
  g.userData.legL = legL; g.userData.legR = legR;
  g.userData.armL = armL; g.userData.armR = armR;
  g.userData.sword = sword;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
