import { supabase } from './supabase';
import { 
  PollutantConcentrations, 
  PollutantSubIndex, 
  MQ135PhysicsMetrics, 
  AqiReadingRecord, 
  AqiCategory 
} from '../types';

/**
 * ============================================================================
 * 1. MQ-135 SENSOR PHYSICS & CIRCUIT MODELING
 * ============================================================================
 * 
 * Circuit Architecture:
 * - Microcontroller: ESP32 DevKit V1 (ESP32-WROOM-32)
 * - Sensor: Hanwei MQ-135 Tin Dioxide (SnO2) Air Quality Sensor
 * - MQ-135 Supply Voltage (Vin / Vc): 5.0V
 * - MQ-135 Internal Load Resistor (RL): 10 kΩ (10,000 Ω)
 * - Hardware Voltage Divider between MQ-135 AO pin and ESP32 GPIO 34:
 *     R1 = 10 kΩ (series from AO)
 *     R2 = 20 kΩ (pulldown to GND)
 *     Voltage Divider Ratio (k) = R2 / (R1 + R2) = 20k / (10k + 20k) = 2/3 ≈ 0.6667
 * - ESP32 ADC Resolution: 12-bit (0 - 4095 counts)
 * - ESP32 ADC Full Scale (with 11dB attenuation): 3.3V
 * 
 * Derivation of Sensor Resistance (Rs):
 *   1. Vadc = (rawAdc / 4095.0) * 3.3V
 *   2. Vout = Vadc / k = Vadc * 1.5
 *   3. Since Vout = Vc * (RL / (Rs + RL)):
 *      Rs = RL * ((Vc - Vout) / Vout)
 * 
 * Clean Air Baseline:
 *   In clean air, the MQ-135 datasheet defines Rs / R0 ≈ 3.6
 *   Therefore, R0 = Rs_clean_air / 3.6
 *   Nominal uncalibrated reference R0 ≈ 76.63 kΩ (76,630 Ω)
 * 
 * IMPORTANT SCIENTIFIC NOTICE:
 *   The MQ-135 is a broadband semiconductor sensor sensitive to NH3, NOx, Alcohol,
 *   Benzene, Smoke, and CO2. Because it lacks chromatographic or optical gas
 *   separation, it CANNOT selectively measure regulatory criteria pollutants
 *   (PM2.5, PM10, O3, low-ppb NO2/SO2) required for official U.S. EPA AQI.
 *   Official AQI is NEVER calculated directly from MQ-135 ADC.
 */

export const MQ135_VC = 5.0;            // Circuit supply voltage (Volts)
export const MQ135_RL = 10000;          // Load resistor (Ohms)
export const ESP32_ADC_MAX = 4095.0;    // 12-bit ADC max
export const ESP32_ADC_VREF = 3.3;      // ESP32 ADC full scale reference (Volts)
export const DIVIDER_RATIO = 20.0 / (10.0 + 20.0); // 2/3 = ~0.6667
export const NOMINAL_R0 = 76630;        // Reference R0 baseline in Ohms (~76.63 kΩ)
export const CLEAN_AIR_RATIO = 3.6;     // Rs / R0 in clean air baseline

