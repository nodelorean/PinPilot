// Catalogue de pièces du kit ELEGOO UNO R3 Super Starter Kit
// et projet de démonstration « Station météo murale déclenchée par présence ».

export const parts = [
  // Cartes & support
  {
    id: 'uno',
    name: 'Arduino UNO R3',
    category: 'Cartes & support',
    qty: 1,
    art: 'arduino',
    desc: "La carte qui exécute ton code. Elle fournit le 5 V aux composants et lit les capteurs.",
  },
  {
    id: 'breadboard',
    name: 'Breadboard 830 points',
    category: 'Cartes & support',
    qty: 1,
    art: 'breadboard',
    desc: "La platine sans soudure. Les deux longues rangées du haut et du bas servent de rails d'alimentation.",
  },
  {
    id: 'power',
    name: "Module d'alimentation",
    category: 'Cartes & support',
    qty: 1,
    art: 'power',
    desc: "Se branche sur la breadboard et fournit du 3,3 V ou du 5 V à partir de la pile 9 V.",
  },

  // Câbles
  {
    id: 'wires-mm',
    name: 'Fils mâle-mâle',
    category: 'Câbles',
    qty: 65,
    art: 'wires',
    desc: "Les câbles courts qui relient l'Arduino, la breadboard et les composants.",
  },
  {
    id: 'wires-fm',
    name: 'Fils femelle-mâle',
    category: 'Câbles',
    qty: 10,
    art: 'wiresFm',
    desc: "Pratiques pour brancher un module directement sur les broches de l'Arduino.",
  },

  // Affichage
  {
    id: 'lcd',
    name: 'Écran LCD 1602',
    category: 'Affichage',
    qty: 1,
    art: 'lcd',
    desc: "Affiche 2 lignes de 16 caractères. Dans ce projet, il est câblé en mode 4 bits sur les broches 7 à 12.",
  },
  {
    id: 'seg1',
    name: 'Afficheur 7 segments — 1 chiffre',
    category: 'Affichage',
    qty: 1,
    art: 'seg1',
    desc: "Affiche un chiffre ou une lettre, en rouge sur fond noir.",
  },
  {
    id: 'seg4',
    name: 'Afficheur 7 segments — 4 chiffres',
    category: 'Affichage',
    qty: 1,
    art: 'seg4',
    desc: "Quatre chiffres pour un compteur, une horloge ou un thermomètre.",
  },

  // Capteurs
  {
    id: 'dht',
    name: 'Capteur DHT11',
    category: 'Capteurs',
    qty: 1,
    art: 'dht',
    desc: "Mesure la température et l'humidité de l'air. Une seule broche de données suffit.",
  },
  {
    id: 'hcsr',
    name: 'Capteur à ultrasons HC-SR04',
    category: 'Capteurs',
    qty: 1,
    art: 'hcsr',
    desc: "Mesure une distance de 2 cm à 4 m grâce aux ultrasons. Idéal pour détecter une présence.",
  },
  {
    id: 'ldr',
    name: 'Photorésistance',
    category: 'Capteurs',
    qty: 2,
    art: 'ldr',
    desc: "Sa résistance baisse quand la lumière augmente. Parfaite pour un détecteur de luminosité.",
  },

  // Entrées
  {
    id: 'joystick',
    name: 'Joystick',
    category: 'Entrées',
    qty: 1,
    art: 'joystick',
    desc: "Un axe horizontal, un axe vertical et un bouton. Deux entrées analogiques et une numérique.",
  },
  {
    id: 'ir',
    name: 'Récepteur infrarouge + télécommande',
    category: 'Entrées',
    qty: 1,
    art: 'ir',
    desc: "Reçoit les signaux de la petite télécommande fournie dans le kit.",
  },
  {
    id: 'button',
    name: 'Bouton poussoir',
    category: 'Entrées',
    qty: 5,
    art: 'button',
    desc: "Un appui envoie un signal. À utiliser avec une résistance de rappel de 10 kΩ.",
  },
  {
    id: 'pot',
    name: 'Potentiomètre 10 kΩ',
    category: 'Entrées',
    qty: 1,
    art: 'pot',
    desc: "Un axe rotatif qui fait varier une tension. Ici, il règle le contraste de l'écran LCD.",
  },

  // Actionneurs
  {
    id: 'servo',
    name: 'Servomoteur SG90',
    category: 'Actionneurs',
    qty: 1,
    art: 'servo',
    desc: "Tourne de 0 à 180° selon le signal reçu. Pratique pour ouvrir un clapet ou une petite porte.",
  },
  {
    id: 'relay',
    name: 'Module relais 5 V',
    category: 'Actionneurs',
    qty: 1,
    art: 'relay',
    desc: "Un interrupteur commandé par l'Arduino pour piloter un appareil séparé.",
  },
  {
    id: 'motor',
    name: 'Moteur DC + hélice',
    category: 'Actionneurs',
    qty: 1,
    art: 'motor',
    desc: "Un petit moteur de 3 à 6 V. Il se pilote avec un transistor ou le circuit L293D.",
  },

  // LED & composants
  {
    id: 'led-red',
    name: 'LED rouge',
    category: 'LED & composants',
    qty: 5,
    art: 'led',
    color: 'red',
    desc: "La LED d'alerte par excellence. La patte longue est l'anode (+), la patte courte la cathode (−).",
  },
  {
    id: 'led-green',
    name: 'LED verte',
    category: 'LED & composants',
    qty: 5,
    art: 'led',
    color: 'green',
    desc: "Pour signaler que tout va bien.",
  },
  {
    id: 'led-yellow',
    name: 'LED jaune',
    category: 'LED & composants',
    qty: 5,
    art: 'led',
    color: 'yellow',
    desc: "Pour un état intermédiaire ou un avertissement.",
  },
  {
    id: 'led-blue',
    name: 'LED bleue',
    category: 'LED & composants',
    qty: 5,
    art: 'led',
    color: 'blue',
    desc: "Un témoin lumineux discret.",
  },
  {
    id: 'led-rgb',
    name: 'LED RVB',
    category: 'LED & composants',
    qty: 1,
    art: 'led',
    color: 'rgb',
    desc: "Trois LED dans un même boîtier : rouge, verte et bleue. Quatre pattes à câbler.",
  },
  {
    id: 'resistor',
    name: 'Résistances',
    category: 'LED & composants',
    qty: 120,
    art: 'resistor',
    desc: "De 10 Ω à 1 MΩ. Pour protéger une LED, prends 220 Ω (rouge, rouge, marron) ; pour un bouton, 10 kΩ.",
  },
  {
    id: 'buzzer-on',
    name: 'Buzzer actif',
    category: 'LED & composants',
    qty: 1,
    art: 'buzzer',
    desc: "Il sonne dès qu'on l'alimente. Simple pour une alarme.",
  },
  {
    id: 'buzzer-passive',
    name: 'Buzzer passif',
    category: 'LED & composants',
    qty: 1,
    art: 'buzzer',
    desc: "Il faut lui envoyer une fréquence pour qu'il sonne : idéal pour jouer une mélodie.",
  },
  {
    id: 'chip',
    name: 'Circuit 74HC595',
    category: 'LED & composants',
    qty: 1,
    art: 'chip',
    desc: "Un démultiplexeur : 3 broches de l'Arduino pilotent 8 sorties.",
  },
]

// Pièces bonus (hors kit ELEGOO) : bibliothèque 3D pour découvrir d'autres composants.
// Elles ne comptent ni dans l'inventaire du kit ni dans les projets.
export const extraCategory = 'Bonus hors kit'

export const extraParts = [
  {
    id: 'oled',
    name: 'Écran OLED 0,96" I2C',
    category: extraCategory,
    bonus: true,
    art: 'oled',
    desc: "Petit écran 128 × 64 pixels qui se branche sur deux broches de données. Quatre broches : GND, VCC, SCL et SDA.",
  },
  {
    id: 'pir',
    name: 'Capteur de mouvement PIR HC-SR501',
    category: extraCategory,
    bonus: true,
    art: 'pir',
    desc: "Détecte les mouvements de chaleur jusqu'à 7 m. Trois broches : VCC, OUT et GND. OUT passe au niveau haut quand il détecte quelqu'un.",
  },
  {
    id: 'dht22',
    name: 'Capteur DHT22 (AM2302)',
    category: extraCategory,
    bonus: true,
    art: 'dht22',
    desc: "Version plus précise du DHT11 : température de −40 à 80 °C et humidité de 0 à 100 %. Trois broches : VCC, DATA et GND.",
  },
  {
    id: 'rotary',
    name: 'Encodeur rotatif KY-040',
    category: extraCategory,
    bonus: true,
    art: 'rotary',
    desc: "Un bouton qu'on tourne sans butée, avec un appui poussoir intégré. Cinq broches : CLK, DT, SW, + et GND.",
  },
  {
    id: 'soil',
    name: "Capteur d'humidité du sol",
    category: extraCategory,
    bonus: true,
    art: 'soil',
    desc: "Deux lames en cuivre plantées dans la terre mesurent l'humidité. Quatre broches : VCC, GND, DO (tout ou rien) et AO (valeur analogique).",
  },
  {
    id: 'stepper',
    name: 'Moteur pas-à-pas 28BYJ-48',
    category: extraCategory,
    bonus: true,
    art: 'stepper',
    desc: "Un moteur qui tourne par petits pas précis. Il se commande avec le module ULN2003 et sa prise à 5 fils.",
  },
  {
    id: 'uln2003',
    name: 'Module driver ULN2003',
    category: extraCategory,
    bonus: true,
    art: 'uln2003',
    desc: "Amplifie les signaux de l'Arduino pour faire tourner le moteur pas-à-pas. Broches : IN1 à IN4, VCC et GND.",
  },
  {
    id: 'transistor',
    name: 'Transistor NPN 2N2222',
    category: extraCategory,
    bonus: true,
    art: 'transistor',
    desc: "Un interrupteur électronique qui laisse passer un courant plus fort que celui d'une broche Arduino. Face plate vers soi : É (émetteur), B (base), C (collecteur).",
  },
  {
    id: 'capacitor',
    name: 'Condensateur électrolytique 470 µF',
    category: extraCategory,
    bonus: true,
    art: 'capacitor',
    desc: "Stocke un peu d'énergie pour lisser l'alimentation. La patte la plus longue est le +, le bandeau gris marque le −.",
  },
  {
    id: 'diode',
    name: 'Diode 1N4007',
    category: extraCategory,
    bonus: true,
    art: 'diode',
    desc: "Laisse passer le courant dans un seul sens. L'anneau argenté marque la cathode (−).",
  },
  {
    id: 'pi',
    name: 'Carte type Raspberry Pi (single-board computer)',
    category: extraCategory,
    bonus: true,
    art: 'pi',
    desc: "Un ordinateur complet de la taille d'une carte de crédit, avec 40 broches GPIO. Utile pour comparer avec l'Arduino : ici, on programme un système complet, pas seulement une boucle.",
  },
]

