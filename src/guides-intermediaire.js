// Guides pas à pas des projets « intermédiaires » :
// afficheur 4 chiffres + 74HC595, relais + moteur, écran LCD + joystick.

export const guidesIntermediaire = {
  compteur: {
    utility:
      "Pour compter les visiteurs d'une boutique, d'un atelier ou d'une salle de classe : chaque passage devant le capteur ajoute 1 sur l'afficheur, et le bouton remet le total à zéro.",
    learn: [
      'Détecter un passage avec le HC-SR04 (mesure de distance)',
      'Piloter un afficheur 4 chiffres avec le 74HC595',
      'Afficher un nombre sur 4 digits et gérer les zéros',
      'Utiliser un bouton de remise à zéro (INPUT_PULLUP)',
    ],
    intro:
      "Le HC-SR04 détecte chaque personne qui passe devant et incrémente un compteur affiché sur 4 chiffres. Un bouton remet le total à zéro. Pratique pour une boutique, un atelier ou une salle de classe, et bon exercice pour combiner capteur, afficheur et bouton.",
    libraries: [],
    code: `/*
  PinPilot — Compteur de passages
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, HC-SR04 (TRIG D3, ECHO D4), bouton (D2),
             buzzer actif (D12), afficheur 4 chiffres + 74HC595
             (DS D8, ST_CP D9, SH_CP D10, chiffres D5 D6 D7 D11),
             8 résistances 220 Ω pour les segments
  Aucune bibliothèque à installer.

  Fonctionnement :
  - Le HC-SR04 mesure la distance en continu.
  - Quand quelqu'un passe à moins de 100 cm (2 mesures de suite),
    le compteur augmente de 1 et le buzzer fait un petit bip.
  - Il faut ensuite s'éloigner à plus de 130 cm pour que le passage
    suivant soit compté (hystérésis anti-rebond).
  - Un appui sur le bouton remet le compteur à zéro.
  - L'afficheur montre le total de 0 à 9999.
*/

// ---------- Broches ----------
const int BOUTON = 2;
const int TRIG = 3;
const int ECHO = 4;
const int DIGITS[4] = {5, 6, 7, 11}; // D1, D2, D3, D4 de l'afficheur
const int DATA_595 = 8;   // DS, broche 14 du 74HC595
const int LATCH_595 = 9;  // ST_CP, broche 12
const int CLOCK_595 = 10; // SH_CP, broche 11
const int BUZZER = 12;

// ---------- Réglages ----------
const int DISTANCE_PRESENT = 100; // cm : détection d'une personne
const int DISTANCE_ABSENT = 130;  // cm : retour au calme
const unsigned long DUREE_BIP = 70; // ms

// ---------- Chiffres 0-9 : bits A B C D E F G (bit 0 = A) ----------
const byte CHIFFRES[10] = {
  0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F
};
const byte VIDE = 0x00;

int compteur = 0;
bool present = false;
int mesuresPresent = 0;
int mesuresAbsent = 0;
bool boutonPrecedent = HIGH;
unsigned long dernierChangementBouton = 0;
unsigned long dernierChiffre = 0;
unsigned long derniereMesure = 0;
unsigned long finBip = 0;
int chiffreCourant = 0;
byte affichage[4] = {VIDE, VIDE, VIDE, VIDE};

float mesurerDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long duree = pulseIn(ECHO, HIGH, 25000);
  if (duree == 0) return 0; // pas d'écho
  return duree * 0.034 / 2;
}

void preparerAffichage() {
  // Affiche le compteur sans zéros inutiles (0 s'affiche « 0 »).
  int valeur = compteur;
  affichage[3] = CHIFFRES[valeur % 10];
  affichage[2] = (valeur >= 10) ? CHIFFRES[(valeur / 10) % 10] : VIDE;
  affichage[1] = (valeur >= 100) ? CHIFFRES[(valeur / 100) % 10] : VIDE;
  affichage[0] = (valeur >= 1000) ? CHIFFRES[(valeur / 1000) % 10] : VIDE;
}

void envoyerAfficheur() {
  for (int i = 0; i < 4; i++) digitalWrite(DIGITS[i], HIGH);
  digitalWrite(LATCH_595, LOW);
  shiftOut(DATA_595, CLOCK_595, MSBFIRST, affichage[chiffreCourant]);
  digitalWrite(LATCH_595, HIGH);
  digitalWrite(DIGITS[chiffreCourant], LOW); // cathode commune : LOW = allumé
  chiffreCourant = (chiffreCourant + 1) % 4;
}

void setup() {
  pinMode(BOUTON, INPUT_PULLUP);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(BUZZER, LOW);
  for (int i = 0; i < 4; i++) {
    pinMode(DIGITS[i], OUTPUT);
    digitalWrite(DIGITS[i], HIGH);
  }
  pinMode(DATA_595, OUTPUT);
  pinMode(LATCH_595, OUTPUT);
  pinMode(CLOCK_595, OUTPUT);
  preparerAffichage();
}

void loop() {
  unsigned long maintenant = millis();

  // Affichage multiplexé : un chiffre toutes les 2 ms.
  if (maintenant - dernierChiffre >= 2) {
    dernierChiffre = maintenant;
    envoyerAfficheur();
  }

  // Fin du bip du buzzer.
  if (maintenant >= finBip) digitalWrite(BUZZER, LOW);

  // Bouton de remise à zéro.
  bool bouton = digitalRead(BOUTON);
  if (bouton != boutonPrecedent && maintenant - dernierChangementBouton > 30) {
    dernierChangementBouton = maintenant;
    boutonPrecedent = bouton;
    if (bouton == LOW) {
      compteur = 0;
      preparerAffichage();
    }
  }

  // Mesure de distance toutes les 80 ms.
  if (maintenant - derniereMesure >= 80) {
    derniereMesure = maintenant;
    float distance = mesurerDistance();

    if (distance > 0 && distance < DISTANCE_PRESENT) {
      mesuresPresent++;
      mesuresAbsent = 0;
    } else if (distance > DISTANCE_ABSENT) {
      mesuresAbsent++;
      mesuresPresent = 0;
    }

    if (!present && mesuresPresent >= 2) {
      present = true;
      if (compteur < 9999) compteur++;
      preparerAffichage();
      digitalWrite(BUZZER, HIGH);
      finBip = maintenant + DUREE_BIP;
    } else if (present && mesuresAbsent >= 2) {
      present = false;
    }
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste et repérer l\'afficheur',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et −. Prépare l'afficheur 4 chiffres, le circuit 74HC595, le HC-SR04, le bouton et le buzzer actif. Vue de face, point décimal en bas, l'afficheur se repère ainsi : rangée du bas, broches 1 à 6 de gauche à droite ; rangée du haut, broches 12 à 7 de gauche à droite. Broche 1 = e, 2 = d, 3 = point décimal, 4 = c, 5 = g, 6 = chiffre 4, 7 = b, 8 = chiffre 3, 9 = chiffre 2, 10 = f, 11 = a, 12 = chiffre 1.",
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
          'Tu as préparé 8 résistances 220 Ω pour les segments.',
        ],
        tip: 'L\'afficheur est à cathode commune : un chiffre s\'allume quand sa broche commune (D1 à D4) est mise à LOW. Le code allume un chiffre à la fois, très vite : l\'œil voit les quatre chiffres ensemble.',
        troubles: [
          {
            q: 'Je ne vois pas les numéros des broches de l\'afficheur',
            a: 'Compte les broches : 1 à 6 sur la rangée du bas, 7 à 12 sur celle du haut, comme indiqué dans l\'étape.',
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
        tip: 'Le HC-SR04, le 74HC595 et l\'afficheur seront tous alimentés par ces deux rails.',
        troubles: [
          {
            q: 'Rien ne s\'allume',
            a: 'Vérifie l\'alimentation de la breadboard et le câble USB.',
          },
        ],
      },
      {
        id: '595-poser',
        title: 'Poser le circuit 74HC595',
        intro:
          "Plante le 74HC595 à cheval sur la gorge centrale, encoche vers le haut. La broche 1 est en haut à gauche, juste à gauche de l'encoche : les broches 1 à 8 descendent sur la gauche, les broches 9 à 16 remontent sur la droite (9 en bas à droite, 16 en haut à droite).",
        parts: [{ id: 'chip', qty: 1 }],
        wires: [],
        checks: [
          'Le circuit est à cheval sur la gorge centrale.',
          'L\'encoche est vers le haut et la broche 1 est en haut à gauche.',
          'Les 8 pattes de chaque côté sont bien enfoncées.',
        ],
        tip: 'Repère les broches utiles : 8 = GND, 10 = MR, 11 = SH_CP (horloge), 12 = ST_CP (verrou), 13 = OE, 14 = DS (données), 16 = VCC. Les sorties Q0 à Q7 sont les broches 15, 1, 2, 3, 4, 5, 6 et 7.',
        troubles: [
          {
            q: 'Une patte du circuit est pliée',
            a: 'Redresse-la délicatement avec une pince plate, puis replante le circuit. Ne force pas : une patte cassée rend le circuit inutilisable.',
          },
        ],
      },
      {
        id: '595-cabler',
        title: 'Alimenter et relier le 74HC595 à l\'Arduino',
        intro:
          "Relie VCC (16) et MR (10) au rail +, GND (8) et OE (13) au rail −. Relie ensuite DS (14) à D8, ST_CP (12) à D9 et SH_CP (11) à D10.",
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
        tip: 'MR doit être relié au 5 V et OE à la masse pour que le circuit fonctionne. Sans cela, l\'afficheur reste éteint.',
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
          "Plante l'afficheur à cheval sur la gorge centrale, face avant vers toi, point décimal en bas. Chacune de ses 12 pattes occupe une colonne différente : les broches 1 à 6 sont sur la rangée du bas (de gauche à droite) et les broches 12 à 7 sur la rangée du haut (de gauche à droite). Laisse de la place pour les résistances.",
        parts: [{ id: 'seg4', qty: 1 }],
        wires: [],
        checks: [
          'L\'afficheur est à cheval sur la gorge centrale, face avant vers toi.',
          'Tu as repéré la broche 1 (en bas à gauche) et la broche 12 (en haut à gauche).',
          'Aucune patte n\'est pliée ni en contact avec une autre.',
        ],
        tip: 'Pour vérifier l\'orientation : les points décimaux sont en bas des chiffres. Si tu retournes l\'afficheur, des segments manqueront ou les chiffres seront illisibles.',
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
        tip: 'Q0 est la broche 15 du 74HC595 (en bas à gauche), Q1 la broche 1 (en bas à droite). Prends le temps de compter les pattes.',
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
          "Termine les segments : Q4 (broche 4) à la broche 1 (segment E), Q5 (5) à la broche 10 (F), Q6 (6) à la broche 5 (G) et Q7 (7) à la broche 3 (point décimal). Chaque liaison passe par une résistance 220 Ω.",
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
        tip: 'Le point décimal n\'est pas utilisé par le compteur, mais il faut quand même le relier pour que le masque binaire du code reste cohérent.',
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
          "Les quatre broches communes des chiffres choisissent le chiffre actif. Relie la broche 12 (chiffre 1) à D5, la broche 9 (chiffre 2) à D6, la broche 8 (chiffre 3) à D7 et la broche 6 (chiffre 4) à D11. Ce sont des liaisons directes, sans résistance.",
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
        tip: 'Dans le code, DIGITS[4] = {5, 6, 7, 11} correspond à ces quatre fils, du chiffre de gauche (D1) au chiffre de droite (D4).',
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
        id: 'hcsr',
        title: 'Poser et câbler le HC-SR04',
        intro:
          "Plante le module HC-SR04 sur la breadboard, les deux « yeux » tournés vers le passage à surveiller. Relie VCC au rail +, GND au rail −, TRIG à D3 et ECHO à D4.",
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
          'Les transducteurs sont dégagés, sans fil devant.',
        ],
        tip: 'Place le capteur à hauteur de passage (environ 1 m) et orienté perpendiculairement au passage : chaque personne qui passe à moins de 100 cm déclenche un comptage.',
        troubles: [
          {
            q: 'Le compteur ne bouge jamais',
            a: 'Vérifie TRIG (D3), ECHO (D4) et l\'alimentation. Passe ta main à 30–50 cm devant le capteur et regarde si le compteur réagit.',
          },
          {
            q: 'Le compteur augmente de plusieurs unités pour une seule personne',
            a: 'La personne s\'est éloignée puis rapprochée au-dessus du seuil de 130 cm. Baisse DISTANCE_PRESENT et DISTANCE_ABSENT, ou place le capteur pour que la personne sorte franchement de la zone.',
          },
        ],
      },
      {
        id: 'bouton-buzzer',
        title: 'Poser le bouton de remise à zéro et le buzzer',
        intro:
          "Plante le bouton à cheval sur la gorge centrale : une patte sur D2, l'autre en diagonale sur le rail −. Plante le buzzer actif : sa patte + (la plus longue) sur D12, sa patte − sur le rail −.",
        parts: [
          { id: 'button', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
        ],
        wires: [
          { from: 'Bouton · patte 1', to: 'Arduino · D2', color: 'green' },
          { from: 'Bouton · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Buzzer actif · patte + (longue)', to: 'Arduino · D12', color: 'orange' },
          { from: 'Buzzer actif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le bouton est à cheval sur la gorge centrale, avec deux pattes en diagonale.',
          'D2 est relié au bouton, le rail − à son autre patte.',
          'Le buzzer actif est sur D12 (patte +) et le rail − (patte −).',
        ],
        tip: 'Le bouton est lu en INPUT_PULLUP : au repos D2 lit HIGH, un appui le fait passer à LOW. Le code remet alors le compteur à 0.',
        troubles: [
          {
            q: 'Appuyer sur le bouton ne remet pas le compteur à zéro',
            a: 'Vérifie les deux fils du bouton (D2 et rail −) et qu\'ils sont sur des pattes en diagonale.',
          },
          {
            q: 'Le buzzer grésille sans arrêt',
            a: 'Vérifie la polarité + / − du buzzer et que le fil de commande est sur D12.',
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
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Au démarrage, l\'afficheur montre « 0 » sur le chiffre de droite.',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester le compteur',
        intro:
          "Passe ta main devant le capteur, à 30–50 cm, puis retire-la franchement. À chaque passage, le compteur augmente de 1 et le buzzer fait un petit bip. Appuie sur le bouton : l'afficheur revient à 0.",
        parts: [
          { id: 'hcsr', qty: 1 },
          { id: 'seg4', qty: 1 },
          { id: 'chip', qty: 1 },
          { id: 'button', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'afficheur montre 0 au repos.',
          'Un passage à moins de 100 cm fait passer le compteur à 1 et déclenche un bip.',
          'Un appui sur le bouton remet le compteur à 0.',
        ],
        tip: 'Pour tester plus facilement, passe un livre ou une grande feuille devant le capteur : un objet plat et large renvoie mieux les ultrasons que la main.',
        troubles: [
          {
            q: 'Le compteur s\'incrémente sans arrêt',
            a: 'Un obstacle fixe se trouve à moins de 130 cm du capteur (mur, chaise, bord de bureau) : le capteur reste en état « présent ». Oriente-le vers une zone dégagée.',
          },
          {
            q: 'Le compteur saute de 2 à chaque passage',
            a: 'La personne hésite autour du seuil de 100 cm. Éloigne le capteur du passage ou ajuste DISTANCE_PRESENT et DISTANCE_ABSENT.',
          },
          {
            q: 'Les chiffres sont illisibles ou des segments s\'allument en trop',
            a: 'Vérifie les 8 liaisons de segments et les 4 cathodes. Une résistance manquante ou une broche inversée provoque des segments fantômes.',
          },
        ],
      },
    ],
  },

  minuteur: {
    utility:
      "Pour chronométrer les pâtes, le thé ou une pause : un seul bouton choisit la durée (1, 3, 5, 10 ou 15 minutes), un appui long lance le compte à rebours et une sonnerie prévient à la fin.",
    learn: [
      'Compter le temps avec millis() sans bloquer la boucle',
      "Distinguer un appui court d'un appui long sur un bouton",
      'Afficher minutes et secondes sur un afficheur 4 chiffres',
      'Déclencher une sonnerie avec un buzzer actif',
    ],
    intro:
      "Un minuteur de cuisine réglable avec un seul bouton : choisissez 1, 3, 5, 10 ou 15 minutes, lancez le compte à rebours d'un appui long, et une sonnerie vous prévient quand c'est prêt. Le tout sur l'afficheur 4 chiffres piloté par le 74HC595.",
    libraries: [],
    code: `/*
  PinPilot — Minuteur de cuisine
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, bouton (D2), buzzer actif (D12),
             afficheur 4 chiffres + 74HC595 (DS D8, ST_CP D9, SH_CP D10,
             chiffres D5 D6 D7 D11), 8 résistances 220 Ω
  Aucune bibliothèque à installer.

  Fonctionnement :
  - Au repos, l'afficheur montre la durée choisie (05.00 par défaut).
  - Un appui court change de préréglage : 01.00, 03.00, 05.00, 10.00, 15.00.
  - Un appui long (0,8 s) lance le compte à rebours.
  - Pendant le décompte : un appui court met en pause (le point clignote),
    un second appui court reprend, un appui long revient au choix.
  - À la fin : l'afficheur clignote et le buzzer sonne par séries ;
    un appui court ou long arrête la sonnerie et revient au choix.
*/

// ---------- Broches ----------
const int BOUTON = 2;
const int DIGITS[4] = {5, 6, 7, 11}; // D1, D2, D3, D4 de l'afficheur
const int DATA_595 = 8;   // DS, broche 14 du 74HC595
const int LATCH_595 = 9;  // ST_CP, broche 12
const int CLOCK_595 = 10; // SH_CP, broche 11
const int BUZZER = 12;

// ---------- Réglages ----------
const int PRESETS[] = {60, 180, 300, 600, 900}; // durées en secondes
const int NB_PRESETS = sizeof(PRESETS) / sizeof(PRESETS[0]);
const unsigned long DUREE_APPUI_LONG = 800; // ms
const unsigned long ANTI_REBOND = 30;       // ms

// ---------- Chiffres 0-9 : bits A B C D E F G (bit 0 = A) ----------
const byte CHIFFRES[10] = {
  0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F
};
const byte POINT = 0x80;
const byte VIDE = 0x00;

enum Etat { CHOIX, MARCHE, PAUSE, FINI };
Etat etat = CHOIX;

int preset = 2; // 05.00 au démarrage
int secondesRestantes = 300;
unsigned long derniereSeconde = 0;
unsigned long debutAppui = 0;
bool appuiLongTraite = false;
bool boutonPrecedent = HIGH;
unsigned long dernierChangementBouton = 0;

int chiffreCourant = 0;
unsigned long dernierChiffre = 0;
byte affichage[4] = {VIDE, VIDE, VIDE, VIDE};
unsigned long dernierClignotement = 0;
bool clignoteVisible = true;

void preparerAffichage(int secondes, bool pointAllume) {
  if (secondes < 0) secondes = 0;
  int minutes = secondes / 60;
  int sec = secondes % 60;
  affichage[0] = CHIFFRES[(minutes / 10) % 10];
  affichage[1] = CHIFFRES[minutes % 10] | (pointAllume ? POINT : VIDE);
  affichage[2] = CHIFFRES[sec / 10];
  affichage[3] = CHIFFRES[sec % 10];
}

void masquerAffichage() {
  for (int i = 0; i < 4; i++) affichage[i] = VIDE;
}

void envoyerAfficheur() {
  for (int i = 0; i < 4; i++) digitalWrite(DIGITS[i], HIGH);
  digitalWrite(LATCH_595, LOW);
  shiftOut(DATA_595, CLOCK_595, MSBFIRST, affichage[chiffreCourant]);
  digitalWrite(LATCH_595, HIGH);
  digitalWrite(DIGITS[chiffreCourant], LOW); // cathode commune : LOW = allumé
  chiffreCourant = (chiffreCourant + 1) % 4;
}

void revenirAuChoix() {
  digitalWrite(BUZZER, LOW);
  etat = CHOIX;
  secondesRestantes = PRESETS[preset];
}

void actionAppuiCourt(unsigned long maintenant) {
  if (etat == CHOIX) {
    preset = (preset + 1) % NB_PRESETS;
    secondesRestantes = PRESETS[preset];
  } else if (etat == MARCHE) {
    etat = PAUSE;
  } else if (etat == PAUSE) {
    etat = MARCHE;
    derniereSeconde = maintenant;
  } else if (etat == FINI) {
    revenirAuChoix();
  }
}

void actionAppuiLong(unsigned long maintenant) {
  if (etat == CHOIX) {
    // Lancement du compte à rebours.
    etat = MARCHE;
    derniereSeconde = maintenant;
  } else {
    // En marche, en pause ou à la fin : retour au choix de la durée.
    revenirAuChoix();
  }
}

void gererBouton(unsigned long maintenant) {
  bool bouton = digitalRead(BOUTON);

  // Front avant (appui) et front arrière (relâchement), avec anti-rebond.
  if (bouton != boutonPrecedent && maintenant - dernierChangementBouton > ANTI_REBOND) {
    dernierChangementBouton = maintenant;
    boutonPrecedent = bouton;
    if (bouton == LOW) {
      debutAppui = maintenant;
      appuiLongTraite = false;
    } else if (!appuiLongTraite && maintenant - debutAppui >= ANTI_REBOND) {
      actionAppuiCourt(maintenant);
    }
  }

  // Appui maintenu : déclenche l'action longue une seule fois.
  if (bouton == LOW && !appuiLongTraite && maintenant - debutAppui >= DUREE_APPUI_LONG) {
    appuiLongTraite = true;
    actionAppuiLong(maintenant);
  }
}

void setup() {
  pinMode(BOUTON, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(BUZZER, LOW);
  for (int i = 0; i < 4; i++) {
    pinMode(DIGITS[i], OUTPUT);
    digitalWrite(DIGITS[i], HIGH);
  }
  pinMode(DATA_595, OUTPUT);
  pinMode(LATCH_595, OUTPUT);
  pinMode(CLOCK_595, OUTPUT);
  preparerAffichage(secondesRestantes, true);
}

void loop() {
  unsigned long maintenant = millis();

  gererBouton(maintenant);

  // Affichage multiplexé : un chiffre toutes les 2 ms.
  if (maintenant - dernierChiffre >= 2) {
    dernierChiffre = maintenant;
    envoyerAfficheur();
  }

  // Décompte une fois par seconde.
  if (etat == MARCHE && maintenant - derniereSeconde >= 1000) {
    derniereSeconde += 1000;
    if (secondesRestantes > 0) secondesRestantes--;
    if (secondesRestantes == 0) {
      etat = FINI;
      dernierClignotement = maintenant;
      clignoteVisible = true;
    }
  }

  // Contenu de l'afficheur selon l'état.
  if (etat == CHOIX) {
    preparerAffichage(secondesRestantes, true);
  } else if (etat == MARCHE) {
    preparerAffichage(secondesRestantes, true);
  } else if (etat == PAUSE) {
    // Le point décimal clignote pour signaler la pause.
    preparerAffichage(secondesRestantes, (maintenant / 500) % 2 == 0);
  } else { // FINI
    if (maintenant - dernierClignotement >= 500) {
      dernierClignotement = maintenant;
      clignoteVisible = !clignoteVisible;
    }
    if (clignoteVisible) preparerAffichage(0, true);
    else masquerAffichage();

    // Sonnerie : trois bips rapides toutes les 1,2 seconde.
    unsigned long t = maintenant % 1200;
    bool bip = (t < 100) || (t >= 200 && t < 300) || (t >= 400 && t < 500);
    digitalWrite(BUZZER, bip ? HIGH : LOW);
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste et repérer l\'afficheur',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et −. Prépare l'afficheur 4 chiffres, le circuit 74HC595, le bouton et le buzzer actif. Vue de face, point décimal en bas, l'afficheur se repère ainsi : rangée du bas, broches 1 à 6 de gauche à droite ; rangée du haut, broches 12 à 7 de gauche à droite. Broche 1 = e, 2 = d, 3 = point décimal, 4 = c, 5 = g, 6 = chiffre 4, 7 = b, 8 = chiffre 3, 9 = chiffre 2, 10 = f, 11 = a, 12 = chiffre 1.",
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
          'Tu as préparé 8 résistances 220 Ω pour les segments.',
        ],
        tip: 'L\'afficheur est à cathode commune : un chiffre s\'allume quand sa broche commune (D1 à D4) est mise à LOW. Le code allume un chiffre à la fois, très vite : l\'œil voit les quatre chiffres ensemble.',
        troubles: [
          {
            q: 'Je ne vois pas les numéros des broches de l\'afficheur',
            a: 'Compte les broches : 1 à 6 sur la rangée du bas, 7 à 12 sur celle du haut, comme indiqué dans l\'étape.',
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
        tip: 'Le 74HC595 et l\'afficheur seront alimentés par ces deux rails.',
        troubles: [
          {
            q: 'Rien ne s\'allume',
            a: 'Vérifie l\'alimentation de la breadboard et le câble USB.',
          },
        ],
      },
      {
        id: '595-poser',
        title: 'Poser le circuit 74HC595',
        intro:
          "Plante le 74HC595 à cheval sur la gorge centrale, encoche vers le haut. La broche 1 est en haut à gauche : les broches 1 à 8 descendent sur la gauche, les broches 9 à 16 remontent sur la droite (9 en bas à droite, 16 en haut à droite).",
        parts: [{ id: 'chip', qty: 1 }],
        wires: [],
        checks: [
          'Le circuit est à cheval sur la gorge centrale.',
          'L\'encoche est vers le haut et la broche 1 est en haut à gauche.',
          'Les 8 pattes de chaque côté sont bien enfoncées.',
        ],
        tip: 'Repère les broches utiles : 8 = GND, 10 = MR, 11 = SH_CP (horloge), 12 = ST_CP (verrou), 13 = OE, 14 = DS (données), 16 = VCC. Les sorties Q0 à Q7 sont les broches 15, 1, 2, 3, 4, 5, 6 et 7.',
        troubles: [
          {
            q: 'Une patte du circuit est pliée',
            a: 'Redresse-la délicatement avec une pince plate, puis replante le circuit. Ne force pas : une patte cassée rend le circuit inutilisable.',
          },
        ],
      },
      {
        id: '595-cabler',
        title: 'Alimenter et relier le 74HC595 à l\'Arduino',
        intro:
          "Relie VCC (16) et MR (10) au rail +, GND (8) et OE (13) au rail −. Relie ensuite DS (14) à D8, ST_CP (12) à D9 et SH_CP (11) à D10.",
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
        tip: 'MR doit être relié au 5 V et OE à la masse pour que le circuit fonctionne. Sans cela, l\'afficheur reste éteint.',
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
          "Plante l'afficheur à cheval sur la gorge centrale, face avant vers toi, point décimal en bas. Les broches 1 à 6 sont sur la rangée du bas (de gauche à droite) et les broches 12 à 7 sur la rangée du haut. Laisse de la place pour les résistances.",
        parts: [{ id: 'seg4', qty: 1 }],
        wires: [],
        checks: [
          'L\'afficheur est à cheval sur la gorge centrale, face avant vers toi.',
          'Tu as repéré la broche 1 (en bas à gauche) et la broche 12 (en haut à gauche).',
          'Aucune patte n\'est pliée ni en contact avec une autre.',
        ],
        tip: 'Pour vérifier l\'orientation : les points décimaux sont en bas des chiffres. Si tu retournes l\'afficheur, des segments manqueront ou les chiffres seront illisibles.',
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
          "Chaque sortie du 74HC595 relie une broche de segment à travers une résistance 220 Ω. Relie Q0 (broche 15) à la broche 11 (A), Q1 (1) à la broche 7 (B), Q2 (2) à la broche 4 (C) et Q3 (3) à la broche 2 (D).",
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
        tip: 'Q0 est la broche 15 du 74HC595 (en bas à gauche), Q1 la broche 1 (en bas à droite). Prends le temps de compter les pattes.',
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
          "Termine les segments : Q4 (broche 4) à la broche 1 (E), Q5 (5) à la broche 10 (F), Q6 (6) à la broche 5 (G) et Q7 (7) à la broche 3 (point décimal). Chaque liaison passe par une résistance 220 Ω.",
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
        tip: 'Le point décimal (Q7) sépare les minutes et les secondes à l\'affichage : « 05.00 ».',
        troubles: [
          {
            q: 'Le point entre les minutes et les secondes ne s\'allume pas',
            a: 'Vérifie la liaison Q7 (broche 7) → 220 Ω → broche 3 de l\'afficheur. C\'est le point décimal.',
          },
        ],
      },
      {
        id: 'chiffres',
        title: 'Relier les cathodes des chiffres à D5, D6, D7 et D11',
        intro:
          "Relie la broche 12 (chiffre 1) à D5, la broche 9 (chiffre 2) à D6, la broche 8 (chiffre 3) à D7 et la broche 6 (chiffre 4) à D11. Ce sont des liaisons directes, sans résistance.",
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
        tip: 'Dans le code, DIGITS[4] = {5, 6, 7, 11} correspond à ces quatre fils, du chiffre de gauche (D1) au chiffre de droite (D4).',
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
        id: 'bouton-buzzer',
        title: 'Poser le bouton et le buzzer',
        intro:
          "Plante le bouton à cheval sur la gorge centrale : une patte sur D2, l'autre en diagonale sur le rail −. Plante le buzzer actif : sa patte + (la plus longue) sur D12, sa patte − sur le rail −.",
        parts: [
          { id: 'button', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
        ],
        wires: [
          { from: 'Bouton · patte 1', to: 'Arduino · D2', color: 'green' },
          { from: 'Bouton · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Buzzer actif · patte + (longue)', to: 'Arduino · D12', color: 'orange' },
          { from: 'Buzzer actif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le bouton est à cheval sur la gorge centrale, avec deux pattes en diagonale.',
          'D2 est relié au bouton, le rail − à son autre patte.',
          'Le buzzer actif est sur D12 (patte +) et le rail − (patte −).',
        ],
        tip: 'Le bouton est lu en INPUT_PULLUP : au repos D2 lit HIGH, un appui le fait passer à LOW. Le code distingue un appui court (changer de durée ou pause) d\'un appui long (lancer ou annuler).',
        troubles: [
          {
            q: 'Le minuteur se lance puis s\'arrête aussitôt',
            a: 'Le bouton est peut-être lu comme appuyé en permanence (fils qui se touchent ou pattes du même côté). Vérifie les deux pattes en diagonale et le fil D2.',
          },
          {
            q: 'Le buzzer ne sonne pas à la fin',
            a: 'Vérifie la polarité + / − du buzzer et que sa patte + arrive sur D12.',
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
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Au démarrage, l\'afficheur montre « 05.00 » : le préréglage par défaut est de 5 minutes.',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Utiliser le minuteur',
        intro:
          "Au repos, un appui court fait défiler les durées : 01.00, 03.00, 05.00, 10.00, 15.00. Choisis 1 minute, puis maintiens le bouton appuyé 0,8 seconde : le décompte commence. Pendant le décompte, un appui court met en pause (le point clignote), un autre reprend. À 00.00, l'afficheur clignote et le buzzer sonne : un appui court arrête la sonnerie.",
        parts: [
          { id: 'seg4', qty: 1 },
          { id: 'chip', qty: 1 },
          { id: 'button', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
        ],
        wires: [],
        checks: [
          'Au repos, chaque appui court passe à la durée suivante.',
          'Un appui long lance le compte à rebours ; les secondes défilent normalement.',
          'Un appui court met en pause puis reprend ; un appui long revient au choix de la durée.',
          'À la fin, l\'afficheur clignote et le buzzer sonne jusqu\'à un nouvel appui.',
        ],
        tip: 'Pour tester rapidement, tu peux remplacer le premier préréglage 60 par 10 dans PRESETS : le compte à rebours durera 10 secondes.',
        troubles: [
          {
            q: 'Le compte à rebours ne démarre pas',
            a: 'Il faut maintenir le bouton appuyé environ 0,8 seconde. Un appui trop bref change seulement de préréglage.',
          },
          {
            q: 'Les minutes et les secondes sont inversées',
            a: 'Vérifie les cathodes : le chiffre 1 (broche 12) doit aller sur D5 et le chiffre 2 (broche 9) sur D6. Ce sont les deux chiffres des minutes.',
          },
          {
            q: 'À la fin, le buzzer sonne en continu',
            a: 'Le code fait trois bips rapides puis une pause de 0,7 seconde. Si le son est continu, vérifie que le fil du buzzer est bien sur D12 et non sur 5 V.',
          },
        ],
      },
    ],
  },

  ventilateur: {
    utility:
      "Pour aérer un petit espace quand il fait trop chaud : le DHT11 surveille la température, le relais met le moteur en marche au-dessus du seuil et la LED rouge s'allume. En dessous, tout s'arrête.",
    learn: [
      'Lire la température avec un DHT11',
      'Commander un moteur par module relais (circuit de puissance)',
      'Utiliser une hystérésis pour éviter les démarrages répétés',
      "Combiner LED d'état et actionneur selon une mesure",
    ],
    intro:
      "Le DHT11 surveille la température : au-dessus du seuil, le module relais lance le petit moteur en ventilateur et la LED rouge s'allume ; en dessous, tout s'arrête et la LED verte revient. Un vrai système automatique, avec hystérésis pour éviter les démarrages intempestifs.",
    libraries: [
      { name: 'DHT sensor library', by: 'Adafruit', builtin: false },
      { name: 'Adafruit Unified Sensor', by: 'Adafruit · dépendance', builtin: false },
    ],
    code: `/*
  PinPilot — Ventilateur thermo-contrôlé
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, DHT11 (DATA sur D2), module relais
             (IN sur D7), moteur + hélice, LED verte (D8), LED rouge (D9),
             2 résistances 220 Ω
  Bibliothèques : DHT sensor library (Adafruit)
                  Adafruit Unified Sensor (Adafruit)

  Fonctionnement :
  - Le DHT11 mesure la température toutes les 2 secondes.
  - Au-dessus de 28 °C : le relais colle, le moteur ventile et la
    LED rouge s'allume (la verte s'éteint).
  - En dessous de 26 °C : le relais se relâche, le moteur s'arrête et
    la LED verte se rallume.
  - Entre 26 et 28 °C, le ventilateur garde son état : cela évite les
    arrêts / redémarrages continuels.
*/

#include <DHT.h>

// ---------- Broches ----------
const int DHT_PIN = 2;
const int RELAIS = 7;
const int LED_VERTE = 8;
const int LED_ROUGE = 9;

// ---------- Seuils de température (°C) ----------
const float SEUIL_MARCHE = 28.0;
const float SEUIL_ARRET = 26.0;

DHT dht(DHT_PIN, DHT11);
bool ventilation = false;
unsigned long derniereMesure = 0;

void appliquerEtat() {
  digitalWrite(RELAIS, ventilation ? HIGH : LOW);
  digitalWrite(LED_ROUGE, ventilation ? HIGH : LOW);
  digitalWrite(LED_VERTE, ventilation ? LOW : HIGH);
}

void setup() {
  pinMode(RELAIS, OUTPUT);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  digitalWrite(RELAIS, LOW);
  dht.begin();
  Serial.begin(9600);
  appliquerEtat(); // au démarrage : ventilation arrêtée, LED verte allumée
}

void loop() {
  if (millis() - derniereMesure < 2000) return;
  derniereMesure = millis();

  float t = dht.readTemperature();
  if (isnan(t)) {
    Serial.println("Erreur DHT11 : ventilation arretee par securite");
    ventilation = false;
    appliquerEtat();
    return;
  }

  if (!ventilation && t >= SEUIL_MARCHE) {
    ventilation = true;
    appliquerEtat();
  } else if (ventilation && t <= SEUIL_ARRET) {
    ventilation = false;
    appliquerEtat();
  }

  Serial.print("Temperature : ");
  Serial.print(t);
  Serial.print(" C -> ventilation ");
  Serial.println(ventilation ? "ON" : "OFF");
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et −. Prépare le DHT11, le module relais, le moteur avec son hélice, les LED verte et rouge et deux résistances 220 Ω. Vérifie que l'hélice est bien enfoncée sur l'axe du moteur et qu'elle tournera librement.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
          { id: 'relay', qty: 1 },
          { id: 'motor', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'L\'hélice est fixée sur l\'arbre du moteur et tourne librement.',
          'Tu as préparé le module relais, le DHT11 et les deux LED.',
        ],
        tip: 'Le moteur ne se branche jamais directement sur une broche de l\'Arduino : il consomme trop de courant. C\'est le module relais qui joue l\'interrupteur entre le 5 V et le moteur.',
        troubles: [
          {
            q: 'L\'hélice frotte contre quelque chose',
            a: 'Laisse le moteur dégagé sur la table, avec au moins 10 cm d\'espace devant l\'hélice. Ne touche pas les pales pendant qu\'il tourne.',
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir. Le moteur et le relais utiliseront le rail + comme source du 5 V.",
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
        tip: 'Le module relais consomme environ 70 mA quand il est activé, et le petit moteur 100 à 250 mA. Un port USB d\'ordinateur fournit en général 500 mA : c\'est suffisant.',
        troubles: [
          {
            q: 'L\'Arduino redémarre quand le moteur démarre',
            a: 'Le moteur demande un pic de courant trop fort pour le port USB. Utilise un autre port USB ou un chargeur 5 V, et vérifie qu\'il n\'y a pas de court-circuit dans le câblage du moteur.',
          },
        ],
      },
      {
        id: 'dht',
        title: 'Poser et câbler le DHT11',
        intro:
          "Plante le DHT11 sur la breadboard, boîtier bleu vers le haut. Relie VCC au rail +, DATA à D2 et GND au rail −. Le module du kit contient déjà la résistance de tirage sur la ligne DATA.",
        parts: [{ id: 'dht', qty: 1 }],
        wires: [
          { from: 'DHT11 · VCC (+)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'DHT11 · DATA (S)', to: 'Arduino · D2', color: 'yellow' },
          { from: 'DHT11 · GND (−)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'VCC arrive au rail + et GND au rail −.',
          'DATA arrive sur D2.',
          'Le capteur est à l\'air libre, loin de l\'hélice et du moteur.',
        ],
        tip: 'Place le DHT11 à distance du moteur et de l\'Arduino : le moteur chauffe un peu et fausserait la mesure.',
        troubles: [
          {
            q: 'Le moniteur série affiche une erreur DHT11',
            a: 'Vérifie DATA sur D2, VCC sur le rail + et GND sur le rail −. Attends 2 secondes après le branchement.',
          },
        ],
      },
      {
        id: 'leds',
        title: 'Poser et câbler les LED verte et rouge',
        intro:
          "Plante la LED verte et la LED rouge sur la breadboard, chacune avec sa résistance 220 Ω. La verte est pilotée par D8 (ventilation arrêtée), la rouge par D9 (ventilation en marche). Les cathodes vont au rail −.",
        parts: [
          { id: 'led-green', qty: 1 },
          { id: 'led-red', qty: 1 },
          { id: 'resistor', qty: 2 },
        ],
        wires: [
          { from: 'Arduino · D8', to: 'Résistance 220 Ω (LED verte) · patte libre', color: 'green' },
          { from: 'Résistance 220 Ω (LED verte) · autre patte', to: 'LED verte · anode (patte longue)', color: 'red' },
          { from: 'LED verte · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D9', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'D8 → 220 Ω → LED verte ; D9 → 220 Ω → LED rouge.',
          'Les deux cathodes arrivent sur le rail −.',
          'Chaque LED a sa propre résistance 220 Ω.',
        ],
        tip: 'La LED verte indique que la température est sous le seuil (ventilation arrêtée), la rouge que le moteur tourne.',
        troubles: [
          {
            q: 'Les LED ne s\'allument pas',
            a: 'Vérifie leur sens (anode vers la résistance, cathode vers le rail −) et les fils D8 et D9.',
          },
        ],
      },
      {
        id: 'relais',
        title: 'Poser et câbler le module relais',
        intro:
          "Plante le module relais sur la breadboard, bornier à vis vers la droite. Relie VCC au rail +, GND au rail − et IN à D7. La petite LED du module s'allume quand le relais est activé.",
        parts: [{ id: 'relay', qty: 1 }],
        wires: [
          { from: 'Module relais · VCC', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Module relais · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Module relais · IN', to: 'Arduino · D7', color: 'yellow' },
        ],
        checks: [
          'VCC arrive au rail + et GND au rail −.',
          'IN arrive sur D7.',
          'Les 3 vis du bornier sont accessibles pour le moteur.',
        ],
        tip: 'Le relais est un interrupteur commandé : IN ne fournit pas le courant du moteur, il fait seulement coller le contact entre COM et NO.',
        troubles: [
          {
            q: 'Le relais ne clique jamais',
            a: 'Vérifie IN sur D7, VCC et GND du module. Certains modules sont actifs à l\'état BAS : si le tien fait l\'inverse, remplace HIGH par LOW dans le code.',
          },
        ],
      },
      {
        id: 'moteur',
        title: 'Câbler le moteur sur le bornier du relais',
        intro:
          "Desserre les vis du bornier vert : COM (borne du milieu) reçoit le 5 V du rail +, et NO (contact normalement ouvert) part vers le fil rouge du moteur. Le fil noir du moteur revient au rail −. Au repos, le contact NO est ouvert : le moteur est arrêté. Quand le relais colle, le courant passe et le moteur tourne.",
        parts: [
          { id: 'relay', qty: 1 },
          { id: 'motor', qty: 1 },
        ],
        wires: [
          { from: 'Module relais · COM (borne centrale)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Module relais · NO (contact ouvert au repos)', to: 'Moteur · fil rouge (+)', color: 'orange' },
          { from: 'Moteur · fil noir (−)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'COM reçoit le 5 V du rail +.',
          'NO part vers le fil rouge du moteur.',
          'Le fil noir du moteur arrive sur le rail −.',
          'La borne NC (normalement fermée) n\'est pas utilisée.',
        ],
        tip: 'Si le ventilateur souffle dans le mauvais sens, échange simplement les fils rouge et noir du moteur : pour un moteur à courant continu, cela inverse le sens de rotation.',
        troubles: [
          {
            q: 'Le moteur tourne dès le branchement, sans attendre le seuil',
            a: 'Tu as peut-être branché le moteur sur NC au lieu de NO. COM et NO : le moteur ne doit tourner que lorsque le relais clique.',
          },
          {
            q: 'Le relais clique mais le moteur ne tourne pas',
            a: 'Vérifie les fils dans les bornes à vis (ils doivent être serrés sur le cuivre dénudé) et que COM reçoit bien le 5 V du rail +.',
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
        tip: 'Au démarrage, la LED verte s\'allume et le ventilateur reste arrêté tant que la température n\'atteint pas 28 °C.',
        troubles: [
          {
            q: 'Erreur « DHT.h: No such file or directory »',
            a: 'Installe « DHT sensor library » d\'Adafruit et sa dépendance Adafruit Unified Sensor, puis relance le téléversement.',
          },
          {
            q: 'Le téléversement échoue',
            a: 'Ferme le moniteur série, vérifie le câble USB et le port sélectionné.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester le ventilateur',
        intro:
          "Ouvre le moniteur série (9600 bauds) : il affiche la température et l'état « ventilation ON/OFF ». Souffle de l'air chaud sur le DHT11 ou tiens-le dans ta main fermée pour dépasser 28 °C : le relais clique, le moteur démarre et la LED rouge s'allume. Laisse refroidir sous 26 °C : tout s'arrête et la LED verte revient.",
        parts: [
          { id: 'dht', qty: 1 },
          { id: 'relay', qty: 1 },
          { id: 'motor', qty: 1 },
          { id: 'led-green', qty: 1 },
          { id: 'led-red', qty: 1 },
        ],
        wires: [],
        checks: [
          'Sous 26 °C : LED verte allumée, LED rouge éteinte, moteur arrêté.',
          'Au-dessus de 28 °C : le relais clique, le moteur tourne, la LED rouge s\'allume.',
          'Entre 26 et 28 °C : le ventilateur garde son état sans clignoter.',
        ],
        tip: 'Pour tester sans chauffer le capteur, abaisse temporairement les seuils dans le code : SEUIL_MARCHE = 24.0 et SEUIL_ARRET = 22.0.',
        troubles: [
          {
            q: 'Le ventilateur ne démarre jamais',
            a: 'Regarde la température dans le moniteur série. Si elle reste sous 28 °C, c\'est normal. Pour forcer le test, baisse les seuils ou souffle de l\'air chaud sur le DHT11.',
          },
          {
            q: 'Le ventilateur s\'arrête et redémarre sans cesse',
            a: 'Les deux seuils sont peut-être trop proches ou le capteur est trop près d\'une source de chaleur. Éloigne le DHT11 du moteur et de l\'Arduino, et garde 2 °C d\'écart entre les seuils.',
          },
          {
            q: 'La LED rouge s\'allume mais le moteur ne tourne pas',
            a: 'Vérifie les fils du moteur dans le bornier (COM reçoit le 5 V, NO part au fil rouge, fil noir au rail −) et que l\'hélice n\'est pas bloquée.',
          },
        ],
      },
      {
        id: 'reglages',
        title: 'Régler les seuils et l\'alimentation',
        intro:
          "Les seuils sont en haut du code : SEUIL_MARCHE (28 °C) et SEUIL_ARRET (26 °C). Deux degrés d'écart suffisent à éviter les clignotements. Si tu utilises le ventilateur en été ou dans une pièce chaude, monte les seuils (par exemple 30 et 28). Si le moteur peine à démarrer ou si l'Arduino redémarre à cause du courant, alimente la breadboard avec le module d'alimentation du kit et la pile 9 V (bornier 5 V) à la place du 5 V USB.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'SEUIL_ARRET est inférieur à SEUIL_MARCHE (écart de 1 à 3 °C).',
          'Après modification, le code est téléversé à nouveau.',
          'Le montage fonctionne sans redémarrage de l\'Arduino.',
        ],
        tip: 'Si tu utilises le module d\'alimentation, retire le fil rouge qui relie le 5 V de l\'Arduino au rail + : sinon le module et l\'USB se retrouvent reliés ensemble.',
        troubles: [
          {
            q: 'L\'afficheur du moniteur série affiche une erreur DHT11 dès que le moteur tourne',
            a: 'Le moteur crée des parasites. Éloigne les fils du moteur de ceux du DHT11 et garde le capteur loin de l\'hélice.',
          },
          {
            q: 'Rien ne change après avoir modifié les seuils',
            a: 'Il faut enregistrer et téléverser à nouveau le code. Vérifie aussi que tu as modifié les seuils en haut du croquis.',
          },
        ],
      },
    ],
  },

  'console-lcd': {
    utility:
      "Pour s'amuser avec un petit jeu de réflexe : déplace le curseur avec le joystick et attrape la cible avant qu'elle ne change de place. Le score s'affiche sur l'écran LCD et le buzzer valide les points.",
    learn: [
      'Afficher du texte et des nombres sur un écran LCD 1602',
      'Lire un joystick (deux axes analogiques et un bouton)',
      'Déplacer un curseur et détecter une collision sur une grille',
      'Construire un petit jeu avec états, score et chronomètre',
    ],
    intro:
      "Un petit jeu de réflexe sur l'écran LCD 1602 : le joystick déplace un curseur pour attraper une cible avant qu'elle ne change de place toutes les 3 secondes. Le buzzer valide les points, la LED verte flashe et le bouton du joystick remet le score à zéro.",
    libraries: [{ name: 'LiquidCrystal', by: 'incluse dans l’IDE Arduino', builtin: true }],
    code: `/*
  PinPilot — Mini console de réflexe
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, LCD 1602 + potentiomètre de contraste,
             joystick (VRx A0, VRy A1, SW D2), buzzer actif (D3),
             LED verte (D4), résistances 220 Ω (rétroéclairage + LED)
  Bibliothèque : LiquidCrystal (incluse dans l'IDE Arduino)

  Fonctionnement :
  - L'écran affiche le score et le temps restant en haut, et un terrain
    de 16 cases en bas.
  - Le joystick déplace le curseur « > » sur la ligne du bas ; le bouton
    poussoir du joystick (SW) remet le score à zéro.
  - Une cible « * » apparaît au hasard et change de place toutes les
    3 secondes. Attrape-la avec le curseur : score +1, bip du buzzer
    et flash de la LED verte.
  - L'axe vertical (VRy) n'est pas utilisé dans cette version.
*/
#include <LiquidCrystal.h>

// ---------- Broches ----------
LiquidCrystal lcd(7, 8, 9, 10, 11, 12); // RS, E, D4, D5, D6, D7
const int JOY_X = A0;
const int JOY_Y = A1;
const int JOY_SW = 2;
const int BUZZER = 3;
const int LED_VERTE = 4;

// ---------- Réglages du jeu ----------
const unsigned long DUREE_CIBLE = 3000;  // la cible change de place toutes les 3 s
const unsigned long DUREE_BIP = 60;      // ms
const unsigned long DUREE_FLASH = 150;   // ms
const int ZONE_MORTE = 250;              // autour du centre du joystick (512)

int curseur = 8;      // position du curseur : 0 à 15
int cible = 3;        // position de la cible : 0 à 15
int score = 0;
unsigned long debutCible = 0;
unsigned long finBip = 0;
unsigned long finFlash = 0;
unsigned long derniereMajTemps = 0;
bool swPrecedent = HIGH;
unsigned long dernierChangementSw = 0;
char ligne[17]; // 16 caractères + fin de chaîne

void dessinerTerrain() {
  for (int i = 0; i < 16; i++) {
    if (i == curseur) ligne[i] = '>';
    else if (i == cible) ligne[i] = '*';
    else ligne[i] = ' ';
  }
  ligne[16] = '\\0';
  lcd.setCursor(0, 1);
  lcd.print(ligne);
}

void afficherScore(unsigned long maintenant) {
  unsigned long ecoule = maintenant - debutCible;
  unsigned long reste = (ecoule < DUREE_CIBLE) ? (DUREE_CIBLE - ecoule + 999) / 1000 : 1;
  if (reste < 1) reste = 1;
  char texte[17];
  snprintf(texte, sizeof(texte), "Score:%-2d  %lus", score, reste);
  lcd.setCursor(0, 0);
  lcd.print(texte);
  // Complète avec des espaces pour effacer les anciens caractères.
  for (int i = strlen(texte); i < 16; i++) lcd.print(' ');
}

int nouvelleCible() {
  int position;
  do {
    position = random(0, 16);
  } while (position == curseur || position == cible);
  return position;
}

void lancerBip(unsigned long maintenant) {
  digitalWrite(BUZZER, HIGH);
  digitalWrite(LED_VERTE, HIGH);
  finBip = maintenant + DUREE_BIP;
  finFlash = maintenant + DUREE_FLASH;
}

void setup() {
  lcd.begin(16, 2);
  pinMode(JOY_SW, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED_VERTE, OUTPUT);
  digitalWrite(BUZZER, LOW);
  digitalWrite(LED_VERTE, LOW);
  randomSeed(analogRead(A5)); // A5 est libre : graine aléatoire
  cible = nouvelleCible();
  debutCible = millis();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Attrape la cible");
  lcd.setCursor(0, 1);
  lcd.print("Bouge le joystick");
  delay(1500);
  lcd.clear();
  dessinerTerrain();
  afficherScore(millis());
}

void loop() {
  unsigned long maintenant = millis();

  // --- Lecture du joystick horizontal avec zone morte ---
  int valeurX = analogRead(JOY_X);
  if (valeurX < 512 - ZONE_MORTE && curseur > 0) {
    curseur--;
    dessinerTerrain();
    delay(140); // limite la vitesse de déplacement
  } else if (valeurX > 512 + ZONE_MORTE && curseur < 15) {
    curseur++;
    dessinerTerrain();
    delay(140);
  }

  // --- Bouton du joystick : remise à zéro ---
  bool sw = digitalRead(JOY_SW);
  if (sw != swPrecedent && maintenant - dernierChangementSw > 30) {
    dernierChangementSw = maintenant;
    swPrecedent = sw;
    if (sw == LOW) {
      score = 0;
      cible = nouvelleCible();
      debutCible = maintenant;
      dessinerTerrain();
      afficherScore(maintenant);
    }
  }

  // --- Cible attrapée ? ---
  if (curseur == cible) {
    score++;
    lancerBip(maintenant);
    cible = nouvelleCible();
    debutCible = maintenant;
    dessinerTerrain();
    afficherScore(maintenant);
  }

  // --- La cible change de place toutes les 3 secondes ---
  if (maintenant - debutCible >= DUREE_CIBLE) {
    cible = nouvelleCible();
    debutCible = maintenant;
    dessinerTerrain();
    afficherScore(maintenant);
  }

  // --- Éteint le buzzer et la LED après le bip ---
  if (maintenant >= finBip) digitalWrite(BUZZER, LOW);
  if (maintenant >= finFlash) digitalWrite(LED_VERTE, LOW);

  // --- Rafraîchit le compte à rebours de la cible ---
  if (maintenant - derniereMajTemps >= 250) {
    derniereMajTemps = maintenant;
    afficherScore(maintenant);
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et − et la gorge centrale. Prépare l'écran LCD 1602, le potentiomètre, le joystick, le buzzer actif et la LED verte. Le LCD a 16 broches : sur le module du kit, la broche 1 (VSS) est à droite de la rangée, la broche 16 (K) à gauche quand l'écran est posé face à toi.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
          { id: 'lcd', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as repéré la broche 1 (VSS) et la broche 16 (K) de l\'écran.',
          'Tu as préparé le potentiomètre, le joystick, le buzzer actif et la LED verte.',
        ],
        tip: 'Brochage du LCD 1602 : 1 = VSS (masse), 2 = VDD (5 V), 3 = V0 (contraste), 4 = RS, 5 = RW, 6 = E, 11 à 14 = D4 à D7, 15 = A (rétroéclairage), 16 = K (masse du rétroéclairage). Les broches 7 à 10 (D0 à D3) ne sont pas utilisées.',
        troubles: [
          {
            q: 'Je ne sais pas dans quel sens poser l\'écran',
            a: 'L\'afficheur doit être lisible depuis ta place, avec les 16 broches alignées vers l\'avant, côté Arduino. L\'écran ne rentre pas dans l\'autre sens.',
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
        tip: 'L\'écran, le joystick et le buzzer seront tous alimentés par ces deux rails.',
        troubles: [
          {
            q: 'Rien ne s\'affiche à l\'écran',
            a: 'Vérifie l\'alimentation de la breadboard et le câble USB.',
          },
        ],
      },
      {
        id: 'lcd-poser',
        title: 'Poser l\'écran LCD 1602',
        intro:
          "Pose le module LCD sur la moitié haute de la breadboard, au-dessus de la gorge centrale, l'afficheur tourné vers toi. Sa rangée de 16 broches dorées est alignée vers l'avant, côté Arduino : la broche 1 (VSS) est à droite de la rangée et la broche 16 (K) à gauche.",
        parts: [{ id: 'lcd', qty: 1 }],
        wires: [],
        checks: [
          'L\'écran est posé à plat sur la breadboard, face avant vers toi.',
          'Les 16 broches sont alignées vers l\'avant, côté Arduino.',
          'Tu repères la broche 1 (VSS) à droite et la broche 16 (K) à gauche.',
        ],
        tip: 'Chaque broche du LCD occupe une colonne différente de la breadboard : les 16 broches s\'alignent sur 16 colonnes consécutives.',
        troubles: [
          {
            q: 'L\'écran est de travers ou ne rentre pas',
            a: 'Vérifie que les deux rangées de pattes sont bien alignées sur la breadboard et que tu ne forces pas sur une patte pliée.',
          },
        ],
      },
      {
        id: 'lcd-pot',
        title: 'Poser le potentiomètre de contraste',
        intro:
          "Plante le potentiomètre 10 kΩ (boîtier bleu marqué 103) dans la breadboard, en bas à gauche : ses trois pattes occupent les colonnes 1, 2 et 3, rangée f. La patte du milieu (colonne 2) règle le contraste : elle reçoit V0 (broche 3 du LCD). La patte de gauche (colonne 1) va au rail +, celle de droite (colonne 3) au rail −.",
        parts: [
          { id: 'pot', qty: 1 },
          { id: 'wires-mm', qty: 3 },
        ],
        wires: [
          { from: 'LCD · broche 3 (V0)', to: 'Potentiomètre · colonne 2 (rangée f)', color: 'yellow' },
          { from: 'Potentiomètre · colonne 1 (rangée f)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Potentiomètre · colonne 3 (rangée f)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Les trois pattes du potentiomètre sont dans les colonnes 1, 2 et 3.',
          'V0 (broche 3 du LCD) arrive sur la patte du milieu.',
          'Les pattes extérieures vont au rail + et au rail −.',
        ],
        tip: 'Tu régleras le contraste avec la molette après le téléversement : si l\'écran est vide ou affiche des carrés noirs, tourne doucement la vis.',
        troubles: [
          {
            q: 'L\'écran affiche des caractères illisibles ou des carrés',
            a: 'Tourne le potentiomètre de contraste jusqu\'à obtenir des caractères nets. Vérifie aussi V0 (broche 3) vers la patte du milieu.',
          },
        ],
      },
      {
        id: 'lcd-alim',
        title: 'Alimenter l\'écran et relier RW à la masse',
        intro:
          "Relie la broche 1 (VSS) au rail −, la broche 2 (VDD) au rail +, la broche 5 (RW) au rail − et la broche 16 (K) au rail −. Sur le module, la broche 1 est à droite de la rangée et la broche 16 à gauche : suis bien les numéros imprimés le long de la carte.",
        parts: [{ id: 'wires-mm', qty: 4 }],
        wires: [
          { from: 'LCD · broche 1 (VSS)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'LCD · broche 2 (VDD)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'LCD · broche 5 (RW)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'LCD · broche 16 (K) · masse du rétroéclairage', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'VSS (broche 1) et RW (broche 5) arrivent sur le rail −.',
          'VDD (broche 2) arrive sur le rail +.',
          'K (broche 16) arrive sur le rail −.',
        ],
        tip: 'RW (broche 5) est reliée à la masse : l\'écran fonctionne en écriture seule, sans jamais renvoyer de données vers l\'Arduino.',
        troubles: [
          {
            q: 'L\'écran reste complètement noir ou vide',
            a: 'Vérifie VSS (1) sur le rail −, VDD (2) sur le rail +, et le contraste avec le potentiomètre.',
          },
        ],
      },
      {
        id: 'lcd-retro',
        title: 'Alimenter le rétroéclairage (broche A)',
        intro:
          "Relie la broche 15 (A) au rail + à travers une résistance 220 Ω. C'est le rétroéclairage : sans lui, l'écran reste sombre même s'il affiche du texte.",
        parts: [
          { id: 'lcd', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'LCD · broche 15 (A) · rétroéclairage', to: 'Résistance 220 Ω · patte côté écran', color: 'red' },
          { from: 'Résistance 220 Ω · autre patte', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        ],
        checks: [
          'La broche 15 (A) passe par une résistance 220 Ω avant le rail +.',
          'La broche 16 (K) est déjà reliée au rail −.',
          'L\'écran s\'allume (rétroéclairage bleu-vert) quand l\'Arduino est alimenté.',
        ],
        tip: 'La résistance 220 Ω limite le courant du rétroéclairage : ne relie jamais A directement au 5 V.',
        troubles: [
          {
            q: 'L\'écran affiche bien mais sans rétroéclairage',
            a: 'Vérifie la broche 15 (A), la résistance 220 Ω et le rail +. La broche 16 (K) doit être sur le rail −.',
          },
        ],
      },
      {
        id: 'lcd-rs',
        title: 'Relier RS et E à l\'Arduino',
        intro:
          "Relie la broche 4 (RS) à D7 et la broche 6 (E) à D8. RS choisit entre une commande et un caractère, E valide l'échange de données.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'LCD · broche 4 (RS)', to: 'Arduino · D7', color: 'yellow' },
          { from: 'LCD · broche 6 (E)', to: 'Arduino · D8', color: 'orange' },
        ],
        checks: [
          'RS (broche 4) arrive sur D7.',
          'E (broche 6) arrive sur D8.',
          'Les deux fils ne se touchent pas.',
        ],
        tip: 'Dans le code, LiquidCrystal lcd(7, 8, 9, 10, 11, 12) attend exactement RS = D7, E = D8, puis D4 = D9, D5 = D10, D6 = D11 et D7 = D12.',
        troubles: [
          {
            q: 'L\'écran affiche des caractères bizarres',
            a: 'Un des fils RS ou E est mal branché, ou le contraste est mal réglé. Vérifie D7 et D8.',
          },
        ],
      },
      {
        id: 'lcd-data',
        title: 'Relier les broches de données D4 à D7',
        intro:
          "L\'écran fonctionne en mode 4 bits : seules les broches D4 à D7 sont reliées à l'Arduino. Relie la broche 11 (D4) à D9, la broche 12 (D5) à D10, la broche 13 (D6) à D11 et la broche 14 (D7) à D12.",
        parts: [{ id: 'wires-mm', qty: 4 }],
        wires: [
          { from: 'LCD · broche 11 (D4)', to: 'Arduino · D9', color: 'blue' },
          { from: 'LCD · broche 12 (D5)', to: 'Arduino · D10', color: 'green' },
          { from: 'LCD · broche 13 (D6)', to: 'Arduino · D11', color: 'white' },
          { from: 'LCD · broche 14 (D7)', to: 'Arduino · D12', color: 'yellow' },
        ],
        checks: [
          'Broche 11 (D4) → D9, broche 12 (D5) → D10.',
          'Broche 13 (D6) → D11, broche 14 (D7) → D12.',
          'Les broches 7 à 10 du LCD (D0 à D3) restent libres.',
        ],
        tip: 'Le mode 4 bits économise 4 broches de l\'Arduino sans rien changer à l\'affichage : l\'écran reçoit chaque caractère en deux morceaux.',
        troubles: [
          {
            q: 'L\'écran affiche des caractères aléatoires ou rien du tout',
            a: 'Vérifie l\'ordre des fils D4 à D7 : une inversion entre deux broches suffit à brouiller l\'affichage. Contrôle D9, D10, D11 et D12.',
          },
        ],
      },
      {
        id: 'joystick',
        title: 'Poser et câbler le joystick',
        intro:
          "Plante le joystick sur la breadboard, manche vers le haut. Relie GND au rail −, +5V au rail +, VRx à A0, VRy à A1 et SW à D2. VRx lit l'axe horizontal (déplacement du curseur), SW est le bouton intégré qui remet le score à zéro ; VRy n'est pas utilisé par le code mais reste câblé pour plus tard.",
        parts: [{ id: 'joystick', qty: 1 }],
        wires: [
          { from: 'Joystick · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Joystick · +5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Joystick · VRx', to: 'Arduino · A0', color: 'orange' },
          { from: 'Joystick · VRy', to: 'Arduino · A1', color: 'blue' },
          { from: 'Joystick · SW', to: 'Arduino · D2', color: 'green' },
        ],
        checks: [
          'GND arrive au rail − et +5V au rail +.',
          'VRx arrive sur A0, VRy sur A1 et SW sur D2.',
          'Le manche bouge librement sans toucher les fils.',
        ],
        tip: 'SW est lue en INPUT_PULLUP dans le code : le bouton du joystick relie SW à la masse quand on appuie sur le manche.',
        troubles: [
          {
            q: 'Le curseur ne bouge pas quand je pousse le joystick',
            a: 'Vérifie VRx sur A0 et l\'alimentation du joystick (GND et +5V). Pousse à fond à gauche ou à droite : la zone morte du code ignore les petits mouvements.',
          },
          {
            q: 'Appuyer sur le manche ne remet pas le score à zéro',
            a: 'Vérifie le fil SW sur D2. Le bouton du joystick se trouve sous le manche : il faut appuyer franchement vers le bas.',
          },
        ],
      },
      {
        id: 'buzzer-led',
        title: 'Poser le buzzer et la LED verte',
        intro:
          "Plante le buzzer actif : sa patte + (la plus longue) va sur D3, sa patte − sur le rail −. Plante la LED verte avec sa résistance 220 Ω : D4 → résistance → anode (patte longue), cathode → rail −. Le buzzer et la LED valident chaque cible attrapée.",
        parts: [
          { id: 'buzzer-on', qty: 1 },
          { id: 'led-green', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Buzzer actif · patte + (longue)', to: 'Arduino · D3', color: 'orange' },
          { from: 'Buzzer actif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D4', to: 'Résistance 220 Ω (LED verte) · patte libre', color: 'green' },
          { from: 'Résistance 220 Ω (LED verte) · autre patte', to: 'LED verte · anode (patte longue)', color: 'red' },
          { from: 'LED verte · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le buzzer actif est sur D3 (patte +) et le rail − (patte −).',
          'D4 passe par la résistance 220 Ω avant l\'anode de la LED verte.',
          'La cathode de la LED verte arrive sur le rail −.',
        ],
        tip: 'Le code fait sonner le buzzer 60 ms et allume la LED 150 ms à chaque cible attrapée : inutile d\'ajouter un délai.',
        troubles: [
          {
            q: 'Pas de bip quand j\'attrape une cible',
            a: 'Vérifie la polarité + / − du buzzer et son fil sur D3. Vérifie aussi que la LED verte s\'allume à ce moment-là.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le programme dans un nouveau croquis de l'IDE Arduino, choisis la carte Arduino Uno et le port, puis téléverse. La bibliothèque LiquidCrystal est incluse dans l'IDE Arduino.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Après le téléversement, tourne doucement le potentiomètre de contraste jusqu\'à ce que « Attrape la cible » soit bien lisible.',
        troubles: [
          {
            q: 'L\'écran s\'allume mais n\'affiche aucun texte',
            a: 'Tourne le potentiomètre de contraste. Vérifie aussi RS (D7), E (D8) et les 4 fils de données (D9 à D12).',
          },
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Jouer et régler le jeu',
        intro:
          "Au démarrage, l'écran affiche « Attrape la cible » pendant 1,5 seconde, puis le terrain de jeu. Pousse le joystick à gauche ou à droite pour déplacer le curseur « > » sur la ligne du bas. Attrape la cible « * » avant qu'elle ne change de place : le score augmente, le buzzer bipe et la LED verte flashe. Le bouton du joystick remet le score à zéro.",
        parts: [
          { id: 'lcd', qty: 1 },
          { id: 'joystick', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
          { id: 'led-green', qty: 1 },
        ],
        wires: [],
        checks: [
          'Le curseur « > » se déplace à gauche et à droite avec le joystick.',
          'La cible « * » change de place toutes les 3 secondes environ.',
          'Attraper la cible augmente le score, déclenche un bip et allume la LED verte.',
          'Appuyer sur le manche remet le score à zéro.',
        ],
        tip: 'Pour rendre le jeu plus facile, augmente DUREE_CIBLE (par exemple 5000 ms) ou réduis ZONE_MORTE (par exemple 150). Pour un déplacement plus rapide, réduis les delay(140) du code.',
        troubles: [
          {
            q: 'Le curseur va de gauche à droite sans que je touche au joystick',
            a: 'Le joystick n\'est peut-être pas au centre au repos : relâche-le et vérifie que la zone morte (250) est suffisante. Éloigne les fils du joystick de ceux de l\'écran.',
          },
          {
            q: 'Le score augmente tout seul',
            a: 'La cible est peut-être créée sur la position du curseur. Le code exclut normalement cette position ; vérifie que tu as bien téléversé la dernière version.',
          },
          {
            q: 'L\'écran montre des caractères bizarres après quelques minutes',
            a: 'Vérifie la stabilité de l\'alimentation (câble USB bien branché) et le serrage des fils RS, E et D4–D7.',
          },
        ],
      },
    ],
  },
}
// Bras robotisé programmable : deux servos pilotés au joystick, enregistrement
// d'une séquence puis rejeu en boucle. Guide complet pour le catalogue.
export const guideBrasProgrammable = {
  utility:
    "Pour montrer la robotique en action : le bras copie tes gestes au joystick, mémorise une séquence de mouvements puis la rejoue tout seul, comme une petite chaîne de montage. Idéal pour un atelier, une démo ou un exposé.",
  learn: [
    'Piloter deux servomoteurs avec la bibliothèque Servo (angles 0 à 180°)',
    "Lire deux axes analogiques d'un joystick (A0, A1) et un bouton poussoir",
    'Enregistrer des positions dans un tableau et les rejouer avec millis()',
    'Afficher un état sur un écran LCD 1602 en mode 4 bits',
  ],
  intro:
    "Un bras à deux servos qui suit le joystick, enregistre jusqu'à 20 positions et rejoue la séquence en boucle. Les LED, l'écran et le buzzer montrent chaque mode.",
  libraries: [
    { name: 'LiquidCrystal', by: 'incluse dans l’IDE Arduino', builtin: true },
    { name: 'Servo', by: 'incluse dans l’IDE Arduino', builtin: true },
  ],
  code: `/*
  PinPilot — Bras robotisé programmable
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, 2 servos SG90 (D9 épaule, D10 pince),
             joystick (A0 = X, A1 = Y, bouton D2), bouton Enregistrer (D3),
             bouton Rejouer (D4), LED verte (D5), LED jaune (D6),
             LED rouge (D7), buzzer actif (D8), écran LCD 1602
             (RS D12, E D11, D4 D13, D5 A2, D6 A3, D7 A4), potentiomètre.
  Bibliothèques à installer : LiquidCrystal, Servo.

  Fonctionnement :
  - Mode PRET (LED verte) : le joystick pilote le bras.
      * axe X (A0) -> angle du servo épaule (0 à 180°)
      * axe Y (A1) -> ouverture de la pince (0 à 180°)
  - Un appui sur le bouton du joystick (D2) ou sur « Enregistrer » (D3)
    démarre l'enregistrement : chaque position est mémorisée toutes
    les 0,5 s (20 positions maximum). La LED jaune clignote.
  - Un nouvel appui sur « Enregistrer » termine la séquence.
  - Un appui sur « Rejouer » (D4) rejoue la séquence en boucle
    (LED rouge clignotante) ; un nouvel appui l'arrête.
*/

#include <Servo.h>
#include <LiquidCrystal.h>

// ---------- Broches ----------
const int SERVO_EPAULE = 9;
const int SERVO_PINCE  = 10;
const int JOY_X = A0;
const int JOY_Y = A1;
const int JOY_BTN = 2;
const int BTN_REC = 3;
const int BTN_PLAY = 4;
const int LED_VERTE = 5;
const int LED_JAUNE = 6;
const int LED_ROUGE = 7;
const int BUZZER = 8;

// LCD en mode 4 bits : RS, E, D4, D5, D6, D7
LiquidCrystal lcd(12, 11, 13, A2, A3, A4);
Servo epaule;
Servo pince;

// ---------- Réglages ----------
const int MAX_POSITIONS = 20;      // nombre de positions mémorisées
const unsigned long PAS_REC = 500; // ms entre deux positions enregistrées
const unsigned long PAS_PLAY = 600; // ms entre deux positions rejouées
const int ZONE_MORTE = 60;         // zone morte du joystick (sur 1023)

// ---------- État ----------
enum Mode { PRET, ENREGISTRE, REJOUER };
Mode mode = PRET;

int positions[MAX_POSITIONS][2]; // [i][0] = épaule, [i][1] = pince
int nbPositions = 0;
int indexRejeu = 0;

unsigned long dernierPas = 0;
unsigned long dernierClignotement = 0;
bool clignote = false;
bool btnRecPrecedent = HIGH;
bool btnPlayPrecedent = HIGH;

// Convertit la lecture du joystick (0..1023) en angle (0..180°)
int angleDepuisJoystick(int lecture) {
  if (lecture > 512 - ZONE_MORTE && lecture < 512 + ZONE_MORTE) return -1; // zone morte
  return map(lecture, 0, 1023, 0, 180);
}

void afficherEtat(int x, int y) {
  lcd.setCursor(0, 0);
  if (mode == PRET) lcd.print("BRAS PRET       ");
  else if (mode == ENREGISTRE) lcd.print("ENREGISTRE      ");
  else lcd.print("REJOUER         ");
  lcd.setCursor(0, 1);
  lcd.print("X:");
  lcd.print(x);
  lcd.print(" Y:");
  lcd.print(y);
  lcd.print("   ");
}

void bip(int duree) {
  digitalWrite(BUZZER, HIGH);
  delay(duree);
  digitalWrite(BUZZER, LOW);
}

void setup() {
  pinMode(JOY_BTN, INPUT_PULLUP);
  pinMode(BTN_REC, INPUT_PULLUP);
  pinMode(BTN_PLAY, INPUT_PULLUP);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_JAUNE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  epaule.attach(SERVO_EPAULE);
  pince.attach(SERVO_PINCE);
  epaule.write(90);
  pince.write(90);

  lcd.begin(16, 2);
  lcd.print("BRAS PRET");
  digitalWrite(LED_VERTE, HIGH);
  bip(80);
}

void loop() {
  unsigned long maintenant = millis();

  // Lecture des boutons (appui = niveau BAS)
  bool btnRec = digitalRead(BTN_REC) == LOW || digitalRead(JOY_BTN) == LOW;
  bool btnPlay = digitalRead(BTN_PLAY) == LOW;
  bool frontRec = btnRec && !btnRecPrecedent;
  bool frontPlay = btnPlay && !btnPlayPrecedent;
  btnRecPrecedent = btnRec;
  btnPlayPrecedent = btnPlay;

  // --- Changements de mode ---
  if (frontRec) {
    if (mode == ENREGISTRE) {
      mode = PRET;
      bip(150);
    } else {
      mode = ENREGISTRE;
      nbPositions = 0;
      dernierPas = maintenant;
      bip(60);
    }
  }
  if (frontPlay) {
    if (mode == REJOUER) {
      mode = PRET;
      bip(150);
    } else if (nbPositions > 0) {
      mode = REJOUER;
      indexRejeu = 0;
      dernierPas = maintenant;
      bip(60);
    }
  }

  // --- Comportement selon le mode ---
  if (mode == PRET) {
    digitalWrite(LED_VERTE, HIGH);
    digitalWrite(LED_JAUNE, LOW);
    digitalWrite(LED_ROUGE, LOW);

    int aX = angleDepuisJoystick(analogRead(JOY_X));
    int aY = angleDepuisJoystick(analogRead(JOY_Y));
    if (aX >= 0) epaule.write(aX);
    if (aY >= 0) pince.write(aY);
    afficherEtat(epaule.read(), pince.read());
  } else if (mode == ENREGISTRE) {
    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_ROUGE, LOW);
    if (maintenant - dernierClignotement >= 250) {
      dernierClignotement = maintenant;
      clignote = !clignote;
      digitalWrite(LED_JAUNE, clignote);
    }

    int aX = angleDepuisJoystick(analogRead(JOY_X));
    int aY = angleDepuisJoystick(analogRead(JOY_Y));
    if (aX >= 0) epaule.write(aX);
    if (aY >= 0) pince.write(aY);

    if (maintenant - dernierPas >= PAS_REC && nbPositions < MAX_POSITIONS) {
      dernierPas = maintenant;
      positions[nbPositions][0] = epaule.read();
      positions[nbPositions][1] = pince.read();
      nbPositions++;
      bip(30);
    }
    afficherEtat(epaule.read(), pince.read());
  } else { // REJOUER
    digitalWrite(LED_VERTE, LOW);
    digitalWrite(LED_JAUNE, LOW);
    if (maintenant - dernierClignotement >= 250) {
      dernierClignotement = maintenant;
      clignote = !clignote;
      digitalWrite(LED_ROUGE, clignote);
    }
    if (maintenant - dernierPas >= PAS_PLAY) {
      dernierPas = maintenant;
      epaule.write(positions[indexRejeu][0]);
      pince.write(positions[indexRejeu][1]);
      afficherEtat(positions[indexRejeu][0], positions[indexRejeu][1]);
      indexRejeu++;
      if (indexRejeu >= nbPositions) indexRejeu = 0; // boucle
    }
  }
}`,
  steps: [
    {
      id: 'preparer',
      title: 'Préparer le poste',
      intro:
        "Débranche le câble USB de l'Arduino, pose-le à gauche et la breadboard à droite, gorge horizontale. Repère les rails + (ligne rouge) et − (ligne bleue) du haut. Sort les deux servos, le joystick, les deux boutons, le buzzer, l'écran LCD et le potentiomètre.",
      parts: [
        { id: 'uno', qty: 1 },
        { id: 'breadboard', qty: 1 },
      ],
      wires: [],
      checks: [
        "L'Arduino est débranché et posé à gauche de la breadboard.",
        'Tu repères le rail + (ligne rouge) et le rail − (ligne bleue) du haut.',
        'La breadboard est orientée avec la gorge horizontale.',
      ],
      tip: 'Le bras a deux servos : le premier fait tourner l’épaule, le second ouvre et ferme la pince.',
      troubles: [
        {
          q: 'Je ne sais pas où brancher les servos',
          a: 'Chaque servo a trois fils : orange (signal) vers une broche PWM, rouge vers le rail +, marron vers le rail −.',
        },
      ],
    },
    {
      id: 'alim',
      title: 'Alimenter la breadboard : 5 V et masse',
      intro:
        "Relie la broche 5V de l'Arduino au rail + du haut avec un fil rouge, puis une broche GND au rail − du haut avec un fil noir. Les servos, le joystick, les LED et l'écran prendront leur courant sur ces deux rails.",
      parts: [{ id: 'wires-mm', qty: 2 }],
      wires: [
        { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
      ],
      checks: [
        'Le fil rouge relie 5V au rail +.',
        'Le fil noir relie GND au rail −.',
        'Les deux fils sont enfoncés à fond dans les rails.',
      ],
      tip: 'Tous les composants (servos, joystick, LED, LCD) prennent leur alimentation sur ces deux rails : vérifie-les avant d’aller plus loin.',
      troubles: [
        {
          q: 'Rien ne s’allume',
          a: 'Vérifie que le rouge arrive bien sur le rail + et le noir sur le rail −, puis rebranche le câble USB.',
        },
      ],
    },
    {
      id: 'servos',
      title: 'Poser et câbler les deux servos',
      intro:
        "Place les deux servos à droite de la breadboard : le servo 1 (épaule) en haut, le servo 2 (pince) juste en dessous. Pour chacun, relie le fil orange (signal) à l'Arduino, le rouge au rail + et le marron au rail −. Le servo 1 sur D9, le servo 2 sur D10.",
      parts: [
        { id: 'servo', qty: 2 },
        { id: 'wires-mm', qty: 6 },
      ],
      wires: [
        { from: 'Arduino · D9 (PWM)', to: 'Servo 1 (épaule) · fil orange (signal)', color: 'orange' },
        { from: 'Servo 1 (épaule) · fil rouge (5 V)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'Servo 1 (épaule) · fil brun (GND)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'Arduino · D10 (PWM)', to: 'Servo 2 (pince) · fil orange (signal)', color: 'orange' },
        { from: 'Servo 2 (pince) · fil rouge (5 V)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'Servo 2 (pince) · fil brun (GND)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
      ],
      checks: [
        'Le signal du servo 1 (épaule) arrive sur D9 et celui du servo 2 (pince) sur D10.',
        'Les deux fils rouges arrivent au rail +, les deux marrons au rail −.',
        'D9 et D10 sont des broches PWM (marquées ~).',
      ],
      tip: 'D9 et D10 sont des broches PWM (marquées ~) : c’est elles qui envoient la position au servo.',
      troubles: [
        {
          q: 'Un servo tremble ou ne bouge pas',
          a: 'Vérifie le fil marron sur le rail −, le rouge sur le rail + et que le signal est bien sur D9 ou D10. Un servo bloqué consomme beaucoup : évite un hub USB faible.',
        },
      ],
    },
    {
      id: 'joystick',
      title: 'Poser et câbler le joystick',
      intro:
        "Plante le joystick sur la breadboard, manche vers le haut. Relie VCC au rail +, GND au rail −, VRx à A0, VRy à A1 et SW à D2. Les deux axes pilotent le bras et la pince, le bouton SW sert à lancer l’enregistrement.",
      parts: [{ id: 'joystick', qty: 1 }],
      wires: [
        { from: 'Joystick · +5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'Joystick · GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'Joystick · VRx', to: 'Arduino · A0', color: 'yellow' },
        { from: 'Joystick · VRy', to: 'Arduino · A1', color: 'green' },
        { from: 'Joystick · SW', to: 'Arduino · D2', color: 'blue' },
      ],
      checks: [
        'VRx arrive sur A0 et VRy sur A1.',
        'SW arrive sur D2.',
        'VCC et GND sont reliés aux rails + et −.',
      ],
      tip: 'Le joystick, c’est deux potentiomètres croisés : A0 lit l’axe gauche-droite, A1 lit l’axe haut-bas.',
      troubles: [
        {
          q: 'Le bras ne réagit pas au joystick',
          a: 'Vérifie que VRx arrive sur A0 et VRy sur A1, et que le joystick est bien alimenté (VCC au rail +, GND au rail −).',
        },
      ],
    },
    {
      id: 'boutons',
      title: 'Poser les boutons Enregistrer et Rejouer',
      intro:
        "Plante les deux boutons poussoirs à cheval sur la gorge centrale de la breadboard. Bouton « Enregistrer » : une patte sur D3, l’autre au rail −. Bouton « Rejouer » : une patte sur D4, l’autre au rail −.",
      parts: [
        { id: 'button', qty: 2 },
        { id: 'wires-mm', qty: 4 },
      ],
      wires: [
        { from: 'Bouton Enregistrer · patte 1', to: 'Arduino · D3', color: 'green' },
        { from: 'Bouton Enregistrer · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'Bouton Rejouer · patte 1', to: 'Arduino · D4', color: 'blue' },
        { from: 'Bouton Rejouer · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
      ],
      checks: [
        'Les pattes 1 des boutons arrivent sur D3 (Enregistrer) et D4 (Rejouer).',
        'Les autres pattes arrivent au rail −.',
        'Les boutons sont enfoncés à cheval sur la gorge centrale.',
      ],
      tip: 'Le code utilise INPUT_PULLUP : un appui met la broche à LOW, pas besoin de résistance.',
      troubles: [
        {
          q: 'Un bouton déclenche tout seul',
          a: 'Vérifie qu’il est bien enfoncé à cheval sur la gorge : les pattes d’un même côté sont reliées entre elles par la breadboard.',
        },
      ],
    },
    {
      id: 'leds',
      title: 'Poser les trois LED d’état',
      intro:
        "Chaque LED passe par sa propre résistance 220 Ω. LED verte : D5 → résistance → anode (patte longue), cathode (patte courte) au rail −. LED jaune : D6 → résistance → anode, cathode au rail −. LED rouge : D7 → résistance → anode, cathode au rail −.",
      parts: [
        { id: 'led-green', qty: 1 },
        { id: 'led-yellow', qty: 1 },
        { id: 'led-red', qty: 1 },
        { id: 'resistor', qty: 3 },
        { id: 'wires-mm', qty: 6 },
      ],
      wires: [
        { from: 'Arduino · D5', to: 'Résistance 220 Ω (LED verte) · patte libre', color: 'orange' },
        { from: 'Résistance 220 Ω (LED verte) · autre patte', to: 'LED verte · anode (patte longue)', color: 'green' },
        { from: 'LED verte · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'Arduino · D6', to: 'Résistance 220 Ω (LED jaune) · patte libre', color: 'orange' },
        { from: 'Résistance 220 Ω (LED jaune) · autre patte', to: 'LED jaune · anode (patte longue)', color: 'yellow' },
        { from: 'LED jaune · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'Arduino · D7', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
        { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
        { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
      ],
      checks: [
        'Chaque LED a sa propre résistance 220 Ω.',
        'Les pattes longues (anodes) sont côté résistance.',
        'Les cathodes arrivent au rail −.',
      ],
      tip: 'Vert = prêt, jaune = enregistrement, rouge = rejeu : un coup d’œil suffit pour savoir ce que fait le bras.',
      troubles: [
        {
          q: 'Une LED ne s’allume pas',
          a: 'La LED est peut-être à l’envers ou sur une mauvaise colonne : la patte longue doit être du côté de la résistance.',
        },
      ],
    },
    {
      id: 'buzzer',
      title: 'Poser le buzzer',
      intro:
        "Plante le buzzer actif sur la breadboard : la patte + (la plus longue) arrive sur D8, la patte − (la plus courte) au rail −. Il bipe à chaque position enregistrée.",
      parts: [{ id: 'buzzer-on', qty: 1 }],
      wires: [
        { from: 'Buzzer actif · patte + (longue)', to: 'Arduino · D8', color: 'orange' },
        { from: 'Buzzer actif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
      ],
      checks: [
        'La patte + (longue) arrive sur D8.',
        'La patte − (courte) arrive au rail −.',
      ],
      tip: 'Le buzzer bipe à chaque position enregistrée : tu peux enregistrer sans regarder l’écran.',
      troubles: [
        {
          q: 'Pas de son',
          a: 'Vérifie la polarité : la patte longue (+) vers D8, la patte courte (−) vers le rail −.',
        },
      ],
    },
    {
      id: 'lcd',
      title: 'Poser et câbler l’écran LCD',
      intro:
        "Pose l’écran LCD 1602 au-dessus de la breadboard et le potentiomètre de contraste à côté. Relie VSS au rail −, VDD au rail +, V0 au curseur (patte du milieu) du potentiomètre, dont les pattes 1 et 3 vont au rail + et au rail −. Puis RS → D12, RW → rail −, E → D11, D4 → D13, D5 → A2, D6 → A3, D7 → A4, A → rail + et K → rail −.",
      parts: [
        { id: 'lcd', qty: 1 },
        { id: 'pot', qty: 1 },
        { id: 'wires-mm', qty: 14 },
      ],
      wires: [
        { from: 'LCD · broche 1 (VSS)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'LCD · broche 2 (VDD)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'LCD · broche 3 (V0)', to: 'Potentiomètre · colonne 2 (rangée f)', color: 'yellow' },
        { from: 'Potentiomètre · colonne 1 (rangée f)', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'Potentiomètre · colonne 3 (rangée f)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'LCD · broche 4 (RS)', to: 'Arduino · D12', color: 'green' },
        { from: 'LCD · broche 5 (RW)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        { from: 'LCD · broche 6 (E)', to: 'Arduino · D11', color: 'yellow' },
        { from: 'LCD · broche 11 (D4)', to: 'Arduino · D13', color: 'blue' },
        { from: 'LCD · broche 12 (D5)', to: 'Arduino · A2', color: 'green' },
        { from: 'LCD · broche 13 (D6)', to: 'Arduino · A3', color: 'yellow' },
        { from: 'LCD · broche 14 (D7)', to: 'Arduino · A4', color: 'blue' },
        { from: 'LCD · broche 15 (A) · rétroéclairage', to: 'Rail + du haut (ligne rouge)', color: 'red' },
        { from: 'LCD · broche 16 (K) · masse du rétroéclairage', to: 'Rail − du haut (ligne bleue)', color: 'black' },
      ],
      checks: [
        'VSS au rail −, VDD au rail + et V0 sur le curseur du potentiomètre.',
        'RS → D12, E → D11, D4 → D13, D5 → A2, D6 → A3, D7 → A4.',
        'A et K (rétroéclairage) arrivent au rail + et au rail −.',
      ],
      tip: 'L’écran est câblé en mode 4 bits, comme la station météo : 6 fils de données au lieu de 11.',
      troubles: [
        {
          q: 'Écran allumé mais vide',
          a: 'Tourne doucement le potentiomètre de contraste. Vérifie aussi que V0 arrive bien sur la patte du milieu.',
        },
      ],
    },
    {
      id: 'code',
      title: 'Téléverser le code',
      intro:
        "Installe les bibliothèques LiquidCrystal et Servo (elles sont fournies avec l’IDE, sinon via le Gestionnaire de bibliothèques), ouvre le code du projet, choisis la carte Arduino Uno et le port, puis téléverse.",
      parts: [],
      wires: [],
      checks: [
        'Les bibliothèques LiquidCrystal et Servo sont reconnues.',
        'La carte Arduino Uno et le port sont sélectionnés.',
        'Le téléversement se termine sans erreur.',
      ],
      tip: 'Branche l’USB après avoir vérifié tout le câblage : un fil mal placé peut abîmer un servo.',
      troubles: [
        {
          q: 'Erreur de téléversement',
          a: 'Vérifie le port COM, la carte et ferme le moniteur série avant de téléverser.',
        },
      ],
    },
    {
      id: 'test-pret',
      title: 'Tester le mode PRÊT',
      intro:
        "À l’allumage : la LED verte s’allume, l’écran affiche « BRAS PRET » puis les angles X et Y. Pousse le joystick à gauche et à droite : l’épaule tourne. Pousse-le en avant et en arrière : la pince s’ouvre et se ferme. Au centre, rien ne bouge.",
      parts: [],
      wires: [],
      checks: [
        'La LED verte est allumée.',
        'L’écran affiche BRAS PRET puis X et Y.',
        'Les deux servos suivent le joystick, et restent immobiles au centre.',
      ],
      tip: 'Bouge doucement le joystick : le bras suit en temps réel. Si un axe tourne à l’envers, inverse son sens dans le code (remplace map(lecture, 0, 1023, 0, 180) par map(lecture, 0, 1023, 180, 0)).',
      troubles: [
        {
          q: 'Le servo part en butée',
          a: 'Triple le servo après avoir vérifié que VRx et VRy arrivent bien sur A0 et A1 ; élargis la zone morte (ZONE_MORTE) si le joystick ne revient pas parfaitement au centre.',
        },
        {
          q: 'L’écran montre des caractères bizarres',
          a: 'Vérifie les fils RS, E et D4–D7 (D12, D11, D13, A2, A3, A4) et le contraste V0.',
        },
      ],
    },
    {
      id: 'test-enregistrer',
      title: 'Enregistrer une séquence',
      intro:
        "Appuie sur « Enregistrer » (ou sur le bouton du joystick) : la LED jaune clignote et l’écran affiche ENREGISTRE. Fais 5 à 10 mouvements avec le joystick : chaque position est mémorisée toutes les 0,5 s, un bip le confirme. Réappuie pour terminer la séquence.",
      parts: [],
      wires: [],
      checks: [
        'La LED jaune clignote pendant l’enregistrement.',
        'Un bip à chaque position mémorisée.',
        'L’écran affiche ENREGISTRE puis BRAS PRET après avoir terminé.',
      ],
      tip: '20 positions maximum : fais des mouvements lents et marqués.',
      troubles: [
        {
          q: 'Rien ne s’enregistre',
          a: 'Vérifie le bouton Enregistrer sur D3 et sa patte au rail −, puis le bouton SW du joystick sur D2.',
        },
      ],
    },
    {
      id: 'test-rejouer',
      title: 'Rejouer la séquence',
      intro:
        "Appuie sur « Rejouer » : la LED rouge clignote et le bras rejoue la séquence en boucle, position par position. Réappuie pour arrêter le rejeu et revenir au mode PRÊT.",
      parts: [],
      wires: [],
      checks: [
        'La LED rouge clignote pendant le rejeu.',
        'Le bras rejoue les mouvements enregistrés, en boucle.',
        'Un appui sur « Rejouer » arrête le rejeu et rallume la LED verte.',
      ],
      tip: 'Change PAS_PLAY dans le code pour accélérer ou ralentir le rejeu.',
      troubles: [
        {
          q: 'Le rejeu ne fait rien',
          a: 'Aucune position n’a été enregistrée : recommence l’étape précédente (attends au moins un bip avant de rejouer).',
        },
      ],
    },
  ],
}
