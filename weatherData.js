/**
 * 10 Major World Capital Cities with coordinates, region, and IANA timezone.
 */
export const CAPITAL_CITIES = [
  {
    id: 'washington-dc',
    name: 'Washington, D.C.',
    country: 'United States',
    region: 'North America',
    lat: 38.9072,
    lon: -77.0369,
    timezone: 'America/New_York',
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    region: 'Europe',
    lat: 51.5074,
    lon: -0.1278,
    timezone: 'Europe/London',
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    region: 'Europe',
    lat: 48.8566,
    lon: 2.3522,
    timezone: 'Europe/Paris',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    region: 'East Asia',
    lat: 35.6762,
    lon: 139.6503,
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'beijing',
    name: 'Beijing',
    country: 'China',
    region: 'East Asia',
    lat: 39.9042,
    lon: 116.4074,
    timezone: 'Asia/Shanghai',
  },
  {
    id: 'new-delhi',
    name: 'New Delhi',
    country: 'India',
    region: 'South Asia',
    lat: 28.6139,
    lon: 77.2090,
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'berlin',
    name: 'Berlin',
    country: 'Germany',
    region: 'Europe',
    lat: 52.5200,
    lon: 13.4050,
    timezone: 'Europe/Berlin',
  },
  {
    id: 'canberra',
    name: 'Canberra',
    country: 'Australia',
    region: 'Oceania',
    lat: -35.2809,
    lon: 149.1300,
    timezone: 'Australia/Sydney',
  },
  {
    id: 'brasilia',
    name: 'Brasília',
    country: 'Brazil',
    region: 'South America',
    lat: -15.7975,
    lon: -47.8919,
    timezone: 'America/Sao_Paulo',
  },
  {
    id: 'cairo',
    name: 'Cairo',
    country: 'Egypt',
    region: 'Africa',
    lat: 30.0444,
    lon: 31.2357,
    timezone: 'Africa/Cairo',
  },
];

/**
 * WMO Weather interpretation codes (WW).
 */
const WMO_TABLE = {
  0: { label: 'Clear Sky', icon: 'clear', theme: 'clear', effect: 'clear' },
  1: { label: 'Mainly Clear', icon: 'partly-cloudy', theme: 'clear', effect: 'clear' },
  2: { label: 'Partly Cloudy', icon: 'partly-cloudy', theme: 'cloudy', effect: 'clouds' },
  3: { label: 'Overcast', icon: 'cloudy', theme: 'cloudy', effect: 'clouds' },
  45: { label: 'Fog', icon: 'fog', theme: 'fog', effect: 'fog' },
  48: { label: 'Rime Fog', icon: 'fog', theme: 'fog', effect: 'fog' },
  51: { label: 'Light Drizzle', icon: 'drizzle', theme: 'rain', effect: 'rain' },
  53: { label: 'Moderate Drizzle', icon: 'drizzle', theme: 'rain', effect: 'rain' },
  55: { label: 'Dense Drizzle', icon: 'drizzle', theme: 'rain', effect: 'rain' },
  56: { label: 'Freezing Drizzle', icon: 'freezing-rain', theme: 'snow', effect: 'rain' },
  57: { label: 'Dense Freezing Drizzle', icon: 'freezing-rain', theme: 'snow', effect: 'rain' },
  61: { label: 'Light Rain', icon: 'rain', theme: 'rain', effect: 'rain' },
  63: { label: 'Moderate Rain', icon: 'rain', theme: 'rain', effect: 'rain' },
  65: { label: 'Heavy Rain', icon: 'rain', theme: 'rain', effect: 'rain' },
  66: { label: 'Light Freezing Rain', icon: 'freezing-rain', theme: 'snow', effect: 'rain' },
  67: { label: 'Heavy Freezing Rain', icon: 'freezing-rain', theme: 'snow', effect: 'rain' },
  71: { label: 'Light Snow', icon: 'snow', theme: 'snow', effect: 'snow' },
  73: { label: 'Moderate Snow', icon: 'snow', theme: 'snow', effect: 'snow' },
  75: { label: 'Heavy Snow', icon: 'snow', theme: 'snow', effect: 'snow' },
  77: { label: 'Snow Grains', icon: 'snow', theme: 'snow', effect: 'snow' },
  80: { label: 'Light Showers', icon: 'showers', theme: 'rain', effect: 'rain' },
  81: { label: 'Moderate Showers', icon: 'showers', theme: 'rain', effect: 'rain' },
  82: { label: 'Violent Showers', icon: 'showers', theme: 'storm', effect: 'rain' },
  85: { label: 'Light Snow Showers', icon: 'snow', theme: 'snow', effect: 'snow' },
  86: { label: 'Heavy Snow Showers', icon: 'snow', theme: 'snow', effect: 'snow' },
  95: { label: 'Thunderstorm', icon: 'thunderstorm', theme: 'storm', effect: 'storm' },
  96: { label: 'Thunderstorm & Hail', icon: 'thunderstorm', theme: 'storm', effect: 'storm' },
  99: { label: 'Severe Thunderstorm', icon: 'thunderstorm', theme: 'storm', effect: 'storm' },
};

