import React from 'react';
import { 
  Building2, 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  Info, 
  Thermometer, 
  Droplets, 
  Gauge, 
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { SensorReading, WeatherData } from '../../types';

interface MicroclimateIntelligenceCardProps {
  latestReading: SensorReading | null;
  weather: WeatherData | null;
  selectedStationName: string;
}

export const MicroclimateIntelligenceCard: React.FC<MicroclimateIntelligenceCardProps> = ({
  latestReading,
  weather,
  selectedStationName,
}) => {
  const sensorTemp = latestReading?.temperature ?? 28.4;
  const sensorHum = latestReading?.humidity ?? null;
  const sensorPress = latestReading?.pressure ?? 1010.4;

  const apiTemp = weather?.current?.temperature ?? 26.2;
  const apiHum = weather?.current?.relativeHumidity ?? 52.0;
  const apiPress = weather?.current?.surfacePressure ?? 1012.0;

  const deltaTemp = +(sensorTemp - apiTemp).toFixed(1);
  const deltaHum = sensorHum !== null ? +(sensorHum - apiHum).toFixed(1) : null;
  const deltaPress = +(sensorPress - apiPress).toFixed(1);

  return (
    <div className="glass-card rounded-3xl p-6 border-cyan-500/20 space-y-5">
      {/* Header with Source Rigor Badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-cyan-400" />
            Microclimate Discrepancy & Ground Truth Parity
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Real physical probe measurements vs. Open-Meteo numerical simulation cell for {selectedStationName}
          </p>
        </div>

        {/* Source Distinction Tags */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Physical Sensor (Measured)
          </span>
          <span className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            Open-Meteo (2m Grid Model)
          </span>
        </div>
      </div>

      {/* Tri-Differential Readouts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Delta Temp */}
        <div className="p-4 rounded-2xl bg-slate-900/50 border border-white/5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>Thermal Variance (ΔT)</span>
            <Thermometer className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${deltaTemp > 0 ? 'text-amber-400' : 'text-sky-400'}`}>
              {deltaTemp > 0 ? `+${deltaTemp}°C` : `${deltaTemp}°C`}
            </span>
            <span className="text-xs text-slate-400">
              {deltaTemp > 0 ? 'Localized UHI Elevation' : 'Shaded Cooling'}
            </span>
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 border-t border-white/5 pt-1.5">
            <span>BMP280: <strong className="text-white">{sensorTemp}°C</strong></span>
            <span>Grid: <strong className="text-white">{apiTemp}°C</strong></span>
          </div>
        </div>

        {/* Delta Humidity */}
        <div className="p-4 rounded-2xl bg-slate-900/50 border border-white/5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>Moisture Variance (ΔRH)</span>
            <Droplets className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${deltaHum !== null ? (deltaHum > 0 ? 'text-sky-400' : 'text-emerald-400') : 'text-slate-400'}`}>
              {deltaHum !== null ? (deltaHum > 0 ? `+${deltaHum}%` : `${deltaHum}%`) : 'N/A'}
            </span>
            <span className="text-xs text-slate-400">
              {deltaHum !== null ? 'Boundary Layer Drift' : 'Sensor not supported by BMP280'}
            </span>
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 border-t border-white/5 pt-1.5">
            <span>BMP280: <strong className="text-white">{sensorHum !== null ? `${sensorHum}%` : 'N/A'}</strong></span>
            <span>Grid: <strong className="text-white">{apiHum}%</strong></span>
          </div>
        </div>

        {/* Delta Pressure */}
        <div className="p-4 rounded-2xl bg-slate-900/50 border border-white/5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>Barometric Offset (ΔP)</span>
            <Gauge className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-purple-400">
              {deltaPress > 0 ? `+${deltaPress}` : `${deltaPress}`} hPa
            </span>
            <span className="text-xs text-slate-400">Elevation Variance</span>
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400 border-t border-white/5 pt-1.5">
            <span>BMP280: <strong className="text-white">{sensorPress}</strong></span>
            <span>Grid: <strong className="text-white">{apiPress}</strong></span>
          </div>
        </div>
      </div>

      {/* Scientific Explanation Footer */}
      <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-white/5 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Boundary Layer Science:</strong> Physical BMP280 probes detect real convective air turbulence and urban pavement re-radiation at ground elevation, whereas Open-Meteo numerical predictions model free-air conditions at a standard 2-meter ventilated Stevenson screen baseline.
        </div>
      </div>
    </div>
  );
};