export const partsById = Object.fromEntries(parts.map((p) => [p.id, p]))

export const categories = [...new Set(parts.map((p) => p.category))]

export const wireColors = {
  red: { label: 'Rouge', hex: '#dc2626' },
  black: { label: 'Noir', hex: '#1c1f26' },
  yellow: { label: 'Jaune', hex: '#eab308' },
  orange: { label: 'Orange', hex: '#ea580c' },
  green: { label: 'Vert', hex: '#16a34a' },
  blue: { label: 'Bleu', hex: '#2563eb' },
  white: { label: 'Blanc', hex: '#f1f5f9' },
}

const code = `/*
  PinPilot — Station météo murale déclenchée par présence
  ------------------------------------------------------------------
  Matériel : Arduino UNO R3, LCD 1602, DHT11, HC-SR04,
             LED verte (D5), LED jaune (D6), LED rouge (D13)
  Bibliothèques : LiquidCrystal (incluse dans l'IDE Arduino)
                  DHT sensor library (Adafruit)
                  Adafruit Unified Sensor (Adafruit)

  Fonctionnement :
  - Sans présence : l'écran affiche « En veille » et les LED sont éteintes.
  - Présence à moins d'1 m : l'écran montre la température et l'humidité.
      LED verte : température entre 18 et 27 °C
      LED jaune : température hors de cette plage
      LED rouge : le DHT11 ne répond pas (diagnostic à l'écran)
*/

#include <LiquidCrystal.h>
#include <DHT.h>

// ---------- Broches ----------
const uint8_t LCD_RS = 7, LCD_EN = 8;
const uint8_t LCD_D4 = 9, LCD_D5 = 10, LCD_D6 = 11, LCD_D7 = 12;

const uint8_t DHT_PIN  = 2;
const uint8_t TRIG_PIN = 3;
const uint8_t ECHO_PIN = 4;

const uint8_t LED_VERTE = 5;
const uint8_t LED_JAUNE = 6;
const uint8_t LED_ROUGE = 13;

// ---------- Réglages ----------
const uint8_t  DHT_TYPE    = DHT11;
const uint16_t PRESENCE_CM = 100;    // présence détectée sous 1 m
const float    TEMP_MIN    = 18.0;   // plage de confort en °C
const float    TEMP_MAX    = 27.0;

const unsigned long DHT_INTERVALLE = 2000;  // une mesure toutes les 2 s
const unsigned long MAINTIEN_ECRAN = 5000;  // 5 s d'affichage après le départ

LiquidCrystal lcd(LCD_RS, LCD_EN, LCD_D4, LCD_D5, LCD_D6, LCD_D7);
DHT dht(DHT_PIN, DHT_TYPE);

unsigned long dernierDHT = 0;
unsigned long dernierePresence = 0;
float temperature = NAN;
float humidite = NAN;
bool donneesValides = false;
bool capteurHS = false;

// Affiche un texte sur une ligne de l'écran, complété par des espaces
// pour effacer proprement l'ancien contenu.
void afficherLigne(uint8_t ligne, String texte) {
  while (texte.length() < 16) texte += ' ';
  lcd.setCursor(0, ligne);
  lcd.print(texte.substring(0, 16));
}

// Mesure la distance en centimètres. Renvoie NAN si aucun écho ne revient.
float mesurerDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // On attend le retour de l'écho, 30 ms maximum (environ 5 m).
  unsigned long duree = pulseIn(ECHO_PIN, HIGH, 30000);
  if (duree == 0) return NAN;

  // Vitesse du son : 343 m/s, soit 0,0343 cm par microseconde.
  // On divise par 2 car le son fait l'aller-retour.
  return duree * 0.0343 / 2.0;
}

void eteindreLEDs() {
  digitalWrite(LED_VERTE, LOW);
  digitalWrite(LED_JAUNE, LOW);
  digitalWrite(LED_ROUGE, LOW);
}

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_JAUNE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);

  lcd.begin(16, 2);
  lcd.print("Station meteo");
  lcd.setCursor(0, 1);
  lcd.print("Demarrage...");

  dht.begin();
  delay(1500);  // laisse le DHT11 se stabiliser
}

void loop() {
  // 1. Lire le DHT11 toutes les 2 secondes
  if (millis() - dernierDHT >= DHT_INTERVALLE) {
    dernierDHT = millis();
    float t = dht.readTemperature();
    float h = dht.readHumidity();

    if (isnan(t) || isnan(h)) {
      capteurHS = true;          // données invalides : diagnostic à l'écran
    } else {
      temperature = t;
      humidite = h;
      capteurHS = false;
      donneesValides = true;
    }
  }

  // 2. Chercher une présence devant le capteur à ultrasons
  float distance = mesurerDistance();
  if (!isnan(distance) && distance < PRESENCE_CM) {
    dernierePresence = millis();
  }
  bool reveil = dernierePresence > 0 &&
                (millis() - dernierePresence < MAINTIEN_ECRAN);

  // 3. Choisir la LED et le message affiché
  eteindreLEDs();

  if (capteurHS) {
    digitalWrite(LED_ROUGE, HIGH);
    afficherLigne(0, "Erreur DHT11");
    afficherLigne(1, "Verifier D2");
  } else if (!donneesValides) {
    afficherLigne(0, "Station meteo");
    afficherLigne(1, "Initialisation");
  } else if (!reveil) {
    afficherLigne(0, "Station meteo");
    afficherLigne(1, "En veille");
  } else {
    String mesures = "T:" + String(temperature, 1) + "C H:" + String(humidite, 0) + "%";
    if (temperature < TEMP_MIN || temperature > TEMP_MAX) {
      digitalWrite(LED_JAUNE, HIGH);
      afficherLigne(0, mesures);
      afficherLigne(1, temperature > TEMP_MAX ? "Trop chaud !" : "Trop frais !");
    } else {
      digitalWrite(LED_VERTE, HIGH);
      afficherLigne(0, mesures);
      afficherLigne(1, "Presence detectee");
    }
  }

  delay(150);
}
`

// Partage par QR code : actif sur le site en ligne (https://pinpilot.nonocars13.workers.dev/).
// Sur un serveur local, le lien pointerait vers 127.0.0.1 : la fenêtre de partage le signale.
export const shareStepEnabled = true

