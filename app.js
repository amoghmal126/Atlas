import {
  CAPITAL_CITIES,
  compassDirection,
  describeWeatherCode,
  fetchAllCapitalsWeather,
  formatCityClock,
  formatForecastDay,
  formatShortWeekday,
  formatTemp,
  formatWind,
  humidityComfort,
  pressureNote,
  uvCategory,
} from './weatherData.js';
import { renderWeatherIcon } from './icons.js';
import { createWeatherGlobe } from './globe3d.js';

const AUTO_REFRESH_MS = 5 * 60 * 1000;
const MODE_STORAGE_KEY = 'atlas-weather-mode';

function getInitialMode() {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return 'dark';
}

const state = {
  weatherById: new Map(),
  selectedId: CAPITAL_CITIES[0].id,
  unit: 'C', // 'C' or 'F'
  mode: getInitialMode(), // 'dark' or 'light'
  view: 'detail', // 'detail' or 'compare'
  filterQuery: '',
  compareSort: 'default',
  expandedDays: new Set(),
  lastUpdated: null,
  isLoading: false,
};

let weatherGlobe = null;

/* DOM Elements */
const el = {
  liveDot: document.getElementById('live-dot'),
  lastUpdated: document.getElementById('last-updated'),
  viewDetailBtn: document.getElementById('view-detail-btn'),
  viewCompareBtn: document.getElementById('view-compare-btn'),
  unitCBtn: document.getElementById('unit-c-btn'),
  unitFBtn: document.getElementById('unit-f-btn'),
  modeLightBtn: document.getElementById('mode-light-btn'),
  modeDarkBtn: document.getElementById('mode-dark-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  errorRetryBtn: document.getElementById('error-retry-btn'),

  globeStage: document.getElementById('globe-stage'),
  globeTooltip: document.getElementById('globe-tooltip'),
  globeSpinBtn: document.getElementById('globe-spin-btn'),
  globeResetBtn: document.getElementById('globe-reset-btn'),
  globeZoomInBtn: document.getElementById('globe-zoom-in-btn'),
  globeZoomOutBtn: document.getElementById('globe-zoom-out-btn'),
  globeExpandBtn: document.getElementById('globe-expand-btn'),

  detailView: document.getElementById('detail-view'),
  compareView: document.getElementById('compare-view'),
  cityFilter: document.getElementById('city-filter'),
  capitalsList: document.getElementById('capitals-list'),

  heroRegion: document.getElementById('hero-region'),
  heroCycle: document.getElementById('hero-cycle'),
  heroCity: document.getElementById('hero-city'),
  heroCountry: document.getElementById('hero-country'),
  heroClock: document.getElementById('hero-clock'),
  heroIcon: document.getElementById('hero-icon'),
  heroTemp: document.getElementById('hero-temp'),
  heroCondition: document.getElementById('hero-condition'),
  heroMeta: document.getElementById('hero-meta'),
  heroSunrise: document.getElementById('hero-sunrise'),
  heroSunset: document.getElementById('hero-sunset'),
  daylightFill: document.getElementById('daylight-fill'),
  daylightSun: document.getElementById('daylight-sun'),
  daylightDuration: document.getElementById('daylight-duration'),

  metricHumidity: document.getElementById('metric-humidity'),
  metricHumiditySub: document.getElementById('metric-humidity-sub'),
  metricWind: document.getElementById('metric-wind'),
  metricWindArrow: document.getElementById('metric-wind-arrow'),
  metricWindSub: document.getElementById('metric-wind-sub'),
  metricPressure: document.getElementById('metric-pressure'),
  metricPressureSub: document.getElementById('metric-pressure-sub'),
  metricUv: document.getElementById('metric-uv'),
  metricUvSub: document.getElementById('metric-uv-sub'),
  metricClouds: document.getElementById('metric-clouds'),
  metricCloudsSub: document.getElementById('metric-clouds-sub'),
  metricPrecip: document.getElementById('metric-precip'),
  metricPrecipSub: document.getElementById('metric-precip-sub'),

  hourlyStrip: document.getElementById('hourly-strip'),
  forecastSubtitle: document.getElementById('forecast-subtitle'),
  trendChartWrap: document.getElementById('trend-chart-wrap'),
  forecastList: document.getElementById('forecast-list'),

  compareSort: document.getElementById('compare-sort'),
  compareGrid: document.getElementById('compare-grid'),
  canvas: document.getElementById('weather-canvas'),
};

/* ==========================================================================
   Ambient Weather Particle Canvas
   ========================================================================== */
const atmosphere = {
  ctx: el.canvas.getContext('2d'),
  mode: 'sun',
  particles: [],
  rafId: null,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
};

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  el.canvas.width = Math.floor(window.innerWidth * dpr);
  el.canvas.height = Math.floor(window.innerHeight * dpr);
  atmosphere.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedParticles();
}

