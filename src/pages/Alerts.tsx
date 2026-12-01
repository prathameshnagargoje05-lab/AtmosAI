import React, { useState } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  ShieldAlert, 
  Info, 
  Check, 
  Sliders, 
  ShieldCheck, 
  Filter
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SourceBadge } from '../components/ui/SourceBadge';
import { createAlert } from '../services/alertService';

export const Alerts: React.FC = () => {
  const { alerts, markAlertRead, refreshAlerts } = useApp();
  const [severityFilter, setSeverityFilter] = useState<'all' | 'info' | 'warning' | 'critical'>('all');
  const [showRead, setShowRead] = useState<boolean>(true);
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);

  // Configurable thresholds state
  const [tempThreshold, setTempThreshold] = useState<number>(38);
  const [humidityThreshold, setHumidityThreshold] = useState<number>(85);
  const [mqThreshold, setMqThreshold] = useState<number>(2200);
  const [uvThreshold, setUvThreshold] = useState<number>(8);

  const filteredAlerts = alerts.filter((a) => {
    if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
    if (!showRead && a.is_read) return false;
    return true;
  });

  const handleCreateTestAlert = async (type: string) => {
    if (type === 'temp') {
      await createAlert({
        alert_type: 'HIGH_TEMPERATURE',
        title: 'High Temperature Threshold Reached',
        message: `Ambient physical probe detected ${tempThreshold + 1}°C. Environmental temperature exceeds safety threshold.`,
        severity: 'warning',
        is_read: false,
        source: 'ESP32',
      });
    } else if (type === 'mq') {
      await createAlert({
        alert_type: 'MQ135_ABNORMAL',
        title: 'Elevated Gas Sensor ADC Reading',
        message: `MQ-135 reading reached ${mqThreshold + 150} ADC units. Transient air resistance shift detected (uncalibrated reference).`,
        severity: 'warning',
        is_read: false,
        source: 'ESP32',
      });
    } else {
      await createAlert({
        alert_type: 'ESP32_DISCONNECT',
        title: 'ESP32 Edge MCU Disconnected',
        message: 'No telemetry heartbeat ping received in >60 seconds. Device switched to OFFLINE mode.',
        severity: 'critical',
        is_read: false,
        source: 'ESP32',
      });
    }
    refreshAlerts();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Environmental & Weather Safety Alerts
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 font-bold dark:border-white/5">
              {alerts.length} Registered
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time threshold triggers, hardware health alarms, and meteorological safety bulletins
          </p>
        </div>

        <button
          onClick={() => setShowConfigModal(!showConfigModal)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold bg-white dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 transition-all self-start sm:self-auto shadow-xs dark:shadow-md"
        >
          <Sliders className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
          <span>Threshold Rules</span>
        </button>
      </div>

      {/* Threshold Config Drawer */}
      {showConfigModal && (
        <div className="glass-card rounded-3xl p-6 border-blue-200 dark:border-sky-500/30 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600 dark:text-sky-400" /> Configurable Safety Thresholds
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Trigger test alerts below</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-bold">Max Temp (°C)</span>
              <input
                type="number"
                value={tempThreshold}
                onChange={(e) => setTempThreshold(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/10 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-white font-bold"
              />
              <button
                onClick={() => handleCreateTestAlert('temp')}
                className="w-full mt-2 py-1.5 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 hover:bg-amber-500/30 text-[11px] font-bold"
              >
                Test Heat Alert
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-bold">High Humidity (%)</span>
              <input
                type="number"
                value={humidityThreshold}
                onChange={(e) => setHumidityThreshold(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/10 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-white font-bold"
              />
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Default: 85% RH</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-bold">MQ-135 Gas Limit (ADC)</span>
              <input
                type="number"
                value={mqThreshold}
                onChange={(e) => setMqThreshold(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/10 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-white font-bold"
              />
              <button
                onClick={() => handleCreateTestAlert('mq')}
                className="w-full mt-2 py-1.5 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 hover:bg-amber-500/30 text-[11px] font-bold"
              >
                Test Gas Shift
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-bold">Solar UV Index Limit</span>
              <input
                type="number"
                value={uvThreshold}
                onChange={(e) => setUvThreshold(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-white/10 rounded-xl px-2.5 py-1.5 text-slate-900 dark:text-white font-bold"
              />
              <button
                onClick={() => handleCreateTestAlert('disconnect')}
                className="w-full mt-2 py-1.5 rounded-xl bg-rose-500/20 text-rose-700 dark:text-rose-300 hover:bg-rose-500/30 text-[11px] font-bold"
              >
                Simulate Offline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/60 p-1 rounded-2xl border border-slate-200 dark:border-white/10">
          {(['all', 'info', 'warning', 'critical'] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3.5 py-1.5 rounded-xl font-bold uppercase tracking-wider transition-all ${
                severityFilter === sev
                  ? sev === 'critical' ? 'bg-rose-500 text-white' : sev === 'warning' ? 'bg-amber-500 text-slate-950 font-black' : 'bg-blue-600 dark:bg-sky-500 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white select-none">
          <input
            type="checkbox"
            checked={showRead}
            onChange={(e) => setShowRead(e.target.checked)}
            className="rounded border-slate-300 dark:border-slate-700 text-blue-600 dark:text-sky-500 focus:ring-0"
          />
          <span>Include Read Notifications</span>
        </label>
      </div>

      {/* Alerts Feed */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center">
            <ShieldCheck className="w-12 h-12 text-emerald-500 dark:text-emerald-400 mx-auto mb-3 opacity-90" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">All Environmental Systems Nominal</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              All physical ESP32 telemetry channels and Open-Meteo forecasts are within normal bounds.
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            const isWarning = alert.severity === 'warning';

            return (
              <div
                key={alert.id}
                className={`glass-card rounded-2xl p-5 border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  alert.is_read
                    ? 'opacity-65'
                    : isCritical
                      ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/20'
                      : isWarning
                        ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/20'
                        : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                    isCritical
                      ? 'bg-rose-500/20 text-rose-400'
                      : isWarning
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-sky-500/20 text-sky-400'
                  }`}>
                    {isCritical ? <ShieldAlert className="w-5 h-5" /> : isWarning ? <AlertTriangle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-bold text-white text-sm">{alert.title}</span>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        isCritical
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : isWarning
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      }`}>
                        {alert.severity}
                      </span>
                      {alert.source && <SourceBadge source={alert.source} />}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                      {alert.message}
                    </p>

                    <span className="text-[10px] text-slate-500 mt-1 block font-mono">
                      {new Date(alert.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                {!alert.is_read && (
                  <button
                    onClick={() => markAlertRead(alert.id)}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-all self-end sm:self-center"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Acknowledge</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
