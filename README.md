# PinPilot

**L'atelier de montage électronique sans soudure, guidé pas à pas.**

PinPilot est un site web interactif qui aide à monter des projets d'électronique avec les composants que tu possèdes déjà. Pas de soudure, pas de compte : tu choisis ton kit, tu coches ton matériel, tu décris une idée, puis tu suis un guide clair qui montre quel fil brancher où : les 14 montages du catalogue ont chacun leur guide 3D pas à pas animé et leur code Arduino commenté.

Le projet de démonstration est prévu pour le kit **ELEGOO UNO R3 Super Starter Kit**.

![Inventaire et générateur de projets](docs/screenshots/inventaire.jpg)

## Ce que tu peux faire

### Onglet 1 — Mon inventaire & idées

- **Kit de démarrage** : quatre kits pré-remplis (ELEGOO Super Starter, Découverte Minimal, Station Météo & Capteurs, Personnalisé) qui cochent automatiquement les pièces correspondantes.
- **Inventaire sur le bureau** : les 27 pièces du kit sont présentées en cartes illustrées par une vignette 3D pré-rendue (WebP léger, repli SVG automatique), rangées par famille, avec leur quantité. Tu coches ou décoches chaque pièce, et tu peux ajouter un composant libre.
- **Bibliothèque 3D — Bonus hors kit** : 11 pièces supplémentaires qui ne sont pas dans le kit ELEGOO (écran OLED I2C, capteur PIR HC-SR501, DHT22, encodeur rotatif, capteur d'humidité du sol, moteur pas-à-pas 28BYJ-48, module ULN2003, transistor 2N2222, condensateur, diode, carte type Raspberry Pi) pour découvrir d'autres composants et leur brochage. Elles ne comptent pas dans l'inventaire du kit ; un clic les ouvre en 3D.
- **Fiche pièce** : un clic sur une carte affiche la pièce en grand dans une visionneuse 3D interactive (on la fait tourner en la faisant glisser), la description, la quantité dans le kit et la présence dans ton inventaire. La visionneuse n'est chargée qu'au premier clic pour ne pas ralentir l'inventaire.
- **Vérifier une idée** : tu décris ton projet en une phrase. PinPilot cherche le projet le plus proche dans son catalogue local et indique les pièces nécessaires, celles que tu as et celles qui manquent.
- **Inspire-moi** : un clic propose jusqu'à quatre projets réalisables uniquement avec les pièces cochées.
- **Montages compatibles** : les 14 guides — station météo, feu tricolore, gyrophare, compteur binaire à 3 LED, radar de recul, boîte à musique, bras articulé au joystick, veilleuse automatique, thermomètre d'appoint, lampe d'ambiance télécommandée, compteur de passages, minuteur de cuisine, ventilateur thermo-contrôlé et mini console de réflexe. Le **guide actif** (la station météo au départ, ou le dernier guide sélectionné) s'affiche en grand en tête de grille avec un aperçu animé du montage : écran LCD, afficheur 7 segments, LED qui clignotent ou changent de couleur selon le projet, aiguille du servo, ventilateur… Les autres cartes montrent une **vignette 3D** du montage fini dans le coin bas droit, le niveau, la durée, les pièces nécessaires avec « Voir le matériel », un badge « Compatible » ou « Manque N pièce(s) » calculé en direct, un bouton « Aperçu » (fiche détaillée du projet) et un bouton « Ouvrir le guide 3D ». Un clic sur la vignette 3D (ou sur « Voir le montage en 3D » dans la carte vedette) ouvre une **visionneuse 3D** : le montage fini s'affiche en grand et tourne sous la souris ou au doigt, avec zoom, rotation automatique et recentrage. Un clic sur « Ouvrir le guide 3D » fait de ce montage le guide actif : la carte vedette change, l'onglet « Guide de montage 3D » passe sur ce guide et le choix est conservé à la prochaine visite. Un filtre **Trier par** classe le catalogue : **Priorité** (station météo en premier, puis le catalogue), **Difficulté** (du plus simple au plus exigeant) ou **Durée** (les plus courts d'abord) ; le tri choisi est mémorisé. Trois idées simples (feu tricolore, gyrophare, compteur binaire) marchent aussi avec le kit Découverte Minimal.

### Onglet 2 — Guide de montage 3D