export const project = {
  id: 'station-meteo',
  title: 'Station météo murale déclenchée par présence',
  tagline:
    "Un afficheur mural qui s'allume quand quelqu'un approche, avec un code couleur de LED et un diagnostic à l'écran.",
  difficulty: 'Intermédiaire',
  duration: '≈ 1 h',
  partsSummary: ['Arduino UNO R3', 'LCD 1602', 'DHT11', 'HC-SR04', '3 LED', 'Potentiomètre'],
  parts: [
    { id: 'uno', qty: 1 },
    { id: 'breadboard', qty: 1 },
    { id: 'wires-mm', qty: 35 },
    { id: 'lcd', qty: 1 },
    { id: 'pot', qty: 1 },
    { id: 'resistor', qty: 4 },
    { id: 'dht', qty: 1 },
    { id: 'hcsr', qty: 1 },
    { id: 'led-green', qty: 1 },
    { id: 'led-yellow', qty: 1 },
    { id: 'led-red', qty: 1 },
  ],
  libraries: [
    { name: 'LiquidCrystal', by: 'incluse dans l’IDE Arduino', builtin: true },
    { name: 'DHT sensor library', by: 'Adafruit', builtin: false },
    { name: 'Adafruit Unified Sensor', by: 'Adafruit · dépendance', builtin: false },
  ],
  code,
  steps: [
    {
      id: 'preparer',
      hud: 'Préparer le poste',
      title: 'Préparer le poste et repérer les broches',
      intro:
        "Installe l'Arduino à plat, à côté de la breadboard, sans rien brancher. Repère les deux longs rails d'alimentation, en haut et en bas de la breadboard : une ligne rouge (rail +, le 5 V) et une ligne bleue (rail −, la masse) de chaque côté. Repère aussi la gorge centrale qui sépare les deux moitiés.",
      parts: [
        { id: 'uno', qty: 1 },
        { id: 'breadboard', qty: 1 },
      ],
      wires: [],
      checks: [
        "L'Arduino est posé à plat, à côté de la breadboard.",
        'Tu repères la ligne rouge (rail +, 5 V) et la ligne bleue (rail −, masse) de chaque côté.',
        'La breadboard est orientée avec la gorge centrale horizontale.',
      ],
      tip: "Sur une breadboard 830 points, chaque rangée de 5 trous est reliée. Les colonnes ne sont jamais reliées entre elles.",
      troubles: [
        {
          q: 'Je ne vois pas où brancher le 5 V et le GND',
          a: "Les deux longues rangées du haut et du bas, avec les traits rouge et bleu, sont reliées sur toute leur longueur : c'est là que vont le 5 V et le GND.",
        },
      ],
    },
    {
      id: 'alim-5v',
      hud: 'Alimentation : fil 5 V',
      title: "Relier le 5 V de l'Arduino au rail + (fil rouge)",
      intro:
        "Prends un fil mâle-mâle rouge. Pique une extrémité dans la broche 5V de l'Arduino, dans la barrette POWER (entre 3.3V et GND). Pique l'autre extrémité dans un trou libre du rail + du haut (la ligne rouge), colonne 1.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'Arduino · broche 5V', to: 'Rail + du haut (ligne rouge) · colonne 1', color: 'red' }],
      checks: [
        "Le fil rouge part de la broche 5V de l'Arduino.",
        'Il arrive sur la ligne rouge de la breadboard, en colonne 1.',
        'Le fil est enfoncé à fond dans la breadboard.',
      ],
      tip: "Sur l'Arduino, la broche 5V se trouve dans la barrette POWER, juste entre 3.3V et GND.",
      troubles: [
        {
          q: 'Je ne trouve pas la broche 5V',
          a: "Cherche l'étiquette 5V sur la carte, dans la barrette POWER : elle est entre 3.3V et GND. C'est elle qui fournit le 5 V à tout le montage.",
        },
      ],
    },
    {
      id: 'alim-gnd',
      hud: 'Alimentation : fil GND',
      title: "Relier le GND de l'Arduino au rail − (fil noir)",
      intro:
        "Prends un fil mâle-mâle noir. Pique une extrémité dans une broche GND de l'Arduino (barrette POWER, juste à côté du 5V). Pique l'autre extrémité dans un trou libre du rail − du haut (la ligne bleue), colonne 1.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'Arduino · broche GND', to: 'Rail − du haut (ligne bleue) · colonne 1', color: 'black' }],
      checks: [
        "Le fil noir part d'une broche GND de l'Arduino (il y en a deux, côte à côte).",
        'Il arrive sur la ligne bleue de la breadboard, en colonne 1.',
        'Les fils rouge et noir ne se touchent pas.',
      ],
      tip: 'La breadboard est maintenant alimentée : tous les composants viendront prendre leur 5 V sur le rail + et leur masse sur le rail −.',
      troubles: [
        {
          q: "Un composant ne s'allume pas du tout",
          a: "Vérifie que le fil rouge est bien sur la broche 5V et le noir sur GND : c'est ce couple de fils qui alimente toute la breadboard.",
        },
      ],
    },
    {
      id: 'lcd-poser',
      hud: 'Écran LCD : poser',
      title: "Poser l'écran LCD 1602 sur la breadboard",
      intro:
        "Pose le module LCD sur la moitié haute de la breadboard, au-dessus de la gorge centrale, l'afficheur tourné vers toi. Sa rangée de 16 broches dorées est alignée vers l'avant, côté Arduino : sur ce module, la broche 1 (VSS) est à droite de la rangée et la broche 16 (K) à gauche.",
      parts: [{ id: 'lcd', qty: 1 }],
      wires: [],
      checks: [
        "L'écran est posé à plat sur la breadboard, face avant vers toi.",
        "Les 16 broches sont alignées vers l'avant, côté Arduino.",
        'Tu repères la broche 1 (VSS), à droite de la rangée, et la broche 16 (K), à gauche.',
      ],
      tip: 'Sur un LCD 1602 : 1 = VSS (masse), 2 = VDD (5 V), 3 = V0 (contraste), 4 = RS, 5 = RW, 6 = E, 11 à 14 = D4 à D7, 15 = A (rétroéclairage), 16 = K (masse du rétroéclairage).',
      troubles: [
        {
          q: 'Je ne sais pas dans quel sens poser l’écran',
          a: "L'afficheur doit être lisible depuis ta place, et les 16 broches alignées vers l'avant de la breadboard. L'écran ne rentre pas dans un autre sens.",
        },
      ],
    },
    {
      id: 'lcd-pot',
      hud: 'Écran : potentiomètre',
      title: 'Poser le potentiomètre de contraste',
      intro:
        'Plante le potentiomètre 10 kΩ (boîtier bleu marqué 103) dans la breadboard, en bas à gauche : ses trois pattes occupent les colonnes 1, 2 et 3, rangée h. La molette reste accessible, vers le haut. La patte du milieu servira au contraste, les deux pattes extérieures iront aux rails.',
      parts: [{ id: 'pot', qty: 1 }],
      wires: [],
      checks: [
        'Les trois pattes sont dans trois colonnes voisines : 1, 2 et 3.',
        'La molette est tournée vers le haut et reste accessible.',
        'La patte du milieu (colonne 2) est celle du contraste.',
      ],
      tip: 'La patte du milieu (colonne 2) règle le contraste. Celle de gauche (colonne 1) ira au 5 V, celle de droite (colonne 3) à la masse.',
      troubles: [
        {
          q: 'Le potentiomètre ne tient pas droit',
          a: 'Enfonce bien les trois pattes dans la breadboard, sur une même rangée (h), colonnes 1, 2 et 3.',
        },
      ],
    },
    {
      id: 'lcd-alim',
      hud: 'Écran : alimentation',
      title: 'Alimenter l’écran : VSS → rail − et VDD → rail +',
      intro:
        "Deux fils alimentent l'écran. Fil noir : de la broche 1 (VSS) de l'écran au rail − du haut (ligne bleue), colonne 16 : il contourne le bord droit de l'écran. Fil rouge : de la broche 2 (VDD) au rail + du haut (ligne rouge), colonne 14. Les deux fils passent derrière l'écran.",
      parts: [{ id: 'wires-mm', qty: 2 }],
      wires: [
        { from: 'LCD · broche 1 (VSS)', to: 'Rail − du haut (ligne bleue) · colonne 16', color: 'black' },
        { from: 'LCD · broche 2 (VDD)', to: 'Rail + du haut (ligne rouge) · colonne 14', color: 'red' },
      ],
      checks: [
        'Le fil noir part de la broche 1 (VSS) et arrive sur la ligne bleue.',
        'Le fil rouge part de la broche 2 (VDD) et arrive sur la ligne rouge.',
        'Aucun fil ne déborde sur la broche 3 (V0).',
      ],
      tip: 'VSS (1) et VDD (2) sont les deux premières broches de l’écran : ce sont elles qui alimentent le module.',
      troubles: [
        {
          q: "Rien ne s'allume",
          a: "Vérifie VSS (broche 1) sur le rail − et VDD (broche 2) sur le rail +. Un fil décalé d'une broche suffit à couper l'alimentation.",
        },
      ],
    },
    {
      id: 'lcd-v0',
      hud: 'Écran : contraste V0',
      title: 'Relier V0 (broche 3) au potentiomètre (fil jaune)',
      intro:
        "Prends un fil jaune. Il relie la broche 3 (V0) de l'écran à la patte du milieu du potentiomètre : pique-le dans la colonne 2, rangée f, juste devant le boîtier (la patte du milieu occupe la rangée h de la même colonne). C'est ce fil qui règle le contraste : sans lui, l'écran s'allume mais reste vide.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 3 (V0)', to: 'Potentiomètre · colonne 2 (rangée f)', color: 'yellow' }],
      checks: [
        'Le fil jaune part de la broche 3 (V0), juste à côté de VDD (broche 2).',
        'Il arrive dans la colonne 2 (patte du milieu), pas dans une colonne extérieure.',
      ],
      tip: 'Le contraste se règle avec la petite vis du potentiomètre. On y reviendra à l’étape de test.',
      troubles: [
        {
          q: "L'écran s'allume mais aucun texte n'apparaît",
          a: "C'est normal : le contraste est mal réglé. Tourne doucement la vis du potentiomètre jusqu'à voir des rectangles sombres sur l'écran.",
        },
      ],
    },
    {
      id: 'lcd-pot-rails',
      hud: 'Potentiomètre : rails',
      title: 'Relier les pattes du potentiomètre au 5 V et à la masse',
      intro:
        'Les deux pattes extérieures du potentiomètre vont aux rails. Pique les deux fils dans la même colonne que les pattes, rangée f juste devant le boîtier. Fil rouge : de la colonne 1 (patte gauche) au rail + du haut (ligne rouge), colonne 1. Fil noir : de la colonne 3 (patte droite) au rail − du haut (ligne bleue), colonne 3.',
      parts: [{ id: 'wires-mm', qty: 2 }],
      wires: [
        { from: 'Potentiomètre · colonne 1 (rangée f)', to: 'Rail + du haut (ligne rouge) · colonne 1', color: 'red' },
        { from: 'Potentiomètre · colonne 3 (rangée f)', to: 'Rail − du haut (ligne bleue) · colonne 3', color: 'black' },
      ],
      checks: [
        'La colonne 1 (patte gauche) part sur la ligne rouge, la colonne 3 (patte droite) sur la ligne bleue.',
        'La colonne 2 (patte du milieu) reste branchée sur le fil jaune de V0.',
      ],
      tip: 'Les deux pattes extérieures encadrent la patte du milieu : ne les inverse pas, le contraste ne varierait pas.',
      troubles: [
        {
          q: 'Le réglage de contraste ne fait rien',
          a: 'Vérifie les deux pattes extérieures : gauche sur le rail +, droite sur le rail −. Sans elles, le potentiomètre ne fait pas varier la tension.',
        },
      ],
    },
    {
      id: 'lcd-rw',
      hud: 'Écran : broche RW',
      title: 'Relier RW (broche 5) au rail − (fil noir)',
      intro:
        "La broche 5 (RW) de l'écran doit être à la masse pour que l'écran reste en mode écriture. Relie-la au rail − du haut (ligne bleue) avec un fil noir, colonne 13 : le fil passe sous l'écran. La broche 4 (RS) reste libre pour l'instant.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 5 (RW)', to: 'Rail − du haut (ligne bleue) · colonne 13', color: 'black' }],
      checks: [
        'Le fil part de la broche 5 (RW), juste après RS (broche 4).',
        'Il arrive sur la ligne bleue, colonne 13.',
      ],
      tip: "En reliant RW à la masse, l'écran reste en écriture : il ne faut jamais l'envoyer sur le 5 V.",
      troubles: [
        {
          q: "Rien ne s'affiche malgré le contraste réglé",
          a: "Vérifie que la broche 5 (RW) est bien reliée au rail − : si elle reste en l'air, l'écran n'affiche rien.",
        },
      ],
    },
    {
      id: 'lcd-res',
      hud: 'Écran : résistance 220 Ω',
      title: 'Poser la résistance 220 Ω du rétroéclairage',
      intro:
        "Prends une résistance de 220 Ω (anneaux rouge, rouge, marron). Plante-la sur la breadboard en colonne 16, juste à droite de la broche 1 (VSS) de l'écran, dans le sens de la profondeur. Elle protège le rétroéclairage de l'écran.",
      parts: [{ id: 'resistor', qty: 1 }],
      wires: [],
      checks: [
        "La résistance est plantée en colonne 16, juste à droite de la broche 1 de l'écran.",
        'Ses anneaux sont rouge, rouge, marron : c’est bien une 220 Ω.',
      ],
      tip: "Le sens de la résistance n'a pas d'importance : elle ne se polarise pas. Seule sa valeur compte.",
      troubles: [
        {
          q: 'Le rétroéclairage est très faible ou reste éteint',
          a: "Vérifie que c'est bien une 220 Ω (rouge, rouge, marron) et pas une 10 kΩ.",
        },
      ],
    },
    {
      id: 'lcd-a',
      hud: 'Écran : rétroéclairage A',
      title: 'Relier A (broche 15) au rail + par la résistance',
      intro:
        "Le rétroéclairage reçoit son 5 V par la résistance. Fil rouge : de la broche 15 (A) de l'écran à la patte de la résistance côté écran. Puis un second fil rouge : de l'autre patte de la résistance au rail + du bas (ligne rouge), colonne 16.",
      parts: [{ id: 'wires-mm', qty: 2 }],
      wires: [
        { from: 'LCD · broche 15 (A) · rétroéclairage', to: 'Résistance 220 Ω · patte côté écran', color: 'red' },
        { from: 'Résistance 220 Ω · autre patte', to: 'Rail + du bas (ligne rouge) · colonne 16', color: 'red' },
      ],
      checks: [
        'La broche 15 (A) arrive sur une patte de la résistance.',
        "L'autre patte de la résistance arrive sur la ligne rouge du bas, colonne 16.",
        'Aucun fil ne contourne la résistance.',
      ],
      tip: "Le courant du rétroéclairage passe obligatoirement par la résistance : c'est elle qui limite le courant.",
      troubles: [
        {
          q: 'Le rétroéclairage est très faible',
          a: 'Vérifie que les deux fils rouges passent bien par la résistance, et que le second arrive sur le rail + du bas (ligne rouge).',
        },
      ],
    },
    {
      id: 'lcd-k',
      hud: 'Écran : broche K',
      title: 'Relier K (broche 16) au rail − (fil noir)',
      intro:
        "La broche 16 (K) ferme le circuit du rétroéclairage. Relie-la au rail − du haut (ligne bleue) avec un fil noir, colonne 8 : le fil passe sous l'écran. L'alimentation et le rétroéclairage de l'écran sont maintenant complets.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 16 (K) · rétroéclairage', to: 'Rail − du haut (ligne bleue) · colonne 8', color: 'black' }],
      checks: [
        'Le fil part de la broche 16 (K), à l’extrémité gauche de la rangée.',
        'Il arrive sur la ligne bleue, colonne 8.',
      ],
      tip: "Une fois l'Arduino branché en USB, le rétroéclairage doit s'allumer : c'est le premier signe que l'écran est bien alimenté.",
      troubles: [
        {
          q: "L'écran s'allume mais sans rétroéclairage",
          a: 'Vérifie A (broche 15) vers la résistance puis le rail +, et K (broche 16) vers le rail −.',
        },
      ],
    },
    {
      id: 'lcd-rs',
      hud: 'Bus écran : RS → D7',
      title: 'Relier RS (broche 4) de l’écran à D7 (fil jaune)',
      intro:
        "On passe au bus de données : six fils relient l'écran aux broches D7 à D12 de l'Arduino. Pour commencer, prends un fil jaune : de la broche 4 (RS) de l'écran à la broche D7 de l'Arduino (barrette DIGITAL, côté haut de la carte).",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 4 (RS)', to: 'Arduino · D7', color: 'yellow' }],
      checks: [
        'Le fil jaune part de la broche 4 (RS), juste avant RW (broche 5).',
        'Il arrive sur D7, dans la barrette DIGITAL de l’Arduino.',
      ],
      tip: 'RS choisit s’il faut envoyer une commande ou un caractère à l’écran.',
      troubles: [
        {
          q: "L'écran affiche des caractères étranges ou des blocs",
          a: "Un fil du bus est décalé. Vérifie l'ordre : RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11, D7 → D12.",
        },
      ],
    },
    {
      id: 'lcd-en',
      hud: 'Bus écran : E → D8',
      title: 'Relier E (broche 6) de l’écran à D8 (fil orange)',
      intro:
        "Prends un fil orange : de la broche 6 (E) de l'écran à la broche D8 de l'Arduino (barrette DIGITAL). La broche E valide chaque caractère envoyé à l'écran.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 6 (E)', to: 'Arduino · D8', color: 'orange' }],
      checks: [
        'Le fil orange part de la broche 6 (E), juste après RW (broche 5).',
        'Il arrive sur D8, juste après D7.',
      ],
      tip: 'E est l’horloge de l’écran : elle dit au module quand lire les données.',
      troubles: [
        {
          q: "L'écran reste vide après le réglage du contraste",
          a: "Vérifie RS sur D7 et E sur D8, puis appuie sur le bouton reset de l'Arduino.",
        },
      ],
    },
    {
      id: 'lcd-d4',
      hud: 'Bus écran : D4 → D9',
      title: 'Relier D4 (broche 11) de l’écran à D9 (fil bleu)',
      intro:
        "On commence les quatre fils de données. Prends un fil bleu : de la broche 11 (D4) de l'écran à la broche D9 de l'Arduino (barrette DIGITAL). Les broches 7 à 10 de l'écran (D0 à D3) ne servent pas en mode 4 bits.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 11 (D4)', to: 'Arduino · D9', color: 'blue' }],
      checks: [
        'Le fil bleu part de la broche 11 (D4).',
        'Il arrive sur D9, dans la barrette DIGITAL de l’Arduino.',
      ],
      tip: 'En mode 4 bits, les broches 7 à 10 de l’écran (D0 à D3) ne sont pas branchées : c’est normal, on gagne quatre broches sur l’Arduino.',
      troubles: [
        {
          q: "L'écran affiche des blocs au lieu du texte",
          a: "Vérifie D4 → D9, puis D5 → D10, D6 → D11 et D7 → D12 : un fil décalé d'un cran suffit à tout brouiller.",
        },
      ],
    },
    {
      id: 'lcd-d5',
      hud: 'Bus écran : D5 → D10',
      title: 'Relier D5 (broche 12) de l’écran à D10 (fil vert)',
      intro:
        "Prends un fil vert : de la broche 12 (D5) de l'écran à la broche D10 de l'Arduino (barrette DIGITAL).",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 12 (D5)', to: 'Arduino · D10', color: 'green' }],
      checks: [
        'Le fil vert part de la broche 12 (D5), juste après D4 (broche 11).',
        'Il arrive sur D10.',
      ],
      troubles: [
        {
          q: 'Le texte affiché est illisible',
          a: 'Vérifie que D5 (broche 12) arrive bien sur D10, et non sur D9 ou D11.',
        },
      ],
    },
    {
      id: 'lcd-d6',
      hud: 'Bus écran : D6 → D11',
      title: 'Relier D6 (broche 13) de l’écran à D11 (fil blanc)',
      intro:
        "Prends un fil blanc : de la broche 13 (D6) de l'écran à la broche D11 de l'Arduino (barrette DIGITAL).",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 13 (D6)', to: 'Arduino · D11', color: 'white' }],
      checks: [
        'Le fil blanc part de la broche 13 (D6).',
        'Il arrive sur D11.',
      ],
      troubles: [
        {
          q: 'L’écran affiche des caractères étranges',
          a: 'Vérifie que D6 (broche 13) arrive bien sur D11, et non sur D10 ou D12.',
        },
      ],
    },
    {
      id: 'lcd-d7',
      hud: 'Bus écran : D7 → D12',
      title: 'Relier D7 (broche 14) de l’écran à D12 (fil jaune)',
      intro:
        "Dernier fil du bus de données. Prends un fil jaune : de la broche 14 (D7) de l'écran à la broche D12 de l'Arduino (barrette DIGITAL). Le bus de l'écran est complet.",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'LCD · broche 14 (D7)', to: 'Arduino · D12', color: 'yellow' }],
      checks: [
        'Le fil jaune part de la broche 14 (D7), dernier fil de la rangée avant A (15).',
        'Il arrive sur D12.',
        'Tout le bus est dans l’ordre : RS → D7, E → D8, D4 → D9, D5 → D10, D6 → D11, D7 → D12.',
      ],
      tip: 'Prends une seconde pour relire les six fils du bus : c’est la partie la plus fragile du montage.',
      troubles: [
        {
          q: 'Rien ne s’affiche ou l’écran clignote',
          a: 'Vérifie que D7 (broche 14) arrive sur D12, puis appuie sur le bouton reset de l’Arduino.',
        },
      ],
    },
    {
      id: 'dht-poser',
      hud: 'Capteur DHT11 : poser',
      title: 'Poser le capteur DHT11',
      intro:
        "Pose le module DHT11 sur la breadboard, en haut à droite (colonnes 19 à 21). Ses trois pattes — VCC (+), DATA (S) et GND (−) — sont alignées vers l'avant, de gauche à droite. Le boîtier bleu ajouré reste debout, face à toi, pour bien mesurer l'air.",
      parts: [{ id: 'dht', qty: 1 }],
      wires: [],
      checks: [
        'Le capteur est planté sur les colonnes 19, 20 et 21.',
        'Les trois pattes sont alignées vers l’avant, dans l’ordre VCC, DATA, GND.',
        'Le boîtier bleu ajouré est debout et dégagé.',
      ],
      tip: "Sur ce module, l'ordre des pattes est VCC (+), DATA (S), GND (−). Ne les inverse pas.",
      troubles: [
        {
          q: 'Le capteur chauffe ou donne des valeurs fausses',
          a: "Garde le DHT11 à l'écart du câble USB et des autres composants chauds.",
        },
      ],
    },
    {
      id: 'dht-alim',
      hud: 'DHT11 : alimentation',
      title: 'Alimenter le DHT11 : VCC → rail + et GND → rail −',
      intro:
        "Deux fils alimentent le capteur. Fil rouge : de la patte VCC (+) du DHT11 (colonne 19) au rail + du haut (ligne rouge), colonne 19. Fil noir : de la patte GND (−) (colonne 21) au rail − du haut (ligne bleue), colonne 21. La patte du milieu, DATA, reste libre pour l'instant.",
      parts: [{ id: 'wires-mm', qty: 2 }],
      wires: [
        { from: 'DHT11 · VCC (+) · colonne 19', to: 'Rail + du haut (ligne rouge) · colonne 19', color: 'red' },
        { from: 'DHT11 · GND (−) · colonne 21', to: 'Rail − du haut (ligne bleue) · colonne 21', color: 'black' },
      ],
      checks: [
        'VCC (+) est sur le rail + et GND (−) sur le rail −.',
        "La patte du milieu (DATA) n'est pas branchée.",
      ],
      tip: 'Le DHT11 se contente du 5 V du rail + : aucun autre composant autour de lui n’est nécessaire.',
      troubles: [
        {
          q: 'Le capteur reste muet',
          a: "VCC et GND sont peut-être inversés : le capteur chauffe et ne répond plus. Vérifie rouge sur VCC (+), noir sur GND (−).",
        },
      ],
    },
    {
      id: 'dht-data',
      hud: 'DHT11 : DATA → D2',
      title: 'Relier DATA (S) du DHT11 à D2 (fil jaune)',
      intro:
        "Le capteur envoie sa température et son humidité sur une seule broche. Avec un fil jaune, relie la patte du milieu DATA (S) du DHT11 (colonne 20) à la broche D2 de l'Arduino (barrette DIGITAL).",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'DHT11 · DATA (S) · colonne 20', to: 'Arduino · D2', color: 'yellow' }],
      checks: [
        'Le fil part bien de la patte du milieu du capteur : DATA (S).',
        'Il arrive sur D2, dans la barrette DIGITAL de l’Arduino.',
      ],
      tip: "Dans le code, D2 est déclarée comme DHT_PIN : c'est cette broche qui lit la température et l'humidité.",
      troubles: [
        {
          q: 'NaN s’affiche à la place de la température',
          a: "La broche DATA n'est pas lue. Vérifie le fil DATA sur D2 et la masse du capteur, puis attends 2 secondes après l'alimentation.",
        },
        {
          q: 'Les valeurs sautent de façon bizarre',
          a: "Éloigne le DHT11 du câble USB et laisse-lui 2 secondes entre deux mesures.",
        },
      ],
    },
    {
      id: 'hcsr-poser',
      hud: 'HC-SR04 : poser',
      title: 'Poser le capteur à ultrasons HC-SR04',
      intro:
        "Pose le module HC-SR04 sur la breadboard, à droite du DHT11 (colonnes 25 à 28). Ses quatre pattes entrent dans l'ordre VCC, TRIG, ECHO puis GND, de gauche à droite. Les deux cylindres argentés regardent vers l'avant, dans le vide.",
      parts: [{ id: 'hcsr', qty: 1 }],
      wires: [],
      checks: [
        'Les deux cylindres sont tournés vers l’avant, libres de tout obstacle.',
        'Les quatre pattes occupent les colonnes 25, 26, 27 et 28.',
        "L'ordre des pattes est VCC, TRIG, ECHO, GND.",
      ],
      tip: "Le HC-SR04 envoie un ultrason puis mesure le temps que l'écho met à revenir. Il lui faut une surface plane en face pour détecter une présence.",
      troubles: [
        {
          q: 'Le capteur est planté de travers',
          a: 'Redresse-le : les quatre pattes doivent entrer dans quatre colonnes voisines (25 à 28).',
        },
      ],
    },
    {
      id: 'hcsr-alim',
      hud: 'HC-SR04 : alimentation',
      title: 'Alimenter le HC-SR04 : VCC → rail + et GND → rail −',
      intro:
        "Deux fils alimentent le capteur à ultrasons. Fil rouge : de la patte VCC (colonne 25) au rail + du haut (ligne rouge), colonne 25. Fil noir : de la patte GND (colonne 28) au rail − du bas (ligne bleue), colonne 28. TRIG et ECHO restent libres pour l'instant.",
      parts: [{ id: 'wires-mm', qty: 2 }],
      wires: [
        { from: 'HC-SR04 · VCC · colonne 25', to: 'Rail + du haut (ligne rouge) · colonne 25', color: 'red' },
        { from: 'HC-SR04 · GND · colonne 28', to: 'Rail − du bas (ligne bleue) · colonne 28', color: 'black' },
      ],
      checks: [
        'VCC part sur la ligne rouge, GND sur la ligne bleue du bas.',
        'TRIG et ECHO ne sont pas encore branchés.',
      ],
      tip: 'Le HC-SR04 a besoin du 5 V : le rail + est parfait, pas le 3,3 V.',
      troubles: [
        {
          q: 'La distance reste à 0 ou ne change jamais',
          a: 'Vérifie VCC et GND du capteur, puis TRIG (D3) et ECHO (D4).',
        },
      ],
    },
    {
      id: 'hcsr-trig',
      hud: 'HC-SR04 : TRIG → D3',
      title: 'Relier TRIG du HC-SR04 à D3 (fil jaune)',
      intro:
        "TRIG est la patte qui déclenche l'ultrason. Avec un fil jaune, relie la patte TRIG du HC-SR04 (colonne 26) à la broche D3 de l'Arduino (barrette DIGITAL).",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'HC-SR04 · TRIG · colonne 26', to: 'Arduino · D3', color: 'yellow' }],
      checks: ['Le fil jaune part de la patte TRIG (colonne 26).', 'Il arrive sur D3.'],
      tip: 'Dans le code, TRIG_PIN = 3 : la broche D3 déclenche chaque mesure.',
      troubles: [
        {
          q: 'La mesure saute sans raison',
          a: 'Alimente le HC-SR04 avec le rail 5 V et non avec la broche 3,3 V, puis éloigne-le du bord de la table.',
        },
      ],
    },
    {
      id: 'hcsr-echo',
      hud: 'HC-SR04 : ECHO → D4',
      title: 'Relier ECHO du HC-SR04 à D4 (fil bleu)',
      intro:
        "ECHO renvoie une impulsion quand l'écho de l'ultrason revient. Avec un fil bleu, relie la patte ECHO du HC-SR04 (colonne 27) à la broche D4 de l'Arduino (barrette DIGITAL).",
      parts: [{ id: 'wires-mm', qty: 1 }],
      wires: [{ from: 'HC-SR04 · ECHO · colonne 27', to: 'Arduino · D4', color: 'blue' }],
      checks: ['TRIG est sur D3 et ECHO sur D4.', 'Le capteur est alimenté par le rail 5 V.'],
      tip: 'Dans le code, ECHO_PIN = 4 : la broche D4 mesure la durée de l’écho.',
      troubles: [
        {
          q: 'La distance reste à 0 ou ne change jamais',
          a: 'Vérifie TRIG sur D3 et ECHO sur D4. Approche un objet plat à 30 cm, bien en face des deux cylindres.',
        },
      ],
    },
    {
      id: 'led-verte',
      hud: 'LED verte : poser',
      title: 'Poser la LED verte et sa résistance 220 Ω',
      intro:
        "La LED verte s'allume quand la température est dans la plage de confort. Plante-la sur la breadboard dans la moitié basse, au niveau de la colonne 11, avec sa résistance 220 Ω juste au-dessus d'elle (côté gorge centrale). La patte longue (anode) de la LED est à gauche, du côté de la résistance ; la patte courte (cathode) est à droite.",
      parts: [
        { id: 'led-green', qty: 1 },
        { id: 'resistor', qty: 1 },
      ],
      wires: [],
      checks: [
        'La LED verte est en colonne 11 ; sa résistance est juste au-dessus.',
        'La patte longue (anode) est du côté de la résistance.',
        'La résistance est une 220 Ω (rouge, rouge, marron).',
      ],
      tip: "Une LED ne s'allume que dans un sens : patte longue (anode) vers la résistance, patte courte (cathode) vers le rail −.",
      troubles: [
        {
          q: "La LED verte ne s'allume jamais",
          a: "Vérifie son sens et le contact de la résistance. Pour la tester, branche-la seule sur D13 avec une résistance de 220 Ω.",
        },
      ],
    },
    {
      id: 'led-verte-fils',
      hud: 'LED verte : câblage',
      title: 'Câbler la LED verte : D5 → résistance → anode, cathode → rail −',
      intro:
        "Trois fils pour la LED verte. Fil vert : de la broche D5 de l'Arduino à la patte gauche de la résistance 220 Ω de la LED verte. Un fil vert court relie la patte droite de la résistance à la patte longue (anode) de la LED. Enfin, un fil noir relie la patte courte (cathode) de la LED au rail − du bas (ligne bleue).",
      parts: [{ id: 'wires-mm', qty: 3 }],
      wires: [
        { from: 'Arduino · D5', to: 'Résistance 220 Ω (LED verte) · patte gauche', color: 'green' },
        { from: 'Résistance 220 Ω (LED verte) · patte droite', to: 'LED verte · anode (patte longue)', color: 'green' },
        { from: 'LED verte · cathode (patte courte)', to: 'Rail − du bas (ligne bleue)', color: 'black' },
      ],
      checks: [
        'D5 arrive sur la résistance, puis la résistance sur l’anode (patte longue).',
        'La cathode (patte courte) arrive sur la ligne bleue du bas.',
        'Le fil vert et le fil noir ne se touchent pas.',
      ],
      tip: "L'ordre est toujours le même : broche Arduino → résistance → anode (patte longue) → LED → cathode (patte courte) → rail −.",
      troubles: [
        {
          q: 'La LED verte reste éteinte',
          a: 'Vérifie son sens : patte longue vers la résistance, patte courte vers le rail −, et le fil D5 bien enfoncé.',
        },
      ],
    },
    {
      id: 'led-jaune',
      hud: 'LED jaune : poser',
      title: 'Poser la LED jaune et sa résistance 220 Ω',
      intro:
        "La LED jaune s'allume quand la température sort de la plage de confort. Plante-la sur la breadboard à droite de la LED verte, colonne 14, avec sa résistance 220 Ω juste au-dessus d'elle (côté gorge centrale). Patte longue (anode) à gauche, côté résistance ; patte courte (cathode) à droite.",
      parts: [
        { id: 'led-yellow', qty: 1 },
        { id: 'resistor', qty: 1 },
      ],
      wires: [],
      checks: [
        'La LED jaune est en colonne 14 ; sa résistance est juste au-dessus.',
        'La patte longue (anode) est du côté de la résistance.',
        'La résistance est une 220 Ω (rouge, rouge, marron).',
      ],
      tip: "Une LED ne s'allume que dans un sens : patte longue (anode) vers la résistance, patte courte (cathode) vers le rail −.",
      troubles: [
        {
          q: "La LED jaune ne s'allume jamais",
          a: "Vérifie son sens et le contact de la résistance. Pour la tester, branche-la seule sur D13 avec une résistance de 220 Ω.",
        },
      ],
    },
    {
      id: 'led-jaune-fils',
      hud: 'LED jaune : câblage',
      title: 'Câbler la LED jaune : D6 → résistance → anode, cathode → rail −',
      intro:
        "Trois fils pour la LED jaune. Fil jaune : de la broche D6 de l'Arduino à la patte gauche de la résistance 220 Ω de la LED jaune. Un fil jaune court relie la patte droite de la résistance à la patte longue (anode) de la LED. Enfin, un fil noir relie la patte courte (cathode) au rail − du bas (ligne bleue).",
      parts: [{ id: 'wires-mm', qty: 3 }],
      wires: [
        { from: 'Arduino · D6', to: 'Résistance 220 Ω (LED jaune) · patte gauche', color: 'yellow' },
        { from: 'Résistance 220 Ω (LED jaune) · patte droite', to: 'LED jaune · anode (patte longue)', color: 'yellow' },
        { from: 'LED jaune · cathode (patte courte)', to: 'Rail − du bas (ligne bleue)', color: 'black' },
      ],
      checks: [
        'D6 arrive sur la résistance, puis la résistance sur l’anode (patte longue).',
        'La cathode (patte courte) arrive sur la ligne bleue du bas.',
        'Le fil jaune et le fil noir ne se touchent pas.',
      ],
      tip: "L'ordre est toujours le même : broche Arduino → résistance → anode (patte longue) → LED → cathode (patte courte) → rail −.",
      troubles: [
        {
          q: 'La LED jaune reste éteinte',
          a: 'Vérifie son sens : patte longue vers la résistance, patte courte vers le rail −, et le fil D6 bien enfoncé.',
        },
      ],
    },
    {
      id: 'led-rouge',
      hud: 'LED rouge : poser',
      title: 'Poser la LED rouge et sa résistance 220 Ω',
      intro:
        "La LED rouge signale une erreur du capteur DHT11. Plante-la sur la breadboard à droite de la LED jaune, colonne 18, avec sa résistance 220 Ω juste au-dessus d'elle (côté gorge centrale). Patte longue (anode) à gauche, côté résistance ; patte courte (cathode) à droite.",
      parts: [
        { id: 'led-red', qty: 1 },
        { id: 'resistor', qty: 1 },
      ],
      wires: [],
      checks: [
        'La LED rouge est en colonne 18 ; sa résistance est juste au-dessus.',
        'La patte longue (anode) est du côté de la résistance.',
        'La résistance est une 220 Ω (rouge, rouge, marron).',
      ],
      tip: "Une LED ne s'allume que dans un sens : patte longue (anode) vers la résistance, patte courte (cathode) vers le rail −.",
      troubles: [
        {
          q: "La LED rouge ne s'allume jamais",
          a: "Vérifie son sens et le contact de la résistance. C'est la LED branchée sur D13 : elle sert aussi de témoin de diagnostic.",
        },
      ],
    },
    {
      id: 'led-rouge-fils',
      hud: 'LED rouge : câblage',
      title: 'Câbler la LED rouge : D13 → résistance → anode, cathode → rail −',
      intro:
        "Trois fils pour la LED rouge. Fil rouge : de la broche D13 de l'Arduino à la patte gauche de la résistance 220 Ω de la LED rouge. Un fil rouge court relie la patte droite de la résistance à la patte longue (anode) de la LED. Enfin, un fil noir relie la patte courte (cathode) au rail − du bas (ligne bleue). Le montage est terminé.",
      parts: [{ id: 'wires-mm', qty: 3 }],
      wires: [
        { from: 'Arduino · D13', to: 'Résistance 220 Ω (LED rouge) · patte gauche', color: 'red' },
        { from: 'Résistance 220 Ω (LED rouge) · patte droite', to: 'LED rouge · anode (patte longue)', color: 'red' },
        { from: 'LED rouge · cathode (patte courte)', to: 'Rail − du bas (ligne bleue)', color: 'black' },
      ],
      checks: [
        'D13 arrive sur la résistance, puis la résistance sur l’anode (patte longue).',
        'La cathode (patte courte) arrive sur la ligne bleue du bas.',
        'Les trois cathodes des LED arrivent sur le rail − du bas.',
      ],
      tip: 'Tu peux tout vérifier d’un coup d’œil : chaque LED part d’une broche (D5, D6, D13), passe par sa résistance, puis revient au rail −.',
      troubles: [
        {
          q: 'La LED rouge reste éteinte',
          a: 'Vérifie son sens : patte longue vers la résistance, patte courte vers le rail −. Elle s’allume normalement quand le DHT11 ne répond pas.',
        },
      ],
    },
    {
      id: 'code',
      hud: 'Alimentation USB & code',
      title: 'Alimenter en USB, installer les bibliothèques et téléverser',
      intro:
        "Branche le câble USB-B sur le port argenté de l'Arduino Uno : il alimente toute la station en 5 V (carte, écran LCD, capteurs et LED) et permet de téléverser le programme. Le code utilise LiquidCrystal (déjà incluse) et la bibliothèque DHT d'Adafruit.",
      parts: [{ id: 'uno', qty: 1 }],
      wires: [],
      checks: [
        'Le câble USB-B est branché sur l’Arduino Uno : sa LED verte « ON » et le rétroéclairage du LCD s’allument.',
        'La bibliothèque « DHT sensor library » d’Adafruit est installée, avec sa dépendance Adafruit Unified Sensor.',
        'Dans l’IDE Arduino, la carte Arduino Uno et le bon port sont sélectionnés, puis le téléversement réussit.',
      ],
      tip: 'Une fois le code téléversé, il reste en mémoire dans l’Arduino : tu peux débrancher le PC et alimenter la station en autonome avec un chargeur USB 5 V, une batterie externe (powerbank) ou la pile 9 V du kit sur la prise Jack DC noire (7–12 V).',
      troubles: [
        {
          q: 'Le téléversement échoue',
          a: 'Vérifie le câble USB, choisis le bon port dans Outils → Port et ferme le moniteur série avant de réessayer.',
        },
        {
          q: 'Erreur « DHT.h: No such file or directory »',
          a: "La bibliothèque DHT n'est pas installée. Installe « DHT sensor library » d'Adafruit depuis le gestionnaire de bibliothèques, puis relance le téléversement.",
        },
      ],
    },
    {
      id: 'test',
      hud: 'Test & alimentation autonome',
      title: 'Tester et utiliser la station en autonome',
      intro:
        "Laisse le câble USB branché (PC, chargeur secteur 5 V ou powerbank) ou passe sur la prise Jack DC 7–12 V (pile 9 V du kit). Éloigne-toi : l'écran affiche « Station meteo » puis « En veille ». Passe ta main devant le HC-SR04 : les mesures apparaissent et une LED s'allume.",
      parts: [
        { id: 'lcd', qty: 1 },
        { id: 'dht', qty: 1 },
        { id: 'hcsr', qty: 1 },
        { id: 'led-green', qty: 1 },
        { id: 'led-yellow', qty: 1 },
        { id: 'led-red', qty: 1 },
      ],
      wires: [],
      checks: [
        'La station est alimentée (USB 5 V ou prise Jack DC 7–12 V) et la LED « ON » de l’Arduino est allumée.',
        'Sans présence, l’écran affiche « Station meteo » puis « En veille ».',
        "À moins d'un mètre, l'écran affiche la température et l'humidité.",
        'LED verte entre 18 et 27 °C, LED jaune hors de cette plage, LED rouge si le DHT11 ne répond pas.',
        "Après ton départ, l'écran revient sur « En veille » au bout de 5 secondes.",
      ],
      tip: "En usage mural quotidien, un simple chargeur USB 5 V (type téléphone) sur le port USB-B est la solution la plus économique et durable. Ne branche jamais deux alimentations 5 V en même temps sur les rails de la breadboard.",
      troubles: [
        {
          q: "L'écran reste sur « En veille » quand j'approche la main",
          a: 'Le HC-SR04 mesure peut-être dans le vide. Vise un objet plat à 30–50 cm et vérifie TRIG (D3) et ECHO (D4).',
        },
        {
          q: '« Erreur DHT11 » s’affiche en permanence',
          a: "Vérifie le fil DATA sur D2 et l'alimentation du capteur. Attends 2 secondes après le rebranchement.",
        },
        {
          q: "La LED jaune s'allume alors que la pièce est à 21 °C",
          a: "La température lue est peut-être faussée par la chaleur de l'USB ou de l'ordinateur. Éloigne le DHT11 de la carte et vérifie la valeur affichée.",
        },
      ],
    },
  ],
}

