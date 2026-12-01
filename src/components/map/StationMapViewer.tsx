import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  Layers, 
  Maximize2, 
  Minimize2, 
  RotateCcw, 
  Crosshair, 
  Radio, 
  Sparkles, 
  Thermometer, 
  Droplets, 
  Gauge, 
  Wind, 
  CloudRain, 
  Sun, 
  Sliders, 
  Eye, 
  Star, 
  Clock, 
  Compass, 
  Ruler, 
  Play, 
  Pause,
  AlertTriangle
} from 'lucide-react';
import { 
  StationWeatherMetric, 
  WeatherLayerType, 
  getLayerColor, 
  calculateHaversineDistance 
} from '../../services/geospatialService';
import { LocationSearchResult, SensorReading } from '../../types';

interface StationMapViewerProps {
  stations: StationWeatherMetric[];
  selectedLocation: LocationSearchResult;
  onSelectStation: (loc: LocationSearchResult) => void;
  activeLayer: WeatherLayerType;
  setActiveLayer: (layer: WeatherLayerType) => void;
  comparedStationIds: string[];
  onToggleCompare: (stationId: string) => void;
  savedLocations: LocationSearchResult[];
  onToggleFavourite: (loc: LocationSearchResult) => void;
  historicalReadings: SensorReading[];
  onScrubHistory: (reading: SensorReading | null) => void;
}

