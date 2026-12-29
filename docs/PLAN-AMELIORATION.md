# Plan d'amélioration continu de PinPilot

*Mis à jour le 20 décembre 2026 — après le test complet « comme un utilisateur » du 19 décembre 2026 (Edge headless, 1440 × 1000, 844 × 1000 et 390 × 844), la refonte de la navigation à trois onglets et la mise en ligne du site.*

Ce document rassemble ce qui est vérifié, les gênes relevées en conditions réelles et les idées à piocher pour les prochaines sessions. Il complète la liste « Avancement » du README.

> **Fait depuis le test (19–20 décembre 2026)** : le site est **en ligne** sur [pinpilot.nonocars13.workers.dev](https://pinpilot.nonocars13.workers.dev/) (Cloudflare Workers, `wrangler.jsonc`) et le **partage QR est activé** (`shareStepEnabled = true` dans `src/data.js`). La navigation passe à **trois onglets** : « Montages » (par défaut au lancement : héros compact, barre « Vérifier une idée », catalogue dès le premier écran), « Inventaire » (kits, inventaire sur le bureau, fiche pièce 3D) et « Guide 3D ». Corrigées depuis le test : anomalies n° 1 (lien `?guide=` seul), n° 2 (suggestions et placeholder du chat adaptés au guide actif), n° 3 (fiche Aperçu fidèle à la progression), n° 5 (« Ce que tu vas apprendre » pour la station) et textes du n° 7 (version « Atelier v1.4 », badge initial 0/33, placeholder neutre). Restent ouverts : n° 4 (supprimer un composant ajouté à la main), n° 6 (confort mobile) et le bouton « Aperçu » de la carte station (n° 7).

## Déjà en place et vérifié (19 décembre 2026)

- **Inventaire** : 38 pièces (27 du kit + 11 bonus), 4 kits de démarrage, cocher/décocher une pièce, ajout d'un composant libre, fiche pièce avec visionneuse 3D, compteur, compatibilité recalculée en direct, persistance après rechargement.
- **Vérifier une idée / Inspire-moi** : texte vide guidé, idée reconnue (station météo), idée inconnue avec mots-clés, jusqu'à 4 idées réalisables, bouton « Ouvrir le guide 3D » depuis le résultat.
- **Catalogue** : tri Priorité / Difficulté / Durée (ordre réel vérifié, choix conservé), 13 aperçus 3D chargés, « Voir le matériel », fiche « Aperçu » (3 onglets, image 3D, code, copie, Échap), « Commencer le montage ».
- **Guide actif** : carte vedette adaptée pour feu, thermo-appoint, console LCD, servo-joystick, ventilateur (écran LCD, afficheur 7 segments, LED à observer, servomoteur, ventilateur, étape en cours) ; bannière et onglet Guide 3D synchronisés.
- **Persistance** : guide actif, onglet ouvert (**Montages**, **Inventaire** ou **Guide 3D**), étape, validations et tri survivent à F5 et à la fermeture/réouverture du site ; progression séparée par guide (valider dans le feu ne touche pas le radar ni la station).
- **Guide 3D** : station météo (33 étapes, scène d'origine, 3 bibliothèques) et guides génériques (feu, radar, thermo-appoint, console LCD, servo-joystick, ventilateur) : Précédent/Suivant, stepper, validation, caméras Hero/Top/Side/Iso, zoom, reset, filaire, légendes, « Voir le branchement » complet puis « Rejouer », tableau de câblage, pièces, astuce, dépannage, code Arduino.
- **Copie du code** : fonctionne (libellé « Code copié », 2 929 caractères dans le presse-papiers pour le feu) quand la page a le focus et la permission presse-papiers ; en headless sans focus elle affiche « Copie impossible » (limite du test, pas un bug).
- **Aide locale** : réponses justes sur la station et sur le guide feu (étape, broche, composant, pièces, bibliothèques, panne, utilité, apprentissages, progression) ; action « Ouvrir l'étape 12 » et « Voir le code Arduino » ; aucune invention quand un composant est absent ; Échap ferme le chat et rend le focus au bouton Aide.
- **Robustesse** : `?guide=radar&etape=4` et `?etape=3` fonctionnent ; ancienne sauvegarde `{ stepIndex, validated }` reprise pour la station (étape 5 + 1 validation) ; JSON illisible ou types incohérents dans `localStorage` → valeurs par défaut, aucun plantage.
- **Responsive et clavier** : aucun débordement horizontal à 390, 844 et 1440 px ; un seul `h1` visible ; images avec `alt` ; boutons nommés ; lien d'évitement (« Aller au contenu ») ; flèches sur les onglets ; focus visible (contour cuivre 2 px) ; `prefers-reduced-motion` respecté ; 0 erreur console sur tout le parcours.
- **Performance perçue (dev + rendu logiciel)** : inventaire prêt en ~250–450 ms, coquille du guide en ~60 ms, premier rendu 3D en ~1,4–1,5 s ; les scènes 3D ne sont chargées qu'à l'ouverture d'un guide.

## Fait depuis (20 décembre 2026)

- **Site en ligne** : [https://pinpilot.nonocars13.workers.dev/](https://pinpilot.nonocars13.workers.dev/), Worker Cloudflare `pinpilot` (`wrangler.jsonc`, assets statiques depuis `dist/`), lien ajouté dans le README, `package.json` (`homepage`) et les métadonnées de `index.html`.
- **Navigation à 3 onglets** : « Montages » (onglet par défaut, guides visibles au lancement sans défiler l'inventaire), « Inventaire », « Guide 3D ». Onglet mémorisé (`tab` + `tabV: 2`, migration des anciennes sauvegardes), flèches clavier sur les trois onglets, aide locale disponible partout.
- **Accueil compact** : héros resserré, barre « Vérifier une idée » (texte, « Vérifier mes pièces », « Inspire-moi ») et catalogue « Montages compatibles » dès le premier écran ; page Inventaire avec en-tête compact « Mon inventaire » et bouton « Voir les montages ».
- **Partage QR activé** : bouton « Partager l'étape » dans l'en-tête du guide 3D (QR code + lien direct `?guide=…&etape=…` vers l'adresse publique).
- **Captures d'écran refaites** : `accueil.jpg` et `mobile-accueil.jpg` ajoutées, toutes les autres mises à jour avec l'en-tête à trois onglets.

## Feuille de route proposée (20 décembre 2026)

### 1. Guide d'accueil « pro » à la première visite — effort M

Un parcours de bienvenue court et soigné, affiché une seule fois (mémorisé, masquable, rejouable depuis l'aide). Il présente tout ce que le site sait faire en trois étapes : **« Coche ton matériel »** (inventaire, kits de démarrage), **« Choisis une idée ou un montage »** (« Vérifier une idée », « Inspire-moi », catalogue) et **« Suis le guide 3D »** (câblage broche par broche, « Voir le branchement », code Arduino, aide locale, partage QR). Chaque étape peut renvoyer directement sur l'onglet ou l'action correspondante.

### 2. Robot assistant à IA locale — effort L

Mettre le robot de l'intro au service de l'utilisateur : une mascotte présente à l'accueil et dans le guide, avec un moteur d'IA qui tourne **dans le navigateur** (petit modèle local de type WebLLM / Transformers.js chargé à la demande, ou moteur local actuel enrichi, sans compte ni clé). Il propose des idées de montages selon les pièces cochées, explique le vocabulaire (broche, breadboard, résistance, masse), répond aux questions de câblage et oriente vers la bonne étape. Repli systématique sur l'aide locale actuelle (`src/chat.js`) si le réseau, la mémoire ou le GPU manquent, et chargement uniquement à la demande pour ne pas alourdir le démarrage.

### 3. Suggestions d'idées au lancement — effort S

Sous la barre « Vérifier une idée », afficher 2 ou 3 idées cliquables adaptées aux pièces cochées (issues de « Inspire-moi ») : elles lancent la vérification ou ouvrent directement le guide, sans avoir à écrire soi-même une phrase.

### 4. Filtres du catalogue — effort M

En plus de « Trier par » : puces « Niveau » (Débutant / Intermédiaire) et « Catégorie » (Maison, Jeux, Sécurité, Cuisine, Bureau, Apprentissage, Science), plus une recherche par titre ou par pièce ; garder la carte vedette visible et mémoriser les filtres (reprend l'idée n° 7 ci-dessous).

### 5. Réinitialiser la progression — effort S

Bouton « Réinitialiser ce guide » dans la carte de progression (avec confirmation) et « Tout effacer » dans le pied de page ou l'inventaire (reprend l'idée n° 8).

### 6. Liaison tableau de câblage ↔ scène 3D — effort M

Survol d'une ligne du tableau de câblage → fil et broches mis en évidence dans la 3D (et inversement au clic sur un fil) (reprend l'idée n° 9).

### 7. Checklist « Coche ton kit » — effort M

Reprend l'idée n° 12 (onboarding) sous forme de checklist de démarrage persistante : « Coche ton kit », « Choisis un montage », « Suis la 3D », avec un état coché une fois l'action faite (reprend l'idée n° 12).

## Anomalies relevées (test du 19 décembre 2026)

Aucun bug bloquant ni majeur. Gênes mineures constatées à l'époque ; les n° 1, 2, 3, 5 et les textes du n° 7 sont corrigés depuis. Restent ouverts : n° 4, n° 6 et le bouton « Aperçu » de la carte station (n° 7).

| # | Gravité | Constat | Reproduction | Attendu |
| --- | --- | --- | --- | --- |
| 1 | Mineur | Lien `?guide=<id>` **sans** `&etape=` : l'état est bien sauvegardé (`activeGuideId`), mais l'écran reste sur l'ancien guide (carte vedette, bannière, badge) jusqu'au rechargement suivant. *(Corrigé.)* | Ouvrir `/?guide=feu` alors que la station est active → la carte vedette reste « Station météo » ; recharger sans paramètre → le feu s'affiche. | Basculer immédiatement l'inventaire (carte vedette, bannière, badge) sur le guide demandé. |
| 2 | Mineur | Aide locale : les suggestions affichées à l'ouverture sont celles de la station, même sur un autre guide. Le placeholder du champ reste « Ex. : où brancher le DHT11 ? ». *(Corrigé : suggestions et placeholder adaptés au guide actif.)* | Ouvrir le guide feu puis l'aide → puces « Où brancher le DHT11 ? », « Mon écran reste vide ». Les réponses restent correctes (« pas de DHT11 », « pas d'écran LCD »). | Puces et placeholder adaptés au guide actif (ex. « Où brancher la LED rouge ? »). |
| 3 | Mineur | Fiche « Aperçu » d'un guide déjà commencé : le bouton reste « Commencer le montage » et l'onglet « Montage pas à pas » s'ouvre à l'étape 1, alors que le clic reprend bien à l'étape en cours. *(Corrigé : « Reprendre le montage · étape X » et onglet positionné sur l'étape en cours.)* | Guide feu à l'étape 2 (1 validation) → carte « Aperçu » → le bouton dit « Commencer le montage » ; l'onglet pas à pas affiche « Étape 01 ». | « Reprendre le montage · étape 2 » et ouverture sur l'étape en cours. |
| 4 | Mineur | Un composant ajouté à la main ne peut pas être supprimé (ni dans sa carte, ni dans sa fiche). | Ajouter « Module relais 5 V test » → il reste dans l'inventaire et dans `localStorage`, sans bouton « Retirer ». | Bouton « Retirer » (avec confirmation légère ou toast « Annuler »). |
| 5 | Mineur | La station météo n'a pas de section « Ce que tu vas apprendre » : le chat répond qu'elle ne liste pas d'objectifs, alors que les 13 autres guides en ont 4. *(Corrigé.)* | Ouvrir l'aide sur la station → « Qu'est-ce que j'apprends ? ». | 4 notions d'électronique pour la station (LCD 4 bits, DHT11, HC-SR04, seuils/plages de confort). |
| 6 | Mineur | Mobile : le bouton flottant « Aide » recouvre le bouton « Reprendre le guide 3D » quand on fait défiler la carte vedette ; plusieurs cibles tactiles sont sous 44 px (puces de tri 35 px, boutons de carte 33 px, pastilles d'étape 30 px, cases à cocher 25 px, « Voir le matériel » 24 px de haut, puces HUD 28 px). | À 390 × 844, faire défiler jusqu'à la carte vedette puis jusqu'au guide. | Lanceur décalé ou marge basse ; cibles principales ≥ 44 px. |
| 7 | Mineur | Incohérences de textes : pied de page « Atelier v1.0 » alors que le README parle de v3/v4 ; la carte station n'a pas de bouton « Aperçu » (contrairement aux 13 autres) ; le badge HTML initial affiche « 0/9 » avant d'être remplacé au chargement. *(Version et badge corrigés ; « Aperçu » de la station encore ouvert.)* | Ouvrir le site, regarder le pied de page et la carte station quand un autre guide est actif. | Version alignée, bouton « Aperçu » pour la station ou mention explicite, badge initial neutre. |

Remarques sans gravité : `?guide=nexistepas&etape=999` ne plante pas et restaure l'onglet précédent ; une question vide dans le chat est ignorée ; « Étape 12 » sur un guide de 8 étapes répond proprement qu'elle n'existe pas.

## Idées d'amélioration

### Priorité haute (quick wins, forte valeur perçue)

1. **Supprimer un composant ajouté à la main** — *Constat* : anomalie n° 4. *Proposition* : bouton « Retirer » dans la carte et la fiche, retrait de `owned`, `customParts` et `selectedPartId`. *Effort* : S.
2. **Confort mobile** — *Constat* : anomalie n° 6. *Proposition* : cibles ≥ 44 px sur les actions clés (tri, boutons de carte, pastilles d'étape, cases à cocher) et lanceur « Aide » qui ne masque plus les boutons (marge basse ou position repliable). *Effort* : M.
3. **Suggestions d'idées au lancement** — *Constat* : « Inspire-moi » demande un clic dans la barre. *Proposition* : 2-3 idées cliquables adaptées aux pièces cochées, visibles sous la barre « Vérifier une idée ». *Effort* : S (voir feuille de route n° 3).
4. **Fiche « Aperçu » pour la station météo** — *Constat* : anomalie n° 7. *Proposition* : une fiche cohérente avec les 13 autres (aperçu 3D, utilité, apprentissages, matériel) accessible depuis sa carte. *Effort* : M.
5. **Réinitialiser la progression** — *Proposition* : bouton « Réinitialiser ce guide » dans la carte de progression (confirmation), et « Tout effacer » dans le pied de page ou l'inventaire. *Effort* : S (voir feuille de route n° 5).

### Priorité moyenne (confort et découverte)

6. **Filtres du catalogue** — *Constat* : le tri existe, mais pas le filtrage. *Proposition* : en plus de « Trier par », des puces « Niveau » (Débutant / Intermédiaire) et « Catégorie » (Maison, Jeux, Sécurité, Cuisine, Bureau, Apprentissage, Science), plus une recherche par titre ou par pièce ; garder la carte vedette visible et mémoriser les filtres. *Effort* : M (voir feuille de route n° 4).
7. **Liaison tableau de câblage ↔ scène 3D** — *Constat* : dans une étape à 6 fils, on perd vite le fil qu'on lit. *Proposition* : survol d'une ligne du tableau → fil et broches mis en évidence dans la 3D (et inversement au clic sur un fil). *Effort* : M (voir feuille de route n° 6).
8. **Vues caméra par étape pour les 13 guides génériques** — *Constat* : la caméra revient toujours à la vue d'ensemble, alors que la station a des vues conseillées par étape. *Proposition* : définir quelques vues par étape dans `guide-scenes.js` (ex. afficheur, 74HC595, relais) et les utiliser dans `setStep`. *Effort* : M.
9. **Progression visible sur les cartes standard** — *Constat* : seule la carte vedette montre l'avancement. *Proposition* : mini-barre « 3 / 8 » et bouton « Reprendre » sur les cartes déjà commencées. *Effort* : S.
10. **Onboarding première visite** — *Constat* : l'écran d'accueil est riche ; un débutant peut hésiter entre kit, idée et catalogue. *Proposition* : 3 étapes légères (« Coche ton kit », « Choisis un montage », « Suis la 3D »), masquables et mémorisées. *Effort* : M (voir feuille de route n° 1 et n° 7).
11. **Robot assistant à IA locale** — *Constat* : l'aide locale répond sur le guide actif, sans initiative. *Proposition* : mascotte présente à l'accueil et dans le guide, moteur d'IA dans le navigateur (WebLLM / Transformers.js à la demande) ou moteur local enrichi, repli sur `src/chat.js`, suggestions d'idées selon l'inventaire. *Effort* : L (voir feuille de route n° 2).
12. **Finitions tablette et textes** *(point non coché du README)* — *Constat* : tests faits en headless uniquement. *Proposition* : passe sur tablette et téléphone réels (tactile, zoom, rotation, QR scanné), relecture des textes, alignement de la version affichée. *Effort* : S.

### Priorité basse (plus tard)

13. **Mode hors ligne (PWA)** — *Constat* : modèles et polices sont déjà en cache, mais le site a besoin du réseau au premier chargement. *Proposition* : service worker minimal pour l'app et les aperçus. *Effort* : M/L.
14. **Raccourcis clavier dans le guide** — *Constat* : tout se fait à la souris. *Proposition* : ←/→ pour les étapes, 1–4 pour les caméras, Espace pour « Voir le branchement ». *Effort* : S.
15. **Export / impression de la fiche de câblage** — *Constat* : pratique pour bricoler loin de l'écran. *Proposition* : feuille imprimable par étape ou par guide (tableau de câblage + liste de pièces + code). *Effort* : M.
16. **Écran LCD réel pour la mini console** — *Constat* : la console utilise le module LCD procédural avec écran personnalisé, pas le GLB réel de la station. *Proposition* : réutiliser `buildRealLCD` dans la scène générique. *Effort* : S/M.
17. **Notes personnelles par guide** — *Constat* : on veut parfois noter une valeur de résistance, un réglage ou une panne. *Proposition* : petit bloc-notes local par guide, sauvegardé dans `pinpilot_v1`. *Effort* : M.
18. **Pièces manquantes dans le guide** — *Constat* : les pièces requises signalent « manquant », sans raccourci. *Proposition* : bouton « Ajouter à mon inventaire » directement dans l'étape et lien vers la fiche pièce. *Effort* : S.
19. **Audit accessibilité complet** — *Constat* : les bases sont bonnes (focus, clavier, alt, reduced motion), mais rien n'a été testé au lecteur d'écran ni mesuré en contraste. *Proposition* : passe NVDA/VoiceOver, contraste AA, libellés des scènes 3D. *Effort* : M.

### Fait depuis (rappel)

- **Partage QR en ligne** *(ancienne idée n° 14)* : le site est en ligne, `shareStepEnabled = true`, bouton « Partager l'étape » actif dans le guide 3D ; reste à le vérifier sur un vrai téléphone (QR scanné, lien `?guide=…&etape=…`).
- **Thème « atelier de nuit »** *(ancienne idée n° 22)* : devenu le thème sombre permanent depuis la v7.
- **Guide d'accueil / onboarding** : traité dans la feuille de route ci-dessus (n° 1 et n° 2).

## Prochaine session suggérée

1. **Guide d'accueil « pro »** à la première visite (feuille de route n° 1) avec les **suggestions d'idées au lancement** (n° 3) — la plus forte valeur perçue pour un nouveau visiteur.
2. **Robot assistant à IA locale** (n° 2) : commencer par la mascotte et les suggestions d'idées selon l'inventaire avec le moteur local actuel, puis brancher un petit modèle local optionnel (WebLLM / Transformers.js) avec repli.
3. Quick wins restants : supprimer un composant ajouté à la main (anomalie n° 4), confort mobile (anomalie n° 6), fiche « Aperçu » de la station météo.
4. Filtres du catalogue (n° 4) et réinitialisation de la progression (n° 5).
5. Vérification sur appareils réels : QR code scanné et liens `?guide=…&etape=…` sur téléphone, tablette, textes.

---

*Limites du test : Edge headless avec rendu logiciel (pas de vrai GPU), pas de téléphone ni de tablette physiques, pas de lecteur d'écran, orbite 3D au doigt non testée, mode hors ligne non testé, mesures de performance en mode développement (les temps de production seront plus courts).*

## Mise à jour visuelle & ergonomique (28 décembre 2026)

- **Nyx UI Liquid Glass (`src/styles/glass-nyx.css`, `src/styles/tokens.css`, `index.html`)** : 4 presets calibrés (`.nyx-dome`, `.nyx-prism`, `.nyx-crystal`, `.nyx-frost`), banque de filtres SVG optiques (`#nyx-refract-dome`, `#nyx-refract-prism`) sous `@supports`, budget strict sans imbrication de `backdrop-filter`, repli obsidienne élevé sur `html.low-power` et `prefers-reduced-transparency` / `prefers-contrast`.
- **Glassmorphism Motion (`src/ui-motion.js`, `src/intro.js`)** : tilt 3D à ressort amorti en `requestAnimationFrame` avec suivi d'angle spéculaire, micro-attraction magnétique sur les boutons principaux, révélation échelonnée `IntersectionObserver` sur les cartes, compression fluide de l'en-tête au défilement et parallaxe cyan/violet sur l'intro vidéo.
- **Correctifs & UX complétés** : cibles tactiles mobiles ≥ 44 px et dégagement du bouton Aide (n° 6), champ `utility` et parité « Aperçu » pour la station météo (n° 7), carte d'accueil 3 étapes mémorisée dans `pinpilot_v1.onboarded`, liaison tableau de câblage ↔ scène 3D (`highlightWire`), et bouton rapide `+ J'ai cette pièce` sur les pièces manquantes du guide.
- **Améliorations visuelles & fonctionnalités atelier ajoutées** : micro-trame dot-matrix sous les caustiques cyan/violet adaptatives, recherche instantanée dans Montages et Inventaire, puces d'ajout rapide des pièces manquantes sur les cartes du catalogue, mode « Atelier large » dans le Guide 3D, simulateur interactif sur l'étape de test, bloc-notes local par guide (`pinpilot_v1.notes`), export/import JSON d'inventaire, et fiche de câblage imprimable A4 (`@media print`).
