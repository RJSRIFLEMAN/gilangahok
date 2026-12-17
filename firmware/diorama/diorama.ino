// Library: MFRC522 (miguelbalboa) 1.4.x, PubSubClient. Board: ESP32 Dev Module
#include <WiFi.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <MFRC522.h>

const char* WIFI_SSID = "NAMA_WIFI";
const char* WIFI_PASS = "PASSWORD_WIFI";
const char* BROKER    = "broker.hivemq.com";
#define TOPIC "diorama-ganti-kode-unik-8x2k"   // samakan dengan NEXT_PUBLIC_TOPIC
const char* DEVICE_ID = "diorama-esp32-38pin-01";
const char* SLOTS[6]  = {"jateng","jakarta","bali","batak","papua","aceh"};

const uint8_t SEL[3] = {25, 26, 27};  // 74HC138 A, B, C
const uint8_t CS_EN  = 21;            // 74HC138 /G2A (aktif LOW)
const uint8_t RST_ALL = 22;

MFRC522 rfid(CS_EN, MFRC522::UNUSED_PIN);
WiFiClient net;
PubSubClient mqtt(net);
String lastUid[6];
uint32_t lastSeen[6], lastRetry, lastPoll;
uint8_t idx = 0;

void selectReader(uint8_t n) {
  for (uint8_t b = 0; b < 3; b++) digitalWrite(SEL[b], (n >> b) & 1);
}

void keepOnline() {
  if (mqtt.connected() || WiFi.status() != WL_CONNECTED) return;
  if (millis() - lastRetry < 5000) return;
  lastRetry = millis();
  if (mqtt.connect(DEVICE_ID, TOPIC "/status", 0, true, "offline"))
    mqtt.publish(TOPIC "/status", "online", true);
}

void setup() {
  Serial.begin(115200);
  for (uint8_t p : SEL) pinMode(p, OUTPUT);
  pinMode(CS_EN, OUTPUT); digitalWrite(CS_EN, HIGH);
  pinMode(RST_ALL, OUTPUT); digitalWrite(RST_ALL, HIGH);
  delay(50);
  SPI.begin(18, 19, 23);
  for (uint8_t i = 0; i < 6; i++) {
    selectReader(i);
    rfid.PCD_Init();
    byte v = rfid.PCD_ReadRegister(MFRC522::VersionReg);
    Serial.printf("Reader %s: versi 0x%02X %s\n", SLOTS[i], v, (v == 0 || v == 0xFF) ? "(CEK KABEL)" : "OK");
  }
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  mqtt.setServer(BROKER, 1883);
  mqtt.setSocketTimeout(3);
}

void loop() {
  keepOnline();
  mqtt.loop();
  if (millis() - lastPoll < 30) return;
  lastPoll = millis();

  uint8_t i = idx;
  idx = (idx + 1) % 6;
  selectReader(i);
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  String uid;
  for (byte k = 0; k < rfid.uid.size; k++) {
    char h[3]; snprintf(h, sizeof h, "%02X", rfid.uid.uidByte[k]); uid += h;
  }
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  if (uid == lastUid[i] && millis() - lastSeen[i] < 3000) return;  // debounce
  lastUid[i] = uid; lastSeen[i] = millis();

  char json[160];
  snprintf(json, sizeof json, "{\"slot\":\"%s\",\"uid\":\"%s\",\"device_id\":\"%s\"}", SLOTS[i], uid.c_str(), DEVICE_ID);
  Serial.println(json);
  if (mqtt.connected()) mqtt.publish(TOPIC "/scan", json);
}
