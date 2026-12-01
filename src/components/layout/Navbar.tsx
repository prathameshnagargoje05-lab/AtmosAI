import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Moon, 
  Sun, 
  Bell, 
  Radio, 
  Sparkles, 
  LogOut, 
  RefreshCw,
  Sliders,
  LocateFixed,
  ChevronDown
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useTheme } from '../../contexts/ThemeContext';
import { searchLocations, getCurrentUserLocation, PUNE_REGIONAL_LOCATIONS } from '../../services/geocodingApi';
import { LocationSearchResult } from '../../types';

interface NavbarProps {
  onOpenAuth: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuth, setActiveTab }) => {
  const { 
    currentLocation, 
    setCurrentLocation, 
    weatherLoading, 
    refreshWeather,
    deviceStatus, 
    isDemoMode, 
    setIsDemoMode,
    unreadAlertsCount,
    user,
    logout,
    weather
  } = useApp();

  const { theme, toggleTheme } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locLoading, setLocLoading] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      setIsSearching(true);
      setShowDropdown(true);
      const results = await searchLocations(val);
      setSearchResults(results);
      setIsSearching(false);
    } else {
      setSearchResults([]);
    }
  };

  const handleSelectLocation = (loc: LocationSearchResult) => {
    setCurrentLocation(loc);
    setShowDropdown(false);
    setSearchQuery('');
  };

  const handleBrowserGeolocation = async () => {
    try {
      setLocLoading(true);
      const coords = await getCurrentUserLocation();
      setCurrentLocation({
        name: coords.name,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
    } catch (err: any) {
      alert(err.message || 'Geolocation denied or unavailable');
    } finally {
      setLocLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-2xl border-b border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-950/70 shadow-sm dark:shadow-none transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <div 
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-400 via-blue-600 to-indigo-600 p-[1.5px] shadow-lg shadow-sky-500/25 group-hover:shadow-sky-500/40 transition-shadow">
              <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-sky-400 animate-pulse-subtle" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  ATMOS<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 dark:from-sky-400 dark:to-blue-500">AI</span>
                </span>
              </div>
              <p className="text-[10px] tracking-wide text-slate-500 dark:text-slate-400 -mt-0.5 hidden sm:block">
                Environmental & AI Weather Intelligence
              </p>
            </div>
          </div>
        </div>

        {/* Global Geocoding Search Bar */}
        <div className="relative flex-1 max-w-md mx-2" ref={dropdownRef}>
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => setShowDropdown(true)}
              placeholder="Search city, district, or locality worldwide..."
              className="w-full pl-10 pr-20 py-2 rounded-2xl text-xs sm:text-sm transition-all outline-none bg-slate-100 focus:bg-white dark:bg-slate-900/70 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 dark:focus:border-sky-500 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-sky-500/20 shadow-inner"
            />
            <div className="absolute right-2 flex items-center gap-1">
              <button
                onClick={handleBrowserGeolocation}
                disabled={locLoading}
                title="GPS Geolocation"
                className="p-1.5 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-sky-400 dark:hover:bg-slate-800 transition-colors"
              >
                <LocateFixed className={`w-3.5 h-3.5 ${locLoading ? 'animate-spin text-blue-600 dark:text-sky-400' : ''}`} />
              </button>
            </div>
          </div>

          {/* Autocomplete Dropdown */}
          {showDropdown && (
            <div className="absolute top-full mt-2 w-full rounded-2xl p-2 z-50 backdrop-blur-3xl shadow-2xl bg-white dark:bg-slate-950/95 border border-slate-200 dark:border-white/10">
              <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>{searchQuery ? 'Search Matches' : 'Pune Metropolitan Stations'}</span>
                {isSearching && <span className="text-blue-600 dark:text-sky-400 lowercase">querying Open-Meteo...</span>}
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1">
                {(searchResults.length > 0 ? searchResults : PUNE_REGIONAL_LOCATIONS).map((loc, idx) => (
                  <button
                    key={`${loc.name}-${idx}`}
                    onClick={() => handleSelectLocation(loc)}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-sky-500/10 dark:hover:text-sky-400 text-slate-800 dark:text-slate-200"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                      <div>
                        <span className="font-bold">{loc.name}</span>
                        {loc.admin1 && <span className="text-slate-400 text-[11px] ml-1.5">({loc.admin1})</span>}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Hardware Connection Badge */}
          <div 
            onClick={() => setActiveTab('devices')}
            title="ESP32 Telemetry Status"
            className="cursor-pointer hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/60 shadow-xs dark:shadow-none transition-transform hover:scale-105"
          >
            <Radio className={`w-3.5 h-3.5 ${deviceStatus === 'ONLINE' ? 'text-emerald-500 dark:text-emerald-400 animate-pulse' : 'text-rose-500 dark:text-rose-400'}`} />
            <span className={`text-[10px] font-black uppercase tracking-wider ${
              deviceStatus === 'ONLINE' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}>
              ESP32: {deviceStatus}
            </span>
          </div>

          {/* Demo Mode Button */}
          <button
            onClick={() => setIsDemoMode(!isDemoMode)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
              isDemoMode
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/20'
                : 'border-slate-200 dark:border-white/10 bg-white dark:bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 shadow-xs dark:shadow-none'
            }`}
            title="Toggle Demo Mode Benchmark Data"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span className="hidden lg:inline">{isDemoMode ? 'DEMO ACTIVE' : 'Demo Test'}</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => refreshWeather()}
            disabled={weatherLoading}
            title="Refresh Real-time Weather"
            className="p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-slate-200 dark:border-white/10 bg-white dark:bg-transparent shadow-xs dark:shadow-none"
          >
            <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin text-blue-600 dark:text-sky-400' : ''}`} />
          </button>

          {/* Alerts Bell */}
          <button
            onClick={() => setActiveTab('alerts')}
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-slate-200 dark:border-white/10 bg-white dark:bg-transparent shadow-xs dark:shadow-none"
            title="View Alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-bold text-white flex items-center justify-center animate-bounce">
                {unreadAlertsCount}
              </span>
            )}
          </button>

          {/* Theme Switcher (Moon / Sun) */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-slate-200 dark:border-white/10 bg-white dark:bg-transparent shadow-xs dark:shadow-none"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
          </button>

          {/* User Profile / Auth */}
          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-white/10">
              <button
                onClick={() => setActiveTab('settings')}
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-400 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow"
              >
                {user.email ? user.email[0].toUpperCase() : 'U'}
              </button>
              <button
                onClick={logout}
                title="Logout"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-gradient-to-r dark:from-sky-500 dark:to-blue-600 text-white shadow-md shadow-blue-500/20 dark:shadow-sky-500/25 transition-all"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Pune Regional Micro-Locations Ribbon */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center gap-1.5 overflow-x-auto text-[11px] scrollbar-none">
        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-bold pr-1 shrink-0">
          <MapPin className="w-3 h-3 text-blue-600 dark:text-sky-400" /> Pune Stations:
        </span>
        {PUNE_REGIONAL_LOCATIONS.map((loc) => {
          const isSelected = currentLocation.name === loc.name;
          return (
            <button
              key={loc.id}
              onClick={() => handleSelectLocation(loc)}
              className={`shrink-0 px-2.5 py-0.5 rounded-lg font-medium transition-all ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25 dark:bg-sky-500 dark:shadow-sky-500/30'
                  : 'text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 dark:text-slate-400 dark:hover:text-white dark:bg-slate-900/40 dark:border-white/5'
              }`}
            >
              {loc.name}
            </button>
          );
        })}
      </div>
    </header>
  );
};