// Pièces du projet vedette, pour marquer « Utilisée dans… » dans l'inventaire.
export const featuredPartIds = new Set(project.parts.map((p) => p.id))

// ---------- Kits de démarrage ----------

export const kits = [
  {
    id: 'elegoo-super',
    name: 'Kit ELEGOO Super Starter',
    desc: 'Le classique complet avec écran LCD, capteurs météo et ultrason.',
    tag: 'Recommandé',
    tone: 'sage',
    parts: parts.map((p) => p.id),
  },
  {
    id: 'minimal',
    name: 'Kit Découverte Minimal',
    desc: "L'essentiel pour apprendre les bases : LED, bouton et buzzer.",
    tag: 'Débutant',
    tone: 'amber',
    parts: ['uno', 'breadboard', 'wires-mm', 'led-red', 'led-green', 'led-yellow', 'resistor', 'button', 'buzzer-on'],
  },
  {
    id: 'meteo-kit',
    name: 'Kit Station Météo & Capteurs',
    desc: 'Tout le nécessaire pour le panneau mural température et présence.',
    tag: 'Ciblé projet',
    tone: 'terracotta',
    parts: ['uno', 'breadboard', 'wires-mm', 'wires-fm', 'lcd', 'pot', 'resistor', 'dht', 'hcsr', 'led-green', 'led-yellow', 'led-red'],
  },
  {
    id: 'custom',
    name: 'Personnalisé / Tout décocher',
    desc: 'Pars de zéro et coche uniquement les pièces sur ton bureau.',
    tag: 'Libre',
    tone: 'neutral',
    parts: [],
  },
]

