import { WeatherData, CurrentWeather, HourlyWeather, DailyWeather } from '../types';
import { getWeatherCodeInfo } from '../utils/weatherCodes';

export async function fetchLiveWeatherData(
  latitude: number,
  longitude: number,
  locationName: string = 'Local Weather Station'
): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,surface_pressure,cloud_cover,wind_speed_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Open-Meteo API returned HTTP status ${response.status}`);
  }

  const data = await response.json();

  const isDay = data.current?.is_day === 1;
  const weatherCode = data.current?.weather_code ?? 0;
  const codeInfo = getWeatherCodeInfo(weatherCode, isDay);

  const current: CurrentWeather = {
    temperature: Math.round((data.current?.temperature_2m ?? 24) * 10) / 10,
    apparentTemperature: Math.round((data.current?.apparent_temperature ?? 24) * 10) / 10,
    relativeHumidity: Math.round(data.current?.relative_humidity_2m ?? 50),
    surfacePressure: Math.round(data.current?.surface_pressure ?? 1013),
    precipitation: data.current?.precipitation ?? 0,
    rainProbability: data.hourly?.precipitation_probability?.[0] ?? 0,
    windSpeed: Math.round((data.current?.wind_speed_10m ?? 0) * 10) / 10,
    windDirection: Math.round(data.current?.wind_direction_10m ?? 0),
    windGusts: Math.round((data.current?.wind_gusts_10m ?? 0) * 10) / 10,
    uvIndex: Math.round((data.current?.uv_index ?? 0) * 10) / 10,
    cloudCover: Math.round(data.current?.cloud_cover ?? 0),
    weatherCode,
    weatherDescription: codeInfo.description,
    condition: codeInfo.condition,
    sunrise: data.daily?.sunrise?.[0] || '06:00',
    sunset: data.daily?.sunset?.[0] || '18:30',
    isDay,
  };

  const hourly: HourlyWeather[] = [];
  const hourlyCount = Math.min(24, data.hourly?.time?.length || 0);
  for (let i = 0; i < hourlyCount; i++) {
    hourly.push({
      time: data.hourly.time[i],
      temperature: Math.round(data.hourly.temperature_2m[i] * 10) / 10,
      apparentTemperature: Math.round(data.hourly.apparent_temperature[i] * 10) / 10,
      precipitationProbability: data.hourly.precipitation_probability[i] || 0,
      precipitation: data.hourly.precipitation[i] || 0,
      weatherCode: data.hourly.weather_code[i] || 0,
      windSpeed: Math.round(data.hourly.wind_speed_10m[i] * 10) / 10,
      uvIndex: data.hourly.uv_index[i] || 0,
      relativeHumidity: data.hourly.relative_humidity_2m[i] || 50,
    });
  }

  const daily: DailyWeather[] = [];
  const dailyCount = Math.min(7, data.daily?.time?.length || 0);
  for (let i = 0; i < dailyCount; i++) {
    daily.push({
      date: data.daily.time[i],
      temperatureMax: Math.round(data.daily.temperature_2m_max[i] * 10) / 10,
      temperatureMin: Math.round(data.daily.temperature_2m_min[i] * 10) / 10,
      apparentTemperatureMax: Math.round(data.daily.apparent_temperature_max[i] * 10) / 10,
      precipitationSum: Math.round(data.daily.precipitation_sum[i] * 10) / 10,
      precipitationProbabilityMax: data.daily.precipitation_probability_max[i] || 0,
      weatherCode: data.daily.weather_code[i] || 0,
      windSpeedMax: Math.round(data.daily.wind_speed_10m_max[i] * 10) / 10,
      uvIndexMax: Math.round((data.daily.uv_index_max[i] || 0) * 10) / 10,
      sunrise: data.daily.sunrise[i] || '',
      sunset: data.daily.sunset[i] || '',
    });
  }

  return {
    current,
    hourly,
    daily,
    location: {
      name: locationName,
      latitude,
      longitude,
    },
    lastUpdated: new Date().toISOString(),
  };
}
