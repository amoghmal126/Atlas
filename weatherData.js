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
    biome: 'Temperate Broadleaf Forest',
    floraSpecies: 'Yoshino Cherry, White Oak, Tulip Poplar',
    canopyBaseline: 72,
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    region: 'Europe',
    lat: 51.5074,
    lon: -0.1278,
    timezone: 'Europe/London',
    biome: 'Oceanic Maritime Woodland',
    floraSpecies: 'London Plane, English Oak, Silver Birch',
    canopyBaseline: 76,
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    region: 'Europe',
    lat: 48.8566,
    lon: 2.3522,
    timezone: 'Europe/Paris',
    biome: 'Temperate Parkland & Mixed Deciduous',
    floraSpecies: 'Horse Chestnut, Linden, European Beech',
    canopyBaseline: 70,
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    region: 'East Asia',
    lat: 35.6762,
    lon: 139.6503,
    timezone: 'Asia/Tokyo',
    biome: 'Humid Subtropical Evergreen',
    floraSpecies: 'Ginkgo, Japanese Maple, Somei-Yoshino',
    canopyBaseline: 74,
  },
  {
    id: 'beijing',
    name: 'Beijing',
    country: 'China',
    region: 'East Asia',
    lat: 39.9042,
    lon: 116.4074,
    timezone: 'Asia/Shanghai',
    biome: 'Monsoon-Influenced Deciduous Steppe',
    floraSpecies: 'Chinese Scholar Tree, Oriental Arborvitae, Pine',
    canopyBaseline: 56,
  },
  {
    id: 'new-delhi',
    name: 'New Delhi',
    country: 'India',
    region: 'South Asia',
    lat: 28.6139,
    lon: 77.2090,
    timezone: 'Asia/Kolkata',
    biome: 'Semi-Arid Tropical Dry Forest',
    floraSpecies: 'Neem, Banyan, Amaltas, Peepal',
    canopyBaseline: 54,
  },
  {
    id: 'berlin',
    name: 'Berlin',
    country: 'Germany',
    region: 'Europe',
    lat: 52.5200,
    lon: 13.4050,
    timezone: 'Europe/Berlin',
    biome: 'Central European Mixed Forest',
    floraSpecies: 'Scots Pine, Small-Leaved Lime, European Oak',
    canopyBaseline: 78,
  },
  {
    id: 'canberra',
    name: 'Canberra',
    country: 'Australia',
    region: 'Oceania',
    lat: -35.2809,
    lon: 149.1300,
    timezone: 'Australia/Sydney',
    biome: 'Temperate Eucalyptus Woodland',
    floraSpecies: 'Blakely’s Red Gum, Silver Wattle, Yellow Box',
    canopyBaseline: 73,
  },
  {
    id: 'brasilia',
    name: 'Brasília',
    country: 'Brazil',
    region: 'South America',
    lat: -15.7975,
    lon: -47.8919,
    timezone: 'America/Sao_Paulo',
    biome: 'Neotropical Cerrado Savanna',
    floraSpecies: 'Yellow Ipê, Buriti Palm, Pequi Tree',
    canopyBaseline: 82,
  },
  {
    id: 'cairo',
    name: 'Cairo',
    country: 'Egypt',
    region: 'Africa',
    lat: 30.0444,
    lon: 31.2357,
    timezone: 'Africa/Cairo',
    biome: 'Arid Nile River Oasis',
    floraSpecies: 'Date Palm, Nile Acacia, Bougainvillea',
    canopyBaseline: 34,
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

const AQI_FIELDS = [
  'us_aqi',
  'european_aqi',
  'pm2_5',
  'pm10',
  'nitrogen_dioxide',
  'ozone',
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

function buildAqiUrl(cities) {
  const params = new URLSearchParams({
    latitude: cities.map((c) => c.lat).join(','),
    longitude: cities.map((c) => c.lon).join(','),
    current: AQI_FIELDS,
    timezone: 'auto',
  });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
}

function normalizeAqiPayload(raw) {
  const c = raw?.current;
  if (!c) {
    return {
      usAqi: 42,
      euAqi: 30,
      pm25: 10,
      pm10: 18,
      no2: 14,
      ozone: 48,
      isLive: false,
    };
  }
  return {
    usAqi: Math.round(c.us_aqi ?? 40),
    euAqi: Math.round(c.european_aqi ?? 30),
    pm25: Number((c.pm2_5 ?? 0).toFixed(1)),
    pm10: Number((c.pm10 ?? 0).toFixed(1)),
    no2: Number((c.nitrogen_dioxide ?? 0).toFixed(1)),
    ozone: Number((c.ozone ?? 0).toFixed(1)),
    isLive: true,
  };
}

export function computeFloraProfile(city, current, daily, aqi) {
  const today = daily?.[0];
  const temp = current?.tempC ?? 18;
  const humidity = current?.humidity ?? 50;
  const precipToday = today?.precipSumMm ?? 0;
  const cloud = current?.cloudCover ?? 40;
  const usAqi = aqi?.usAqi ?? 50;

  // Thermal growth comfort (ideal 14–27°C)
  const tempPenalty = temp < 4 ? (4 - temp) * 3.2 : temp > 31 ? (temp - 31) * 3.0 : Math.abs(temp - 21) * 0.9;
  const thermalScore = Math.max(15, Math.min(100, Math.round(96 - tempPenalty)));

  // Moisture & hydration score from humidity + recent/expected rain
  const moistureScore = Math.max(
    18,
    Math.min(100, Math.round(humidity * 0.72 + Math.min(precipToday * 6, 26) + (city.canopyBaseline - 50) * 0.3))
  );

  // Photosynthetic sunlight score
  const uv = today?.uvIndexMax ?? 5;
  const sunlightScore = Math.max(25, Math.min(100, Math.round(52 + Math.min(uv, 9) * 5.2 - cloud * 0.22)));

  // Clean air benefit for leaf stomata
  const airHealthScore = Math.max(15, Math.min(100, Math.round(108 - usAqi * 0.48)));

  // Overall composite vitality (0-100)
  const vitality = Math.max(
    15,
    Math.min(
      98,
      Math.round(
        city.canopyBaseline * 0.36 +
          moistureScore * 0.26 +
          thermalScore * 0.2 +
          airHealthScore * 0.18
      )
    )
  );

  let label = 'Thriving Lush';
  if (vitality < 40) label = 'Arid / Stressed';
  else if (vitality < 58) label = 'Moderate Growth';
  else if (vitality < 76) label = 'Healthy Canopy';

  return {
    vitality,
    label,
    moistureScore,
    sunlightScore,
    airHealthScore,
    thermalScore,
    biome: city.biome,
    species: city.floraSpecies,
  };
}

function normalizeCityPayload(city, raw, aqiRaw = null) {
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

  const currentNorm = {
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
  };

  const aqi = normalizeAqiPayload(aqiRaw);
  const flora = computeFloraProfile(city, currentNorm, forecast10Days, aqi);

  return {
    city,
    timezone: raw.timezone || city.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds ?? 0,
    current: currentNorm,
    hourly: next24Hours,
    daily: forecast10Days,
    aqi,
    flora,
  };
}

/**
 * Fetches live weather, 10-day forecasts & live Air Quality for all 10 major world capitals
 * in parallel batched API calls (with automatic per-city fallback if needed).
 */
export async function fetchAllCapitalsWeather() {
  const weatherPromise = fetch(buildUrl(CAPITAL_CITIES), { cache: 'no-store' });
  const aqiPromise = fetch(buildAqiUrl(CAPITAL_CITIES), { cache: 'no-store' }).catch(() => null);

  const [weatherRes, aqiRes] = await Promise.all([weatherPromise, aqiPromise]);

  if (!weatherRes.ok) {
    throw new Error(`Open-Meteo returned HTTP ${weatherRes.status}`);
  }

  const json = await weatherRes.json();
  const list = Array.isArray(json) ? json : [json];

  let aqiList = [];
  if (aqiRes && aqiRes.ok) {
    try {
      const aqiJson = await aqiRes.json();
      aqiList = Array.isArray(aqiJson) ? aqiJson : [aqiJson];
    } catch {
      aqiList = [];
    }
  }

  if (list.length !== CAPITAL_CITIES.length) {
    const individual = await Promise.all(
      CAPITAL_CITIES.map(async (city, idx) => {
        const r = await fetch(buildUrl([city]), { cache: 'no-store' });
        if (!r.ok) throw new Error(`Failed loading ${city.name}`);
        const d = await r.json();
        return normalizeCityPayload(city, d, aqiList[idx] ?? null);
      })
    );
    return individual;
  }

  return CAPITAL_CITIES.map((city, idx) => normalizeCityPayload(city, list[idx], aqiList[idx] ?? null));
}

export function aqiCategory(usAqi) {
  if (usAqi <= 50) return { label: 'Good', color: '#22c55e', hex: 0x22c55e, level: 0 };
  if (usAqi <= 100) return { label: 'Moderate', color: '#eab308', hex: 0xeab308, level: 1 };
  if (usAqi <= 150) return { label: 'Sensitive', color: '#f97316', hex: 0xf97316, level: 2 };
  if (usAqi <= 200) return { label: 'Unhealthy', color: '#ef4444', hex: 0xef4444, level: 3 };
  if (usAqi <= 300) return { label: 'Very Unhealthy', color: '#dc2626', hex: 0xdc2626, level: 4 };
  return { label: 'Hazardous', color: '#991b1b', hex: 0x991b1b, level: 5 };
}

export function windStormAlert(current, daily) {
  const code = current?.weatherCode ?? 0;
  const speed = current?.windSpeedKmh ?? 0;
  const gusts = current?.windGustsKmh ?? 0;
  const todayMaxWind = daily?.[0]?.windMaxKmh ?? 0;

  if ([95, 96, 99].includes(code)) {
    return {
      level: 'warning',
      label: 'Thunderstorm Warning',
      detail: 'Active convective storm cell detected; lightning & sudden squalls likely.',
      color: '#ef4444',
    };
  }
  if (code === 82 || gusts >= 55 || speed >= 42) {
    return {
      level: 'warning',
      label: 'Severe Gust / Squall Alert',
      detail: 'Strong gusts exceeding safety threshold across exposed corridors.',
      color: '#f97316',
    };
  }
  if (gusts >= 38 || speed >= 26 || todayMaxWind >= 35) {
    return {
      level: 'advisory',
      label: 'High Wind Advisory',
      detail: 'Brisk surface flow with intermittent elevated gusts expected today.',
      color: '#f59e0b',
    };
  }
  if (speed >= 15) {
    return {
      level: 'breezy',
      label: 'Breezy Conditions',
      detail: 'Steady airflow; no severe convective storm threats.',
      color: '#38bdf8',
    };
  }
  return {
    level: 'calm',
    label: 'Calm — No Warnings',
    detail: 'Light winds and stable boundary layer with no active storm alerts.',
    color: '#22c55e',
  };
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
