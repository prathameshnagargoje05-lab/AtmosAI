import React from 'react';

interface CircularGaugeProps {
  value: number;
  displayValue?: string | number;
  min: number;
  max: number;
  unit: string;
  label?: string;
  statusText?: string;
  color?: 'emerald' | 'sky' | 'amber' | 'purple' | 'rose';
  size?: number;
  strokeWidth?: number;
}

export const CircularGauge: React.FC<CircularGaugeProps> = ({
  value,
  displayValue,
  min,
  max,
  unit,
  label,
  statusText,
  color = 'sky',
  size = 110,
  strokeWidth = 9,
}) => {
  const radius = (size - strokeWidth) / 2;
  // Use a 260-degree arc for a clean gauge look
  const totalAngle = 240;
  const circumference = 2 * Math.PI * radius * (totalAngle / 360);
  
  const clampedValue = Math.min(Math.max(value, min), max);
  const percentage = (clampedValue - min) / (max - min || 1);
  const strokeDashoffset = circumference - percentage * circumference;

  const colorMap = {
    emerald: {
      stroke: 'url(#emeraldGradient)',
      glow: '#10B981',
      text: 'text-emerald-600 dark:text-emerald-400',
      bg: 'rgba(16, 185, 129, 0.1)',
    },
    sky: {
      stroke: 'url(#skyGradient)',
      glow: '#38BDF8',
      text: 'text-blue-600 dark:text-sky-400',
      bg: 'rgba(56, 189, 248, 0.1)',
    },
    amber: {
      stroke: 'url(#amberGradient)',
      glow: '#F59E0B',
      text: 'text-amber-600 dark:text-amber-400',
      bg: 'rgba(245, 158, 11, 0.1)',
    },
    purple: {
      stroke: 'url(#purpleGradient)',
      glow: '#A855F7',
      text: 'text-purple-600 dark:text-purple-400',
      bg: 'rgba(168, 85, 247, 0.1)',
    },
    rose: {
      stroke: 'url(#roseGradient)',
      glow: '#EF4444',
      text: 'text-rose-600 dark:text-rose-400',
      bg: 'rgba(239, 68, 68, 0.1)',
    },
  }[color];

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="emeraldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="skyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="amberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#7E22CE" />
          </linearGradient>
          <linearGradient id="roseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
          
          <filter id={`glow-${color}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Background Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-white/10"
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${2 * Math.PI * radius}`}
          strokeLinecap="round"
          transform={`rotate(-30 ${size / 2} ${size / 2})`}
        />

        {/* Active Animated Progress Arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorMap.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${2 * Math.PI * radius}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          filter={`url(#glow-${color})`}
          transform={`rotate(-30 ${size / 2} ${size / 2})`}
          style={{
            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>

      {/* Center Readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
          {displayValue !== undefined ? displayValue : value}
        </span>
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
          {unit}
        </span>
      </div>

      {statusText && (
        <span className={`text-[10px] font-bold uppercase tracking-wider mt-1.5 ${colorMap.text}`}>
          {statusText}
        </span>
      )}
    </div>
  );
};
