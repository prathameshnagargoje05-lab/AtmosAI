import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CloudSun, 
  CloudRain, 
  Wind, 
  Droplets, 
  Gauge, 
  Sun, 
  Sunrise, 
  Sunset, 
  RefreshCw, 
  Compass, 
  CalendarDays,
  Sparkles,
  ArrowUpRight,
  Eye,
  Sliders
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
import { CompassDial } from '../components/ui/CompassDial';
import { UVIndexBar } from '../components/ui/UVIndexBar';
import { SevenDayForecast } from '../components/weather/SevenDayForecast';
import { HourlyForecastStrip } from '../components/weather/HourlyForecastStrip';

export const Weather: React.FC = () => {
  const { weather, weatherLoading, refreshWeather, currentLocation } = useApp();
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);
  const [chartMetric, setChartMetric] = useState<'temp' | 'rain' | 'wind' | 'humidity'>('temp');

  if (weatherLoading && !weather) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-8 rounded-3xl glass-card">
        <RefreshCw className="w-10 h-10 text-sky-400 animate-spin mb-4" />
        <h3 className="text-lg font-bold text-white">Connecting to Open-Meteo Meteorological Satellite...</h3>
        <p className="text-xs text-slate-400 mt-1">High-Resolution Physical Atmospheric Model</p>
      </div>
    );
  }

  // Format chart points
  const chartData = (weather?.hourly || []).slice(0, 24).map((h) => ({
    time: new Date(h.time).toLocaleTimeString([], { hour: 'numeric', hour12: true }),
    temperature: h.temperature,
    precipitationProbability: h.precipitationProbability,
    relativeHumidity: h.relativeHumidity,
    windSpeed: h.windSpeed,
  }));

  const currentDay = weather?.daily?.[selectedDayIndex] || weather?.daily?.[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Live Meteorological Intelligence
            </h1>
            <SourceBadge source="Open-Meteo" />
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Global forecasting model for {currentLocation.name} ({currentLocation.latitude.toFixed(2)}°, {currentLocation.longitude.toFixed(2)}°)
          </p>
        </div>

        <button
          onClick={refreshWeather}
          disabled={weatherLoading}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 transition-all self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Weather</span>
        </button>
      </div>

      {/* Hero Weather Display (Apple Weather Style) */}
      <div className="glass-hero rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2 text-blue-600 dark:text-sky-400 text-xs font-bold uppercase tracking-wider">
              <CloudSun className="w-4 h-4" />
              <span>Real-Time Ground Atmospheric Observation</span>
            </div>

            <div className="flex items-baseline gap-4">
              <span className="text-7xl sm:text-8xl lg:text-9xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
                {weather?.current?.temperature}°
              </span>
              <div>
                <span className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-sky-400 block">
                  {weather?.current?.weatherDescription}
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Feels like <strong className="text-slate-900 dark:text-white">{weather?.current?.apparentTemperature}°C</strong> • {weather?.current?.cloudCover}% Cloudiness
                </span>
              </div>
            </div>
          </div>

          {/* Daylight Cycle Box (Sunrise / Sunset) */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 p-5 rounded-2xl bg-white/90 border border-blue-100 shadow-sm dark:bg-white/5 dark:border-white/5 dark:shadow-none">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-500 dark:text-amber-400">
                <Sunrise className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Sunrise</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {weather?.current?.sunrise ? new Date(weather.current.sunrise).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '06:15 AM'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-orange-500/15 text-orange-500 dark:text-orange-400">
                <Sunset className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Sunset</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {weather?.current?.sunset ? new Date(weather.current.sunset).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '06:45 PM'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Strip */}
      <HourlyForecastStrip hourly={weather?.hourly || []} />

      {/* Interactive 24h Thermodynamic Progression Area Chart */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              24-Hour Multi-Metric Meteorological Progression
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Continuous thermodynamic progression curve with active interpolation</p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 text-xs font-bold">
            <button
              onClick={() => setChartMetric('temp')}
              className={`px-3 py-1 rounded-lg transition-all ${
                chartMetric === 'temp' ? 'bg-blue-600 dark:bg-sky-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Temperature
            </button>
            <button
              onClick={() => setChartMetric('rain')}
              className={`px-3 py-1 rounded-lg transition-all ${
                chartMetric === 'rain' ? 'bg-blue-600 dark:bg-sky-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Rain %
            </button>
            <button
              onClick={() => setChartMetric('humidity')}
              className={`px-3 py-1 rounded-lg transition-all ${
                chartMetric === 'humidity' ? 'bg-blue-600 dark:bg-sky-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Humidity
            </button>
            <button
              onClick={() => setChartMetric('wind')}
              className={`px-3 py-1 rounded-lg transition-all ${
                chartMetric === 'wind' ? 'bg-blue-600 dark:bg-sky-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Wind Speed
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="weatherMetricGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartMetric === 'temp' ? '#38BDF8' : chartMetric === 'rain' ? '#818CF8' : chartMetric === 'humidity' ? '#10B981' : '#F59E0B'} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={chartMetric === 'temp' ? '#38BDF8' : chartMetric === 'rain' ? '#818CF8' : chartMetric === 'humidity' ? '#10B981' : '#F59E0B'} stopOpacity={0.0} />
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
                dataKey={
                  chartMetric === 'temp'
                    ? 'temperature'
                    : chartMetric === 'rain'
                      ? 'precipitationProbability'
                      : chartMetric === 'humidity'
                        ? 'relativeHumidity'
                        : 'windSpeed'
                }
                name={
                  chartMetric === 'temp'
                    ? 'Temperature (°C)'
                    : chartMetric === 'rain'
                      ? 'Precipitation Chance (%)'
                      : chartMetric === 'humidity'
                        ? 'Humidity (%)'
                        : 'Wind (km/h)'
                }
                stroke={chartMetric === 'temp' ? '#38BDF8' : chartMetric === 'rain' ? '#818CF8' : chartMetric === 'humidity' ? '#10B981' : '#F59E0B'}
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#weatherMetricGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 7-Day Range Bars & Dials */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <SevenDayForecast
            daily={weather?.daily || []}
            currentTemp={weather?.current?.temperature}
            selectedDayIndex={selectedDayIndex}
            onSelectDay={setSelectedDayIndex}
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-sky-400" /> Wind Velocity & Vector
              </span>
              <SourceBadge source="Open-Meteo" />
            </div>
            <CompassDial
              directionDegrees={weather?.current?.windDirection ?? 210}
              speed={weather?.current?.windSpeed ?? 14}
              gusts={weather?.current?.windGusts ?? 22}
              unit="km/h"
            />
          </div>

          <div className="glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-400" /> UV Radiance Spectrum
              </span>
              <SourceBadge source="Open-Meteo" />
            </div>
            <UVIndexBar uvIndex={weather?.current?.uvIndex ?? 4.2} />
          </div>
        </div>
      </div>
    </div>
  );
};
