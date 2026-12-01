/**
 * ============================================================================
 * ATMOSAI — COMPLETE PHYSICAL ESP32 ENVIRONMENTAL TELEMETRY FIRMWARE v3.5
 * ============================================================================
 * Platform: ESP32 DevKit V1 (ESP32-WROOM-32, 240MHz Dual-Core Xtensa LX6)
 * Target Backend: Supabase Cloud Edge Function (ingest-sensor-data)
 * Architecture: Zero-Fabrication Hardware Telemetry Engine (BMP280 Migration)
 *
 * SENSOR PINOUT & ELECTRICAL SPECIFICATIONS:
 * ----------------------------------------------------------------------------
 * 1. Bosch BMP280 (Ambient Temperature & High-Precision Barometric Pressure):
 *    - VCC  -> ESP32 3V3 (3.3V Regulated Output Rail)
 *    - GND  -> ESP32 GND
 *    - SCL  -> ESP32 GPIO 22 (I2C Clock)
 *    - SDA  -> ESP32 GPIO 21 (I2C Data)
 *    - CSB  -> ESP32 3V3 (Selects I2C Mode)
 *    - SDO  -> ESP32 GND (Hardwires I2C Address strictly to 0x76; fallback 0x77)
 *    - Chip ID -> 0x58 (Verified Bosch BMP280 silicon)
 *    - Note -> The BMP280 does NOT possess a relative humidity sensing chamber.
 *              Humidity is transmitted strictly as null. Zero fabrication.
 *
 * 2. MQ-135 Hazardous Air Quality Gas Sensor:
 *    - VCC  -> ESP32 VIN / 5V (5V rail required for internal SnO2 heating coil)
 *    - GND  -> ESP32 GND
 *    - AO   -> ESP32 GPIO 34 (ADC1 Channel 6) via 5V->3.3V resistor voltage divider (10k/20k)
 *    - DO   -> GPIO 27 (Not connected / unused in analog telemetry)
 *    - Note -> Raw 12-bit ADC value (0-4095). Rs/R0 semiconductor impedance physics.
 *
 * 3. LDR Optical Luminosity Photocell:
 *    - VCC  -> ESP32 3V3 (3.3V rail)
 *    - GND  -> ESP32 GND
 *    - AO   -> ESP32 GPIO 35 (ADC1 Channel 7)
 *    - DO   -> GPIO 26 (Not connected / unused)
 *    - Note -> Raw 12-bit ADC count (0-4095). Bounded strictly to 0-3.3V.
 *
 * 4. Diagnostic & Connectivity Status LED:
 *    - Built-in Blue LED -> ESP32 GPIO 2
 *    - Blinking rapidly  -> Wi-Fi pairing in progress
 *    - Solid ON          -> Wi-Fi connected and idle
 *    - Double pulse      -> Successful HTTPS telemetry ingestion into Supabase
 *    - OFF               -> Wi-Fi disconnected or fatal error
 * ============================================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Wire.h>
#include <time.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BMP280.h>
#include <ArduinoJson.h>

// ---------------------------------------------------------------------------
// 1. NETWORK & CLOUD INGESTION CONFIGURATION
// ---------------------------------------------------------------------------
// Enter your local 2.4 GHz Wi-Fi credentials:
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Supabase Cloud Deployed Edge Function Endpoint
const char* SUPABASE_INGEST_URL = "https://aslgbqphypttivoiwnez.supabase.co/functions/v1/ingest-sensor-data";

// AtmosAI Rotated Device Token
// [SECURITY NOTICE]: Paste your newly rotated secret from Supabase Edge Secrets (ATMOSAI_DEVICE_SECRET) below:
const char* DEVICE_TOKEN = "YOUR_ROTATED_DEVICE_SECRET";

// Unique Hardware Identifier registered in public.devices
const char* DEVICE_IDENTIFIER = "ATMOSAI_ESP32_001";

// ---------------------------------------------------------------------------
// 2. HARDWARE GPIO PIN DEFINITIONS
// ---------------------------------------------------------------------------
#define BMP280_SDA_PIN        21 // Bosch BMP280 I2C Data
#define BMP280_SCL_PIN        22 // Bosch BMP280 I2C Clock
#define MQ135_ADC_PIN         34 // MQ-135 Gas Sensor Analog Out (ADC1_CH6)
#define LDR_ADC_PIN           35 // LDR Optical Sensor Analog Out (ADC1_CH7)
#define STATUS_LED_PIN         2 // Built-in Blue LED on ESP32 DevKit V1

// I2C Addresses for Bosch BMP280
#define BMP280_PRIMARY_ADDR   0x76 // SDO connected to GND
#define BMP280_FALLBACK_ADDR  0x77 // SDO connected to 3.3V
#define BMP280_CHIP_ID        0x58 // Silicon Chip ID for Bosch BMP280

// Telemetry interval: Send packet every 10,000 ms (10 seconds)
#define TELEMETRY_INTERVAL_MS 10000

// Network & HTTP timeout: 15,000 ms (15 seconds)
#define HTTP_TIMEOUT_MS       15000

// MQ-135 bench pre-heat stabilization threshold: 180,000 ms (3 minutes)
#define MQ135_WARMUP_MS       180000

// ---------------------------------------------------------------------------
// 3. SECURITY & TLS CERTIFICATE CONFIGURATION
// ---------------------------------------------------------------------------
// Set to true to enforce strict X.509 Root CA certificate verification.
// Set to false for lightweight TLS without local RTC clock dependencies.
#define USE_STRICT_TLS_VALIDATION false

// Supabase Cloud (*.supabase.co) Google Trust Services / GlobalSign Root CA
// (Used when USE_STRICT_TLS_VALIDATION is true)
const char* SUPABASE_ROOT_CA_CERT = \
  "-----BEGIN CERTIFICATE-----\n" \
  "MIIDejCCAmKgAwIBAgIQf+UwvzMTQ77dghYQST2KGzANBgkqhkiG9w0BAQsFADBX\n" \
  "MQswCQYDVQQGEwJCRTEZMBcGA1UEChMQR2xvYmFsU2lnbiBudi1zYTEQMA4GA1UE\n" \
  "CxMHUm9vdCBDQTEbMBkGA1UEAxMSR2xvYmFsU2lnbiBSb290IENBMB4XDTIzMTEx\n" \
  "NTAzNDMyMVoXDTI4MDEyODAwMDA0MlowRzELMAkGA1UEBhMCVVMxIjAgBgNVBAoT\n" \
  "GUdvb2dsZSBUcnVzdCBTZXJ2aWNlcyBMTEMxFDASBgNVBAMTC0dUUyBSb290IFI0\n" \
  "MHYwEAYHKoZIzj0CAQYFK4EEACIDYgAE83Rzp2iLYK5DuDXFgTB7S0md+8Fhzube\n" \
  "Rr1r1WEYNa5A3XP3iZEwWus87oV8okB2O6nGuEfYKueSkWpz6bFyOZ8pn6KY019e\n" \
  "WIZlD6GEZQbR3IvJx3PIjGov5cSr0R2Ko4H/MIH8MA4GA1UdDwEB/wQEAwIBhjAd\n" \
  "BgNVHSUEFjAUBggrBgEFBQcDAQYIKwYBBQUHAwIwDwYDVR0TAQH/BAUwAwEB/zAd\n" \
  "BgNVHQ4EFgQUgEzW63T/STaj1dj8tT7FavCUHYwwHwYDVR0jBBgwFoAUYHtmGkUN\n" \
  "l8qJUC99BM00qP/8/UswNgYIKwYBBQUHAQEEKjAoMCYGCCsGAQUFBzAChhpodHRw\n" \
  "Oi8vaS5wa2kuZ29vZy9nc3IxLmNydDAtBgNVHR8EJjAkMCKgIKAehhxodHRwOi8v\n" \
  "Yy5wa2kuZ29vZy9yL2dzcjEuY3JsMBMGA1UdIAQMMAowCAYGZ4EMAQIBMA0GCSqG\n" \
  "SIb3DQEBCwUAA4IBAQAYQrsPBtYDh5bjP2OBDwmkoWhIDDkic574y04tfzHpn+cJ\n" \
  "odI2D4SseesQ6bDrarZ7C30ddLibZatoKiws3UL9xnELz4ct92vID24FfVbiI1hY\n" \
  "+SW6FoVHkNeWIP0GCbaM4C6uVdF5dTUsMVs/ZbzNnIdCp5Gxmx5ejvEau8otR/Cs\n" \
  "kGN+hr/W5GvT1tMBjgWKZ1i4//emhA1JG1BbPzoLJQvyEotc03lXjTaCzv8mEbep\n" \
  "8RqZ7a2CPsgRbuvTPBwcOMBBmuFeU88+FSBX6+7iP0il8b4Z0QFqIwwMHfs/L6K1\n" \
  "vepuoxtGzi4CZ68zJpiq1UvSqTbFJjtbD4seiMHl\n" \
  "-----END CERTIFICATE-----\n";

// ---------------------------------------------------------------------------
// 4. OBJECTS & GLOBAL STATE
// ---------------------------------------------------------------------------
Adafruit_BMP280 bmp; // Bosch BMP280 Digital Barometric Pressure & Temperature Sensor
unsigned long lastTelemetryTime = 0;
bool bmpInitialized = false;

// Forward Function Declarations
void connectWiFi();
void checkWiFiConnection();
void syncNtpTime();
bool initBMP280();
void sampleAndTransmit();
bool transmitTelemetryPacket(const String& jsonPayload);
void blinkStatusSuccess();

// ---------------------------------------------------------------------------
// 5. SETUP ROUTINE
// ---------------------------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("\n");
  Serial.println("==================================================================");
  Serial.println("       ATMOSAI ENVIRONMENTAL TELEMETRY STATION FIRMWARE v3.5      ");
  Serial.println("  Hardware: ESP32 DevKit V1 | Bosch BMP280 | Supabase Cloud      ");
  Serial.println("==================================================================");

  // Configure Status LED
  pinMode(STATUS_LED_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, LOW);

  // Configure ADC: 11dB attenuation yields full 0 - 3.3V safe dynamic range
  // 12-bit resolution provides discrete digital counts from 0 to 4095
  analogSetAttenuation(ADC_11db);
  analogReadResolution(12);

  // Initialize Bosch BMP280 on I2C bus
  initBMP280();

  // Connect to 2.4 GHz Wi-Fi network
  connectWiFi();

  Serial.println("\n[AtmosAI Setup] Initialization sequence complete. Starting 10s telemetry loop...\n");
}

// ---------------------------------------------------------------------------
// 6. BMP280 INITIALIZATION & RECOVERY HANDLER
// ---------------------------------------------------------------------------
bool initBMP280() {
  Wire.begin(BMP280_SDA_PIN, BMP280_SCL_PIN);

  Serial.print("[AtmosAI Hardware] Probing Bosch BMP280 on primary address 0x76 (SDO->GND)... ");

  if (bmp.begin(BMP280_PRIMARY_ADDR)) {
    uint8_t chipId = bmp.sensorID();
    Serial.printf("SUCCESS! (0x76 ACK, Chip ID: 0x%02X)\n", chipId);
    if (chipId == BMP280_CHIP_ID) {
      Serial.println("[AtmosAI Hardware] Confirmed: Authentic Bosch BMP280 detected (Chip ID 0x58).");
    }

    // Configure standard weather monitoring oversampling and filtering parameters
    bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,     /* Operating Mode. */
                    Adafruit_BMP280::SAMPLING_X2,     /* Temp. oversampling */
                    Adafruit_BMP280::SAMPLING_X16,    /* Pressure oversampling */
                    Adafruit_BMP280::FILTER_X16,      /* Filtering. */
                    Adafruit_BMP280::STANDBY_MS_500); /* Standby time. */

    bmpInitialized = true;
    return true;
  }

  Serial.println("FAILED.");
  Serial.print("[AtmosAI Hardware] Checking fallback address 0x77... ");

  if (bmp.begin(BMP280_FALLBACK_ADDR)) {
    uint8_t chipId = bmp.sensorID();
    Serial.printf("SUCCESS! (0x77 ACK, Chip ID: 0x%02X)\n", chipId);

    bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,
                    Adafruit_BMP280::SAMPLING_X2,
                    Adafruit_BMP280::SAMPLING_X16,
                    Adafruit_BMP280::FILTER_X16,
                    Adafruit_BMP280::STANDBY_MS_500);

    bmpInitialized = true;
    return true;
  }

  Serial.println("FAILED.");
  Serial.println("[AtmosAI Hardware ERROR] Bosch BMP280 sensor not detected on I2C bus!");
  Serial.println("[AtmosAI Wiring Check] Verify Dupont Connections:");
  Serial.println("  - BMP280 VCC -> ESP32 3V3 (3.3V rail only!)");
  Serial.println("  - BMP280 GND -> ESP32 GND");
  Serial.println("  - BMP280 SCL -> ESP32 GPIO 22");
  Serial.println("  - BMP280 SDA -> ESP32 GPIO 21");
  Serial.println("  - BMP280 CSB -> ESP32 3V3");
  Serial.println("  - BMP280 SDO -> ESP32 GND (selects 0x76; or 3V3 for 0x77)");
  bmpInitialized = false;
  return false;
}

