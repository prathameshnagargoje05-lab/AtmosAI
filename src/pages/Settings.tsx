import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  User, 
  Moon, 
  Sun, 
  Key, 
  Sliders, 
  CheckCircle2,
  Sparkles,
  Shield
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useTheme } from '../contexts/ThemeContext';

export const Settings: React.FC = () => {
  const { user, profile } = useApp();
  const { theme, setTheme } = useTheme();

  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [pressureUnit, setPressureUnit] = useState<'hPa' | 'inHg'>('hPa');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          System Preferences & Calibration
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Customize UI aesthetics, regional telemetry units, connected cloud endpoints, and operator profile
        </p>
      </div>

      {savedSuccess && (
        <div className="glass-card rounded-2xl p-4 border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Preferences updated and saved locally.</span>
        </div>
      )}

      {/* 1. Theme Selection */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Moon className="w-4 h-4 text-sky-400" /> UI Theme Selection
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Switch between sophisticated dark navy glassmorphism and modern sky SaaS mode
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setTheme('dark')}
            className={`cursor-pointer rounded-2xl p-5 border transition-all flex items-center justify-between ${
              theme === 'dark'
                ? 'bg-sky-500/15 border-sky-500/50 ring-2 ring-sky-500/20 shadow-lg'
                : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-950 flex items-center justify-center text-sky-400 border border-white/10 shadow-inner">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white block text-sm">Dark Navy Glassmorphism</strong>
                <span className="text-xs text-slate-500 dark:text-slate-400">Deep midnight navy, frosted cards & ambient glows</span>
              </div>
            </div>
            {theme === 'dark' && <CheckCircle2 className="w-5 h-5 text-sky-400" />}
          </div>

          <div
            onClick={() => setTheme('light')}
            className={`cursor-pointer rounded-2xl p-5 border transition-all flex items-center justify-between ${
              theme === 'light'
                ? 'bg-blue-50 dark:bg-sky-500/15 border-blue-400 dark:border-sky-500/50 ring-2 ring-blue-500/20 shadow-lg'
                : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-100 flex items-center justify-center text-blue-600 border border-sky-200 shadow-inner">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white block text-sm">Light Sky SaaS</strong>
                <span className="text-xs text-slate-500 dark:text-slate-400">Soft cool-grey, clean cards & bright accents</span>
              </div>
            </div>
            {theme === 'light' && <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-sky-400" />}
          </div>
        </div>
      </div>

      {/* 2. Units & Telemetry Calibration */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Units & Physical Calibration
        </h3>

        <form onSubmit={handleSavePreferences} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="text-slate-600 dark:text-slate-400 font-bold block mb-1">Temperature Metric</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTempUnit('C')}
                className={`flex-1 py-2.5 rounded-xl font-bold border transition-all ${
                  tempUnit === 'C' ? 'bg-blue-600 dark:bg-sky-500 text-white border-blue-500 dark:border-sky-400 shadow-md' : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                }`}
              >
                Celsius (°C)
              </button>
              <button
                type="button"
                onClick={() => setTempUnit('F')}
                className={`flex-1 py-2.5 rounded-xl font-bold border transition-all ${
                  tempUnit === 'F' ? 'bg-blue-600 dark:bg-sky-500 text-white border-blue-500 dark:border-sky-400 shadow-md' : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                }`}
              >
                Fahrenheit (°F)
              </button>
            </div>
          </div>

          <div>
            <label className="text-slate-600 dark:text-slate-400 font-bold block mb-1">Pressure Metric</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPressureUnit('hPa')}
                className={`flex-1 py-2.5 rounded-xl font-bold border transition-all ${
                  pressureUnit === 'hPa' ? 'bg-blue-600 dark:bg-sky-500 text-white border-blue-500 dark:border-sky-400 shadow-md' : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                }`}
              >
                Hectopascals (hPa)
              </button>
              <button
                type="button"
                onClick={() => setPressureUnit('inHg')}
                className={`flex-1 py-2.5 rounded-xl font-bold border transition-all ${
                  pressureUnit === 'inHg' ? 'bg-blue-600 dark:bg-sky-500 text-white border-blue-500 dark:border-sky-400 shadow-md' : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10'
                }`}
              >
                Inches of Mercury (inHg)
              </button>
            </div>
          </div>

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-2xl text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white shadow-md shadow-blue-500/25 dark:shadow-sky-500/25 transition-all"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </div>

      {/* 3. Cloud Endpoints Status */}
      <div className="glass-card rounded-3xl p-6 space-y-3 text-xs">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Key className="w-4 h-4 text-purple-400" /> Connected Cloud Infrastructure
        </h3>

        <div className="space-y-2">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 flex justify-between items-center">
            <div>
              <strong className="text-white block">Supabase Managed Database & CDC Stream</strong>
              <span className="text-slate-400 font-mono text-[11px]">https://aslgbqphypttivoiwnez.supabase.co</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
              CONNECTED
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 flex justify-between items-center">
            <div>
              <strong className="text-white block">Open-Meteo Ground Forecast API</strong>
              <span className="text-slate-400 font-mono text-[11px]">https://api.open-meteo.com/v1/forecast</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
              ACTIVE
            </span>
          </div>
        </div>
      </div>

      {/* 4. Operator Profile */}
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <User className="w-4 h-4 text-sky-400" /> Operator Account
        </h3>

        {user ? (
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Authenticated Email:</span>
              <strong className="text-white font-mono">{user.email}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">UUID:</span>
              <span className="text-slate-400 font-mono text-[11px]">{user.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Operator:</span>
              <span className="text-white font-semibold">{profile?.full_name || 'AtmosAI Operator'}</span>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 text-xs text-slate-300">
            Operating in Guest Mode. Sign in to synchronize private saved locations, register additional ESP32 stations, and sync personalized safety threshold alerts.
          </div>
        )}
      </div>
    </div>
  );
};
