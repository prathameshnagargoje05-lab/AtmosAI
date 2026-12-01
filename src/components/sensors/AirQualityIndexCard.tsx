import React, { useState } from 'react';
import { 
  Wind, 
  Cpu, 
  Activity, 
  AlertTriangle, 
  Info, 
  ShieldCheck, 
  ShieldAlert, 
  Sparkles, 
  Layers, 
  BarChart2, 
  Clock, 
  CheckCircle2, 
  ExternalLink,
  HelpCircle
} from 'lucide-react';
import { SourceBadge } from '../ui/SourceBadge';
import { 
  AqiReadingRecord, 
  MQ135PhysicsMetrics 
} from '../../types';
import { 
  calculateMQ135Parameters, 
  getAqiCategoryMetadata 
} from '../../services/aqiService';

interface AirQualityIndexCardProps {
  aqiRecord: AqiReadingRecord | null;
  rawAdc?: number;
  isDeviceOnline?: boolean;
  isSimulated?: boolean;
  onRefresh?: () => void;
}

export const AirQualityIndexCard: React.FC<AirQualityIndexCardProps> = ({
  aqiRecord,
  rawAdc = 950,
  isDeviceOnline = false,
  isSimulated = false,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'pollutants' | 'mq135_physics'>('overview');
  const [showDisclaimer, setShowDisclaimer] = useState<boolean>(false);

  // Compute live MQ-135 electrical and resistance physics from actual hardware raw ADC
  const mq135: MQ135PhysicsMetrics = calculateMQ135Parameters(rawAdc);

  const hasValidAqi = aqiRecord && aqiRecord.aqi !== null && aqiRecord.is_valid;
  const aqiValue = hasValidAqi ? aqiRecord.aqi : null;
  const category = hasValidAqi ? aqiRecord.category : 'Not Available';
  const meta = getAqiCategoryMetadata(category);

  return (
    <div className="glass-card rounded-3xl p-6 relative overflow-hidden group">
      {/* Dynamic ambient color glow based on AQI category */}
      <div 
        className="absolute -top-14 -right-14 w-48 h-48 rounded-full blur-3xl opacity-20 transition-opacity pointer-events-none group-hover:opacity-35"
        style={{ backgroundColor: meta.color }}
      />

      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-2.5">
          <div 
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${meta.color}20` }}
          >
            <Wind className="w-4 h-4" style={{ color: meta.color }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Air Quality Index (AQI)
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-white/10 font-bold">
                U.S. EPA 40 CFR Pt. 58
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Primary Air Quality Metric • Standardized Breakpoints
            </p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-white/10 text-xs font-bold self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              activeTab === 'overview'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            AQI Overview
          </button>
          <button
            onClick={() => setActiveTab('pollutants')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              activeTab === 'pollutants'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Criteria Gases
          </button>
          <button
            onClick={() => setActiveTab('mq135_physics')}
            className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
              activeTab === 'mq135_physics'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Cpu className="w-3 h-3" />
            <span>MQ-135 Physics</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Top Hero Row: AQI Big Number & Category Badge */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Left: AQI Value & Status */}
            <div className="md:col-span-6 flex items-center gap-5">
              <div 
                className="w-24 h-24 rounded-3xl flex flex-col items-center justify-center shrink-0 border relative"
                style={{ 
                  backgroundColor: `${meta.color}15`,
                  borderColor: `${meta.color}40`,
                }}
              >
                {hasValidAqi ? (
                  <>
                    <span className="text-3xl font-black tracking-tight" style={{ color: meta.color }}>
                      {aqiValue}
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      US AQI
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xs font-bold text-center px-2 text-slate-400">
                      N/A
                    </span>
                    <span className="text-[8px] uppercase tracking-wider text-slate-500">
                      Uncalibrated
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span 
                    className="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide uppercase"
                    style={{ 
                      backgroundColor: `${meta.color}25`,
                      color: meta.color,
                      border: `1px solid ${meta.color}50`,
                    }}
                  >
                    {category}
                  </span>
                  {isSimulated && <SourceBadge source="SIMULATED" />}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                  {meta.description}
                </p>

                {hasValidAqi && aqiRecord.dominant_pollutant && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Dominant Pollutant:</span>
                    <span className="font-mono text-slate-900 dark:text-white font-bold">{aqiRecord.dominant_pollutant}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: AQI EPA Scale Bar Indicator */}
            <div className="md:col-span-6 p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  U.S. EPA Air Quality Scale
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {hasValidAqi ? `${aqiValue} / 500 Index` : 'Awaiting Criteria Data'}
                </span>
              </div>

              {/* Progress Bar Container */}
              <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex relative">
                <div className="w-[10%] h-full bg-[#10B981]" title="Good (0-50)" />
                <div className="w-[10%] h-full bg-[#EAB308]" title="Moderate (51-100)" />
                <div className="w-[10%] h-full bg-[#F97316]" title="Unhealthy for Sensitive (101-150)" />
                <div className="w-[10%] h-full bg-[#EF4444]" title="Unhealthy (151-200)" />
                <div className="w-[20%] h-full bg-[#8B5CF6]" title="Very Unhealthy (201-300)" />
                <div className="w-[40%] h-full bg-[#881337]" title="Hazardous (301-500)" />

                {/* Marker Needle */}
                {hasValidAqi && aqiValue !== null && (
                  <div 
                    className="absolute top-0 bottom-0 w-1.5 bg-white border border-slate-900 shadow-md rounded-full transform -translate-x-1/2 transition-all duration-500"
                    style={{ left: `${Math.min(100, Math.max(0, (aqiValue / 500) * 100))}%` }}
                  />
                )}
              </div>

              {/* Scale Labels */}
              <div className="flex justify-between text-[9px] font-mono text-slate-600 dark:text-slate-300 pt-0.5">
                <span>0 (Good)</span>
                <span>50</span>
                <span>100</span>
                <span>150</span>
                <span>200</span>
                <span>300</span>
                <span>500 (Hazardous)</span>
              </div>
            </div>
          </div>

          {/* Bottom Dual Status Panel: External Model vs Physical MQ-135 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {/* Panel 1: External Verified Air Quality */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-white/[0.02] border border-blue-100 dark:border-white/5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                  <span>Ground-Truth Verification</span>
                </div>
                {isSimulated ? (
                  <SourceBadge source="SIMULATED" />
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-50 text-blue-700 border border-blue-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/25">
                    <ShieldCheck className="w-3 h-3 text-blue-600 dark:text-sky-400" />
                    <span>EPA TELEMETRY</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Calculated using ECMWF / CAMS atmospheric dispersion telemetry. Ingests certified PM2.5, PM10, O3, NO2, SO2, and CO concentrations under official U.S. EPA breakpoints.
              </p>
              <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300 pt-1 font-mono">
                <span>Timestamp: {aqiRecord?.recorded_at ? new Date(aqiRecord.recorded_at).toLocaleTimeString() : 'Real-time'}</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">● Validated</span>
              </div>
            </div>

            {/* Panel 2: Physical Hardware MQ-135 Air Quality Sensor */}
            <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-500/[0.04] border border-amber-200/60 dark:border-amber-500/20 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                  <Cpu className="w-3.5 h-3.5 text-amber-500" />
                  <span>MQ-135 Air Quality Sensor: Experimental</span>
                </div>
                <SourceBadge source="ESP32" isLive={isDeviceOnline} />
              </div>
              <p className="text-[11px] text-amber-900/70 dark:text-amber-200/70 leading-relaxed">
                Physical SnO2 gas chamber connected to ESP32 GPIO 34. Raw ADC: <strong className="font-mono">{mq135.rawAdc}</strong> | Rs/R0 Ratio: <strong className="font-mono">{mq135.rsR0Ratio}</strong>. Not a substitute for regulatory multi-gas monitors.
              </p>
              <div className="flex items-center justify-between text-[10px] text-amber-700 dark:text-amber-400 pt-1 font-mono">
                <span>ADC Voltage: {mq135.vAdc}V (Divider: 10k/20k)</span>
                <span className="font-bold underline cursor-pointer" onClick={() => setActiveTab('mq135_physics')}>
                  View Physics →
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Criteria Pollutant Breakdown Tab */}
      {activeTab === 'pollutants' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              U.S. EPA Criteria Pollutant Sub-Indices
            </span>
            <span className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
              Piecewise Linear Interpolation
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {aqiRecord?.subIndices && aqiRecord.subIndices.length > 0 ? (
              aqiRecord.subIndices.map((pollutant) => {
                const subMeta = getAqiCategoryMetadata(pollutant.category);
                return (
                  <div 
                    key={pollutant.code}
                    className="p-3.5 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {pollutant.name}
                      </span>
                      <span 
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
                        style={{ backgroundColor: `${subMeta.color}20`, color: subMeta.color }}
                      >
                        {pollutant.category}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span className="text-xl font-extrabold font-mono text-slate-900 dark:text-white">
                        {typeof pollutant.concentration === 'number' ? pollutant.concentration.toFixed(1) : pollutant.concentration}
                        <span className="text-[10px] text-slate-500 font-normal ml-1">{pollutant.unit}</span>
                      </span>
                      <span className="text-xs font-bold font-mono" style={{ color: subMeta.color }}>
                        AQI {pollutant.subIndex}
                      </span>
                    </div>

                    {/* Progress Indicator for Pollutant */}
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${Math.min(100, (pollutant.subIndex / 250) * 100)}%`,
                          backgroundColor: subMeta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-3 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Pollutant sub-indices will populate automatically when criteria monitoring data is ingested.
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
            <span>
              Overall Air Quality Index is defined by the maximum sub-index across all measured criteria gases (the dominant pollutant). Each pollutant uses distinct clinical health threshold breakpoints defined under 40 CFR Part 58.
            </span>
          </div>
        </div>
      )}

      {/* MQ-135 Electrical & Sensor Physics Tab */}
      {activeTab === 'mq135_physics' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                MQ-135 Circuit & Semiconductor Physics Model
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Real-time derivation from 12-bit ESP32 ADC and resistive divider
              </p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              STATUS: EXPERIMENTAL
            </span>
          </div>

          {/* 6 Grid Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="p-3 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Raw ADC</span>
              <span className="text-base font-extrabold font-mono text-slate-900 dark:text-white block">
                {mq135.rawAdc}
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">12-bit (0-4095)</span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">ADC Pin (Vadc)</span>
              <span className="text-base font-extrabold font-mono text-blue-600 dark:text-sky-400 block">
                {mq135.vAdc} V
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">GPIO 34 (≤3.3V)</span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Sensor Out (Vout)</span>
              <span className="text-base font-extrabold font-mono text-indigo-600 dark:text-indigo-400 block">
                {mq135.vOut} V
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">Reconstructed (k=2/3)</span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Sensor Res. (Rs)</span>
              <span className="text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-400 block">
                {(mq135.rs / 1000).toFixed(1)} kΩ
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">SnO2 Surface</span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Baseline (R0)</span>
              <span className="text-base font-extrabold font-mono text-slate-900 dark:text-white block">
                {(mq135.r0 / 1000).toFixed(1)} kΩ
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">Clean Air Ref.</span>
            </div>

            <div className="p-3 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-100 dark:border-white/5">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Rs / R0 Ratio</span>
              <span className="text-base font-extrabold font-mono text-amber-600 dark:text-amber-400 block">
                {mq135.rsR0Ratio}
              </span>
              <span className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">Target: ~3.6 clean</span>
            </div>
          </div>

          {/* Scientific Transparency Notice */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Physical Principles & Limitation Statement
              </span>
              <button 
                onClick={() => setShowDisclaimer(!showDisclaimer)}
                className="text-[11px] font-bold text-sky-500 hover:text-sky-400"
              >
                {showDisclaimer ? 'Hide Equations' : 'Inspect Equations'}
              </button>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              The MQ-135 operates on gas surface chemisorption on a heated Tin Dioxide (SnO2) ceramic semiconductor. In clean air, adsorbed oxygen traps conduction electrons, resulting in high resistance (Rs). When exposed to reducing gases (CO, NH3, benzene, smoke, NOx), oxygen reacts with the gas, releasing electrons back into the conduction band and reducing Rs.
            </p>

            {showDisclaimer && (
              <div className="pt-2 border-t border-slate-200 dark:border-white/5 font-mono text-[10px] text-slate-600 dark:text-slate-400 space-y-1">
                <p>• <strong>Divider:</strong> V_ADC = V_out * (20k / (10k + 20k)) = V_out * (2/3) ≈ 0.667</p>
                <p>• <strong>V_out:</strong> V_out = V_ADC * 1.5 (Safe for ESP32 0-3.3V range)</p>
                <p>• <strong>Sensor Resistance:</strong> Rs = RL * ((Vc - V_out) / V_out) where RL = 10kΩ, Vc = 5.0V</p>
                <p>• <strong>Standard Baseline:</strong> R0 = Rs_clean / 3.6 ≈ 76.63 kΩ at 20°C, 65% RH</p>
                <p className="text-amber-600 dark:text-amber-400 font-sans font-semibold pt-1">
                  Note: Because MQ-135 is cross-sensitive across multiple chemical species simultaneously, raw ADC cannot isolate regulatory criteria pollutants. Official EPA AQI is never calculated directly from MQ-135 ADC.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
