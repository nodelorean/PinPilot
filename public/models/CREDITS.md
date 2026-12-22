# Crédits des modèles 3D

Les modèles de ce dossier sont l'œuvre de **vinish.dev** (https://vinish.dev/free-3d-models/), publiés sous licence [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0). Ils sont redistribués ici avec des modifications pour la scène de PinPilot.

| Fichier | Modèle d'origine | Auteur | Licence | Modifications |
| --- | --- | --- | --- | --- |
| `microcontroller-dev-board.glb` | « Microcontroller Dev Board » | vinish.dev | CC BY 4.0 | Mise à l'échelle et positionnement dans la scène. |
| `lcd-display-module.glb` | « LCD Display Module » | vinish.dev | CC BY 4.0 | Rotation, mise à l'échelle et positionnement ; ajout d'un écran dynamique par-dessus la vitre. |
| `breadboard-with-jumper-wires.glb` | « Breadboard With Jumper Wires » | vinish.dev | CC BY 4.0 | Seule la plaque nue est utilisée (puce, fils, LED, bouton et résistance retirés) ; texture remplacée par celle de PinPilot pour aligner les trous sur le câblage ; mise à l'échelle. |
| `through-hole-leds.glb` | « Through Hole LEDs » | vinish.dev | CC BY 4.0 | Lentille de chaque couleur recentrée, pattes en étain ajoutées et mise à l'échelle pour la scène (les autres LED du fichier ne sont pas utilisées). |
| `single-board-computer.glb` | « Single Board Computer » | vinish.dev | CC BY 4.0 | Utilisé tel quel, mis à l'échelle pour la visionneuse 3D de la pièce bonus « Carte type Raspberry Pi ». |
| `robonaut2.glb` | « Robonaut 2 » | NASA / JSC ([NASA-3D-Resources](https://github.com/nasa/NASA-3D-Resources)) | Domaine public (NASA) | Décimation géométrique (50k triangles), quantification `KHR_mesh_quantization` et matériaux PBR studio pour la vue éclatée interactive d'accueil. |

Les autres pièces de la scène et de l'inventaire (résistances, fils, potentiomètre, DHT11, HC-SR04, etc.) sont modélisées par le code de PinPilot (`src/parts3d.js` pour le kit, `src/parts3d-bonus.js` pour les pièces bonus hors kit). Les vignettes 3D de l'inventaire (`public/thumbs/`) sont pré-rendues à partir de ces modèles.

L'environnement HDRI `public/env/studio.hdr` (reflets PBR de la scène) est généré pour PinPilot et placé dans le domaine public (CC0). Le décodeur Draco est celui fourni par Three.js (licence Apache 2.0) ; il n'est téléchargé que si un GLB compressé est détecté.
