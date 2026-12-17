# PinPilot

**L'atelier de montage électronique sans soudure, guidé pas à pas.**

PinPilot est un site web interactif qui aide à monter des projets d'électronique avec les composants que tu possèdes déjà. Pas de soudure, pas de compte : tu coches ton matériel, tu choisis une idée de projet, puis tu suis un guide clair qui montre quel fil brancher où, avec le code Arduino commenté.

Le projet de démonstration est prévu pour le kit **ELEGOO UNO R3 Super Starter Kit**.

## Ce que tu peux faire

### Onglet 1 — Mon inventaire et générateur de projets

- **Mon inventaire** : les pièces du kit ELEGOO sont présentées en cartes illustrées avec leur nom, leur quantité et une courte description. Tu coches les pièces que tu possèdes, tu ajustes les quantités ou tu ajoutes une pièce libre.
- **J'ai une idée** : tu décris ton projet en une phrase. PinPilot cherche le projet le plus proche dans son catalogue et indique les pièces nécessaires, celles que tu as et celles qui manquent.
- **Inspire-moi** : un clic propose trois idées de projets réalisables uniquement avec les pièces cochées, classées de la plus simple à la plus complète.
- **Lancer le guide** : chaque projet ouvre directement le guide de montage, étape par étape.

### Onglet 2 — Guide de montage étape par étape

- **Progression** : une barre indique l'étape en cours (Étape X sur Y). Les boutons Précédent et Suivant et la case « Étape validée » enregistrent ton avancement.
- **Détail de l'étape** : des instructions concrètes et un tableau de câblage broche par broche, avec la couleur de fil recommandée (rouge pour le 5 V, noir pour le GND, jaune ou autres couleurs pour les signaux).
- **Pièces de l'étape** : la liste des composants nécessaires uniquement pour l'étape en cours.
- **Code Arduino** : un encart dédié affiche le code C++ complet et commenté, les bibliothèques à installer et un bouton pour copier le code.
- **Un souci à cette étape ?** : les erreurs fréquentes et leur solution (par exemple : écran allumé mais sans texte, régler le potentiomètre de contraste ; valeurs `NaN` sur le DHT11, vérifier la broche de données).
- **Vue 3D** : les pièces du projet sont représentées en 3D et s'affichent selon l'étape en cours.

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
- L'inventaire et la progression dans les guides sont prévus pour être enregistrés dans le `localStorage` du navigateur.
- L'interface est entièrement en français et s'adapte au PC comme à la tablette posée à côté de la breadboard.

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
- Three.js pour la vue 3D (à venir).
- Aucune dépendance à un service externe.
- Structure du projet :
  - `index.html` — structure de la page.
  - `src/style.css` — thème beige clair, mises en page et animations en fondu.
  - `src/main.js` — onglets, sélection des pièces et navigation dans les étapes.
  - `src/templates.js` — gabarits HTML des onglets et coloration du code Arduino.
  - `src/data.js` — pièces du kit et projet de démonstration.
  - `src/art.js` — illustrations des pièces.
  - `src/ui-art.js` — logo, icônes et illustration de la vue 3D.

## Avancement

- [x] Base visuelle : thème beige clair, animations en fondu, les deux onglets avec les données de démonstration.
- [ ] Inventaire : quantités, ajout libre, collage d'une liste, sauvegarde dans le navigateur.
- [ ] Projets : « J'ai une idée », « Inspire-moi », lancement du guide.
- [ ] Guide : sauvegarde de la progression et contenu complet.
- [ ] Vue 3D réaliste : scène, pièces, fils et surbrillance par étape.
- [ ] Finitions : projets courts, contrôle tablette, textes.

## Captures d'écran

Cette section est réservée. Les captures d'écran du site seront ajoutées ici une fois l'interface finalisée.

| Écran | Capture |
| --- | --- |
| Inventaire et générateur de projets | À ajouter |
| Guide de montage étape par étape | À ajouter |
