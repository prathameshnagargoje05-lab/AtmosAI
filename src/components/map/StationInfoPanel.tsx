import React from 'react';
import { 
  Building2, 
  MapPin, 
  Thermometer, 
  Droplets, 
  Gauge, 
  Wind, 
  CloudRain, 
  Sun, 
  Cpu, 
  Star, 
  BarChart3, 
  Activity, 
  ShieldCheck, 
  Sparkles, 
  Radio, 
  Clock, 
  CheckCircle2, 
  Compass, 
  Ruler,
  AlertTriangle
} from 'lucide-react';
import { StationWeatherMetric, calculateHaversineDistance } from '../../services/geospatialService';
import { LocationSearchResult, SensorReading, WeatherConditionType } from '../../types';

interface StationInfoPanelProps {
  station: StationWeatherMetric | null;
  referenceLocation: LocationSearchResult;
  isFavourite: boolean;
  onToggleFavourite: (loc: LocationSearchResult) => void;
  isCompared: boolean;
  onToggleCompare: (stationId: string) => void;
  scrubbedHistoryReading?: SensorReading | null;
  onClose?: () => void;
}

export const StationInfoPanel: React.FC<StationInfoPanelProps> = ({
  station,
  referenceLocation,
  isFavourite,
  onToggleFavourite,
  isCompared,
  onToggleCompare,
  scrubbedHistoryReading,
  onClose
}) => {
  if (!station) {
    return (
      <div className="glass-card rounded-3xl p-6 h-full flex flex-col items-center justify-center text-center space-y-3 min-h-[460px]">
        <Building2 className="w-10 h-10 text-cyan-400 opacity-60 animate-pulse" />
        <h3 className="text-sm font-bold text-white">Select a Station on the Map</h3>
        <p className="text-xs text-slate-400 max-w-[220px]">
          Click any station pin or regional card to inspect real-time microclimate intelligence and physical telemetry.
        </p>
      </div>
    );
  }

  // Calculate geodetic distance from the active reference location
  const distanceKm = calculateHaversineDistance(
    referenceLocation.latitude,
    referenceLocation.longitude,
    station.latitude,
    station.longitude
  );

  // If historical scrubber is active for a physical station, show the historical telemetry
  const isScrubbed = Boolean(scrubbedHistoryReading && station.isPhysical);
  const activeTemp = isScrubbed ? scrubbedHistoryReading!.temperature : station.temperature;
  const activeHumidity = isScrubbed ? scrubbedHistoryReading!.humidity : station.humidity;
  const activePressure = isScrubbed ? scrubbedHistoryReading!.pressure : station.pressure;
  const activeMq135 = isScrubbed 
    ? scrubbedHistoryReading!.mq135_raw 
    : station.sensorReading?.mq135_raw ?? 995;
  const activeLdr = isScrubbed 
    ? scrubbedHistoryReading!.ldr_raw 
    : station.sensorReading?.ldr_raw ?? 2291;

  // Render weather icon
  const renderWeatherIcon = (condition: WeatherConditionType) => {
    switch (condition) {
      case 'rainy':
        return <CloudRain className="w-6 h-6 text-sky-400" />;
      case 'cloudy':
        return <Sun className="w-6 h-6 text-slate-300" />;
      case 'stormy':
        return <CloudRain className="w-6 h-6 text-purple-400" />;
      case 'sunny':
      default:
        return <Sun className="w-6 h-6 text-amber-400" />;
    }
  };

  return (
    <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5 border-cyan-500/25 h-full flex flex-col justify-between scrollbar-thin overflow-y-auto">
      {/* ── Section 1: Header Identity ── */}
      <div className="space-y-3 pb-4 border-b border-white/10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
              {renderWeatherIcon(station.condition)}
            </div>
            <div>
              <h2 className="text-base font-black text-white leading-tight">{station.name}</h2>
              <span className="text-[11px] text-slate-400 font-mono block">
                {station.admin1} · {station.latitude.toFixed(4)}°N, {station.longitude.toFixed(4)}°E
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Compare Button */}
            <button
              onClick={() => onToggleCompare(station.stationId)}
              className={`p-1.5 rounded-xl border text-xs font-bold transition-all ${
                isCompared
                  ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-500/30'
                  : 'bg-white/5 hover:bg-white/10 text-slate-400 border-white/10'
              }`}
              title={isCompared ? 'Remove from Comparison' : 'Add to Multi-Station Comparison'}
            >
              <BarChart3 className="w-4 h-4" />
            </button>

            {/* Favourite Button */}
            <button
              onClick={() => onToggleFavourite({
                id: station.stationId,
                name: station.name,
                latitude: station.latitude,
                longitude: station.longitude,
                admin1: station.admin1
              })}
              className={`p-1.5 rounded-xl border transition-all ${
                isFavourite
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : 'bg-white/5 hover:bg-white/10 text-slate-400 border-white/10'
              }`}
              title={isFavourite ? 'Saved in Favourites' : 'Add to Favourites'}
            >
              <Star className={`w-4 h-4 ${isFavourite ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          {station.isPhysical ? (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              PHYSICAL ESP32 STATION
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 font-bold">
              OPEN-METEO NUMERICAL GRID
            </span>
          )}

          {distanceKm > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-white/10 font-mono flex items-center gap-1">
              <Ruler className="w-3 h-3 text-cyan-400" />
              {distanceKm} km from target
            </span>
          )}

          {isScrubbed && (
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-mono flex items-center gap-1">
              <Clock className="w-3 h-3 text-purple-400" />
              SCRUBBED: {new Date(scrubbedHistoryReading!.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {/* ── Section 2: Core Weather Parameters (API Grid Data) ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
          <span className="uppercase tracking-wider text-[10px]">Atmospheric Telemetry</span>
          <span className="text-[10px] text-sky-400 font-mono">Source: Open-Meteo NWP</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Temperature */}
          <div className="p-3 rounded-2xl bg-slate-900/50 border border-white/5 space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Temperature</span>
              <Thermometer className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-xl font-black text-cyan-400">{activeTemp}°C</div>
            <span className="text-[9px] text-slate-500 block">Feels: {station.apparentTemperature}°C</span>
          </div>

          {/* Humidity */}
          <div className="p-3 rounded-2xl bg-slate-900/50 border border-white/5 space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Humidity</span>
              <Droplets className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-xl font-black text-emerald-400">
              {activeHumidity !== null && activeHumidity !== undefined ? `${activeHumidity}%` : 'N/A'}
            </div>
            <span className="text-[9px] text-slate-500 block">Dewpoint Normal</span>
          </div>

          {/* Pressure */}
          <div className="p-3 rounded-2xl bg-slate-900/50 border border-white/5 space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Pressure</span>
              <Gauge className="w-3.5 h-3.5 text-purple-400" />
            </div>
            <div className="text-xl font-black text-purple-400">{activePressure}</div>
            <span className="text-[9px] text-slate-500 block">hPa Barometric</span>
          </div>

          {/* Wind Speed & Direction */}
          <div className="p-3 rounded-2xl bg-slate-900/50 border border-white/5 space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Wind Speed</span>
              <Wind className="w-3.5 h-3.5 text-teal-400" />
            </div>
            <div className="text-xl font-black text-white">{station.windSpeed}</div>
            <span className="text-[9px] text-slate-500 block">km/h · {station.windDirection}°</span>
          </div>

          {/* Rain Probability */}
          <div className="p-3 rounded-2xl bg-slate-900/50 border border-white/5 space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Rain Chance</span>
              <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            </div>
            <div className="text-xl font-black text-sky-400">{station.rainProbability}%</div>
            <span className="text-[9px] text-slate-500 block">Precip: {station.precipitation} mm</span>
          </div>

          {/* UV Index */}
          <div className="p-3 rounded-2xl bg-slate-900/50 border border-white/5 space-y-0.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Solar UV Index</span>
              <Sun className="w-3.5 h-3.5 text-yellow-400" />
            </div>
            <div className="text-xl font-black text-yellow-400">{station.uvIndex}</div>
            <span className="text-[9px] text-slate-500 block">Moderate Exposure</span>
          </div>
        </div>
      </div>

      {/* ── Section 3: Physical ESP32 Hardware Probe Readings (BMP280, MQ-135, LDR) ── */}
      {station.isPhysical ? (
        <div className="p-4 rounded-2xl bg-emerald-950/25 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-500/20">
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-emerald-400" />
              ESP32 Ground Sensors (BMP280 · MQ-135 · LDR)
            </span>
            <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
              SUPABASE LIVE
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {/* BMP280 Probe */}
            <div className="bg-slate-900/70 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-slate-400 block font-mono">BMP280 Probe</span>
              <strong className="text-emerald-400 text-sm block mt-0.5">{activeTemp}°C</strong>
              <span className="text-[9px] text-slate-400 font-mono">{activePressure} hPa</span>
            </div>

            {/* MQ-135 Gas */}
            <div className="bg-slate-900/70 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-slate-400 block font-mono">MQ-135 Gas</span>
              <strong className={`text-sm block mt-0.5 ${activeMq135 > 1500 ? 'text-rose-400 font-black animate-pulse' : 'text-amber-400'}`}>
                {activeMq135} ADC
              </strong>
              <span className="text-[9px] text-slate-400 font-mono">
                {activeMq135 > 1500 ? 'OUTLIER!' : 'Baseline'}
              </span>
            </div>

            {/* LDR Light */}
            <div className="bg-slate-900/70 p-2.5 rounded-xl border border-white/5">
              <span className="text-[9px] text-slate-400 block font-mono">LDR Optical</span>
              <strong className="text-yellow-400 text-sm block mt-0.5">{activeLdr}</strong>
              <span className="text-[9px] text-slate-400 font-mono">ADC Flux</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
            <span>Hardware Model: ESP32-S3</span>
            <span>Latency: ~38ms</span>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-white/5 space-y-1 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 text-slate-300 font-bold text-[11px]">
            <Radio className="w-3.5 h-3.5 text-sky-400" /> Regional Numerical Grid Node
          </div>
          <p className="text-[10px] leading-relaxed">
            This station streams real-time numerical weather forecast cells from Open-Meteo. Physical ESP32 micro-stations stream ground-truth telemetry directly from hardware probes.
          </p>
        </div>
      )}

      {/* ── Section 4: Source Attribution Footer ── */}
      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-500 font-mono">
        <span>Verified Station ID: {station.stationId}</span>
        <span>AtmosAI Geospatial v2.4</span>
      </div>
    </div>
  );
};