function seedParticles() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const mode = atmosphere.mode;
  const list = [];

  if (mode === 'rain' || mode === 'storm') {
    const count = mode === 'storm' ? 95 : 65;
    for (let i = 0; i < count; i += 1) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 10 + Math.random() * 14,
        speed: 7 + Math.random() * 6,
        alpha: 0.14 + Math.random() * 0.24,
      });
    }
  } else if (mode === 'snow') {
    for (let i = 0; i < 60; i += 1) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.6,
        vy: 0.5 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.6,
        alpha: 0.28 + Math.random() * 0.45,
      });
    }
  } else if (mode === 'stars') {
    for (let i = 0; i < 70; i += 1) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * (h * 0.65),
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
      });
    }
  } else if (mode === 'clouds' || mode === 'fog') {
    for (let i = 0; i < 12; i += 1) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 90 + Math.random() * 140,
        vx: 0.12 + Math.random() * 0.22,
        alpha: mode === 'fog' ? 0.05 : 0.035,
      });
    }
  }
  atmosphere.particles = list;
}

function setAtmosphereMode(mode) {
  if (atmosphere.mode === mode && atmosphere.particles.length > 0) return;
  atmosphere.mode = mode;
  seedParticles();
}

function animateAtmosphere() {
  const ctx = atmosphere.ctx;
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.clearRect(0, 0, w, h);

  const mode = atmosphere.mode;
  const isLight = state.mode === 'light';
  for (const p of atmosphere.particles) {
    if (mode === 'rain' || mode === 'storm') {
      ctx.strokeStyle = isLight
        ? `rgba(37, 99, 235, ${p.alpha * 1.15})`
        : `rgba(186, 230, 253, ${p.alpha})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 2.2, p.y + p.len);
      ctx.stroke();
      p.y += p.speed;
      p.x -= 1.2;
      if (p.y > h) {
        p.y = -p.len;
        p.x = Math.random() * (w + 40);
      }
    } else if (mode === 'snow') {
      ctx.fillStyle = isLight
        ? `rgba(2, 132, 199, ${p.alpha * 0.55})`
        : `rgba(241, 245, 249, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      p.y += p.vy;
      p.x += p.vx + Math.sin(p.y * 0.02) * 0.25;
      if (p.y > h) {
        p.y = -5;
        p.x = Math.random() * w;
      }
    } else if (mode === 'stars') {
      p.phase += p.speed;
      const alpha = 0.2 + ((Math.sin(p.phase) + 1) / 2) * 0.65;
      ctx.fillStyle = isLight
        ? `rgba(79, 70, 229, ${alpha * 0.45})`
        : `rgba(224, 231, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'clouds' || mode === 'fog') {
      ctx.fillStyle = isLight
        ? `rgba(255, 255, 255, ${p.alpha * 4.5})`
        : `rgba(226, 232, 240, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      p.x += p.vx;
      if (p.x - p.r > w) p.x = -p.r;
    }
  }

  if (!atmosphere.reducedMotion) {
    atmosphere.rafId = requestAnimationFrame(animateAtmosphere);
  }
}

/* ==========================================================================
   Rendering: Sidebar Capitals List
   ========================================================================== */
function renderCapitalsList() {
  const query = state.filterQuery.trim().toLowerCase();
  const matching = CAPITAL_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(query) ||
      c.country.toLowerCase().includes(query) ||
      c.region.toLowerCase().includes(query)
  );

  if (matching.length === 0) {
    el.capitalsList.innerHTML = `<li style="padding:14px;color:var(--text-muted);font-size:0.84rem;text-align:center;">No matching capital city</li>`;
    return;
  }

  el.capitalsList.innerHTML = matching
    .map((city) => {
      const data = state.weatherById.get(city.id);
      const isSelected = city.id === state.selectedId;
      const timeStr = formatCityClock(data?.timezone || city.timezone);

      if (!data) {
        return `
          <li>
            <button type="button" class="capital-item ${isSelected ? 'is-selected' : ''}" data-city-id="${city.id}" role="option" aria-selected="${isSelected}">
              <div class="capital-item__info">
                <div class="capital-item__name">${city.name}</div>
                <div class="capital-item__country">${city.country} • <span class="capital-item__time" data-clock-tz="${city.timezone}">${timeStr}</span></div>
              </div>
              <div class="capital-item__weather">
                <div class="capital-item__temps">
                  <div class="capital-item__temp skeleton">--°</div>
                </div>
              </div>
            </button>
          </li>`;
      }

      const desc = describeWeatherCode(data.current.weatherCode, data.current.isDay);
      const today = data.daily[0];
      return `
        <li>
          <button type="button" class="capital-item ${isSelected ? 'is-selected' : ''}" data-city-id="${city.id}" role="option" aria-selected="${isSelected}">
            <div class="capital-item__info">
              <div class="capital-item__name-row">
                <span class="capital-item__name">${city.name}</span>
              </div>
              <div class="capital-item__country">
                <span>${city.country}</span>
                <span>•</span>
                <span class="capital-item__time" data-clock-tz="${data.timezone}">${timeStr}</span>
              </div>
            </div>
            <div class="capital-item__weather">
              <div class="capital-item__icon" aria-hidden="true">${renderWeatherIcon(desc.icon, data.current.isDay)}</div>
              <div class="capital-item__temps">
                <div class="capital-item__temp">${formatTemp(data.current.tempC, state.unit)}</div>
                <div class="capital-item__hl">${formatTemp(today.tempMaxC, state.unit)}/${formatTemp(today.tempMinC, state.unit)}</div>
              </div>
            </div>
          </button>
        </li>`;
    })
    .join('');
}

/* ==========================================================================
   Rendering: Active City Detail View
   ========================================================================== */
function computeDaylightProgress(sunriseStr, sunsetStr, currentTimeStr) {
  if (!sunriseStr || !sunsetStr || !currentTimeStr) {
    return { pct: 0, label: '—', active: false };
  }
  const toMinutes = (iso) => {
    const [hh, mm] = iso.slice(11, 16).split(':').map(Number);
    return hh * 60 + mm;
  };
  const rise = toMinutes(sunriseStr);
  const set = toMinutes(sunsetStr);
  const now = toMinutes(currentTimeStr);
  const total = Math.max(set - rise, 1);
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  const pct = Math.max(0, Math.min(100, ((now - rise) / total) * 100));
  const active = now >= rise && now <= set;
  return {
    pct,
    label: `${hrs}h ${mins}m daylight`,
    active,
  };
}

function renderActiveCity() {
  const data = state.weatherById.get(state.selectedId);
  if (!data) return;

  const { city, current, daily, hourly, timezone } = data;
  const today = daily[0];
  const desc = describeWeatherCode(current.weatherCode, current.isDay);

  // Update dynamic ambient theme, canvas & 3D globe
  document.body.dataset.theme = desc.theme;
  setAtmosphereMode(desc.effect);
  weatherGlobe?.setAtmosphere(desc.theme, desc.effect);

  // Hero section
  el.heroRegion.textContent = city.region;
  el.heroCycle.textContent = current.isDay ? 'Daytime' : 'Nighttime';
  el.heroCycle.classList.toggle('is-night', !current.isDay);

  el.heroCity.textContent = city.name;
  el.heroCountry.textContent = `${city.country} • ${city.lat.toFixed(2)}°${city.lat >= 0 ? 'N' : 'S'}, ${Math.abs(city.lon).toFixed(2)}°${city.lon >= 0 ? 'E' : 'W'}`;
  el.heroClock.textContent = `Local time: ${formatCityClock(timezone, { date: true, seconds: true })}`;

  el.heroIcon.innerHTML = renderWeatherIcon(desc.icon, current.isDay);
  el.heroTemp.textContent = formatTemp(current.tempC, state.unit);
  el.heroCondition.textContent = desc.label;
  el.heroMeta.textContent = `Feels like ${formatTemp(current.feelsLikeC, state.unit)} • H: ${formatTemp(today.tempMaxC, state.unit)} • L: ${formatTemp(today.tempMinC, state.unit)}`;

  // Daylight progress
  el.heroSunrise.textContent = today.sunrise ? today.sunrise.slice(11, 16) : '--:--';
  el.heroSunset.textContent = today.sunset ? today.sunset.slice(11, 16) : '--:--';
  const daylight = computeDaylightProgress(today.sunrise, today.sunset, current.time);
  el.daylightFill.style.width = `${daylight.pct}%`;
  el.daylightSun.style.left = `${daylight.pct}%`;
  el.daylightSun.style.opacity = daylight.active ? '1' : '0.35';
  el.daylightDuration.textContent = daylight.label;

  // Metrics Grid
  el.metricHumidity.textContent = `${Math.round(current.humidity)}%`;
  el.metricHumiditySub.textContent = humidityComfort(current.humidity);

  el.metricWind.textContent = formatWind(current.windSpeedKmh, state.unit);
  el.metricWindArrow.style.transform = `rotate(${current.windDirectionDeg}deg)`;
  el.metricWindSub.textContent = `${compassDirection(current.windDirectionDeg)} • Gusts ${formatWind(current.windGustsKmh, state.unit)}`;

  el.metricPressure.textContent = `${Math.round(current.pressureHpa)} hPa`;
  el.metricPressureSub.textContent = pressureNote(current.pressureHpa);

  const uv = today.uvIndexMax;
  el.metricUv.textContent = uv.toFixed(1);
  el.metricUvSub.textContent = `${uvCategory(uv)} peak today`;

  el.metricClouds.textContent = `${Math.round(current.cloudCover)}%`;
  el.metricCloudsSub.textContent =
    current.cloudCover < 20 ? 'Mostly clear sky' : current.cloudCover < 70 ? 'Scattered clouds' : 'Dense cloud deck';

  el.metricPrecip.textContent = `${current.precipitationMm.toFixed(1)} mm`;
  el.metricPrecipSub.textContent = `Today total: ${today.precipSumMm.toFixed(1)} mm (${today.precipProbMax}%)`;

  // Next 24 Hours Strip
  renderHourlyStrip(hourly);

  // 10-Day Forecast Chart & Expandable List
  el.forecastSubtitle.textContent = `${city.name} • 10-day highs, lows, precipitation & expandable daily details`;
  render10DayChart(daily);
  render10DayList(daily);
}

function renderHourlyStrip(hourly) {
  el.hourlyStrip.innerHTML = hourly
    .map((h) => {
      const desc = describeWeatherCode(h.weatherCode, h.isDay);
      const pop = h.precipProb >= 15 ? `💧 ${h.precipProb}%` : '';
      return `
        <div class="hour-pill ${h.isNow ? 'is-now' : ''}">
          <span class="hour-pill__time">${h.hourLabel}</span>
          <div class="hour-pill__icon" aria-hidden="true">${renderWeatherIcon(desc.icon, h.isDay)}</div>
          <span class="hour-pill__temp">${formatTemp(h.tempC, state.unit)}</span>
          <span class="hour-pill__pop">${pop}</span>
        </div>`;
    })
    .join('');
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function render10DayChart(daily) {
  const width = 760;
  const height = 175;
  const padX = 36;
  const padTop = 30;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const toDisplay = (c) => (state.unit === 'F' ? (c * 9) / 5 + 32 : c);
  const highs = daily.map((d) => toDisplay(d.tempMaxC));
  const lows = daily.map((d) => toDisplay(d.tempMinC));

  const minVal = Math.min(...lows) - 2;
  const maxVal = Math.max(...highs) + 2;
  const span = Math.max(maxVal - minVal, 4);

  const xAt = (i) => padX + (i / Math.max(daily.length - 1, 1)) * plotW;
  const yAt = (v) => padTop + (1 - (v - minVal) / span) * plotH;

  const highPts = highs.map((v, i) => ({ x: xAt(i), y: yAt(v), val: Math.round(v) }));
  const lowPts = lows.map((v, i) => ({ x: xAt(i), y: yAt(v), val: Math.round(v) }));

  const highPath = buildSmoothPath(highPts);
  const lowPath = buildSmoothPath(lowPts);

  // Shaded ribbon between high and low curves
  const lowRev = [...lowPts].reverse();
  let bandPath = `${highPath} L ${lowRev[0].x.toFixed(1)} ${lowRev[0].y.toFixed(1)}`;
  for (let i = 0; i < lowRev.length - 1; i += 1) {
    const p0 = lowRev[i];
    const p1 = lowRev[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    bandPath += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  bandPath += ' Z';

  const isLight = state.mode === 'light';
  const guideStroke = isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255,255,255,0.07)';
  const connectorStroke = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255,255,255,0.12)';
  const dotStroke = isLight ? '#ffffff' : '#0f172a';
  const highStroke = isLight ? '#ea580c' : '#fb923c';
  const lowStroke = isLight ? '#0284c7' : '#38bdf8';
  const highTextFill = isLight ? '#c2410c' : '#fed7aa';
  const lowTextFill = isLight ? '#0369a1' : '#bae6fd';
  const dayTextFill = isLight ? '#475569' : '#94a3b8';

  const guides = [0, 0.5, 1]
    .map((t) => {
      const y = (padTop + t * plotH).toFixed(1);
      return `<line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="${guideStroke}" stroke-dasharray="4 4"/>`;
    })
    .join('');

  const labelsAndDots = daily
    .map((d, i) => {
      const hp = highPts[i];
      const lp = lowPts[i];
      const dayLabel = formatShortWeekday(d.date, i);
      return `
        <g>
          <line x1="${hp.x.toFixed(1)}" y1="${hp.y.toFixed(1)}" x2="${lp.x.toFixed(1)}" y2="${lp.y.toFixed(1)}" stroke="${connectorStroke}" stroke-width="1"/>
          <circle cx="${hp.x.toFixed(1)}" cy="${hp.y.toFixed(1)}" r="4" fill="${highStroke}" stroke="${dotStroke}" stroke-width="1.6"/>
          <text x="${hp.x.toFixed(1)}" y="${(hp.y - 10).toFixed(1)}" text-anchor="middle" fill="${highTextFill}" font-size="11" font-weight="600" font-family="JetBrains Mono, monospace">${hp.val}°</text>
          <circle cx="${lp.x.toFixed(1)}" cy="${lp.y.toFixed(1)}" r="3.6" fill="${lowStroke}" stroke="${dotStroke}" stroke-width="1.6"/>
          <text x="${lp.x.toFixed(1)}" y="${(lp.y + 16).toFixed(1)}" text-anchor="middle" fill="${lowTextFill}" font-size="10.5" font-family="JetBrains Mono, monospace">${lp.val}°</text>
          <text x="${hp.x.toFixed(1)}" y="${height - 7}" text-anchor="middle" fill="${dayTextFill}" font-size="11" font-family="Inter, sans-serif">${dayLabel}</text>
        </g>`;
    })
    .join('');

  el.trendChartWrap.innerHTML = `
    <svg class="trend-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="10-day high and low temperature trend">
      <defs>
        <linearGradient id="tempBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${highStroke}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${lowStroke}" stop-opacity="0.08"/>
        </linearGradient>
      </defs>
      ${guides}
      <path d="${bandPath}" fill="url(#tempBand)"/>
      <path d="${highPath}" fill="none" stroke="${highStroke}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="${lowPath}" fill="none" stroke="${lowStroke}" stroke-width="2.4" stroke-linecap="round"/>
      ${labelsAndDots}
    </svg>`;
}

function render10DayList(daily) {
  const globalMin = Math.min(...daily.map((d) => d.tempMinC));
  const globalMax = Math.max(...daily.map((d) => d.tempMaxC));
  const span = Math.max(globalMax - globalMin, 1);

  el.forecastList.innerHTML = daily
    .map((day, idx) => {
      const { day: dayName, cal } = formatForecastDay(day.date, idx);
      const desc = describeWeatherCode(day.weatherCode, true);
      const leftPct = ((day.tempMinC - globalMin) / span) * 100;
      const widthPct = Math.max(((day.tempMaxC - day.tempMinC) / span) * 100, 6);
      const isExpanded = state.expandedDays.has(`${state.selectedId}:${day.date}`);
      const isDry = day.precipProbMax < 15 && day.precipSumMm < 0.2;

      return `
        <div class="forecast-day ${isExpanded ? 'is-expanded' : ''}" data-day-key="${day.date}">
          <button type="button" class="forecast-row" aria-expanded="${isExpanded}">
            <div class="forecast-row__date">
              <span class="forecast-row__day">${dayName}</span>
              <span class="forecast-row__cal">${cal}</span>
            </div>
            <div class="forecast-row__icon" aria-hidden="true">${renderWeatherIcon(desc.icon, true)}</div>
            <span class="forecast-row__desc">${desc.label}</span>
            <span class="forecast-row__pop ${isDry ? 'is-dry' : ''}">💧 ${day.precipProbMax}%</span>
            <div class="temp-range">
              <span class="temp-range__min">${formatTemp(day.tempMinC, state.unit)}</span>
              <div class="temp-range__track" aria-hidden="true">
                <div class="temp-range__bar" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;"></div>
              </div>
              <span class="temp-range__max">${formatTemp(day.tempMaxC, state.unit)}</span>
            </div>
            <svg class="forecast-row__chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 8l5 5 5-5"/>
            </svg>
          </button>

          <div class="forecast-details" ${isExpanded ? '' : 'hidden'}>
            <div class="forecast-detail-item">
              <span class="forecast-detail-item__label">Feels Like H / L</span>
              <span class="forecast-detail-item__val">${formatTemp(day.feelsMaxC, state.unit)} / ${formatTemp(day.feelsMinC, state.unit)}</span>
            </div>
            <div class="forecast-detail-item">
              <span class="forecast-detail-item__label">Precipitation</span>
              <span class="forecast-detail-item__val">${day.precipSumMm.toFixed(1)} mm (${day.precipProbMax}%)</span>
            </div>
            <div class="forecast-detail-item">
              <span class="forecast-detail-item__label">Max Wind</span>
              <span class="forecast-detail-item__val">${formatWind(day.windMaxKmh, state.unit)} ${compassDirection(day.windDirDeg)}</span>
            </div>
            <div class="forecast-detail-item">
              <span class="forecast-detail-item__label">UV Index Peak</span>
              <span class="forecast-detail-item__val">${day.uvIndexMax.toFixed(1)} (${uvCategory(day.uvIndexMax)})</span>
            </div>
            <div class="forecast-detail-item">
              <span class="forecast-detail-item__label">Sunrise / Sunset</span>
              <span class="forecast-detail-item__val">${day.sunrise?.slice(11, 16) || '--:--'} / ${day.sunset?.slice(11, 16) || '--:--'}</span>
            </div>
          </div>
        </div>`;
    })
    .join('');
}

/* ==========================================================================
   Rendering: Compare All 10 Capitals Grid
   ========================================================================== */
function renderMiniSparkline(daily) {
  const w = 220;
  const h = 38;
  const pad = 4;
  const highs = daily.map((d) => d.tempMaxC);
  const lows = daily.map((d) => d.tempMinC);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const span = Math.max(max - min, 2);

  const xAt = (i) => pad + (i / Math.max(daily.length - 1, 1)) * (w - pad * 2);
  const yAt = (v) => pad + (1 - (v - min) / span) * (h - pad * 2);

  const highPts = highs.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
  const lowPts = lows.map((v, i) => ({ x: xAt(i), y: yAt(v) }));

  return `
    <svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <path d="${buildSmoothPath(highPts)}" fill="none" stroke="#fb923c" stroke-width="2" stroke-linecap="round"/>
      <path d="${buildSmoothPath(lowPts)}" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>
    </svg>`;
}

function renderCompareGrid() {
  const items = CAPITAL_CITIES.map((c) => state.weatherById.get(c.id)).filter(Boolean);
  if (items.length === 0) return;

  const sorted = [...items];
  switch (state.compareSort) {
    case 'temp-desc':
      sorted.sort((a, b) => b.current.tempC - a.current.tempC);
      break;
    case 'temp-asc':
      sorted.sort((a, b) => a.current.tempC - b.current.tempC);
      break;
    case 'wind-desc':
      sorted.sort((a, b) => b.current.windSpeedKmh - a.current.windSpeedKmh);
      break;
    case 'humidity-desc':
      sorted.sort((a, b) => b.current.humidity - a.current.humidity);
      break;
    case 'name-asc':
      sorted.sort((a, b) => a.city.name.localeCompare(b.city.name));
      break;
    default:
      break;
  }

  el.compareGrid.innerHTML = sorted
    .map((data) => {
      const { city, current, daily, timezone } = data;
      const desc = describeWeatherCode(current.weatherCode, current.isDay);
      const min10 = Math.min(...daily.map((d) => d.tempMinC));
      const max10 = Math.max(...daily.map((d) => d.tempMaxC));

      return `
        <article class="card compare-card" data-open-city="${city.id}" tabindex="0" role="button" aria-label="View 10-day forecast for ${city.name}">
          <div class="compare-card__head">
            <div>
              <h3 class="compare-card__city">${city.name}</h3>
              <div class="compare-card__country">${city.country} • ${city.region}</div>
            </div>
            <span class="compare-card__time" data-clock-tz="${timezone}">${formatCityClock(timezone)}</span>
          </div>

          <div class="compare-card__main">
            <div>
              <div class="compare-card__temp">${formatTemp(current.tempC, state.unit)}</div>
              <div class="compare-card__cond">${desc.label}</div>
            </div>
            <div class="compare-card__icon" aria-hidden="true">${renderWeatherIcon(desc.icon, current.isDay)}</div>
          </div>

          <div class="compare-card__stats">
            <div class="compare-stat">
              <span class="compare-stat__label">Feels Like</span>
              <span class="compare-stat__val">${formatTemp(current.feelsLikeC, state.unit)}</span>
            </div>
            <div class="compare-stat">
              <span class="compare-stat__label">Wind</span>
              <span class="compare-stat__val">${formatWind(current.windSpeedKmh, state.unit)}</span>
            </div>
            <div class="compare-stat">
              <span class="compare-stat__label">Humidity</span>
              <span class="compare-stat__val">${Math.round(current.humidity)}%</span>
            </div>
          </div>

          <div class="compare-card__spark">
            <div class="compare-card__spark-head">
              <span>10-Day Range</span>
              <span>${formatTemp(min10, state.unit)} – ${formatTemp(max10, state.unit)}</span>
            </div>
            ${renderMiniSparkline(daily)}
          </div>
        </article>`;
    })
    .join('');
}

/* ==========================================================================
   Live Clock Updater (ticks every second)
   ========================================================================== */
function updateLiveClocks() {
  const active = state.weatherById.get(state.selectedId);
  if (active) {
    el.heroClock.textContent = `Local time: ${formatCityClock(active.timezone, { date: true, seconds: true })}`;
  }
  document.querySelectorAll('[data-clock-tz]').forEach((node) => {
    const tz = node.getAttribute('data-clock-tz');
    if (tz) node.textContent = formatCityClock(tz);
  });
}

/* ==========================================================================
   Data Fetching & Orchestration
   ========================================================================== */
function renderAll() {
  renderCapitalsList();
  renderActiveCity();
  renderCompareGrid();
}

function setStatus(mode, text) {
  el.liveDot.classList.remove('is-loading', 'is-error');
  if (mode === 'loading') el.liveDot.classList.add('is-loading');
  if (mode === 'error') el.liveDot.classList.add('is-error');
  el.lastUpdated.textContent = text;
}

async function loadLiveWeather() {
  if (state.isLoading) return;
  state.isLoading = true;
  el.refreshBtn.classList.add('is-spinning');
  setStatus('loading', 'Syncing live data…');

  try {
    const results = await fetchAllCapitalsWeather();
    state.weatherById.clear();
    for (const item of results) {
      state.weatherById.set(item.city.id, item);
    }

    state.lastUpdated = new Date();
    const stamp = state.lastUpdated.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setStatus('live', `Live • ${stamp}`);
    el.errorBanner.hidden = true;
    weatherGlobe?.updateWeatherData(state.weatherById);
    renderAll();
  } catch (err) {
    console.error('Weather fetch failed:', err);
    setStatus('error', 'Sync error');
    el.errorMessage.textContent = `Could not reach live weather feed (${err.message}). Check your internet connection and retry.`;
    el.errorBanner.hidden = false;
  } finally {
    state.isLoading = false;
    el.refreshBtn.classList.remove('is-spinning');
  }
}

/* ==========================================================================
   Event Listeners
   ========================================================================== */
function setView(view) {
  state.view = view;
  const isDetail = view === 'detail';
  el.detailView.hidden = !isDetail;
  el.compareView.hidden = isDetail;
  el.viewDetailBtn.classList.toggle('is-active', isDetail);
  el.viewDetailBtn.setAttribute('aria-selected', String(isDetail));
  el.viewCompareBtn.classList.toggle('is-active', !isDetail);
  el.viewCompareBtn.setAttribute('aria-selected', String(!isDetail));
}

function setUnit(unit) {
  if (state.unit === unit) return;
  state.unit = unit;
  el.unitCBtn.classList.toggle('is-active', unit === 'C');
  el.unitCBtn.setAttribute('aria-pressed', String(unit === 'C'));
  el.unitFBtn.classList.toggle('is-active', unit === 'F');
  el.unitFBtn.setAttribute('aria-pressed', String(unit === 'F'));
  renderAll();
}

function setMode(mode, { persist = true } = {}) {
  const next = mode === 'light' ? 'light' : 'dark';
  state.mode = next;
  document.body.dataset.mode = next;
  el.modeLightBtn.classList.toggle('is-active', next === 'light');
  el.modeLightBtn.setAttribute('aria-pressed', String(next === 'light'));
  el.modeDarkBtn.classList.toggle('is-active', next === 'dark');
  el.modeDarkBtn.setAttribute('aria-pressed', String(next === 'dark'));

  if (persist) {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  weatherGlobe?.setMode(next);
  const active = state.weatherById.get(state.selectedId);
  if (active) {
    const desc = describeWeatherCode(active.current.weatherCode, active.current.isDay);
    weatherGlobe?.setAtmosphere(desc.theme, desc.effect);
    render10DayChart(active.daily);
  }
}

function selectCity(cityId, { fromGlobe = false } = {}) {
  if (!state.weatherById.has(cityId)) return;
  state.selectedId = cityId;
  renderCapitalsList();
  renderActiveCity();
  if (!fromGlobe) {
    weatherGlobe?.focusCity(cityId);
  }
}

el.viewDetailBtn.addEventListener('click', () => setView('detail'));
el.viewCompareBtn.addEventListener('click', () => setView('compare'));
el.unitCBtn.addEventListener('click', () => setUnit('C'));
el.unitFBtn.addEventListener('click', () => setUnit('F'));
el.modeLightBtn.addEventListener('click', () => setMode('light'));
el.modeDarkBtn.addEventListener('click', () => setMode('dark'));
el.refreshBtn.addEventListener('click', () => loadLiveWeather());
el.errorRetryBtn.addEventListener('click', () => loadLiveWeather());

el.globeSpinBtn?.addEventListener('click', () => {
  if (!weatherGlobe) return;
  const spinning = weatherGlobe.toggleAutoRotate();
  el.globeSpinBtn.classList.toggle('is-active', spinning);
  el.globeSpinBtn.setAttribute('aria-pressed', String(spinning));
});

el.globeResetBtn?.addEventListener('click', () => {
  weatherGlobe?.resetView();
});

el.globeZoomInBtn?.addEventListener('click', () => {
  weatherGlobe?.zoomIn();
});

el.globeZoomOutBtn?.addEventListener('click', () => {
  weatherGlobe?.zoomOut();
});

el.globeExpandBtn?.addEventListener('click', () => {
  const expanded = el.globeStage.classList.toggle('is-expanded');
  el.globeExpandBtn.classList.toggle('is-active', expanded);
  el.globeExpandBtn.setAttribute('aria-pressed', String(expanded));
  el.globeExpandBtn.textContent = expanded ? 'Collapse' : 'Expand';
});

el.cityFilter.addEventListener('input', (e) => {
  state.filterQuery = e.target.value;
  renderCapitalsList();
});

el.capitalsList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-city-id]');
  if (!btn) return;
  selectCity(btn.dataset.cityId);
});

