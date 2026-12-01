import React from 'react';

interface UVIndexBarProps {
  uvIndex: number;
}

export const UVIndexBar: React.FC<UVIndexBarProps> = ({ uvIndex }) => {
  // Clamp between 0 and 12
  const clamped = Math.min(Math.max(uvIndex, 0), 12);
  const percentage = (clamped / 12) * 100;

  let label = 'Low';
  let advice = 'No sun protection required.';
  let textColor = 'text-emerald-600 dark:text-emerald-400';

  if (uvIndex >= 3 && uvIndex < 6) {
    label = 'Moderate';
    advice = 'Wear SPF 30+ sunglasses & shade at midday.';
    textColor = 'text-amber-600 dark:text-amber-400';
  } else if (uvIndex >= 6 && uvIndex < 8) {
    label = 'High';
    advice = 'Protection required. Seek midday shade.';
    textColor = 'text-orange-600 dark:text-orange-400';
  } else if (uvIndex >= 8 && uvIndex < 11) {
    label = 'Very High';
    advice = 'Extra protection essential. Avoid peak sun.';
    textColor = 'text-rose-600 dark:text-rose-400';
  } else if (uvIndex >= 11) {
    label = 'Extreme';
    advice = 'Take full precautions. Avoid outdoor sun exposure.';
    textColor = 'text-purple-600 dark:text-purple-400';
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{uvIndex}</span>
          <span className={`text-sm font-semibold ${textColor}`}>{label}</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">Max 12</span>
      </div>

      {/* Gradient Spectrum Track */}
      <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-amber-400 via-orange-500 via-rose-500 to-purple-600 rounded-full opacity-90" />
      </div>

      {/* Indicator Pointer */}
      <div className="relative h-2 w-full">
        <div
          className="absolute top-0 -translate-x-1/2 w-3 h-3 rounded-full bg-white shadow-md ring-2 ring-blue-500 dark:ring-sky-500 transition-all duration-500 ease-out"
          style={{ left: `${percentage}%` }}
        />
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{advice}</p>
    </div>
  );
};