// ---------- Catalogue de montages ----------

export const projects = [
  {
    id: 'station-meteo',
    category: 'Science',
    title: 'Station météo murale à présence',
    difficulty: 'Intermédiaire',
    time: '≈ 1 h',
    desc: "Affiche température et humidité sur l'écran LCD uniquement quand quelqu'un s'approche, avec un code couleur par LED et un diagnostic à l'écran.",
    required: ['uno', 'breadboard', 'wires-mm', 'lcd', 'pot', 'dht', 'hcsr', 'led-green', 'led-yellow', 'led-red', 'resistor'],
    guide: true,
    featured: true,
    keywords: ['meteo', 'temperature', 'humidite', 'station', 'ecran', 'lcd', 'afficheur', 'presence', 'mouvement', 'ultrason', 'mural', 'led', 'diagnostic'],
  },
  {
    id: 'feu',
    category: 'Apprentissage',
    title: 'Feu tricolore & bouton piéton',
    difficulty: 'Débutant',
    time: '15 min',
    desc: "Un feu tricolore qui passe au vert, à l'orange puis au rouge ; un appui sur le bouton piéton déclenche la traversée. Idéal pour comprendre les sorties digitales et les résistances.",
    required: ['uno', 'breadboard', 'wires-mm', 'led-red', 'led-yellow', 'led-green', 'resistor', 'button'],
    guide: true,
    keywords: ['feu', 'tricolore', 'pieton', 'bouton', 'circulation', 'led', 'couleur', 'traversee', 'route'],
  },
  {
    id: 'gyrophare',
    category: 'Sécurité',
    title: 'Gyrophare de secours',
    difficulty: 'Débutant',
    time: '15 min',
    desc: "Un bouton déclenche un gyrophare : les LED rouges et jaunes clignotent en alternance pendant que le buzzer sonne. Un montage simple qui marche aussi avec le kit Découverte Minimal.",
    required: ['uno', 'breadboard', 'wires-mm', 'led-red', 'led-yellow', 'buzzer-on', 'button', 'resistor'],
    guide: true,
    keywords: ['gyrophare', 'alarme', 'sirene', 'urgence', 'clignotant', 'bouton', 'lumiere', 'son', 'secours', 'detresse', 'feu de detresse'],
  },
  {
    id: 'compteur-binaire',
    category: 'Apprentissage',
    title: 'Compteur binaire à 3 LED',
    difficulty: 'Débutant',
    time: '15 min',
    desc: "Chaque appui sur le bouton incrémente un compteur affiché en binaire sur les trois LED : un montage ludique pour comprendre les nombres binaires et les boucles. Compatible avec le kit Découverte Minimal.",
    required: ['uno', 'breadboard', 'wires-mm', 'led-red', 'led-green', 'led-yellow', 'button', 'resistor'],
    guide: true,
    keywords: ['binaire', 'compteur', 'clics', 'bouton', 'led', 'compter', 'logique', 'apprendre', 'bits', 'nombre'],
  },
  {
    id: 'radar',
    category: 'Bureau',
    title: 'Radar de recul de bureau',
    difficulty: 'Débutant',
    time: '20 min',
    desc: "Mesure la distance avec le capteur HC-SR04 et fais biper le buzzer plus vite quand la main s'approche.",
    required: ['uno', 'breadboard', 'wires-mm', 'hcsr', 'buzzer-on', 'led-red', 'resistor'],
    guide: true,
    keywords: ['radar', 'recul', 'distance', 'ultrason', 'buzzer', 'bip', 'alarme', 'proximite', 'approche', 'son'],
  },
  {
    id: 'boite-musique',
    category: 'Jeux',
    title: 'Boîte à musique à bouton',
    difficulty: 'Débutant',
    time: '20 min',
    desc: "Un appui sur le bouton lance une petite mélodie sur le buzzer passif, avec un chenillard de LED qui suit le rythme. Les notes sont écrites directement dans le code.",
    required: ['uno', 'breadboard', 'wires-mm', 'buzzer-passive', 'button', 'led-red', 'led-green', 'led-blue', 'resistor'],
    guide: true,
    keywords: ['musique', 'melodie', 'carillon', 'chanson', 'boite a musique', 'buzzer', 'son', 'note', 'piano', 'chenillard', 'rythme'],
  },
  {
    id: 'servo-joystick',
    category: 'Apprentissage',
    title: 'Bras articulé au joystick',
    difficulty: 'Débutant',
    time: '20 min',
    desc: "Le joystick fait pivoter le servomoteur de 0 à 180° dans un sens ou dans l'autre : idéal pour comprendre les entrées analogiques, les angles et la commande d'un axe.",
    required: ['uno', 'breadboard', 'wires-mm', 'joystick', 'servo'],
    guide: true,
    keywords: ['servo', 'servomoteur', 'joystick', 'manette', 'bras', 'angle', 'pivoter', 'orienter', 'vanne', 'porte', 'articule', 'mecanique'],
  },
  {
    id: 'veilleuse',
    category: 'Maison',
    title: 'Veilleuse automatique',
    difficulty: 'Débutant',
    time: '20 min',
    desc: "La photorésistance mesure la lumière de la pièce et le module relais allume une petite lampe (ou une LED) dès qu'il fait sombre. Pratique pour un couloir ou une table de chevet.",
    required: ['uno', 'breadboard', 'wires-mm', 'ldr', 'relay', 'led-blue', 'resistor'],
    guide: true,
    keywords: ['veilleuse', 'lampe', 'nuit', 'lumiere', 'obscurite', 'sombre', 'photoresistance', 'ldr', 'relais', 'chevet', 'allumer', 'eclairer', 'couloir'],
  },
  {
    id: 'thermo-appoint',
    category: 'Maison',
    title: "Thermomètre d'appoint",
    difficulty: 'Débutant',
    time: '25 min',
    desc: "Le DHT11 mesure la température et l'affiche en direct sur l'afficheur 4 chiffres (piloté par le 74HC595) ; une LED bleue ou rouge indique s'il fait frais ou chaud. Une version simple de la station météo, sans écran LCD.",
    required: ['uno', 'breadboard', 'wires-mm', 'dht', 'seg4', 'chip', 'led-blue', 'led-red', 'resistor'],
    guide: true,
    keywords: ['thermometre', 'temperature', 'degres', 'chambre', 'dht11', 'afficheur', 'chiffres', 'froid', 'chaud', 'interieur', 'appoint'],
  },
  {
    id: 'lampe-rgb',
    category: 'Maison',
    title: "Lampe d'ambiance télécommandée",
    difficulty: 'Débutant',
    time: '25 min',
    desc: "La télécommande infrarouge du kit change la couleur de la LED RVB : rouge, vert, bleu, blanc ou un fondu arc-en-ciel. Une petite lampe d'ambiance pilotée à distance.",
    required: ['uno', 'breadboard', 'wires-mm', 'ir', 'led-rgb', 'resistor'],
    guide: true,
    keywords: ['telecommande', 'infrarouge', 'ir', 'rgb', 'couleur', 'ambiance', 'lampe', 'lumiere', 'led', 'distance', 'arc en ciel', 'fondu'],
  },
  {
    id: 'compteur',
    category: 'Bureau',
    title: 'Compteur de passages',
    difficulty: 'Intermédiaire',
    time: '30 min',
    desc: "Le HC-SR04 détecte chaque personne qui passe devant et incrémente le compteur à 4 chiffres ; un bouton remet le total à zéro. Pratique pour une boutique, un atelier ou une salle de classe.",
    required: ['uno', 'breadboard', 'wires-mm', 'hcsr', 'seg4', 'chip', 'button', 'buzzer-on', 'resistor'],
    guide: true,
    keywords: ['compteur', 'passage', 'passages', 'visiteurs', 'personnes', 'afficheur', 'chiffres', 'compter', 'entree', 'boutique', 'atelier', 'frequentation', '7 segments'],
  },
  {
    id: 'minuteur',
    category: 'Cuisine',
    title: 'Minuteur de cuisine',
    difficulty: 'Intermédiaire',
    time: '30 min',
    desc: "Un compte à rebours réglable au bouton, affiché sur l'afficheur 4 chiffres, avec une sonnerie quand le temps est écoulé. Parfait pour les pâtes ou la pause thé.",
    required: ['uno', 'breadboard', 'wires-mm', 'seg4', 'chip', 'button', 'buzzer-on', 'resistor'],
    guide: true,
    keywords: ['minuteur', 'compte a rebours', 'chronometre', 'cuisine', 'timer', 'temps', 'sonnerie', 'oeuf', 'pates', 'pause', 'minuterie'],
  },
  {
    id: 'ventilateur',
    category: 'Maison',
    title: 'Ventilateur thermo-contrôlé',
    difficulty: 'Intermédiaire',
    time: '35 min',
    desc: "Le DHT11 surveille la température : au-dessus du seuil, le module relais lance le petit moteur en ventilateur et la LED rouge s'allume ; en dessous, tout s'arrête.",
    required: ['uno', 'breadboard', 'wires-mm', 'dht', 'relay', 'motor', 'led-green', 'led-red', 'resistor'],
    guide: true,
    keywords: ['ventilateur', 'moteur', 'chaleur', 'temperature', 'dht11', 'relais', 'refroidir', 'ventilation', 'climat', 'automatique', 'chaud'],
  },
  {
    id: 'console-lcd',
    category: 'Jeux',
    title: 'Mini console de réflexe',
    difficulty: 'Intermédiaire',
    time: '45 min',
    desc: "Un petit jeu de réflexe sur l'écran LCD 1602 : le joystick déplace un curseur pour attraper une cible avant qu'elle ne change de place, et le buzzer valide les points.",
    required: ['uno', 'breadboard', 'wires-mm', 'lcd', 'pot', 'joystick', 'buzzer-on', 'led-green', 'resistor'],
    guide: true,
    keywords: ['jeu', 'console', 'reflexe', 'joystick', 'ecran', 'lcd', 'score', 'arcade', 'jouer', 'divertissement'],
  },
  {
    id: 'bras-programmable',
    category: 'Jeux',
    title: 'Bras robotisé programmable',
    difficulty: 'Intermédiaire',
    time: '45 min',
    desc: "Un bras à deux servos qui suit le joystick, enregistre jusqu'à 20 positions et rejoue la séquence en boucle. Les LED, l'écran et le buzzer montrent chaque mode.",
    required: ['uno', 'breadboard', 'wires-mm', 'servo', 'joystick', 'lcd', 'pot', 'button', 'led-green', 'led-yellow', 'led-red', 'buzzer-on', 'resistor'],
    guide: true,
    keywords: ['bras', 'robot', 'robotise', 'servo', 'servomoteur', 'joystick', 'manette', 'enregistrer', 'enregistre', 'rejouer', 'rejoue', 'programmable', 'memoire', 'sequence', 'bras articule'],
  },
]

