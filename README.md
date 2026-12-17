# PinPilot

**L'atelier de montage électronique sans soudure, guidé pas à pas.**

PinPilot est un site web interactif qui aide à monter des projets d'électronique avec les composants que tu possèdes déjà. Pas de soudure, pas de compte : tu choisis ton kit, tu coches ton matériel, tu décris une idée, puis tu suis un guide clair qui montre quel fil brancher où, avec une vue 3D interactive et le code Arduino commenté.

Le projet de démonstration est prévu pour le kit **ELEGOO UNO R3 Super Starter Kit**.

![Inventaire et générateur de projets](docs/screenshots/inventaire.png)

## Ce que tu peux faire

### Onglet 1 — Mon inventaire & idées

- **Kit de démarrage** : quatre kits pré-remplis (ELEGOO Super Starter, Découverte Minimal, Station Météo & Capteurs, Personnalisé) qui cochent automatiquement les pièces correspondantes.
- **Inventaire sur le bureau** : les 27 pièces du kit sont présentées en cartes illustrées (SVG), rangées par famille, avec leur quantité. Tu coches ou décoches chaque pièce, et tu peux ajouter un composant libre.
- **Fiche pièce** : un clic sur une carte affiche l'illustration en grand, la description, la quantité dans le kit et la présence dans ton inventaire.
- **Vérifier une idée** : tu décris ton projet en une phrase. PinPilot cherche le projet le plus proche dans son catalogue local et indique les pièces nécessaires, celles que tu as et celles qui manquent.
- **Inspire-moi** : un clic propose les projets réalisables uniquement avec les pièces cochées.
- **Montages compatibles** : la carte du projet vedette (avec aperçu de l'écran LCD et code couleur des LED) et deux projets secondaires, avec un badge « Compatible » ou « Manque N pièce(s) » calculé en direct.

### Onglet 2 — Guide de montage 3D

- **Progression** : barre de progression, pourcentage, stepper cliquable et badge dans l'onglet. Les boutons Précédent / Suivant et « Valider l'étape » enregistrent ton avancement.
- **Vue 3D interactive** : l'Arduino Uno, la breadboard 830 points et l'écran LCD 1602 sont de vrais modèles 3D (GLB) intégrés au site et chargés automatiquement à l'ouverture du guide. Le potentiomètre, le DHT11, le HC-SR04, les LED, les résistances et les fils colorés de chaque étape sont modélisés par le code. Si un modèle ne charge pas, une version simplifiée prend le relais.
  - Orbite au glisser, zoom à la molette ou avec les boutons + / −.
  - Caméras **HERO**, **TOP**, **SIDE**, **ISO**, vue conseillée à chaque étape et bouton **Reset vue**.
  - Mode **Filaire** (style CAO) et **Légendes** projetées sur les composants.
  - Les fils de l'étape courante brillent, ceux des étapes précédentes restent visibles en transparence, les suivants sont masqués.
- **Détail de l'étape** : instructions concrètes, tableau de câblage broche par broche avec la couleur de fil recommandée, pièces requises (signalées si elles manquent dans ton inventaire), points à vérifier, astuce et dépannage rapide.
- **Code Arduino** : le code C++ complet et commenté, les bibliothèques à installer et un bouton pour copier le code.

## Le projet de démonstration

**Station météo murale déclenchée par présence** — durée estimée : 45 minutes, niveau intermédiaire, 9 étapes.

Un afficheur mural qui s'allume quand quelqu'un approche :

- le **DHT11** mesure la température et l'humidité de la pièce ;
- le **HC-SR04** détecte une présence à moins d'un mètre ;
- le **LCD 1602** affiche les mesures et un message de diagnostic ;
- trois **LED** donnent l'état en un coup d'œil : verte si tout va bien, jaune si la température sort de la plage de confort, rouge si le capteur ne répond pas ;
- sans présence, l'écran reste sur « En veille ».

Le guide couvre le câblage complet (LCD en mode 4 bits avec potentiomètre de contraste, DHT11, HC-SR04, LED et résistances), les bibliothèques à installer et le code Arduino commenté.

## Comment ça marche

- Tout se passe dans le navigateur : aucun compte, aucun serveur, aucune clé.
- L'inventaire, les pièces ajoutées, la pièce sélectionnée, l'étape en cours et les étapes validées sont enregistrés dans le `localStorage` (clé `pinpilot_v1`).
- L'interface est entièrement en français et s'adapte au PC, à la tablette et au mobile.
- La vue 3D ne se redessine que lorsqu'elle change (orbite, zoom, étape) et passe automatiquement en mode allégé si le navigateur utilise un rendu logiciel (WebGL lent).
- Les modèles 3D réels sont servis avec le site (dossier `public/models/`) : rien à télécharger. Ils sont chargés à l'ouverture du guide, gardés dans le cache du navigateur (Cache Storage `pinpilot-models-v1` et cache HTTP), puis réutilisés hors ligne.
- Si WebGL est bloqué ou si la première image n'arrive pas, la vue 3D bascule sur une illustration de secours et le tableau de câblage reste complet.

## Lancer le site

```sh
bun install
bun run dev
```

Ouvre ensuite l'adresse affichée par Vite.

Pour créer la version de production :

```sh
bun run build
bun run preview
```

## Technique

- Site statique en HTML, CSS et JavaScript, servi par Vite.
- Three.js `0.187` pour la scène 3D (chargée à la demande quand on ouvre le guide).
- Polices auto-hébergées : Plus Jakarta Sans (interface) et JetBrains Mono (libellés techniques, broches, code).
- Aucune dépendance à un service externe.
- Structure du projet :
  - `index.html` — en-tête, onglets coulissants, vues et pied de page.
  - `src/style.css` — design system (lin, terre cuite, sauge), composants, HUD 3D, adaptatif et animations.
  - `src/main.js` — état, sauvegarde locale, onglets, inventaire, analyseur d'idées, guide et branchement de la scène 3D.
  - `src/templates.js` — gabarits HTML des deux onglets et coloration du code Arduino.
  - `src/data.js` — pièces du kit, kits, catalogue de projets, analyse de texte et projet de démonstration.
  - `src/art.js` — illustrations SVG des pièces.
  - `src/ui-art.js` — logo, icônes et illustration de secours de la vue 3D.
  - `src/scene3d.js` — scène Three.js : chargement des modèles GLB réels (Arduino, breadboard, LCD) avec repli procédural, pièces procédurales (capteurs, LED, résistances, fils), textures dessinées, caméras, filaire, légendes, rendu à la demande et mode allégé.
  - `public/models/` — modèles 3D réels au format GLB (185 à 305 Ko chacun) et leurs crédits.

## Modèles 3D et crédits

Les modèles suivants sont l'œuvre de **vinish.dev** (https://vinish.dev/free-3d-models/), publiés sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) et modifiés pour la scène :

- **Microcontroller Dev Board** — Arduino Uno (mise à l'échelle et positionnement).
- **LCD Display Module** — écran LCD 1602 (rotation, mise à l'échelle, écran dynamique ajouté par-dessus la vitre).
- **Breadboard With Jumper Wires** — breadboard 830 points (seule la plaque nue est gardée, texture remplacée pour aligner les trous sur le câblage, mise à l'échelle).

Les LED, résistances, fils, potentiomètre, DHT11 et HC-SR04 sont modélisés par le code de PinPilot. Les crédits complets sont aussi dans [`public/models/CREDITS.md`](public/models/CREDITS.md).

## Avancement

- [x] Base visuelle v1 : thème beige clair, animations en fondu, les deux onglets avec les données de démonstration.
- [x] Refonte v2 : palette lin / terre cuite / sauge, typographies, onglets à pastille coulissante, sections numérotées.
- [x] Inventaire : kits de démarrage, ajout libre, fiche pièce, sauvegarde dans le navigateur.
- [x] Projets : « Vérifier une idée », « Inspire-moi », compatibilité en direct, lancement du guide.
- [x] Guide : progression sauvegardée, contenu complet, code Arduino et copie.
- [x] Vue 3D : scène Three.js, pièces, fils par étape, caméras, filaire, légendes.
- [x] Modèles 3D réels : Arduino, breadboard et LCD (CC BY 4.0), chargés automatiquement et mis en cache.
- [ ] Finitions : guides des projets secondaires (radar, feu tricolore), contrôle tablette, textes.

## Captures d'écran

| Écran | Capture |
| --- | --- |
| Inventaire et générateur de projets | ![Inventaire](docs/screenshots/inventaire.png) |
| Guide 3D — étape 1 | ![Guide 3D](docs/screenshots/guide-3d.png) |
| Guide 3D — étape 7, LED de diagnostic | ![Étape 7](docs/screenshots/guide-etape.png) |
| Version mobile | ![Mobile](docs/screenshots/mobile.png) |
