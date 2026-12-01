export type WeatherConditionType = 'sunny' | 'cloudy' | 'rainy' | 'stormy' | 'foggy' | 'snowy';

export interface SensorReading {
  id: string;
  device_id: string;
  temperature: number;
  humidity: number | null; // null for Bosch BMP280 which does not have a humidity sensor
  pressure: number;
  mq135_raw: number;
  ldr_raw: number;
  recorded_at: string;
  is_demo?: boolean;
  is_simulated?: boolean;
}

export interface Device {
  id: string;
  device_name: string;
  device_identifier: string;
  location_name: string;
  latitude: number;
  longitude: number;
  is_online: boolean;
  last_seen: string | null;
  created_at?: string;
}

export interface HourlyWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  uvIndex: number;
  relativeHumidity: number;
}

export interface DailyWeather {
  date: string;
  temperatureMax: number;
  temperatureMin: number;
  apparentTemperatureMax: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  weatherCode: number;
  windSpeedMax: number;
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
}

export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  relativeHumidity: number;
  surfacePressure: number;
  precipitation: number;
  rainProbability: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
  uvIndex: number;
  cloudCover: number;
  weatherCode: number;
  weatherDescription: string;
  condition: WeatherConditionType;
  sunrise: string;
  sunset: string;
  isDay: boolean;
}

export interface WeatherData {
  current: CurrentWeather;
  hourly: HourlyWeather[];
  daily: DailyWeather[];
  location: {
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
  };
  lastUpdated: string;
}

export interface LocationSearchResult {
  id?: number | string;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  is_favourite?: boolean;
}

export interface AlertItem {
  id: string;
  user_id?: string | null;
  device_id?: string | null;
  alert_type: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  is_read: boolean;
  created_at: string;
  source?: 'ESP32' | 'Open-Meteo' | 'AI Model';
}

export interface AIPredictionItem {
  id: string;
  location_name: string;
  prediction_type: string;
  prediction_value: number;
  confidence: number;
  prediction_time: string;
  created_at: string;
  features_used?: string[];
  trend_direction?: 'increasing' | 'decreasing' | 'stable';
}

export interface UserProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
}

// ==========================================
// AIR QUALITY & MQ-135 CALIBRATION TYPES
// ==========================================

export type AqiStandard = 'US_EPA';

export type AqiCategory = 
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export interface PollutantConcentrations {
  pm2_5?: number | null;        // µg/m³
  pm10?: number | null;         // µg/m³
  ozone?: number | null;        // µg/m³ or ppb
  carbon_monoxide?: number | null; // µg/m³ or ppm
  nitrogen_dioxide?: number | null;// µg/m³ or ppb
  sulphur_dioxide?: number | null; // µg/m³ or ppb
}

export interface PollutantSubIndex {
  code: keyof PollutantConcentrations;
  name: string;
  unit: string;
  concentration: number;
  subIndex: number;
  category: AqiCategory;
}

export interface MQ135PhysicsMetrics {
  rawAdc: number;
  vAdc: number;             // Voltage at ESP32 GPIO 34 (0 - 3.3V)
  vOut: number;             // Voltage at MQ-135 analog out pin (0 - 5.0V, reconstructed from divider)
  rs: number;               // Sensor surface resistance in Ohms
  r0: number;               // Calibration reference resistance in Ohms
  rsR0Ratio: number;        // Rs / R0 ratio
  statusText: string;       // "Experimental"
  isCalibrated: boolean;    // false for raw MQ-135
  cleanAirBaseline: number; // reference clean-air ratio (~3.6)
}

export interface AqiReadingRecord {
  id?: string;
  device_id?: string | null;
  aqi: number | null;
  category: AqiCategory | 'Not Available';
  dominant_pollutant: string | null;
  source: 'OPEN_METEO_API' | 'CALIBRATED_SENSOR' | 'EXPERIMENTAL_MQ135';
  standard: AqiStandard;
  is_valid: boolean;
  pollutants?: PollutantConcentrations;
  subIndices?: PollutantSubIndex[];
  mq135Metrics?: MQ135PhysicsMetrics;
  recorded_at: string;
  created_at?: string;
}

