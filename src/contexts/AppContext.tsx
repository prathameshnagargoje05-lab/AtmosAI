import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { fetchLiveWeatherData } from '../services/weatherApi';
import { getDevices, getLatestSensorReading, generateDemoSensorReading, OFFLINE_TIMEOUT_MS } from '../services/sensorService';
import { fetchAlerts, createAlert, evaluateThresholdAlerts } from '../services/alertService';
import { fetchExternalAirQuality, saveAqiRecord, getLatestAqiRecord } from '../services/aqiService';
import { PUNE_REGIONAL_LOCATIONS } from '../services/geocodingApi';
import { WeatherData, SensorReading, Device, LocationSearchResult, AlertItem, UserProfile, AqiReadingRecord } from '../types';

interface AppContextType {
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: () => Promise<void>;
  
  airQuality: AqiReadingRecord | null;
  airQualityLoading: boolean;
  refreshAirQuality: () => Promise<void>;
  
  currentLocation: LocationSearchResult;
  setCurrentLocation: (loc: LocationSearchResult) => void;
  savedLocations: LocationSearchResult[];
  toggleSaveLocation: (loc: LocationSearchResult) => Promise<void>;
  
  devices: Device[];
  selectedDevice: Device | null;
  setSelectedDevice: (device: Device | null) => void;
  deviceStatus: 'ONLINE' | 'OFFLINE' | 'CONNECTING';
  
  latestReading: SensorReading | null;
  isDemoMode: boolean;
  setIsDemoMode: (val: boolean) => void;
  
  alerts: AlertItem[];
  unreadAlertsCount: number;
  refreshAlerts: () => Promise<void>;
  markAlertRead: (id: string) => Promise<void>;
  
  user: any | null;
  profile: UserProfile | null;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Location state (defaulting to Pune)
  const [currentLocation, setCurrentLocation] = useState<LocationSearchResult>(PUNE_REGIONAL_LOCATIONS[0]);
  const [savedLocations, setSavedLocations] = useState<LocationSearchResult[]>(PUNE_REGIONAL_LOCATIONS.slice(0, 3));
  
  // Weather state
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Air Quality state
  const [airQuality, setAirQuality] = useState<AqiReadingRecord | null>(null);
  const [airQualityLoading, setAirQualityLoading] = useState<boolean>(true);
  
  // Hardware / ESP32 state
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<'ONLINE' | 'OFFLINE' | 'CONNECTING'>('CONNECTING');
  const [latestReading, setLatestReading] = useState<SensorReading | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  
  // Alerts state
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  
  // Auth state
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // 1. Fetch Weather & Air Quality Function
  const loadWeather = useCallback(async () => {
    try {
      setWeatherLoading(true);
      setWeatherError(null);
      const data = await fetchLiveWeatherData(
        currentLocation.latitude,
        currentLocation.longitude,
        currentLocation.name
      );
      setWeather(data);
    } catch (err: any) {
      console.error('Failed to fetch weather:', err);
      setWeatherError(err.message || 'Unable to load real-time weather');
    } finally {
      setWeatherLoading(false);
    }
  }, [currentLocation]);

  // Fetch Verified External Air Quality (Open-Meteo Air Quality API)
  const loadAirQuality = useCallback(async () => {
    try {
      setAirQualityLoading(true);
      const aqiData = await fetchExternalAirQuality(
        currentLocation.latitude,
        currentLocation.longitude
      );
      setAirQuality(aqiData);
      // Persist to Supabase aqi_records in background (preserves raw sensor_readings)
      saveAqiRecord(aqiData);
    } catch (err) {
      console.warn('Could not fetch external air quality:', err);
      // Check if we have cached aqi record in Supabase
      const cached = await getLatestAqiRecord(selectedDevice?.id);
      if (cached) {
        setAirQuality(cached);
      }
    } finally {
      setAirQualityLoading(false);
    }
  }, [currentLocation, selectedDevice]);

  useEffect(() => {
    loadWeather();
    loadAirQuality();
  }, [loadWeather, loadAirQuality]);

  // 2. Fetch Devices & Hardware Status
  const loadHardwareStatus = useCallback(async () => {
    try {
      const devList = await getDevices();
      setDevices(devList);
      
      const activeDev = devList.find(d => d.device_identifier === 'ATMOSAI_ESP32_001') || devList[0] || null;
      setSelectedDevice(activeDev);

      if (activeDev) {
        // Strict physical connectivity: Genuine packet within 60 seconds
        const isOnline = activeDev.last_seen 
          ? Date.now() - new Date(activeDev.last_seen).getTime() < OFFLINE_TIMEOUT_MS
          : false;
        setDeviceStatus(isOnline ? 'ONLINE' : 'OFFLINE');

        const reading = await getLatestSensorReading(activeDev.id);
        if (reading) {
          setLatestReading(reading);
        } else if (isDemoMode) {
          setLatestReading(generateDemoSensorReading(activeDev.id));
        } else {
          setLatestReading(null);
        }
      } else {
        setDeviceStatus('OFFLINE');
      }
    } catch (err) {
      console.warn('Failed loading hardware status:', err);
      setDeviceStatus('OFFLINE');
    }
  }, [isDemoMode]);

