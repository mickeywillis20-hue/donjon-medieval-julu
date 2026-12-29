// Catalogue du donjon : types de salles (posées sur la grille) et d'éléments (posés librement).
// Chaque entrée donne son libellé, son emoji, son rayon de sélection et sa catégorie de palette.

export const ROOM_TYPES = {
  entree:   { label: 'Entrée',          emoji: '🚪', w: 3, d: 3 },
  salle:    { label: 'Grande salle',    emoji: '🏛️', w: 5, d: 5 },
  couloir:  { label: 'Couloir',         emoji: '🚶', w: 3, d: 1 },
  escalier: { label: 'Escalier',        emoji: '🪜', w: 2, d: 2 },
  pont:     { label: 'Pont',            emoji: '🌉', w: 3, d: 1 },
  tresor:   { label: 'Salle au trésor', emoji: '💰', w: 3, d: 3 },
  trone:    { label: 'Salle du trône',  emoji: '👑', w: 5, d: 5 },
  cachot:   { label: 'Cachot',          emoji: '⛓️', w: 3, d: 3 },
  lagune:   { label: 'Lagune souterraine', emoji: '🌊', w: 5, d: 5 }
};

// cat : decor | tresor | piege | monstre ; solid : rayon de collision au sol (0 ou absent = traversable)
// pushable : la caisse peut être poussée en mode jeu.
export const ITEM_TYPES = {
  // --- Décor et structure ---
  mur:        { label: 'Mur',        emoji: '🧱', radius: 2.2, cat: 'decor' },
  sol:        { label: 'Sol',        emoji: '⬜', radius: 2.0, cat: 'decor' },
  colonne:    { label: 'Colonne',    emoji: '🏛️', radius: 0.9, cat: 'decor', solid: 0.62 },
  torche:     { label: 'Torche',     emoji: '🔥', radius: 0.6, cat: 'decor' },
  brasier:    { label: 'Brasier',    emoji: '🔦', radius: 1.1, cat: 'decor', solid: 0.7 },
  tonneau:    { label: 'Tonneau',    emoji: '🛢️', radius: 0.7, cat: 'decor', solid: 0.55 },
  caisse:     { label: 'Caisse',     emoji: '📦', radius: 0.7, cat: 'decor', solid: 0.58, pushable: true },
  herbes:     { label: 'Herbes',     emoji: '🌿', radius: 0.7, cat: 'decor' },
  toile:      { label: 'Toile',      emoji: '🕸️', radius: 1.0, cat: 'decor' },
  portrait:   { label: 'Portrait',   emoji: '🖼️', radius: 0.9, cat: 'decor' },
  tapisserie: { label: 'Tapisserie', emoji: '🏴', radius: 1.0, cat: 'decor' },
  vitrail:    { label: 'Vitrail',    emoji: '🪟', radius: 2.2, cat: 'decor' },
  // --- Trésors et fin de niveau ---
  coffre:     { label: 'Coffre',     emoji: '🧰', radius: 0.8, cat: 'tresor', solid: 0.5 },
  cle:        { label: 'Clé',        emoji: '🔑', radius: 0.5, cat: 'tresor' },
  or:         { label: 'Or',         emoji: '💰', radius: 0.6, cat: 'tresor' },
  sortie:     { label: 'Sortie',     emoji: '🌀', radius: 1.4, cat: 'tresor' },
  // --- Pièges ---
  piques:     { label: 'Piques',     emoji: '⚔️', radius: 1.0, cat: 'piege' },
  dalle:      { label: 'Dalle qui tombe', emoji: '🪨', radius: 1.1, cat: 'piege' },
  // --- Créatures ---
  dragon:         { label: 'Dragon',        emoji: '🐉', radius: 2.0, cat: 'monstre', solid: 0.95 },
  squelette:      { label: 'Squelette',     emoji: '💀', radius: 0.8, cat: 'monstre', solid: 0.45 },
  gobelin:        { label: 'Gobelin',       emoji: '👺', radius: 0.8, cat: 'monstre', solid: 0.45 },
  chauve_souris:  { label: 'Chauve-souris', emoji: '🦇', radius: 0.7, cat: 'monstre', solid: 0.35 },
  boss:           { label: 'Gardien du trône', emoji: '👹', radius: 2.3, cat: 'monstre', solid: 1.25 }
};

// Groupes de la palette tactile de l'éditeur
export const PALETTE_GROUPS = [
  { id: 'salles',  label: 'Salles',   emoji: '🏛️' },
  { id: 'decor',   label: 'Décor',    emoji: '🧱' },
  { id: 'piege',   label: 'Pièges',   emoji: '⚔️' },
  { id: 'monstre', label: 'Monstres', emoji: '🐉' },
  { id: 'tresor',  label: 'Trésors',  emoji: '💰' }
];

// Hauteur par défaut de certains éléments quand on les pose depuis la palette (en mètres)
export const DEFAULT_Y = { portrait: 1.5, tapisserie: 0.2, toile: 1.4, chauve_souris: 1.9, vitrail: 0.0 };

// Points de vie, dégâts et vitesse des créatures (utilisés par le mode jeu)
export const CREATURE_STATS = {
  squelette:     { hp: 4,  dmg: 8,  speed: 2.0, aggro: 9,  range: 1.7, cd: 1.25 },
  gobelin:       { hp: 3,  dmg: 6,  speed: 3.1, aggro: 10, range: 1.6, cd: 1.0 },
  chauve_souris: { hp: 2,  dmg: 4,  speed: 3.3, aggro: 12, range: 1.5, cd: 0.9 },
  dragon:        { hp: 8,  dmg: 14, speed: 2.7, aggro: 12, range: 2.9, cd: 1.6 },
  boss:          { hp: 22, dmg: 18, speed: 1.9, aggro: 14, range: 3.1, cd: 1.8 }
};

export function isRoomType(type) { return !!ROOM_TYPES[type]; }
