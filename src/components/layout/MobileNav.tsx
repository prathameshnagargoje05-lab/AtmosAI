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
  Settings 
} from 'lucide-react';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'weather', label: 'Weather', icon: CloudSun },
    { id: 'environment', label: 'Sensors', icon: Activity },
    { id: 'ai', label: 'AI Brain', icon: BrainCircuit },
    { id: 'locations', label: 'Map', icon: MapPin },
    { id: 'devices', label: 'ESP32', icon: Cpu },
    { id: 'settings', label: 'Config', icon: Settings },
  ];

  return (
    <nav className="lg:hidden fixed bottom-3 inset-x-3 z-40">
      <div className="glass-card rounded-3xl p-1.5 shadow-2xl backdrop-blur-3xl border border-slate-200/80 dark:border-white/10 flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-2.5 rounded-2xl transition-all ${
                isActive 
                  ? 'bg-blue-600 dark:bg-sky-500 text-white shadow-md shadow-blue-500/25 dark:shadow-sky-500/30 scale-105 font-bold' 
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="text-[9px] leading-tight font-semibold">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