// ---------- Aides pour l'inventaire et les idées ----------

export function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function kitIdForOwned(owned) {
  for (const kit of kits) {
    if (kit.id === 'custom') continue
    if (kit.parts.length === owned.size && kit.parts.every((id) => owned.has(id))) return kit.id
  }
  return 'custom'
}

export function missingParts(projectItem, owned) {
  return projectItem.required.filter((id) => !owned.has(id))
}

// Analyse une idée écrite en français : cherche le projet le plus proche,
// sinon liste les pièces utiles d'après les mots-clés reconnus.
export function analyzeIdeaText(text, owned) {
  const normalized = normalizeText(text)
  let best = null
  let bestScore = 0
  for (const p of projects) {
    const score = p.keywords.reduce((acc, kw) => acc + (normalized.includes(kw) ? 1 : 0), 0)
    if (score > bestScore) {
      best = p
      bestScore = score
    }
  }
  if (best && bestScore > 0) {
    return { type: 'project', project: best, missing: missingParts(best, owned) }
  }

  const rules = [
    { kw: ['temperature', 'humidite', 'meteo', 'chaud', 'froid'], ids: ['dht'] },
    { kw: ['ecran', 'lcd', 'afficheur', 'texte'], ids: ['lcd', 'pot'] },
    { kw: ['presence', 'mouvement', 'distance', 'ultrason', 'radar', 'proximite'], ids: ['hcsr'] },
    { kw: ['led', 'lumiere', 'couleur', 'voyant'], ids: ['led-green', 'resistor'] },
    { kw: ['son', 'bip', 'buzzer', 'alarme', 'melodie'], ids: ['buzzer-on'] },
    { kw: ['bouton', 'appui', 'poussoir'], ids: ['button'] },
    { kw: ['photoresistance', 'ldr', 'luminosite', 'obscurite', 'sombre', 'nuit'], ids: ['ldr'] },
    { kw: ['relais', 'relay'], ids: ['relay'] },
    { kw: ['moteur', 'ventilateur', 'ventilation'], ids: ['motor'] },
    { kw: ['servo', 'servomoteur'], ids: ['servo'] },
    { kw: ['joystick', 'manette'], ids: ['joystick'] },
    { kw: ['afficheur', 'chiffres', 'segment', '7 segments'], ids: ['seg4'] },
    { kw: ['infrarouge', 'telecommande'], ids: ['ir'] },
    { kw: ['rgb'], ids: ['led-rgb'] },
    { kw: ['musique', 'melodie', 'notes'], ids: ['buzzer-passive'] },
  ]
  const needs = new Set(['uno', 'breadboard', 'wires-mm'])
  let detected = false
  for (const rule of rules) {
    if (rule.kw.some((kw) => normalized.includes(kw))) {
      rule.ids.forEach((id) => needs.add(id))
      detected = true
    }
  }
  if (!detected) return { type: 'unknown' }
  const list = [...needs]
  return { type: 'custom', needs: list, missing: list.filter((id) => !owned.has(id)) }
}

