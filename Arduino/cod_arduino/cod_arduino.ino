#include <DHT.h>
#include <ArduinoJson.h> // Necesită instalarea librăriei ArduinoJson (v6 sau v7)

// --- CONFIGURARE PINI ---
#define PIN_VENTILATOR 2
#define PIN_DHT 3
#define PIN_MOTOR_SHREDDER 6
#define PIN_IR_SENZOR 7
#define PIN_POMPA_1 8       // Bioreactor -> Hidroponic
#define PIN_POMPA_2 9       // Surplus -> Bioreactor
#define PIN_SUBSTRAT A2
#define PIN_MQ135 A3

// --- SETĂRI SENZORI ---
#define DHTTYPE DHT11
DHT dht(PIN_DHT, DHTTYPE);

// --- TIMERE NON-BLOCANTE (Gestiune resurse) ---
unsigned long lastTelemetrie = 0;
const long intervalTelemetrie = 2000; // Trimite date la RPi la fiecare 2 secunde

unsigned long motorStartTime = 0;
const long motorExtraRun = 5000;      // Motorul mai merge 5s după ce deșeul trece de IR
bool isMotorRunning = false;

unsigned long lastPumpCycle = 0;
const long pumpInterval = 600000;     // Ciclu nutriție: la fiecare 10 minute
const long pumpDuration = 15000;      // Pompele funcționează 15 secunde
bool arePumpsActive = false;

void setup() {
  // Pornim comunicarea serială pentru Raspberry Pi
  Serial.begin(9600);
  
  // Configurare Actuatori (Relee)
  pinMode(PIN_VENTILATOR, OUTPUT);
  pinMode(PIN_MOTOR_SHREDDER, OUTPUT);
  pinMode(PIN_POMPA_1, OUTPUT);
  pinMode(PIN_POMPA_2, OUTPUT);
  
  // Inițializare: TOATE OPRITE (HIGH pentru relee Low-Level Trigger)
  digitalWrite(PIN_VENTILATOR, HIGH);
  digitalWrite(PIN_MOTOR_SHREDDER, HIGH);
  digitalWrite(PIN_POMPA_1, HIGH);
  digitalWrite(PIN_POMPA_2, HIGH);

  // Configurare Senzori
  pinMode(PIN_IR_SENZOR, INPUT);
  dht.begin();

  // Mesaj de confirmare sistem pornit (Format JSON)
  Serial.println("{\"system\":\"SymbioSys Online\",\"status\":\"Ready\"}");
}

void loop() {
  unsigned long currentMillis = millis();

  // 1. AUTOMATIZARE SHREDDER (Senzor Infraroșu)
  // HW-201 trimite LOW când detectează deșeul la gura de admisie
  if (digitalRead(PIN_IR_SENZOR) == LOW) {
    digitalWrite(PIN_MOTOR_SHREDDER, LOW); // ON
    isMotorRunning = true;
    motorStartTime = currentMillis;
  } else {
    // Menține motorul pornit o scurtă perioadă pentru a finaliza mărunțirea
    if (isMotorRunning && (currentMillis - motorStartTime > motorExtraRun)) {
      digitalWrite(PIN_MOTOR_SHREDDER, HIGH); // OFF
      isMotorRunning = false;
    }
  }

  // 2. MANAGEMENT TERMIC (Ventilator)
  float t = dht.readTemperature();
  if (!isnan(t)) {
    if (t > 38.0) digitalWrite(PIN_VENTILATOR, LOW);  // ON - Răcire activă
    if (t < 34.0) digitalWrite(PIN_VENTILATOR, HIGH); // OFF - Histerezis
  }

  // 3. LOGICA POMPE (Circulație Nutrienți în Circuit Închis)
  if (currentMillis - lastPumpCycle > pumpInterval) {
    arePumpsActive = true;
    lastPumpCycle = currentMillis;
  }

  if (arePumpsActive) {
    // Power Management: Oprim pompele dacă motorul shredder este activ
    // pentru a preveni căderile de tensiune pe bateria de 1500mAh
    if (!isMotorRunning) {
      digitalWrite(PIN_POMPA_1, LOW); // ON
      digitalWrite(PIN_POMPA_2, LOW); // ON
    } else {
      digitalWrite(PIN_POMPA_1, HIGH); // Temporar OFF
      digitalWrite(PIN_POMPA_2, HIGH); // Temporar OFF
    }
    
    // Oprire pompe după expirarea duratei de udare
    if (currentMillis - lastPumpCycle > pumpDuration) {
      digitalWrite(PIN_POMPA_1, HIGH); // OFF
      digitalWrite(PIN_POMPA_2, HIGH); // OFF
      arePumpsActive = false;
    }
  }

  // 4. TELEMETRIE CĂTRE RASPBERRY PI (Format Serial JSON)
  if (currentMillis - lastTelemetrie > intervalTelemetrie) {
    StaticJsonDocument<256> doc;
    
    doc["temp"] = isnan(t) ? 0 : round(t * 10) / 10.0;
    doc["hum"] = isnan(dht.readHumidity()) ? 0 : round(dht.readHumidity());
    doc["co2"] = analogRead(PIN_MQ135);
    doc["soil"] = map(analogRead(PIN_SUBSTRAT), 1023, 200, 0, 100); 
    doc["shred"] = isMotorRunning ? 1 : 0;
    doc["pumps"] = arePumpsActive ? 1 : 0;
    doc["fan"] = (digitalRead(PIN_VENTILATOR) == LOW) ? 1 : 0;

    serializeJson(doc, Serial);
    Serial.println(); // Terminator de pachet pentru parserul Python
    
    lastTelemetrie = currentMillis;
  }
}