export const StationMapViewer: React.FC<StationMapViewerProps> = ({
  stations,
  selectedLocation,
  onSelectStation,
  activeLayer,
  setActiveLayer,
  comparedStationIds,
  onToggleCompare,
  savedLocations,
  onToggleFavourite,
  historicalReadings,
  onScrubHistory
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const weatherLayerRef = useRef<L.LayerGroup | null>(null);
  const windVectorsLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Map Controls State
  // Priority 1: NO BROKEN CARTO TILES. Use OpenStreetMap Standard, Dark-filtered OSM, or Esri Satellite.
  const [baseMapStyle, setBaseMapStyle] = useState<'osm-standard' | 'osm-dark' | 'satellite'>('osm-standard');
  const [layerOpacity, setLayerOpacity] = useState<number>(0.65);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [filterFavouritesOnly, setFilterFavouritesOnly] = useState<boolean>(false);
  const [highlightedTempRange, setHighlightedTempRange] = useState<string | null>(null);

  // Historical Time Scrubber State
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const [scrubberIndex, setScrubberIndex] = useState<number>(historicalReadings.length - 1);
  const [isPlayingHistory, setIsPlayingHistory] = useState<boolean>(false);

  // Center of Pune & PCMC Metropolitan Region
  const defaultCenter: [number, number] = [18.615, 73.815];

  // 1. Initialize Leaflet Map (Priority 1: Clean OSM tiles without watermarks)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 11,
        zoomControl: false,
        attributionControl: false,
        minZoom: 8,
        maxZoom: 18,
      });

      // Add zoom control at bottom-right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Clean OpenStreetMap Attribution
      L.control.attribution({ position: 'bottomleft', prefix: false })
        .addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" class="text-sky-400">OpenStreetMap</a> contributors · AtmosAI Geospatial Intelligence')
        .addTo(map);

      mapInstanceRef.current = map;
      weatherLayerRef.current = L.layerGroup().addTo(map);
      windVectorsLayerRef.current = L.layerGroup().addTo(map);
      markersLayerRef.current = L.layerGroup().addTo(map);
    }

    const map = mapInstanceRef.current;

    // Remove old tile layer
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    // Set new Tile Layer (100% Free OpenStreetMap & Esri Satellite, zero API key watermarks!)
    let tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    let subdomains = 'abc';
    let tileClassName = 'osm-tiles-standard';

    if (baseMapStyle === 'osm-dark') {
      tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      subdomains = 'abc';
      tileClassName = 'osm-tiles-dark';
    } else if (baseMapStyle === 'satellite') {
      tileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      subdomains = 'abc';
      tileClassName = 'osm-tiles-satellite';
    }

    const newTileLayer = L.tileLayer(tileUrl, {
      subdomains,
      maxZoom: 19,
      className: tileClassName,
    }).addTo(map);

    tileLayerRef.current = newTileLayer;

    setTimeout(() => {
      map.invalidateSize();
    }, 250);
  }, [baseMapStyle]);

  // Handle Fullscreen Toggle
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
    setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 300);
  };

  // 2. Render Smooth Atmospheric Gradients & Weather Layers (Priority 2)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !weatherLayerRef.current || !windVectorsLayerRef.current) return;

    weatherLayerRef.current.clearLayers();
    windVectorsLayerRef.current.clearLayers();

    // Filter stations if favourite filter is on
    const displayStations = filterFavouritesOnly
      ? stations.filter(s => savedLocations.some(f => f.name.toLowerCase() === s.name.toLowerCase()))
      : stations;

    displayStations.forEach((station) => {
      // Determine metric value based on active layer
      let metricValue = station.temperature;
      if (activeLayer === 'precipitation') metricValue = station.precipitation;
      else if (activeLayer === 'wind') metricValue = station.windSpeed;
      else if (activeLayer === 'humidity') metricValue = station.humidity;
      else if (activeLayer === 'pressure') metricValue = station.pressure;
      else if (activeLayer === 'uv') metricValue = station.uvIndex;

      const layerStyle = getLayerColor(activeLayer, metricValue);

      // Skip if temp range filter is active and station doesn't match
      if (highlightedTempRange && activeLayer === 'temperature') {
        const matches = 
          (highlightedTempRange === 'red' && metricValue >= 32) ||
          (highlightedTempRange === 'orange' && metricValue >= 29 && metricValue < 32) ||
          (highlightedTempRange === 'green' && metricValue >= 25 && metricValue < 29) ||
          (highlightedTempRange === 'cyan' && metricValue >= 20 && metricValue < 25) ||
          (highlightedTempRange === 'blue' && metricValue < 20);
        if (!matches) return;
      }

      // Priority 2: Multi-tier concentric radial gradient halos
      // Generates continuous, smooth thermal diffusion blending with nearby stations
      const baseRadius = 5000; // 5 km diffusion field
      const tiers = [
        { rFrac: 0.25, opacityMult: 0.8 },
        { rFrac: 0.50, opacityMult: 0.5 },
        { rFrac: 0.75, opacityMult: 0.3 },
        { rFrac: 1.00, opacityMult: 0.12 },
      ];

      tiers.forEach((tier) => {
        const smoothCircle = L.circle([station.latitude, station.longitude], {
          radius: baseRadius * tier.rFrac,
          color: 'transparent',
          fillColor: layerStyle.color,
          fillOpacity: Math.min(0.9, layerStyle.fillOpacity * tier.opacityMult * (layerOpacity / 0.65)),
          stroke: false,
          interactive: false,
        });
        smoothCircle.addTo(weatherLayerRef.current!);
      });

      // Priority 4: Wind Vector Arrows (When Wind Layer is active or on all layers)
      if (activeLayer === 'wind') {
        const windAngle = station.windDirection; // Meteorological direction (degrees)
        const windSpeed = station.windSpeed;
        
        // Arrow SVG DivIcon oriented in wind vector angle
        const arrowHtml = `
          <div style="transform: rotate(${windAngle}deg); width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; pointer-events: none;">
            <svg viewBox="0 0 24 24" width="22" height="22" stroke="${layerStyle.color}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 3px rgba(0,0,0,0.8));">
              <line x1="12" y1="19" x2="12" y2="5"></line>
              <polyline points="5 12 12 5 19 12"></polyline>
            </svg>
          </div>
        `;

        const windIcon = L.divIcon({
          html: arrowHtml,
          className: 'wind-vector-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        L.marker([station.latitude, station.longitude], { icon: windIcon, interactive: false })
          .addTo(windVectorsLayerRef.current!);
      }
    });
  }, [stations, activeLayer, layerOpacity, filterFavouritesOnly, savedLocations, highlightedTempRange]);

  // 3. Render Dynamic Station Markers & Clustering (Priority 4)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    const displayStations = filterFavouritesOnly
      ? stations.filter(s => savedLocations.some(f => f.name.toLowerCase() === s.name.toLowerCase()))
      : stations;

    displayStations.forEach((station) => {
      const isSelected = selectedLocation.name.toLowerCase() === station.name.toLowerCase();
      const isCompared = comparedStationIds.includes(station.stationId);
      const isFav = savedLocations.some(f => f.name.toLowerCase() === station.name.toLowerCase());

      // Geodetic Distance from target
      const distance = calculateHaversineDistance(
        selectedLocation.latitude,
        selectedLocation.longitude,
        station.latitude,
        station.longitude
      );

      // Station Marker HTML with animated pulse, temperature badge, and hardware indicator
      const markerHtml = `
        <div class="relative flex items-center justify-center cursor-pointer group" style="width: 36px; height: 36px;">
          ${isSelected ? `
            <span class="absolute w-11 h-11 rounded-full bg-cyan-400 opacity-60 animate-ping pointer-events-none"></span>
            <div class="absolute w-9 h-9 rounded-full border border-cyan-400/80 animate-spin-slow pointer-events-none"></div>
          ` : ''}

          <div class="w-6 h-6 rounded-full flex items-center justify-center transition-all ${
            isSelected
              ? 'bg-cyan-400 ring-4 ring-cyan-400/50 shadow-xl shadow-cyan-400/70 scale-125'
              : station.isPhysical
              ? 'bg-emerald-400 ring-2 ring-emerald-400/60 shadow-lg shadow-emerald-400/40 hover:scale-115'
              : 'bg-slate-900 border-2 border-cyan-400 hover:scale-115 shadow-lg'
          }">
            <div class="w-2.5 h-2.5 rounded-full ${isSelected ? 'bg-slate-950' : 'bg-white'}"></div>
          </div>

          <!-- Dynamic Temperature Badge -->
          <div class="absolute top-7 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl text-[10px] font-bold whitespace-nowrap backdrop-blur-md border transition-all ${
            isSelected
              ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-black shadow-xl shadow-cyan-500/50 scale-105'
              : 'bg-slate-950/90 text-slate-200 border-white/20 group-hover:scale-105 group-hover:border-cyan-400'
          }">
            <span>${station.name}</span>
            <span class="ml-1 ${isSelected ? 'text-slate-950 font-black' : 'text-cyan-400 font-extrabold'}">${station.temperature}°C</span>
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'atmos-station-marker',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -18],
      });

      const marker = L.marker([station.latitude, station.longitude], { icon: customIcon });

      // Rich Station Tooltip on Hover
      marker.bindTooltip(`
        <div class="font-sans text-xs p-1">
          <strong class="text-white block">${station.name}</strong>
          <span class="text-cyan-400 font-bold">${station.temperature}°C</span> · <span class="text-emerald-400">${station.humidity}% RH</span>
          ${distance > 0 ? `<span class="text-slate-400 block text-[10px]">${distance} km away</span>` : ''}
        </div>
      `, {
        className: 'atmos-map-tooltip',
        direction: 'top',
        offset: [0, -20],
      });

      // Rich Interactive Popup Card
      const popupHtml = `
        <div class="p-4 text-xs font-sans min-w-[260px] space-y-3">
          <div class="flex items-center justify-between pb-2 border-b border-white/10">
            <div>
              <strong class="text-sm font-bold text-white block">${station.name}</strong>
              <span class="text-[10px] text-slate-400 font-mono">${station.latitude.toFixed(4)}°N, ${station.longitude.toFixed(4)}°E</span>
            </div>
            <span class="text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
              station.isPhysical
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
            }">
              ${station.isPhysical ? 'ESP32 Physical' : 'Open-Meteo Grid'}
            </span>
          </div>

          <!-- Weather Quick Grid -->
          <div class="grid grid-cols-3 gap-2 text-center text-[10px]">
            <div class="bg-slate-900/70 p-2 rounded-xl border border-white/5">
              <span class="text-slate-400 block">Temp</span>
              <strong class="text-cyan-400 text-xs">${station.temperature}°C</strong>
            </div>
            <div class="bg-slate-900/70 p-2 rounded-xl border border-white/5">
              <span class="text-slate-400 block">Humidity</span>
              <strong class="text-emerald-400 text-xs">${station.humidity}%</strong>
            </div>
            <div class="bg-slate-900/70 p-2 rounded-xl border border-white/5">
              <span class="text-slate-400 block">Pressure</span>
              <strong class="text-purple-400 text-xs">${station.pressure}</strong>
            </div>
          </div>

          <div class="flex items-center justify-between text-[11px] text-slate-300 px-1 font-mono">
            <span>Wind: <strong>${station.windSpeed} km/h</strong></span>
            <span>Rain: <strong>${station.rainProbability}%</strong></span>
            <span>UV: <strong>${station.uvIndex}</strong></span>
          </div>

          <!-- Action Buttons -->
          <div class="pt-2 flex items-center gap-2">
            <button 
              id="pop-select-${station.stationId}" 
              class="flex-1 py-1.5 px-3 rounded-xl font-bold text-center text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all cursor-pointer shadow-md shadow-cyan-500/30"
            >
              ${isSelected ? 'Active Target' : 'Select Target'}
            </button>
            <button 
              id="pop-compare-${station.stationId}" 
              class="py-1.5 px-3 rounded-xl font-bold text-center text-xs border transition-all cursor-pointer ${
                isCompared 
                  ? 'bg-purple-600/30 text-purple-300 border-purple-500/50' 
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-white/10'
              }"
            >
              ${isCompared ? 'Comparing' : '+ Compare'}
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, {
        className: 'atmos-map-popup',
        closeButton: true,
      });

      marker.on('click', () => {
        onSelectStation({
          id: station.stationId,
          name: station.name,
          latitude: station.latitude,
          longitude: station.longitude,
          admin1: station.admin1,
        });

        marker.openPopup();

        setTimeout(() => {
          const selBtn = document.getElementById(`pop-select-${station.stationId}`);
          if (selBtn) {
            selBtn.onclick = () => {
              onSelectStation({
                id: station.stationId,
                name: station.name,
                latitude: station.latitude,
                longitude: station.longitude,
                admin1: station.admin1,
              });
              map.closePopup();
            };
          }

          const compBtn = document.getElementById(`pop-compare-${station.stationId}`);
          if (compBtn) {
            compBtn.onclick = () => {
              onToggleCompare(station.stationId);
              marker.closePopup();
            };
          }
        }, 120);
      });

      marker.addTo(markersLayerRef.current!);
    });
  }, [stations, selectedLocation, comparedStationIds, filterFavouritesOnly, savedLocations, onSelectStation, onToggleCompare]);

  // Smooth camera fly-to when selected location changes
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedLocation) return;
    mapInstanceRef.current.flyTo(
      [selectedLocation.latitude, selectedLocation.longitude],
      12.5,
      { animate: true, duration: 1.2 }
    );
  }, [selectedLocation]);

  // Historical Scrubber scrubbing handler
  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10);
    setScrubberIndex(idx);
    setIsScrubbing(true);

    if (historicalReadings.length > 0 && idx >= 0 && idx < historicalReadings.length) {
      onScrubHistory(historicalReadings[idx]);
    }
  };

  const handleResetScrubber = () => {
    setIsScrubbing(false);
    setScrubberIndex(historicalReadings.length - 1);
    onScrubHistory(null);
  };

  return (
    <div className={`relative w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-slate-950 transition-all ${
      isFullscreen ? 'fixed inset-0 z-[500] w-screen h-screen rounded-none' : 'h-[500px] sm:h-[580px]'
    }`}>
      {/* ── Top Floating Command Bar ── */}
      <div className="absolute top-4 left-4 right-4 z-[400] flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
        {/* Left: Active Station Info Badge */}
        <div className="flex items-center gap-2 pointer-events-auto bg-slate-950/90 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/15 text-xs text-slate-200 font-mono shadow-2xl">
          <Crosshair className="w-4 h-4 text-cyan-400 animate-spin-slow" />
          <span>
            {selectedLocation.name} ({selectedLocation.latitude.toFixed(4)}°N, {selectedLocation.longitude.toFixed(4)}°E)
          </span>
        </div>

        {/* Right: Map Style, Fullscreen, and View Controls */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-slate-950/90 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 shadow-2xl text-xs">
          {/* Base Map Switcher (Priority 1: Clean OpenStreetMap, NO CARTO API WATERMARKS) */}
          <button
            onClick={() => setBaseMapStyle('osm-standard')}
            className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
              baseMapStyle === 'osm-standard' ? 'bg-cyan-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
            title="Real OpenStreetMap roads, rivers, labels and topology"
          >
            OSM Standard
          </button>
          <button
            onClick={() => setBaseMapStyle('osm-dark')}
            className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
              baseMapStyle === 'osm-dark' ? 'bg-cyan-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
            title="OpenStreetMap with atmospheric dark styling"
          >
            OSM Dark
          </button>
          <button
            onClick={() => setBaseMapStyle('satellite')}
            className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
              baseMapStyle === 'satellite' ? 'bg-cyan-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
            title="Esri ArcGIS World Satellite Imagery"
          >
            Satellite
          </button>

          <div className="w-px h-4 bg-white/10 mx-1" />

          {/* Favourites Only Filter */}
          <button
            onClick={() => setFilterFavouritesOnly(!filterFavouritesOnly)}
            className={`p-1.5 rounded-xl transition-all ${
              filterFavouritesOnly
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-amber-400 hover:bg-white/10'
            }`}
            title={filterFavouritesOnly ? 'Showing Favourites Only' : 'Filter Favourites'}
          >
            <Star className={`w-3.5 h-3.5 ${filterFavouritesOnly ? 'fill-slate-950' : ''}`} />
          </button>

          {/* Reset Camera View */}
          <button
            onClick={() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.flyTo(defaultCenter, 11, { animate: true, duration: 1.0 });
              }
            }}
            title="Reset to Regional Center"
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map Mode'}
            className="p-1.5 rounded-xl text-slate-400 hover:text-cyan-400 hover:bg-white/10 transition-all"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* ── Second Row: Atmospheric Layers & Opacity Slider (Priority 2) ── */}
      <div className="absolute top-16 left-4 z-[400] pointer-events-auto flex flex-wrap items-center gap-1.5 bg-slate-950/90 backdrop-blur-md p-1.5 rounded-2xl border border-white/15 shadow-2xl">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 flex items-center gap-1">
          <Layers className="w-3 h-3 text-cyan-400" /> Layers:
        </span>
        {[
          { id: 'temperature', label: 'Temperature', icon: Thermometer, color: 'text-amber-400' },
          { id: 'precipitation', label: 'Precipitation', icon: CloudRain, color: 'text-sky-400' },
          { id: 'wind', label: 'Wind Vector', icon: Wind, color: 'text-teal-400' },
          { id: 'humidity', label: 'Humidity', icon: Droplets, color: 'text-blue-400' },
          { id: 'pressure', label: 'Isobar Pressure', icon: Gauge, color: 'text-purple-400' },
          { id: 'uv', label: 'UV Index', icon: Sun, color: 'text-yellow-400' },
        ].map((layer) => {
          const Icon = layer.icon;
          const isActive = activeLayer === layer.id;
          return (
            <button
              key={layer.id}
              onClick={() => setActiveLayer(layer.id as WeatherLayerType)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : layer.color}`} />
              <span>{layer.label}</span>
            </button>
          );
        })}

        {/* Opacity Slider Control */}
        <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-white/10 text-[10px] text-slate-400">
          <Sliders className="w-3 h-3 text-cyan-400" />
          <span>Opacity: {Math.round(layerOpacity * 100)}%</span>
          <input
            type="range"
            min="0.1"
            max="1.0"
            step="0.05"
            value={layerOpacity}
            onChange={(e) => setLayerOpacity(parseFloat(e.target.value))}
            className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>
      </div>

      {/* ── Leaflet DOM Map Element ── */}
      <div
        ref={mapContainerRef}
        className="w-full h-full z-10"
      />

      {/* ── Interactive Temperature Legend (Bottom Left - Priority 2) ── */}
      <div className="absolute bottom-6 left-4 z-[400] pointer-events-auto bg-slate-950/90 backdrop-blur-md p-3 rounded-2xl border border-white/15 text-xs shadow-2xl max-w-xs space-y-2">
        <div className="flex items-center justify-between pb-1 border-b border-white/10">
          <span className="font-bold text-white capitalize flex items-center gap-1.5 text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            {activeLayer} Scale & Halos
          </span>
          <span className="text-[10px] text-slate-400 font-mono">Radius: 5.0 km</span>
        </div>

        {activeLayer === 'temperature' && (
          <div className="space-y-1 text-[11px]">
            <button
              onClick={() => setHighlightedTempRange(highlightedTempRange === 'red' ? null : 'red')}
              className={`w-full flex items-center justify-between p-1 rounded-lg transition-colors ${
                highlightedTempRange === 'red' ? 'bg-rose-500/20 text-rose-300' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#EF4444]" /> Very Hot (&gt; 32°C)
              </span>
              <span className="text-[10px] font-mono text-rose-400">Red Tier</span>
            </button>

            <button
              onClick={() => setHighlightedTempRange(highlightedTempRange === 'orange' ? null : 'orange')}
              className={`w-full flex items-center justify-between p-1 rounded-lg transition-colors ${
                highlightedTempRange === 'orange' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#F59E0B]" /> Warm (29 - 32°C)
              </span>
              <span className="text-[10px] font-mono text-amber-400">Orange Tier</span>
            </button>

            <button
              onClick={() => setHighlightedTempRange(highlightedTempRange === 'green' ? null : 'green')}
              className={`w-full flex items-center justify-between p-1 rounded-lg transition-colors ${
                highlightedTempRange === 'green' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#10B981]" /> Nominal (25 - 28°C)
              </span>
              <span className="text-[10px] font-mono text-emerald-400">Green Tier</span>
            </button>

            <button
              onClick={() => setHighlightedTempRange(highlightedTempRange === 'cyan' ? null : 'cyan')}
              className={`w-full flex items-center justify-between p-1 rounded-lg transition-colors ${
                highlightedTempRange === 'cyan' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#06B6D4]" /> Mild (20 - 24°C)
              </span>
              <span className="text-[10px] font-mono text-cyan-400">Cyan Tier</span>
            </button>

            <button
              onClick={() => setHighlightedTempRange(highlightedTempRange === 'blue' ? null : 'blue')}
              className={`w-full flex items-center justify-between p-1 rounded-lg transition-colors ${
                highlightedTempRange === 'blue' ? 'bg-blue-500/20 text-blue-300' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#3B82F6]" /> Cool (&lt; 20°C)
              </span>
              <span className="text-[10px] font-mono text-blue-400">Blue Tier</span>
            </button>
          </div>
        )}

        {activeLayer !== 'temperature' && (
          <div className="text-[11px] text-slate-400 space-y-1">
            <p>Diffusion contours dynamically generated from {stations.length} regional telemetry stations.</p>
            <span className="text-[10px] text-cyan-400 block font-mono">Continuous atmospheric field</span>
          </div>
        )}
      </div>

      {/* ── Historical Time Slider Scrubber (Bottom Right / Center - Priority 4) ── */}
      {historicalReadings.length > 0 && (
        <div className="absolute bottom-6 right-4 z-[400] pointer-events-auto bg-slate-950/90 backdrop-blur-md p-3.5 rounded-2xl border border-white/15 text-xs shadow-2xl max-w-sm w-full space-y-2">
          <div className="flex items-center justify-between pb-1 border-b border-white/10">
            <span className="font-bold text-white flex items-center gap-1.5 text-[11px]">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              Historical Scrubber ({historicalReadings.length} Hours Telemetry)
            </span>
            {isScrubbing ? (
              <button
                onClick={handleResetScrubber}
                className="text-[10px] text-cyan-400 font-bold hover:underline"
              >
                Reset to Live
              </button>
            ) : (
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Live Telemetry
              </span>
            )}
          </div>

          <div className="space-y-1">
            <input
              type="range"
              min="0"
              max={historicalReadings.length - 1}
              value={scrubberIndex}
              onChange={handleScrubberChange}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-400"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>-48h Past</span>
              <span className="text-purple-300 font-bold">
                {isScrubbing && historicalReadings[scrubberIndex]
                  ? new Date(historicalReadings[scrubberIndex].recorded_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                  : 'Live Now'}
              </span>
              <span>Now (0h)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
