import React from 'react';

interface CompassDialProps {
  directionDegrees: number; // 0 = North, 90 = East, 180 = South, 270 = West
  speed: number;
  gusts?: number;
  unit?: string;
}

export const CompassDial: React.FC<CompassDialProps> = ({
  directionDegrees,
  speed,
  gusts,
  unit = 'km/h',
}) => {
  // Convert degrees to cardinal direction abbreviation
  const getCardinal = (deg: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
    return directions[index];
  };

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{speed}</span>
          <span className="text-xs uppercase font-medium text-slate-500 dark:text-slate-400">{unit}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Direction: <span className="font-semibold text-slate-800 dark:text-slate-200">{getCardinal(directionDegrees)} ({directionDegrees}°)</span>
        </p>
        {gusts !== undefined && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gusts: <span className="font-semibold text-slate-800 dark:text-slate-200">{gusts} {unit}</span>
          </p>
        )}
      </div>

      {/* Circular Compass Dial */}
      <div className="relative w-20 h-20 flex-shrink-0 flex items-center justify-center rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/40 shadow-inner">
        {/* Cardinal labels */}
        <span className="absolute top-1 text-[9px] font-bold text-blue-600 dark:text-sky-400">N</span>
        <span className="absolute right-1.5 text-[9px] font-bold text-slate-400">E</span>
        <span className="absolute bottom-1 text-[9px] font-bold text-slate-400">S</span>
        <span className="absolute left-1.5 text-[9px] font-bold text-slate-400">W</span>

        {/* Center dot */}
        <div className="w-2 h-2 rounded-full bg-blue-600 dark:bg-sky-400 ring-2 ring-blue-500/30 dark:ring-sky-400/30 z-10" />

        {/* Needle rotated to wind direction */}
        <div
          className="absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-out"
          style={{ transform: `rotate(${directionDegrees}deg)` }}
        >
          {/* Arrow pointing up */}
          <div className="w-1 h-7 -translate-y-2 bg-gradient-to-t from-transparent via-sky-400 to-sky-300 rounded-full" />
        </div>
      </div>
    </div>
  );
};
