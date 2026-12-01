import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Search, 
  Star, 
  LocateFixed, 
  Globe, 
  Crosshair, 
  Radio, 
  Compass, 
  Layers, 
  Sparkles,
  Info,
  CheckCircle2,
  Building2,
  Cpu,
  RefreshCw,
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  Snowflake,
  TrendingUp,
  Thermometer,
  Droplets,
  Gauge,
  Wind,
  SlidersHorizontal,
  BarChart3,
  Check,
  Ruler
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { searchLocations, getCurrentUserLocation, PUNE_REGIONAL_LOCATIONS } from '../services/geocodingApi';
import { 
  fetchAllRegionalStations, 
  computeRegionalOverview, 
  fetchHistoricalStationReadings,
  calculateHaversineDistance,
  StationWeatherMetric, 
  WeatherLayerType 
} from '../services/geospatialService';
import { StationMapViewer } from '../components/map/StationMapViewer';
import { StationInfoPanel } from '../components/map/StationInfoPanel';
import { StationComparisonModal } from '../components/map/StationComparisonModal';
import { ESP32StationHealthCard } from '../components/map/ESP32StationHealthCard';
import { MicroclimateIntelligenceCard } from '../components/map/MicroclimateIntelligenceCard';
import { LocationSearchResult, WeatherConditionType, SensorReading } from '../types';

