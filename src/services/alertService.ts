import { supabase } from './supabase';
import { AlertItem } from '../types';

export async function fetchAlerts(): Promise<AlertItem[]> {
  const { data, error } = await supabase
    .from('alerts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching alerts:', error);
    return [];
  }
  return data || [];
}

export async function markAlertAsRead(alertId: string): Promise<boolean> {
  const { error } = await supabase
    .from('alerts')
    .update({ is_read: true })
    .eq('id', alertId);

  if (error) {
    console.error('Error marking alert as read:', error);
    return false;
  }
  return true;
}

export async function createAlert(alert: Omit<AlertItem, 'id' | 'created_at'>): Promise<AlertItem | null> {
  const { data, error } = await supabase
    .from('alerts')
    .insert([alert])
    .select()
    .single();

  if (error) {
    console.error('Error creating alert:', error);
    return null;
  }
  return data;
}

export function evaluateThresholdAlerts(params: {
  temperature?: number;
  humidity?: number | null;
  mq135_raw?: number;
  uvIndex?: number;
  rainProbability?: number;
  isOnline?: boolean;
}): Omit<AlertItem, 'id' | 'created_at'>[] {
  const alerts: Omit<AlertItem, 'id' | 'created_at'>[] = [];

  if (params.temperature !== undefined && params.temperature > 38) {
    alerts.push({
      alert_type: 'HIGH_TEMPERATURE',
      title: 'High Heat Advisory',
      message: `Extreme temperature recorded at ${params.temperature}°C. Heat exhaustion precautions advised.`,
      severity: 'warning',
      is_read: false,
      source: 'ESP32',
    });
  }

  if (params.humidity !== undefined && params.humidity !== null && (params.humidity > 85 || params.humidity < 20)) {
    alerts.push({
      alert_type: 'HUMIDITY_EXTREME',
      title: 'Unusual Relative Humidity',
      message: `Relative humidity at ${params.humidity}%. Outside standard comfort index (30%-65%).`,
      severity: 'info',
      is_read: false,
      source: 'ESP32',
    });
  }

  if (params.mq135_raw !== undefined && params.mq135_raw > 2200) {
    alerts.push({
      alert_type: 'MQ135_ABNORMAL',
      title: 'Elevated Gas Sensor Reading',
      message: `MQ-135 raw ADC level at ${params.mq135_raw}. Indication of ambient reducing gases or ventilation shift (uncalibrated ADC reference).`,
      severity: 'warning',
      is_read: false,
      source: 'ESP32',
    });
  }

  if (params.uvIndex !== undefined && params.uvIndex >= 8) {
    alerts.push({
      alert_type: 'HIGH_UV',
      title: 'Very High Solar UV Index',
      message: `Solar UV Index is ${params.uvIndex}. Direct sun protection required; risk of harm from unprotected exposure.`,
      severity: 'warning',
      is_read: false,
      source: 'Open-Meteo',
    });
  }

  if (params.rainProbability !== undefined && params.rainProbability >= 80) {
    alerts.push({
      alert_type: 'HEAVY_RAIN_PROBABILITY',
      title: 'High Precipitation Probability',
      message: `${params.rainProbability}% probability of imminent rain showers detected in meteorological model.`,
      severity: 'info',
      is_read: false,
      source: 'Open-Meteo',
    });
  }

  return alerts;
}