el.forecastList.addEventListener('click', (e) => {
  const rowBtn = e.target.closest('.forecast-row');
  if (!rowBtn) return;
  const card = rowBtn.closest('.forecast-day');
  const dayKey = card?.dataset.dayKey;
  if (!dayKey) return;

  const fullKey = `${state.selectedId}:${dayKey}`;
  if (state.expandedDays.has(fullKey)) {
    state.expandedDays.delete(fullKey);
  } else {
    state.expandedDays.add(fullKey);
  }
  const active = state.weatherById.get(state.selectedId);
  if (active) render10DayList(active.daily);
});

el.compareSort.addEventListener('change', (e) => {
  state.compareSort = e.target.value;
  renderCompareGrid();
});

el.compareGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-open-city]');
  if (!card) return;
  selectCity(card.dataset.openCity);
  setView('detail');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

el.compareGrid.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('[data-open-city]');
  if (!card) return;
  e.preventDefault();
  selectCity(card.dataset.openCity);
  setView('detail');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Keyboard shortcuts: 1-9 and 0 select capitals 1-10, T toggles Light/Dark mode
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
    return;
  }
  if (e.key === 't' || e.key === 'T') {
    setMode(state.mode === 'dark' ? 'light' : 'dark');
    return;
  }
  if (e.key >= '1' && e.key <= '9') {
    const idx = Number(e.key) - 1;
    if (CAPITAL_CITIES[idx]) {
      selectCity(CAPITAL_CITIES[idx].id);
      if (state.view !== 'detail') setView('detail');
    }
  } else if (e.key === '0' && CAPITAL_CITIES[9]) {
    selectCity(CAPITAL_CITIES[9].id);
    if (state.view !== 'detail') setView('detail');
  }
});

