import React from 'react';
import { SourceBadge } from './SourceBadge';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon?: React.ReactNode;
  subtitle?: string;
  source: 'ESP32' | 'Open-Meteo' | 'AI Model';
  isLive?: boolean;
  statusColor?: string;
  className?: string;
  children?: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  unit,
  icon,
  subtitle,
  source,
  isLive = true,
  className = '',
  children,
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:shadow-xl dark:bg-slate-900/60 bg-white/80 backdrop-blur-xl border border-white/10 dark:border-white/10 border-slate-200/80 shadow-sm ${className}`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-400 text-slate-600">
          {icon && <span className="text-sky-400">{icon}</span>}
          <span className="text-xs font-semibold uppercase tracking-wider">{title}</span>
        </div>
        <SourceBadge source={source} isLive={isLive} />
      </div>

      {/* Main Metric Value */}
      <div className="flex items-baseline gap-1.5 my-1">
        <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {value}
        </span>
        {unit && (
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {unit}
          </span>
        )}
      </div>

      {/* Optional Subtitle or Extra Content */}
      {subtitle && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
          {subtitle}
        </p>
      )}

      {children && <div className="mt-3">{children}</div>}
    </div>
  );
};
