import React from 'react';
import { Cpu, Globe, Sparkles, FlaskConical } from 'lucide-react';

interface SourceBadgeProps {
  source: 'ESP32' | 'Open-Meteo' | 'AI Model' | 'SIMULATED';
  isLive?: boolean;
  className?: string;
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({ source, isLive = true, className = '' }) => {
  if (source === 'SIMULATED') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-50 text-amber-700 border border-amber-300 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 ${className}`}>
        <FlaskConical className="w-3 h-3 text-amber-600 dark:text-amber-400" />
        <span>SIMULATED</span>
      </span>
    );
  }

  if (source === 'ESP32') {
    if (isLive) {
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25 ${className}`}>
          <Cpu className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
          <span>ESP32 SENSOR</span>
          <span className="relative flex h-1.5 w-1.5 ml-0.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
          </span>
        </span>
      );
    } else {
      return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-slate-100 text-slate-600 border border-slate-300 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20 ${className}`}>
          <Cpu className="w-3 h-3 text-slate-500 dark:text-rose-400" />
          <span>ESP32 OFFLINE</span>
          <span className="inline-flex rounded-full h-1.5 w-1.5 bg-slate-400 dark:bg-rose-500 ml-0.5"></span>
        </span>
      );
    }
  }

  if (source === 'Open-Meteo') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-50 text-blue-700 border border-blue-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/25 ${className}`}>
        <Globe className="w-3 h-3 text-blue-600 dark:text-sky-400" />
        <span>OPEN-METEO API</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/25 ${className}`}>
      <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400" />
      <span>ATMOSAI ML MODEL</span>
    </span>
  );
};
