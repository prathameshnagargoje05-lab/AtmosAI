import React, { useState } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { AppProvider, useApp } from './contexts/AppContext';
import { DynamicWeatherBackdrop } from './components/ui/DynamicWeatherBackdrop';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { Overview } from './pages/Overview';
import { Weather } from './pages/Weather';
import { Environment } from './pages/Environment';
import { AIInsights } from './pages/AIInsights';
import { Analytics } from './pages/Analytics';
import { Locations } from './pages/Locations';
import { Alerts } from './pages/Alerts';
import { Devices } from './pages/Devices';
import { Settings } from './pages/Settings';
import { AuthModal } from './components/auth/AuthModal';

const MainContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const { weather, deviceStatus, isDemoMode } = useApp();

  const currentCondition = weather?.current?.condition || 'sunny';
  const isDay = weather?.current?.isDay ?? true;

  return (
    <div className="relative min-h-screen flex flex-col transition-colors duration-500">
      {/* Cinematic Weather Ambient Backdrop (Canvas Particles & Atmospheric Gradients) */}
      <DynamicWeatherBackdrop condition={currentCondition} isDay={isDay} />

      {/* Top Atmospheric Navbar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Body Container */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6 pb-20 lg:pb-8">
        {/* Modern Sidebar (Reference 3 inspired) */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Dynamic Page Views */}
        <main className="flex-1 min-w-0">
          {activeTab === 'overview' && <Overview setActiveTab={setActiveTab} />}
          {activeTab === 'weather' && <Weather />}
          {activeTab === 'environment' && <Environment />}
          {activeTab === 'ai' && <AIInsights />}
          {activeTab === 'analytics' && <Analytics />}
          {activeTab === 'locations' && <Locations />}
          {activeTab === 'alerts' && <Alerts />}
          {activeTab === 'devices' && <Devices />}
          {activeTab === 'settings' && <Settings />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Authentication Modal */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-950/80 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 dark:text-slate-400">AtmosAI Environmental Platform</span>
            <span>•</span>
            <span>ESP32-WROOM-32 IoT Telemetry</span>
            <span>•</span>
            <span>Open-Meteo High-Resolution Forecasting</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${deviceStatus === 'ONLINE' ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-rose-500 dark:bg-rose-400'}`} />
              Hardware: {deviceStatus}
            </span>
            <span>•</span>
            <span className="text-blue-600 dark:text-sky-400 font-medium">Supabase Realtime Cloud</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <MainContent />
      </AppProvider>
    </ThemeProvider>
  );
}

export default App;