- **Guide actif** : l'onglet affiche le guide sélectionné (la station météo par défaut, ou n'importe lequel des 13 autres montages). Un sélecteur « Changer de montage » dans l'en-tête permet de passer d'un montage à l'autre sans revenir au catalogue. En-tête, progression, code Arduino et scène 3D suivent ce guide ; chaque guide garde sa propre progression (étape en cours et étapes validées) dans le navigateur.
- **Progression** : barre de progression, pourcentage, stepper cliquable (avec un fondu sur le bord quand il reste des étapes hors champ) et badge dans l'onglet (33 étapes pour la station météo, 6 à 12 étapes pour les autres montages). Le bouton **Suivant →** est l'action principale : il passe à l'étape suivante et la caméra montre le nouveau câblage. Le bouton secondaire **Valider** (coche) marque l'étape comme faite et affiche « Validée » ; sur mobile, ces deux boutons sont dans la barre fixe en bas de l'écran.
- **Vue 3D interactive** : l'Arduino Uno, la breadboard 830 points, l'écran LCD 1602 et les LED sont de vrais modèles 3D (GLB) intégrés au site et chargés automatiquement à l'ouverture du guide. Le potentiomètre, le DHT11, le HC-SR04, les résistances et les fils colorés de chaque étape sont modélisés par le code (les mêmes pièces servent aux vignettes de l'inventaire). Éclairage PBR avec HDRI studio (`public/env/studio.hdr` chargé par `RGBELoader` puis `PMREMGenerator`, reflets crédibles sur le métal, le verre et le PCB via `envMapIntensity`), ombres 2048 px, tapis de travail texturé et fils plus ronds. Les modèles GLB sont normalisés par `Box3` (centrage et mise à l'échelle automatiques), le décodeur Draco n'est chargé que si un modèle compressé est détecté, et les ressources GPU sont libérées au démontage. Le panneau 3D est opaque : le code et le texte qui défilent dessous ne le traversent plus. Fond et tapis suivent le thème sombre « atelier de nuit » permanent. Les pièces procédurales ont des matériaux réalistes : circuits imprimés dessinés (pistes, pastilles dorées, sérigraphie), plastiques vernis, métaux brossés, LED à collerette avec armature interne visible, composants traversants détaillés. Si un modèle ne charge pas, une version simplifiée prend le relais.
  - Orbite au glisser, zoom à la molette ou avec les boutons + / −.
  - Caméras **HERO**, **TOP**, **SIDE**, **ISO**, vue conseillée à chaque étape et bouton **Reset vue**.
  - Mode **Filaire** (style CAO) et **Légendes** projetées sur les composants.
  - Les fils de l'étape courante sont plus épais et colorés, entourés d'un halo lumineux, avec un embout de connecteur à chaque bout ; ceux des étapes précédentes restent visibles en transparence, les suivants sont masqués.
  - À chaque changement d'étape, les nouveaux fils se branchent sous les yeux : le fil sort de son point de départ, avance jusqu'à la broche ou au trou d'arrivée avec une pointe lumineuse en tête, puis le connecteur d'arrivée se pose.
  - Bouton **Voir le branchement** : la caméra zoome de très près sur la broche de départ, marquée par un anneau orange et une pointe lumineuse posés sur le point exact. Le fil se trace ensuite jusqu'à la broche ou le trou d'arrivée, la caméra suit la pointe, puis s'arrête en gros plan sur l'arrivée (anneau qui pulse, connecteur qui s'illumine) avant de revenir à la vue de l'étape. Rejouable à volonté (**Rejouer le branchement**).
- **Scène 3D des 13 autres montages** : même expérience animée que la station météo — Arduino Uno et breadboard réels (GLB), pièces détaillées de `parts3d.js` (afficheur 7 segments, circuit 74HC595, relais, servomoteur, moteur, buzzer, DHT11, HC-SR04, joystick, récepteur infrarouge, LED RVB, bouton, photorésistance, résistances), montage progressif pièce par pièce, fils qui se tracent avec une pointe lumineuse, bouton **Voir le branchement** (zoom sur la broche de départ, tracé suivi par la caméra, arrivée en gros plan, retour à la vue d'ensemble), caméras HERO / TOP / SIDE / ISO, filaire, légendes, zoom et « Reset vue ». Les 222 fils des 13 guides sont résolus automatiquement vers les broches, rails et pattes des composants.
- **Détail de l'étape** : instructions concrètes, tableau de câblage broche par broche avec la couleur de fil recommandée, pièces requises (signalées si elles manquent dans ton inventaire), points à vérifier, astuce et dépannage rapide.
- **Code Arduino** : le code C++ complet et commenté du guide actif, les bibliothèques à installer quand il en faut (DHT sensor library, Adafruit Unified Sensor, Servo, LiquidCrystal) et un bouton pour copier le code. Les montages à afficheur 4 chiffres utilisent le circuit 74HC595 du kit ; les autres tiennent dans le cœur d'Arduino, sans bibliothèque.

### Fiches « Aperçu » des 13 autres montages

- **Aperçu** : le bouton « Aperçu » d'une carte ouvre la fiche du projet : rendu 3D du montage fini, catégorie (Maison, Jeux, Apprentissage, Bureau, Cuisine, Sécurité, Science), « À quoi ça sert », « Ce que tu vas apprendre » (4 notions d'électronique), fiche (niveau, durée, nombre d'étapes, lignes de code), code Arduino complet et liste des pièces avec leur présence dans ton inventaire.
- **Lecture pas à pas** : la fiche propose aussi un onglet « Montage pas à pas » (les 114 étapes des 13 projets : instructions, tableau de câblage broche par broche et couleur de fil, pièces requises, points à vérifier, astuce et dépannage rapide). Le bouton « Commencer le montage » sélectionne le guide et ouvre sa scène 3D animée.

### Intro vidéo et design « Luxury Hardware · Liquid Glass PCB »

- **Intro plein écran** : à la première visite (ou après plus d'une minute sans visite), la vidéo `public/intro.mp4` (copie de la vidéo du dossier `animation/`, `gemini_generated_video_d7884f46.mp4`, 10 s) se lance en plein écran sur fond noir, en lecture automatique, muette, en ligne et sans boucle. Un bouton discret « Passer » reste en haut à droite ; vers la fin du plan, la dernière image se fige et un bouton compact « Entrer sur le site » (54 px de haut sur ordinateur, 50 px sur mobile) apparaît en bas au centre. La vidéo est cadrée en 16/9 sur fond noir pur : un voile de vignettage et un masque fondent les bords au noir, neutralisent les dérives verdâtres et effacent la pastille peinte dans la vidéo. En portrait et sur écran étroit, la vidéo déborde légèrement sur les côtés pour garder le titre « BUILD IT, DON'T BUY IT » et le robot entiers. Le clic sur « Entrer sur le site » (ou « Passer », ou Échap) fait un fondu-flou doux qui dévoile le site, déjà rendu derrière. Pendant l'intro, le site est inerte (`inert`) et la page ne défile pas.
- **Anti-répétition (1 minute)** : la dernière visite est stockée dans `localStorage` (`pinpilot_last_visit`). Si la page est rechargée moins de 60 000 ms après, l'intro est masquée dès le premier rendu (script inline dans `index.html`, aucun flash) et la vidéo n'est pas chargée.
- **Direction artistique** : noir profond `#000000`, anthracite `#0A0A0C` / `#111114`, verre « Liquid Glass » légèrement verdâtre façon PCB (`linear-gradient(135deg, rgba(22,58,44,0.26), rgba(12,16,15,0.42))`, `backdrop-filter: blur(20px) saturate(180%)`, bordure `rgba(130,210,175,0.16)`, reflet spéculaire `inset 0 1px 0 rgba(255,255,255,0.25)`), accents orange chaud `#E87A3E` réservés aux points focaux et états actifs, gris sourds `#8E8E93` pour les textes secondaires. Le fond de page porte des traces de circuit imprimé très discrètes et trois halos doux.
- **Typographie** : Plus Jakarta Sans pour les titres (graisse 600, interlettrage resserré, blanc `#F5F5F7`) et le texte ; JetBrains Mono en petites capitales aérées pour les labels techniques. Mouvements fluides en `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Thème unique sombre** : le bouton lune / soleil a été retiré au profit de ce thème « luxe sombre » permanent ; la scène 3D garde son éclairage nuit et son tapis texturé (fibres, quadrillage, croix cuivre).
- **Matière et animations** : verre PCB sur l'en-tête, les onglets, la bannière, les panneaux, les cartes, le HUD 3D, la carte de progression, la barre d'action mobile, les modales et le panneau d'aide ; éclat qui balaie les boutons d'action au survol, anneau pulsé sur l'étape en cours, reflet sur la barre de progression.
- Les animations ne portent que sur `transform` et `opacity` ; aucune n'anime `box-shadow` ou `filter`. Le mode « mouvement réduit » du système coupe les grands déplacements (défilement fluide, glissement des panneaux, caméra) mais garde les micro-animations discrètes (survols, reflets, halo, anneau de l'étape) : sur un ordinateur Windows où les « effets d'animation » sont désactivés, le site reste donc vivant sans mouvements brusques.
- Sur mobile, la pastille d'aide s'efface quand on descend dans la page et revient quand on remonte ; les notifications passent en haut de l'écran pour ne pas masquer le contenu.
- Au clavier, le focus reste sur le bouton « Suivant » (ou « Valider ») après chaque changement d'étape, et sur le sélecteur de montage après un changement de guide.

### Aide locale (chat)

- Un bouton **Aide** en bas à droite ouvre l’assistant PinPilot, disponible sur les deux onglets.
- Il répond sans connexion, à partir des données du guide actif : détail d’une étape (« Étape 12 »), câblage d’un composant ou d’une broche (« Où brancher la LED rouge ? », « Où va D4 ? »), dépannage, pièces, bibliothèques, utilité, apprentissages et progression (« Où en suis-je ? »).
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
- L'inventaire, les pièces ajoutées, la pièce sélectionnée, le guide actif, l'onglet ouvert (Inventaire ou Guide 3D), le tri du catalogue et la progression de chaque guide (étape en cours et étapes validées) sont enregistrés dans le `localStorage` (clé `pinpilot_v1`). Un rechargement de la page remet donc l'utilisateur exactement là où il en était. Les anciennes sauvegardes (étape et validations sans guide) sont reprises pour la station météo. La date de dernière visite est enregistrée à part (clé `pinpilot_last_visit`) pour l'anti-répétition de l'intro (60 s) ; un petit script dans `index.html` applique le thème sombre et le saut d'intro avant le premier affichage pour éviter tout clignotement.
- L'interface est entièrement en français et s'adapte au PC, à la tablette et au mobile.
- La vue 3D ne se redessine que lorsqu'elle change (orbite, zoom, étape). Sa qualité est adaptative (`src/scene-quality.js`) : pleine netteté à l'arrêt (1,4 à 2× selon l'écran ; 1,5× en rendu logiciel), baisse de la résolution pendant un mouvement seulement si les images s'allongent vraiment (coût de rendu et fréquence réelle de l'écran mesurés, donc un écran 30 Hz ou un navigateur bridé n'est pas pénalisé), puis retour automatique à la netteté maximale dès que la scène se pose. En rendu logiciel (WebGL lent), la scène passe aussi en mode allégé (ombres 1024 px, fils simplifiés, 1× pendant les mouvements). Les embouts de fils sont fusionnés en un seul maillage partagé (`src/wire-geo.js`) et les segments des tubes sont ajustés, ce qui réduit les appels de rendu et les triangles sans changer l'aspect.
- Les liens `?etape=…` ouvrent le guide actif directement à l'étape demandée ; `?guide=…` (avec ou sans `&etape=…`) ouvre directement un guide précis. Le partage par QR code est prêt dans le code, mais son bouton est masqué tant que le site n'est pas en ligne.
- L'aide locale répond avec les données embarquées du guide actif (`src/chat.js`) : aucun appel réseau. Ses suggestions d'accueil et l'exemple du champ de saisie s'adaptent au guide actif.
- Les 13 guides pas à pas du catalogue (étapes, câblage, code Arduino, catégorie, utilité, apprentissages) sont embarqués dans le site (`src/guides-*.js`) : ils s'affichent sans requête et sans WebGL.
- Les aperçus 3D des 14 montages sont des images WebP pré-rendues (`public/previews/`, 580 Ko au total) à partir des modèles 3D du site : ils s'affichent sur les cartes du catalogue et dans les fiches Aperçu, même sans WebGL, en chargement différé.
- Les 13 scènes 3D des guides du catalogue sont produites par un moteur générique (`src/scene3d-generic.js`) piloté par les mises en page et le résolveur de fils de `src/guide-scenes.js`, chargé uniquement à l'ouverture d'un de ces guides. La scène d'origine de la station météo (`src/scene3d.js`) reste inchangée.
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
- Polices auto-hébergées : Plus Jakarta Sans (titres et interface) et JetBrains Mono (libellés techniques, broches, code). Bricolage Grotesque n'est plus embarquée depuis la v7.
- Aucune dépendance à un service externe.
- Structure du projet :
  - `index.html` — en-tête, intro vidéo plein écran (« Passer » + « Entrer sur le site »), script sans clignotement (thème sombre + cooldown d'intro de 60 s), onglets coulissants, vues et pied de page.
  - `src/luxury.css` — refonte v7 « Luxury Hardware · Liquid Glass PCB » : jetons de couleur sombres, fond noir à traces PCB, intro vidéo, verre vert PCB, boutons et états orange chaud, typographie, modales, chat et animations (chargée après `style.css`).
  - `src/intro.js` — logique de l'intro : chargement de la vidéo uniquement quand l'intro s'affiche (aucun octet de `intro.mp4` téléchargé au rechargement sous 60 s), lecture, « Passer »/Échap, fondu de sortie, verrouillage `inert` du site et gestion de l'autoplay refusé.
  - `public/intro.mp4` — vidéo d'intro (copie de `animation/gemini_generated_video_d7884f46.mp4`, 1280 × 720, 10 s, 3,7 Mo).
  - `src/style.css` — design system « banc d'atelier » (papier clair tramé, encre sapin, cuivre, jaune signal), composants, HUD 3D, adaptatif et animations ; couche de finitions v4 (en-tête, héros, console de tri, carte vedette « poste de travail », cartes, boîtier 3D, modale, aide, pied de page), finitions v4.1 « écran d'atelier en verre liquide », v4.2 (visionneuse 3D des montages), refontes v4.3 à v4.5 (écran d'atelier clair, HUD d'étape compact, câblage en fiches de connexion, platine sous la vitre, barre d'action mobile fixe), puis refonte v5.0 « Atelier » (nouvelle grille éditoriale, typographie et cartes, mode sombre « Atelier de nuit »), finitions v5.1 (panneau 3D opaque, sélecteur de montage, fondu du stepper, toast mobile en haut, aide discrète au défilement, scène 3D nocturne plus profonde, cadre 3D mobile recadré) et refonte v6 « Atelier vivant » (grain de papier, verre dépoli sur les surfaces clés, panneaux en papier glacé, micro-animations, tapis 3D texturé clair et nuit, éclairage par thème).
  - `src/main.js` — état (guide actif et progression par guide), sauvegarde locale, onglets, inventaire, analyseur d'idées, sélection du guide, branchement de la scène 3D (station ou générique), partage QR et interface du chat.
  - `src/chat.js` — moteur de l'aide locale : recherche dans les étapes, broches, pièces et pannes du guide actif.
  - `src/qr.js` — génération des QR codes de partage en SVG (`qrcode-generator`, MIT) ; bouton masqué tant que le site n'est pas hébergé en ligne.
  - `src/templates.js` — gabarits HTML des deux onglets, de la fenêtre de guide pas à pas, de la visionneuse 3D des montages et coloration du code Arduino.
  - `src/data.js` — pièces du kit et pièces bonus hors kit, kits, catalogue de projets (avec leur catégorie), analyse de texte et projet de démonstration.
  - `src/guides.js` — assemble les 13 guides pas à pas des projets du catalogue à partir de `src/guides-bases.js` (feu, gyrophare, compteur binaire, boîte à musique), `src/guides-capteurs.js` (radar, servo-joystick, veilleuse, thermo-appoint, lampe RGB) et `src/guides-intermediaire.js` (compteur, minuteur, ventilateur, console LCD), et expose `getGuide(id)` / `catalogGuides` : un objet guide unifié pour la station météo et les 13 autres montages. Chaque guide contient son utilité, ses apprentissages, ses étapes et son code Arduino ; la catégorie est portée par le projet dans `src/data.js`.
  - `src/guide-scenes.js` — mises en page 3D des 13 montages du catalogue et résolveur des libellés de fils (222 fils) en points 3D (broches Arduino, rails et colonnes de la breadboard, pattes des composants).
  - `src/scene3d-generic.js` — scène Three.js générique des 13 guides : mêmes pièces réelles (Arduino, breadboard), pièces de `parts3d.js`, fils par étape, montage progressif, animation de branchement, caméras, filaire, légendes et rendu à la demande. Même API que `src/scene3d.js`.
  - `public/previews/` — aperçus 3D WebP 960 × 640 des 14 montages (un par projet, dont `station-meteo.webp`, ~43 Ko chacun).
  - `src/art.js` — illustrations SVG des pièces (repli des vignettes 3D).
  - `src/ui-art.js` — logo, icônes et illustration de secours de la vue 3D.
  - `src/table-texture.js` — tapis de travail 3D partagé par les deux scènes : papier texturé, quadrillage 1 cm / 2 cm, croix cuivre, palettes jour et nuit.
  - `src/wire-geo.js` — embout de fil unique (pastille + manchon soudés) partagé par les deux scènes : un seul maillage par extrémité.
  - `src/scene-quality.js` — qualité adaptative commune aux deux scènes 3D : pleine netteté à l'arrêt, baisse par paliers pendant les mouvements lents, retour automatique, seuil calé sur la fréquence réelle de l'écran et le coût de rendu.
  - `src/scene3d.js` — scène Three.js du guide : pièces réelles (Arduino, breadboard, LCD, LED) et pièces de `parts3d.js`, fils par étape, textures dessinées, éclairage et ombres, caméras, filaire, légendes, rendu à la demande et mode allégé.
  - `src/parts3d-common.js` — socle commun des modèles procéduraux : matériaux (plastiques vernis, métaux brossés, céramique), textures dessinées (circuits imprimés, grain, métal brossé), formes utiles (tours, extrudés, barrettes, composants miniatures).
  - `src/parts3d.js` — pièces 3D détaillées générées par le code (DHT11, HC-SR04, potentiomètre, résistances, bouton, buzzer, servomoteur, relais, moteur, LED, etc.), avec barrettes, étiquettes de broches et repères de câblage, et replis procéduraux des cartes.
  - `src/parts3d-bonus.js` — pièces 3D des 11 composants bonus hors kit (OLED, PIR, DHT22, encodeur, capteur de sol, pas-à-pas, ULN2003, transistor, condensateur, diode, repli de la carte type Raspberry Pi).
  - `src/modelcache.js` — chargement et cache partagé des modèles GLB (Cache Storage `pinpilot-models-v1`), décodeur Draco à la demande (import dynamique de `DRACOLoader`, décodeurs WASM fournis par Three.js) si un modèle compressé est détecté, et normalisation automatique par `Box3` (`normalizeModel` : échelle uniforme ou par axe, centrage, pose au sol) utilisée pour tous les GLB (Arduino, breadboard, LCD).
  - `src/env-hdri.js` — environnement PBR : HDRI studio chargé par `RGBELoader` puis préfiltré par `PMREMGenerator` (repli immédiat `RoomEnvironment`, préchargement pendant les temps morts, intensité par thème, libération au démontage).
  - `src/partviewer.js` — studio de rendu des vignettes et visionneuse 3D interactive de la fiche pièce, chargés à la demande ; libère la pièce précédente à chaque changement de pièce (et toute pièce devenue obsolète pendant un chargement rapide) ; `dispose()` libère la pièce courante, l'environnement et le contexte WebGL.
  - `public/models/` — modèles 3D réels au format GLB (113 à 305 Ko chacun) et leurs crédits.
  - `public/env/studio.hdr` — HDRI studio équirectangulaire 512 × 256 (512 Ko, généré pour PinPilot) : grande boîte à lumière chaude, bande zénithale, appoint froid, rim light orange et éclats spéculaires.
  - `public/thumbs/` — vignettes WebP 320 px des 38 pièces de l'inventaire (27 du kit + 11 bonus).
  - `docs/PLAN-AMELIORATION.md` — plan d'amélioration continu : fonctionnalités vérifiées, anomalies relevées par le test « comme un utilisateur » et idées classées par priorité.

## Modèles 3D et crédits

Les modèles suivants sont l'œuvre de **vinish.dev** (https://vinish.dev/free-3d-models/), publiés sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) et modifiés pour la scène :

- **Microcontroller Dev Board** — Arduino Uno (mise à l'échelle et positionnement).
- **LCD Display Module** — écran LCD 1602 (rotation, mise à l'échelle, écran dynamique ajouté par-dessus la vitre).
- **Breadboard With Jumper Wires** — breadboard 830 points (seule la plaque nue est gardée, texture remplacée pour aligner les trous sur le câblage, mise à l'échelle).
- **Through Hole LEDs** — LED 5 mm du guide (lentille de chaque couleur recentrée, pattes en étain ajoutées, mise à l'échelle).
- **Single Board Computer** — pièce bonus « Carte type Raspberry Pi » de la visionneuse 3D (mise à l'échelle).

Les résistances, fils, potentiomètre, DHT11, HC-SR04, les autres pièces de l'inventaire et les pièces bonus sont modélisés par le code de PinPilot (`src/parts3d.js` et `src/parts3d-bonus.js`). Les crédits complets sont aussi dans [`public/models/CREDITS.md`](public/models/CREDITS.md).

L'HDRI `public/env/studio.hdr` est généré pour PinPilot (aucune licence tierce). Le décodeur Draco est celui fourni par Three.js (Apache 2.0) ; il n'est téléchargé que si un GLB compressé est détecté.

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
- [x] Aide locale : chat hors ligne branché sur les données du guide actif.
- [x] Guides 3D pas à pas des 13 montages du catalogue : scène générique animée (montage progressif, fils tracés, « Voir le branchement », caméras, filaire, légendes), 222 fils résolus vers les broches et les composants.
- [x] Guide actif : sélection depuis les cartes, « Vérifier une idée », « Inspire-moi » ou « Commencer le montage » ; carte vedette avec aperçu animé (écran, afficheur 7 segments, LED, servo, ventilateur), aperçus 3D sur toutes les cartes, progression conservée par guide et onglet Guide 3D basculé sur le guide choisi.
- [x] Tri du catalogue (Priorité avec la station météo en premier, Difficulté, Durée) et reprise exacte au rechargement : guide actif, onglet ouvert, étape, validations et tri.
- [x] Refonte visuelle v4 « poste de travail » : en-tête et héros retravaillés, console de tri, carte vedette en encre avec écran de contrôle encadré, cartes à cadre papier, boîtier 3D, modale et aide harmonisées, tablettes et mobiles vérifiés.
- [x] Refonte visuelle v4.1 « écran d'atelier en verre liquide » : HUD, boutons d'action, indice, platine de commandes et visionneuse 3D en verre clair dépoli (flou d'arrière-plan, reflets spéculaires, liserés blancs, texte encre, accents cuivre et puces signal brillantes), bouton désactivé en verre neutre, platine sous la vitre jusqu'à 1080 px sans recouvrir le titre de l'étape, aperçu 3D en vignette au coin bas droit des cartes, pastille d'onglet calée au sous-pixel sur l'onglet actif (redimensionnement et chargement de police compris).
- [x] Visionneuse 3D des montages : vignettes 3D agrandies dans les cartes (154 px sur ordinateur, 112 px sur mobile) avec un bouton « Voir en 3D » au survol (toujours visible au doigt) ; un clic ouvre une modale en verre clair dépoli qui affiche le montage fini en grand dans la scène 3D du projet (station météo ou scène générique), avec rotation au glisser, molette ou pince pour le zoom, rotation automatique, boutons zoom et recentrage, repli sur l'image WebP si WebGL manque, et accès direct au guide 3D.
- [x] Test complet « comme un utilisateur » et plan d'amélioration continu (`docs/PLAN-AMELIORATION.md`) : 93 vérifications, quick wins corrigés (lien `?guide=` seul, aide contextuelle, fiche Aperçu fidèle à la progression, apprentissages de la station, textes).
- [x] Refonte visuelle v3 « banc d'atelier » : héros sombre avec schéma de câblage, titres Bricolage Grotesque, palette encre sapin / cuivre / signal, HUD 3D et panneau de code revisités, lien d'évitement clavier.
- [x] Fils plus visibles (plus épais, halo lumineux, embouts de connecteur), branchement animé automatiquement à chaque changement d'étape et animation « Voir le branchement » rejouable avec zooms sur les broches.
- [x] Fils qui contournent les composants : potentiomètre planté par la rangée f (colonnes 1, 2 et 3), DHT11 contourné par l'avant de la carte, LED contournées par le dessous de la lentille ; les fils d'alimentation 5 V et GND sortent par l'avant de l'Arduino, contournent son bord droit puis longent la marge gauche de la breadboard jusqu'aux rails, sans toucher la carte ni le potentiomètre ; aucun fil ne traverse une pièce.
- [x] Refonte visuelle v4.4 « Guide 3D pas à pas » : HUD d'étape compact (étape en grand, légende du fil), étiquettes de scène en pastilles de verre clair, platine de commandes en français (3/4, Dessus, Côté, Iso, Recentrer), câblage broche à broche en fiches de connexion (flèche, pastille de couleur, compteur de fils), progression à trois états (validée, en cours, à venir) et panneau d'étape en verre clair.
- [x] Refonte visuelle v4.5 « Cap sur la scène 3D » : en-tête de guide compact, stepper sur une seule rangée défilante, platine de commandes en barre fine sous la vitre (la scène n'est plus masquée), bouton d'aide réduit à une pastille discrète, boutons Précédent / Valider / Suivant en fin de panneau et barre d'action fixe en bas sur mobile, lecture du branchement qui fait défiler la vue 3D à l'écran, textes du câblage agrandis ; la 3D est visible dès le premier écran sur ordinateur et sur mobile.
- [x] Optimisation des performances : chargement différé de Three.js et des scènes 3D, du chat et du QR code (morceaux séparés par Vite, three.js isolé pour le cache navigateur, préchargement intelligent au survol ou pendant un temps mort), cache des textures dessinées partagé entre scènes, ombres recalculées une seule fois par étape, libération forcée du contexte WebGL à la fermeture et préchargement des modèles GLB.
- [x] Visionneuse 3D : tous les fils du montage fini sont affichés en couleur pleine (avant, seuls ceux de la dernière étape étaient vifs, les autres étaient délavés) ; animation « Voir le branchement » raccourcie et retour à la vue d'ensemble automatique.
- [x] Boutons du guide : **Suivant →** devient l'action principale (vert sur mobile, encre sur ordinateur) pour passer à l'étape suivante ; **Valider** devient un bouton secondaire (coche, état « Validée ») qui marque l'étape comme faite.
- [x] Refonte visuelle v5.0 « Atelier » : grille éditoriale plus aérée, titre et légendes plus lisibles, cartes et boutons retravaillés, barre d'action mobile claire, et **mode sombre « Atelier de nuit »** (bouton lune / soleil dans l'en-tête, choix gardé, thème du système par défaut, scène 3D qui s'assombrit sans reconstruire ses textures).
- [x] Optimisation du nouveau visuel : les flous d'arrière-plan coûteux sont supprimés ou remplacés par des fonds opaques, les transitions sont coupées quand le système demande « mouvement réduit », le changement de thème ne recharge pas la scène 3D, les animations de branchement sont plus courtes.
- [x] Finitions v5.1 (retour d'un test « comme un utilisateur ») : panneau 3D opaque (le code qui défile dessous ne le traverse plus), sélecteur « Changer de montage » dans l'en-tête du guide, fondu du stepper quand il reste des étapes hors champ, notifications en haut sur mobile, pastille d'aide qui s'efface au défilement, accroche du héros raccourcie, étiquettes d'info agrandies, cadre 3D mobile moins haut, vue sombre de la scène 3D plus profonde et plan d'ouverture plus large.
- [x] Refonte v6 « Atelier vivant » : la beauté passe avant la vitesse. Grain de papier sur la page, verre dépoli restauré sur les surfaces clés (HUD 3D, carte de progression, barre d'action mobile, en-tête, pastille Aide, modale 3D), panneaux et cartes en papier glacé avec accents cuivre au survol, micro-animations sur `transform` / `opacity` (éclat des boutons, anneau de l'étape en cours, reflet de la barre de progression, icône de thème), tapis de travail 3D texturé (fibres, quadrillage 1 cm / 2 cm, croix cuivre) avec variante nuit et éclairage adapté au thème. Flous allégés (14 px au lieu de 28 px, 5 surfaces floutées sur le guide au lieu de 62 avant optimisation), zéro animation de `box-shadow` ou `filter`. Le mode « mouvement réduit » coupe les grands déplacements mais laisse les micro-animations douces. Tapis 3D sorti dans `src/table-texture.js` pour être partagé par les deux scènes.
- [x] Corrections d'audit : le focus clavier reste sur le bouton Suivant, Valider ou le sélecteur de montage après un changement d'étape ou de guide ; « Dernière étape » s'affiche partout à la fin ; la barre décorative de faux éditeur a été retirée de la carte de code ; noms d'accessibilité distincts pour les deux barres d'action.
- [x] Corrections v6.1 : la scène 3D collante reste dans sa colonne et s'arrête 20 px au-dessus de la carte de code (elle ne passe plus par-dessus en défilant) ; les quatre statistiques de la carte vedette (niveau, durée, étapes, avancement) sont réparties en quatre colonnes égales et centrées ; performance 3D : qualité adaptative (pleine netteté à l'arrêt, résolution réduite par paliers pendant les mouvements lents, retour automatique à l'arrêt), embouts de fils fusionnés en un maillage partagé, tubes et pastilles allégés (appels de rendu et triangles en baisse d'environ 18 % au dernier étage, pixels de rendu en baisse d'environ 25 % sur un écran 1,25× : 1,29 M → 0,97 M, ratios 1,875 → 1,625, soit −13 % par côté), rendu logiciel à 1,5× au repos et 1× pendant les mouvements ; logique de qualité et géométrie d'embout sorties dans `src/scene-quality.js` et `src/wire-geo.js` ; capture du catalogue mise à jour.
- [x] Refonte v7 « Luxury Hardware · Liquid Glass PCB » + intro vidéo : intro plein écran (`public/intro.mp4`, lecture auto muette sans boucle, « Passer » discret en verre, dernier plan figé avec un vrai bouton « Entrer sur le site » superposé à la pastille de la vidéo, fondu-flou de sortie et site rendu derrière), anti-répétition de 60 000 ms au rafraîchissement (`pinpilot_last_visit`, saut immédiat sans flash, vidéo non chargée), refonte complète du design en couche `src/luxury.css` : noir profond et anthracite, verre « Liquid Glass » vert PCB (dégradé, flou 20 px saturé, bordure `rgba(130,210,175,0.16)`, reflet haut), orange chaud `#E87A3E` pour les points focaux, gris sourds `#8E8E93`, titres Plus Jakarta Sans serrés, labels mono aérés, fond à traces PCB, boutons pilules, nouveaux visuels pour le HUD 3D, le tableau de câblage, l'éditeur de code, l'aide et les modales ; thème sombre permanent (bouton lune/soleil retiré) ; capture d'écran et README mis à jour.
- [x] Refonte v8 « Modèles réels et HDRI » : éclairage PBR par HDRI studio (`RGBELoader` + `PMREMGenerator`, `public/env/studio.hdr`) avec `envMapIntensity` sur les matériaux GLB, repli `RoomEnvironment` et préchargement ; normalisation automatique par `Box3` de tous les modèles GLB des scènes (Arduino, breadboard, LCD, LED, carte Pi) ; support Draco à la demande (import dynamique, décodeurs fournis par Three.js) ; libération de la pièce précédente à chaque changement dans la visionneuse (y compris pièce obsolète en cas de double-clic) et des environnements/scènes via `dispose()` ; repli procédural discret conservé si un GLB manque.
- [x] Intro v8 : bouton « Entrer sur le site » compact (186 × 54 px sur ordinateur, 174 × 50 px sur mobile, au lieu de 551 × 156 px), cadrage 16/9 sur fond noir pur avec vignettage et masque qui effacent la pastille peinte et les dérives verdâtres, titre et robot entiers en portrait et en 21/9, chargement de la vidéo seulement à l'affichage de l'intro.
- [x] Optimisations v8 : `intro.mp4` (3,7 Mo) n'est plus téléchargé au rechargement sous 60 s (chargement du build initial mesuré : 2,09 Mo, 0 requête vidéo, 0 requête Draco) ; décodeur Draco sorti du chargement initial (import dynamique) et doublon de décodeurs supprimé (0,75 Mo de moins dans `dist`) ; dépendance npm `@fontsource-variable/bricolage-grotesque` (déjà retirée de l'import en v7) supprimée de `package.json` et `bun.lock` ; CSS mort du bouton de thème et icônes lune/soleil supprimés ; HDRI préchargé pendant les temps morts (guide instantané).
- [ ] Partage : QR code et lien direct prêts (`?etape=…`), bouton masqué tant que le site n'est pas hébergé en ligne (passer `shareStepEnabled` à `true` dans `src/data.js` une fois le site publié).
- [ ] Finitions : contrôle tablette, textes.

## Captures d'écran

| Écran | Capture |
| --- | --- |
| Intro vidéo — fin de plan et bouton « Entrer sur le site » | ![Intro](docs/screenshots/intro.jpg) |
| Inventaire et générateur de projets | ![Inventaire](docs/screenshots/inventaire.jpg) |
| Catalogue de montages (guide actif en carte vedette et 13 aperçus 3D) | ![Catalogue de montages](docs/screenshots/projets.jpg) |
| Visionneuse 3D d'un montage (rotation, zoom, rotation auto) | ![Visionneuse 3D](docs/screenshots/apercu-3d.jpg) |
| Guide 3D — station météo, étape 6, fil et tableau de câblage | ![Guide 3D](docs/screenshots/guide-3d.jpg) |
| Aide locale (chat) par-dessus le guide | ![Aide](docs/screenshots/aide.jpg) |
| Guide pas à pas — aperçu (feu tricolore) | ![Aperçu du guide](docs/screenshots/guide-ecrit.jpg) |
| Guide pas à pas — code Arduino | ![Code Arduino](docs/screenshots/guide-code.jpg) |
| Version mobile — inventaire | ![Mobile inventaire](docs/screenshots/mobile-inventaire.jpg) |
| Version mobile — guide 3D | ![Mobile](docs/screenshots/mobile.jpg) |
