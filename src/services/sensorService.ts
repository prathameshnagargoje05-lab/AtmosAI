import { supabase } from './supabase';
import { Device, SensorReading } from '../types';

export const OFFLINE_TIMEOUT_MS = 60 * 1000; // 60 seconds strict physical heartbeat window

export async function getDevices(): Promise<Device[]> {
  const { data, error } = await supabase
    .from('devices')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching devices:', error);
    return [];
  }

  // Evaluate dynamic online status strictly based on genuine last_seen timestamp (< 60s)
  return (data || []).map((dev) => {
    const isRecentlyActive = dev.last_seen 
      ? Date.now() - new Date(dev.last_seen).getTime() < OFFLINE_TIMEOUT_MS
      : false;
    return {
      ...dev,
      is_online: isRecentlyActive, // Strictly dynamic based on real-time elapsed heartbeat
    };
  });
}

export async function getLatestSensorReading(deviceId?: string): Promise<SensorReading | null> {
  let query = supabase
    .from('sensor_readings')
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
  return data[0];
}

export async function getSensorHistory(
  timeframe: '1h' | '6h' | '24h' | '7d' | '30d',
  deviceId?: string
): Promise<SensorReading[]> {
  const now = new Date();
  let pastTime = new Date();

  switch (timeframe) {
    case '1h':
      pastTime = new Date(now.getTime() - 60 * 60 * 1000);
      break;
    case '6h':
      pastTime = new Date(now.getTime() - 6 * 60 * 60 * 1000);
      break;
    case '24h':
      pastTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      pastTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      pastTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
  }

  let query = supabase
    .from('sensor_readings')
    .select('*')
    .gte('recorded_at', pastTime.toISOString())
    .order('recorded_at', { ascending: true });

  if (deviceId) {
    query = query.eq('device_id', deviceId);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching sensor history:', error);
    return [];
  }
  return data || [];
}

/**
 * Generate simulated benchmark readings strictly marked as DEMO MODE.
 * Clearly sets is_demo = true.
 */
export function generateDemoSensorReading(deviceId: string = 'demo-station'): SensorReading {
  return {
    id: `demo-${Date.now()}`,
    device_id: deviceId,
    temperature: +(24 + Math.sin(Date.now() / 10000) * 4 + (Math.random() - 0.5)).toFixed(1),
    humidity: null, // Bosch BMP280 does not support humidity (temperature & pressure only)
    pressure: +(1012.4 + (Math.random() - 0.5) * 1.5).toFixed(1),
    mq135_raw: Math.round(920 + Math.random() * 80),
    ldr_raw: Math.round(2100 + Math.random() * 300),
    recorded_at: new Date().toISOString(),
    is_demo: true,
    is_simulated: true,
  };
}
