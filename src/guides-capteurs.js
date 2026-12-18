// Guides pas à pas des projets « capteurs et actionneurs » :
// ultrasons, joystick + servo, photorésistance + relais, DHT11 + afficheur, IR + LED RVB.

export const guidesCapteurs = {
  radar: {
    utility:
      "Pour éviter de renverser son café ou reculer une maquette sans accrocher : le capteur mesure la distance et le buzzer accélère quand ta main s'approche. La LED rouge s'allume sous 30 cm.",
    learn: [
      'Mesurer une distance avec un capteur à ultrasons HC-SR04',
      "Compter la durée d'un écho avec pulseIn()",
      'Convertir une distance en rythme de bip avec map()',
      'Gérer des seuils (30 cm, 10 cm) avec des conditions',
    ],
    intro:
      "Un radar de recul de bureau : le capteur HC-SR04 mesure la distance et le buzzer bipe de plus en plus vite quand ta main s'approche. La LED rouge s'allume sous 30 cm et le son devient continu sous 10 cm.",
    libraries: [],
    code: `/*
  PinPilot — Radar de recul de bureau
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, HC-SR04 (TRIG D3, ECHO D4),
             LED rouge (D5), buzzer actif (D6), 1 résistance 220 Ω
  Aucune bibliothèque à installer.

  Fonctionnement :
  - Le HC-SR04 envoie un ultrason et mesure le temps de retour.
  - Plus la main est proche, plus le bip du buzzer est rapide.
  - La LED rouge s'allume quand un obstacle est à moins de 30 cm.
  - À moins de 10 cm, le buzzer sonne en continu.
*/

// ---------- Broches ----------
const int TRIG = 3;
const int ECHO = 4;
const int LED_ROUGE = 5;
const int BUZZER = 6;

// ---------- Réglages (en cm) ----------
const int DISTANCE_ALERTE = 30;   // allume la LED rouge
const int DISTANCE_CONTINUE = 10; // bip continu
const int DISTANCE_MAX = 60;      // au-delà : silence

unsigned long prochainBip = 0;
unsigned long finBip = 0;

float mesurerDistance() {
  // Impulsion de 10 µs sur TRIG pour lancer la mesure.
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  // ECHO reste HIGH pendant le trajet de l'ultrason.
  unsigned long duree = pulseIn(ECHO, HIGH, 30000);
  if (duree == 0) return 0; // pas d'écho : rien en face
  return duree * 0.034 / 2; // 340 m/s, aller-retour
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(LED_ROUGE, LOW);
  digitalWrite(BUZZER, LOW);
}

void loop() {
  unsigned long maintenant = millis();
  float distance = mesurerDistance();

  // LED d'alerte.
  digitalWrite(LED_ROUGE, distance > 0 && distance < DISTANCE_ALERTE ? HIGH : LOW);

  if (distance > 0 && distance < DISTANCE_CONTINUE) {
    // Trop près : le buzzer sonne en continu.
    digitalWrite(BUZZER, HIGH);
  } else if (distance > 0 && distance < DISTANCE_MAX) {
    // Bip de plus en plus rapide quand on approche.
    if (maintenant >= finBip) digitalWrite(BUZZER, LOW);
    if (maintenant >= prochainBip) {
      digitalWrite(BUZZER, HIGH);
      int intervalle = map((int)distance, DISTANCE_CONTINUE, DISTANCE_MAX, 90, 600);
      finBip = maintenant + 50; // durée du bip
      prochainBip = maintenant + intervalle;
    }
  } else {
    digitalWrite(BUZZER, LOW);
    prochainBip = maintenant + 100;
  }

  delay(30); // petite pause entre deux mesures
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + (rouge) et − (bleu) et la gorge centrale. Le HC-SR04 est le module bleu avec deux gros yeux ronds : ses 4 broches sont VCC, TRIG, ECHO et GND.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as repéré les 4 broches du HC-SR04 : VCC, TRIG, ECHO, GND.',
          'Les rails + et − sont repérés.',
        ],
        tip: 'Les deux « yeux » du HC-SR04 sont un émetteur et un récepteur d\'ultrasons : il faut les laisser dégagés, sans les coller contre un objet.',
        troubles: [
          {
            q: 'Comment savoir quel côté est VCC ?',
            a: 'Sur le module du kit, les broches sont alignées dans l\'ordre VCC, TRIG, ECHO, GND. Le nom est parfois imprimé au dos de la carte.',
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge relie 5V au rail +.',
          'Le fil noir relie GND au rail −.',
          'Les fils sont bien enfoncés.',
        ],
        tip: 'Le HC-SR04 est gourmand en courant au moment de l\'émission : il est alimenté par le rail 5 V, pas par une broche de données.',
        troubles: [
          {
            q: 'Le capteur chauffe ou les mesures sont fantaisistes',
            a: 'Vérifie que VCC est bien sur le rail + (5 V) et GND sur le rail −, et que TRIG/ECHO ne sont pas inversés.',
          },
        ],
      },
      {
        id: 'led',
        title: 'Poser et câbler la LED rouge',
        intro:
          "Plante la LED rouge sur la breadboard, anode à gauche et cathode à droite. Relie l'anode à D5 par une résistance 220 Ω, et la cathode au rail −.",
        parts: [
          { id: 'led-red', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Arduino · D5', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La LED rouge est reliée à D5 par sa résistance 220 Ω.',
          'Sa cathode arrive sur le rail −.',
          'La résistance est bien une 220 Ω.',
        ],
        tip: 'La LED rouge s\'allume dès qu\'un obstacle est à moins de 30 cm : c\'est le voyant d\'alerte du radar.',
        troubles: [
          {
            q: 'La LED ne s\'allume jamais',
            a: 'Vérifie le sens de la LED et le fil D5. Pour tester la LED seule, approche un objet à 20 cm du capteur.',
          },
        ],
      },
      {
        id: 'buzzer',
        title: 'Poser et câbler le buzzer actif',
        intro:
          "Plante le buzzer actif sur la breadboard : sa patte + (la plus longue) va sur D6, sa patte − sur le rail −. C'est lui qui produit les bips de plus en plus rapides.",
        parts: [{ id: 'buzzer-on', qty: 1 }],
        wires: [
          { from: 'Buzzer actif · patte + (longue)', to: 'Arduino · D6', color: 'orange' },
          { from: 'Buzzer actif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La patte + du buzzer arrive sur D6.',
          'La patte − arrive sur le rail −.',
          'Le buzzer est bien le modèle actif.',
        ],
        tip: 'Le code utilise digitalWrite pour le buzzer actif : pas besoin de tone(). Le buzzer actif sonne dès qu\'il reçoit du 5 V.',
        troubles: [
          {
            q: 'Aucun bip',
            a: 'Vérifie la polarité + / − du buzzer et que c\'est bien le buzzer actif. Un buzzer passif ne sonne pas avec digitalWrite.',
          },
        ],
      },
      {
        id: 'hcsr',
        title: 'Poser et câbler le HC-SR04',
        intro:
          "Plante le module HC-SR04 sur la breadboard, les deux « yeux » tournés vers l'avant. Relie VCC au rail +, GND au rail −, TRIG à D3 et ECHO à D4. Utilise des fils assez longs pour que le capteur puisse viser droit devant toi.",
        parts: [{ id: 'hcsr', qty: 1 }],
        wires: [
          { from: 'HC-SR04 · VCC', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'HC-SR04 · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'HC-SR04 · TRIG', to: 'Arduino · D3', color: 'yellow' },
          { from: 'HC-SR04 · ECHO', to: 'Arduino · D4', color: 'blue' },
        ],
        checks: [
          'VCC arrive au rail + et GND au rail −.',
          'TRIG arrive sur D3 et ECHO sur D4.',
          'Les transducteurs sont dégagés, aucun fil devant.',
        ],
        tip: 'TRIG envoie l\'impulsion de mesure, ECHO renvoie la durée du trajet. Les inverser donne des mesures à 0 : vérifie bien les deux fils.',
        troubles: [
          {
            q: 'La distance reste à 0 en permanence',
            a: 'Vérifie TRIG (D3) et ECHO (D4), puis VCC et GND. Vise un objet plat et large à 20–40 cm : un objet trop mou ou trop petit renvoie mal les ultrasons.',
          },
          {
            q: 'Les mesures sautent sans arrêt',
            a: 'Éloigne le capteur des bords de la table et des tissus. Attends 60 ms entre deux mesures : c\'est ce que fait le delay(30) du code.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le code dans un nouveau croquis de l'IDE Arduino, choisis la carte Arduino Uno et le port, puis téléverse. Aucune bibliothèque n'est nécessaire : la mesure du HC-SR04 utilise pulseIn().",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Si le téléversement échoue, vérifie que le moniteur série est fermé et que le câble USB est bien branché.',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port dans Outils → Port et la carte dans Outils → Type de carte.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester le radar',
        intro:
          "Ouvre le moniteur série (9600 bauds) si tu veux lire la distance en centimètres. Place ta main devant le capteur, à 50 cm, puis approche-la lentement : les bips s'accélèrent, la LED rouge s'allume vers 30 cm et le son devient continu sous 10 cm.",
        parts: [
          { id: 'hcsr', qty: 1 },
          { id: 'led-red', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
        ],
        wires: [],
        checks: [
          'À plus de 60 cm : aucun bip, LED éteinte.',
          'Entre 60 et 30 cm : des bips espacés qui se rapprochent quand la main approche.',
          'Sous 30 cm : la LED rouge s\'allume. Sous 10 cm : le buzzer sonne en continu.',
        ],
        tip: 'La valeur « 0 » signifie « aucun écho reçu » : rien en face ou obstacle trop loin. Le code ignore alors la mesure et laisse le buzzer silencieux.',
        troubles: [
          {
            q: 'Les bips sont réguliers mais la LED ne s\'allume pas',
            a: 'Vérifie la LED (sens, résistance, D5). Le buzzer fonctionne, donc le capteur et le code sont bons.',
          },
          {
            q: 'La distance affichée est toujours à 0',
            a: 'Vérifie ECHO sur D4 et TRIG sur D3. Certains modules HC-SR04 ont les broches dans un autre ordre : fie-toi aux étiquettes VCC / TRIG / ECHO / GND.',
          },
          {
            q: 'Le buzzer sonne en continu alors que rien n\'est devant',
            a: 'La mesure est peut-être bloquée sur une petite valeur. Éloigne le capteur de tout obstacle proche et vérifie le délai entre deux mesures.',
          },
        ],
      },
      {
        id: 'reglages',
        title: 'Régler les seuils',
        intro:
          "Les seuils sont regroupés en haut du code : DISTANCE_ALERTE (30 cm), DISTANCE_CONTINUE (10 cm) et DISTANCE_MAX (60 cm). Modifie-les selon l'usage : par exemple 15 cm pour un radar de recul de bureau plus discret, ou 100 cm pour surveiller une porte.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Les trois seuils sont cohérents : DISTANCE_CONTINUE < DISTANCE_ALERTE < DISTANCE_MAX.',
          'Après modification, le code est téléversé à nouveau et le comportement correspond.',
        ],
        tip: 'Plus DISTANCE_MAX est grand, plus le bip commence tôt. Pour un usage silencieux, baisse DISTANCE_MAX à 40 cm.',
        troubles: [
          {
            q: 'Après modification, rien ne change',
            a: 'Il faut téléverser à nouveau le code après chaque modification. Vérifie aussi que tu as enregistré le croquis avant de cliquer sur Téléverser.',
          },
        ],
      },
    ],
  },

  'servo-joystick': {
    utility:
      "Pour orienter un petit bras, une caméra ou une maquette à la main : le joystick commande la position du servomoteur de 0 à 180°. Une première télécommande filaire pour découvrir le mouvement.",
    learn: [
      'Lire une tension analogique avec analogRead() (0 à 1023)',
      'Transposer une plage de valeurs avec map()',
      'Commander un servomoteur avec la bibliothèque Servo',
      "Utiliser le repos central du joystick comme zone morte",
    ],
    intro:
      "Le joystick fait pivoter le servomoteur de 0 à 180° d'un simple mouvement du pouce : idéal pour comprendre les entrées analogiques, la conversion d'une valeur en angle et la commande d'un axe.",
    libraries: [{ name: 'Servo', by: 'incluse dans l’IDE Arduino', builtin: true }],
    code: `/*
  PinPilot — Bras articulé au joystick
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, joystick (VRx sur A0), servomoteur SG90
             (signal sur D9)
  Bibliothèque : Servo (incluse dans l'IDE Arduino)

  Fonctionnement :
  - Le joystick lit une tension entre 0 et 5 V sur A0.
  - Cette valeur est convertie en angle de 0 à 180° pour le servo.
  - Au repos, le joystick est au centre : le servo est vers 90°.
*/

#include <Servo.h>

// ---------- Broches ----------
const int JOYSTICK_X = A0;
const int SERVO_PIN = 9;

Servo servo;
int anglePrecedent = -1;
unsigned long derniereLecture = 0;

void setup() {
  servo.attach(SERVO_PIN);
  servo.write(90); // position centrale au démarrage
  Serial.begin(9600); // pour afficher l'angle dans le moniteur série
}

void loop() {
  // Lecture du joystick 25 fois par seconde.
  if (millis() - derniereLecture < 40) return;
  derniereLecture = millis();

  int valeur = analogRead(JOYSTICK_X); // 0 à 1023
  int angle = map(valeur, 0, 1023, 0, 180);
  angle = constrain(angle, 0, 180);

  // Petite zone morte autour du centre pour éviter les tremblements.
  if (angle >= 88 && angle <= 92) angle = 90;

  // On ne bouge le servo que si l'angle change vraiment.
  if (abs(angle - anglePrecedent) >= 2) {
    servo.write(angle);
    anglePrecedent = angle;
    Serial.print("Angle : ");
    Serial.println(angle);
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et − et la gorge centrale. Le joystick est un petit module avec un manche et 5 broches : GND, +5V, VRx, VRy et SW. Pour ce projet, seuls GND, +5V et VRx servent.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
          { id: 'joystick', qty: 1 },
          { id: 'servo', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as repéré les 5 broches du joystick : GND, +5V, VRx, VRy, SW.',
          'Tu as identifié les 3 fils du servo : brun (GND), rouge (5 V), orange (signal).',
        ],
        tip: 'Le servo SG90 a 3 fils : brun = masse, rouge = alimentation 5 V, orange = signal de commande. Ne te trompe pas de couleur : le servo est fragile.',
        troubles: [
          {
            q: 'Je ne vois pas les étiquettes des broches du joystick',
            a: 'Sur le module du kit, l\'ordre est GND, +5V, VRx, VRy, SW. La broche SW sert au bouton intégré quand on appuie sur le manche.',
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir. Le joystick et le servo prendront leur alimentation sur ces rails.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge relie 5V au rail +.',
          'Le fil noir relie GND au rail −.',
          'Les fils sont bien enfoncés.',
        ],
        tip: 'Le servomoteur est alimenté par le rail 5 V : il tire plus de courant qu\'une LED, c\'est pour cela qu\'on ne le branche pas directement sur une broche de données.',
        troubles: [
          {
            q: 'Le servo tremble ou ne bouge pas',
            a: 'Vérifie que le fil rouge du servo arrive bien sur le rail + (5 V) et le brun sur le rail − (GND), puis que l\'USB fournit assez de courant.',
          },
        ],
      },
      {
        id: 'joystick',
        title: 'Poser et câbler le joystick',
        intro:
          "Plante le joystick sur la breadboard, manche vers le haut. Relie GND au rail −, +5V au rail + et VRx à A0. Les broches VRy et SW restent libres pour ce projet : elles servent à un deuxième axe ou à un bouton.",
        parts: [{ id: 'joystick', qty: 1 }],
        wires: [
          { from: 'Joystick · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Joystick · +5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Joystick · VRx', to: 'Arduino · A0', color: 'orange' },
        ],
        checks: [
          'GND arrive au rail − et +5V au rail +.',
          'VRx arrive sur A0.',
          'VRy et SW ne sont reliées à rien (elles restent libres).',
        ],
        tip: 'VRx est l\'axe horizontal du joystick : au centre, la valeur lue est d\'environ 512 ; à fond à gauche ou à droite, elle approche 0 ou 1023.',
        troubles: [
          {
            q: 'Le servo part toujours au même angle',
            a: 'Vérifie que le fil VRx arrive bien sur A0 et non sur A1. Tu peux ouvrir le moniteur série pour voir les valeurs lues.',
          },
        ],
      },
      {
        id: 'servo',
        title: 'Poser et câbler le servomoteur',
        intro:
          "Branche les trois fils du servo : brun sur le rail −, rouge sur le rail + et orange (signal) sur D9. Tu peux utiliser des fils mâle-mâle piqués dans le connecteur du servo pour prolonger chaque fil jusqu'à la breadboard.",
        parts: [{ id: 'servo', qty: 1 }],
        wires: [
          { from: 'Servo · fil brun (GND)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Servo · fil rouge (5 V)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Servo · fil orange (signal)', to: 'Arduino · D9', color: 'orange' },
        ],
        checks: [
          'Le fil brun va au rail −, le rouge au rail +.',
          'Le fil orange (signal) arrive sur D9.',
          'Le servo n\'est pas bloqué mécaniquement : rien ne gêne sa rotation.',
        ],
        tip: 'Le signal du servo est un train d\'impulsions : la bibliothèque Servo s\'occupe de le générer sur la broche D9.',
        troubles: [
          {
            q: 'Le servo tourne à fond dans un sens puis s\'arrête',
            a: 'Le fil de signal est peut-être sur la mauvaise broche ou le servo force contre un obstacle. Vérifie D9 et laisse le palonnier libre.',
          },
        ],
      },
      {
        id: 'palonnier',
        title: 'Fixer le palonnier sur le servo',
        intro:
          "Enfile le palonnier blanc sur l'axe du servo, dans la position qui t\'intéresse (par exemple vers le haut). Place-le avant de lancer le code : au démarrage, le servo se met à 90°. Enfonce la petite vis du kit pour le bloquer.",
        parts: [{ id: 'servo', qty: 1 }],
        wires: [],
        checks: [
          'Le palonnier est enfoncé à fond sur l\'axe cranté.',
          'La petite vis est serrée sans forcer.',
          'Le palonnier peut tourner librement sur 180° sans buter.',
        ],
        tip: 'Ne tourne jamais le palonnier à la main quand le servo est alimenté : tu pourrais abîmer ses engrenages.',
        troubles: [
          {
            q: 'Le palonnier tourne dans le vide',
            a: 'Enfonce-le plus fort sur l\'axe cranté et serre la vis centrale.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le programme dans un nouveau croquis de l'IDE Arduino, sélectionne la carte Arduino Uno et le port, puis téléverse. La bibliothèque Servo est déjà incluse dans l'IDE ; si besoin, installe-la depuis le gestionnaire de bibliothèques (Rechercher « Servo »).",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La bibliothèque Servo est reconnue (elle est incluse par défaut).',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Le moniteur série (9600 bauds) affiche l\'angle envoyé au servo : pratique pour vérifier la conversion.',
        troubles: [
          {
            q: 'Erreur « Servo.h: No such file or directory »',
            a: 'Installe la bibliothèque « Servo » de l\'équipe Arduino depuis Croquis → Inclure une bibliothèque → Gérer les bibliothèques, puis relance le téléversement.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester et ajuster le bras',
        intro:
          "Débranche puis rebranche l'USB : le servo se place à 90°. Bouge le joystick à gauche et à droite : le palonnier doit tourner de 0 à 180°. Si le mouvement est inversé ou si le servo tremble au centre, ajuste le code comme indiqué ci-dessous.",
        parts: [
          { id: 'joystick', qty: 1 },
          { id: 'servo', qty: 1 },
        ],
        wires: [],
        checks: [
          'Au repos, le joystick au centre donne un angle proche de 90°.',
          'Joystick à gauche : le servo tourne vers 0°. Joystick à droite : vers 180°.',
          'Le servo ne tremble pas quand le joystick est immobile.',
        ],
        tip: 'Pour inverser le sens de rotation, remplace map(valeur, 0, 1023, 0, 180) par map(valeur, 0, 1023, 180, 0). Pour élargir la zone morte, remplace 88 et 92 par 80 et 100.',
        troubles: [
          {
            q: 'Le servo tremble autour du centre',
            a: 'La zone morte de 88 à 92° absorbe les petites variations du joystick. Élargis-la si besoin (par exemple 80 à 100) et éloigne le fil de signal des fils d\'alimentation.',
          },
          {
            q: 'Le servo ne bouge que sur une moitié de rotation',
            a: 'Le palonnier est peut-être monté de travers. Démonte-le, lance le code pour que le servo se mette à 90°, puis remonte-le dans la bonne position.',
          },
          {
            q: 'Le servo redémarre ou l\'Arduino s\'éteint quand il force',
            a: 'Un servo bloqué consomme beaucoup de courant. Vérifie qu\'il n\'est pas coincé et que le câble USB délivre assez de courant (évite un hub USB faible).',
          },
        ],
      },
    ],
  },

  veilleuse: {
    utility:
      "Pour éclairer un couloir ou une table de chevet dès que la nuit tombe : la photorésistance mesure la lumière et le relais allume la lampe automatiquement. Ici, une LED bleue montre que le relais est enclenché.",
    learn: [
      'Lire un capteur de lumière sur une entrée analogique',
      'Construire un diviseur de tension avec une résistance 10 kΩ',
      'Piloter une charge plus forte avec un module relais',
      'Choisir un seuil de luminosité pour allumer ou éteindre',
    ],
    intro:
      "La photorésistance mesure la lumière de la pièce et le module relais allume une petite lampe dès qu'il fait sombre. Ici, une LED bleue fait office de lampe témoin : tu vois le relais s'enclencher dans le noir. Parfait pour un couloir ou une table de chevet.",
    libraries: [],
    code: `/*
  PinPilot — Veilleuse automatique
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, photorésistance (diviseur sur A0),
             module relais (IN sur D7), LED bleue (lampe témoin),
             résistance 10 kΩ et résistance 220 Ω
  Aucune bibliothèque à installer.

  Fonctionnement :
  - La photorésistance et la résistance 10 kΩ forment un pont diviseur :
    plus il fait sombre, plus la tension lue sur A0 baisse.
  - Sous le seuil SOMBRE, le relais colle : la LED bleue s'allume.
  - Au-dessus du seuil JOUR, le relais se relâche : la LED s'éteint.
  - Les deux seuils sont différents pour éviter les clignotements.
*/

// ---------- Broches ----------
const int CAPTEUR_LUMIERE = A0;
const int RELAIS = 7;

// ---------- Seuils (valeurs lues sur A0, de 0 à 1023) ----------
// À ajuster selon la pièce : ouvre le moniteur série pour voir la valeur.
const int SEUIL_SOMBRE = 250; // en dessous : on allume
const int SEUIL_JOUR = 400;   // au-dessus : on éteint

bool lampeAllumee = false;
unsigned long derniereMesure = 0;

void setup() {
  pinMode(RELAIS, OUTPUT);
  digitalWrite(RELAIS, LOW); // relais au repos au démarrage
  Serial.begin(9600);
}

void loop() {
  if (millis() - derniereMesure < 200) return;
  derniereMesure = millis();

  int lumiere = analogRead(CAPTEUR_LUMIERE);
  Serial.print("Lumiere : ");
  Serial.println(lumiere);

  if (!lampeAllumee && lumiere < SEUIL_SOMBRE) {
    lampeAllumee = true;
    digitalWrite(RELAIS, HIGH);
    Serial.println("SOMBRE -> veilleuse allumee");
  } else if (lampeAllumee && lumiere > SEUIL_JOUR) {
    lampeAllumee = false;
    digitalWrite(RELAIS, LOW);
    Serial.println("JOUR -> veilleuse eteinte");
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et −. Prépare la photorésistance (petite pastille ronde avec un motif en zigzag et deux pattes), le module relais (petite carte bleue avec un bornier vert à 3 vis) et la LED bleue.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as la photorésistance, le module relais et la LED bleue.',
          'Tu as deux résistances : une 10 kΩ (marron, noir, orange) et une 220 Ω (rouge, rouge, marron).',
        ],
        tip: 'Une photorésistance n\'a pas de polarité : ses deux pattes sont interchangeables. Sa résistance baisse quand la lumière augmente.',
        troubles: [
          {
            q: 'Je ne trouve pas la résistance 10 kΩ',
            a: 'Les anneaux marron, noir, orange (et or) indiquent 10 kΩ. Vérifie avec un multimètre si tu en as un, ou compare avec les autres résistances du sachet.',
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir. Le relais, la LED et le pont diviseur utiliseront ces deux rails.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge relie 5V au rail +.',
          'Le fil noir relie GND au rail −.',
          'Les fils sont bien enfoncés.',
        ],
        tip: 'Le module relais sera alimenté par le rail 5 V : sa bobine consomme environ 70 mA quand il est activé.',
        troubles: [
          {
            q: 'Le relais ne clique pas',
            a: 'Vérifie le 5 V et le GND du module relais, puis le fil IN sur D7.',
          },
        ],
      },
      {
        id: 'ldr',
        title: 'Poser la photorésistance et son pont diviseur',
        intro:
          "Plante la photorésistance sur la breadboard, puis la résistance 10 kΩ sur une colonne libre touche la patte 2 de la LDR. Relie la patte 1 de la LDR au rail + (5 V), la patte 2 et la résistance 10 kΩ à A0 (même nœud), et l'autre patte de la résistance 10 kΩ au rail −. C'est un pont diviseur : quand il fait sombre, la LDR a une très grande résistance et A0 lit une tension basse.",
        parts: [
          { id: 'ldr', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'LDR · patte 1', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'LDR · patte 2', to: 'Arduino · A0', color: 'yellow' },
          { from: 'Résistance 10 kΩ · patte 1', to: 'Arduino · A0 (même rangée que la patte 2 de la LDR)', color: 'yellow' },
          { from: 'Résistance 10 kΩ · patte 2', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La patte 1 de la LDR est sur le rail + (5 V).',
          'La patte 2 de la LDR et la résistance 10 kΩ se rejoignent sur A0.',
          'L\'autre patte de la résistance 10 kΩ arrive sur le rail −.',
        ],
        tip: 'Pour partager un nœud sur la breadboard, utilise la même rangée de 5 trous : la patte de la LDR, une patte de la résistance 10 kΩ et le fil vers A0 doivent être dans la même rangée.',
        troubles: [
          {
            q: 'La valeur lue sur A0 reste toujours à 0 ou 1023',
            a: 'Vérifie que la LDR et la résistance 10 kΩ sont bien dans deux branches différentes du diviseur : 5 V → LDR → A0 → 10 kΩ → GND. Un fil mal placé court-circuite le montage.',
          },
          {
            q: 'La mesure change quand je mets la main devant, mais pas beaucoup',
            a: 'Cache bien la LDR avec la main ou plie-la vers un coin sombre pour tester : la variation doit être franche entre jour et obscurité.',
          },
        ],
      },
      {
        id: 'relais',
        title: 'Poser et câbler le module relais',
        intro:
          "Plante le module relais sur la breadboard, bornier à vis vers la droite. Relie VCC au rail +, GND au rail − et IN à D7. La petite LED verte du module s'allume quand la bobine est activée.",
        parts: [{ id: 'relay', qty: 1 }],
        wires: [
          { from: 'Module relais · VCC', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Module relais · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Module relais · IN', to: 'Arduino · D7', color: 'yellow' },
        ],
        checks: [
          'VCC arrive au rail + et GND au rail −.',
          'IN arrive sur D7.',
          'Les 3 vis du bornier sont accessibles pour le câblage de la lampe.',
        ],
        tip: 'Sur le module du kit, IN commande le relais : un niveau HIGH (5 V) fait coller le relais. Certains modules sont actifs à l\'état BAS : si le tien fait l\'inverse, remplace HIGH par LOW dans le code.',
        troubles: [
          {
            q: 'Le relais clique tout le temps',
            a: 'La lumière lue doit être proche d\'un seuil. Ouvre le moniteur série et ajuste SEUIL_SOMBRE et SEUIL_JOUR.',
          },
          {
            q: 'Le relais ne clique jamais',
            a: 'Vérifie IN sur D7, l\'alimentation VCC/GND et que le module est bien un relais 5 V.',
          },
        ],
      },
      {
        id: 'lampe',
        title: 'Câbler la lampe témoin sur le relais',
        intro:
          "Desserre les vis du bornier vert : COM (borne du milieu) reçoit le 5 V du rail +, et NO (contact normalement ouvert) part vers la résistance 220 Ω puis l'anode de la LED bleue. La cathode de la LED revient au rail −. Au repos, le contact NO est ouvert : la LED est éteinte. Quand le relais colle, le courant passe et la LED s'allume.",
        parts: [
          { id: 'relay', qty: 1 },
          { id: 'led-blue', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Module relais · COM (borne centrale)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Module relais · NO (contact ouvert au repos)', to: 'Résistance 220 Ω (LED bleue) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED bleue) · autre patte', to: 'LED bleue · anode (patte longue)', color: 'red' },
          { from: 'LED bleue · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'COM reçoit le 5 V du rail +.',
          'NO passe par la résistance 220 Ω jusqu\'à l\'anode de la LED bleue.',
          'La cathode de la LED bleue arrive sur le rail −.',
          'La borne NC (normalement fermée) n\'est pas utilisée.',
        ],
        tip: 'Le bornier NO/COM est prévu pour un vrai appareil (petite lampe 5 V) : ici la LED bleue ne fait que montrer que le relais est collé. Pour une vraie lampe, il faudrait une alimentation séparée adaptée à la lampe.',
        troubles: [
          {
            q: 'La LED bleue reste allumée en permanence',
            a: 'Tu as peut-être branché la lampe sur NC au lieu de NO. COM et NO : la lampe ne doit s\'allumer que lorsque le relais clique.',
          },
          {
            q: 'La LED bleue ne s\'allume jamais alors que le relais clique',
            a: 'Vérifie le fil de COM vers le rail +, la résistance 220 Ω et le sens de la LED (anode vers la résistance, cathode vers le rail −).',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le programme dans un nouveau croquis de l'IDE Arduino, choisis la carte Arduino Uno et le port, puis téléverse. Aucune bibliothèque n'est nécessaire.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Le moniteur série (9600 bauds) affiche la valeur lue sur A0 et les changements « SOMBRE » / « JOUR ».',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série avant de réessayer.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester et calibrer la veilleuse',
        intro:
          "Ouvre le moniteur série (9600 bauds) et regarde la valeur « Lumiere ». Cache la photorésistance avec la main ou un doigt : la valeur baisse. Sous 250, le relais clique et la LED bleue s'allume ; au-dessus de 400, il se relâche et la LED s'éteint.",
        parts: [
          { id: 'ldr', qty: 1 },
          { id: 'relay', qty: 1 },
          { id: 'led-blue', qty: 1 },
        ],
        wires: [],
        checks: [
          'En pleine lumière : valeur supérieure à 400, LED éteinte, relais au repos.',
          'Dans le noir : valeur inférieure à 250, le relais clique et la LED bleue s\'allume.',
          'Entre les deux seuils, l\'état ne change pas : pas de clignotement.',
        ],
        tip: 'Pour adapter les seuils à ta pièce : note la valeur affichée dans le noir (par exemple 120) et en pleine lumière (par exemple 700), puis place SEUIL_SOMBRE et SEUIL_JOUR entre les deux.',
        troubles: [
          {
            q: 'La veilleuse s\'allume en plein jour',
            a: 'Les seuils sont trop hauts pour ta pièce. Regarde la valeur affichée et baisse SEUIL_SOMBRE et SEUIL_JOUR en conséquence.',
          },
          {
            q: 'La veilleuse ne s\'allume jamais dans le noir',
            a: 'Vérifie la valeur lue quand tu caches la LDR. Si elle reste haute, le montage du diviseur est à revoir (LDR et 10 kΩ doivent se partager entre 5 V et GND).',
          },
          {
            q: 'Le relais s\'active à l\'envers',
            a: 'Certains modules relais sont à déclenchement bas (LOW). Remplace digitalWrite(RELAIS, HIGH) par LOW et inversement dans le code.',
          },
        ],
      },
    ],
  },

  'thermo-appoint': {
    utility:
      "Pour surveiller la température d'une chambre, d'un bureau ou d'une cave : le DHT11 mesure et l'afficheur donne le degré au dixième, avec une LED bleue quand il fait frais et rouge quand il fait chaud.",
    learn: [
      'Lire un capteur numérique DHT11 (température et humidité)',
      'Piloter un afficheur 7 segments avec le 74HC595 (3 broches)',
      'Envoyer des données en série avec shiftOut()',
      'Afficher un nombre avec une décimale (dizaines, unités, dixième)',
    ],
    intro:
      "Le DHT11 mesure la température et l'affiche en direct sur l'afficheur 4 chiffres, avec une décimale. Une LED bleue indique qu'il fait frais, une LED rouge qu'il fait chaud. Le circuit 74HC595 du kit pilote les 7 segments avec seulement 3 broches de l'Arduino.",
    libraries: [
      { name: 'DHT sensor library', by: 'Adafruit', builtin: false },
      { name: 'Adafruit Unified Sensor', by: 'Adafruit · dépendance', builtin: false },
    ],
    code: `/*
  PinPilot — Thermomètre d'appoint
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, DHT11 (DATA sur D2), afficheur 4 chiffres
             piloté par un 74HC595, LED bleue (D3), LED rouge (D4),
             8 résistances 220 Ω pour les segments + 2 pour les LED
  Bibliothèques : DHT sensor library (Adafruit)
                  Adafruit Unified Sensor (Adafruit)

  Fonctionnement :
  - Le DHT11 mesure la température toutes les 2 secondes.
  - L'afficheur montre la température avec une décimale (ex. 23.4).
  - LED bleue : moins de 20 °C (frais).
  - LED rouge : plus de 27 °C (chaud).
  - Entre 20 et 27 °C : les deux LED sont éteintes (confort).
*/

#include <DHT.h>

// ---------- Broches ----------
const int DHT_PIN = 2;
const int LED_BLEUE = 3;
const int LED_ROUGE = 4;
const int DIGITS[4] = {5, 6, 7, 11}; // D1, D2, D3, D4 de l'afficheur
const int DATA_595 = 8;   // DS, broche 14 du 74HC595
const int LATCH_595 = 9;  // ST_CP, broche 12 du 74HC595
const int CLOCK_595 = 10; // SH_CP, broche 11 du 74HC595

DHT dht(DHT_PIN, DHT11);

// ---------- Chiffres 0-9 : bits A B C D E F G (bit 0 = A) ----------
const byte CHIFFRES[10] = {
  0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F
};
const byte POINT = 0x80; // segment DP (point décimal)
const byte VIDE = 0x00;

byte affichage[4] = {VIDE, VIDE, VIDE, VIDE}; // masque de chaque chiffre
float temperature = NAN;
unsigned long derniereMesure = 0;
unsigned long dernierChiffre = 0;
int chiffreCourant = 0;

void envoyerAfficheur() {
  // Éteint tous les chiffres, puis allume le chiffre courant.
  for (int i = 0; i < 4; i++) digitalWrite(DIGITS[i], HIGH);
  digitalWrite(LATCH_595, LOW);
  shiftOut(DATA_595, CLOCK_595, MSBFIRST, affichage[chiffreCourant]);
  digitalWrite(LATCH_595, HIGH);
  digitalWrite(DIGITS[chiffreCourant], LOW); // cathode commune : LOW = allumé
  chiffreCourant = (chiffreCourant + 1) % 4;
}

void afficherTemperature(float t) {
  // Convertit en dixièmes de degré : 23.4 -> 234.
  int dixiemes = (int)round(t * 10);
  if (dixiemes < 0) dixiemes = 0;
  if (dixiemes > 999) dixiemes = 999;

  affichage[0] = (dixiemes >= 100) ? CHIFFRES[dixiemes / 100] : VIDE;
  affichage[1] = CHIFFRES[(dixiemes / 10) % 10] | POINT;
  affichage[2] = CHIFFRES[dixiemes % 10];
  affichage[3] = VIDE;
}

void setup() {
  for (int i = 0; i < 4; i++) {
    pinMode(DIGITS[i], OUTPUT);
    digitalWrite(DIGITS[i], HIGH); // tous les chiffres éteints
  }
  pinMode(DATA_595, OUTPUT);
  pinMode(LATCH_595, OUTPUT);
  pinMode(CLOCK_595, OUTPUT);
  pinMode(LED_BLEUE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  dht.begin();
  Serial.begin(9600);
}

void loop() {
  unsigned long maintenant = millis();

  // Rafraîchit l'afficheur en permanence (multiplexage rapide).
  if (maintenant - dernierChiffre >= 2) {
    dernierChiffre = maintenant;
    envoyerAfficheur();
  }

  // Mesure la température toutes les 2 secondes.
  if (maintenant - derniereMesure >= 2000) {
    derniereMesure = maintenant;
    float t = dht.readTemperature();
    if (isnan(t)) {
      Serial.println("Erreur DHT11");
      return;
    }
    temperature = t;
    afficherTemperature(t);
    digitalWrite(LED_BLEUE, t < 20.0 ? HIGH : LOW);
    digitalWrite(LED_ROUGE, t > 27.0 ? HIGH : LOW);
    Serial.print("Temperature : ");
    Serial.println(t);
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste et repérer l\'afficheur',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et −. Prépare l'afficheur 4 chiffres (12 pattes), le circuit 74HC595 (16 pattes, boîtier noir avec une encoche), le DHT11, les LED et les résistances. Vue de face, point décimal en bas, l'afficheur se repère ainsi : rangée du bas, broches 1 à 6 de gauche à droite ; rangée du haut, broches 12 à 7 de gauche à droite. Broche 1 = e, 2 = d, 3 = point décimal, 4 = c, 5 = g, 6 = chiffre 4, 7 = b, 8 = chiffre 3, 9 = chiffre 2, 10 = f, 11 = a, 12 = chiffre 1.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
          { id: 'chip', qty: 1 },
          { id: 'seg4', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as repéré l\'encoche du 74HC595 et la broche 1 de l\'afficheur.',
          'Tu as préparé 8 résistances 220 Ω pour les segments et 2 pour les LED.',
        ],
        tip: 'L\'afficheur est à cathode commune : chaque chiffre s\'allume quand sa broche commune (D1 à D4) est mise à LOW. L\'Arduino n\'allume qu\'un chiffre à la fois, très vite : l\'œil voit les quatre chiffres ensemble.',
        troubles: [
          {
            q: 'Je ne vois pas les numéros des broches de l\'afficheur',
            a: 'Les numéros ne sont pas imprimés sur le boîtier. Compte les broches : 1 à 6 sur la rangée du bas, 7 à 12 sur celle du haut, comme indiqué dans l\'étape.',
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge relie 5V au rail +.',
          'Le fil noir relie GND au rail −.',
          'Les fils sont bien enfoncés.',
        ],
        tip: "Le 74HC595, l'afficheur et le DHT11 seront tous alimentés par ces deux rails.",
        troubles: [
          {
            q: 'Rien ne s\'affiche',
            a: 'Vérifie l\'alimentation de la breadboard et le câble USB.',
          },
        ],
      },
      {
        id: '595-poser',
        title: 'Poser le circuit 74HC595',
        intro:
          "Plante le 74HC595 à cheval sur la gorge centrale, encoche vers le haut. La broche 1 est en haut à gauche, juste à gauche de l'encoche : les broches 1 à 8 descendent sur la gauche, les broches 9 à 16 remontent sur la droite (9 en bas à droite, 16 en haut à droite). Appuie doucement pour ne pas plier les pattes.",
        parts: [{ id: 'chip', qty: 1 }],
        wires: [],
        checks: [
          'Le circuit est à cheval sur la gorge centrale.',
          'L\'encoche est vers le haut et la broche 1 est en haut à gauche.',
          'Les 8 pattes de chaque côté sont bien enfoncées.',
        ],
        tip: 'Repère les broches utiles du 74HC595 : 8 = GND, 10 = MR (remise à zéro), 11 = SH_CP (horloge), 12 = ST_CP (verrou), 13 = OE (sortie), 14 = DS (données), 16 = VCC. Les sorties Q0 à Q7 sont les broches 15, 1, 2, 3, 4, 5, 6 et 7.',
        troubles: [
          {
            q: 'Une patte du circuit est pliée',
            a: 'Redresse-la délicatement avec les doigts ou une pince plate, puis replante le circuit. Ne force pas : une patte cassée rend le circuit inutilisable.',
          },
        ],
      },
      {
        id: '595-cabler',
        title: 'Alimenter et relier le 74HC595 à l\'Arduino',
        intro:
          "Relie VCC (16) et MR (10) au rail +, GND (8) et OE (13) au rail −. Relie ensuite DS (14) à D8, ST_CP (12) à D9 et SH_CP (11) à D10. Vérifie bien chaque numéro de broche : une erreur d'alimentation est la première cause d'afficheur muet.",
        parts: [{ id: 'wires-mm', qty: 7 }],
        wires: [
          { from: '74HC595 · VCC (broche 16)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: '74HC595 · MR (broche 10)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: '74HC595 · GND (broche 8)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: '74HC595 · OE (broche 13)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: '74HC595 · DS (broche 14)', to: 'Arduino · D8', color: 'yellow' },
          { from: '74HC595 · ST_CP (broche 12)', to: 'Arduino · D9', color: 'blue' },
          { from: '74HC595 · SH_CP (broche 11)', to: 'Arduino · D10', color: 'green' },
        ],
        checks: [
          'VCC (16) et MR (10) sont sur le rail +.',
          'GND (8) et OE (13) sont sur le rail −.',
          'DS (14) → D8, ST_CP (12) → D9, SH_CP (11) → D10.',
        ],
        tip: 'MR doit être relié au 5 V et OE à la masse pour que le circuit fonctionne. Sans cela, les sorties restent bloquées ou dans un état indéterminé.',
        troubles: [
          {
            q: 'L\'afficheur reste complètement éteint',
            a: 'Vérifie en priorité VCC (16) et GND (8), puis OE (13) vers le rail − et MR (10) vers le rail +.',
          },
          {
            q: 'Les chiffres sont faux ou aléatoires',
            a: 'Un des trois fils de commande (DS, ST_CP, SH_CP) est mal branché. Vérifie D8, D9 et D10.',
          },
        ],
      },
      {
        id: 'afficheur-poser',
        title: 'Poser l\'afficheur 4 chiffres',
        intro:
          "Plante l'afficheur à cheval sur la gorge centrale, face avant vers toi, point décimal en bas. Chacune de ses 12 pattes occupe une colonne différente : les broches 1 à 6 sont sur la rangée du bas (de gauche à droite) et les broches 12 à 7 sur la rangée du haut (de gauche à droite). Laisse de la place pour les résistances sur la breadboard.",
        parts: [{ id: 'seg4', qty: 1 }],
        wires: [],
        checks: [
          'L\'afficheur est à cheval sur la gorge centrale, face avant vers toi.',
          'Tu as repéré la broche 1 (en bas à gauche) et la broche 12 (en haut à gauche).',
          'Aucune patte n\'est pliée ni en contact avec une autre.',
        ],
        tip: 'Pour vérifier l\'orientation : les deux points décimaux sont en bas des chiffres. Si tu retournes l\'afficheur, les chiffres seront illisibles ou des segments manqueront.',
        troubles: [
          {
            q: 'Des segments manquent sur un chiffre',
            a: 'Une des 8 liaisons de segment (A à G ou DP) est mal branchée, ou une résistance est sur la mauvaise colonne.',
          },
        ],
      },
      {
        id: 'segments-1',
        title: 'Relier les segments A à D au 74HC595',
        intro:
          "Chaque sortie du 74HC595 relie une broche de segment de l'afficheur à travers une résistance 220 Ω. Relie Q0 (broche 15) à la broche 11 (segment A), Q1 (1) à la broche 7 (B), Q2 (2) à la broche 4 (C) et Q3 (3) à la broche 2 (D). Sur la breadboard, place une résistance entre la colonne de la sortie du circuit et la colonne de la broche de l'afficheur.",
        parts: [
          { id: 'chip', qty: 1 },
          { id: 'seg4', qty: 1 },
          { id: 'resistor', qty: 4 },
        ],
        wires: [
          { from: '74HC595 · Q0 (broche 15)', to: 'Afficheur · broche 11 (segment A) via 220 Ω', color: 'yellow' },
          { from: '74HC595 · Q1 (broche 1)', to: 'Afficheur · broche 7 (segment B) via 220 Ω', color: 'green' },
          { from: '74HC595 · Q2 (broche 2)', to: 'Afficheur · broche 4 (segment C) via 220 Ω', color: 'blue' },
          { from: '74HC595 · Q3 (broche 3)', to: 'Afficheur · broche 2 (segment D) via 220 Ω', color: 'orange' },
        ],
        checks: [
          'Q0 → 220 Ω → broche 11 (A), Q1 → 220 Ω → broche 7 (B).',
          'Q2 → 220 Ω → broche 4 (C), Q3 → 220 Ω → broche 2 (D).',
          'Chaque liaison a sa propre résistance 220 Ω.',
        ],
        tip: 'Prends le temps de compter les pattes du 74HC595 : la broche 1 est en bas à droite quand l\'encoche est en haut. Q0 est la broche 15 (en bas à gauche).',
        troubles: [
          {
            q: 'Le chiffre 1 s\'affiche mais pas le 8',
            a: 'Le segment G (Q6, broche 6) ou F (Q5, broche 5) est mal relié. Vérifie les liaisons de l\'étape suivante.',
          },
        ],
      },
      {
        id: 'segments-2',
        title: 'Relier les segments E, F, G et le point décimal',
        intro:
          "Termine les segments : Q4 (broche 4) à la broche 1 (segment E), Q5 (5) à la broche 10 (F), Q6 (6) à la broche 5 (G) et Q7 (7) à la broche 3 (point décimal). Chaque liaison passe encore par une résistance 220 Ω.",
        parts: [
          { id: 'chip', qty: 1 },
          { id: 'seg4', qty: 1 },
          { id: 'resistor', qty: 4 },
        ],
        wires: [
          { from: '74HC595 · Q4 (broche 4)', to: 'Afficheur · broche 1 (segment E) via 220 Ω', color: 'yellow' },
          { from: '74HC595 · Q5 (broche 5)', to: 'Afficheur · broche 10 (segment F) via 220 Ω', color: 'green' },
          { from: '74HC595 · Q6 (broche 6)', to: 'Afficheur · broche 5 (segment G) via 220 Ω', color: 'blue' },
          { from: '74HC595 · Q7 (broche 7)', to: 'Afficheur · broche 3 (point décimal) via 220 Ω', color: 'orange' },
        ],
        checks: [
          'Q4 → 220 Ω → broche 1 (E), Q5 → 220 Ω → broche 10 (F).',
          'Q6 → 220 Ω → broche 5 (G), Q7 → 220 Ω → broche 3 (DP).',
          'Les 8 segments et le point décimal ont chacun leur résistance 220 Ω.',
        ],
        tip: 'Le point décimal (DP) sert ici à afficher « 23.4 » : c\'est le bit Q7 du masque envoyé par le code.',
        troubles: [
          {
            q: 'Le 8 s\'affiche sans son segment central',
            a: 'Le segment G est la broche 5 de l\'afficheur, reliée à Q6 (broche 6) par sa résistance. Vérifie cette liaison.',
          },
        ],
      },
      {
        id: 'chiffres',
        title: 'Relier les cathodes des chiffres à D5, D6, D7 et D11',
        intro:
          "Les quatre broches communes des chiffres choisissent le chiffre actif. Relie la broche 12 (chiffre 1) à D5, la broche 9 (chiffre 2) à D6, la broche 8 (chiffre 3) à D7 et la broche 6 (chiffre 4) à D11. Ce sont des liaisons directes, sans résistance : le courant des segments est déjà limité par les résistances de l'étape précédente.",
        parts: [{ id: 'wires-mm', qty: 4 }],
        wires: [
          { from: 'Afficheur · broche 12 (chiffre 1)', to: 'Arduino · D5', color: 'orange' },
          { from: 'Afficheur · broche 9 (chiffre 2)', to: 'Arduino · D6', color: 'yellow' },
          { from: 'Afficheur · broche 8 (chiffre 3)', to: 'Arduino · D7', color: 'green' },
          { from: 'Afficheur · broche 6 (chiffre 4)', to: 'Arduino · D11', color: 'blue' },
        ],
        checks: [
          'Broche 12 → D5, broche 9 → D6.',
          'Broche 8 → D7, broche 6 → D11.',
          'Les quatre cathodes sont reliées directement, sans résistance.',
        ],
        tip: 'Dans le code, DIGITS[4] = {5, 6, 7, 11} correspond exactement à ces quatre fils, du chiffre de gauche (D1) au chiffre de droite (D4).',
        troubles: [
          {
            q: 'Un chiffre ne s\'allume jamais',
            a: 'Sa broche commune (12, 9, 8 ou 6) est mal reliée à D5, D6, D7 ou D11. Suis le tableau de câblage.',
          },
          {
            q: 'Les chiffres sont inversés de gauche à droite',
            a: 'Tu as relié les broches 12, 9, 8, 6 dans le désordre. Le chiffre 1 (D1) est à gauche et se câble sur D5, le chiffre 4 (D4) est à droite et se câble sur D11.',
          },
        ],
      },
      {
        id: 'dht',
        title: 'Poser et câbler le DHT11',
        intro:
          "Plante le DHT11 sur la breadboard, le boîtier bleu vers le haut. Relie VCC au rail +, DATA à D2 et GND au rail −. Le module du kit contient déjà la résistance de tirage nécessaire sur la ligne DATA.",
        parts: [{ id: 'dht', qty: 1 }],
        wires: [
          { from: 'DHT11 · VCC (+)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'DHT11 · DATA (S)', to: 'Arduino · D2', color: 'yellow' },
          { from: 'DHT11 · GND (−)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'VCC arrive au rail + et GND au rail −.',
          'DATA arrive sur D2.',
          'Le capteur n\'est pas collé à l\'Arduino ni au câble USB (il chauffe).',
        ],
        tip: 'Le DHT11 a besoin d\'une à deux secondes entre deux mesures : c\'est pour cela que le code lit la température toutes les 2 secondes.',
        troubles: [
          {
            q: 'Le moniteur série affiche « Erreur DHT11 »',
            a: 'Vérifie DATA sur D2, VCC sur le rail + et GND sur le rail −. Attends 2 secondes après le branchement.',
          },
          {
            q: 'La température affichée est trop élevée',
            a: 'Le DHT11 est peut-être près du régulateur de l\'Arduino ou du câble USB. Éloigne-le ou laisse la breadboard à l\'air libre.',
          },
        ],
      },
      {
        id: 'leds',
        title: 'Poser et câbler les LED bleue et rouge',
        intro:
          "Plante la LED bleue et la LED rouge sur la breadboard, chacune avec sa résistance 220 Ω. La LED bleue est pilotée par D3 (il fait frais), la LED rouge par D4 (il fait chaud). Les deux cathodes arrivent sur le rail −.",
        parts: [
          { id: 'led-blue', qty: 1 },
          { id: 'led-red', qty: 1 },
          { id: 'resistor', qty: 2 },
        ],
        wires: [
          { from: 'Arduino · D3', to: 'Résistance 220 Ω (LED bleue) · patte libre', color: 'blue' },
          { from: 'Résistance 220 Ω (LED bleue) · autre patte', to: 'LED bleue · anode (patte longue)', color: 'red' },
          { from: 'LED bleue · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D4', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'D3 → 220 Ω → LED bleue ; D4 → 220 Ω → LED rouge.',
          'Les deux cathodes arrivent sur le rail −.',
          'Les LED ne sont pas plantées dans les mêmes colonnes que les autres composants.',
        ],
        tip: 'Les seuils sont dans le code : moins de 20 °C = LED bleue, plus de 27 °C = LED rouge. Entre les deux, les LED restent éteintes.',
        troubles: [
          {
            q: 'Les LED ne s\'allument jamais',
            a: 'Vérifie leur sens (anode vers la résistance, cathode vers le rail −) et les fils D3 et D4.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Installer la bibliothèque DHT et téléverser le code',
        intro:
          "Le code utilise la bibliothèque « DHT sensor library » d'Adafruit et sa dépendance « Adafruit Unified Sensor ». Dans l'IDE Arduino : Croquis → Inclure une bibliothèque → Gérer les bibliothèques, cherche « DHT sensor library », clique sur Installer (accepte la dépendance), puis téléverse le programme sur l'Arduino Uno.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          '« DHT sensor library » et « Adafruit Unified Sensor » sont installées.',
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le code compile et le téléversement se termine correctement.',
        ],
        tip: 'N\'oublie pas la dépendance Adafruit Unified Sensor : sans elle, la compilation s\'arrête sur une erreur.',
        troubles: [
          {
            q: 'Erreur « DHT.h: No such file or directory »',
            a: 'La bibliothèque DHT n\'est pas installée. Installe « DHT sensor library » d\'Adafruit et sa dépendance Adafruit Unified Sensor, puis relance le téléversement.',
          },
          {
            q: 'Le téléversement échoue',
            a: 'Ferme le moniteur série, vérifie le câble USB et le port sélectionné.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester le thermomètre',
        intro:
          "Débranche puis rebranche l'USB pour redémarrer. L'afficheur montre la température avec une décimale (par exemple « 22.5 ») et se met à jour toutes les 2 secondes. Souffle doucement sur le DHT11 ou tiens-le dans ta main pour voir la valeur monter ; passe-le à l'air frais ou dans le réfrigérateur pour la voir baisser.",
        parts: [
          { id: 'dht', qty: 1 },
          { id: 'seg4', qty: 1 },
          { id: 'chip', qty: 1 },
          { id: 'led-blue', qty: 1 },
          { id: 'led-red', qty: 1 },
        ],
        wires: [],
        checks: [
          'Les quatre chiffres sont nets et la température est lisible (par exemple 22.5).',
          'La valeur se met à jour toutes les 2 secondes environ.',
          'En dessous de 20 °C, la LED bleue s\'allume ; au-dessus de 27 °C, la LED rouge s\'allume.',
        ],
        tip: 'Pour tester sans attendre une canicule : change les seuils 20.0 et 27.0 dans le code (par exemple 15.0 et 25.0) pour voir les LED réagir.',
        troubles: [
          {
            q: 'L\'afficheur montre « 0.0 » ou ne change jamais',
            a: 'Le DHT11 n\'est peut-être pas lu correctement : vérifie DATA sur D2 et l\'alimentation. Ouvre le moniteur série pour voir si « Erreur DHT11 » s\'affiche.',
          },
          {
            q: 'Les chiffres clignotent ou affichent des segments en trop',
            a: 'Vérifie les 8 liaisons de segments et les 4 cathodes. Une résistance manquante ou une broche inversée provoque des segments fantômes.',
          },
          {
            q: 'La température est fausse de plusieurs degrés',
            a: 'Le DHT11 est précis à ±2 °C. Éloigne-le de l\'Arduino et du câble USB, et compare avec un autre thermomètre après 2 minutes de stabilisation.',
          },
        ],
      },
    ],
  },

  'lampe-rgb': {
    utility:
      "Pour créer une ambiance colorée sans se lever : la télécommande infrarouge change la couleur de la LED RVB, du rouge au blanc en passant par un fondu arc-en-ciel. Parfaite pour une vitrine, une chambre ou une soirée.",
    learn: [
      'Décoder un signal infrarouge NEC avec pulseIn()',
      'Mélanger les couleurs d’une LED RVB (rouge, vert, bleu)',
      'Moduler la luminosité avec analogWrite() (PWM)',
      'Comparer un code reçu aux touches de la télécommande',
    ],
    intro:
      "La télécommande infrarouge du kit change la couleur de la LED RVB : rouge, vert, bleu, blanc ou un fondu arc-en-ciel. Le récepteur infrarouge se branche sur une seule broche de données et le code décode lui-même les signaux sans bibliothèque à installer.",
    libraries: [],
    code: `/*
  PinPilot — Lampe d'ambiance télécommandée
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, récepteur infrarouge (OUT sur D2),
             LED RVB (R sur D9, V sur D10, B sur D11), 3 résistances 220 Ω
  Aucune bibliothèque à installer : le code décode lui-même le signal
  infrarouge NEC de la télécommande du kit.

  Fonctionnement :
  - Chaque appui sur une touche de la télécommande change de mode :
      rouge -> vert -> bleu -> blanc -> arc-en-ciel -> éteint -> rouge...
  - Un maintien de touche ne fait pas défiler les modes : les trames
    de répétition sont ignorées.
  - La LED RVB du kit est à cathode commune : la patte la plus longue
    va au rail − (GND).
*/

// ---------- Broches ----------
const int IR_PIN = 2;
const int LED_R = 9;  // sortie PWM
const int LED_V = 10; // sortie PWM
const int LED_B = 11; // sortie PWM

// Modes : 0 = éteint, 1 = rouge, 2 = vert, 3 = bleu, 4 = blanc, 5 = arc-en-ciel
int mode = 1;

void appliquerCouleur(int r, int v, int b) {
  analogWrite(LED_R, r);
  analogWrite(LED_V, v);
  analogWrite(LED_B, b);
}

// Décode une trame NEC complète (32 bits). Retourne 0 si rien de valide.
unsigned long lireTrameNec() {
  // Début de trame : 9 ms de niveau BAS puis 4,5 ms de niveau HAUT.
  if (pulseIn(IR_PIN, LOW, 25000) < 8000) return 0;
  if (pulseIn(IR_PIN, HIGH, 10000) < 3500) return 0; // répétition ou bruit

  unsigned long trame = 0;
  for (int i = 0; i < 32; i++) {
    if (pulseIn(IR_PIN, LOW, 5000) > 1500) return 0; // marque trop longue
    unsigned long espace = pulseIn(IR_PIN, HIGH, 5000);
    trame <<= 1;
    if (espace > 1000) trame |= 1UL; // 1 = espace long (1,69 ms)
  }

  // Vérifie le complément d'adresse et le complément de commande.
  unsigned int adresse = (trame >> 16) & 0xFFFF;
  unsigned int commande = trame & 0xFFFF;
  if (((adresse ^ (adresse >> 8)) & 0xFF) != 0xFF) return 0;
  if (((commande ^ (commande >> 8)) & 0xFF) != 0xFF) return 0;
  return trame;
}

void appliquerMode() {
  if (mode == 0) appliquerCouleur(0, 0, 0);
  else if (mode == 1) appliquerCouleur(255, 0, 0);
  else if (mode == 2) appliquerCouleur(0, 255, 0);
  else if (mode == 3) appliquerCouleur(0, 0, 255);
  else if (mode == 4) appliquerCouleur(255, 255, 255);
  // mode 5 : l'animation arc-en-ciel s'occupe de la couleur dans loop()
}

void setup() {
  pinMode(IR_PIN, INPUT);
  pinMode(LED_R, OUTPUT);
  pinMode(LED_V, OUTPUT);
  pinMode(LED_B, OUTPUT);
  Serial.begin(9600);
  appliquerMode(); // rouge au démarrage
}

void loop() {
  // Mode arc-en-ciel : la teinte tourne en douceur (mise à jour toutes les 20 ms).
  if (mode == 5) {
    static unsigned long dernierArc = 0;
    if (millis() - dernierArc >= 20) {
      dernierArc = millis();
      float angle = millis() / 15.0;
      int r = sin(angle) * 127.5 + 127.5;
      int v = sin(angle + 2.094) * 127.5 + 127.5; // décalage de 120°
      int b = sin(angle + 4.188) * 127.5 + 127.5; // décalage de 240°
      appliquerCouleur(r, v, b);
    }
  }

  unsigned long trame = lireTrameNec();
  if (trame != 0) {
    mode = (mode + 1) % 6; // passe au mode suivant
    appliquerMode();
    Serial.print("Trame NEC : 0x");
    Serial.println(trame, HEX);
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et −. Le récepteur infrarouge est le petit module avec un dôme noir et 3 broches (OUT, GND, VCC) ; la LED RVB a 4 pattes : la plus longue est la cathode commune, les trois autres sont rouge (R), vert (G) et bleu (B).",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
          { id: 'ir', qty: 1 },
          { id: 'led-rgb', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as repéré OUT, GND et VCC sur le récepteur infrarouge.',
          'Tu as repéré la patte la plus longue (cathode commune) de la LED RVB.',
        ],
        tip: 'Sur la LED RVB du kit (cathode commune), les pattes R, V et B s\'allument avec une tension positive par rapport à la patte commune. La patte commune va au rail −.',
        troubles: [
          {
            q: 'Je ne sais pas quelle patte est R, V ou B',
            a: 'Présente la LED avec la patte la plus longue vers le bas : les trois autres pattes sont alignées. Sur le modèle du kit, la patte la plus proche de la cathode commune est souvent la bleue, puis la verte, puis la rouge (ou l\'inverse selon les séries). En cas de doute, teste chaque couleur avec une pile 3 V et une résistance 220 Ω avant de câbler.',
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge relie 5V au rail +.',
          'Le fil noir relie GND au rail −.',
          'Les fils sont bien enfoncés.',
        ],
        tip: 'Le récepteur infrarouge est alimenté en 5 V par le rail + et le rail −.',
        troubles: [
          {
            q: 'Le récepteur infrarouge ne réagit pas',
            a: 'Vérifie son alimentation : VCC sur le rail + et GND sur le rail −.',
          },
        ],
      },
      {
        id: 'ir',
        title: 'Poser et câbler le récepteur infrarouge',
        intro:
          "Plante le récepteur infrarouge sur la breadboard, le dôme tourné vers toi. Relie VCC au rail +, GND au rail − et OUT à D2. Le dôme doit rester dégagé pour voir la télécommande.",
        parts: [{ id: 'ir', qty: 1 }],
        wires: [
          { from: 'Récepteur IR · VCC', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Récepteur IR · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Récepteur IR · OUT', to: 'Arduino · D2', color: 'yellow' },
        ],
        checks: [
          'VCC arrive au rail + et GND au rail −.',
          'OUT arrive sur D2.',
          'Le dôme du récepteur est orienté vers l\'extérieur, sans obstacle devant.',
        ],
        tip: 'Le récepteur infrarouge décode la porteuse 38 kHz de la télécommande et sort un signal numérique : au repos OUT est à HIGH, et les impulsions le font passer à LOW.',
        troubles: [
          {
            q: 'Rien ne se passe quand j\'appuie sur la télécommande',
            a: 'Vérifie OUT sur D2, l\'alimentation VCC/GND et approche la télécommande à moins de 50 cm du dôme, sans obstacle.',
          },
        ],
      },
      {
        id: 'led-rgb',
        title: 'Poser et câbler la LED RVB',
        intro:
          "Plante la LED RVB sur la breadboard de façon à avoir quatre colonnes distinctes (une par patte). Relie chaque patte de couleur à sa broche PWM par une résistance 220 Ω : R (rouge) sur D9, V (vert) sur D10, B (bleu) sur D11. Relie la patte la plus longue (cathode commune) au rail −.",
        parts: [
          { id: 'led-rgb', qty: 1 },
          { id: 'resistor', qty: 3 },
        ],
        wires: [
          { from: 'Arduino · D9 (PWM)', to: 'LED RVB · patte R via 220 Ω', color: 'red' },
          { from: 'Arduino · D10 (PWM)', to: 'LED RVB · patte V via 220 Ω', color: 'green' },
          { from: 'Arduino · D11 (PWM)', to: 'LED RVB · patte B via 220 Ω', color: 'blue' },
          { from: 'LED RVB · cathode commune (patte longue)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'D9 → 220 Ω → patte R, D10 → 220 Ω → patte V, D11 → 220 Ω → patte B.',
          'La patte la plus longue (cathode commune) arrive sur le rail −.',
          'Chaque couleur a sa propre résistance 220 Ω.',
        ],
        tip: 'D9, D10 et D11 sont des broches PWM (marquées ~ sur la carte) : analogWrite() y règle la luminosité de chaque couleur de 0 à 255.',
        troubles: [
          {
            q: 'La LED ne s\'allume pas du tout',
            a: 'Vérifie la patte longue sur le rail − et les trois résistances. Si ta LED RVB est à anode commune (patte longue au +), elle ne réagira pas à ce montage : le kit ELEGOO utilise une cathode commune.',
          },
          {
            q: 'Les couleurs sont inversées (rouge ↔ bleu)',
            a: 'Les pattes R et B sont peut-être permutées : échange les fils D9 et D11 ou les pattes R et B.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le programme dans un nouveau croquis de l'IDE Arduino, choisis la carte Arduino Uno et le port, puis téléverse. Aucune bibliothèque n'est nécessaire : le décodage du signal infrarouge NEC est écrit directement dans le code.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Au démarrage, la LED RVB s\'allume en rouge, quel que soit le mode mémorisé : le code commence toujours au mode rouge.',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester avec la télécommande',
        intro:
          "Pointe la télécommande vers le récepteur et appuie sur une touche : la lampe change de mode à chaque appui. Le moniteur série (9600 bauds) affiche la trame reçue en hexadécimal, ce qui permet de vérifier que le signal arrive bien. Retire la petite languette plastique de la pile de la télécommande si elle ne s'allume pas.",
        parts: [
          { id: 'ir', qty: 1 },
          { id: 'led-rgb', qty: 1 },
        ],
        wires: [],
        checks: [
          'Au démarrage : LED rouge.',
          'Chaque appui sur une touche change de couleur : rouge → vert → bleu → blanc → arc-en-ciel → éteint.',
          'Appuyer sur une autre touche fonctionne aussi : le code accepte n\'importe quelle touche de la télécommande.',
          'Maintenir la touche enfoncée ne fait pas défiler les modes.',
        ],
        tip: 'Pour changer l\'ordre des modes ou ajouter une couleur, modifie la fonction appliquerMode() et la liste des modes dans loop(). Pour afficher le code de chaque touche, garde le moniteur série ouvert.',
        troubles: [
          {
            q: 'La LED change de couleur toute seule',
            a: 'Des lumières infrarouges ou le soleil peuvent déclencher le récepteur. Éloigne-le des sources de lumière vive et des néons.',
          },
          {
            q: 'Le moniteur série n\'affiche rien quand j\'appuie',
            a: 'Vérifie que la télécommande a une pile (pense à retirer la languette de protection) et pointe-la bien vers le dôme du récepteur.',
          },
          {
            q: 'La lampe reste en rouge et le moniteur affiche des trames',
            a: 'Une trame est reçue mais le mode ne change pas ? Vérifie que tu as bien téléversé le code complet et que le moniteur est réglé sur 9600 bauds.',
          },
        ],
      },
    ],
  },
}
