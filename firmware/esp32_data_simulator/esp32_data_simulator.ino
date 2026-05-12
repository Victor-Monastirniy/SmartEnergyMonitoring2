#include <WiFi.h>
#include <PubSubClient.h>
#include <NTPClient.h>
#include <WiFiUdp.h>

// Налаштування мережі та брокера
// ssid - Назва мережі WiFi
// password - Пароль мережі WiFi
// mqtt_broker - Адреса брокера
// client_id - Назва клієнта (цього пристрою) для брокера
const char* ssid = "Vodafone-7C3C"; // Назва мережі WiFi
const char* password = "GD3phtqJBcmQNnQN"; // Пароль мережі WiFi
const char* mqtt_broker = "192.168.0.100"; // Адреса брокера, наприклад, 192.168.1.10 (або сайт)
const char* client_id = "ESP32_PHYSICAL_DATA_SIMULATOR"; // Назва клієнта (цього пристрою) для брокера

WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0;
const long interval = 2000; // 2 секунди

WiFiUDP ntpUDP;
const int UTC_0_shift = 0; 
NTPClient timeClient(ntpUDP, "pool.ntp.org", UTC_0_shift);

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi connected");
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    
    // Налаштування Last Will and Testament (LWT)
    String lastWillPayload = "{\"status\": \"offline\"}";
    
    if (client.connect(client_id, "sensor/data", 1, true, lastWillPayload.c_str())) {
      Serial.println("connected");
      // client.publish("sensor/data", "{\"status\": \"online\"}", true);
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  setup_wifi();
  client.setServer(mqtt_broker, 1883);
  timeClient.begin();
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();
  timeClient.update();

  unsigned long now = millis();
  if (now - lastMsg > interval) {
    lastMsg = now;

    // Генерація даних (імітація ваших параметрів)
    float solarV = 150.0 + ((float)random(0, 100) / 10.0);
    float solarI = 2.0 + ((float)random(0, 150) / 100.0);
    
    float chargeV = 27.0 + ((float)random(0, 100) / 100.0);
    float chargeI = 5.0 + ((float)random(0, 500) / 100.0);
    
    float dischargeV = 26.0 + ((float)random(0, 100) / 100.0);
    float dischargeI = 8.0 + ((float)random(0, 400) / 100.0);
    
    float batteryCharge = 82.0 + ((float)random(0, 50) / 10.0);

    unsigned long long timestampMs = ((unsigned long long) timeClient.getEpochTime()) * 1000;

    String payload = "{";
    payload += "\"status\":\"online\",";
    payload += "\"timestamp\":" + String(timestampMs) + ",";
    
    // Блок Solar
    payload += "\"solar\":{\"v\":" + String(solarV) + ",\"i\":" + String(solarI) + "},";
    
    // Блок Charge
    payload += "\"charge\":{\"v\":" + String(chargeV) + ",\"i\":" + String(chargeI) + "},";
    
    // Блок Discharge
    payload += "\"discharge\":{\"v\":" + String(dischargeV) + ",\"i\":" + String(dischargeI) + "},";
    
    // Блок Battery
    payload += "\"battery\":{\"charge\":" + String(batteryCharge) + "},";
    
    // Блок Devices (приклад з декількома пристроями)
    payload += "\"devices\":{";
    payload += "\"dev1\":{\"v\":230,\"i\":" + String(0.5 + (random(0, 50) / 100.0)) + "},";
    payload += "\"dev2\":{\"v\":230,\"i\":" + String(1.2 + (random(0, 80) / 100.0)) + "}";
    payload += "\"dev3\":{\"v\":0,\"i\":" + String(0) + "}";
    payload += "}";
    
    payload += "}";
    client.publish("sensor/data", payload.c_str(), false);
    Serial.println("Повний пакет відправлено:");
    Serial.println(payload);


  }
}