export function calculateMQ135Parameters(
  rawAdc: number, 
  customR0: number = NOMINAL_R0
): MQ135PhysicsMetrics {
  const clampedAdc = Math.max(0, Math.min(4095, rawAdc));
  
  // 1. ESP32 Pin Voltage (GPIO 34)
  const vAdc = (clampedAdc / ESP32_ADC_MAX) * ESP32_ADC_VREF;
  
  // 2. Reconstructed MQ-135 AO pin voltage (before voltage divider)
  const vOut = Math.min(MQ135_VC, vAdc / DIVIDER_RATIO);
  
  // 3. Sensor element surface resistance Rs
  let rs: number;
  if (vOut <= 0.05) {
    rs = 1000000; // Open-circuit / high impedance lower bound (1 MΩ)
  } else if (vOut >= MQ135_VC - 0.02) {
    rs = 100;     // Saturation upper bound (100 Ω)
  } else {
    rs = MQ135_RL * ((MQ135_VC - vOut) / vOut);
  }
  
  // 4. Rs / R0 ratio
  const effectiveR0 = customR0 > 0 ? customR0 : NOMINAL_R0;
  const rsR0Ratio = rs / effectiveR0;
  
  return {
    rawAdc: clampedAdc,
    vAdc: Math.round(vAdc * 1000) / 1000,
    vOut: Math.round(vOut * 1000) / 1000,
    rs: Math.round(rs),
    r0: Math.round(effectiveR0),
    rsR0Ratio: Math.round(rsR0Ratio * 100) / 100,
    statusText: 'Experimental',
    isCalibrated: false,
    cleanAirBaseline: CLEAN_AIR_RATIO,
  };
}

/**
 * ============================================================================
 * 2. U.S. EPA AIR QUALITY INDEX (AQI) CALCULATION ENGINE
 * ============================================================================
 * 
 * Standard: U.S. EPA 40 CFR Part 58, Appendix G
 * Piecewise Linear Formula:
 *   Ip = [ (I_Hi - I_Lo) / (BP_Hi - BP_Lo) ] * (Cp - BP_Lo) + I_Lo
 * 
 * Breakpoints Table:
 * ----------------------------------------------------------------------------
 * Category                   AQI (I)   PM2.5 (µg/m³)  PM10 (µg/m³)  CO (ppm)  O3 (ppb)  NO2 (ppb)  SO2 (ppb)
 * ----------------------------------------------------------------------------
 * Good                       0 - 50    0.0 - 12.0     0 - 54        0.0 - 4.4 0 - 54    0 - 53     0 - 35
 * Moderate                   51 - 100  12.1 - 35.4    55 - 154      4.5 - 9.4 55 - 70   54 - 100   36 - 75
 * Unhealthy for Sensitive   101 - 150  35.5 - 55.4   155 - 254      9.5 - 12.4 71 - 85  101 - 360  76 - 185
 * Unhealthy                 151 - 200  55.5 - 150.4  255 - 354     12.5 - 15.4 86 - 105 361 - 649 186 - 304
 * Very Unhealthy            201 - 300 150.5 - 250.4  355 - 424     15.5 - 30.4 106 - 200 650 - 1249 305 - 604
 * Hazardous                 301 - 500 250.5 - 500.4  425 - 604     30.5 - 50.4 (O3 1hr) 1250 - 2049 605 - 1004
 * ----------------------------------------------------------------------------
 */

interface BreakpointRow {
  bpLo: number;
  bpHi: number;
  iLo: number;
  iHi: number;
}

