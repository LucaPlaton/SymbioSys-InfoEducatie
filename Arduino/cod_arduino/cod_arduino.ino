#include <DHT.h>
#include <ArduinoJson.h> // Necesita instalarea librariei ArduinoJson (v6 sau v7)

// --- DEFINIRE PINI ---
#define PIN_VENTILATOR 2
#define PIN_DHT 3
#define PIN_MOTOR_SHREDDER 6
#define PIN_IR_SENZOR 7
#define PIN_POMPA_1 8
#define PIN_POMPA_2 9
#define PIN_SUBSTRAT A2
#define PIN_MQ135 A3
#define PIN_VOLTAJ_BATERIE A1

// --- CONFIGURARE SENZORI ---
#define DHTTYPE DHT11
DHT dht(PIN_DHT, DHTTYPE);

// --- TIMERE SI INTERVALE (Non-blocking) ---
unsigned long lastTelemetrie = 0;
const long intervalTelemetrie = 2000; // Trimite date la RPi la fiecare 2 secunde

unsigned long motorStartTime = 0;
const long motorRunDuration = 5000; // Motorul mai merge 5 secunde dupa detectie IR
bool isMotorRunning = false;

unsigned long lastPumpCycle = 0;
const long pumpInterval = 600000; // Porneste pompele la fiecare 10 minute
const long pumpDuration = 15000;  // Pompele merg 15 secunde
bool arePumpsActive = false;

void setup() {
  Serial.begin(9600);
  
  // Configurare Actuatori
  pinMode(PIN_VENTILATOR, OUTPUT);
  pinMode(PIN_MOTOR_SHREDDER, OUTPUT);
  pinMode(PIN_POMPA_1, OUTPUT);
  pinMode(PIN_POMPA_2, OUTPUT);
  
  // Initializare Relee: TOATE OPRITE (HIGH pentru Low Level Trigger)
  digitalWrite(PIN_VENTILATOR, HIGH);
  digitalWrite(PIN_MOTOR_SHREDDER, HIGH);
  digitalWrite(PIN_POMPA_1, HIGH);
  digitalWrite(PIN_POMPA_2, HIGH);

  // Configurare Senzori
  pinMode(PIN_IR_SENZOR, INPUT);
  dht.begin();

  // Mesaj de boot (JSON)
  Serial.println("{\"system\":\"SymbioSys Online\",\"version\":\"3.0\"}");
}

void loop() {
  unsigned long currentMillis = millis();

  // 1. LOGICA SHREDDER AUTOMAT (Senzor IR)
  // HW-201 scoate LOW cand detecteaza obiect
  if (digitalRead(PIN_IR_SENZOR) == LOW) {
    digitalWrite(PIN_MOTOR_SHREDDER, LOW); // Porneste motorul
    isMotorRunning = true;
    motorStartTime = currentMillis;
  } else {
    // Daca nu mai vede nimic, mai lasa motorul sa mearga putin sa curete lamele
    if (isMotorRunning && (currentMillis - motorStartTime > motorRunDuration)) {
      digitalWrite(PIN_MOTOR_SHREDDER, HIGH); // Opreste motorul
      isMotorRunning = false;
    }
  }

  // 2. LOGICA VENTILATOR (Protectie Termica PLA & Compost)
  float t = dht.readTemperature();
  if (!isnan(t) && t > 38.0) { 
    digitalWrite(PIN_VENTILATOR, LOW); // ON daca sare de 38 grade
  } else if (!isnan(t) && t < 34.0) {
    digitalWrite(PIN_VENTILATOR, HIGH); // OFF cand se raceste sub 34
  }

  // 3. LOGICA POMPE (Ciclu de Nutritie)
  if (currentMillis - lastPumpCycle > pumpInterval) {
    arePumpsActive = true;
    lastPumpCycle = currentMillis;
  }

  if (arePumpsActive) {
    // Securitate: nu pornim pompele daca motorul shredder trage curent mare (Management Energie)
    if (!isMotorRunning) {
      digitalWrite(PIN_POMPA_1, LOW);
      digitalWrite(PIN_POMPA_2, LOW);
    }
    
    if (currentMillis - lastPumpCycle > pumpDuration) {
      digitalWrite(PIN_POMPA_1, HIGH);
      digitalWrite(PIN_POMPA_2, HIGH);
      arePumpsActive = false;
    }
  }

  // 4. TRANSMISIE TELEMETRIE JSON (Catre Raspberry Pi)
  if (currentMillis - lastTelemetrie > intervalTelemetrie) {
    sendTelemetry();
    lastTelemetrie = currentMillis;
  }
}

void sendTelemetry() {
  StaticJsonDocument<300> doc;
  
  // Citire senzori
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  int gas = analogRead(PIN_MQ135);
  int soil = analogRead(PIN_SUBSTRAT);
  
  // Calcul voltaj baterie (Solar)
  // Se presupune un divizor rezistiv (10k/4.7k) pe Pinul A1
  int rawV = analogRead(PIN_VOLTAJ_BATERIE);
  float voltage = (rawV * 5.0 / 1023.0) * 3.12; 

  // Populare JSON
  doc["temp"] = isnan(t) ? 0 : round(t * 10) / 10.0;
  doc["hum"] = isnan(h) ? 0 : round(h);
  doc["co2"] = gas;
  doc["soil"] = map(soil, 1023, 200, 0, 100); // Conversie in procente 0-100%
  doc["volt"] = round(voltage * 100) / 100.0;
  doc["shred"] = isMotorRunning ? 1 : 0;
  doc["pumps"] = arePumpsActive ? 1 : 0;
  doc["fan"] = (digitalRead(PIN_VENTILATOR) == LOW) ? 1 : 0;

  // Trimitere Seriala
  serializeJson(doc, Serial);
  Serial.println();
}