export function describeWeatherCode(code, isDay = true) {
  const entry = WMO_TABLE[code] ?? {
    label: 'Variable Weather',
    icon: 'partly-cloudy',
    theme: 'cloudy',
    effect: 'clouds',
  };

  let theme = entry.theme;
  if (theme === 'clear') theme = isDay ? 'clear-day' : 'clear-night';
  if (theme === 'cloudy') theme = isDay ? 'cloudy-day' : 'cloudy-night';

  const effect = entry.effect === 'clear' ? (isDay ? 'sun' : 'stars') : entry.effect;

  return {
    label: entry.label,
    icon: entry.icon,
    theme,
    effect,
  };
}

const CURRENT_FIELDS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'is_day',
  'precipitation',
  'rain',
  'weather_code',
  'cloud_cover',
  'pressure_msl',
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
].join(',');

const HOURLY_FIELDS = [
  'temperature_2m',
  'precipitation_probability',
  'weather_code',
  'is_day',
].join(',');

const DAILY_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'apparent_temperature_min',
  'sunrise',
  'sunset',
  'uv_index_max',
  'precipitation_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
  'wind_direction_10m_dominant',
].join(',');

function buildUrl(cities) {
  const params = new URLSearchParams({
    latitude: cities.map((c) => c.lat).join(','),
    longitude: cities.map((c) => c.lon).join(','),
    current: CURRENT_FIELDS,
    hourly: HOURLY_FIELDS,
    daily: DAILY_FIELDS,
    forecast_days: '10',
    timezone: 'auto',
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

function normalizeCityPayload(city, raw) {
  const current = raw.current;
  const hourly = raw.hourly;
  const daily = raw.daily;

  // Build next 24 hours slice starting from current local hour
  const currentHourKey = `${current.time.slice(0, 13)}:00`;
  let startIdx = hourly.time.indexOf(currentHourKey);
  if (startIdx < 0) startIdx = 0;

  const next24Hours = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, hourly.time.length); i += 1) {
    next24Hours.push({
      time: hourly.time[i],
      hourLabel: i === startIdx ? 'Now' : hourly.time[i].slice(11, 16),
      tempC: hourly.temperature_2m[i],
      precipProb: hourly.precipitation_probability[i] ?? 0,
      weatherCode: hourly.weather_code[i],
      isDay: Boolean(hourly.is_day[i]),
      isNow: i === startIdx,
    });
  }

  // Build 10-day forecast array
  const forecast10Days = daily.time.map((dateStr, idx) => ({
    date: dateStr,
    weatherCode: daily.weather_code[idx],
    tempMaxC: daily.temperature_2m_max[idx],
    tempMinC: daily.temperature_2m_min[idx],
    feelsMaxC: daily.apparent_temperature_max[idx],
    feelsMinC: daily.apparent_temperature_min[idx],
    sunrise: daily.sunrise[idx],
    sunset: daily.sunset[idx],
    uvIndexMax: daily.uv_index_max[idx] ?? 0,
    precipSumMm: daily.precipitation_sum[idx] ?? 0,
    precipProbMax: daily.precipitation_probability_max[idx] ?? 0,
    windMaxKmh: daily.wind_speed_10m_max[idx] ?? 0,
    windDirDeg: daily.wind_direction_10m_dominant[idx] ?? 0,
  }));

  return {
    city,
    timezone: raw.timezone || city.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds ?? 0,
    current: {
      time: current.time,
      tempC: current.temperature_2m,
      feelsLikeC: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      isDay: Boolean(current.is_day),
      precipitationMm: current.precipitation ?? 0,
      rainMm: current.rain ?? 0,
      weatherCode: current.weather_code,
      cloudCover: current.cloud_cover ?? 0,
      pressureHpa: current.pressure_msl ?? 1013,
      windSpeedKmh: current.wind_speed_10m ?? 0,
      windDirectionDeg: current.wind_direction_10m ?? 0,
      windGustsKmh: current.wind_gusts_10m ?? 0,
    },
    hourly: next24Hours,
    daily: forecast10Days,
  };
}

/**
 * Fetches live weather & 10-day forecasts for all 10 major world capitals in one batched API call
 * (with automatic per-city fallback if needed).
 */
export async function fetchAllCapitalsWeather() {
  const url = buildUrl(CAPITAL_CITIES);
  const res = await fetch(url, { cache: 'no-store' });

  if (!res.ok) {
    throw new Error(`Open-Meteo returned HTTP ${res.status}`);
  }

  const json = await res.json();
  const list = Array.isArray(json) ? json : [json];

  if (list.length !== CAPITAL_CITIES.length) {
    // Fallback to parallel individual calls if batch count ever mismatches
    const individual = await Promise.all(
      CAPITAL_CITIES.map(async (city) => {
        const r = await fetch(buildUrl([city]), { cache: 'no-store' });
        if (!r.ok) throw new Error(`Failed loading ${city.name}`);
        const d = await r.json();
        return normalizeCityPayload(city, d);
      })
    );
    return individual;
  }

  return CAPITAL_CITIES.map((city, idx) => normalizeCityPayload(city, list[idx]));
}

/* Formatting & Meteorological Helpers */

export function formatTemp(tempC, unit = 'C', includeUnit = false) {
  if (tempC == null || Number.isNaN(tempC)) return '--°';
  const val = unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
  const rounded = Math.round(val);
  return includeUnit ? `${rounded}°${unit}` : `${rounded}°`;
}

export function formatWind(kmh, unit = 'C') {
  if (kmh == null || Number.isNaN(kmh)) return '--';
  if (unit === 'F') {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function compassDirection(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function uvCategory(uv) {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very High';
  return 'Extreme';
}

export function humidityComfort(rh) {
  if (rh < 30) return 'Dry air';
  if (rh < 60) return 'Comfortable';
  if (rh < 75) return 'Slightly humid';
  return 'Humid';
}

export function pressureNote(hpa) {
  if (hpa >= 1022) return 'High pressure';
  if (hpa <= 1004) return 'Low pressure';
  return 'Normal sea-level';
}

export function formatCityClock(timezone, options = {}) {
  const now = new Date();
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    ...(options.seconds ? { second: '2-digit' } : {}),
    ...(options.date ? { weekday: 'short', month: 'short', day: 'numeric' } : {}),
    hour12: false,
  }).format(now);
}

export function formatForecastDay(dateStr, index) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const cal = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dt);

  if (index === 0) return { day: 'Today', cal };
  if (index === 1) return { day: 'Tomorrow', cal };

  const day = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(dt);
  return { day, cal };
}

export function formatShortWeekday(dateStr, index) {
  if (index === 0) return 'Today';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(dt);
}