export const Locations: React.FC = () => {
  const { 
    currentLocation, 
    setCurrentLocation, 
    savedLocations, 
    toggleSaveLocation, 
    refreshWeather,
    weather,
    selectedDevice,
    latestReading,
    deviceStatus
  } = useApp();

  // Search & Geolocation State
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [locLoading, setLocLoading] = useState(false);

  // Regional Stations State
  const [stations, setStations] = useState<StationWeatherMetric[]>([]);
  const [loadingStations, setLoadingStations] = useState<boolean>(true);
  const [activeWeatherLayer, setActiveWeatherLayer] = useState<WeatherLayerType>('temperature');

  // Multi-Station Comparison State
  const [comparedStationIds, setComparedStationIds] = useState<string[]>(['loc-pune', 'loc-hinjewadi']);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState<boolean>(false);

  // Historical Telemetry for Time Scrubber
  const [historicalReadings, setHistoricalReadings] = useState<SensorReading[]>([]);
  const [scrubbedReading, setScrubbedReading] = useState<SensorReading | null>(null);

  // Load Regional Stations and Historical Readings on Mount
  useEffect(() => {
    async function loadData() {
      try {
        setLoadingStations(true);
        const [stationData, history] = await Promise.all([
          fetchAllRegionalStations(),
          fetchHistoricalStationReadings('ATMOSAI_ESP32_001', 48)
        ]);
        setStations(stationData);
        setHistoricalReadings(history);
      } catch (err) {
        console.error('Failed to load geospatial data:', err);
      } finally {
        setLoadingStations(false);
      }
    }
    loadData();
  }, []);

  // Compute Regional Overview Statistics
  const regionalOverview = useMemo(() => {
    const onlineCount = deviceStatus === 'ONLINE' ? 1 : 0;
    return computeRegionalOverview(stations, onlineCount);
  }, [stations, deviceStatus]);

  // Selected station metric object
  const activeStationMetric = useMemo(() => {
    return stations.find(s => s.name.toLowerCase() === currentLocation.name.toLowerCase()) || stations[0] || null;
  }, [stations, currentLocation]);

  // Handle Station Selection
  const handleSelectStation = (loc: LocationSearchResult) => {
    setCurrentLocation(loc);
    refreshWeather();
  };

  // Handle Search Submissions
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsSearching(true);
    const data = await searchLocations(query);
    setResults(data);
    setIsSearching(false);
  };

  // Handle Browser GPS Geolocation
  const handleGeolocation = async () => {
    try {
      setLocLoading(true);
      const coords = await getCurrentUserLocation();
      const loc: LocationSearchResult = {
        name: coords.name,
        latitude: coords.latitude,
        longitude: coords.longitude,
      };
      setCurrentLocation(loc);
      refreshWeather();
    } catch (err: any) {
      alert(err.message || 'Geolocation error');
    } finally {
      setLocLoading(false);
    }
  };

  // Toggle station in multi-comparison set
  const toggleCompareStation = (stationId: string) => {
    setComparedStationIds(prev => {
      if (prev.includes(stationId)) {
        return prev.filter(id => id !== stationId);
      } else {
        return [...prev, stationId];
      }
    });
  };

  // Weather Condition Icon Renderer
  const renderWeatherIcon = (condition: WeatherConditionType = 'sunny') => {
    switch (condition) {
      case 'rainy':
        return <CloudRain className="w-5 h-5 text-sky-400" />;
      case 'stormy':
        return <CloudLightning className="w-5 h-5 text-purple-400" />;
      case 'cloudy':
        return <Cloud className="w-5 h-5 text-slate-300" />;
      case 'foggy':
        return <CloudFog className="w-5 h-5 text-teal-300" />;
      case 'snowy':
        return <Snowflake className="w-5 h-5 text-blue-200" />;
      case 'sunny':
      default:
        return <Sun className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Sci-Fi Executive Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
              <Compass className="w-8 h-8 text-cyan-400 animate-spin-slow" />
              Geospatial Environmental Intelligence Centre
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 font-bold flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
              Leaflet · OpenStreetMap Multi-Channel Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Real geographical coordinate mapping, continuous atmospheric gradients, spatial microclimate differentials, and physical ESP32 station health telemetry.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Comparison Drawer Trigger */}
          <button
            onClick={() => setIsCompareModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 shadow-lg shadow-purple-500/10 transition-all cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-purple-400" />
            <span>Compare Stations ({comparedStationIds.length})</span>
          </button>

          {/* GPS Geolocation */}
          <button
            onClick={handleGeolocation}
            disabled={locLoading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer font-black"
          >
            <LocateFixed className={`w-4 h-4 ${locLoading ? 'animate-spin' : ''}`} />
            <span>GPS Geolocation</span>
          </button>
        </div>
      </div>

      {/* ── Regional Overview KPI Bar (Priority 4 / Feature 8) ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* KPI 1: Total Locations */}
        <div className="glass-card rounded-2xl p-4 border-cyan-500/20 space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Total Stations</span>
          <div className="text-2xl font-black text-white">{regionalOverview.totalLocations}</div>
          <span className="text-[10px] text-cyan-400 font-mono block">Pune Metropolitan Area</span>
        </div>

        {/* KPI 2: Active Physical Stations */}
        <div className="glass-card rounded-2xl p-4 border-emerald-500/20 space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Hardware Stations</span>
          <div className="text-2xl font-black text-emerald-400">{regionalOverview.activePhysicalStations}</div>
          <span className="text-[10px] text-emerald-400 font-mono block">ESP32 Core Online</span>
        </div>

        {/* KPI 3: Regional Average Temp */}
        <div className="glass-card rounded-2xl p-4 border-amber-500/20 space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Regional Avg Temp</span>
          <div className="text-2xl font-black text-amber-400">{regionalOverview.averageTemperature}°C</div>
          <span className="text-[10px] text-slate-400 font-mono block">Across 9 Grid Nodes</span>
        </div>

        {/* KPI 4: Highest Temp Node */}
        <div className="glass-card rounded-2xl p-4 border-rose-500/20 space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Warmest Node</span>
          <div className="text-xl font-black text-rose-400 truncate">
            {regionalOverview.highestTempStation.temp}°C
          </div>
          <span className="text-[10px] text-slate-400 truncate block">
            {regionalOverview.highestTempStation.name}
          </span>
        </div>

        {/* KPI 5: Lowest Temp Node */}
        <div className="glass-card rounded-2xl p-4 border-blue-500/20 space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Coolest Node</span>
          <div className="text-xl font-black text-blue-400 truncate">
            {regionalOverview.lowestTempStation.temp}°C
          </div>
          <span className="text-[10px] text-slate-400 truncate block">
            {regionalOverview.lowestTempStation.name}
          </span>
        </div>

        {/* KPI 6: Rainfall Outlook */}
        <div className="glass-card rounded-2xl p-4 border-sky-500/20 space-y-1">
          <span className="text-[10px] font-bold uppercase text-slate-400">Rainfall Outlook</span>
          <div className="text-xl font-black text-sky-400 truncate">
            {regionalOverview.maxRainProbability}% Peak
          </div>
          <span className="text-[10px] text-slate-400 truncate block">
            {regionalOverview.rainfallOutlook}
          </span>
        </div>
      </div>

      {/* ── Main Geospatial Command Grid (Map on Left + Right Station Info Panel) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Interactive Leaflet Map (Occupies 70% width) */}
        <div className="lg:col-span-8 flex flex-col justify-between">
          <StationMapViewer
            stations={stations}
            selectedLocation={currentLocation}
            onSelectStation={handleSelectStation}
            activeLayer={activeWeatherLayer}
            setActiveLayer={setActiveWeatherLayer}
            comparedStationIds={comparedStationIds}
            onToggleCompare={toggleCompareStation}
            savedLocations={savedLocations}
            onToggleFavourite={toggleSaveLocation}
            historicalReadings={historicalReadings}
            onScrubHistory={setScrubbedReading}
          />
        </div>

        {/* Right Column: Modern Station Intelligence & Telemetry Panel (Priority 3) */}
        <div className="lg:col-span-4">
          <StationInfoPanel
            station={activeStationMetric}
            referenceLocation={currentLocation}
            isFavourite={savedLocations.some(s => s.name.toLowerCase() === activeStationMetric?.name.toLowerCase())}
            onToggleFavourite={toggleSaveLocation}
            isCompared={activeStationMetric ? comparedStationIds.includes(activeStationMetric.stationId) : false}
            onToggleCompare={toggleCompareStation}
            scrubbedHistoryReading={scrubbedReading}
          />
        </div>
      </div>

      {/* ── Search Bar Overlay (Priority 4) ── */}
      <div className="glass-card rounded-2xl p-4">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any global or regional city name (e.g. Pune, Wakad, Mumbai, Zurich, Tokyo)..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl text-sm bg-slate-900/70 border border-white/10 text-white placeholder:text-slate-400 outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="px-6 py-3 rounded-2xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer font-black"
          >
            {isSearching ? 'Locating...' : 'Locate Station'}
          </button>
        </form>

        {/* Search Results Dropdown Cards if query was executed */}
        {results.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Search Results ({results.length} Matches)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {results.map((loc, idx) => (
                <div
                  key={`${loc.name}-${idx}`}
                  onClick={() => handleSelectStation(loc)}
                  className="p-3.5 rounded-2xl bg-slate-900/50 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/40 transition-all cursor-pointer flex justify-between items-center"
                >
                  <div>
                    <strong className="text-white text-sm block">{loc.name}</strong>
                    <span className="text-xs text-slate-400">{loc.admin1 || loc.country}</span>
                    <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                      {loc.latitude.toFixed(2)}°N, {loc.longitude.toFixed(2)}°E
                    </span>
                  </div>
                  <button className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 font-bold text-xs">
                    Select
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Two Column: ESP32 Health + Microclimate Intelligence (Features 5 & 6) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ESP32 Hardware Station Health */}
        <ESP32StationHealthCard
          device={selectedDevice}
          latestReading={latestReading}
          deviceStatus={deviceStatus}
        />

        {/* Microclimate Intelligence */}
        <MicroclimateIntelligenceCard
          latestReading={latestReading}
          weather={weather}
          selectedStationName={currentLocation.name}
        />
      </div>

      {/* ── Enhanced Regional Station Cards Grid (Feature 7) ── */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-cyan-400" />
              Regional Microclimate Monitoring Stations (Pune & PCMC District)
            </h3>
            <p className="text-xs text-slate-400">
              Click any station card to center the Leaflet map, inspect live parameters, or add to the comparison matrix.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
            {stations.length} Active Stations
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stations.map((station) => {
            const isSelected = currentLocation.name.toLowerCase() === station.name.toLowerCase();
            const isFav = savedLocations.some(s => s.name.toLowerCase() === station.name.toLowerCase());
            const isCompared = comparedStationIds.includes(station.stationId);

            // Geodetic Distance from target
            const distance = calculateHaversineDistance(
              currentLocation.latitude,
              currentLocation.longitude,
              station.latitude,
              station.longitude
            );

            return (
              <div
                key={station.stationId}
                onClick={() => handleSelectStation({
                  id: station.stationId,
                  name: station.name,
                  latitude: station.latitude,
                  longitude: station.longitude,
                  admin1: station.admin1
                })}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelected
                    ? 'bg-gradient-to-br from-cyan-500/20 to-blue-600/10 border-cyan-500/50 shadow-xl shadow-cyan-500/15'
                    : 'bg-slate-900/40 hover:bg-slate-850/60 border-white/5 hover:border-cyan-500/30'
                }`}
              >
                {/* Station Card Header */}
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {renderWeatherIcon(station.condition)}
                      <strong className="text-sm font-bold text-white">{station.name}</strong>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Compare Checkbox / Toggle */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompareStation(station.stationId);
                        }}
                        className={`text-[10px] px-2 py-0.5 rounded-lg font-bold border transition-all ${
                          isCompared
                            ? 'bg-purple-600 text-white border-purple-400'
                            : 'bg-white/5 hover:bg-white/10 text-slate-400 border-white/10'
                        }`}
                        title="Add to station comparison"
                      >
                        {isCompared ? 'Comparing' : '+ Compare'}
                      </button>

                      {/* Favourite Star */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSaveLocation({
                            id: station.stationId,
                            name: station.name,
                            latitude: station.latitude,
                            longitude: station.longitude,
                            admin1: station.admin1
                          });
                        }}
                        className={`p-1 rounded-lg transition-colors ${
                          isFav ? 'text-amber-400' : 'text-slate-500 hover:text-amber-400'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 mt-1">
                    <span>{station.admin1}</span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {station.latitude.toFixed(4)}°N, {station.longitude.toFixed(4)}°E
                    </span>
                  </div>

                  {distance > 0 && (
                    <div className="text-[10px] text-cyan-400/80 font-mono mt-0.5 flex items-center gap-1">
                      <Ruler className="w-3 h-3" /> {distance} km from {currentLocation.name}
                    </div>
                  )}
                </div>

                {/* Metrics Bar */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-950/50 border border-white/5 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Temp</span>
                    <strong className="text-cyan-400 font-bold">{station.temperature}°C</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Humidity</span>
                    <strong className="text-emerald-400 font-bold">{station.humidity}%</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Rain</span>
                    <strong className="text-sky-400 font-bold">{station.rainProbability}%</strong>
                  </div>
                </div>

                {/* Footer Status */}
                <div className="flex items-center justify-between text-xs pt-1 border-t border-white/5">
                  <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isSelected ? 'text-cyan-400' : 'text-slate-500'
                  }`}>
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />}
                    {isSelected ? 'Target Active' : 'Activate Station'}
                  </span>

                  <span className={`text-[10px] font-bold ${
                    station.isPhysical ? 'text-emerald-400' : 'text-slate-400'
                  }`}>
                    {station.isPhysical ? 'ESP32 Ground Station' : 'Grid Model'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Multi-Station Comparison Modal (Feature 4) ── */}
      <StationComparisonModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        stations={stations}
        comparedIds={comparedStationIds}
        onRemoveStation={(id) => setComparedStationIds(prev => prev.filter(i => i !== id))}
        onClearAll={() => setComparedStationIds([])}
      />
    </div>
  );
};
