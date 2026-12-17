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

export const partsById = Object.fromEntries(parts.map((p) => [p.id, p]))

export const categories = [...new Set(parts.map((p) => p.category))]

export const wireColors = {
  red: { label: 'Rouge', hex: '#d64b3f' },
  black: { label: 'Noir', hex: '#2f2c28' },
  yellow: { label: 'Jaune', hex: '#e0b23a' },
  orange: { label: 'Orange', hex: '#de7c33' },
  green: { label: 'Vert', hex: '#4f9a63' },
  blue: { label: 'Bleu', hex: '#3f77b8' },
  white: { label: 'Blanc', hex: '#f4efe4' },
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

export const project = {
  id: 'station-meteo',
  title: 'Station météo murale déclenchée par présence',
  tagline:
    "Un afficheur mural qui s'allume quand quelqu'un approche, avec un code couleur de LED et un diagnostic à l'écran.",
  difficulty: 'Intermédiaire',
  duration: '≈ 45 min',
  partsSummary: ['Arduino UNO R3', 'LCD 1602', 'DHT11', 'HC-SR04', '3 LED', 'Potentiomètre'],
  parts: [
    { id: 'uno', qty: 1 },
    { id: 'breadboard', qty: 1 },
    { id: 'wires-mm', qty: 30 },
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
      title: 'Préparer le poste et repérer les broches',
      intro:
        "Installe l'Arduino à plat, à côté de la breadboard, sans rien brancher. Repère les deux longs rails d'alimentation, en haut et en bas de la breadboard, et la gorge centrale qui sépare les deux moitiés.",
      parts: [
        { id: 'uno', qty: 1 },
        { id: 'breadboard', qty: 1 },
      ],
      wires: [],
      checks: [
        "L'Arduino est posé à plat, à côté de la breadboard.",
        'Tu repères le rail repéré par la ligne rouge (+) et celui repéré par la ligne bleue (−).',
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
      id: 'alimenter',
      title: 'Alimenter la breadboard en 5 V',
      intro:
        "On amène d'abord le 5 V et le GND de l'Arduino sur les rails de la breadboard. Tous les composants viendront s'y brancher ensuite.",
      parts: [
        { id: 'uno', qty: 1 },
        { id: 'breadboard', qty: 1 },
        { id: 'wires-mm', qty: 2 },
      ],
      wires: [
        { from: 'Arduino 5V', to: 'Rail + (ligne rouge)', color: 'red' },
        { from: 'Arduino GND', to: 'Rail − (ligne bleue)', color: 'black' },
      ],
      checks: [
        'Le fil rouge relie la broche 5V à la ligne rouge.',
        'Le fil noir relie une broche GND à la ligne bleue.',
        "Les deux fils sont enfoncés à fond et ne se touchent pas.",
      ],
      troubles: [
        {
          q: "Un composant ne s'allume pas du tout",
          a: 'Vérifie que le fil rouge est bien sur la broche 5V et le noir sur GND. Change le fil de trou sur le rail si le contact est faible.',
        },
      ],
    },
    {
      id: 'lcd-alim',
      title: "Câbler l'écran : alimentation, contraste et rétroéclairage",
      intro:
        "L'écran LCD arrive avec 16 broches. On branche d'abord l'alimentation, la masse et le potentiomètre de contraste, puis le rétroéclairage. Le bus de données viendra à l'étape suivante.",
      parts: [
        { id: 'lcd', qty: 1 },
        { id: 'pot', qty: 1 },
        { id: 'resistor', qty: 1 },
        { id: 'wires-mm', qty: 8 },
      ],
      wires: [
        { from: 'LCD VSS (1)', to: 'Rail −', color: 'black' },
        { from: 'LCD VDD (2)', to: 'Rail +', color: 'red' },
        { from: 'LCD V0 (3)', to: 'Potentiomètre · broche du milieu', color: 'yellow' },
        { from: 'Potentiomètre · côté gauche', to: 'Rail +', color: 'red' },
        { from: 'Potentiomètre · côté droit', to: 'Rail −', color: 'black' },
        { from: 'LCD RW (5)', to: 'Rail −', color: 'black' },
        { from: 'LCD A (15) · rétroéclairage', to: 'Rail + via résistance 220 Ω', color: 'red' },
        { from: 'LCD K (16) · rétroéclairage', to: 'Rail −', color: 'black' },
      ],
      checks: [
        'Le potentiomètre est enfoncé au milieu de la breadboard, les trois pattes dans trois colonnes différentes.',
        'VSS, RW et K partent vers la ligne bleue (GND).',
        'VDD part vers la ligne rouge, et A (15) y arrive par la résistance de 220 Ω.',
        "Le rétroéclairage s'allume dès que l'Arduino est branché en USB.",
      ],
      tip: 'La résistance de 220 Ω se pose à cheval sur la gorge centrale de la breadboard, entre le rail + et la broche A (15) de l’écran.',
      troubles: [
        {
          q: "L'écran s'allume mais aucun texte n'apparaît",
          a: "C'est normal : le contraste est mal réglé. Tourne doucement la vis du potentiomètre jusqu'à voir des rectangles sombres sur l'écran.",
        },
        {
          q: "Rien ne s'allume",
          a: 'Vérifie VDD (2) sur le rail +, VSS (1) sur le rail −, puis le sens de la résistance et du rétroéclairage A (15) et K (16).',
        },
        {
          q: 'Le rétroéclairage est très faible',
          a: 'Vérifie que la résistance entre A (15) et le rail + est bien une 220 Ω, et que K (16) arrive sur le rail −.',
        },
      ],
    },
    {
      id: 'lcd-donnees',
      title: "Relier le bus de données de l'écran (mode 4 bits)",
      intro:
        "Six fils relient maintenant l'écran aux broches 7 à 12 de l'Arduino. En mode 4 bits, l'écran n'utilise que D4 à D7 : cela libère des broches pour les capteurs.",
      parts: [
        { id: 'lcd', qty: 1 },
        { id: 'wires-mm', qty: 6 },
      ],
      wires: [
        { from: 'LCD RS (4)', to: 'Arduino D7', color: 'yellow' },
        { from: 'LCD E (6)', to: 'Arduino D8', color: 'orange' },
        { from: 'LCD D4 (11)', to: 'Arduino D9', color: 'blue' },
        { from: 'LCD D5 (12)', to: 'Arduino D10', color: 'green' },
        { from: 'LCD D6 (13)', to: 'Arduino D11', color: 'white' },
        { from: 'LCD D7 (14)', to: 'Arduino D12', color: 'yellow' },
      ],
      checks: [
        'RS part sur D7 et E sur D8.',
        "D4, D5, D6 et D7 arrivent dans l'ordre sur D9, D10, D11 et D12.",
        'Aucun fil ne touche une broche voisine.',
      ],
      troubles: [
        {
          q: "L'écran affiche des caractères étranges ou des blocs",
          a: "Vérifie l'ordre D4 → D9, D5 → D10, D6 → D11 et D7 → D12. Un fil décalé d'un cran suffit à tout brouiller.",
        },
        {
          q: "L'écran reste vide après le réglage du contraste",
          a: "Vérifie RS sur D7 et E sur D8, puis appuie sur le bouton reset de l'Arduino.",
        },
      ],
    },
    {
      id: 'dht11',
      title: 'Brancher le capteur DHT11',
      intro:
        "Le DHT11 mesure la température et l'humidité. Son module est déjà équipé : trois fils suffisent pour le relier à l'Arduino.",
      parts: [
        { id: 'dht', qty: 1 },
        { id: 'wires-mm', qty: 3 },
      ],
      wires: [
        { from: 'DHT11 VCC (+)', to: 'Rail +', color: 'red' },
        { from: 'DHT11 DATA (S)', to: 'Arduino D2', color: 'yellow' },
        { from: 'DHT11 GND (−)', to: 'Rail −', color: 'black' },
      ],
      checks: [
        'Le capteur est planté dans la breadboard, la grille bleue tournée vers le haut.',
        'DATA arrive sur D2.',
        "VCC et GND ne sont pas inversés.",
      ],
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
      id: 'hcsr04',
      title: 'Brancher le capteur de présence HC-SR04',
      intro:
        "Le HC-SR04 envoie un ultrason et mesure le temps que l'écho met à revenir. On le branche sur D3 (TRIG) et D4 (ECHO).",
      parts: [
        { id: 'hcsr', qty: 1 },
        { id: 'wires-mm', qty: 4 },
      ],
      wires: [
        { from: 'HC-SR04 VCC', to: 'Rail +', color: 'red' },
        { from: 'HC-SR04 TRIG', to: 'Arduino D3', color: 'yellow' },
        { from: 'HC-SR04 ECHO', to: 'Arduino D4', color: 'blue' },
        { from: 'HC-SR04 GND', to: 'Rail −', color: 'black' },
      ],
      checks: [
        'Les deux cylindres du capteur regardent vers l’avant, dans le vide.',
        'TRIG est sur D3 et ECHO sur D4.',
        'Le capteur est alimenté par le rail 5 V.',
      ],
      troubles: [
        {
          q: 'La distance reste à 0 ou ne change jamais',
          a: 'Vérifie TRIG sur D3 et ECHO sur D4. Approche un objet plat à 30 cm, bien en face des deux cylindres.',
        },
        {
          q: 'La mesure saute sans raison',
          a: 'Alimente le HC-SR04 avec le rail 5 V et non avec la broche 3,3 V, puis éloigne-le du bord de la table.',
        },
      ],
    },
    {
      id: 'leds',
      title: 'Installer les LED de diagnostic',
      intro:
        "Trois LED donnent l'état de la station en un coup d'œil : verte quand tout va bien, jaune quand la température sort de la plage de confort, rouge quand un capteur est en erreur. Chaque LED passe par une résistance de 220 Ω.",
      parts: [
        { id: 'led-green', qty: 1 },
        { id: 'led-yellow', qty: 1 },
        { id: 'led-red', qty: 1 },
        { id: 'resistor', qty: 3 },
        { id: 'wires-mm', qty: 6 },
      ],
      wires: [
        { from: 'Arduino D5', to: 'Résistance 220 Ω → anode LED verte', color: 'green' },
        { from: 'LED verte · cathode', to: 'Rail −', color: 'black' },
        { from: 'Arduino D6', to: 'Résistance 220 Ω → anode LED jaune', color: 'yellow' },
        { from: 'LED jaune · cathode', to: 'Rail −', color: 'black' },
        { from: 'Arduino D13', to: 'Résistance 220 Ω → anode LED rouge', color: 'red' },
        { from: 'LED rouge · cathode', to: 'Rail −', color: 'black' },
      ],
      checks: [
        'La patte longue (anode) de chaque LED est du côté de sa résistance.',
        'Les pattes courtes (cathodes) vont toutes au rail −.',
        'Les trois résistances sont des 220 Ω : rouge, rouge, marron.',
      ],
      tip: 'Une LED ne s’allume que dans un sens. Si elle reste éteinte, retourne-la : patte longue vers la résistance, patte courte vers le rail −.',
      troubles: [
        {
          q: "Une LED ne s'allume jamais",
          a: 'Vérifie son sens et le contact de la résistance sur la breadboard. Pour tester une LED, branche-la seule sur D13 avec une résistance de 220 Ω.',
        },
        {
          q: 'Toutes les LED restent éteintes',
          a: 'Vérifie que les cathodes arrivent bien sur le rail − et que le code a été téléversé.',
        },
      ],
    },
    {
      id: 'code',
      title: 'Installer les bibliothèques et téléverser le code',
      intro:
        "Le code utilise deux bibliothèques : LiquidCrystal, déjà incluse dans l'IDE Arduino, et la bibliothèque DHT d'Adafruit pour le capteur. Installe-les, branche l'Arduino en USB avec le câble fourni, puis téléverse le programme.",
      parts: [{ id: 'uno', qty: 1 }],
      wires: [],
      checks: [
        'La bibliothèque « DHT sensor library » d’Adafruit est installée, avec sa dépendance Adafruit Unified Sensor.',
        'Dans l’IDE Arduino, la carte Arduino Uno et le bon port sont sélectionnés.',
        'Le téléversement se termine sans erreur.',
      ],
      tip: 'Pour installer une bibliothèque : menu Croquis → Inclure une bibliothèque → Gérer les bibliothèques, puis cherche « DHT sensor library » et clique sur Installer.',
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
      title: 'Tester et régler la station',
      intro:
        "Débranche puis rebranche l'USB pour redémarrer la station. Éloigne-toi : l'écran affiche « Station meteo » puis « En veille ». Passe ta main devant le HC-SR04 : les mesures apparaissent et une LED s'allume.",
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
        'Sans présence, l’écran affiche « Station meteo » puis « En veille ».',
        "À moins d'un mètre, l'écran affiche la température et l'humidité.",
        'LED verte entre 18 et 27 °C, LED jaune hors de cette plage, LED rouge si le DHT11 ne répond pas.',
        "Après ton départ, l'écran revient sur « En veille » au bout de 5 secondes.",
      ],
      tip: "Pour tester la LED rouge, débranche un instant le fil DATA du DHT11 : l'écran affiche « Erreur DHT11 » et la LED rouge s'allume.",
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
    title: 'Station météo murale à présence',
    difficulty: 'Intermédiaire',
    time: '≈ 45 min',
    desc: "Affiche température et humidité sur l'écran LCD uniquement quand quelqu'un s'approche, avec un code couleur par LED et un diagnostic à l'écran.",
    required: ['uno', 'breadboard', 'wires-mm', 'lcd', 'pot', 'dht', 'hcsr', 'led-green', 'led-yellow', 'led-red', 'resistor'],
    guide: true,
    featured: true,
    keywords: ['meteo', 'temperature', 'humidite', 'station', 'ecran', 'lcd', 'afficheur', 'presence', 'mouvement', 'ultrason', 'mural', 'led', 'diagnostic'],
  },
  {
    id: 'radar',
    title: 'Radar de recul de bureau',
    difficulty: 'Débutant',
    time: '20 min',
    desc: "Mesure la distance avec le capteur HC-SR04 et fais biper le buzzer plus vite quand la main s'approche.",
    required: ['uno', 'breadboard', 'wires-mm', 'hcsr', 'buzzer-on', 'led-red', 'resistor'],
    guide: false,
    keywords: ['radar', 'recul', 'distance', 'ultrason', 'buzzer', 'bip', 'alarme', 'proximite', 'approche', 'son'],
  },
  {
    id: 'feu',
    title: 'Feu tricolore & bouton piéton',
    difficulty: 'Débutant',
    time: '15 min',
    desc: "Un premier montage idéal pour comprendre les sorties digitales et les résistances de protection.",
    required: ['uno', 'breadboard', 'wires-mm', 'led-red', 'led-yellow', 'led-green', 'resistor', 'button'],
    guide: false,
    keywords: ['feu', 'tricolore', 'pieton', 'bouton', 'circulation', 'led', 'couleur'],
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

// Trois idées réalisables uniquement avec les pièces cochées, de la plus simple à la plus complète.
export function inspireProjects(owned) {
  const order = { 'Débutant': 0, 'Intermédiaire': 1, 'Avancé': 2 }
  const feasible = projects.filter((p) => missingParts(p, owned).length === 0)
  feasible.sort((a, b) => (order[a.difficulty] ?? 9) - (order[b.difficulty] ?? 9) || a.title.localeCompare(b.title))
  return feasible.slice(0, 3)
}
