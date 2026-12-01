import React from 'react';
import { 
  Sun, 
  CloudSun, 
  Cloud, 
  CloudRain, 
  CloudLightning, 
  CloudSnow, 
  CloudDrizzle,
  CalendarDays
} from 'lucide-react';
import { DailyWeather } from '../../types';
import { SourceBadge } from '../ui/SourceBadge';

interface SevenDayForecastProps {
  daily: DailyWeather[];
  currentTemp?: number;
  selectedDayIndex?: number;
  onSelectDay?: (index: number) => void;
}

export const SevenDayForecast: React.FC<SevenDayForecastProps> = ({
  daily,
  currentTemp,
  selectedDayIndex = 0,
  onSelectDay,
}) => {
  if (!daily || daily.length === 0) return null;

  // Find absolute min and max across all 7 days to calibrate all bars to the same scale
  const allMins = daily.map(d => d.temperatureMin);
  const allMaxs = daily.map(d => d.temperatureMax);
  const globalMin = Math.min(...allMins);
  const globalMax = Math.max(...allMaxs);
  const globalRange = globalMax - globalMin || 1;

  const getWeatherIcon = (code: number) => {
    if (code === 0 || code === 1) return <Sun className="w-5 h-5 text-amber-400" />;
    if (code === 2) return <CloudSun className="w-5 h-5 text-sky-400" />;
    if (code === 3) return <Cloud className="w-5 h-5 text-slate-300" />;
    if (code >= 51 && code <= 65) return <CloudRain className="w-5 h-5 text-sky-400" />;
    if (code >= 71 && code <= 77) return <CloudSnow className="w-5 h-5 text-cyan-200" />;
    if (code >= 95) return <CloudLightning className="w-5 h-5 text-purple-400" />;
    return <CloudDrizzle className="w-5 h-5 text-sky-400" />;
  };

  return (
    <div className="glass-card rounded-3xl p-6 select-none">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            7-Day Meteorological Outlook
          </h3>
        </div>
        <SourceBadge source="Open-Meteo" />
      </div>

      <div className="space-y-3.5">
        {daily.map((day, idx) => {
          const dateObj = new Date(day.date);
          const dayName = idx === 0 ? 'Today' : dateObj.toLocaleDateString('en-US', { weekday: 'short' });
          const isSelected = selectedDayIndex === idx;

          // Bar calculations
          const leftPercent = ((day.temperatureMin - globalMin) / globalRange) * 100;
          const widthPercent = ((day.temperatureMax - day.temperatureMin) / globalRange) * 100;

          // For Today: current temperature dot position
          const currentDotPercent = currentTemp !== undefined
            ? ((Math.min(Math.max(currentTemp, day.temperatureMin), day.temperatureMax) - globalMin) / globalRange) * 100
            : null;

          return (
            <div
              key={day.date}
              onClick={() => onSelectDay && onSelectDay(idx)}
              className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl transition-all cursor-pointer ${
                isSelected
                  ? 'bg-blue-50 border border-blue-200 shadow-sm dark:bg-sky-500/15 dark:border-sky-500/30 dark:shadow-md'
                  : 'hover:bg-slate-100 dark:hover:bg-white/5 border border-transparent'
              }`}
            >
              {/* Day Name */}
              <div className="w-16 font-bold text-sm text-slate-900 dark:text-slate-100">
                {dayName}
              </div>

              {/* Icon & Rain Chance */}
              <div className="flex items-center gap-2 w-14 shrink-0">
                {getWeatherIcon(day.weatherCode)}
                {day.precipitationProbabilityMax > 20 && (
                  <span className="text-[10px] font-bold text-blue-600 dark:text-sky-400">
                    {day.precipitationProbabilityMax}%
                  </span>
                )}
              </div>

              {/* Min Temp */}
              <div className="w-8 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">
                {Math.round(day.temperatureMin)}°
              </div>

              {/* Apple-style Temperature Range Horizontal Bar */}
              <div className="flex-1 relative h-2 bg-slate-200 dark:bg-slate-800/80 rounded-full overflow-hidden mx-1">
                <div
                  className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500 opacity-90 shadow-sm"
                  style={{
                    left: `${leftPercent}%`,
                    width: `${Math.max(widthPercent, 8)}%`,
                  }}
                />
                {/* Current Temperature Indicator Pin (on Today) */}
                {idx === 0 && currentDotPercent !== null && (
                  <div
                    className="absolute top-0 bottom-0 w-2.5 -translate-x-1/2 rounded-full bg-white ring-2 ring-sky-500 shadow-md z-10"
                    style={{ left: `${currentDotPercent}%` }}
                  />
                )}
              </div>

              {/* Max Temp */}
              <div className="w-8 text-left text-xs font-bold text-slate-900 dark:text-white">
                {Math.round(day.temperatureMax)}°
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