// ---------------------------------------------------------------------------
// 7. WI-FI CONNECTION & RECONNECT MANAGEMENT
// ---------------------------------------------------------------------------
void connectWiFi() {
  Serial.print("[AtmosAI Network] Connecting to Wi-Fi SSID: \"");
  Serial.print(WIFI_SSID);
  Serial.println("\"...");

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 35) {
    delay(350);
    Serial.print(".");
    // Rapidly toggle LED while pairing with router
    digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN));
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    digitalWrite(STATUS_LED_PIN, HIGH); // Solid ON indicates healthy network connection
    Serial.println("\n[AtmosAI Network] Wi-Fi Connected Successfully!");
    Serial.print("[AtmosAI Network] Assigned IP Address : ");
    Serial.println(WiFi.localIP());
    Serial.print("[AtmosAI Network] Subnet Mask         : ");
    Serial.println(WiFi.subnetMask());
    Serial.print("[AtmosAI Network] Gateway IP          : ");
    Serial.println(WiFi.gatewayIP());
    Serial.print("[AtmosAI Network] Wi-Fi RSSI Signal   : ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm");

#if USE_STRICT_TLS_VALIDATION
    syncNtpTime();
#endif
  } else {
    digitalWrite(STATUS_LED_PIN, LOW);
    Serial.println("\n[AtmosAI Network ERROR] Wi-Fi connection timed out. Station will retry in main loop.");
  }
}

