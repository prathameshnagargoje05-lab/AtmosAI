# AtmosAI: Smart Environmental Monitoring & AI-Powered Weather Intelligence Platform

AtmosAI is a production-grade environmental intelligence platform that converges physical IoT sensor telemetry (ESP32), real-time global meteorological forecasts (Open-Meteo), historical time-series analytics, and machine learning models (Scikit-Learn).

---

## 1. Visual Design Architecture (Inspired by References)

AtmosAI combines the best visual elements from the three design references:
- **Reference 1 Inspiration**: Deep glassmorphism (`backdrop-blur-xl`, `border-white/10`), atmospheric visual rain particles, micro-metric cards (Feels Like, Dew point, Precipitation, Visibility), Compass Dial wind gauge, and segmented UV spectrum bar.
- **Reference 2 Inspiration**: Cinematic cloud/storm backdrop, ultra-large high-contrast typography (`28°`, `Rainy Day`), clean geographic coordinate stamps, and 24-hour predictive curves.
- **Reference 3 Inspiration**: Dual-theme support (Dark Glassmorphic Space & Light Crisp Sky SaaS), clean sidebar navigation, gradient area chart fills, and modular sensor status cards.

Every metric card features an immutable source attribution badge:
- `🟢 ESP32 SENSOR` (Live physical microclimate probe)
- `🌐 OPEN-METEO API` (Verified meteorological forecast models)
- `🧠 ATMOSAI ML MODEL` (Scikit-learn trend extrapolation & IsolationForest anomaly detector)

---

## 2. System Architecture

```
[ ESP32-WROOM-32 ]
  ├─ BME280 (I2C: 0x76) -> Temp, RH, Pressure
  ├─ MQ-135 (ADC: GPIO 34) -> Raw Gas ADC
  └─ LDR Sensor (ADC: GPIO 35) -> Optical Flux
          │
          ▼ (HTTPS POST with x-device-token)
[ Supabase Edge Function: ingest-sensor-data ]
          │
          ▼ (Validated Insert)
[ Supabase PostgreSQL + Realtime CDC ]
          │
          ├────────────────────────┐
          ▼                        ▼
[ React + Vite + Tailwind ]   [ Python Scikit-Learn Pipeline ]
(Realtime Dashboard Streaming) (RandomForest & IsolationForest)
          ▲
          │ (REST API)
[ Open-Meteo Weather & Geocoding APIs ]
```

---

## 3. Technology Stack

- **Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS, Framer Motion, Recharts, Lucide React
- **Backend & Cloud**: Supabase PostgreSQL, Supabase Realtime CDC, Supabase Authentication, Supabase Edge Functions (Deno/TypeScript)
- **External APIs**: Open-Meteo Weather Forecast API, Open-Meteo Geocoding API
- **Edge Hardware**: ESP32-WROOM-32, Bosch BME280, MQ-135 Air Quality Sensor, LDR Photocell
- **Machine Learning**: Python 3.14, Scikit-learn, Pandas, NumPy, Joblib

---

## 4. Hardware Pinout & Wiring

| Sensor | ESP32 Pin | Interface / Notes |
| :--- | :--- | :--- |
| **BME280 VCC** | 3.3V | Regulated 3.3V supply |
| **BME280 GND** | GND | Common ground |
| **BME280 SDA** | GPIO 21 | I2C Data line |
| **BME280 SCL** | GPIO 22 | I2C Clock line |
| **MQ-135 VCC** | 5V / VIN | 5V required for internal SnO2 heater coil |
| **MQ-135 GND** | GND | Common ground |
| **MQ-135 AOUT** | GPIO 34 | Analog input (12-bit ADC, max 3.3V with voltage divider) |
| **LDR Pin 1** | 3.3V | Power side |
| **LDR Pin 2** | GPIO 35 | Voltage divider junction with 10kΩ pull-down resistor to GND |

> **Important Sensor Integrity Note**: The MQ-135 sensor outputs raw analog ADC readings. AtmosAI displays these strictly as raw ADC values (0–4095) and does not falsely claim certified AQI or specific gas ppm without controlled laboratory chamber calibration.

---

## 5. Getting Started & Running Locally

### Prerequisites
- Node.js >= 18
- Python >= 3.10
- Supabase Account / CLI

### Frontend Setup
```bash
# Navigate to project directory
cd atmosai

# Install dependencies
npm install

# Start development server
npm run dev
```

### Building for Cloudflare Pages
```bash
npm run build
# Deploy 'dist' folder directly to Cloudflare Pages
```

### Running Machine Learning Pipeline
```bash
# Install Python dependencies
pip install -r ml/requirements.txt

# Train models
python ml/train.py

# Run inference test
python ml/predict.py 28.5 62.0 1011.5 1150 2200
```
