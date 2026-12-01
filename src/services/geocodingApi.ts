import { LocationSearchResult } from '../types';

export const PUNE_REGIONAL_LOCATIONS: LocationSearchResult[] = [
  { id: 'loc-pune', name: 'Pune', latitude: 18.5204, longitude: 73.8567, admin1: 'Maharashtra', country: 'India', is_favourite: true },
  { id: 'loc-charholi', name: 'Charholi Budruk', latitude: 18.6300, longitude: 73.9100, admin1: 'Pune', country: 'India' },
  { id: 'loc-talegaon', name: 'Talegaon Dabhade', latitude: 18.7342, longitude: 73.6749, admin1: 'Pune', country: 'India' },
  { id: 'loc-pimpri', name: 'Pimpri', latitude: 18.6298, longitude: 73.7997, admin1: 'PCMC, Pune', country: 'India' },
  { id: 'loc-chinchwad', name: 'Chinchwad', latitude: 18.6279, longitude: 73.7831, admin1: 'PCMC, Pune', country: 'India' },
  { id: 'loc-wakad', name: 'Wakad', latitude: 18.5987, longitude: 73.7656, admin1: 'Pimpri-Chinchwad', country: 'India' },
  { id: 'loc-hinjewadi', name: 'Hinjewadi Tech Zone', latitude: 18.5913, longitude: 73.7389, admin1: 'Pune IT Park', country: 'India' },
  { id: 'loc-bhosari', name: 'Bhosari MIDC', latitude: 18.6256, longitude: 73.8436, admin1: 'PCMC, Pune', country: 'India' },
  { id: 'loc-alandi', name: 'Alandi Devachi', latitude: 18.6775, longitude: 73.8964, admin1: 'Pune District', country: 'India' },
];

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  if (!query || query.trim().length < 2) {
    return PUNE_REGIONAL_LOCATIONS;
  }

  const trimmed = query.trim().toLowerCase();
  // Check local regional presets first
  const localMatches = PUNE_REGIONAL_LOCATIONS.filter(l =>
    l.name.toLowerCase().includes(trimmed) || (l.admin1 && l.admin1.toLowerCase().includes(trimmed))
  );

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=10&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) {
      return localMatches.length > 0 ? localMatches : [];
    }
    const data = await res.json();
    if (!data.results || !Array.isArray(data.results)) {
      return localMatches;
    }

    const apiResults: LocationSearchResult[] = data.results.map((item: any) => ({
      id: item.id,
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country,
      admin1: item.admin1 || item.country,
    }));

    // Merge and deduplicate by name + country
    const combined = [...localMatches];
    for (const r of apiResults) {
      if (!combined.some(c => Math.abs(c.latitude - r.latitude) < 0.05 && Math.abs(c.longitude - r.longitude) < 0.05)) {
        combined.push(r);
      }
    }
    return combined;
  } catch (err) {
    console.warn('Geocoding search failed, returning local presets:', err);
    return localMatches;
  }
}

export function getCurrentUserLocation(): Promise<{ latitude: number; longitude: number; name: string }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          name: 'Current Location',
        });
      },
      (error) => {
        reject(error);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  });
}