const EPA_BREAKPOINTS: Record<string, BreakpointRow[]> = {
  pm2_5: [
    { bpLo: 0.0, bpHi: 12.0, iLo: 0, iHi: 50 },
    { bpLo: 12.1, bpHi: 35.4, iLo: 51, iHi: 100 },
    { bpLo: 35.5, bpHi: 55.4, iLo: 101, iHi: 150 },
    { bpLo: 55.5, bpHi: 150.4, iLo: 151, iHi: 200 },
    { bpLo: 150.5, bpHi: 250.4, iLo: 201, iHi: 300 },
    { bpLo: 250.5, bpHi: 500.4, iLo: 301, iHi: 500 },
  ],
  pm10: [
    { bpLo: 0, bpHi: 54, iLo: 0, iHi: 50 },
    { bpLo: 55, bpHi: 154, iLo: 51, iHi: 100 },
    { bpLo: 155, bpHi: 254, iLo: 101, iHi: 150 },
    { bpLo: 255, bpHi: 354, iLo: 151, iHi: 200 },
    { bpLo: 355, bpHi: 424, iLo: 201, iHi: 300 },
    { bpLo: 425, bpHi: 604, iLo: 301, iHi: 500 },
  ],
  ozone: [
    { bpLo: 0, bpHi: 54, iLo: 0, iHi: 50 },
    { bpLo: 55, bpHi: 70, iLo: 51, iHi: 100 },
    { bpLo: 71, bpHi: 85, iLo: 101, iHi: 150 },
    { bpLo: 86, bpHi: 105, iLo: 151, iHi: 200 },
    { bpLo: 106, bpHi: 200, iLo: 201, iHi: 300 },
    { bpLo: 201, bpHi: 400, iLo: 301, iHi: 500 },
  ],
  carbon_monoxide: [
    { bpLo: 0.0, bpHi: 4.4, iLo: 0, iHi: 50 },
    { bpLo: 4.5, bpHi: 9.4, iLo: 51, iHi: 100 },
    { bpLo: 9.5, bpHi: 12.4, iLo: 101, iHi: 150 },
    { bpLo: 12.5, bpHi: 15.4, iLo: 151, iHi: 200 },
    { bpLo: 15.5, bpHi: 30.4, iLo: 201, iHi: 300 },
    { bpLo: 30.5, bpHi: 50.4, iLo: 301, iHi: 500 },
  ],
  nitrogen_dioxide: [
    { bpLo: 0, bpHi: 53, iLo: 0, iHi: 50 },
    { bpLo: 54, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 101, bpHi: 360, iLo: 101, iHi: 150 },
    { bpLo: 361, bpHi: 649, iLo: 151, iHi: 200 },
    { bpLo: 650, bpHi: 1249, iLo: 201, iHi: 300 },
    { bpLo: 1250, bpHi: 2049, iLo: 301, iHi: 500 },
  ],
  sulphur_dioxide: [
    { bpLo: 0, bpHi: 35, iLo: 0, iHi: 50 },
    { bpLo: 36, bpHi: 75, iLo: 51, iHi: 100 },
    { bpLo: 76, bpHi: 185, iLo: 101, iHi: 150 },
    { bpLo: 186, bpHi: 304, iLo: 151, iHi: 200 },
    { bpLo: 305, bpHi: 604, iLo: 201, iHi: 300 },
    { bpLo: 605, bpHi: 1004, iLo: 301, iHi: 500 },
  ],
};

export function getAqiCategory(aqi: number): AqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

export function getAqiCategoryMetadata(category: AqiCategory | 'Not Available'): {
  color: string;
  bgClass: string;
  badgeClass: string;
  description: string;
} {
  switch (category) {
    case 'Good':
      return {
        color: '#10B981',
        bgClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        badgeClass: 'bg-emerald-500 text-slate-950 font-bold',
        description: 'Air quality is satisfactory, and air pollution poses little or no risk.',
      };
    case 'Moderate':
      return {
        color: '#EAB308',
        bgClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        badgeClass: 'bg-amber-500 text-slate-950 font-bold',
        description: 'Air quality is acceptable. Sensitive individuals should consider limiting prolonged outdoor exertion.',
      };
    case 'Unhealthy for Sensitive Groups':
      return {
        color: '#F97316',
        bgClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
        badgeClass: 'bg-orange-500 text-white font-bold',
        description: 'Members of sensitive groups may experience health effects. General public is not likely to be affected.',
      };
    case 'Unhealthy':
      return {
        color: '#EF4444',
        bgClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
        badgeClass: 'bg-rose-500 text-white font-bold',
        description: 'Everyone may begin to experience health effects; members of sensitive groups may experience more serious health effects.',
      };
    case 'Very Unhealthy':
      return {
        color: '#8B5CF6',
        bgClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        badgeClass: 'bg-purple-500 text-white font-bold',
        description: 'Health alert: Risk of health effects is increased for everyone. Avoid prolonged outdoor exertion.',
      };
    case 'Hazardous':
      return {
        color: '#881337',
        bgClass: 'bg-rose-950/40 text-rose-300 border-rose-500/40',
        badgeClass: 'bg-rose-900 text-white font-bold',
        description: 'Health warning of emergency conditions: Everyone is more likely to be affected. Remain indoors.',
      };
    default:
      return {
        color: '#94A3B8',
        bgClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
        badgeClass: 'bg-slate-600 text-white font-bold',
        description: 'Air Quality Index calculation is not available without certified criteria pollutant inputs.',
      };
  }
}

