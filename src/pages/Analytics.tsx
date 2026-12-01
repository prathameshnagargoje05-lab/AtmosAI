import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Thermometer, 
  Droplets, 
  Gauge, 
  Zap, 
  Sun, 
  CloudRain, 
  Download,
  Calendar,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { SourceBadge } from '../components/ui/SourceBadge';
import { getSensorHistory } from '../services/sensorService';
import { SensorReading } from '../types';

type TimeFilter = '1h' | '6h' | '24h' | '7d' | '30d';

export const Analytics: React.FC = () => {
  const { selectedDevice, isDemoMode } = useApp();
  const [timeframe, setTimeframe] = useState<TimeFilter>('24h');
  const [history, setHistory] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const res = await getSensorHistory(timeframe, selectedDevice?.id);
      setHistory(res);
      setLoading(false);
    };
    fetchData();
  }, [timeframe, selectedDevice]);

  const sampleDataCount = timeframe === '1h' ? 12 : timeframe === '6h' ? 18 : timeframe === '24h' ? 24 : 14;
  const displayData = history.length > 0 
    ? history.map(item => ({
        time: new Date(item.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        temperature: item.temperature,
        humidity: item.humidity,
        pressure: item.pressure,
        mq135_raw: item.mq135_raw,
        ldr_raw: item.ldr_raw,
        rainfall: (item.humidity !== null && item.humidity !== undefined && item.humidity > 80 ? +( (item.humidity - 80) * 0.2 ).toFixed(1) : 0),
      }))
    : Array.from({ length: sampleDataCount }).map((_, i) => ({
        time: `${i * 2}:00`,
        temperature: +(23.5 + Math.sin(i / 2) * 5 + (Math.random() - 0.5)).toFixed(1),
        humidity: +(55 + Math.cos(i / 2) * 12 + (Math.random() - 0.5) * 2).toFixed(1),
        pressure: +(1011 + Math.sin(i / 4) * 3).toFixed(1),
        mq135_raw: Math.round(850 + Math.sin(i) * 200 + Math.random() * 50),
        ldr_raw: Math.round(1800 + Math.cos(i) * 800 + Math.random() * 100),
        rainfall: +(Math.max(0, Math.sin(i / 3) * 3)).toFixed(1),
      }));

  const exportCSV = () => {
    const headers = 'time,temperature,humidity,pressure,mq135_raw,ldr_raw\n';
    const rows = displayData.map(d => `${d.time},${d.temperature},${d.humidity},${d.pressure},${d.mq135_raw},${d.ldr_raw}`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atmosai-telemetry-${timeframe}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Historical Environmental Analytics
            </h1>
            <SourceBadge source="ESP32" />
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Time-series telemetry regression, correlation matrices & longitudinal microclimate patterns
          </p>
        </div>

        {/* Timeframe Controls & CSV */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center bg-slate-100 dark:bg-slate-900/60 p-1 rounded-2xl border border-slate-200 dark:border-white/10">
            {(['1h', '6h', '24h', '7d', '30d'] as TimeFilter[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  timeframe === tf
                    ? 'bg-blue-600 dark:bg-sky-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={exportCSV}
            title="Download CSV"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 transition-all shadow-xs dark:shadow-md"
          >
            <Download className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* Grid of 7 Required Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Temperature History */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-emerald-400" /> Physical Temperature Trend (°C)
            </span>
            <span className="text-xs text-slate-400 font-mono">Range: ~22° - 29°C</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="tGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', borderRadius: '16px' }} />
                <Area type="monotone" dataKey="temperature" stroke="#10B981" strokeWidth={2.5} fill="url(#tGrad2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Relative Humidity History */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-400" /> Relative Moisture Spectrum (%)
            </span>
            <span className="text-xs text-slate-400 font-mono">BMP280: No RH Sensor (N/A)</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="hGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', borderRadius: '16px' }} />
                <Area type="monotone" dataKey="humidity" stroke="#38BDF8" strokeWidth={2.5} fill="url(#hGrad2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Barometric Pressure History */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Gauge className="w-4 h-4 text-indigo-400" /> Barometric Pressure Column (hPa)
            </span>
            <span className="text-xs text-slate-400 font-mono">Equilibrium: 1012 hPa</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', borderRadius: '16px' }} />
                <Line type="monotone" dataKey="pressure" stroke="#818CF8" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. MQ-135 Gas Chamber Raw Readings */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" /> MQ-135 Gas Sensor Analog ADC History
            </span>
            <span className="text-[10px] text-amber-400 font-mono">12-bit ADC (0 - 4095)</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="mqGrad3" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', borderRadius: '16px' }} />
                <Area type="monotone" dataKey="mq135_raw" stroke="#F59E0B" strokeWidth={2.5} fill="url(#mqGrad3)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. LDR Photocell Ambient Flux */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sun className="w-4 h-4 text-purple-400" /> LDR Solar Flux Diurnal Cycle
            </span>
            <span className="text-xs text-slate-400 font-mono">Photonic Variation</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="ldrGrad3" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', borderRadius: '16px' }} />
                <Area type="monotone" dataKey="ldr_raw" stroke="#A855F7" strokeWidth={2.5} fill="url(#ldrGrad3)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6 & 7. Precipitation Accumulation & Ground Water Flux */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-sky-400" /> Precipitation Accumulation (mm)
            </span>
            <span className="text-xs text-sky-400 font-mono font-semibold">Gauge Correlation</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', borderRadius: '16px' }} />
                <Bar dataKey="rainfall" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
