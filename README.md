# PinPilot

**Don’t buy it, build it.**  
L’atelier de montage électronique sans soudure, guidé en 3D étape par étape.

**En ligne : [pinpilot.nonocars13.workers.dev](https://pinpilot.nonocars13.workers.dev/)**

PinPilot est une application web interactive et 100 % locale (aucun compte, aucune donnée envoyée) pour concevoir et assembler des projets Arduino sans soudure à partir des composants que tu possèdes déjà. Choisis ton kit, coche ton matériel, vérifie une idée en langage naturel, puis suis un guide 3D photoréaliste qui montre où poser chaque pièce, comment brancher chaque fil et comment alimenter le montage.

Conçu autour du kit **ELEGOO UNO R3 Super Starter Kit** (et compatible avec des kits plus simples comme *Découverte Minimal*).

![Accueil scrollytelling PinPilot — Don’t buy it, build it.](docs/screenshots/hero-landing.jpg)

---

## Direction visuelle & Expérience

- **Identité Noir Pur & Liquid Glass** : fond noir `#000000`, typographie éditoriale blanche (**Space Grotesk** + **Plus Jakarta Sans**), accents **cyan `#22d3ee`** et **violet `#a855f7`** inspirés des yeux du robot. Verre dépoli sélectif (`backdrop-filter`) sur la navigation, la barre *« Vérifier une idée »* et les actions principales.
- **Accueil scrollytelling vidéo (`public/scroll.mp4`)** : séquence d’assemblage du robot pilotée directement par le défilement (`video.currentTime` fluide via `blob:` + `requestAnimationFrame`, réversible sur desktop et mobile, sans WebGL sur l’accueil), fondue sur les quatre bords dans le fond noir et débouchant sur **« PinPilot — Don’t buy it, build it. »**.
- **Micro-interactions** : pastilles décalées cyan → violet sur les onglets et actions principales, légère inclinaison 3D et reflet lumineux au survol des cartes, défilement fluide (Lenis sur desktop), respect complet de `prefers-reduced-motion` (le scrub vidéo au scroll reste actif).

---

## Les 3 écrans principaux

### 1. Montages (Catalogue)

![Onglet Montages : barre Vérifier une idée en Liquid Glass, filtres et grille éditoriale](docs/screenshots/montages.jpg)

- **Vérifier une idée** : décris ton projet en une phrase ; PinPilot identifie le montage le plus proche, liste les pièces que tu possèdes et celles qui manquent.
- **Inspire-moi** : propose instantanément des montages 100 % réalisables avec ton inventaire coché.
- **15 montages guidés en 3D** :
  - *Station météo murale déclenchée par présence* (projet vedette, 33 étapes)
  - *Feu tricolore*, *Gyrophare*, *Compteur binaire*, *Radar de recul*, *Boîte à musique*, *Bras articulé au joystick*, *Veilleuse automatique*, *Thermomètre d’appoint*, *Lampe d’ambiance RGB*, *Compteur de passages*, *Minuteur de cuisine*, *Ventilateur thermo-contrôlé*, *Mini console LCD de réflexe* et *Bras robotisé programmable*.
- **Grille éditoriale & Aperçu 3D** : un grand montage mis en avant + grille de cartes avec filtres (niveau, catégorie, tri), badges de compatibilité en direct, aperçus 3D WebP pré-rendus (`960×640`) et modale **Visionneuse 3D** plein cadre (`100dvh`, rotation, zoom, recentrage) pour inspecter le montage fini sous tous les angles.

![Visionneuse 3D plein cadre d’un montage fini sur établi](docs/screenshots/apercu-3d.jpg)

### 2. Inventaire

![Onglet Inventaire : kits de démarrage, tuiles produits sombres et visionneuse 3D interactive](docs/screenshots/inventaire.jpg)

- **Kits de démarrage** : 4 profils prêts à l’emploi (*ELEGOO Super Starter*, *Découverte Minimal*, *Station Météo & Capteurs*, *Personnalisé*).
- **Catalogue produit sombre** : les **27 pièces du kit** + **11 composants bonus hors kit** (OLED I2C, PIR HC-SR501, DHT22, encodeur rotatif, capteur d’humidité du sol, moteur pas-à-pas 28BYJ-48, ULN2003, 2N2222, condensateur, diode, carte type Raspberry Pi), chacun avec sa vignette 3D WebP (`320×320`), coche ronde et badge quantité.
- **Visionneuse 3D interactive** : clic sur n’importe quelle pièce pour la manipuler en 3D sur l’établi et consulter son rôle. Possibilité d’ajouter des composants personnalisés.

### 3. Guide 3D pas à pas

![Onglet Guide 3D : scène photoréaliste sur établi, câble USB-B 5 V, pose guidée et instructions pas à pas](docs/screenshots/guide-3d.jpg)

- **Rendu photoréaliste sur établi** :
  - Pipeline Three.js calibré sans surexposition (`ACESFilmicToneMapping`, `SRGBColorSpace`, `toneMappingExposure = 0.88`, `OutputPass` + `FXAA`, `PCFSoftShadowMap`, HDRI studio).
  - Plan d’établi / tapis antistatique anthracite mat avec `bumpMap` et `roughnessMap` recevant les ombres douces.
  - Breadboard 830 points ABS mate (`2048×1024`) avec trous sombres et sérigraphies lisibles, broches métalliques calibrées (`metalness: 0.85, roughness: 0.25`), fils Dupont fins et mats (`CatmullRomCurve3` + connecteurs 1P réalistes).
  - Modèles 3D **GLB** (Arduino Uno, breadboard, LCD 1602, LED) + **10 pièces Sculta étanches** (`public/models/sculta/` : SG90, relais 5 V, joystick KY-023, moteur DC, bouton, buzzers, LDR, IR VS1838B, DIP-16, DHT11, HC-SR04, potentiomètre).
- **Pose guidée des composants & animations de câblage** :
  - À l’ajout d’une pièce (LCD, capteur, LED, résistance…), le composant apparaît en vol au-dessus de ses trous exacts avec un **repère cible cyan** et un **faisceau d’alignement vertical**, puis descend verticalement jusqu’à s’enclencher.
  - À chaque étape de câblage, les embouts Dupont s’enfichent dans l’axe de leur broche, le fil glisse avec une pointe lumineuse teintée à sa couleur et un anneau de confirmation s’ouvre sur le point d’arrivée.
  - Bouton **Voir le branchement** / **Voir la pose** rejouable à volonté (gros plan sur les broches ou réinsertion du composant).
- **Alimentation 3D intégrée (USB-B 5 V & autonome)** :
  - À l’étape *Code & téléversement*, un **câble USB-B 3D réaliste** vient se brancher dans le port argenté de l’Arduino Uno et reste connecté pendant le test.
  - Chaque guide explique clairement comment alimenter le montage : **USB 5 V** (PC pour téléverser, puis chargeur USB 5 V ou powerbank en autonome) ou **prise Jack DC noire (7–12 V / pile 9 V)**.
- **Sons mécaniques discrets (Web Audio)** : clics d’enfichage Dupont, enclenchement des pièces et carillon doux de validation synthétisés localement (zéro fichier audio), avec bouton **Son** dans la barre d’outils.
- **Navigation, Code & Partage** : caméras `3/4`, `Dessus`, `Côté`, `Iso`, mode `Filaire`, `Légendes`, code Arduino C++ commenté avec copie en 1 clic, partage d’étape par **QR code** (`?guide=…&etape=…`), et **Assistant d’aide local** hors ligne.

<p align="center">
  <img src="docs/screenshots/mobile-guide.jpg" alt="Vue mobile 390 px du Guide 3D PinPilot" width="320" />
</p>

---

## Qualité du câblage 3D

Les **264 fils** des 14 guides génériques sont routés automatiquement en 3D autour des composants (A* sur grille 6 couches + lissage Catmull-Rom centripète) et vérifiés par script :

```sh
bun run audit:wires -- --check
# TOTAL { wires: 264, coll: 0, touch: 0, over: 0, cross: 0, junc: 6, unres: 0 }
```

---

## Développement & Déploiement

### Lancer en local

```sh
bun install
bun run dev
```

### Build de production & vérifications

```sh
bun run audit:wires -- --check
bun install --frozen-lockfile
bun run build
bun run preview
```

### Déploiement Cloudflare Workers

Le site est déployé sur **[pinpilot.nonocars13.workers.dev](https://pinpilot.nonocars13.workers.dev/)** via `wrangler.jsonc` (assets statiques servis depuis `dist/`).

```sh
bun run build
npx wrangler deploy
```

---

## Architecture du projet

```text
index.html                     Point d’entrée, navigation Liquid Glass, modales & aide
public/
  scroll.mp4                   Vidéo scrollytelling de l’accueil (scrub au scroll)
  env/studio.hdr               HDRI studio pour les reflets PBR
  models/                      Modèles GLB réels + modèles Sculta (public/models/sculta/)
  previews/                    15 aperçus 3D WebP (960×640) des montages finis
  thumbs/                      38 vignettes 3D WebP (320×320) de l’inventaire
scripts/
  audit-wires.mjs              Audit automatisé des 264 fils 3D (0 collision)
  build-sculta-models.mjs      Compilation des sources .sculta vers GLB
src/
  main.js                      État, localStorage, onglets, modales, chat & événements
  intro.js                     Scrollytelling vidéo (blob: + rAF, desktop & mobile)
  ui-motion.js                 Lenis (desktop), tilt 3D cartes, View Transitions
  templates.js                 Gabarits HTML (Montages, Inventaire, Guide 3D, modales)
  data.js                      Kit, pièces bonus, catalogue et projet Station Météo
  guides*.js                   14 guides pas à pas (bases, capteurs, intermédiaire)
  guide-scenes.js              Mises en page 3D et routeur A* sans collision
  scene3d.js                   Scène 3D de la station météo (33 étapes)
  scene3d-generic.js           Moteur 3D générique des 14 autres guides
  partviewer.js                Visionneuse 3D des pièces (Inventaire)
  postfx.js                    Pipeline OutputPass (ACES + sRGB) + FXAA
  env-hdri.js                  Environnement studio PBR + intensités calibrées
  table-texture.js             Établi / tapis antistatique mat (couleur + bump/roughness)
  wire-geo.js                  Connecteurs Dupont 1P et câble d’alimentation USB-B 3D
  anim-fx.js                   Anneaux d’insertion et faisceaux d’alignement vertical
  sound-fx.js                  Synthèse Web Audio mécanique discrète (local)
  scene-demo.js                Démonstrations animées de fin de montage
  parts3d*.js                  Modèles procéduraux PBR et socle commun
  styles/                      CSS modulaire par composant (tokens, base, header,
                               hero-video, montages, inventaire, guide, modals-chat)
```

---

## Crédits & Licences

- **Modèles GLB** (Arduino Uno, LCD 1602, breadboard 830, LED 5 mm, carte type Raspberry Pi) : **vinish.dev** sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adaptés pour PinPilot. Détails complets dans [`public/models/CREDITS.md`](public/models/CREDITS.md).
- **Modèles Sculta** (`public/models/sculta/`) et **pièces procédurales** (`src/parts3d*.js`) : créés pour PinPilot.
- **Polices auto-hébergées** : Space Grotesk & Plus Jakarta Sans (`@fontsource-variable`).
- **QR Code** : `qrcode-generator` (MIT).
- **Décodeur Draco** : Three.js (Apache 2.0), chargé uniquement si nécessaire.
