# PinPilot

**L'atelier de montage électronique sans soudure, guidé pas à pas.**

PinPilot est un site web interactif qui aide à monter des projets d'électronique avec les composants que tu possèdes déjà. Pas de soudure, pas de compte : tu choisis ton kit, tu coches ton matériel, tu décris une idée, puis tu suis un guide clair qui montre quel fil brancher où, avec pour chaque montage un guide pas à pas et le code Arduino commenté — et une vue 3D interactive pour le projet vedette.

Le projet de démonstration est prévu pour le kit **ELEGOO UNO R3 Super Starter Kit**.

![Inventaire et générateur de projets](docs/screenshots/inventaire.png)

## Ce que tu peux faire

### Onglet 1 — Mon inventaire & idées

- **Kit de démarrage** : quatre kits pré-remplis (ELEGOO Super Starter, Découverte Minimal, Station Météo & Capteurs, Personnalisé) qui cochent automatiquement les pièces correspondantes.
- **Inventaire sur le bureau** : les 27 pièces du kit sont présentées en cartes illustrées par une vignette 3D pré-rendue (WebP léger, repli SVG automatique), rangées par famille, avec leur quantité. Tu coches ou décoches chaque pièce, et tu peux ajouter un composant libre.
- **Bibliothèque 3D — Bonus hors kit** : 11 pièces supplémentaires qui ne sont pas dans le kit ELEGOO (écran OLED I2C, capteur PIR HC-SR501, DHT22, encodeur rotatif, capteur d'humidité du sol, moteur pas-à-pas 28BYJ-48, module ULN2003, transistor 2N2222, condensateur, diode, carte type Raspberry Pi) pour découvrir d'autres composants et leur brochage. Elles ne comptent pas dans l'inventaire du kit ; un clic les ouvre en 3D.
- **Fiche pièce** : un clic sur une carte affiche la pièce en grand dans une visionneuse 3D interactive (on la fait tourner en la faisant glisser), la description, la quantité dans le kit et la présence dans ton inventaire. La visionneuse n'est chargée qu'au premier clic pour ne pas ralentir l'inventaire.
- **Vérifier une idée** : tu décris ton projet en une phrase. PinPilot cherche le projet le plus proche dans son catalogue local et indique les pièces nécessaires, celles que tu as et celles qui manquent.
- **Inspire-moi** : un clic propose jusqu'à quatre projets réalisables uniquement avec les pièces cochées.
- **Montages compatibles** : le projet vedette (avec aperçu de l'écran LCD et code couleur des LED) et 13 autres idées de montages — feu tricolore, gyrophare, compteur binaire à 3 LED, radar de recul, boîte à musique, bras articulé au joystick, veilleuse automatique, thermomètre d'appoint, lampe d'ambiance télécommandée, compteur de passages, minuteur de cuisine, ventilateur thermo-contrôlé et mini console de réflexe. Chaque carte affiche son niveau, sa durée, les pièces nécessaires avec « Voir le matériel », un badge « Compatible » ou « Manque N pièce(s) » calculé en direct et un bouton « Ouvrir le guide ». Chaque montage a son guide pas à pas complet : aperçu 3D du résultat, catégorie, utilité, notions d'électronique apprises, câblage broche à broche, étapes à vérifier, dépannage et code Arduino. Trois idées simples (feu tricolore, gyrophare, compteur binaire) marchent aussi avec le kit Découverte Minimal.

### Onglet 2 — Guide de montage 3D

- **Progression sur 33 étapes** : barre de progression, pourcentage, stepper cliquable et badge dans l'onglet. Les boutons Précédent / Suivant et « Valider l'étape » enregistrent ton avancement.
- **Vue 3D interactive** : l'Arduino Uno, la breadboard 830 points, l'écran LCD 1602 et les LED sont de vrais modèles 3D (GLB) intégrés au site et chargés automatiquement à l'ouverture du guide. Le potentiomètre, le DHT11, le HC-SR04, les résistances et les fils colorés de chaque étape sont modélisés par le code (les mêmes pièces servent aux vignettes de l'inventaire). Éclairage avec reflets d'environnement, ombres 2048 px, tapis de travail texturé et fils plus ronds. Les pièces procédurales ont des matériaux réalistes : circuits imprimés dessinés (pistes, pastilles dorées, sérigraphie), plastiques vernis, métaux brossés, LED à collerette avec armature interne visible, composants traversants détaillés. Si un modèle ne charge pas, une version simplifiée prend le relais.
  - Orbite au glisser, zoom à la molette ou avec les boutons + / −.
  - Caméras **HERO**, **TOP**, **SIDE**, **ISO**, vue conseillée à chaque étape et bouton **Reset vue**.
  - Mode **Filaire** (style CAO) et **Légendes** projetées sur les composants.
  - Les fils de l'étape courante sont plus épais et colorés, entourés d'un halo lumineux, avec un embout de connecteur à chaque bout ; ceux des étapes précédentes restent visibles en transparence, les suivants sont masqués.
  - À chaque changement d'étape, les nouveaux fils se branchent sous les yeux : le fil sort de son point de départ, avance jusqu'à la broche ou au trou d'arrivée avec une pointe lumineuse en tête, puis le connecteur d'arrivée se pose.
  - Bouton **Voir le branchement** : la caméra zoome de très près sur la broche de départ, marquée par un anneau orange et une pointe lumineuse posés sur le point exact. Le fil se trace ensuite jusqu'à la broche ou le trou d'arrivée, la caméra suit la pointe, puis s'arrête en gros plan sur l'arrivée (anneau qui pulse, connecteur qui s'illumine) avant de revenir à la vue de l'étape. Rejouable à volonté (**Rejouer le branchement**).
- **Détail de l'étape** : instructions concrètes, tableau de câblage broche par broche avec la couleur de fil recommandée, pièces requises (signalées si elles manquent dans ton inventaire), points à vérifier, astuce et dépannage rapide.
- **Code Arduino** : le code C++ complet et commenté, les bibliothèques à installer et un bouton pour copier le code.

### Guides pas à pas des 13 montages du catalogue

- **Un guide complet par montage** : les 13 projets secondaires (feu tricolore, gyrophare, compteur binaire, radar de recul, boîte à musique, bras articulé au joystick, veilleuse, thermomètre d'appoint, lampe d'ambiance télécommandée, compteur de passages, minuteur de cuisine, ventilateur thermo-contrôlé, mini console de réflexe) s'ouvrent dans une fenêtre de guide dédiée, depuis leur carte, le résultat de « Vérifier une idée » ou « Inspire-moi ».
- **Aperçu** : chaque guide s'ouvre sur un onglet Aperçu avec un petit rendu 3D du montage fini, sa catégorie (Maison, Jeux, Apprentissage, Bureau, Cuisine, Sécurité, Science), « À quoi ça sert », « Ce que tu vas apprendre » (4 notions d'électronique), une fiche (niveau, durée, nombre d'étapes, lignes de code) et la liste des pièces du montage avec leur présence dans ton inventaire.
- **Montage pas à pas** : de 6 à 12 étapes par projet (114 au total), avec pour chacune les instructions, le tableau de câblage broche par broche et la couleur de fil conseillée, les pièces requises, les points à vérifier, une astuce et le dépannage rapide. Barre de progression, stepper cliquable et boutons Précédent / Suivant ; le panneau « Matériel du montage » rappelle les pièces du projet et signale celles qui manquent dans ton inventaire.
- **Code Arduino** : un code C++ complet et commenté par projet (de 49 à 190 lignes), les bibliothèques à installer quand il en faut (DHT sensor library, Adafruit Unified Sensor, Servo, LiquidCrystal) et un bouton « Copier le code ». Les montages à afficheur 4 chiffres utilisent le circuit 74HC595 du kit ; les autres tiennent dans le cœur d'Arduino, sans bibliothèque.

### Aide locale (chat)

- Un bouton **Aide** en bas à droite ouvre l’assistant PinPilot, disponible sur les deux onglets.
- Il répond sans connexion, à partir des données du guide : détail d’une étape (« Étape 12 »), câblage d’un composant ou d’une broche (« Où brancher le DHT11 ? », « Où va D4 ? »), dépannage (« Mon écran reste vide »), pièces, bibliothèques et progression (« Où en suis-je ? »).
- Chaque réponse peut proposer des boutons pour ouvrir l’étape concernée ou la carte du code Arduino.
- Le moteur est local (`src/chat.js`) : aucun appel réseau. Il pourra être remplacé par une API plus tard.

## Le projet de démonstration

**Station météo murale déclenchée par présence** — durée estimée : environ 1 heure, niveau intermédiaire, 33 étapes.

Un afficheur mural qui s'allume quand quelqu'un approche :

- le **DHT11** mesure la température et l'humidité de la pièce ;
- le **HC-SR04** détecte une présence à moins d'un mètre ;
- le **LCD 1602** affiche les mesures et un message de diagnostic ;
- trois **LED** donnent l'état en un coup d'œil : verte si tout va bien, jaune si la température sort de la plage de confort, rouge si le capteur ne répond pas ;
- sans présence, l'écran reste sur « En veille ».

Le guide de 33 étapes couvre le câblage complet (LCD en mode 4 bits avec potentiomètre de contraste, DHT11, HC-SR04, LED et résistances), les 3 bibliothèques à installer (LiquidCrystal, DHT sensor library, Adafruit Unified Sensor) et le code Arduino commenté. Les étapes se suivent dans cet ordre : préparation du poste (1), alimentation (2), écran LCD (15), DHT11 (3), HC-SR04 (4), les trois LED avec leurs résistances (6), puis installation des bibliothèques et test (2).

## Comment ça marche

- Tout se passe dans le navigateur : aucun compte, aucun serveur, aucune clé.
- L'inventaire, les pièces ajoutées, la pièce sélectionnée, l'étape en cours et les étapes validées sont enregistrés dans le `localStorage` (clé `pinpilot_v1`).
- L'interface est entièrement en français et s'adapte au PC, à la tablette et au mobile.
- La vue 3D ne se redessine que lorsqu'elle change (orbite, zoom, étape) et passe automatiquement en mode allégé si le navigateur utilise un rendu logiciel (WebGL lent).
- Les liens `?etape=…` ouvrent le guide directement à l'étape demandée. Le partage par QR code est prêt dans le code, mais son bouton est masqué tant que le site n'est pas en ligne.
- L'aide locale répond avec les données embarquées du guide (`src/chat.js`) : aucun appel réseau.
- Les 13 guides pas à pas du catalogue (étapes, câblage, code Arduino, catégorie, utilité, apprentissages) sont embarqués dans le site (`src/guides-*.js`) : ils s'affichent sans requête et sans WebGL.
- Les aperçus 3D des 13 montages sont des images WebP pré-rendues (`public/previews/`, 580 Ko au total) à partir des modèles 3D du site : elles s'affichent même sans WebGL et ne se chargent qu'à l'ouverture d'un guide.
- Les modèles 3D réels sont servis avec le site (dossier `public/models/`, 1 Mo au total) : rien à télécharger. Ils sont chargés à l'ouverture du guide ou au premier clic dans l'inventaire, gardés dans le cache du navigateur (Cache Storage `pinpilot-models-v1` et cache HTTP), puis réutilisés hors ligne.
- Les vignettes 3D de l'inventaire sont des images WebP pré-rendues (`public/thumbs/`, 604 Ko pour les 38 pièces : 27 du kit + 11 bonus) : l'inventaire reste immédiat à afficher, même sans WebGL.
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

## Mettre en ligne avec Cloudflare

Le site est statique (Vite → `dist/`) : Cloudflare peut le construire et le publier à chaque envoi sur `main`.

### Cloudflare Pages (connexion Git)

1. Tableau de bord Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Choisis le dépôt `nodelorean/PinPilot`.
3. Renseigne les réglages :
   - Branche de production : `main`
   - Commande de build : `npm run build`
   - Dossier de sortie : `dist`
4. Clique sur **Save and Deploy**. Le site sera en ligne sur `https://<nom-du-projet>.pages.dev` et reconstruit à chaque push sur `main`.

Node.js 22 (version par défaut de Cloudflare) convient à Vite 8 ; aucune variable d'environnement n'est nécessaire. `bun.lock` n'est pas reconnu par Cloudflare, qui lance `npm install` : les dépendances de `package.json` s'installent sans problème.

### Cloudflare Workers (nouvelle interface)

Si Cloudflare propose un Worker plutôt qu'un projet Pages, le fichier `wrangler.jsonc` à la racine est déjà prêt (le site est servi comme assets statiques depuis `dist/`). Réglages :
- Commande de build : `npm run build`
- Commande de déploiement : `npx wrangler deploy`

### Après la mise en ligne

Passer `shareStepEnabled` à `true` dans `src/data.js` pour afficher le bouton « Partager l'étape » et ses QR codes (ils pointaient jusqu'ici vers une adresse locale).

## Technique

- Site statique en HTML, CSS et JavaScript, servi par Vite.
- Three.js `0.187` pour la scène 3D (chargée à la demande quand on ouvre le guide).
- Polices auto-hébergées : Bricolage Grotesque (titres), Plus Jakarta Sans (interface) et JetBrains Mono (libellés techniques, broches, code).
- Aucune dépendance à un service externe.
- Structure du projet :
  - `index.html` — en-tête, onglets coulissants, vues et pied de page.
  - `src/style.css` — design system « banc d'atelier » (papier clair tramé, encre sapin, cuivre, jaune signal), composants, HUD 3D, adaptatif et animations.
  - `src/main.js` — état, sauvegarde locale, onglets, inventaire, analyseur d'idées, guide, branchement de la scène 3D, partage QR et interface du chat.
  - `src/chat.js` — moteur de l'aide locale : recherche dans les étapes, broches, pièces et pannes du guide.
  - `src/qr.js` — génération des QR codes de partage en SVG (`qrcode-generator`, MIT) ; bouton masqué tant que le site n'est pas hébergé en ligne.
  - `src/templates.js` — gabarits HTML des deux onglets, de la fenêtre de guide pas à pas et coloration du code Arduino.
  - `src/data.js` — pièces du kit et pièces bonus hors kit, kits, catalogue de projets (avec leur catégorie), analyse de texte et projet de démonstration.
  - `src/guides.js` — assemble les 13 guides pas à pas des projets du catalogue à partir de `src/guides-bases.js` (feu, gyrophare, compteur binaire, boîte à musique), `src/guides-capteurs.js` (radar, servo-joystick, veilleuse, thermo-appoint, lampe RGB) et `src/guides-intermediaire.js` (compteur, minuteur, ventilateur, console LCD). Chaque guide contient son utilité, ses apprentissages, ses étapes et son code Arduino ; la catégorie est portée par le projet dans `src/data.js`.
  - `public/previews/` — aperçus 3D WebP 960 × 640 des 13 montages (un par projet, ~43 Ko chacun).
  - `src/art.js` — illustrations SVG des pièces (repli des vignettes 3D).
  - `src/ui-art.js` — logo, icônes et illustration de secours de la vue 3D.
  - `src/scene3d.js` — scène Three.js du guide : pièces réelles (Arduino, breadboard, LCD, LED) et pièces de `parts3d.js`, fils par étape, textures dessinées, éclairage et ombres, caméras, filaire, légendes, rendu à la demande et mode allégé.
  - `src/parts3d-common.js` — socle commun des modèles procéduraux : matériaux (plastiques vernis, métaux brossés, céramique), textures dessinées (circuits imprimés, grain, métal brossé), formes utiles (tours, extrudés, barrettes, composants miniatures).
  - `src/parts3d.js` — pièces 3D détaillées générées par le code (DHT11, HC-SR04, potentiomètre, résistances, bouton, buzzer, servomoteur, relais, moteur, LED, etc.), avec barrettes, étiquettes de broches et repères de câblage, et replis procéduraux des cartes.
  - `src/parts3d-bonus.js` — pièces 3D des 11 composants bonus hors kit (OLED, PIR, DHT22, encodeur, capteur de sol, pas-à-pas, ULN2003, transistor, condensateur, diode, repli de la carte type Raspberry Pi).
  - `src/modelcache.js` — chargement et cache partagé des modèles GLB (Cache Storage `pinpilot-models-v1`).
  - `src/partviewer.js` — studio de rendu des vignettes et visionneuse 3D interactive de la fiche pièce, chargés à la demande.
  - `public/models/` — modèles 3D réels au format GLB (113 à 305 Ko chacun) et leurs crédits.
  - `public/thumbs/` — vignettes WebP 320 px des 38 pièces de l'inventaire (27 du kit + 11 bonus).

## Modèles 3D et crédits

Les modèles suivants sont l'œuvre de **vinish.dev** (https://vinish.dev/free-3d-models/), publiés sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) et modifiés pour la scène :

- **Microcontroller Dev Board** — Arduino Uno (mise à l'échelle et positionnement).
- **LCD Display Module** — écran LCD 1602 (rotation, mise à l'échelle, écran dynamique ajouté par-dessus la vitre).
- **Breadboard With Jumper Wires** — breadboard 830 points (seule la plaque nue est gardée, texture remplacée pour aligner les trous sur le câblage, mise à l'échelle).
- **Through Hole LEDs** — LED 5 mm du guide (lentille de chaque couleur recentrée, pattes en étain ajoutées, mise à l'échelle).
- **Single Board Computer** — pièce bonus « Carte type Raspberry Pi » de la visionneuse 3D (mise à l'échelle).

Les résistances, fils, potentiomètre, DHT11, HC-SR04, les autres pièces de l'inventaire et les pièces bonus sont modélisés par le code de PinPilot (`src/parts3d.js` et `src/parts3d-bonus.js`). Les crédits complets sont aussi dans [`public/models/CREDITS.md`](public/models/CREDITS.md).

## Avancement

- [x] Base visuelle v1 : thème beige clair, animations en fondu, les deux onglets avec les données de démonstration.
- [x] Refonte v2 : palette lin / terre cuite / sauge, typographies, onglets à pastille coulissante, sections numérotées.
- [x] Inventaire : kits de démarrage, ajout libre, fiche pièce, sauvegarde dans le navigateur.
- [x] Projets : « Vérifier une idée », « Inspire-moi », compatibilité en direct, lancement du guide.
- [x] Catalogue de projets élargi : 13 idées de montages hors projet vedette (maison, bureau, jeux, apprentissage) avec matériel détaillé, compatibilité en direct et trois idées compatibles avec le kit Découverte Minimal ; « Inspire-moi » propose jusqu'à quatre idées.
- [x] Guide 33 étapes : progression sauvegardée, contenu complet, code Arduino et copie.
- [x] Vue 3D : scène Three.js, pièces, fils par étape, caméras, filaire, légendes.
- [x] Modèles 3D réels : Arduino, breadboard et LCD (CC BY 4.0), chargés automatiquement et mis en cache.
- [x] Inventaire 3D : vignettes WebP des 38 pièces (27 du kit + 11 bonus), visionneuse interactive, LED et capteurs détaillés dans le guide, éclairage, ombres et textures améliorés.
- [x] Bibliothèque 3D enrichie : pièces du kit plus réalistes (barrettes, broches dorées, étiquettes VCC/DATA/GND, vis, ouïes, marquages) et 11 pièces bonus hors kit dont une carte type Raspberry Pi en GLB réel.
- [x] Réalisme 3D : circuits imprimés dessinés (pistes, pastilles dorées, sérigraphie), plastiques vernis, métaux brossés, LED à collerette et armature visible, composants traversants détaillés, tapis de travail quadrillé et ombres de contact.
- [x] Guides pas à pas des 13 montages du catalogue : 114 étapes avec câblage broche à broche, points à vérifier, dépannage et 13 codes Arduino complets, ouverts depuis les cartes, « Vérifier une idée » et « Inspire-moi ».
- [x] Aperçu de chaque guide : rendu 3D du montage fini, catégorie (Maison, Jeux, Apprentissage, Bureau, Cuisine, Sécurité, Science), « À quoi ça sert », « Ce que tu vas apprendre » et fiche du projet.
- [x] Aide locale : chat hors ligne branché sur les données du guide.
- [x] Refonte visuelle v3 « banc d'atelier » : héros sombre avec schéma de câblage, titres Bricolage Grotesque, palette encre sapin / cuivre / signal, HUD 3D et panneau de code revisités, lien d'évitement clavier.
- [x] Fils plus visibles (plus épais, halo lumineux, embouts de connecteur), branchement animé automatiquement à chaque changement d'étape et animation « Voir le branchement » rejouable avec zooms sur les broches.
- [x] Fils qui contournent les composants : potentiomètre planté par la rangée f (colonnes 1, 2 et 3), DHT11 contourné par l'avant de la carte, LED contournées par le dessous de la lentille ; aucun fil ne traverse une pièce.
- [ ] Partage : QR code et lien direct prêts (`?etape=…`), bouton masqué tant que le site n'est pas hébergé en ligne (passer `shareStepEnabled` à `true` dans `src/data.js` une fois le site publié).
- [ ] Finitions : scènes 3D des projets du catalogue (radar, feu, veilleuse…, aujourd'hui en guides écrits), contrôle tablette, textes.

## Captures d'écran

| Écran | Capture |
| --- | --- |
| Inventaire et générateur de projets | ![Inventaire](docs/screenshots/inventaire.png) |
| Catalogue de montages (projet vedette et 13 idées) | ![Catalogue de montages](docs/screenshots/projets.png) |
| Guide 3D — étape 1 | ![Guide 3D](docs/screenshots/guide-3d.png) |
| Guide 3D — pose de la LED verte | ![LED verte](docs/screenshots/guide-etape.png) |
| Guide pas à pas — aperçu (thermomètre d'appoint) | ![Aperçu du guide](docs/screenshots/guide-apercu.png) |
| Guide pas à pas — thermomètre d'appoint, étape 6 | ![Guide pas à pas](docs/screenshots/guide-ecrit.png) |
| Guide pas à pas — code Arduino | ![Code Arduino](docs/screenshots/guide-code.png) |
| Version mobile | ![Mobile](docs/screenshots/mobile.png) |
