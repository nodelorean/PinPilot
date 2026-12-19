# Plan d'amélioration continu de PinPilot

*Mis à jour le 19 décembre 2026 — après un test complet « comme un utilisateur » (Edge headless, 1440 × 1000, 844 × 1000 et 390 × 844).*

Ce document rassemble ce qui est vérifié, les gênes relevées en conditions réelles et les idées à piocher pour les prochaines sessions. Il complète la liste « Avancement » du README.

> **Corrigé depuis ce test (19 décembre 2026)** : anomalies n° 1 (lien `?guide=` seul), n° 2 (suggestions et placeholder du chat adaptés au guide actif), n° 3 (fiche Aperçu fidèle à la progression : bouton « Reprendre le montage · étape X », onglet pas à pas et pastilles validées), n° 5 (« Ce que tu vas apprendre » ajouté à la station météo) et textes du n° 7 (version « Atelier v1.4 », badge initial 0/33, placeholder neutre). Restent ouverts : n° 4 (supprimer un composant ajouté à la main), n° 6 (confort mobile), le bouton « Aperçu » de la carte station (n° 7).

## Déjà en place et vérifié (19 décembre 2026)

- **Inventaire** : 38 pièces (27 du kit + 11 bonus), 4 kits de démarrage, cocher/décocher une pièce, ajout d'un composant libre, fiche pièce avec visionneuse 3D, compteur, compatibilité recalculée en direct, persistance après rechargement.
- **Vérifier une idée / Inspire-moi** : texte vide guidé, idée reconnue (station météo), idée inconnue avec mots-clés, jusqu'à 4 idées réalisables, bouton « Ouvrir le guide 3D » depuis le résultat.
- **Catalogue** : tri Priorité / Difficulté / Durée (ordre réel vérifié, choix conservé), 13 aperçus 3D chargés, « Voir le matériel », fiche « Aperçu » (3 onglets, image 3D, code, copie, Échap), « Commencer le montage ».
- **Guide actif** : carte vedette adaptée pour feu, thermo-appoint, console LCD, servo-joystick, ventilateur (écran LCD, afficheur 7 segments, LED à observer, servomoteur, ventilateur, étape en cours) ; bannière et onglet Guide 3D synchronisés.
- **Persistance** : guide actif, onglet ouvert (Inventaire ou Guide 3D), étape, validations et tri survivent à F5 et à la fermeture/réouverture du site ; progression séparée par guide (valider dans le feu ne touche pas le radar ni la station).
- **Guide 3D** : station météo (33 étapes, scène d'origine, 3 bibliothèques) et guides génériques (feu, radar, thermo-appoint, console LCD, servo-joystick, ventilateur) : Précédent/Suivant, stepper, validation, caméras Hero/Top/Side/Iso, zoom, reset, filaire, légendes, « Voir le branchement » complet puis « Rejouer », tableau de câblage, pièces, astuce, dépannage, code Arduino.
- **Copie du code** : fonctionne (libellé « Code copié », 2 929 caractères dans le presse-papiers pour le feu) quand la page a le focus et la permission presse-papiers ; en headless sans focus elle affiche « Copie impossible » (limite du test, pas un bug).
- **Aide locale** : réponses justes sur la station et sur le guide feu (étape, broche, composant, pièces, bibliothèques, panne, utilité, apprentissages, progression) ; action « Ouvrir l'étape 12 » et « Voir le code Arduino » ; aucune invention quand un composant est absent ; Échap ferme le chat et rend le focus au bouton Aide.
- **Robustesse** : `?guide=radar&etape=4` et `?etape=3` fonctionnent ; ancienne sauvegarde `{ stepIndex, validated }` reprise pour la station (étape 5 + 1 validation) ; JSON illisible ou types incohérents dans `localStorage` → valeurs par défaut, aucun plantage.
- **Responsive et clavier** : aucun débordement horizontal à 390, 844 et 1440 px ; un seul `h1` visible ; images avec `alt` ; boutons nommés ; lien d'évitement (« Aller au contenu ») ; flèches sur les onglets ; focus visible (contour cuivre 2 px) ; `prefers-reduced-motion` respecté ; 0 erreur console sur tout le parcours.
- **Performance perçue (dev + rendu logiciel)** : inventaire prêt en ~250–450 ms, coquille du guide en ~60 ms, premier rendu 3D en ~1,4–1,5 s ; les scènes 3D ne sont chargées qu'à l'ouverture d'un guide.

## Anomalies relevées

Aucun bug bloquant ni majeur. Gênes mineures constatées :

| # | Gravité | Constat | Reproduction | Attendu |
| --- | --- | --- | --- | --- |
| 1 | Mineur | Lien `?guide=<id>` **sans** `&etape=` : l'état est bien sauvegardé (`activeGuideId`), mais l'écran reste sur l'ancien guide (carte vedette, bannière, badge) jusqu'au rechargement suivant. | Ouvrir `/?guide=feu` alors que la station est active → la carte vedette reste « Station météo » ; recharger sans paramètre → le feu s'affiche. | Basculer immédiatement l'inventaire (carte vedette, bannière, badge) sur le guide demandé. |
| 2 | Mineur | Aide locale : les suggestions affichées à l'ouverture sont celles de la station, même sur un autre guide. Le placeholder du champ reste « Ex. : où brancher le DHT11 ? ». | Ouvrir le guide feu puis l'aide → puces « Où brancher le DHT11 ? », « Mon écran reste vide ». Les réponses restent correctes (« pas de DHT11 », « pas d'écran LCD »). | Puces et placeholder adaptés au guide actif (ex. « Où brancher la LED rouge ? »). |
| 3 | Mineur | Fiche « Aperçu » d'un guide déjà commencé : le bouton reste « Commencer le montage » et l'onglet « Montage pas à pas » s'ouvre à l'étape 1, alors que le clic reprend bien à l'étape en cours. | Guide feu à l'étape 2 (1 validation) → carte « Aperçu » → le bouton dit « Commencer le montage » ; l'onglet pas à pas affiche « Étape 01 ». | « Reprendre le montage · étape 2 » et ouverture sur l'étape en cours. |
| 4 | Mineur | Un composant ajouté à la main ne peut pas être supprimé (ni dans sa carte, ni dans sa fiche). | Ajouter « Module relais 5 V test » → il reste dans l'inventaire et dans `localStorage`, sans bouton « Retirer ». | Bouton « Retirer » (avec confirmation légère ou toast « Annuler »). |
| 5 | Mineur | La station météo n'a pas de section « Ce que tu vas apprendre » : le chat répond qu'elle ne liste pas d'objectifs, alors que les 13 autres guides en ont 4. | Ouvrir l'aide sur la station → « Qu'est-ce que j'apprends ? ». | 4 notions d'électronique pour la station (LCD 4 bits, DHT11, HC-SR04, seuils/plages de confort). |
| 6 | Mineur | Mobile : le bouton flottant « Aide » recouvre le bouton « Reprendre le guide 3D » quand on fait défiler la carte vedette ; plusieurs cibles tactiles sont sous 44 px (puces de tri 35 px, boutons de carte 33 px, pastilles d'étape 30 px, cases à cocher 25 px, « Voir le matériel » 24 px de haut, puces HUD 28 px). | À 390 × 844, faire défiler jusqu'à la carte vedette puis jusqu'au guide. | Lanceur décalé ou marge basse ; cibles principales ≥ 44 px. |
| 7 | Mineur | Incohérences de textes : pied de page « Atelier v1.0 » alors que le README parle de v3/v4 ; la carte station n'a pas de bouton « Aperçu » (contrairement aux 13 autres) ; le badge HTML initial affiche « 0/9 » avant d'être remplacé au chargement. | Ouvrir le site, regarder le pied de page et la carte station quand un autre guide est actif. | Version alignée, bouton « Aperçu » pour la station ou mention explicite, badge initial neutre. |

Remarques sans gravité : `?guide=nexistepas&etape=999` ne plante pas et restaure l'onglet précédent ; une question vide dans le chat est ignorée ; « Étape 12 » sur un guide de 8 étapes répond proprement qu'elle n'existe pas.

## Idées d'amélioration

### Priorité haute (quick wins, forte valeur perçue)

1. **Corriger le lien `?guide=` seul** — *Constat* : anomalie n° 1. *Proposition* : après `setActiveGuide()` dans `applyUrlState()`, rafraîchir la grille, la bannière et le badge (ou re-rendre l'inventaire). *Effort* : S.
2. **Aide locale contextuelle** — *Constat* : anomalie n° 2. *Proposition* : exposer `suggestionsForGuide(guide)` depuis `src/chat.js` et l'utiliser pour les puces d'accueil et le placeholder du champ. *Effort* : S.
3. **Fiche « Aperçu » fidèle à la progression** — *Constat* : anomalie n° 3. *Proposition* : libellé « Reprendre le montage · étape X » et onglet pas à pas positionné sur l'étape en cours. *Effort* : S.
4. **Supprimer un composant ajouté à la main** — *Constat* : anomalie n° 4. *Proposition* : bouton « Retirer » dans la carte et la fiche, retrait de `owned`, `customParts` et `selectedPartId`. *Effort* : S.
5. **Confort mobile** — *Constat* : anomalie n° 6. *Proposition* : cibles ≥ 44 px sur les actions clés (tri, boutons de carte, pastilles d'étape, cases à cocher) et lanceur « Aide » qui ne masque plus les boutons (marge basse ou position repliable). *Effort* : M.
6. **« Ce que tu vas apprendre » pour la station météo** — *Constat* : anomalie n° 5. *Proposition* : ajouter 4 notions à `project` (ou à `stationGuide`) et les afficher dans la fiche station et dans le chat. *Effort* : S.

### Priorité moyenne (confort et découverte)

7. **Filtres du catalogue** — *Constat* : le tri existe, mais pas le filtrage. *Proposition* : en plus de « Trier par », des puces « Niveau » (Débutant / Intermédiaire) et « Catégorie » (Maison, Jeux, Sécurité, Cuisine, Bureau, Apprentissage, Science), plus une recherche par titre ou par pièce ; garder la carte vedette visible et mémoriser les filtres. *Effort* : M.
8. **Réinitialiser la progression** — *Constat* : aucune façon simple de repartir de zéro (il faut dévalider étape par étape). *Proposition* : bouton « Réinitialiser ce guide » dans la carte de progression (confirmation), et « Tout effacer » dans le pied de page ou l'inventaire. *Effort* : S.
9. **Liaison tableau de câblage ↔ scène 3D** — *Constat* : dans une étape à 6 fils, on perd vite le fil qu'on lit. *Proposition* : survol d'une ligne du tableau → fil et broches mis en évidence dans la 3D (et inversement au clic sur un fil). *Effort* : M.
10. **Vues caméra par étape pour les 13 guides génériques** — *Constat* : la caméra revient toujours à la vue d'ensemble, alors que la station a des vues conseillées par étape. *Proposition* : définir quelques vues par étape dans `guide-scenes.js` (ex. afficheur, 74HC595, relais) et les utiliser dans `setStep`. *Effort* : M.
11. **Progression visible sur les cartes standard** — *Constat* : seule la carte vedette montre l'avancement. *Proposition* : mini-barre « 3 / 8 » et bouton « Reprendre » sur les cartes déjà commencées. *Effort* : S.
12. **Onboarding première visite** — *Constat* : l'écran d'accueil est riche ; un débutant peut hésiter entre kit, idée et catalogue. *Proposition* : 3 étapes légères (« Coche ton kit », « Choisis un montage », « Suis la 3D »), masquables et mémorisées. *Effort* : M.
13. **Fiche « Aperçu » pour la station météo** — *Constat* : anomalie n° 7. *Proposition* : une fiche cohérente avec les 13 autres (aperçu 3D, utilité, apprentissages, matériel) accessible depuis sa carte. *Effort* : M.
14. **Partage QR en ligne** *(point non coché du README)* — *Constat* : `shareStepEnabled = false` ; le partage est prêt mais invisible. *Proposition* : une fois le site hébergé, passer l'option à `true`, vérifier les liens `?guide=…&etape=…` sur un vrai téléphone et le QR scanné. *Effort* : S (dépend de la mise en ligne).
15. **Finitions tablette et textes** *(point non coché du README)* — *Constat* : tests faits en headless uniquement ; quelques libellés à harmoniser (version du pied de page, badge initial, placeholder du chat). *Proposition* : passe sur tablette et téléphone réels (tactile, zoom, rotation), relecture des textes, alignement de la version affichée. *Effort* : S.

### Priorité basse (plus tard)

16. **Mode hors ligne (PWA)** — *Constat* : modèles et polices sont déjà en cache, mais le site a besoin du réseau au premier chargement. *Proposition* : service worker minimal pour l'app et les aperçus. *Effort* : M/L.
17. **Raccourcis clavier dans le guide** — *Constat* : tout se fait à la souris. *Proposition* : ←/→ pour les étapes, 1–4 pour les caméras, Espace pour « Voir le branchement ». *Effort* : S.
18. **Export / impression de la fiche de câblage** — *Constat* : pratique pour bricoler loin de l'écran. *Proposition* : feuille imprimable par étape ou par guide (tableau de câblage + liste de pièces + code). *Effort* : M.
19. **Écran LCD réel pour la mini console** — *Constat* : la console utilise le module LCD procédural avec écran personnalisé, pas le GLB réel de la station. *Proposition* : réutiliser `buildRealLCD` dans la scène générique. *Effort* : S/M.
20. **Notes personnelles par guide** — *Constat* : on veut parfois noter une valeur de résistance, un réglage ou une panne. *Proposition* : petit bloc-notes local par guide, sauvegardé dans `pinpilot_v1`. *Effort* : M.
21. **Pièces manquantes dans le guide** — *Constat* : les pièces requises signalent « manquant », sans raccourci. *Proposition* : bouton « Ajouter à mon inventaire » directement dans l'étape et lien vers la fiche pièce. *Effort* : S.
22. **Thème « atelier de nuit »** — *Constat* : le thème clair est très réussi, mais certains bricolent le soir. *Proposition* : variante sombre optionnelle respectant les contrastes, mémorisée. *Effort* : M.
23. **Audit accessibilité complet** — *Constat* : les bases sont bonnes (focus, clavier, alt, reduced motion), mais rien n'a été testé au lecteur d'écran ni mesuré en contraste. *Proposition* : passe NVDA/VoiceOver, contraste AA, libellés des scènes 3D. *Effort* : M.

## Prochaine session suggérée

1. Supprimer un composant ajouté à la main (anomalie n° 4) et confort mobile : cibles ≥ 44 px, lanceur « Aide » qui ne recouvre plus les boutons (anomalie n° 6).
2. Fiche « Aperçu » de la station météo (aperçu 3D, utilité, apprentissages, matériel) et bouton « Aperçu » sur sa carte.
3. Filtres du catalogue (niveau + catégorie) et réinitialisation de la progression.
4. Progression visible sur les cartes standard et vues caméra par étape pour les 13 guides génériques.
5. Quand le site sera en ligne : activer le partage QR et faire la passe de finitions tablette/textes sur appareils réels.

---

*Limites du test : Edge headless avec rendu logiciel (pas de vrai GPU), pas de téléphone ni de tablette physiques, pas de lecteur d'écran, orbite 3D au doigt non testée, mode hors ligne non testé, mesures de performance en mode développement (les temps de production seront plus courts).*
