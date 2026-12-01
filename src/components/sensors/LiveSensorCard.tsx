import React from 'react';
import { Cpu, Activity, Info, Zap, Thermometer, Droplets, Sun, Gauge as GaugeIcon } from 'lucide-react';
import { SourceBadge } from '../ui/SourceBadge';
import { CircularGauge } from '../ui/CircularGauge';
import { MiniSparkline } from '../ui/MiniSparkline';

interface LiveSensorCardProps {
  title: string;
  sensorCode: string; // e.g. "BMP280" | "MQ-135" | "LDR"
  interfacePin: string; // e.g. "I2C 0x76" | "GPIO 34 (ADC)"
  value: number | string;
  displayValue?: string | number;
  unit: string;
  min: number;
  max: number;
  color: 'emerald' | 'sky' | 'amber' | 'purple';
  sparklineData?: number[];
  statusText?: string;
  note?: string;
  isOnline?: boolean;
  isDemo?: boolean;
  isSimulated?: boolean;
}

export const LiveSensorCard: React.FC<LiveSensorCardProps> = ({
  title,
  sensorCode,
  interfacePin,
  value,
  displayValue,
  unit,
  min,
  max,
  color,
  sparklineData = [20, 22, 21, 24, 25, 24, 26],
  statusText,
  note,
  isOnline = false,
  isDemo = false,
  isSimulated = false,
}) => {
  const numValue = typeof value === 'number' ? value : parseFloat(value) || 0;
  const isSim = Boolean(isDemo || isSimulated);
  const badgeSource = isSim ? 'SIMULATED' : 'ESP32';

  const colorHex = {
    emerald: '#10B981',
    sky: '#38BDF8',
    amber: '#F59E0B',
    purple: '#A855F7',
  }[color];

  return (
    <div className="glass-card rounded-3xl p-5 flex flex-col justify-between relative overflow-hidden group">
      {/* Subtle Ambient Hover Glow */}
      <div 
        className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-20 transition-opacity group-hover:opacity-40 pointer-events-none"
        style={{ backgroundColor: colorHex }}
      />

      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span 
              className={`w-2 h-2 rounded-full ${isOnline && !isSim ? 'animate-pulse' : ''}`} 
              style={{ backgroundColor: isOnline ? colorHex : isSim ? '#F59E0B' : '#64748B' }} 
            />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              {title}
            </h4>
          </div>
          <SourceBadge source={badgeSource} isLive={isOnline && !isSim} />
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono mb-4 pb-2 border-b border-slate-100 dark:border-white/5">
          <span>{sensorCode}</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 dark:bg-white/5 dark:text-slate-400 dark:border-white/5">
            {interfacePin}
          </span>
        </div>

        {/* Center Circular Gauge with Readout */}
        <div className="py-2 flex justify-center">
          <CircularGauge
            value={numValue}
            displayValue={displayValue !== undefined ? displayValue : (typeof value === 'string' ? value : undefined)}
            min={min}
            max={max}
            unit={unit}
            color={color}
            statusText={statusText}
            size={115}
            strokeWidth={9}
          />
        </div>
      </div>

      {/* Bottom Section: Trend Sparkline + Advisory Note */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mb-1">
          <span className="font-semibold uppercase tracking-wider">Recent Trend</span>
          <span className="font-mono text-[10px]">
            {isSim ? (
              <span className="text-amber-600 dark:text-amber-400 font-bold">[Simulated]</span>
            ) : isOnline ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">[Live]</span>
            ) : (
              <span className="text-slate-400 font-bold">[Cached]</span>
            )}
          </span>
        </div>

        {/* Mini Sparkline */}
        <MiniSparkline
          data={sparklineData.length > 0 ? sparklineData : [numValue * 0.95, numValue * 1.02, numValue]}
          color={colorHex}
          height={32}
        />

        {note && (
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 leading-tight flex items-start gap-1">
            <Info className="w-3 h-3 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <span>{note}</span>
          </p>
        )}
      </div>
    </div>
  );
};