/**
 * Calculates a single pollutant's U.S. EPA sub-index.
 */
export function calculatePollutantSubIndex(
  pollutant: keyof PollutantConcentrations,
  rawConcentration: number
): PollutantSubIndex | null {
  const table = EPA_BREAKPOINTS[pollutant];
  if (!table || rawConcentration === null || rawConcentration === undefined || isNaN(rawConcentration)) {
    return null;
  }

  // Pre-process rounding per EPA standards
  let cp = rawConcentration;
  if (pollutant === 'pm2_5' || pollutant === 'carbon_monoxide') {
    cp = Math.floor(rawConcentration * 10) / 10; // Truncate to 1 decimal place
  } else {
    cp = Math.floor(rawConcentration); // Truncate to integer
  }

  // Find matching breakpoint bracket
  for (const bp of table) {
    if (cp >= bp.bpLo && cp <= bp.bpHi) {
      const subIndex = Math.round(
        ((bp.iHi - bp.iLo) / (bp.bpHi - bp.bpLo)) * (cp - bp.bpLo) + bp.iLo
      );
      
      const names: Record<string, { name: string; unit: string }> = {
        pm2_5: { name: 'PM2.5 (Fine Particles)', unit: 'µg/m³' },
        pm10: { name: 'PM10 (Inhalable Particles)', unit: 'µg/m³' },
        ozone: { name: 'Ozone (O3)', unit: 'ppb' },
        carbon_monoxide: { name: 'Carbon Monoxide (CO)', unit: 'ppm' },
        nitrogen_dioxide: { name: 'Nitrogen Dioxide (NO2)', unit: 'ppb' },
        sulphur_dioxide: { name: 'Sulphur Dioxide (SO2)', unit: 'ppb' },
      };

      return {
        code: pollutant,
        name: names[pollutant]?.name || pollutant,
        unit: names[pollutant]?.unit || 'µg/m³',
        concentration: rawConcentration,
        subIndex,
        category: getAqiCategory(subIndex),
      };
    }
  }

  // If concentration exceeds highest breakpoint, cap at 500 (Hazardous)
  if (cp > table[table.length - 1].bpHi) {
    return {
      code: pollutant,
      name: pollutant.toUpperCase(),
      unit: 'µg/m³',
      concentration: rawConcentration,
      subIndex: 500,
      category: 'Hazardous',
    };
  }

  return null;
}

/**
 * Calculates official composite EPA AQI across all provided pollutant concentrations.
 * Composite AQI = max(sub-index of each criteria pollutant).
 */
export function calculateEpaAqi(pollutants: PollutantConcentrations): {
  aqi: number | null;
  category: AqiCategory | 'Not Available';
  dominantPollutant: string | null;
  subIndices: PollutantSubIndex[];
  isValid: boolean;
} {
  const subIndices: PollutantSubIndex[] = [];

  for (const [key, value] of Object.entries(pollutants)) {
    if (value !== null && value !== undefined && !isNaN(value)) {
      const sub = calculatePollutantSubIndex(key as keyof PollutantConcentrations, value);
      if (sub) {
        subIndices.push(sub);
      }
    }
  }

  if (subIndices.length === 0) {
    return {
      aqi: null,
      category: 'Not Available',
      dominantPollutant: null,
      subIndices: [],
      isValid: false,
    };
  }

  // Find maximum sub-index (dominant pollutant)
  let maxSub = subIndices[0];
  for (const item of subIndices) {
    if (item.subIndex > maxSub.subIndex) {
      maxSub = item;
    }
  }

  return {
    aqi: maxSub.subIndex,
    category: getAqiCategory(maxSub.subIndex),
    dominantPollutant: maxSub.name,
    subIndices,
    isValid: true,
  };
}

