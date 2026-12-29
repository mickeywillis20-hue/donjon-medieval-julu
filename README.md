# Donjon Médiéval de Julu

Un donjon 3D en pierre **à construire pièce par pièce** et **à explorer au doigt**, fait pour le téléphone Android de Julu (outils maison). Tout est en HTML/CSS/JS simples avec Three.js r160 depuis un CDN, et **100 % des images, textures, icônes et sons sont procéduraux** : aucune image à télécharger, aucun compte, rien n'est envoyé sur Internet.

Adresse : https://mickeywillis20-hue.github.io/donjon-medieval-julu/

## Ce que contient le jeu

- **Vue de derrière** : caméra 3D derrière le chevalier, glisser le doigt pour tourner, pincer pour zoomer, joystick tactile en bas à gauche, bouton ⚔️ en bas à droite.
- **Décor** : ciel de fin de journée, ombres longues, lumière chaude, brouillard de profondeur, caverne rocheuse autour du donjon, lagune souterraine avec reflets et vitraux.
- **Salles** : entrée, grande salle, couloir, escalier, pont au-dessus d'un gouffre, salle au trésor, salle du trône, cachot, lagune souterraine. Les murs et les portes s'ajustent tout seuls autour des salles et des couloirs.
- **Éléments** : murs, sols, colonnes, torches, brasiers, tonneaux, caisses (poussables), herbes (soignent), toiles d'araignée, portraits, tapisseries, vitraux, coffres, clés, or, sortie.
- **Pièges** : piques qui jaillissent, dalles qui tombent.
- **Créatures animées** (marche, vol, attaque, mort) : dragon, squelette, gobelin, chauve-souris, et le **boss gardien du trône**.
- **Jeu** : le chevalier se déplace, pousse les caisses, évite les pièges, ramasse clés et trésors, ouvre les coffres, combat les monstres, affronte le boss et sort par le portail. HUD simple : vie, clés, or, nombre de salles.
- **Éditeur** : bouton **✏️ Éditeur** pour basculer. Palette tactile à onglets (Salles, Décor, Pièges, Monstres, Trésors). On touche une salle puis la carte pour la poser, on glisse pour déplacer, et trois curseurs règlent rotation, hauteur et échelle. Sauvegarde automatique sur le téléphone (localStorage), bouton **↺ Réinitialiser**.
- **Hors ligne** : manifest, service worker et icônes pour installer le jeu sur l'écran d'accueil.

## Les 12 effets graphiques (tous actifs en qualité Haut)

1. **Bruit procédural** : terrain de caverne déformé à plusieurs échelles.
2. **Cartes de relief** : normal maps procédurales sur pierre, roche, bois, métal, écailles.
3. **Rugosité** : cartes de rugosité par matière (armure chrome lisse, vitraux vernis, pierre et bois mats).
4. **Occlusion ambiante** : AO précalculée dans les textures + ombre de contact sous le personnage.
5. **Ciel HDRI** : ciel de fin de journée généré (HDR équirectangulaire), lumière et reflets par PMREM.
6. **Ombres douces** : soleil bas, ombres longues, filtre PCF doux.
7. **Réflexion planaire** : la lagune est un miroir (2e rendu depuis sous la surface), reflet déformé par les vagues.
8. **Translucidité** : les vitraux s'illuminent à contre-jour et laissent passer la lumière.
9. **Particules** : poussière de pierre à chaque pas, étincelles aux combats.
10. **Lumière volumétrique** : faisceaux tournants des brasiers et rayons du soleil à travers les vitraux.
11. **Flou de mouvement** : accumulation de plusieurs images ; le personnage reste net, les bords filent.
12. **Étalonnage cinéma** : ombres froides, lumières chaudes, halo, vignette et grain léger.

Qualité **Auto / Bas / Moyen / Haut** : Auto choisit **Moyen** sur téléphone. Le bouton **✨ Qualité** permet d'activer ou de couper chaque effet et de revenir aux réglages de la qualité choisie.

## Fichiers

- `index.html`, `styles.css` : interface tactile (mobile-first, en français)
- `js/main.js` (assemblé à la publication depuis `parts/main-1.txt`, `main-2.txt`, `main-3.txt`) : moteur, caméra, jeu, éditeur, post-traitement, interface
- `js/world.js` : grille du donjon, murs et portes automatiques, pont, gouffre, lagune
- `js/catalog.js` : salles, éléments, palettes, statistiques des créatures
- `js/items.js` : construction 3D des éléments et pièges (textures peintes procédurales)
- `js/creatures.js` : construction et animation des créatures et du boss
- `js/character.js` : le chevalier
- `js/materials.js` : matériaux PBR, shader des vitraux et des faisceaux
- `js/textures.js`, `js/noise.js` : textures procédurales (normales, rugosité, AO, vitraux, ciel HDRI) et bruit
- `sw.js`, `manifest.webmanifest`, `icon.svg`, `icons/`, `tools/make-icons.mjs` : installation sur l'écran d'accueil et hors ligne (icônes PNG générées par le script)
- `.github/workflows/publier.yml` : publication sur GitHub Pages

## Comment jouer en 3 étapes

1. Ouvre https://mickeywillis20-hue.github.io/donjon-medieval-julu/ sur le téléphone (ou passe par la carte **Donjon Médiéval** dans **Mes applis**).
2. Joystick en bas à gauche pour marcher, glisse le doigt pour tourner la caméra, ⚔️ pour attaquer : ramasse les clés 🔑, ouvre les coffres 🧰, évite les pièges et bats le gardien du trône 👹.
3. Touche **✏️ Éditeur** pour construire ton propre donjon (palette en bas, glisser pour déplacer, curseurs rotation/hauteur/échelle), puis **🎮 Jouer** pour y jouer. Tout est sauvegardé sur le téléphone.

Aucune inscription, aucun compte, aucune donnée ne quitte le téléphone.
