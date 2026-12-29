// Matériaux PBR du donjon (pierre, bois, métal, os, écailles…) et shaders du verre et des faisceaux.
// Réutilise les textures procédurales du jeu Dynamic Dungeon Editor (textures.js).
import * as THREE from 'three';
import { SUN_DIR } from './textures.js';
import { valueNoise } from './noise.js';

// Vitrail translucide : la lumière du soleil traverse le verre à contre-jour.
// Le uniform throughOn permet de régler l'effet (menu Qualité → Effet 8).
export const GLASS_SHADER = {
  vertex: /* glsl */`
    varying vec2 vUv; varying vec3 vWorld; varying vec3 vN;
    void main(){
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  frag: /* glsl */`
    uniform sampler2D tMap; uniform sampler2D tRough; uniform vec3 sunDir; uniform float throughOn;
    varying vec2 vUv; varying vec3 vWorld; varying vec3 vN;
    void main(){
      vec4 c = texture2D(tMap, vUv);
      float r = texture2D(tRough, vUv).g;
      vec3 N = normalize(vN);
      vec3 V = normalize(cameraPosition - vWorld);
      vec3 L = normalize(sunDir);
      float back = abs(dot(N, L));
      float through = pow(clamp(dot(V, -L) * 0.5 + 0.5, 0.0, 1.0), 1.6);
      float glow = 0.2 + back * (0.45 + 0.9 * throughOn + 1.5 * through * throughOn);
      vec3 col = pow(c.rgb, vec3(2.2)) * glow * 1.45;
      vec3 R = reflect(-V, N);
      float spec = pow(max(dot(R, L), 0.0), mix(140.0, 10.0, r)) * (1.0 - r) * 3.0;
      col += vec3(1.0, 0.82, 0.55) * spec;
      float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      col += vec3(0.35, 0.48, 0.75) * fres * 0.7;
      gl_FragColor = vec4(col, 1.0);
    }`
};

// Faisceaux volumétriques : rayons du soleil à travers les vitraux + faisceaux tournants des brasiers.
export const BEAM_SHADER = {
  vertex: /* glsl */`
    varying vec3 vWorld; varying vec3 vN; varying float vAlong;
    void main(){
      vAlong = clamp(-position.y, 0.0, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  frag: /* glsl */`
    uniform vec3 color; uniform float intensity; uniform float time;
    varying vec3 vWorld; varying vec3 vN; varying float vAlong;
    void main(){
      vec3 V = normalize(cameraPosition - vWorld);
      float body = pow(abs(dot(normalize(vN), V)), 1.35);
      float fall = smoothstep(0.0, 0.06, vAlong) * (1.0 - smoothstep(0.5, 1.0, vAlong)) * (1.0 - vAlong * 0.55);
      float n = 0.68 + 0.32 * sin(vWorld.y * 2.6 + time * 0.5 + sin(vWorld.x * 1.3 + time * 0.23) * 2.0)
                     * sin(vWorld.z * 2.1 - time * 0.37);
      float a = body * fall * n * intensity;
      gl_FragColor = vec4(color * a, a);
    }`
};

export function createMaterials(tex) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {};

  // ---- Matières pierre / roche / sol (reprises du jeu existant) ----
  M.rock = std({ map: tex.rock.map, normalMap: tex.rock.normalMap, roughnessMap: tex.rock.roughnessMap, aoMap: tex.rock.aoMap, roughness: 1.0, metalness: 0.0, normalScale: new THREE.Vector2(1.6, 1.6) });
  M.bark = std({ map: tex.bark.map, normalMap: tex.bark.normalMap, roughnessMap: tex.bark.roughnessMap, aoMap: tex.bark.aoMap, roughness: 1.0, metalness: 0.0, normalScale: new THREE.Vector2(1.5, 1.5) });
  M.stone = std({ map: tex.stone.map, normalMap: tex.stone.normalMap, roughnessMap: tex.stone.roughnessMap, aoMap: tex.stone.aoMap, roughness: 1.0, metalness: 0.0, normalScale: new THREE.Vector2(1.35, 1.35) });
  M.stoneDark = std({ color: 0x6f6a66, map: tex.stone.map, normalMap: tex.stone.normalMap, roughnessMap: tex.stone.roughnessMap, aoMap: tex.stone.aoMap, roughness: 1.0, metalness: 0.0, normalScale: new THREE.Vector2(1.2, 1.2) });
  M.floor = std({ color: 0xdccbb4, map: tex.stone.map, normalMap: tex.stone.normalMap, roughnessMap: tex.stone.roughnessMap, aoMap: tex.stone.aoMap, roughness: 1.0, metalness: 0.0, normalScale: new THREE.Vector2(1.1, 1.1) });
  M.floorWet = std({ color: 0x93a39a, map: tex.stone.map, normalMap: tex.stone.normalMap, roughnessMap: tex.stone.roughnessMap, aoMap: tex.stone.aoMap, roughness: 0.7, metalness: 0.05, normalScale: new THREE.Vector2(1.2, 1.2) });
  M.ground = std({ map: tex.ground.map, normalMap: tex.ground.normalMap, roughness: 0.95, metalness: 0.0, normalScale: new THREE.Vector2(0.8, 0.8) });
  M.roof = std({ map: tex.roof.map, normalMap: tex.roof.normalMap, roughnessMap: tex.roof.roughnessMap, aoMap: tex.roof.aoMap, roughness: 1.0, metalness: 0.0, normalScale: new THREE.Vector2(1.5, 1.5) });

  // ---- Bois, métaux, tissus ----
  M.wood = std({ color: 0x6a4526, roughness: 0.86, metalness: 0.0, map: tex.bark.map, normalMap: tex.bark.normalMap, normalScale: new THREE.Vector2(1.2, 1.2) });
  M.woodDark = std({ color: 0x3a2617, roughness: 0.9, metalness: 0.0, normalMap: tex.bark.normalMap, normalScale: new THREE.Vector2(0.9, 0.9) });
  M.iron = std({ color: 0x4a4f57, metalness: 0.85, roughness: 0.46, envMapIntensity: 1.0 });
  M.steel = std({ color: 0x8a939d, metalness: 1.0, roughness: 0.42, envMapIntensity: 0.9 });
  M.chrome = std({ color: 0xd8dee8, metalness: 1.0, roughness: 1.0, roughnessMap: tex.chromeRough, envMapIntensity: 1.15 });
  M.gold = std({ color: 0xffc24d, metalness: 1.0, roughness: 0.28, envMapIntensity: 1.5 });
  M.leaves = std({ color: 0x3f8a34, roughness: 0.9, metalness: 0.0 });
  M.leavesDeep = std({ color: 0x235a2b, roughness: 0.92, metalness: 0.0 });
  M.cloth = std({ color: 0x7c1622, roughness: 0.88, metalness: 0.0 });
  M.clothBlue = std({ color: 0x1d3a6b, roughness: 0.88, metalness: 0.0 });
  M.skin = std({ color: 0xd9a47a, roughness: 0.72, metalness: 0.0 });
  M.darkMetal = std({ color: 0x2b2d33, metalness: 0.75, roughness: 0.5 });
  M.lampGlow = std({ color: 0xffdc9a, emissive: 0xffa63a, emissiveIntensity: 2.0, roughness: 0.4 });
  M.fire = std({ color: 0xffc46b, emissive: 0xff7a1a, emissiveIntensity: 3.0, roughness: 0.5 });
  M.crystal = std({ color: 0x7fe7ff, emissive: 0x2bb8e6, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.1 });
  M.eye = std({ color: 0xffe066, emissive: 0xffc400, emissiveIntensity: 4.0, roughness: 0.2 });
  M.eyeRed = std({ color: 0xff5a4a, emissive: 0xff2200, emissiveIntensity: 4.0, roughness: 0.2 });

  // ---- Créatures ----
  M.bone = std({ color: 0xe6dcc4, roughness: 0.72, metalness: 0.0, normalMap: tex.rock.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) });
  M.goblin = std({ color: 0x4c8a35, roughness: 0.7, metalness: 0.0, normalMap: tex.rock.normalMap, normalScale: new THREE.Vector2(0.7, 0.7) });
  M.goblinLeather = std({ color: 0x4a2e1a, roughness: 0.86, metalness: 0.0 });
  M.bat = std({ color: 0x2a2233, roughness: 0.65, metalness: 0.05 });
  M.batWing = std({ color: 0x3b2c47, roughness: 0.7, metalness: 0.0, side: THREE.DoubleSide });
  M.dragon = std({ color: 0x8f1d2c, roughness: 0.55, metalness: 0.15, normalMap: tex.rock.normalMap, normalScale: new THREE.Vector2(1.1, 1.1) });
  M.dragonGreen = std({ color: 0x1f5a48, roughness: 0.5, metalness: 0.2, normalMap: tex.rock.normalMap, normalScale: new THREE.Vector2(1.1, 1.1) });
  M.dragonBelly = std({ color: 0xd8a24a, roughness: 0.6, metalness: 0.1 });
  M.bossArmor = std({ color: 0x2a2530, metalness: 0.8, roughness: 0.42, normalMap: tex.stone.normalMap, normalScale: new THREE.Vector2(0.8, 0.8), envMapIntensity: 1.1 });
  M.bossTrim = std({ color: 0xc9972f, metalness: 1.0, roughness: 0.3, envMapIntensity: 1.4 });

  // ---- Eau, vitrail, faisceaux ----
  M.glass = new THREE.ShaderMaterial({
    uniforms: { tMap: { value: tex.glass.map }, tRough: { value: tex.glass.roughnessMap }, sunDir: { value: SUN_DIR }, throughOn: { value: 1 } },
    vertexShader: GLASS_SHADER.vertex, fragmentShader: GLASS_SHADER.frag, side: THREE.DoubleSide
  });
  M.beam = (color, intensity) => new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Vector3(color[0], color[1], color[2]) }, intensity: { value: intensity }, time: { value: 0 } },
    vertexShader: BEAM_SHADER.vertex, fragmentShader: BEAM_SHADER.frag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  // Fond du gouffre sous le pont
  M.abyss = new THREE.MeshBasicMaterial({ color: 0x04050a, fog: false });

  // Liste des matériaux standards pour les réglages d'effets (normal maps, rugosité, AO)
  M._all = [];
  for (const key of Object.keys(M)) {
    const m = M[key];
    if (m && m.isMeshStandardMaterial) {
      m.userData.baseNormal = m.normalScale ? m.normalScale.clone() : null;
      m.userData.baseRough = m.roughnessMap || null;
      m.userData.baseAo = m.aoMap || null;
      m.userData.baseRoughScalar = m.roughness;
      M._all.push(m);
    }
  }
  return M;
}