void checkWiFiConnection() {
  if (WiFi.status() == WL_CONNECTED) {
    return;
  }

  Serial.println("\n[AtmosAI Network WARNING] Wi-Fi link lost! Reconnecting to AP...");
  digitalWrite(STATUS_LED_PIN, LOW);

  WiFi.disconnect();
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttempt = millis();
  // Bounded 12-second reconnection attempt to prevent watchdog timeouts
  while (WiFi.status() != WL_CONNECTED && (millis() - startAttempt < 12000)) {
    delay(350);
    Serial.print(".");
    digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN));
  }

  if (WiFi.status() == WL_CONNECTED) {
    digitalWrite(STATUS_LED_PIN, HIGH);
    Serial.println("\n[AtmosAI Network] Wi-Fi Reconnected!");
    Serial.print("[AtmosAI Network] IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    digitalWrite(STATUS_LED_PIN, LOW);
    Serial.println("\n[AtmosAI Network ERROR] Reconnection attempt timed out; will retry next cycle.");
  }
}

void syncNtpTime() {
  Serial.println("[AtmosAI Security] Synchronizing system clock via SNTP for X.509 TLS certificate validation...");
  configTime(0, 0, "pool.ntp.org", "time.google.com");

  time_t now = time(nullptr);
  int ntpAttempts = 0;
  // Wait until epoch passes Jan 01 2024 (1704067200)
  while (now < 1704067200 && ntpAttempts < 20) {
    delay(500);
    Serial.print(".");
    now = time(nullptr);
    ntpAttempts++;
  }

  if (now >= 1704067200) {
    struct tm timeinfo;
    gmtime_r(&now, &timeinfo);
    Serial.printf("\n[AtmosAI Security] Clock Synchronized: %04d-%02d-%02d %02d:%02d:%02d UTC\n",
                  timeinfo.tm_year + 1900, timeinfo.tm_mon + 1, timeinfo.tm_mday,
                  timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
  } else {
    Serial.println("\n[AtmosAI Security WARNING] SNTP synchronization timed out.");
  }
}

// ---------------------------------------------------------------------------
// 8. MAIN EXECUTION LOOP
// ---------------------------------------------------------------------------
void loop() {
  // Ensure network is active before attempting transmission
  checkWiFiConnection();

  // Scheduled telemetry capture and dispatch
  unsigned long currentMillis = millis();
  if (currentMillis - lastTelemetryTime >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryTime = currentMillis;
    sampleAndTransmit();
  }
}

// ---------------------------------------------------------------------------
// 9. SENSOR SAMPLING & PAYLOAD DISPATCH (ZERO FABRICATION POLICY)
// ---------------------------------------------------------------------------
void sampleAndTransmit() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[AtmosAI Telemetry] Offline: Skipping transmission cycle (No Wi-Fi).");
    return;
  }

  // Auto-recover BMP280 if it was disconnected or failed on a previous cycle
  if (!bmpInitialized) {
    Serial.println("[AtmosAI Hardware] Retrying Bosch BMP280 sensor initialization...");
    if (!initBMP280()) {
      Serial.println("[AtmosAI Telemetry ERROR] Bosch BMP280 sensor unavailable.");
      Serial.println("[AtmosAI Policy] Telemetry transmission ABORTED for this cycle: Zero fabricated data permitted.");
      return; // Do NOT transmit fabricated or benchmark readings!
    }
  }

  // 1. Read authentic physical measurements from Bosch BMP280
  float temperature = bmp.readTemperature();
  float pressure    = bmp.readPressure() / 100.0F; // Convert Pascals to hPa

  // Strict physical validity verification: Reject NaN, bus hangs, or out-of-bounds readings
  // Note: BMP280 does NOT read humidity.
  if (isnan(temperature) || isnan(pressure) ||
      temperature < -40.0 || temperature > 85.0 ||
      pressure < 300.0 || pressure > 1150.0) {
    Serial.println("[AtmosAI Hardware ERROR] BMP280 returned NaN or out-of-bounds reading (I2C bus error).");
    Serial.println("[AtmosAI Policy] Telemetry transmission ABORTED: Zero fabricated data permitted.");
    bmpInitialized = false; // Trigger bus re-initialization on next cycle
    return; // Do NOT transmit corrupt or fabricated data!
  }

  // 2. Sample MQ-135 Hazardous Gas Sensor (GPIO 34 / ADC1_CH6)
  // Oversample 16 readings with 4ms delay between reads to reject high-frequency noise
  long mqSum = 0;
  const int NUM_ADC_SAMPLES = 16;
  for (int i = 0; i < NUM_ADC_SAMPLES; i++) {
    mqSum += analogRead(MQ135_ADC_PIN);
    delay(4);
  }
  int mq135_raw = constrain((int)(mqSum / NUM_ADC_SAMPLES), 0, 4095);

  // 3. Sample LDR Optical Photocell (GPIO 35 / ADC1_CH7)
  long ldrSum = 0;
  for (int i = 0; i < NUM_ADC_SAMPLES; i++) {
    ldrSum += analogRead(LDR_ADC_PIN);
    delay(4);
  }
  int ldr_raw = constrain((int)(ldrSum / NUM_ADC_SAMPLES), 0, 4095);

  // 4. Evaluate MQ-135 Heater Warm-Up Status
  unsigned long uptimeMs = millis();
  bool isMqWarmedUp = (uptimeMs >= MQ135_WARMUP_MS);

  // 5. Print comprehensive diagnostic telemetry capture to Serial Monitor
  Serial.println("\n------------------------------------------------------------------");
  Serial.println("              [AtmosAI Physical Sensor Telemetry Capture]         ");
  Serial.println("------------------------------------------------------------------");
  Serial.printf(" Device Identifier  : %s\n", DEVICE_IDENTIFIER);
  Serial.printf(" Temperature        : %.2f °C   (Bosch BMP280 Physical Probe)\n", temperature);
  Serial.printf(" Relative Humidity  : N/A        (Sensor not supported by BMP280 hardware)\n");
  Serial.printf(" Barometric Pressure: %.2f hPa  (Bosch BMP280 Physical Probe)\n", pressure);
  
  if (!isMqWarmedUp) {
    unsigned long remainingSec = (MQ135_WARMUP_MS - uptimeMs) / 1000;
    Serial.printf(" MQ-135 Gas Chamber : %d / 4095 [WARMING UP: %lu sec remaining]\n", mq135_raw, remainingSec);
    Serial.println("                      (Notice: Raw 12-bit ADC count. Pre-heat stabilization in progress)");
  } else {
    Serial.printf(" MQ-135 Gas Chamber : %d / 4095 [HEATER STABILIZED]\n", mq135_raw);
    Serial.println("                      (Notice: Raw 12-bit ADC count. Experimental physics model)");
  }

  Serial.printf(" LDR Optical Light  : %d / 4095 [RAW 12-BIT ADC]\n", ldr_raw);
  Serial.println("                      (Notice: Raw photocell voltage divider count. 0-3.3V safe range)");
  Serial.println("------------------------------------------------------------------");

  // 6. Serialize JSON Payload (Compatible with both ArduinoJson v6 and v7)