/**
 * ============================================================================
 * 3. VERIFIED EXTERNAL AIR QUALITY API INTEGRATION (Open-Meteo)
 * ============================================================================
 */

export async function fetchExternalAirQuality(
  latitude: number, 
  longitude: number
): Promise<AqiReadingRecord> {
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Open-Meteo Air Quality API returned HTTP status ${response.status}`);
  }

  const data = await response.json();
  const current = data.current || {};

  // Extract criteria pollutants
  // Note: Open-Meteo provides CO in µg/m³; 1 ppm CO ≈ 1145 µg/m³ at STP
  const coRawUgM3 = current.carbon_monoxide;
  const coPpm = coRawUgM3 ? Math.round((coRawUgM3 / 1145) * 10) / 10 : undefined;

  // NO2 & SO2 in µg/m³; at STP: 1 ppb NO2 ≈ 1.88 µg/m³, 1 ppb SO2 ≈ 2.62 µg/m³, 1 ppb O3 ≈ 2.0 µg/m³
  const o3Ppb = current.ozone ? Math.round(current.ozone / 2.0) : undefined;
  const no2Ppb = current.nitrogen_dioxide ? Math.round(current.nitrogen_dioxide / 1.88) : undefined;
  const so2Ppb = current.sulphur_dioxide ? Math.round(current.sulphur_dioxide / 2.62) : undefined;

  const pollutants: PollutantConcentrations = {
    pm2_5: current.pm2_5 ?? null,
    pm10: current.pm10 ?? null,
    carbon_monoxide: coPpm ?? null,
    ozone: o3Ppb ?? null,
    nitrogen_dioxide: no2Ppb ?? null,
    sulphur_dioxide: so2Ppb ?? null,
  };

  // Run through our EPA AQI calculation engine
  const calculation = calculateEpaAqi(pollutants);

  // If Open-Meteo provided a direct us_aqi, prioritize it if valid
  const finalAqi = current.us_aqi !== undefined && current.us_aqi !== null 
    ? Math.round(current.us_aqi) 
    : calculation.aqi;

  const finalCategory = finalAqi !== null ? getAqiCategory(finalAqi) : 'Not Available';

  return {
    aqi: finalAqi,
    category: finalCategory,
    dominant_pollutant: calculation.dominantPollutant || 'Particulate Matter (PM2.5)',
    source: 'OPEN_METEO_API',
    standard: 'US_EPA',
    is_valid: finalAqi !== null,
    pollutants,
    subIndices: calculation.subIndices,
    recorded_at: new Date().toISOString(),
  };
}

/**
 * ============================================================================
 * 4. SUPABASE AQI RECORDS PERSISTENCE (Preserving Raw Telemetry)
 * ============================================================================
 */

export async function saveAqiRecord(record: AqiReadingRecord): Promise<boolean> {
  try {
    const { error } = await supabase.from('aqi_records').insert({
      device_id: record.device_id || null,
      aqi: record.aqi,
      category: record.category,
      dominant_pollutant: record.dominant_pollutant,
      source: record.source,
      standard: record.standard,
      is_valid: record.is_valid,
      pollutants: record.pollutants || {},
      recorded_at: record.recorded_at,
    });

    if (error) {
      console.warn('Could not save AQI record to Supabase (table may need creation):', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Error saving AQI record:', err);
    return false;
  }
}

export async function getLatestAqiRecord(deviceId?: string): Promise<AqiReadingRecord | null> {
  try {
    let query = supabase
      .from('aqi_records')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(1);

    if (deviceId) {
      query = query.eq('device_id', deviceId);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return null;
    }
    return data[0] as AqiReadingRecord;
  } catch (err) {
    console.warn('Error fetching latest AQI record:', err);
    return null;
  }
}
