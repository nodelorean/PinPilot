// Guides pas à pas des projets « bases » : LED, bouton et buzzer.
// Chaque guide reprend la structure des étapes du guide 3D : matériel, câblage,
// vérifications, astuce et dépannage. Le code est complet et commenté.

export const guidesBases = {
  feu: {
    utility:
      "Pour animer une maquette de ville ou expliquer la circulation : le feu gère les trois couleurs et donne la priorité aux piétons qui appuient sur le bouton. C'est aussi un bon premier montage pour un atelier ou une exposition.",
    learn: [
      'Piloter une LED avec une sortie digitale (HIGH / LOW)',
      "Limiter le courant d'une LED avec une résistance 220 Ω",
      'Lire un bouton avec INPUT_PULLUP, sans résistance externe',
      'Mesurer le temps avec millis() sans bloquer le programme',
    ],
    intro:
      "Un feu tricolore qui passe au vert, à l'orange puis au rouge. Un appui sur le bouton piéton demande le passage : le feu passe à l'orange dès que possible, puis reste rouge plus longtemps. Parfait pour comprendre les sorties digitales et la lecture d'un bouton.",
    libraries: [],
    code: `/*
  PinPilot — Feu tricolore & bouton piéton
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, LED rouge (D10), LED jaune (D9),
             LED verte (D8), bouton piéton (D2), 3 résistances 220 Ω
  Aucune bibliothèque à installer.

  Fonctionnement :
  - Le feu suit le cycle : vert (4 s) -> orange (2 s) -> rouge (3 s).
  - Un appui sur le bouton piéton demande le passage :
      * si le feu est vert depuis plus d'1 s, il passe à l'orange ;
      * le rouge dure alors 6 s au lieu de 3 s.
  - Le bouton est lu en INPUT_PULLUP : appuyé = niveau BAS, aucune
    résistance de 10 kΩ n'est nécessaire.
*/

// ---------- Broches ----------
const int LED_ROUGE = 10;
const int LED_JAUNE = 9;
const int LED_VERTE = 8;
const int BOUTON = 2;

// ---------- Durées (millisecondes) ----------
const unsigned long DUREE_VERT = 4000;
const unsigned long DUREE_ORANGE = 2000;
const unsigned long DUREE_ROUGE = 3000;
const unsigned long DUREE_ROUGE_PIETON = 6000;
const unsigned long DUREE_VERT_MIN = 1000;

// ---------- État du feu ----------
enum Phase { VERT, ORANGE, ROUGE };
Phase phase = VERT;

unsigned long debutPhase = 0;
bool demandePieton = false;
bool boutonPrecedent = HIGH;
unsigned long dernierChangementBouton = 0;

void allumerSeulement(int led) {
  digitalWrite(LED_ROUGE, led == LED_ROUGE ? HIGH : LOW);
  digitalWrite(LED_JAUNE, led == LED_JAUNE ? HIGH : LOW);
  digitalWrite(LED_VERTE, led == LED_VERTE ? HIGH : LOW);
}

void entrerDansLaPhase(Phase nouvelle, unsigned long maintenant) {
  phase = nouvelle;
  debutPhase = maintenant;
  if (nouvelle == VERT) allumerSeulement(LED_VERTE);
  if (nouvelle == ORANGE) allumerSeulement(LED_JAUNE);
  if (nouvelle == ROUGE) allumerSeulement(LED_ROUGE);
}

void setup() {
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(LED_JAUNE, OUTPUT);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(BOUTON, INPUT_PULLUP);
  entrerDansLaPhase(VERT, millis());
}

void loop() {
  unsigned long maintenant = millis();

  // Lecture du bouton avec un anti-rebond de 30 ms.
  bool bouton = digitalRead(BOUTON);
  if (bouton != boutonPrecedent && maintenant - dernierChangementBouton > 30) {
    dernierChangementBouton = maintenant;
    boutonPrecedent = bouton;
    if (bouton == LOW) demandePieton = true;
  }

  unsigned long ecoule = maintenant - debutPhase;

  if (phase == VERT) {
    bool finNormale = ecoule >= DUREE_VERT;
    bool finAnticipee = demandePieton && ecoule >= DUREE_VERT_MIN;
    if (finNormale || finAnticipee) entrerDansLaPhase(ORANGE, maintenant);
  } else if (phase == ORANGE) {
    if (ecoule >= DUREE_ORANGE) entrerDansLaPhase(ROUGE, maintenant);
  } else {
    unsigned long duree = demandePieton ? DUREE_ROUGE_PIETON : DUREE_ROUGE;
    if (ecoule >= duree) {
      demandePieton = false;
      entrerDansLaPhase(VERT, maintenant);
    }
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche le câble USB de l'Arduino et pose-le à plat à côté de la breadboard. Repère les deux longs rails d'alimentation en haut et en bas : la ligne rouge (rail +, 5 V) et la ligne bleue (rail −, masse). Repère aussi la gorge centrale qui sépare les deux moitiés de la breadboard.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
        ],
        wires: [],
        checks: [
          "L'Arduino est débranché et posé à plat à côté de la breadboard.",
          'Tu repères le rail + (ligne rouge) et le rail − (ligne bleue).',
          'La breadboard est orientée avec la gorge centrale horizontale.',
        ],
        tip: "Sur chaque LED, la patte la plus longue est l'anode (+), la patte la plus courte est la cathode (−). La cathode va toujours au rail −.",
        troubles: [
          {
            q: "Je ne sais pas dans quel sens planter une LED",
            a: "La patte longue (anode) reçoit le signal par la résistance ; la patte courte (cathode) va au rail −. Si tu te trompes, la LED ne s'allume pas, mais rien ne casse.",
          },
        ],
      },
      {
        id: 'alim',
        title: "Alimenter la breadboard : 5 V et masse",
        intro:
          "Prends un fil mâle-mâle rouge et un fil noir. Le rouge va de la broche 5V de l'Arduino au rail + du haut (ligne rouge). Le noir va d'une broche GND de l'Arduino au rail − du haut (ligne bleue). Tous les composants prendront ensuite leur alimentation sur ces deux rails.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge part de la broche 5V (barrette POWER) et arrive sur le rail +.',
          'Le fil noir part d\'une broche GND et arrive sur le rail −.',
          'Les deux fils ne se touchent pas et sont enfoncés à fond.',
        ],
        tip: 'Sur l\'Arduino UNO, la broche 5V se trouve dans la barrette POWER, entre 3.3V et GND.',
        troubles: [
          {
            q: "Rien ne s'allume",
            a: "Vérifie d'abord le fil rouge sur 5V et le fil noir sur GND, puis que le câble USB est bien branché.",
          },
        ],
      },
      {
        id: 'led-rouge',
        title: 'Poser et câbler la LED rouge',
        intro:
          "Plante la LED rouge sur la breadboard, anode (patte longue) à gauche et cathode (patte courte) à droite, dans deux colonnes voisines. Plante une résistance 220 Ω (rouge, rouge, marron) entre la colonne de l'anode et une colonne libre à sa gauche. Relie ensuite l'ensemble à D10 et au rail −.",
        parts: [
          { id: 'led-red', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Arduino · D10', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La résistance 220 Ω est en série entre D10 et l\'anode de la LED rouge.',
          'La patte longue (anode) est du côté de la résistance.',
          'La patte courte (cathode) arrive sur le rail −.',
        ],
        tip: "Une résistance n'a pas de sens : peu importe le côté de ses pattes. Elle protège la LED en limitant le courant.",
        troubles: [
          {
            q: 'La LED rouge ne s\'allume jamais',
            a: "Vérifie que la LED n'est pas branchée à l'envers (patte longue vers la résistance) et que le fil du rail − est bien sur la ligne bleue.",
          },
        ],
      },
      {
        id: 'led-jaune',
        title: 'Poser et câbler la LED jaune',
        intro:
          "Répète le même montage avec la LED jaune, un peu plus à droite sur la breadboard. Son anode passe par sa propre résistance 220 Ω jusqu'à D9, et sa cathode va au rail −.",
        parts: [
          { id: 'led-yellow', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Arduino · D9', to: 'Résistance 220 Ω (LED jaune) · patte libre', color: 'yellow' },
          { from: 'Résistance 220 Ω (LED jaune) · autre patte', to: 'LED jaune · anode (patte longue)', color: 'yellow' },
          { from: 'LED jaune · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La LED jaune a sa propre résistance 220 Ω, reliée à D9.',
          'Sa cathode (patte courte) arrive sur le rail −.',
          'Les pattes de la LED jaune ne touchent pas celles de la LED rouge.',
        ],
        tip: 'Chaque LED a besoin de sa propre résistance : on ne partage jamais une résistance entre deux LED.',
        troubles: [
          {
            q: 'Les LED rouge et jaune s\'allument en même temps',
            a: 'Vérifie que le fil de D9 arrive bien sur la résistance de la LED jaune et pas sur la colonne de la LED rouge.',
          },
        ],
      },
      {
        id: 'led-verte',
        title: 'Poser et câbler la LED verte',
        intro:
          "Même principe pour la LED verte : son anode passe par une résistance 220 Ω reliée à D8, et sa cathode arrive au rail −. Vérifie que les trois LED sont bien alignées et que leurs colonnes ne se touchent pas.",
        parts: [
          { id: 'led-green', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Arduino · D8', to: 'Résistance 220 Ω (LED verte) · patte libre', color: 'green' },
          { from: 'Résistance 220 Ω (LED verte) · autre patte', to: 'LED verte · anode (patte longue)', color: 'red' },
          { from: 'LED verte · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La LED verte est reliée à D8 par sa résistance 220 Ω.',
          'Sa cathode arrive sur le rail −.',
          'Les trois LED ont chacune leur résistance.',
        ],
        tip: 'Tu peux plier légèrement les pattes de la LED pour l\'aligner, mais ne coupe rien : tu pourras réutiliser les composants pour un autre projet.',
        troubles: [
          {
            q: 'Une LED brille très faiblement',
            a: "La résistance est peut-être sur la mauvaise colonne, ou la LED est à moitié enfoncée. Appuie sur les pattes et vérifie le tableau de câblage.",
          },
        ],
      },
      {
        id: 'bouton',
        title: 'Poser et câbler le bouton piéton',
        intro:
          "Plante le bouton poussoir à cheval sur la gorge centrale : ses quatre pattes tombent dans quatre colonnes différentes. Deux pattes d'un même côté sont reliées entre elles : utilise deux pattes opposées en diagonale pour ne pas court-circuiter le bouton. Relie une patte à D2 et l'autre au rail −.",
        parts: [{ id: 'button', qty: 1 }],
        wires: [
          { from: 'Bouton piéton · patte 1', to: 'Arduino · D2', color: 'green' },
          { from: 'Bouton piéton · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le bouton est à cheval sur la gorge centrale.',
          'Le fil vert arrive sur D2 et le fil noir sur le rail −.',
          'Les deux fils sont branchés sur deux pattes en diagonale du bouton.',
        ],
        tip: "Le code utilise INPUT_PULLUP : l'Arduino active une résistance interne entre D2 et le 5 V. Au repos, D2 lit HIGH ; quand on appuie, D2 passe à LOW. Pas besoin de résistance 10 kΩ.",
        troubles: [
          {
            q: 'Le bouton ne déclenche rien',
            a: "Vérifie que les deux fils sont sur des pattes en diagonale (pas du même côté). Pour tester, débranche le fil qui va au rail − : le feu ne doit plus réagir aux appuis.",
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Aucune bibliothèque n'est nécessaire : le code utilise seulement les fonctions de base d'Arduino. Dans l'IDE Arduino, ouvre le moniteur de code de PinPilot, copie le programme dans un nouveau croquis, choisis la carte Arduino Uno et le port, puis téléverse.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code est copié dans l\'IDE Arduino sans erreur de compilation.',
          'La carte « Arduino Uno » et le port USB sont sélectionnés.',
          'Le téléversement se termine par « Téléversé » et les LED s\'allument.',
        ],
        tip: "Branche l'Arduino en USB seulement une fois le câblage vérifié : c'est plus sûr et tu évites les faux contacts.",
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, choisis le bon port dans Outils → Port et ferme le moniteur série.',
          },
          {
            q: 'Erreur « avrdude: stk500_recv() »',
            a: "Souvent le mauvais port ou la mauvaise carte. Vérifie Outils → Type de carte (Arduino Uno) et Outils → Port.",
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester et régler le feu',
        intro:
          "Débranche puis rebranche l'USB : le feu démarre au vert. Laisse-le tourner : il passe au vert, à l'orange, puis au rouge. Pendant le vert, appuie sur le bouton piéton : le feu passe à l'orange presque tout de suite et le rouge reste allumé plus longtemps.",
        parts: [
          { id: 'led-red', qty: 1 },
          { id: 'led-yellow', qty: 1 },
          { id: 'led-green', qty: 1 },
          { id: 'button', qty: 1 },
        ],
        wires: [],
        checks: [
          'Une seule LED est allumée à la fois : verte, puis jaune, puis rouge.',
          'Sans appui, le cycle vert → orange → rouge tourne en boucle.',
          'Un appui pendant le vert raccourcit le vert et prolonge le rouge.',
        ],
        tip: 'Pour rendre le cycle plus rapide ou plus lent, change les valeurs DUREE_VERT, DUREE_ORANGE et DUREE_ROUGE en haut du code (en millisecondes).',
        troubles: [
          {
            q: 'Deux LED s\'allument en même temps',
            a: 'Vérifie que les trois sorties D8, D9 et D10 ne sont pas reliées entre elles par erreur : chaque LED doit avoir sa propre broche.',
          },
          {
            q: 'Le bouton ne change rien',
            a: "Vérifie le fil sur D2 et la patte en diagonale vers le rail −. Regarde aussi que le code contient bien pinMode(BOUTON, INPUT_PULLUP).",
          },
        ],
      },
    ],
  },

  gyrophare: {
    utility:
      "Pour signaler une urgence ou animer un scénario : un appui déclenche l'alternance des LED rouge et jaune et la sirène du buzzer. Il se pose sur une maquette de véhicule de secours, un jouet ou un tableau de bord.",
    learn: [
      'Faire clignoter deux LED en alternance',
      'Commander un buzzer actif avec digitalWrite()',
      'Lire un bouton poussoir (appui / relâchement)',
      'Enchaîner plusieurs sorties dans une boucle avec millis()',
    ],
    intro:
      "Un bouton déclenche un gyrophare : les LED rouge et jaune clignotent en alternance pendant que le buzzer actif sonne. Un petit montage d'alarme qui tient dans le kit Découverte Minimal et qui apprend à combiner LED, son et bouton.",
    libraries: [],
    code: `/*
  PinPilot — Gyrophare de secours
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, LED rouge (D10), LED jaune (D9),
             buzzer actif (D8), bouton (D2), 2 résistances 220 Ω
  Aucune bibliothèque à installer.

  Fonctionnement :
  - Un appui sur le bouton met le gyrophare en marche ou l'arrête.
  - En marche : la LED rouge et la LED jaune clignotent en alternance
    toutes les 150 ms, et le buzzer actif sonne en même temps que la
    LED rouge.
  - Bouton lu en INPUT_PULLUP : appuyé = niveau BAS.
*/

// ---------- Broches ----------
const int LED_ROUGE = 10;
const int LED_JAUNE = 9;
const int BUZZER = 8;
const int BOUTON = 2;

// ---------- Réglage ----------
const unsigned long DEMI_PERIODE = 150; // ms entre deux alternances

bool alarme = false;
bool ledRougeActive = false;
bool etatBoutonPrecedent = HIGH;
unsigned long dernierChangementBouton = 0;
unsigned long dernierBasculement = 0;

void afficherEtat() {
  if (!alarme) {
    digitalWrite(LED_ROUGE, LOW);
    digitalWrite(LED_JAUNE, LOW);
    digitalWrite(BUZZER, LOW);
    return;
  }
  digitalWrite(LED_ROUGE, ledRougeActive ? HIGH : LOW);
  digitalWrite(LED_JAUNE, ledRougeActive ? LOW : HIGH);
  digitalWrite(BUZZER, ledRougeActive ? HIGH : LOW);
}

void setup() {
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(LED_JAUNE, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(BOUTON, INPUT_PULLUP);
  afficherEtat();
}

void loop() {
  unsigned long maintenant = millis();

  // Bouton : anti-rebond de 30 ms, un appui bascule marche / arrêt.
  bool bouton = digitalRead(BOUTON);
  if (bouton != etatBoutonPrecedent && maintenant - dernierChangementBouton > 30) {
    dernierChangementBouton = maintenant;
    etatBoutonPrecedent = bouton;
    if (bouton == LOW) {
      alarme = !alarme;
      ledRougeActive = true;
      dernierBasculement = maintenant;
      afficherEtat();
    }
  }

  // Alternance des LED et du buzzer pendant l'alarme.
  if (alarme && maintenant - dernierBasculement >= DEMI_PERIODE) {
    dernierBasculement = maintenant;
    ledRougeActive = !ledRougeActive;
    afficherEtat();
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + (rouge) et − (bleu), ainsi que la gorge centrale. Vérifie que tu as bien un buzzer actif : il porte souvent une étiquette ou un petit scellant noir sur le dessus, contrairement au buzzer passif.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as identifié le buzzer actif (il sonne dès qu\'on l\'alimente).',
          'Les rails + et − sont repérés.',
        ],
        tip: "Le buzzer actif a une polarité : sa patte la plus longue (ou marquée +) va sur la broche de commande, la plus courte au rail −.",
        troubles: [
          {
            q: 'Je ne sais pas distinguer le buzzer actif du buzzer passif',
            a: "Le buzzer actif du kit est souvent sur un petit support avec une étiquette « ACTIF » dans l'inventaire PinPilot. Si le tien n'a pas d'étiquette, compare avec la fiche du composant dans l'onglet Inventaire : le buzzer actif sonne seul, le passif a besoin d'une fréquence.",
          },
        ],
      },
      {
        id: 'alim',
        title: 'Alimenter la breadboard',
        intro:
          "Relie la broche 5V de l'Arduino au rail + avec un fil rouge, et une broche GND au rail − avec un fil noir. Tout le montage sera alimenté par ces deux rails.",
        parts: [{ id: 'wires-mm', qty: 2 }],
        wires: [
          { from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge)', color: 'red' },
          { from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le fil rouge relie 5V au rail +.',
          'Le fil noir relie GND au rail −.',
          'Les fils sont bien enfoncés dans la breadboard.',
        ],
        tip: 'Le rail + du haut et celui du bas ne sont pas reliés entre eux sur cette breadboard : reste sur le rail du haut pour ce projet.',
        troubles: [
          {
            q: 'Aucune LED ne s\'allume après le téléversement',
            a: 'Vérifie le fil 5V et le fil GND, puis que le câble USB fournit bien du courant.',
          },
        ],
      },
      {
        id: 'led-rouge',
        title: 'Poser et câbler la LED rouge',
        intro:
          "Plante la LED rouge sur la breadboard, anode à gauche et cathode à droite. Relie l'anode à D10 par une résistance 220 Ω, et la cathode au rail −.",
        parts: [
          { id: 'led-red', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Arduino · D10', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La résistance 220 Ω est en série entre D10 et l\'anode.',
          'La cathode arrive sur le rail −.',
          'La LED est plantée à fond et ne touche pas la LED jaune.',
        ],
        tip: 'La résistance 220 Ω se reconnaît à ses anneaux rouge, rouge, marron (et or).',
        troubles: [
          {
            q: 'La LED reste éteinte',
            a: "Vérifie le sens de la LED : patte longue vers la résistance, patte courte vers le rail −.",
          },
        ],
      },
      {
        id: 'led-jaune',
        title: 'Poser et câbler la LED jaune',
        intro:
          "Place la LED jaune à côté de la rouge, avec sa propre résistance 220 Ω reliée à D9. Sa cathode va au rail −.",
        parts: [
          { id: 'led-yellow', qty: 1 },
          { id: 'resistor', qty: 1 },
        ],
        wires: [
          { from: 'Arduino · D9', to: 'Résistance 220 Ω (LED jaune) · patte libre', color: 'yellow' },
          { from: 'Résistance 220 Ω (LED jaune) · autre patte', to: 'LED jaune · anode (patte longue)', color: 'yellow' },
          { from: 'LED jaune · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La LED jaune est reliée à D9 par sa résistance 220 Ω.',
          'Sa cathode arrive sur le rail −.',
          'Les colonnes de la LED jaune sont différentes de celles de la LED rouge.',
        ],
        tip: 'Les deux LED doivent avoir la même luminosité : garde la même valeur de résistance (220 Ω) pour les deux.',
        troubles: [
          {
            q: 'Les deux LED s\'allument en même temps',
            a: 'Vérifie que D9 et D10 ne sont pas reliés à la même colonne de la breadboard.',
          },
        ],
      },
      {
        id: 'buzzer',
        title: 'Poser et câbler le buzzer actif',
        intro:
          "Plante le buzzer sur la breadboard, en repérant sa patte + (la plus longue) et sa patte −. Relie la patte + à D8 et la patte − au rail −. Le buzzer actif sonne dès que D8 passe à HIGH.",
        parts: [{ id: 'buzzer-on', qty: 1 }],
        wires: [
          { from: 'Buzzer actif · patte + (longue)', to: 'Arduino · D8', color: 'orange' },
          { from: 'Buzzer actif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La patte + du buzzer arrive sur D8.',
          'La patte − arrive sur le rail −.',
          'Le buzzer est bien un buzzer actif (il n\'a pas besoin de tone()).',
        ],
        tip: "Le buzzer actif du kit se branche directement sur une broche numérique : pas besoin de transistor pour ce petit modèle.",
        troubles: [
          {
            q: 'Le buzzer ne fait aucun bruit',
            a: "Vérifie la polarité (+ sur D8, − sur le rail −) et que c'est bien le buzzer actif et pas le passif. Un buzzer passif ne sonne pas avec digitalWrite.",
          },
          {
            q: 'Le buzzer grésille en continu',
            a: "Le code fait sonner le buzzer seulement en alternance avec la LED rouge. Vérifie que le fil de commande est bien sur D8 et pas sur 5V.",
          },
        ],
      },
      {
        id: 'bouton',
        title: 'Poser et câbler le bouton',
        intro:
          "Plante le bouton à cheval sur la gorge centrale. Relie une patte à D2 et une patte en diagonale au rail −. Le code utilise INPUT_PULLUP : au repos D2 lit HIGH, et un appui le fait passer à LOW.",
        parts: [{ id: 'button', qty: 1 }],
        wires: [
          { from: 'Bouton · patte 1', to: 'Arduino · D2', color: 'green' },
          { from: 'Bouton · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le bouton est à cheval sur la gorge centrale.',
          'Les deux fils sont sur des pattes en diagonale.',
          'Le fil vert arrive sur D2, le fil noir sur le rail −.',
        ],
        tip: 'Un appui = alarme en marche ; un deuxième appui = alarme arrêtée.',
        troubles: [
          {
            q: 'L\'alarme s\'arrête et repart toute seule',
            a: "Le bouton est peut-être mal enfoncé ou les fils touchent une patte du même côté. Replace le bouton et vérifie qu'il chevauche bien la gorge.",
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le programme depuis PinPilot dans un nouveau croquis de l'IDE Arduino, choisis la carte Arduino Uno et le bon port, puis téléverse. Aucune bibliothèque n'est nécessaire.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte Arduino Uno et le port sont sélectionnés.',
          'Le téléversement se termine sans message d\'erreur.',
        ],
        tip: "Si tu ne vois pas le port, débranche puis rebranche le câble USB et rouvre le menu Outils → Port.",
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Ferme le moniteur série, vérifie le câble USB et choisis de nouveau le port dans Outils → Port.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Tester le gyrophare',
        intro:
          "Une fois le code téléversé, appuie sur le bouton : les LED rouge et jaune clignotent en alternance et le buzzer sonne en rythme. Appuie une seconde fois pour tout arrêter.",
        parts: [
          { id: 'led-red', qty: 1 },
          { id: 'led-yellow', qty: 1 },
          { id: 'buzzer-on', qty: 1 },
          { id: 'button', qty: 1 },
        ],
        wires: [],
        checks: [
          'Au repos, toutes les LED et le buzzer sont éteints.',
          'Un appui déclenche l\'alternance rouge / jaune et le son.',
          'Un second appui arrête immédiatement le gyrophare.',
        ],
        tip: 'Pour un clignotement plus rapide ou plus lent, change DEMI_PERIODE (150 ms par défaut) en haut du code.',
        troubles: [
          {
            q: 'La LED jaune s\'allume en même temps que la rouge',
            a: 'Vérifie les fils D9 et D10 : chaque LED doit avoir sa propre broche et sa propre résistance.',
          },
          {
            q: 'Le buzzer sonne mais les LED ne clignotent pas',
            a: 'Vérifie les cathodes des LED sur le rail − et les résistances sur D9 et D10.',
          },
          {
            q: 'Le bouton ne réagit pas',
            a: "Vérifie que les fils sont sur deux pattes en diagonale du bouton, et que le fil noir arrive bien sur le rail −.",
          },
        ],
      },
    ],
  },

  'compteur-binaire': {
    utility:
      "Pour comprendre comment un ordinateur compte : chaque appui sur le bouton affiche le nombre suivant en binaire sur trois LED, de 0 à 7. Un support visuel idéal pour réviser les puissances de deux.",
    learn: [
      'Écrire un nombre en binaire (bits de poids 1, 2 et 4)',
      'Utiliser les opérateurs modulo et division entière',
      'Lire un bouton et détecter un seul appui par pression',
      'Allumer une LED selon la valeur d’un bit (HIGH / LOW)',
    ],
    intro:
      "Chaque appui sur le bouton augmente un compteur de 1, affiché en binaire sur trois LED. De 0 à 7, tu apprends sans t'en rendre compte comment un ordinateur compte avec des 0 et des 1.",
    libraries: [],
    code: `/*
  PinPilot — Compteur binaire à 3 LED
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, LED verte (D8), LED jaune (D9),
             LED rouge (D10), bouton (D2), 3 résistances 220 Ω
  Aucune bibliothèque à installer.

  Fonctionnement :
  - Chaque appui sur le bouton augmente le compteur de 1, de 0 à 7,
    puis revient à 0 après 7.
  - Les LED affichent le nombre en binaire :
      LED verte (D8)  = 1
      LED jaune (D9)  = 2
      LED rouge (D10) = 4
    Exemple : 5 = LED rouge (4) + LED verte (1) allumées.
  - Bouton lu en INPUT_PULLUP : appuyé = niveau BAS.
*/

// ---------- Broches ----------
const int LED_BIT0 = 8;  // poids 1
const int LED_BIT1 = 9;  // poids 2
const int LED_BIT2 = 10; // poids 4
const int BOUTON = 2;

int compteur = 0;
bool etatBoutonPrecedent = HIGH;
unsigned long dernierChangementBouton = 0;

void afficherCompteur() {
  digitalWrite(LED_BIT0, (compteur & 1) ? HIGH : LOW);
  digitalWrite(LED_BIT1, (compteur & 2) ? HIGH : LOW);
  digitalWrite(LED_BIT2, (compteur & 4) ? HIGH : LOW);
}

void setup() {
  pinMode(LED_BIT0, OUTPUT);
  pinMode(LED_BIT1, OUTPUT);
  pinMode(LED_BIT2, OUTPUT);
  pinMode(BOUTON, INPUT_PULLUP);
  afficherCompteur(); // affiche 0 : toutes les LED sont éteintes
}

void loop() {
  unsigned long maintenant = millis();

  // Bouton avec anti-rebond de 30 ms.
  bool bouton = digitalRead(BOUTON);
  if (bouton != etatBoutonPrecedent && maintenant - dernierChangementBouton > 30) {
    dernierChangementBouton = maintenant;
    etatBoutonPrecedent = bouton;
    if (bouton == LOW) {
      compteur = (compteur + 1) % 8; // 0, 1, 2, ... 7, puis 0
      afficherCompteur();
    }
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + (rouge) et − (bleu) et la gorge centrale. Prépare les trois LED (verte, jaune, rouge) et leurs trois résistances 220 Ω.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as préparé les trois LED et trois résistances 220 Ω.',
          'Les rails + et − sont repérés.',
        ],
        tip: 'Pour ce projet, la LED verte représente le bit de poids 1, la jaune le poids 2 et la rouge le poids 4. Retiens cet ordre pour lire le compteur.',
        troubles: [
          {
            q: 'Je n\'ai que deux LED ?',
            a: 'Le kit contient plusieurs LED de chaque couleur. Vérifie dans l\'inventaire PinPilot la quantité disponible.',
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
        tip: 'Le rail − servira à toutes les cathodes des LED.',
        troubles: [
          {
            q: 'Aucune LED ne s\'allume',
            a: 'Vérifie le fil 5V / GND et le câble USB.',
          },
        ],
      },
      {
        id: 'leds-poser',
        title: 'Poser les trois LED et leurs résistances',
        intro:
          "Aligne les trois LED sur la breadboard, de gauche à droite : verte, jaune, rouge. Pour chacune, plante une résistance 220 Ω entre la colonne de l'anode (patte longue) et une colonne libre à sa gauche. Les cathodes (pattes courtes) iront au rail −.",
        parts: [
          { id: 'led-green', qty: 1 },
          { id: 'led-yellow', qty: 1 },
          { id: 'led-red', qty: 1 },
          { id: 'resistor', qty: 3 },
        ],
        wires: [],
        checks: [
          'Les trois LED sont plantées avec l\'anode (patte longue) à gauche.',
          'Chaque LED a sa résistance 220 Ω sur la colonne de l\'anode.',
          'Les trois colonnes de LED sont bien séparées.',
        ],
        tip: 'Prends trois résistances 220 Ω (rouge, rouge, marron) : une par LED, comme pour un feu tricolore.',
        troubles: [
          {
            q: 'Les LED sont trop serrées et les pattes se touchent',
            a: 'Espace-les de deux ou trois colonnes : la breadboard est assez large.',
          },
        ],
      },
      {
        id: 'leds-cabler',
        title: 'Relier les LED aux broches D8, D9 et D10',
        intro:
          "Relie chaque résistance à sa broche : la LED verte à D8, la LED jaune à D9, la LED rouge à D10. Relie ensuite les trois cathodes au rail − avec des fils noirs.",
        parts: [{ id: 'wires-mm', qty: 9 }],
        wires: [
          { from: 'Arduino · D8', to: 'Résistance 220 Ω (LED verte) · patte libre', color: 'green' },
          { from: 'Résistance 220 Ω (LED verte) · autre patte', to: 'LED verte · anode (patte longue)', color: 'red' },
          { from: 'LED verte · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D9', to: 'Résistance 220 Ω (LED jaune) · patte libre', color: 'yellow' },
          { from: 'Résistance 220 Ω (LED jaune) · autre patte', to: 'LED jaune · anode (patte longue)', color: 'yellow' },
          { from: 'LED jaune · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D10', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'D8 → résistance → anode de la LED verte.',
          'D9 → résistance → anode de la LED jaune.',
          'D10 → résistance → anode de la LED rouge.',
          'Les trois cathodes arrivent sur le rail −.',
        ],
        tip: 'Vérifie deux fois les broches : D8 = 1, D9 = 2, D10 = 4. C\'est ce qui permet de lire le nombre en binaire.',
        troubles: [
          {
            q: 'Les LED s\'allument dans le désordre',
            a: 'Une résistance est peut-être reliée à la mauvaise broche. Suis le tableau depuis l\'Arduino jusqu\'à chaque LED.',
          },
        ],
      },
      {
        id: 'bouton',
        title: 'Poser et câbler le bouton',
        intro:
          "Plante le bouton à cheval sur la gorge centrale. Relie une patte à D2 et une patte en diagonale au rail −. Le code utilise INPUT_PULLUP : un appui fait passer D2 de HIGH à LOW.",
        parts: [{ id: 'button', qty: 1 }],
        wires: [
          { from: 'Bouton · patte 1', to: 'Arduino · D2', color: 'green' },
          { from: 'Bouton · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le bouton est à cheval sur la gorge centrale.',
          'Les fils sont sur des pattes en diagonale.',
          'D2 et le rail − sont bien reliés au bouton.',
        ],
        tip: 'Le code compte les appuis avec un anti-rebond de 30 ms : un seul appui ajoute 1, même si le contact vibre un peu.',
        troubles: [
          {
            q: 'Le compteur saute de plusieurs nombres à chaque appui',
            a: 'Vérifie les pattes du bouton (deux pattes en diagonale) et que le fil noir ne touche pas le fil vert.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le code dans un nouveau croquis de l'IDE Arduino, sélectionne la carte Arduino Uno et le port, puis téléverse. Aucune bibliothèque n'est nécessaire.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Après le téléversement, le compteur redémarre à 0 : toutes les LED sont éteintes.',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Compter en binaire',
        intro:
          "Appuie plusieurs fois sur le bouton en comptant les appuis. À chaque appui, additionne les valeurs des LED allumées : verte = 1, jaune = 2, rouge = 4. Après 7, le compteur revient à 0.",
        parts: [
          { id: 'led-green', qty: 1 },
          { id: 'led-yellow', qty: 1 },
          { id: 'led-red', qty: 1 },
          { id: 'button', qty: 1 },
        ],
        wires: [],
        checks: [
          '0 appui : aucune LED allumée.',
          '1 appui : LED verte seule. 2 appuis : LED jaune seule. 3 appuis : verte + jaune.',
          '7 appuis : les trois LED allumées (4 + 2 + 1). 8 appuis : retour à 0.',
        ],
        tip: 'Défi : sans regarder le code, devine l\'allumage des LED pour 5 (rouge + verte) ou 6 (rouge + jaune).',
        troubles: [
          {
            q: 'Une LED ne s\'allume jamais',
            a: 'Vérifie son sens (anode vers la résistance, cathode vers le rail −) et sa broche (D8, D9 ou D10).',
          },
          {
            q: 'Le compteur s\'arrête à 3 ou revient à 0 trop tôt',
            a: 'Le code fait (compteur + 1) % 8 : le retour à 0 après 7 est normal.',
          },
        ],
      },
    ],
  },

  'boite-musique': {
    utility:
      "Pour offrir une petite boîte à musique ou animer une vitrine : un appui sur le bouton joue une comptine sur le buzzer passif et fait défiler les LED en rythme. Tu peux changer les notes dans le code pour jouer un autre air.",
    learn: [
      'Produire une note avec un buzzer passif et tone()',
      'Écrire une mélodie avec des fréquences et des durées',
      'Synchroniser des LED avec un rythme (chenillard)',
      'Structurer un programme avec des tableaux et une boucle for',
    ],
    intro:
      "Un appui sur le bouton lance une petite mélodie sur le buzzer passif, avec un chenillard de LED qui suit le rythme. Les notes sont écrites directement dans le code : tu peux les modifier pour jouer une autre comptine.",
    libraries: [],
    code: `/*
  PinPilot — Boîte à musique à bouton
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, buzzer passif (D8), LED rouge (D9),
             LED verte (D10), LED bleue (D11), bouton (D2),
             3 résistances 220 Ω
  Aucune bibliothèque à installer : la fonction tone() du cœur Arduino
  génère les fréquences.

  Fonctionnement :
  - Un appui sur le bouton lance la mélodie « Au clair de la lune ».
  - Le buzzer passif joue les notes ; la LED rouge, la verte et la
    bleue s'allument tour à tour pour suivre le rythme.
  - Un nouvel appui relance la mélodie depuis le début.
*/

// ---------- Broches ----------
const int BUZZER = 8;
const int LED_ROUGE = 9;
const int LED_VERTE = 10;
const int LED_BLEUE = 11;
const int BOUTON = 2;

// ---------- Fréquences des notes (Hz) ----------
const int DO4 = 262;
const int RE4 = 294;
const int MI4 = 330;
const int FA4 = 349;
const int SOL4 = 392;
const int LA4 = 440;
const int SI4 = 494;
const int DO5 = 523;

// ---------- Mélodie : notes et durées (ms) ----------
const int MELODIE[] = {
  DO4, DO4, DO4, RE4, MI4, MI4, RE4,
  DO4, DO4, DO4, RE4, MI4, MI4, RE4,
  DO4, DO4, DO4, RE4, MI4, MI4, RE4, DO4,
};
const int DUREES[] = {
  300, 300, 300, 300, 300, 300, 600,
  300, 300, 300, 300, 300, 300, 600,
  300, 300, 300, 300, 300, 300, 300, 600,
};
const int NB_NOTES = sizeof(MELODIE) / sizeof(MELODIE[0]);

bool enLecture = false;
int noteCourante = 0;
unsigned long prochaineNote = 0;
bool etatBoutonPrecedent = HIGH;
unsigned long dernierChangementBouton = 0;

void eteindreLeds() {
  digitalWrite(LED_ROUGE, LOW);
  digitalWrite(LED_VERTE, LOW);
  digitalWrite(LED_BLEUE, LOW);
}

void afficherLedDeLaNote(int index) {
  digitalWrite(LED_ROUGE, index % 3 == 0 ? HIGH : LOW);
  digitalWrite(LED_VERTE, index % 3 == 1 ? HIGH : LOW);
  digitalWrite(LED_BLEUE, index % 3 == 2 ? HIGH : LOW);
}

void jouerNote(int index, unsigned long maintenant) {
  tone(BUZZER, MELODIE[index]);
  afficherLedDeLaNote(index);
  prochaineNote = maintenant + DUREES[index];
}

void arreterMelodie() {
  noTone(BUZZER);
  eteindreLeds();
  enLecture = false;
}

void setup() {
  pinMode(BUZZER, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_BLEUE, OUTPUT);
  pinMode(BOUTON, INPUT_PULLUP);
  eteindreLeds();
}

void loop() {
  unsigned long maintenant = millis();

  // Bouton : un appui lance la mélodie depuis le début.
  bool bouton = digitalRead(BOUTON);
  if (bouton != etatBoutonPrecedent && maintenant - dernierChangementBouton > 30) {
    dernierChangementBouton = maintenant;
    etatBoutonPrecedent = bouton;
    if (bouton == LOW) {
      noteCourante = 0;
      enLecture = true;
      jouerNote(0, maintenant);
    }
  }

  // Passage à la note suivante, sans bloquer le bouton.
  if (enLecture && maintenant >= prochaineNote) {
    noteCourante++;
    if (noteCourante >= NB_NOTES) arreterMelodie();
    else jouerNote(noteCourante, maintenant);
  }
}`,
    steps: [
      {
        id: 'preparer',
        title: 'Préparer le poste',
        intro:
          "Débranche l'USB et pose l'Arduino à plat à côté de la breadboard. Repère les rails + et − et la gorge centrale. Vérifie que tu as le buzzer passif : il est souvent recouvert d'un petit autocollant à retirer pour que le son sorte librement.",
        parts: [
          { id: 'uno', qty: 1 },
          { id: 'breadboard', qty: 1 },
        ],
        wires: [],
        checks: [
          'L\'Arduino est débranché et posé à plat.',
          'Tu as identifié le buzzer passif (celui qui a besoin de tone()).',
          'Si un autocollant recouvre le buzzer, tu l\'as retiré.',
        ],
        tip: 'Le buzzer passif contient une petite membrane : il ne produit un son que si on lui envoie une fréquence avec tone().',
        troubles: [
          {
            q: 'Le buzzer ne sonne pas une fois branché',
            a: 'Vérifie que c\'est bien le buzzer passif et que la fonction tone() du code est bien utilisée avec la broche 8.',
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
        tip: 'Le buzzer et les LED partagent le même rail −.',
        troubles: [
          {
            q: 'Rien ne fonctionne',
            a: 'Vérifie l\'alimentation de la breadboard et le câble USB.',
          },
        ],
      },
      {
        id: 'leds',
        title: 'Poser et câbler les trois LED',
        intro:
          "Plante les LED rouge, verte et bleue sur la breadboard (anode à gauche, cathode à droite). Chaque anode passe par une résistance 220 Ω jusqu'à sa broche : rouge → D9, verte → D10, bleue → D11. Les trois cathodes vont au rail −.",
        parts: [
          { id: 'led-red', qty: 1 },
          { id: 'led-green', qty: 1 },
          { id: 'led-blue', qty: 1 },
          { id: 'resistor', qty: 3 },
        ],
        wires: [
          { from: 'Arduino · D9', to: 'Résistance 220 Ω (LED rouge) · patte libre', color: 'orange' },
          { from: 'Résistance 220 Ω (LED rouge) · autre patte', to: 'LED rouge · anode (patte longue)', color: 'red' },
          { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D10', to: 'Résistance 220 Ω (LED verte) · patte libre', color: 'green' },
          { from: 'Résistance 220 Ω (LED verte) · autre patte', to: 'LED verte · anode (patte longue)', color: 'red' },
          { from: 'LED verte · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
          { from: 'Arduino · D11', to: 'Résistance 220 Ω (LED bleue) · patte libre', color: 'blue' },
          { from: 'Résistance 220 Ω (LED bleue) · autre patte', to: 'LED bleue · anode (patte longue)', color: 'red' },
          { from: 'LED bleue · cathode (patte courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Chaque LED a sa résistance 220 Ω.',
          'D9 → LED rouge, D10 → LED verte, D11 → LED bleue.',
          'Les trois cathodes arrivent sur le rail −.',
        ],
        tip: 'Le chenillard allume les LED dans l\'ordre rouge → verte → bleue, une par note.',
        troubles: [
          {
            q: 'Deux LED s\'allument en même temps',
            a: 'Vérifie que chaque anode est sur une colonne différente et que les fils D9, D10 et D11 ne se touchent pas.',
          },
        ],
      },
      {
        id: 'buzzer',
        title: 'Poser et câbler le buzzer passif',
        intro:
          "Plante le buzzer passif sur la breadboard. Relie sa patte + (longue ou marquée +) à D8 et sa patte − au rail −. C'est tone() dans le code qui enverra la fréquence de chaque note.",
        parts: [{ id: 'buzzer-passive', qty: 1 }],
        wires: [
          { from: 'Buzzer passif · patte + (longue)', to: 'Arduino · D8', color: 'orange' },
          { from: 'Buzzer passif · patte − (courte)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'La patte + arrive sur D8.',
          'La patte − arrive sur le rail −.',
          'Le buzzer est bien le modèle passif.',
        ],
        tip: 'Le volume est fixé par la fréquence et le temps de jeu ; tu peux atténuer le son en ajoutant une résistance de 100 Ω en série si besoin.',
        troubles: [
          {
            q: 'Aucun son ne sort',
            a: 'Vérifie la polarité du buzzer et que c\'est bien le passif. Si tu as branché le buzzer actif, le code tone() ne le fera pas chanter correctement.',
          },
        ],
      },
      {
        id: 'bouton',
        title: 'Poser et câbler le bouton',
        intro:
          "Plante le bouton à cheval sur la gorge centrale, avec une patte sur D2 et une patte en diagonale au rail −. Le code utilise INPUT_PULLUP : au repos D2 lit HIGH, un appui le fait passer à LOW.",
        parts: [{ id: 'button', qty: 1 }],
        wires: [
          { from: 'Bouton · patte 1', to: 'Arduino · D2', color: 'green' },
          { from: 'Bouton · patte 2 (en diagonale)', to: 'Rail − du haut (ligne bleue)', color: 'black' },
        ],
        checks: [
          'Le bouton est à cheval sur la gorge centrale.',
          'Les deux fils sont sur des pattes en diagonale.',
          'D2 et le rail − sont reliés au bouton.',
        ],
        tip: 'Un appui relance la mélodie depuis le début, même si elle est déjà en cours.',
        troubles: [
          {
            q: 'La mélodie démarre toute seule',
            a: 'Le fil de D2 est peut-être à la masse en permanence : vérifie que le bouton n\'est pas enfoncé et que les fils sont bien sur deux pattes différentes.',
          },
        ],
      },
      {
        id: 'code',
        title: 'Téléverser le code',
        intro:
          "Copie le programme dans un nouveau croquis de l'IDE Arduino, choisis la carte Arduino Uno et le port, puis téléverse. Aucune bibliothèque n'est nécessaire : tone() et noTone() sont inclus dans le cœur Arduino.",
        parts: [{ id: 'uno', qty: 1 }],
        wires: [],
        checks: [
          'Le code compile sans erreur.',
          'La carte et le port sont sélectionnés.',
          'Le téléversement se termine correctement.',
        ],
        tip: 'Après le téléversement, appuie sur le bouton : la mélodie dure environ 8 secondes.',
        troubles: [
          {
            q: 'Le téléversement échoue',
            a: 'Vérifie le câble USB, le port et ferme le moniteur série.',
          },
        ],
      },
      {
        id: 'test',
        title: 'Écouter et personnaliser la mélodie',
        intro:
          "Appuie sur le bouton : les notes s'enchaînent et les LED défilent en rouge, vert, bleu. Pour changer de comptine, remplace les valeurs de MELODIE et de DUREES en haut du code par d'autres notes (DO4, RE4, MI4…) et durées en millisecondes.",
        parts: [
          { id: 'buzzer-passive', qty: 1 },
          { id: 'led-red', qty: 1 },
          { id: 'led-green', qty: 1 },
          { id: 'led-blue', qty: 1 },
          { id: 'button', qty: 1 },
        ],
        wires: [],
        checks: [
          'Un appui lance la mélodie depuis le début.',
          'Les LED rouge, verte et bleue s\'allument tour à tour.',
          'À la fin de la mélodie, le son s\'arrête et les LED s\'éteignent.',
        ],
        tip: 'Pour jouer plus lentement, multiplie toutes les durées par 1,5 (par exemple 300 → 450). Les deux tableaux MELODIE et DUREES doivent avoir le même nombre de valeurs.',
        troubles: [
          {
            q: 'Le son est très faible ou grésille',
            a: 'Vérifie que le buzzer est bien un buzzer passif et qu\'il est branché sur D8 et le rail −. Certains buzzers ont un autocollant à retirer.',
          },
          {
            q: 'La mélodie s\'arrête au milieu',
            a: 'Vérifie que le tableau DUREES contient autant de valeurs que MELODIE. Sinon, le code lit des durées au hasard.',
          },
        ],
      },
    ],
  },
}
