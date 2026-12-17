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
- **Vue 3D interactive** : Arduino Uno, breadboard 830 points, LCD 1602, potentiomètre, DHT11, HC-SR04, LED et résistances sont modélisés en 3D, avec les fils colorés de chaque étape.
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
  - `src/scene3d.js` — scène Three.js : modèles procéduraux, textures dessinées, fils par étape, caméras, filaire, légendes, rendu à la demande et mode allégé.

## Avancement

- [x] Base visuelle v1 : thème beige clair, animations en fondu, les deux onglets avec les données de démonstration.
- [x] Refonte v2 : palette lin / terre cuite / sauge, typographies, onglets à pastille coulissante, sections numérotées.
- [x] Inventaire : kits de démarrage, ajout libre, fiche pièce, sauvegarde dans le navigateur.
- [x] Projets : « Vérifier une idée », « Inspire-moi », compatibilité en direct, lancement du guide.
- [x] Guide : progression sauvegardée, contenu complet, code Arduino et copie.
- [x] Vue 3D : scène Three.js, pièces, fils par étape, caméras, filaire, légendes.
- [ ] Finitions : guides des projets secondaires (radar, feu tricolore), contrôle tablette, textes.

## Captures d'écran

| Écran | Capture |
| --- | --- |
| Inventaire et générateur de projets | ![Inventaire](docs/screenshots/inventaire.png) |
| Guide 3D — étape 1 | ![Guide 3D](docs/screenshots/guide-3d.png) |
| Guide 3D — étape 7, LED de diagnostic | ![Étape 7](docs/screenshots/guide-etape.png) |
| Version mobile | ![Mobile](docs/screenshots/mobile.png) |