  useEffect(() => {
    loadHardwareStatus();
    const interval = setInterval(loadHardwareStatus, 10000); // Polling check every 10s
    return () => clearInterval(interval);
  }, [loadHardwareStatus]);

  // Real-time local heartbeat countdown ticker (checks every 3s)
  // Ensures device flips to OFFLINE strictly after 60 seconds without needing manual refresh
  useEffect(() => {
    const evaluateStrictConnectivity = () => {
      if (!selectedDevice || !selectedDevice.last_seen) {
        setDeviceStatus('OFFLINE');
        return;
      }
      const elapsedMs = Date.now() - new Date(selectedDevice.last_seen).getTime();
      const isPhysicallyOnline = elapsedMs < OFFLINE_TIMEOUT_MS;
      setDeviceStatus(prev => {
        const next = isPhysicallyOnline ? 'ONLINE' : 'OFFLINE';
        return prev === next ? prev : next;
      });
    };

    evaluateStrictConnectivity();
    const ticker = setInterval(evaluateStrictConnectivity, 3000);
    return () => clearInterval(ticker);
  }, [selectedDevice]);

  // Demo Mode simulated updates when active (never alters physical deviceStatus)
  useEffect(() => {
    if (!isDemoMode) return;
    const demoInterval = setInterval(() => {
      setLatestReading(generateDemoSensorReading(selectedDevice?.id || 'demo-station'));
    }, 4000);
    return () => clearInterval(demoInterval);
  }, [isDemoMode, selectedDevice]);

  // 3. Supabase Realtime Subscription for sensor_readings & devices
  useEffect(() => {
    const channel = supabase
      .channel('atmosai_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sensor_readings' },
        (payload) => {
          const newReading = payload.new as SensorReading;
          setLatestReading(newReading);
          
          // Only update deviceStatus to ONLINE if packet is genuine physical hardware
          // and verified within the strict 60s timeout window
          if (!newReading.is_simulated && !newReading.is_demo) {
            if (selectedDevice?.last_seen && (Date.now() - new Date(selectedDevice.last_seen).getTime() < OFFLINE_TIMEOUT_MS)) {
              setDeviceStatus('ONLINE');
            }
          }
          
          // Check for anomaly alerts
          const triggeredAlerts = evaluateThresholdAlerts({
            temperature: newReading.temperature,
            humidity: newReading.humidity,
            mq135_raw: newReading.mq135_raw,
          });
          triggeredAlerts.forEach(a => createAlert(a));
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'devices' },
        (payload) => {
          const updatedDev = payload.new as Device;
          const isOnline = updatedDev.last_seen 
            ? Date.now() - new Date(updatedDev.last_seen).getTime() < OFFLINE_TIMEOUT_MS
            : false;
          const refreshedDev = { ...updatedDev, is_online: isOnline };
          setDevices(prev => prev.map(d => d.id === updatedDev.id ? refreshedDev : d));
          if (selectedDevice?.id === updatedDev.id) {
            setSelectedDevice(refreshedDev);
            setDeviceStatus(isOnline ? 'ONLINE' : 'OFFLINE');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDevice]);

  // 4. Alerts
  const loadAlerts = useCallback(async () => {
    const data = await fetchAlerts();
    setAlerts(data);
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const markAlertRead = async (id: string) => {
    await supabase.from('alerts').update({ is_read: true }).eq('id', id);
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: true } : a));
  };

  // 5. Auth State
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        supabase.from('profiles').select('*').eq('id', session.user.id).single()
          .then(({ data }) => setProfile(data));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        supabase.from('profiles').select('*').eq('id', session.user.id).single()
          .then(({ data }) => setProfile(data));
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const toggleSaveLocation = async (loc: LocationSearchResult) => {
    const exists = savedLocations.some(l => l.name === loc.name);
    if (exists) {
      setSavedLocations(prev => prev.filter(l => l.name !== loc.name));
    } else {
      setSavedLocations(prev => [...prev, { ...loc, is_favourite: true }]);
    }
  };

  const unreadAlertsCount = alerts.filter(a => !a.is_read).length;

  return (
    <AppContext.Provider
      value={{
        weather,
        weatherLoading,
        weatherError,
        refreshWeather: loadWeather,
        airQuality,
        airQualityLoading,
        refreshAirQuality: loadAirQuality,
        currentLocation,
        setCurrentLocation,
        savedLocations,
        toggleSaveLocation,
        devices,
        selectedDevice,
        setSelectedDevice,
        deviceStatus,
        latestReading,
        isDemoMode,
        setIsDemoMode,
        alerts,
        unreadAlertsCount,
        refreshAlerts: loadAlerts,
        markAlertRead,
        user,
        profile,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
