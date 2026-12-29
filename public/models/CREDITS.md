# Crédits des modèles 3D

L'ensemble des **41 modèles 3D glTF/GLB** de ce dossier (`public/models/blender/*.glb`), ainsi que les **38 vignettes studio** (`public/thumbs/*.webp`), les **15 aperçus de montages** (`public/previews/*.webp`) et la vidéo d'introduction (`public/scroll.mp4`), ont été modélisés, texturés et rendus sur mesure sous **Blender** pour **PinPilot**.

## Inventaire des modèles (`public/models/blender/`)

| Catégorie | Fichiers (`.glb`) | Origine & licence |
| --- | --- | --- |
| Cartes & supports | `uno.glb`, `breadboard.glb`, `power.glb`, `pi.glb` | PinPilot (modélisation Blender PBR) |
| Écrans & afficheurs | `lcd.glb`, `seg1.glb`, `seg4.glb`, `oled.glb` | PinPilot (modélisation Blender PBR + textures dynamiques `CanvasTexture`) |
| Capteurs | `dht.glb`, `dht22.glb`, `hcsr.glb`, `ldr.glb`, `pir.glb`, `soil.glb` | PinPilot (modélisation Blender PBR) |
| Entrées & actionneurs | `button.glb`, `pot.glb`, `rotary.glb`, `joystick.glb`, `ir.glb`, `servo.glb`, `relay.glb`, `motor.glb`, `stepper.glb`, `uln2003.glb` | PinPilot (modélisation Blender PBR avec pivots articulés `servo_horn`, `stick_cap`, `propeller`, `ir_remote`) |
| LED & composants | `led-red.glb`, `led-green.glb`, `led-yellow.glb`, `led-blue.glb`, `led-rgb.glb`, `resistor.glb`, `buzzer-on.glb`, `buzzer-passive.glb`, `chip.glb`, `transistor.glb`, `capacitor.glb`, `diode.glb` | PinPilot (modélisation Blender PBR) |
| Câblage & alimentation | `wires-mm.glb`, `wires-fm.glb`, `dupont-housing.glb`, `battery-9v.glb`, `usb-power-cable.glb` | PinPilot (modélisation Blender PBR) |

Les modèles procéduraux (`src/parts3d.js` et `src/parts3d-bonus.js`) sont conservés comme repli instantané pendant le chargement ou en cas d'indisponibilité réseau.

## Environnement & bibliothèques

- L'environnement HDRI `public/env/studio.hdr` (reflets PBR du studio) est généré pour PinPilot et placé dans le domaine public (CC0).
- Le décodeur Draco éventuel provient de Three.js (licence MIT/Apache 2.0) ; les modèles `public/models/blender/*.glb` sont exportés sans compression Draco pour un chargement natif immédiat.

*Historique : les versions précédentes du dépôt redistribuaient des modèles de référence de vinish.dev (CC BY 4.0) et des géométries générées par Sculta (`public/models/sculta/`).*