#if ARDUINOJSON_VERSION_MAJOR >= 7
  JsonDocument doc;
#else
  StaticJsonDocument<384> doc;
#endif

  doc["device_id"]   = DEVICE_IDENTIFIER;
  doc["temperature"] = round(temperature * 100.0) / 100.0;
  doc["humidity"]    = nullptr; // Explicitly null: BMP280 does not measure humidity. Zero fabrication!
  doc["pressure"]    = round(pressure * 100.0) / 100.0;
  doc["mq135_raw"]   = mq135_raw;
  doc["ldr_raw"]     = ldr_raw;

  String jsonPayload;
  serializeJson(doc, jsonPayload);

  Serial.print("[AtmosAI Ingest Dispatch] JSON Payload: ");
  Serial.println(jsonPayload);

  // 7. Dispatch HTTPS POST to Supabase Cloud Edge Function
  transmitTelemetryPacket(jsonPayload);
}

// ---------------------------------------------------------------------------
// 10. SECURE HTTPS POST WITH RETRY HANDLING & STATUS LED INDICATION
// ---------------------------------------------------------------------------
bool transmitTelemetryPacket(const String& jsonPayload) {
  const int MAX_RETRIES = 3;

  for (int attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    WiFiClientSecure client;

#if USE_STRICT_TLS_VALIDATION
    // Strict X.509 cryptographic root certificate validation
    client.setCACert(SUPABASE_ROOT_CA_CERT);
#else
    // Skip local certificate parsing; connection is still encrypted via TLS 1.2 / 1.3
    client.setInsecure();
#endif

    // Set 15-second socket timeout in milliseconds
    client.setTimeout(HTTP_TIMEOUT_MS);

    HTTPClient http;
    // Set 15-second HTTP request timeout in milliseconds
    http.setTimeout(HTTP_TIMEOUT_MS);

    Serial.printf("[AtmosAI Ingest] Connecting to Supabase Cloud (Attempt %d/%d)...\n", attempt, MAX_RETRIES);

    if (http.begin(client, SUPABASE_INGEST_URL)) {
      http.addHeader("Content-Type", "application/json");
      http.addHeader("x-device-token", DEVICE_TOKEN);

      // Pulse LED low during active transmission
      digitalWrite(STATUS_LED_PIN, LOW);
      int httpResponseCode = http.POST(jsonPayload);
      digitalWrite(STATUS_LED_PIN, HIGH);

      if (httpResponseCode >= 200 && httpResponseCode < 300) {
        Serial.printf("[AtmosAI Ingest SUCCESS] HTTP Status Code: %d\n", httpResponseCode);
        String response = http.getString();
        Serial.printf("[AtmosAI Server Response] %s\n", response.c_str());
        http.end();

        // Double-blink status LED to visually confirm packet was accepted
        blinkStatusSuccess();
        return true;
      } else {
        Serial.printf("[AtmosAI Ingest WARNING] HTTP Error Code: %d (%s)\n",
                      httpResponseCode, http.errorToString(httpResponseCode).c_str());
        if (httpResponseCode > 0) {
          String response = http.getString();
          Serial.printf("[AtmosAI Server Error Details] %s\n", response.c_str());
        }
      }
      http.end();
    } else {
      Serial.printf("[AtmosAI Ingest ERROR] Unable to initiate TLS connection on attempt %d.\n", attempt);
    }

    // Exponential retry backoff before next attempt
    if (attempt < MAX_RETRIES) {
      int backoffMs = attempt * 1500;
      Serial.printf("[AtmosAI Ingest] Retrying in %d ms...\n", backoffMs);
      delay(backoffMs);
    }
  }

  Serial.println("[AtmosAI Ingest ERROR] All transmission retries exhausted for this cycle.");
  return false;
}

// ---------------------------------------------------------------------------
// 11. DIAGNOSTIC LED BLINK HELPER
// ---------------------------------------------------------------------------
void blinkStatusSuccess() {
  // Rapid double pulse confirming telemetry delivery
  digitalWrite(STATUS_LED_PIN, LOW);
  delay(80);
  digitalWrite(STATUS_LED_PIN, HIGH);
  delay(80);
  digitalWrite(STATUS_LED_PIN, LOW);
  delay(80);
  digitalWrite(STATUS_LED_PIN, HIGH);
}