// Quatre idées réalisables uniquement avec les pièces cochées, de la plus simple à la plus complète.
export function inspireProjects(owned) {
  const order = { 'Débutant': 0, 'Intermédiaire': 1, 'Avancé': 2 }
  const feasible = projects.filter((p) => missingParts(p, owned).length === 0)
  feasible.sort(
    (a, b) =>
      (order[a.difficulty] ?? 9) - (order[b.difficulty] ?? 9) ||
          a.required.length - b.required.length ||
    a.title.localeCompare(b.title),
  )
  return feasible.slice(0, 4)
}

// ---------- Suggestions d'idées (barre « Vérifier une idée ») ----------

// Idées originales, chacune adossée au montage du catalogue le plus proche :
// le clic ouvre la fiche « Aperçu » de ce montage (avec son guide 3D et son code).
const SUGGESTED_IDEAS = [
  {
    id: 'relaxation',
    label: "Bruit blanc pour mieux dormir",
    hint: 'Un son continu et doux sur le buzzer passif, déclenché par un bouton, comme une machine à bruit blanc.',
    projectId: 'boite-musique',
  },
  {
    id: 'feu-sonore',
    label: 'Feu tricolore sonore',
    hint: 'Un buzzer ajouté au feu tricolore : un bip court à chaque changement de couleur, comme le vrai.',
    projectId: 'feu',
  },
  {
    id: 'calendrier',
    label: "Calendrier à LED d'avent",
    hint: 'Chaque jour ouvre une LED différente en appuyant sur un bouton : un compte à rebours lumineux.',
    projectId: 'compteur-binaire',
  },
  {
    id: 'console-tempo',
    label: 'Console LCD façon retro',
    hint: "Transforme l'écran LCD en petit jeu d'adresse piloté au joystick, avec score et bips.",
    projectId: 'console-lcd',
  },
  {
    id: 'thermo-couleur',
    label: 'Thermomètre à couleurs',
    hint: 'Une LED RVB change de couleur selon la température lue par le DHT11 : bleu quand il fait froid, rouge quand il fait chaud.',
    projectId: 'thermo-appoint',
  },
  {
    id: 'alarme-voisin',
    label: 'Alarme de porte de chambre',
    hint: 'Les LED clignotent et le buzzer sonne dès qu’on approche : un avertissement à poser près d’une porte.',
    projectId: 'gyrophare',
  },
  {
    id: 'phare-servo',
    label: 'Phare orientable au joystick',
    hint: 'Le servomoteur fait tourner une petite lampe : un projecteur de bureau qui suit le joystick.',
    projectId: 'radar',
  },
  {
    id: 'reveil-lumiere',
    label: 'Réveil en douceur',
    hint: 'Un fondu de lumière suivi d’une mélodie : la lampe se lève toute seule à l’heure choisie.',
    projectId: 'veilleuse',
  },
  {
    id: 'boite-secrete',
    label: 'Boîte secrète à code',
    hint: 'Une combinaison de boutons ouvre le relais : une serrure électronique simple à bricoler.',
    projectId: 'minuteur',
  },
  {
    id: 'pc-sous-surveillance',
    label: 'Ventilo qui montre la température',
    hint: 'Au-dessus du seuil, le ventilateur tourne et le DHT11 affiche la température sur deux afficheurs.',
    projectId: 'ventilateur',
  },
]

