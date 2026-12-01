import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Cpu, 
  Activity, 
  Thermometer, 
  Droplets, 
  Gauge, 
  Sun, 
  AlertTriangle, 
  Info, 
  ShieldAlert,
  Zap,
  Sliders,
  Radio,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { SourceBadge } from '../components/ui/SourceBadge';
import { LiveSensorCard } from '../components/sensors/LiveSensorCard';
import { AirQualityIndexCard } from '../components/sensors/AirQualityIndexCard';
import { getSensorHistory } from '../services/sensorService';
import { SensorReading } from '../types';

export const Environment: React.FC = () => {
  const { 
    latestReading, 
    airQuality,
    deviceStatus, 
    selectedDevice, 
    isDemoMode, 
    setIsDemoMode 
  } = useApp();

  const [history, setHistory] = useState<SensorReading[]>([]);
  const [selectedSensor, setSelectedSensor] = useState<'bmp280' | 'mq135' | 'ldr'>('bmp280');

  useEffect(() => {
    const loadHistory = async () => {
      const data = await getSensorHistory('24h', selectedDevice?.id);
      setHistory(data);
    };
    loadHistory();
  }, [selectedDevice]);

  const tempVal = latestReading ? latestReading.temperature : 25.4;
  const humVal = latestReading && latestReading.humidity !== null && latestReading.humidity !== undefined ? latestReading.humidity : null;
  const pressVal = latestReading ? latestReading.pressure : 1012.3;
  const mqVal = latestReading ? latestReading.mq135_raw : 950;
  const ldrVal = latestReading ? latestReading.ldr_raw : 2100;

  // Chart data
  const chartPoints = history.length > 0 
    ? history.map(r => ({
        time: new Date(r.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        temperature: r.temperature,
        humidity: r.humidity,
        pressure: r.pressure,
        mq135_raw: r.mq135_raw,
        ldr_raw: r.ldr_raw,
      }))
    : isDemoMode 
      ? Array.from({ length: 16 }).map((_, i) => ({
          time: `${i * 2}:00`,
          temperature: +(24 + Math.sin(i / 2) * 3).toFixed(1),
          humidity: null,
          pressure: +(1012 + Math.sin(i / 3)).toFixed(1),
          mq135_raw: Math.round(900 + Math.sin(i) * 150),
          ldr_raw: Math.round(1800 + Math.cos(i) * 600),
        }))
      : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Physical Microclimate Telemetry
            </h1>
            <SourceBadge source="ESP32" isLive={deviceStatus === 'ONLINE' || isDemoMode} />
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time physical probe telemetry from Bosch BMP280 (I2C), MQ-135 Gas Chamber, and LDR Photocell
          </p>
        </div>

        {/* Demo Switch and Connection Pill */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsDemoMode(!isDemoMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
              isDemoMode
                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 ring-2 ring-amber-500/20'
                : 'border-slate-200 dark:border-white/10 bg-white dark:bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shadow-xs dark:shadow-none'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>{isDemoMode ? 'Demo Active' : 'Simulate Demo Data'}</span>
          </button>

          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
            deviceStatus === 'ONLINE'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30'
              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30'
          }`}>
            <Radio className={`w-3.5 h-3.5 ${deviceStatus === 'ONLINE' ? 'animate-pulse' : ''}`} />
            <span>{deviceStatus}</span>
          </div>
        </div>
      </div>

      {/* Offline Alert Banner if offline & not in demo */}
      {deviceStatus === 'OFFLINE' && !isDemoMode && (
        <div className="glass-card rounded-3xl p-6 border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300">
          <div className="flex items-start gap-3.5">
            <ShieldAlert className="w-7 h-7 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                DEVICE OFFLINE — WAITING FOR SENSOR DATA
              </h3>
              <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-1.5 leading-relaxed">
                The ESP32 microcontroller (<span className="font-mono font-bold text-rose-950 dark:text-white">ATMOSAI_ESP32_001</span>) is currently disconnected from the telemetry ingestion endpoint. Readings will stream in automatically when the MCU reconnects to Wi-Fi. You can enable <strong>Simulate Demo Data</strong> in the top-right to inspect sample telemetry curves.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Primary Air Quality Index (AQI) Card */}
      <AirQualityIndexCard
        aqiRecord={airQuality}
        rawAdc={mqVal}
        isDeviceOnline={deviceStatus === 'ONLINE'}
        isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
      />

      {/* 5 Primary Hardware Telemetry Cards with Gauges & Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <LiveSensorCard
          title="BMP280 Ambient Temp"
          sensorCode="Bosch BMP280"
          interfacePin="I2C (0x76)"
          value={tempVal}
          unit="°C"
          min={0}
          max={50}
          color="emerald"
          statusText={tempVal > 35 ? 'High Temperature' : 'Comfortable'}
          sparklineData={[tempVal - 1.5, tempVal - 0.7, tempVal + 0.2, tempVal - 0.1, tempVal]}
          isOnline={deviceStatus === 'ONLINE'}
          isDemo={isDemoMode}
          isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
          note="Factory calibrated semiconductor thermistor"
        />

        <LiveSensorCard
          title="BMP280 Barometric Pressure"
          sensorCode="Bosch BMP280"
          interfacePin="I2C (0x76)"
          value={pressVal}
          unit="hPa"
          min={900}
          max={1100}
          color="sky"
          statusText="Atmospheric Equilibrium"
          sparklineData={[pressVal - 1.5, pressVal - 0.5, pressVal + 0.8, pressVal - 0.2, pressVal]}
          isOnline={deviceStatus === 'ONLINE'}
          isDemo={isDemoMode}
          isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
          note="Piezo-resistive pressure sensor (±1 hPa accuracy)"
        />

        <LiveSensorCard
          title="Relative Humidity"
          sensorCode="Bosch BMP280"
          interfacePin="N/A"
          value={humVal !== null ? humVal : "N/A"}
          displayValue={humVal !== null ? humVal : "N/A"}
          unit={humVal !== null ? "%" : ""}
          min={0}
          max={100}
          color="sky"
          statusText={humVal !== null ? (humVal > 70 ? 'High Moisture' : 'Comfortable Band') : "Not Supported"}
          sparklineData={humVal !== null ? [humVal - 3, humVal - 1, humVal + 2, humVal - 0.5, humVal] : [0, 0, 0, 0, 0]}
          isOnline={deviceStatus === 'ONLINE'}
          isDemo={isDemoMode}
          isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
          note="N/A – Sensor not supported by BMP280"
        />

        <LiveSensorCard
          title="MQ-135 Air Quality Sensor"
          sensorCode="SnO2 Resistance"
          interfacePin="GPIO 34 (ADC1)"
          value={mqVal}
          unit="ADC"
          min={0}
          max={4095}
          color="amber"
          statusText="Experimental"
          sparklineData={[mqVal - 70, mqVal - 20, mqVal + 40, mqVal - 10, mqVal]}
          isOnline={deviceStatus === 'ONLINE'}
          isDemo={isDemoMode}
          isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
          note="MQ-135 Air Quality Sensor: Experimental. SnO2 semiconductor impedance; not official AQI."
        />

        <LiveSensorCard
          title="LDR Solar Photons"
          sensorCode="Optical Photocell"
          interfacePin="GPIO 35 (ADC1)"
          value={ldrVal}
          unit="ADC"
          min={0}
          max={4095}
          color="purple"
          statusText={ldrVal > 2500 ? 'Direct Sunlight' : 'Ambient Flux'}
          sparklineData={[ldrVal - 250, ldrVal - 80, ldrVal + 180, ldrVal - 30, ldrVal]}
          isOnline={deviceStatus === 'ONLINE'}
          isDemo={isDemoMode}
          isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
          note="CdS photoresistor with 10k pulldown"
        />
      </div>

      {/* Interactive Time-Series Telemetry Recharts Graph */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Hardware Telemetry Time-Series Progression
            </h3>
            <p className="text-xs text-slate-400">Live PostgreSQL time-series logs ingested from ESP32 edge MCU</p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 text-xs font-bold">
            <button
              onClick={() => setSelectedSensor('bmp280')}
              className={`px-3 py-1 rounded-lg transition-all ${
                selectedSensor === 'bmp280' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              BMP280 Temp & Pressure
            </button>
            <button
              onClick={() => setSelectedSensor('mq135')}
              className={`px-3 py-1 rounded-lg transition-all ${
                selectedSensor === 'mq135' ? 'bg-amber-500 text-slate-950 font-bold shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              MQ-135 Gas ADC
            </button>
            <button
              onClick={() => setSelectedSensor('ldr')}
              className={`px-3 py-1 rounded-lg transition-all ${
                selectedSensor === 'ldr' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              LDR Light ADC
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          {chartPoints.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
              <Activity className="w-8 h-8 text-slate-500 mb-2" />
              <span>Waiting for sensor packet ingestion from Supabase...</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {selectedSensor === 'bmp280' ? (
                <AreaChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bmpTempGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="bmpPressGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis yAxisId="temp" stroke="#10B981" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                  <YAxis yAxisId="press" orientation="right" stroke="#38BDF8" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '16px',
                      color: '#fff',
                    }}
                  />
                  <Area
                    yAxisId="temp"
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature (°C)"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#bmpTempGrad)"
                  />
                  <Area
                    yAxisId="press"
                    type="monotone"
                    dataKey="pressure"
                    name="Pressure (hPa)"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#bmpPressGrad)"
                  />
                </AreaChart>
              ) : selectedSensor === 'mq135' ? (
                <AreaChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mqGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '16px',
                      color: '#fff',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="mq135_raw"
                    name="MQ-135 Raw ADC"
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#mqGrad)"
                  />
                </AreaChart>
              ) : (
                <AreaChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ldrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A855F7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#A855F7" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '16px',
                      color: '#fff',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="ldr_raw"
                    name="LDR Optical ADC"
                    stroke="#A855F7"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#ldrGrad)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