window.addEventListener('resize', resizeCanvas);

/* ==========================================================================
   Bootstrap
   ========================================================================== */
async function initGlobe() {
  weatherGlobe = await createWeatherGlobe({
    container: el.globeStage,
    tooltipEl: el.globeTooltip,
    cities: CAPITAL_CITIES,
    initialMode: state.mode,
    onSelectCity: (cityId) => {
      selectCity(cityId, { fromGlobe: true });
      if (state.view !== 'detail') setView('detail');
    },
    onAutoRotateChange: (spinning) => {
      el.globeSpinBtn?.classList.toggle('is-active', spinning);
      el.globeSpinBtn?.setAttribute('aria-pressed', String(spinning));
    },
    getCitySummary: (cityId) => {
      const city = CAPITAL_CITIES.find((c) => c.id === cityId);
      if (!city) return null;
      const data = state.weatherById.get(cityId);
      if (!data) {
        return {
          name: city.name,
          country: city.country,
          temp: '--°',
          condition: 'Loading…',
          time: formatCityClock(city.timezone),
        };
      }
      const desc = describeWeatherCode(data.current.weatherCode, data.current.isDay);
      return {
        name: city.name,
        country: city.country,
        temp: formatTemp(data.current.tempC, state.unit, true),
        condition: desc.label,
        time: formatCityClock(data.timezone),
      };
    },
  });

  if (weatherGlobe) {
    if (state.weatherById.size > 0) {
      weatherGlobe.updateWeatherData(state.weatherById);
    }
    const active = state.weatherById.get(state.selectedId);
    if (active) {
      const desc = describeWeatherCode(active.current.weatherCode, active.current.isDay);
      weatherGlobe.setAtmosphere(desc.theme, desc.effect);
    }
    const spinning = weatherGlobe.isAutoRotating();
    el.globeSpinBtn?.classList.toggle('is-active', spinning);
    el.globeSpinBtn?.setAttribute('aria-pressed', String(spinning));
  }
}

setMode(state.mode, { persist: false });
resizeCanvas();
animateAtmosphere();
renderCapitalsList();
initGlobe();
loadLiveWeather();
setInterval(updateLiveClocks, 1000);
setInterval(loadLiveWeather, AUTO_REFRESH_MS);
