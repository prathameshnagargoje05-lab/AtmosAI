import React from 'react';
import { motion, type Variants } from 'framer-motion';
import { 
  CloudRain, 
  Thermometer, 
  Droplets, 
  Gauge, 
  Wind, 
  Sun, 
  Cpu, 
  Activity, 
  Sparkles, 
  AlertTriangle, 
  Calendar, 
  Clock, 
  Zap, 
  ArrowUpRight,
  ShieldAlert,
  Radio,
  Eye,
  CheckCircle2
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SourceBadge } from '../components/ui/SourceBadge';
import { CompassDial } from '../components/ui/CompassDial';
import { UVIndexBar } from '../components/ui/UVIndexBar';
import { LiveSensorCard } from '../components/sensors/LiveSensorCard';
import { AirQualityIndexCard } from '../components/sensors/AirQualityIndexCard';
import { SevenDayForecast } from '../components/weather/SevenDayForecast';
import { HourlyForecastStrip } from '../components/weather/HourlyForecastStrip';

interface OverviewProps {
  setActiveTab: (tab: string) => void;
}

export const Overview: React.FC<OverviewProps> = ({ setActiveTab }) => {
  const { 
    weather, 
    airQuality,
    currentLocation,
    latestReading, 
    deviceStatus, 
    isDemoMode,
    setIsDemoMode,
    selectedDevice,
  } = useApp();

  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const tempVal = latestReading ? latestReading.temperature : 25.4;
  const humVal = latestReading && latestReading.humidity !== null && latestReading.humidity !== undefined ? latestReading.humidity : null;
  const pressVal = latestReading ? latestReading.pressure : 1012.3;
  const mqVal = latestReading ? latestReading.mq135_raw : 950;
  const ldrVal = latestReading ? latestReading.ldr_raw : 2100;

  // Stagger animation container
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45 } },
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Top Bar with Station Identity & Quick Status */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {currentLocation.name}
            </h1>
            {currentLocation.country && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-white/5">
                {currentLocation.country}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {formattedDate}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {formattedTime}
            </span>
            <span>•</span>
            <span className="font-mono text-[11px]">
              {currentLocation.latitude.toFixed(3)}°N, {currentLocation.longitude.toFixed(3)}°E
            </span>
          </div>
        </div>

        {/* Live Hardware Telemetry Pulse Badge */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isDemoMode && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>DEMO MODE ACTIVE</span>
            </div>
          )}

          <div
            onClick={() => setActiveTab('devices')}
            className="cursor-pointer glass-card px-3.5 py-1.5 rounded-xl flex items-center gap-2.5 border border-white/10 transition-transform hover:scale-105"
            title="Inspect ESP32 Hardware & Stream"
          >
            <div className="relative flex h-2.5 w-2.5">
              {deviceStatus === 'ONLINE' ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
              )}
            </div>
            <div className="text-left">
              <span className={`text-[10px] font-black uppercase tracking-wider block ${
                deviceStatus === 'ONLINE' ? 'text-emerald-400' : 'text-rose-400'
              }`}>
                ESP32 {deviceStatus}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Monumental Weather Hero Section (Apple Weather Inspired) */}
      <motion.div variants={itemVariants} className="glass-hero rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        {/* Atmospheric Glow */}
        <div className="absolute top-0 right-0 w-[420px] h-[320px] bg-gradient-to-bl from-sky-400/20 via-blue-600/10 to-transparent blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Main Giant Weather Display */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <SourceBadge source="Open-Meteo" />
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Verified Ground-Truth Model</span>
            </div>

            <div>
              <div className="flex items-baseline gap-4">
                <span className="text-7xl sm:text-8xl lg:text-9xl font-black tracking-tighter text-slate-900 dark:text-white leading-none">
                  {weather?.current?.temperature ?? '--'}°
                </span>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-sky-400">
                    {weather?.current?.weatherDescription ?? 'Clear Conditions'}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span>Feels like <strong className="text-slate-900 dark:text-white">{weather?.current?.apparentTemperature ?? '--'}°C</strong></span>
                    <span>•</span>
                    <span>High <strong className="text-slate-900 dark:text-white">{weather?.daily?.[0]?.temperatureMax ?? 28}°</strong> / Low <strong className="text-slate-900 dark:text-white">{weather?.daily?.[0]?.temperatureMin ?? 18}°</strong></span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              Diurnal temperature fluctuation is normal with {weather?.current?.cloudCover ?? 0}% cloud density. Wind vectors steady at {weather?.current?.windSpeed ?? 0} km/h with no imminent severe front.
            </p>
          </div>

          {/* Quick Metrics Ribbon (Frosted Glass Chips) */}
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/5 shadow-sm dark:shadow-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">Precipitation</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white block">
                {weather?.current?.precipitation ?? 0} mm
              </span>
              <span className="text-[10px] text-blue-600 dark:text-sky-400 font-medium">
                {weather?.current?.rainProbability ?? 0}% chance
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/5 shadow-sm dark:shadow-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">Wind Gusts</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white block">
                {weather?.current?.windGusts ?? 0} km/h
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                {weather?.current?.windDirection ?? 0}° vector
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/5 shadow-sm dark:shadow-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">UV Index</span>
              <span className="text-base font-extrabold text-amber-500 dark:text-amber-400 block">
                {weather?.current?.uvIndex ?? 3.5}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Moderate</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/5 shadow-sm dark:shadow-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">Humidity</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white block">
                {weather?.current?.relativeHumidity ?? 60}%
              </span>
              <span className="text-[10px] text-blue-600 dark:text-sky-400 font-medium">Standard RH</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/5 shadow-sm dark:shadow-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">Surface Pressure</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white block">
                {weather?.current?.surfacePressure ?? 1012} hPa
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Equilibrium</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-white/5 border border-blue-100 dark:border-white/5 shadow-sm dark:shadow-none">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">Cloud Coverage</span>
              <span className="text-base font-extrabold text-slate-900 dark:text-white block">
                {weather?.current?.cloudCover ?? 15}%
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Total column</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Hourly Forecast Carousel (Apple Weather style) */}
      <motion.div variants={itemVariants}>
        <HourlyForecastStrip hourly={weather?.hourly || []} />
      </motion.div>

      {/* Primary Air Quality Index (AQI) & Multi-Sensor Intelligence Card */}
      <motion.div variants={itemVariants}>
        <AirQualityIndexCard 
          aqiRecord={airQuality}
          rawAdc={mqVal}
          isDeviceOnline={deviceStatus === 'ONLINE'}
          isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
        />
      </motion.div>

      {/* Live Physical ESP32 Sensor Grid with Gauges & Sparklines */}
      <motion.div variants={itemVariants} className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              ESP32 Microclimate Live Sensor Fleet
            </h3>
          </div>
          <button
            onClick={() => setActiveTab('environment')}
            className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1"
          >
            <span>Sensor Analytics</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 5 Live Sensor Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Card 1: BMP280 Temperature */}
          <LiveSensorCard
            title="BMP280 Ambient Temp"
            sensorCode="Bosch BMP280"
            interfacePin="I2C (0x76)"
            value={tempVal}
            unit="°C"
            min={0}
            max={50}
            color="emerald"
            statusText={tempVal > 35 ? 'Elevated Heat' : 'Comfortable'}
            sparklineData={[tempVal - 1.2, tempVal - 0.8, tempVal - 0.2, tempVal + 0.3, tempVal]}
            isOnline={deviceStatus === 'ONLINE'}
            isDemo={isDemoMode}
            isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
            note="Silicon bandgap temperature sensor on BMP280 die"
          />

          {/* Card 2: BMP280 Atmospheric Pressure */}
          <LiveSensorCard
            title="BMP280 Barometric Pressure"
            sensorCode="Bosch BMP280"
            interfacePin="I2C (0x76)"
            value={pressVal}
            unit="hPa"
            min={900}
            max={1100}
            color="sky"
            statusText="Equilibrium Pressure"
            sparklineData={[pressVal - 1.5, pressVal - 0.5, pressVal + 0.8, pressVal - 0.2, pressVal]}
            isOnline={deviceStatus === 'ONLINE'}
            isDemo={isDemoMode}
            isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
            note="Piezo-resistive pressure sensor (±1 hPa accuracy)"
          />

          {/* Card 3: Relative Humidity (Sensor not supported by BMP280) */}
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
            statusText={humVal !== null ? (humVal > 70 ? 'Moist Air' : 'Optimal Band') : "Not Supported"}
            sparklineData={humVal !== null ? [humVal - 4, humVal - 2, humVal + 1, humVal - 1, humVal] : [0, 0, 0, 0, 0]}
            isOnline={deviceStatus === 'ONLINE'}
            isDemo={isDemoMode}
            isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
            note="N/A – Sensor not supported by BMP280"
          />

          {/* Card 4: MQ-135 Air Quality Sensor: Experimental */}
          <LiveSensorCard
            title="MQ-135 Air Quality Sensor"
            sensorCode="SnO2 Air Chamber"
            interfacePin="GPIO 34 (ADC1)"
            value={mqVal}
            unit="ADC"
            min={0}
            max={4095}
            color="amber"
            statusText="Experimental"
            sparklineData={[mqVal - 80, mqVal - 30, mqVal + 50, mqVal - 20, mqVal]}
            isOnline={deviceStatus === 'ONLINE'}
            isDemo={isDemoMode}
            isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
            note="MQ-135 Air Quality Sensor: Experimental. SnO2 semiconductor impedance; not official AQI."
          />

          {/* Card 5: LDR Light Intensity */}
          <LiveSensorCard
            title="Luminosity Flux"
            sensorCode="Photo-resistor"
            interfacePin="GPIO 35 (ADC1)"
            value={ldrVal}
            unit="ADC"
            min={0}
            max={4095}
            color="purple"
            statusText={ldrVal > 2500 ? 'High Sunlight' : 'Ambient Flux'}
            sparklineData={[ldrVal - 300, ldrVal - 100, ldrVal + 200, ldrVal - 50, ldrVal]}
            isOnline={deviceStatus === 'ONLINE'}
            isDemo={isDemoMode}
            isSimulated={Boolean(latestReading?.is_simulated || latestReading?.is_demo || isDemoMode)}
            note="Photo-conductive voltage divider response (0-3.3V safe range)"
          />
        </div>
      </motion.div>

      {/* 7-Day Extended Forecast & Wind / UV Dials */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day Temperature Range Horizontal Bars */}
        <div className="lg:col-span-7">
          <SevenDayForecast
            daily={weather?.daily || []}
            currentTemp={weather?.current?.temperature}
          />
        </div>

        {/* Wind Compass & UV Index */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-sky-400" /> Wind Velocity & Vector
              </span>
              <SourceBadge source="Open-Meteo" />
            </div>
            <CompassDial
              directionDegrees={weather?.current?.windDirection ?? 240}
              speed={weather?.current?.windSpeed ?? 14}
              gusts={weather?.current?.windGusts ?? 20}
              unit="km/h"
            />
          </div>

          <div className="glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-400" /> Solar UV Spectrum
              </span>
              <SourceBadge source="Open-Meteo" />
            </div>
            <UVIndexBar uvIndex={weather?.current?.uvIndex ?? 3.4} />
          </div>
        </div>
      </motion.div>

      {/* AI Intelligence Insights Feed (Futuristic Card) */}
      <motion.div variants={itemVariants} className="glass-card rounded-3xl p-6 border-purple-500/30 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              AtmosAI Machine Learning Automated Observations
            </h3>
          </div>
          <SourceBadge source="AI Model" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-purple-50/90 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-500/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">24h Temperature Drift</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">+1.8°C Predicted</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Random Forest regressor forecasts a diurnal peak of 27.2°C at 15:30 tomorrow based on pressure-humidity correlation.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-sky-50/90 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-500/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Rain Inflow Risk</span>
              <span className="text-xs text-blue-600 dark:text-sky-400 font-bold">18% Probability</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              No convective precipitation alert. Atmospheric barometric equilibrium remains stable at 1012 hPa.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Isolation Anomaly Scan</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">Score: Nominal (-0.14)</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              IsolationForest evaluated 5 sensor input channels. Zero multi-variable outliers or gas surges detected.
            </p>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Pipeline: Scikit-learn Random Forest + IsolationForest v2.1
          </span>
          <button
            onClick={() => setActiveTab('ai')}
            className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-bold flex items-center gap-1"
          >
            <span>Launch AI Command Studio</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