function hasAll(required, owned) {
  return required.every((id) => owned.has(id))
}

export function projectById(id) {
  return projects.find((p) => p.id === id) || null
}

// Idées proposées sous la barre « Vérifier une idée » (5 au plus, sans doublon, ordre stable) :
//  1. trois montages réalisables avec les pièces cochées (difficulté variée, le guide actif en dernier) ;
//  2. une idée originale réalisable avec ces pièces ;
//  3. un montage presque réalisable (« il ne te manque que … »).
// Chaque idée : { id, label, hint, kind: 'project' | 'idea', projectId, projectTitle, time, difficulty, action, missing }
// — kind 'project' : data-action="suggest-idea" ouvre le guide 3D (action 'open') ;
// — kind 'idea' : data-action="suggest-idea" ouvre la fiche « Aperçu » du montage le plus proche (action 'apercu').
export function suggestIdeas(owned, { activeGuideId = 'station-meteo', limit = 5 } = {}) {
  const own = owned instanceof Set ? owned : new Set(Array.isArray(owned) ? owned : [])
  const max = Math.max(0, Math.min(8, Number.isFinite(limit) ? Math.trunc(limit) : 5))
  if (!max) return []
  const out = []
  const used = new Set()
  const nameOf = (id) => partsById[id]?.name || id

  const pushProject = (p, missing) => {
    if (!p || used.has(p.id)) return
    used.add(p.id)
    out.push({
      id: p.id,
      kind: 'project',
      label: p.title,
      hint: `${p.desc} · ${p.difficulty}, ${p.time}`,
      projectId: p.id,
      projectTitle: p.title,
      time: p.time,
      difficulty: p.difficulty,
      action: 'open',
      missing: missing.map(nameOf),
    })
  }

  // 1. Montages réalisables.
  const feasible = projects.filter((p) => hasAll(p.required, own))
  const active = (p) => p.id === activeGuideId
  if (feasible.length) {
    // Un montage de chaque niveau disponible, du plus simple au plus complet, guide actif à part.
    const byLevel = new Map()
    for (const p of [...feasible].sort(
      (a, b) => a.required.length - b.required.length || a.title.localeCompare(b.title),
    )) {
      if (active(p)) continue
      const key = p.difficulty || 'Autre'
      if (!byLevel.has(key)) byLevel.set(key, p)
    }
    const order = { 'Débutant': 0, 'Intermédiaire': 1, 'Avancé': 2 }
    const picks = [...byLevel.values()].sort(
      (a, b) => (order[a.difficulty] ?? 9) - (order[b.difficulty] ?? 9) || a.title.localeCompare(b.title),
    )
    // Trois montages réalisables quand la place le permet : un par niveau, du plus simple au plus complet.
    const quotas = max >= 5 ? 3 : max >= 3 ? 2 : 1
    for (const p of picks) {
      if (out.length >= quotas) break
      pushProject(p, [])
    }
    // Complète avec les réalisables restants, guides les plus longs d'abord pour varier.
    for (const p of [...feasible].sort(
      (a, b) => (a.required.length - b.required.length) || a.title.localeCompare(b.title),
    )) {
      if (out.length >= quotas) break
      pushProject(p, [])
    }
  }

  // 2. Une idée originale réalisable (montage proche déjà utilisable avec les pièces cochées).
  if (out.length < max) {
    const idea = SUGGESTED_IDEAS.find((it) => {
      if (used.has(it.projectId)) return false
      const p = projectById(it.projectId)
      return p && hasAll(p.required, own)
    })
    if (idea) {
      const p = projectById(idea.projectId)
      used.add(p.id)
      out.push({
        id: `idea-${idea.id}`,
        kind: 'idea',
        label: idea.label,
        hint: idea.hint,
        projectId: p.id,
        projectTitle: p.title,
        time: p.time,
        difficulty: p.difficulty,
        action: 'apercu',
        missing: [],
      })
    }
  }

  // 3. Un montage presque réalisable : le moins de pièces manquantes.
  if (out.length < max) {
    const almost = projects
      .filter((p) => !used.has(p.id) && !hasAll(p.required, own))
      .map((p) => ({ p, missing: missingParts(p, own) }))
      .sort((a, b) => {
        const aActive = a.p.id === activeGuideId ? 1 : 0
        const bActive = b.p.id === activeGuideId ? 1 : 0
        return (
          aActive - bActive ||
          a.missing.length - b.missing.length ||
          a.p.required.length - b.p.required.length ||
          a.p.title.localeCompare(b.p.title)
        )
      })[0]
    if (almost) pushProject(almost.p, almost.missing)
  }

  return out.slice(0, max)
}

export function suggestIdea(hint, owned, options) {
  return suggestIdeas(owned, options).find((it) => it.id === hint) || null
}