// Cache de géométries partagées (une seule copie en mémoire par type)
const GEO = {};
export function geo(key, make) { return GEO[key] || (GEO[key] = make()); }

export function add(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Rocher déformé par du bruit (utilisé par les rochers de la caverne)
export function rockGeometry(seed, detail) {
  const g = new THREE.IcosahedronGeometry(1.35, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.72 + 0.5 * valueNoise(x * 1.6 + seed, z * 1.6 + y * 0.9 - seed) + 0.16 * valueNoise(x * 4.1 - seed, y * 4.1 + z * 2.3);
    p.setXYZ(i, x * n, y * n * 0.82, z * n);
  }
  g.computeVertexNormals();
  g.setAttribute('uv2', g.attributes.uv.clone());
  return g;
}

// Adapte les UV d'une boîte pour que la pierre ne soit pas étirée
export function scaleBoxUV(box, sx, sy) {
  const uv = box.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx * 2, uv.getY(i) * sy * 2);
  box.setAttribute('uv2', box.attributes.uv.clone());
  return box;
}
export function scaleCylUV(cyl, su, sv) {
  const uv = cyl.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  cyl.setAttribute('uv2', cyl.attributes.uv.clone());
  return cyl;
}

// Fusionne plusieurs géométries (même matériau) en une seule pour réduire le nombre de dessins (perf mobile).
export function mergeGeos(list) {
  let vCount = 0, iCount = 0;
  for (const it of list) {
    const g = it.geo;
    vCount += g.attributes.position.count;
    iCount += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), uv2 = new Float32Array(vCount * 2);
  const idx = new (vCount > 65535 ? Uint32Array : Uint16Array)(iCount);
  let vo = 0, io = 0;
  const v = new THREE.Vector3();
  for (const it of list) {
    const g = it.geo;
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, u2 = g.attributes.uv2 || g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos[(vo + i) * 3] = p.getX(i); pos[(vo + i) * 3 + 1] = p.getY(i); pos[(vo + i) * 3 + 2] = p.getZ(i);
      nor[(vo + i) * 3] = n.getX(i); nor[(vo + i) * 3 + 1] = n.getY(i); nor[(vo + i) * 3 + 2] = n.getZ(i);
      uv[(vo + i) * 2] = u.getX(i); uv[(vo + i) * 2 + 1] = u.getY(i);
      uv2[(vo + i) * 2] = u2.getX(i); uv2[(vo + i) * 2 + 1] = u2.getY(i);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
    io += g.index ? g.index.count : p.count;
    vo += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('uv2', new THREE.BufferAttribute(uv2, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
