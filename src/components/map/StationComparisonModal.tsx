import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Layers, 
  Thermometer, 
  Droplets, 
  Gauge, 
  Wind, 
  Sparkles, 
  Building2, 
  ArrowRight,
  TrendingUp,
  Award
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid, 
  Cell 
} from 'recharts';
import { StationWeatherMetric } from '../../services/geospatialService';

interface StationComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  stations: StationWeatherMetric[];
  comparedIds: string[];
  onRemoveStation: (id: string) => void;
  onClearAll: () => void;
}

export const StationComparisonModal: React.FC<StationComparisonModalProps> = ({
  isOpen,
  onClose,
  stations,
  comparedIds,
  onRemoveStation,
  onClearAll,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<'temp' | 'humidity' | 'pressure'>('temp');

  if (!isOpen) return null;

  const comparedStations = stations.filter(s => comparedIds.includes(s.stationId));

  // Compute variance metrics
  const temps = comparedStations.map(s => s.temperature);
  const hums = comparedStations.map(s => s.humidity);
  const presses = comparedStations.map(s => s.pressure);

  const maxTemp = temps.length > 0 ? Math.max(...temps) : 0;
  const minTemp = temps.length > 0 ? Math.min(...temps) : 0;
  const deltaTemp = +(maxTemp - minTemp).toFixed(1);

  const maxHum = hums.length > 0 ? Math.max(...hums) : 0;
  const minHum = hums.length > 0 ? Math.min(...hums) : 0;
  const deltaHum = maxHum - minHum;

  // Recharts Chart Data
  const chartData = comparedStations.map(s => ({
    name: s.name.replace(' Budruk', '').replace(' Dabhade', '').replace(' Tech Zone', '').replace(' MIDC', ''),
    fullName: s.name,
    temperature: s.temperature,
    humidity: s.humidity,
    pressure: s.pressure,
    isPhysical: s.isPhysical,
  }));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto glass-card rounded-3xl p-6 sm:p-8 border border-white/15 bg-slate-900/95 text-white shadow-2xl space-y-6 scrollbar-thin"
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-6 h-6 text-cyan-400" />
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Multi-Station Microclimate Comparison
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Comparing {comparedStations.length} micro-locations across Pune & PCMC Metropolitan Area
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onClearAll}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition-all border border-white/5"
              >
                Clear All
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {comparedStations.length < 2 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-950/50 border border-white/10 space-y-2">
              <Sparkles className="w-8 h-8 text-cyan-400 mx-auto" />
              <h3 className="text-base font-bold text-white">Select at least 2 stations to compare</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Click the "+ Compare" button on any station card or map pin to add it to this real-time differential evaluation matrix.
              </p>
            </div>
          ) : (
            <>
              {/* Variance Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-amber-500/20 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Thermal Gradient (ΔT)</span>
                  <div className="text-2xl font-black text-amber-400">+{deltaTemp}°C</div>
                  <p className="text-[11px] text-slate-400">
                    Range: {minTemp}°C to {maxTemp}°C across selected cluster
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/60 border border-sky-500/20 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Moisture Variance (ΔRH)</span>
                  <div className="text-2xl font-black text-sky-400">{deltaHum}%</div>
                  <p className="text-[11px] text-slate-400">
                    Range: {minHum}% to {maxHum}% atmospheric vapor
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/60 border border-purple-500/20 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Barometric Variance (ΔP)</span>
                  <div className="text-2xl font-black text-purple-400">
                    {presses.length > 0 ? (Math.max(...presses) - Math.min(...presses)).toFixed(1) : 0} hPa
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Stable regional atmospheric column
                  </p>
                </div>
              </div>

              {/* Metric Selector Tabs */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-white/10 text-xs">
                  <button
                    onClick={() => setSelectedMetric('temp')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                      selectedMetric === 'temp' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Thermometer className="w-3.5 h-3.5" /> Temperature (°C)
                  </button>
                  <button
                    onClick={() => setSelectedMetric('humidity')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                      selectedMetric === 'humidity' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Droplets className="w-3.5 h-3.5" /> Humidity (%)
                  </button>
                  <button
                    onClick={() => setSelectedMetric('pressure')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                      selectedMetric === 'pressure' ? 'bg-purple-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Gauge className="w-3.5 h-3.5" /> Barometric Pressure (hPa)
                  </button>
                </div>

                <span className="text-xs text-slate-400 font-mono">
                  {comparedStations.length} of {stations.length} stations active
                </span>
              </div>

              {/* Recharts BarChart */}
              <div className="p-5 rounded-2xl bg-slate-950/60 border border-white/10">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 15, right: 15, left: -10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis 
                        dataKey="name" 
                        stroke="#64748B" 
                        fontSize={11} 
                        tickLine={false} 
                        angle={-15}
                        textAnchor="end"
                      />
                      <YAxis 
                        stroke="#64748B" 
                        fontSize={11} 
                        tickLine={false} 
                        domain={['auto', 'auto']}
                        unit={selectedMetric === 'temp' ? '°C' : selectedMetric === 'humidity' ? '%' : ' hPa'}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(10, 16, 29, 0.95)',
                          borderColor: 'rgba(255, 255, 255, 0.15)',
                          borderRadius: '16px',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                      />
                      <Bar 
                        dataKey={
                          selectedMetric === 'temp'
                            ? 'temperature'
                            : selectedMetric === 'humidity'
                            ? 'humidity'
                            : 'pressure'
                        } 
                        radius={[8, 8, 0, 0]}
                      >
                        {chartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={
                              entry.isPhysical
                                ? '#10B981'
                                : selectedMetric === 'temp'
                                ? '#06B6D4'
                                : selectedMetric === 'humidity'
                                ? '#3B82F6'
                                : '#A855F7'
                            } 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Comparative Data Grid */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Detailed Station Matrix
                </h3>

                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/50">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 text-[10px] uppercase bg-slate-900/40">
                        <th className="p-3">Station Name</th>
                        <th className="p-3">Source Type</th>
                        <th className="p-3">Temperature</th>
                        <th className="p-3">Humidity</th>
                        <th className="p-3">Pressure</th>
                        <th className="p-3">Wind Speed</th>
                        <th className="p-3">Rain Probability</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {comparedStations.map((station) => (
                        <tr key={station.stationId} className="hover:bg-white/5 transition-colors">
                          <td className="p-3 font-bold text-white font-sans">
                            {station.name}
                          </td>
                          <td className="p-3">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-sans ${
                              station.isPhysical
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                            }`}>
                              {station.isPhysical ? 'ESP32 Physical' : 'Open-Meteo Grid'}
                            </span>
                          </td>
                          <td className="p-3 text-cyan-400 font-bold">
                            {station.temperature}°C
                          </td>
                          <td className="p-3 text-emerald-400">
                            {station.humidity}%
                          </td>
                          <td className="p-3 text-purple-400">
                            {station.pressure} hPa
                          </td>
                          <td className="p-3 text-slate-300">
                            {station.windSpeed} km/h
                          </td>
                          <td className="p-3 text-sky-400">
                            {station.rainProbability}%
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => onRemoveStation(station.stationId)}
                              className="text-[10px] text-rose-400 hover:text-rose-300 font-sans"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
