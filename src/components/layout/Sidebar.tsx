import React from 'react';
import { 
  LayoutDashboard, 
  CloudSun, 
  Activity, 
  BrainCircuit, 
  BarChart3, 
  MapPin, 
  Bell, 
  Cpu, 
  Settings,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { unreadAlertsCount, deviceStatus } = useApp();

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'weather', label: 'Live Weather', icon: CloudSun },
    { id: 'environment', label: 'Sensors Telemetry', icon: Activity },
    { id: 'ai', label: 'AI Intelligence', icon: BrainCircuit, badge: 'ML' },
    { id: 'analytics', label: 'Historical Analytics', icon: BarChart3 },
    { id: 'locations', label: 'Station Map', icon: MapPin },
    { id: 'alerts', label: 'Safety Alerts', icon: Bell, count: unreadAlertsCount },
    { id: 'devices', label: 'ESP32 Hardware', icon: Cpu, statusDot: deviceStatus === 'ONLINE' ? 'bg-emerald-400' : 'bg-rose-400' },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 shrink-0 hidden lg:block sticky top-24 self-start select-none">
      <div className="glass-card rounded-3xl p-3 shadow-xl space-y-1">
        <div className="px-3.5 py-2 text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Navigation Studio
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 dark:bg-gradient-to-r dark:from-sky-500 dark:to-blue-600 dark:text-white dark:shadow-sky-500/25'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-blue-600 dark:text-slate-400 dark:group-hover:text-sky-400'}`} />
                <span>{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge && (
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                    isActive 
                      ? 'bg-white/20 text-white' 
                      : 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20'
                  }`}>
                    {item.badge}
                  </span>
                )}

                {item.statusDot && (
                  <span className={`w-2 h-2 rounded-full ${item.statusDot} ${deviceStatus === 'ONLINE' ? 'animate-pulse' : ''}`} />
                )}

                {item.count !== undefined && item.count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-rose-500 text-white">
                    {item.count}
                  </span>
                )}

                {!isActive && (
                  <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 dark:text-slate-500" />
                )}
              </div>
            </button>
          );
        })}

        {/* AI Machine Learning Widget */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5">
          <div className="rounded-2xl p-3.5 bg-slate-50 border border-slate-200/80 dark:bg-gradient-to-br dark:from-indigo-950/60 dark:via-purple-950/40 dark:to-slate-900/60 dark:border-indigo-500/20 text-left">
            <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-400 text-xs font-bold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Scikit-Learn ML Brain</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug mb-2.5">
              Random Forest regressor & IsolationForest anomaly detector.
            </p>
            <button
              onClick={() => setActiveTab('ai')}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300 flex items-center gap-1"
            >
              Inspect ML Models &rarr;
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
