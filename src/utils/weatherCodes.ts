import { WeatherConditionType } from '../types';

export interface WeatherCodeInfo {
  description: string;
  condition: WeatherConditionType;
  iconName: string;
}

export const getWeatherCodeInfo = (code: number, isDay: boolean = true): WeatherCodeInfo => {
  switch (code) {
    case 0:
      return {
        description: isDay ? 'Sunny & Clear Sky' : 'Clear Night Sky',
        condition: 'sunny',
        iconName: isDay ? 'Sun' : 'Moon',
      };
    case 1:
      return {
        description: isDay ? 'Mainly Sunny' : 'Mainly Clear Night',
        condition: 'sunny',
        iconName: isDay ? 'SunMedium' : 'Moon',
      };
    case 2:
      return {
        description: 'Partly Cloudy',
        condition: 'cloudy',
        iconName: 'CloudSun',
      };
    case 3:
      return {
        description: 'Overcast & Cloudy',
        condition: 'cloudy',
        iconName: 'Cloud',
      };
    case 45:
    case 48:
      return {
        description: 'Fog & Mist Atmospheric Haze',
        condition: 'foggy',
        iconName: 'CloudFog',
      };
    case 51:
    case 53:
    case 55:
      return {
        description: 'Passing Drizzle',
        condition: 'rainy',
        iconName: 'CloudDrizzle',
      };
    case 56:
    case 57:
      return {
        description: 'Freezing Drizzle',
        condition: 'snowy',
        iconName: 'CloudSnow',
      };
    case 61:
      return {
        description: 'Slight Rain',
        condition: 'rainy',
        iconName: 'CloudRain',
      };
    case 63:
      return {
        description: 'Moderate Rain Precipitation',
        condition: 'rainy',
        iconName: 'CloudRain',
      };
    case 65:
      return {
        description: 'Heavy Downpour',
        condition: 'rainy',
        iconName: 'CloudRainWind',
      };
    case 66:
    case 67:
      return {
        description: 'Freezing Rain Sleet',
        condition: 'snowy',
        iconName: 'CloudSnow',
      };
    case 71:
    case 73:
    case 75:
    case 77:
      return {
        description: 'Snow Flurries',
        condition: 'snowy',
        iconName: 'Snowflake',
      };
    case 80:
    case 81:
    case 82:
      return {
        description: 'Rain Showers',
        condition: 'rainy',
        iconName: 'CloudDrizzle',
      };
    case 85:
    case 86:
      return {
        description: 'Snow Showers',
        condition: 'snowy',
        iconName: 'CloudSnow',
      };
    case 95:
      return {
        description: 'Thunderstorm with Lightning',
        condition: 'stormy',
        iconName: 'CloudLightning',
      };
    case 96:
    case 99:
      return {
        description: 'Severe Thunderstorm & Hail',
        condition: 'stormy',
        iconName: 'Zap',
      };
    default:
      return {
        description: 'Fair Atmospheric Condition',
        condition: 'sunny',
        iconName: 'Sun',
      };
  }
};
