#include <DHT.h>
#include <ArduinoJson.h> 

#define IR_PIN 2
#define RELAY_PIN 7
#define DHT_PIN 4
#define MQ_PIN A0
#define BATT_PIN A1

#define DHTTYPE DHT11
DHT dht(DHT_PIN, DHTTYPE);

unsigned long lastDetectionTime = 0;
const long runTimeAfterDetection = 5000;
bool motorActive = false;

unsigned long lastTelemetrieTime = 0;
const long intervalTelemetrie = 2000; 

void setup() {
  Serial.begin(9600);
  
  pinMode(IR_PIN, INPUT);
  pinMode(RELAY_PIN, OUTPUT);
  
  digitalWrite(RELAY_PIN, HIGH); 
  
  dht.begin();
}

void loop() {
  int irValue = digitalRead(IR_PIN);

  if (irValue == LOW) { 
    digitalWrite(RELAY_PIN, LOW); 
    motorActive = true;
    lastDetectionTime = millis();
  } else {
    if (motorActive && (millis() - lastDetectionTime > runTimeAfterDetection)) {
      digitalWrite(RELAY_PIN, HIGH); 
      motorActive = false;
    }
  }

  if (millis() - lastTelemetrieTime > intervalTelemetrie) {
    sendDataToPi();
    lastTelemetrieTime = millis();
  }
}

void sendDataToPi() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  int gas = analogRead(MQ_PIN);

  float voltage = readBatteryVoltage();

  StaticJsonDocument<200> doc;
  doc["temp"] = isnan(t) ? 0 : t;
  doc["hum"] = isnan(h) ? 0 : h;
  doc["co2"] = gas;
  doc["vbatt"] = voltage;
  doc["motor"] = motorActive ? "ON" : "OFF";

  serializeJson(doc, Serial);
  Serial.println();
}

float readBatteryVoltage() {
  int raw = analogRead(BATT_PIN);
  
  float v = (raw * 5.0 / 1023.0) * 3.127; 
  return v;
}
