import React from 'react';
import { 
  Sun, 
  CloudSun, 
  Cloud, 
  CloudRain, 
  CloudLightning, 
  CloudSnow, 
  CloudDrizzle,
  Clock,
  Droplets
} from 'lucide-react';
import { HourlyWeather } from '../../types';
import { SourceBadge } from '../ui/SourceBadge';

interface HourlyForecastStripProps {
  hourly: HourlyWeather[];
}

export const HourlyForecastStrip: React.FC<HourlyForecastStripProps> = ({ hourly }) => {
  if (!hourly || hourly.length === 0) return null;

  const getWeatherIcon = (code: number) => {
    if (code === 0 || code === 1) return <Sun className="w-6 h-6 text-amber-400" />;
    if (code === 2) return <CloudSun className="w-6 h-6 text-sky-400" />;
    if (code === 3) return <Cloud className="w-6 h-6 text-slate-300" />;
    if (code >= 51 && code <= 65) return <CloudRain className="w-6 h-6 text-sky-400" />;
    if (code >= 71 && code <= 77) return <CloudSnow className="w-6 h-6 text-cyan-200" />;
    if (code >= 95) return <CloudLightning className="w-6 h-6 text-purple-400" />;
    return <CloudDrizzle className="w-6 h-6 text-sky-400" />;
  };

  return (
    <div className="glass-card rounded-3xl p-6 select-none">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Hourly Forecast (24-Hour Timeline)
          </h3>
        </div>
        <SourceBadge source="Open-Meteo" />
      </div>

      <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
        {hourly.slice(0, 24).map((h, idx) => {
          const hourLabel = idx === 0 
            ? 'Now' 
            : new Date(h.time).toLocaleTimeString([], { hour: 'numeric', hour12: true });

          const isNow = idx === 0;

          return (
            <div
              key={h.time}
              className={`shrink-0 w-24 rounded-2xl p-3.5 flex flex-col items-center justify-between text-center transition-all ${
                isNow
                  ? 'bg-blue-50 border border-blue-200 text-blue-900 shadow-sm dark:bg-gradient-to-b dark:from-sky-500/25 dark:to-sky-600/10 dark:border-sky-400/40 dark:shadow-sky-500/10'
                  : 'bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 dark:bg-slate-900/50 dark:hover:bg-white/5 dark:border-white/5 dark:hover:border-white/10'
              }`}
            >
              <span className={`text-[11px] font-semibold mb-2 ${isNow ? 'text-blue-600 dark:text-sky-300 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
                {hourLabel}
              </span>

              <div className="my-1.5 transition-transform hover:scale-110">
                {getWeatherIcon(h.weatherCode)}
              </div>

              <div className="text-base font-black text-slate-900 dark:text-white mt-1">
                {Math.round(h.temperature)}°
              </div>

              {/* Rain Chance Indicator */}
              <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-blue-600 dark:text-sky-400">
                {h.precipitationProbability > 0 ? (
                  <>
                    <Droplets className="w-2.5 h-2.5" />
                    <span>{h.precipitationProbability}%</span>
                  </>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 font-normal">--</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
