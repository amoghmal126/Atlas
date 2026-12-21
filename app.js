import {
  CAPITAL_CITIES,
  aqiCategory,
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
  windStormAlert,
} from './weatherData.js';
import { renderWeatherIcon } from './icons.js';
import { createWeatherGlobe } from './globe3d.js';

const AUTO_REFRESH_MS = 5 * 60 * 1000;
const MODE_STORAGE_KEY = 'atlas-weather-mode';
const MONITOR_ORDER = ['standard', 'precipitation', 'wind', 'aqi', 'flora'];

function getInitialMode() {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore restricted storage environments
  }
  return 'dark';
}

const state = {
  weatherById: new Map(),
  selectedId: CAPITAL_CITIES[0].id,
  unit: 'C', // 'C' or 'F'
  mode: getInitialMode(), // 'dark' or 'light'
  view: 'detail', // 'detail' | 'compare' | 'globe'
  monitor: 'standard', // 'standard' | 'precipitation' | 'wind' | 'aqi' | 'flora'
  floraHydrationBoost: 0, // interactive Flora slider (-20..+30)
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
  viewGlobeBtn: document.getElementById('view-globe-btn'),
  unitCBtn: document.getElementById('unit-c-btn'),
  unitFBtn: document.getElementById('unit-f-btn'),
  modeLightBtn: document.getElementById('mode-light-btn'),
  modeDarkBtn: document.getElementById('mode-dark-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  errorRetryBtn: document.getElementById('error-retry-btn'),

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
  daylightArcFill: document.getElementById('daylight-arc-fill'),
  daylightSunDot: document.getElementById('daylight-sun-dot'),
  daylightSunGlow: document.getElementById('daylight-sun-glow'),
  daylightDuration: document.getElementById('daylight-duration'),

  globeStage: document.getElementById('globe-stage'),
  globeTooltip: document.getElementById('globe-tooltip'),
  globeLegend: document.getElementById('globe-legend'),
  globeExploreHud: document.getElementById('globe-explore-hud'),
  globeHudCity: document.getElementById('globe-hud-city'),
  globeHudMeta: document.getElementById('globe-hud-meta'),
  globeSpinBtn: document.getElementById('globe-spin-btn'),
  globeResetBtn: document.getElementById('globe-reset-btn'),
  globeZoomInBtn: document.getElementById('globe-zoom-in-btn'),
  globeZoomOutBtn: document.getElementById('globe-zoom-out-btn'),
  globeExpandBtn: document.getElementById('globe-expand-btn'),

  monitorDeck: document.getElementById('monitor-deck'),
  monitorDetailPanel: document.getElementById('monitor-detail-panel'),
  monValStandard: document.getElementById('mon-val-standard'),
  monValPrecip: document.getElementById('mon-val-precipitation'),
  monValWind: document.getElementById('mon-val-wind'),
  monValAqi: document.getElementById('mon-val-aqi'),
  monValFlora: document.getElementById('mon-val-flora'),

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

  compareSortBar: document.getElementById('compare-sort-bar'),
  compareGrid: document.getElementById('compare-grid'),
  canvas: document.getElementById('weather-canvas'),
};

/* ==========================================================================
   Ambient Weather Particle Canvas (2D Backdrop)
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
    const count = mode === 'storm' ? 90 : 60;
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
    for (let i = 0; i < 55; i += 1) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.5,
        vy: 0.5 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.6,
        alpha: 0.28 + Math.random() * 0.45,
      });
    }
  } else if (mode === 'stars') {
    for (let i = 0; i < 65; i += 1) {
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
        ? `rgba(2, 132, 199, ${p.alpha * 0.5})`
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
        ? `rgba(79, 70, 229, ${alpha * 0.42})`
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
   Rendering: Editorial Capitals Index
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
    el.capitalsList.innerHTML = `<li class="py-6 text-center text-xs text-[var(--text-muted)]">No matching capital city</li>`;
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
            <button type="button" class="capital-row ${isSelected ? 'is-selected' : ''}" data-city-id="${city.id}" role="option" aria-selected="${isSelected}">
              <div class="min-w-0">
                <div class="capital-row__name">${city.name}</div>
                <div class="capital-row__sub">
                  <span class="truncate">${city.country}</span>
                  <span>•</span>
                  <span class="capital-row__time" data-clock-tz="${city.timezone}">${timeStr}</span>
                </div>
              </div>
              <div class="capital-row__temp skeleton">--°</div>
            </button>
          </li>`;
      }

      const desc = describeWeatherCode(data.current.weatherCode, data.current.isDay);
      const today = data.daily[0];
      return `
        <li>
          <button type="button" class="capital-row ${isSelected ? 'is-selected' : ''}" data-city-id="${city.id}" role="option" aria-selected="${isSelected}">
            <div class="min-w-0">
              <div class="capital-row__name">${city.name}</div>
              <div class="capital-row__sub">
                <span class="truncate">${city.country}</span>
                <span>•</span>
                <span class="capital-row__time" data-clock-tz="${data.timezone}">${timeStr}</span>
              </div>
            </div>
            <div class="flex items-center gap-2.5">
              <div class="h-7 w-7 shrink-0" aria-hidden="true">${renderWeatherIcon(desc.icon, data.current.isDay)}</div>
              <div class="min-w-[42px]">
                <div class="capital-row__temp">${formatTemp(data.current.tempC, state.unit)}</div>
                <div class="capital-row__hl">${formatTemp(today.tempMaxC, state.unit)}/${formatTemp(today.tempMinC, state.unit)}</div>
              </div>
            </div>
          </button>
        </li>`;
    })
    .join('');
}

/* ==========================================================================
   Rendering: Active City Editorial Stage & Curved Solar Arc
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
  return { pct, label: `${hrs}h ${mins}m daylight`, active };
}

function updateSolarArc(daylight) {
  const t = daylight.pct / 100;
  const theta = t * Math.PI;
  const cx = (110 - 96 * Math.cos(theta)).toFixed(1);
  const cy = (48 - 40 * Math.sin(theta)).toFixed(1);

  if (el.daylightArcFill) {
    const len = el.daylightArcFill.getTotalLength ? el.daylightArcFill.getTotalLength() : 225;
    el.daylightArcFill.style.strokeDasharray = `${len}`;
    el.daylightArcFill.style.strokeDashoffset = `${len * (1 - t)}`;
  }
  if (el.daylightSunDot) {
    el.daylightSunDot.setAttribute('cx', cx);
    el.daylightSunDot.setAttribute('cy', cy);
    el.daylightSunDot.style.opacity = daylight.active ? '1' : '0.35';
  }
  if (el.daylightSunGlow) {
    el.daylightSunGlow.setAttribute('cx', cx);
    el.daylightSunGlow.setAttribute('cy', cy);
    el.daylightSunGlow.style.opacity = daylight.active ? '1' : '0.18';
  }
}

function renderActiveCity() {
  const data = state.weatherById.get(state.selectedId);
  if (!data) return;

  const { city, current, daily, hourly, timezone } = data;
  const today = daily[0];
  const desc = describeWeatherCode(current.weatherCode, current.isDay);

  // Sync dynamic ambient theme, 2D particles & Three.js 3D atmosphere
  document.body.dataset.theme = desc.theme;
  setAtmosphereMode(desc.effect);
  weatherGlobe?.setAtmosphere(desc.theme, desc.effect, current.isDay);

  // Hero & Explore Globe HUD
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

  if (el.globeHudCity && el.globeHudMeta) {
    el.globeHudCity.textContent = `${city.name}  ${formatTemp(current.tempC, state.unit)}`;
    el.globeHudMeta.textContent = `${desc.label} • ${city.country} • Drag to orbit or click any beacon`;
  }

  // Curved Solar Horizon Arc
  el.heroSunrise.textContent = today.sunrise ? today.sunrise.slice(11, 16) : '--:--';
  el.heroSunset.textContent = today.sunset ? today.sunset.slice(11, 16) : '--:--';
  const daylight = computeDaylightProgress(today.sunrise, today.sunset, current.time);
  el.daylightDuration.textContent = daylight.label;
  updateSolarArc(daylight);

  // Telemetry Strip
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
  el.metricPrecipSub.textContent = `Today: ${today.precipSumMm.toFixed(1)} mm (${today.precipProbMax}%)`;

  renderHourlyStrip(hourly);
  el.forecastSubtitle.textContent = `${city.name} • Hover chart or rows to cross-highlight • Click any day to expand`;
  render10DayChart(daily);
  render10DayList(daily);
  updateMonitorSidebarReadouts();
  renderMonitorPanel();
}

/* ==========================================================================
   Interactive 3D Monitor Sidebar Readouts, Legend & Specialized Drawers
   ========================================================================== */
function getPeak24RainProb(data) {
  const todayMax = data.daily?.[0]?.precipProbMax ?? 0;
  const hourlyMax = data.hourly?.length ? Math.max(...data.hourly.map((h) => h.precipProb ?? 0)) : 0;
  return Math.max(todayMax, hourlyMax);
}

function updateGlobeLegend() {
  if (!el.globeLegend) return;
  const legends = {
    standard: [
      ['#60a5fa', 'Cold'],
      ['#34d399', 'Mild'],
      ['#fbbf24', 'Warm'],
      ['#fb7185', 'Hot'],
    ],
    precipitation: [
      ['#94a3b8', 'Dry <20%'],
      ['#38bdf8', 'Chance 20–45%'],
      ['#0ea5e9', 'Likely 45–70%'],
      ['#2563eb', 'Heavy 70%+'],
    ],
    wind: [
      ['#22c55e', 'Calm'],
      ['#38bdf8', 'Breezy'],
      ['#f59e0b', 'Advisory'],
      ['#ef4444', 'Storm Alert'],
    ],
    aqi: [
      ['#22c55e', 'Good ≤50'],
      ['#eab308', 'Mod 51–100'],
      ['#f97316', 'Sens 101–150'],
      ['#ef4444', 'Poor 151+'],
    ],
    flora: [
      ['#d97706', 'Arid'],
      ['#84cc16', 'Moderate'],
      ['#22c55e', 'Healthy'],
      ['#16a34a', 'Lush Canopy'],
    ],
  };

  const items = legends[state.monitor] || legends.standard;
  el.globeLegend.innerHTML = items
    .map(
      ([color, label]) =>
        `<span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full" style="background:${color}"></span>${label}</span>`
    )
    .join('');
}

function updateMonitorSidebarReadouts() {
  const active = state.weatherById.get(state.selectedId);
  if (!active) return;

  const peakRain = getPeak24RainProb(active);
  const aqi = active.aqi?.usAqi ?? 40;
  const aqiInfo = aqiCategory(aqi);
  const floraVit = active.flora?.vitality ?? 65;

  if (el.monValStandard) el.monValStandard.textContent = formatTemp(active.current.tempC, state.unit);
  if (el.monValPrecip) el.monValPrecip.textContent = `${peakRain}%`;
  if (el.monValWind) el.monValWind.textContent = formatWind(active.current.windSpeedKmh, state.unit);
  if (el.monValAqi) {
    el.monValAqi.textContent = `AQI ${aqi}`;
    el.monValAqi.style.color = state.monitor === 'aqi' ? '' : aqiInfo.color;
  }
  if (el.monValFlora) {
    el.monValFlora.textContent = `${floraVit}%`;
    el.monValFlora.style.color = state.monitor === 'flora' ? '' : '#4ade80';
  }
}

function renderMonitorPanel() {
  if (!el.monitorDetailPanel) return;
  if (state.monitor === 'standard' || state.weatherById.size === 0) {
    el.monitorDetailPanel.hidden = true;
    return;
  }

  const active = state.weatherById.get(state.selectedId);
  if (!active) {
    el.monitorDetailPanel.hidden = true;
    return;
  }

  el.monitorDetailPanel.hidden = false;
  const allCities = CAPITAL_CITIES.map((c) => state.weatherById.get(c.id)).filter(Boolean);

  if (state.monitor === 'precipitation') {
    const peakProb = getPeak24RainProb(active);
    const today = active.daily[0];
    const wettestHour = active.hourly.reduce(
      (best, h) => (h.precipProb > best.precipProb ? h : best),
      active.hourly[0]
    );
    const ranked = [...allCities].sort((a, b) => getPeak24RainProb(b) - getPeak24RainProb(a));

    const hourlyBars = active.hourly
      .slice(0, 12)
      .map((h) => {
        const pct = Math.max(4, h.precipProb);
        return `
          <div class="flex flex-1 flex-col items-center gap-1" title="${h.hourLabel}: ${h.precipProb}%">
            <div class="flex h-16 w-full items-end bg-[var(--track-bg)]">
              <div class="w-full bg-sky-400 transition-all" style="height:${pct}%"></div>
            </div>
            <span class="font-mono text-[9px] text-[var(--text-muted)]">${h.hourLabel === 'Now' ? 'Now' : h.hourLabel.slice(0, 2)}</span>
          </div>`;
      })
      .join('');

    el.monitorDetailPanel.innerHTML = `
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div class="xl:col-span-7">
          <div class="flex items-baseline justify-between">
            <span class="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-400">Precipitation Monitor</span>
            <span class="font-mono text-xs text-[var(--text-muted)]">${active.city.name}</span>
          </div>
          <div class="mt-3 flex flex-wrap items-baseline gap-5">
            <strong class="font-display text-4xl font-extrabold text-[var(--text)]">${peakProb}%</strong>
            <span class="text-sm text-[var(--text-secondary)]">Peak 24h Rain Probability</span>
          </div>
          <div class="mt-3 grid grid-cols-3 gap-3 border-y border-[var(--hairline)] py-3 font-mono text-xs">
            <div><span class="block text-[10px] text-[var(--text-muted)]">Current</span><strong>${active.current.precipitationMm.toFixed(1)} mm</strong></div>
            <div><span class="block text-[10px] text-[var(--text-muted)]">Today Total</span><strong>${today.precipSumMm.toFixed(1)} mm</strong></div>
            <div><span class="block text-[10px] text-[var(--text-muted)]">Peak Hour</span><strong>${wettestHour.hourLabel} (${wettestHour.precipProb}%)</strong></div>
          </div>
          <div class="mt-4">
            <div class="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Next 12h Rain Probability</div>
            <div class="flex items-end gap-1.5">${hourlyBars}</div>
          </div>
        </div>

        <div class="xl:col-span-5 xl:border-l xl:border-[var(--hairline)] xl:pl-5">
          <div class="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Global Rain Probability (Click to Fly)</div>
          <div class="divide-y divide-[var(--hairline)]">
            ${ranked
              .slice(0, 6)
              .map((item) => {
                const prob = getPeak24RainProb(item);
                const color = prob >= 70 ? '#2563eb' : prob >= 45 ? '#0ea5e9' : prob >= 20 ? '#38bdf8' : '#64748b';
                return `
                  <button type="button" class="monitor-rank-row" data-monitor-city="${item.city.id}">
                    <span class="truncate text-xs font-semibold">${item.city.name}</span>
                    <span class="block h-1.5 w-full bg-[var(--track-bg)]"><span class="block h-full" style="width:${Math.max(4, prob)}%;background:${color}"></span></span>
                    <span class="text-right font-mono text-xs font-bold">${prob}%</span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>`;
    return;
  }

  if (state.monitor === 'wind') {
    const alert = windStormAlert(active.current, active.daily);
    const dir = compassDirection(active.current.windDirectionDeg);
    const ranked = [...allCities].sort((a, b) => b.current.windSpeedKmh - a.current.windSpeedKmh);
    const activeWarnings = allCities.filter((c) => {
      const a = windStormAlert(c.current, c.daily);
      return a.level === 'warning' || a.level === 'advisory';
    });

    el.monitorDetailPanel.innerHTML = `
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div class="xl:col-span-7">
          <div class="flex items-baseline justify-between">
            <span class="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">Wind &amp; Storm Monitor</span>
            <span class="font-mono text-xs text-[var(--text-muted)]">${activeWarnings.length} Global Advisory/Alerts</span>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-6">
            <div class="relative flex h-20 w-20 shrink-0 items-center justify-center border border-[var(--hairline-strong)]">
              <span class="absolute top-1 font-mono text-[9px] text-[var(--text-muted)]">N</span>
              <span class="absolute bottom-1 font-mono text-[9px] text-[var(--text-muted)]">S</span>
              <span class="absolute left-1.5 font-mono text-[9px] text-[var(--text-muted)]">W</span>
              <span class="absolute right-1.5 font-mono text-[9px] text-[var(--text-muted)]">E</span>
              <svg viewBox="0 0 36 36" class="h-11 w-11 transition-transform duration-500" style="transform:rotate(${active.current.windDirectionDeg}deg)" aria-hidden="true">
                <polygon points="18,4 23,28 18,23 13,28" fill="${alert.color}"/>
              </svg>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-baseline gap-3">
                <strong class="font-display text-3xl font-extrabold text-[var(--text)]">${formatWind(active.current.windSpeedKmh, state.unit)}</strong>
                <span class="font-mono text-xs text-[var(--text-muted)]">${dir} (${Math.round(active.current.windDirectionDeg)}°) • Gusts ${formatWind(active.current.windGustsKmh, state.unit)}</span>
              </div>
              <div class="mt-2 border-l-2 pl-3" style="border-color:${alert.color}">
                <div class="font-mono text-xs font-bold uppercase tracking-wider" style="color:${alert.color}">${alert.label}</div>
                <p class="mt-0.5 text-xs text-[var(--text-muted)]">${alert.detail}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="xl:col-span-5 xl:border-l xl:border-[var(--hairline)] xl:pl-5">
          <div class="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Windiest Capitals &amp; Storm Status</div>
          <div class="divide-y divide-[var(--hairline)]">
            ${ranked
              .slice(0, 6)
              .map((item) => {
                const a = windStormAlert(item.current, item.daily);
                const pct = Math.min(100, Math.max(8, (item.current.windSpeedKmh / 48) * 100));
                return `
                  <button type="button" class="monitor-rank-row" data-monitor-city="${item.city.id}">
                    <span class="truncate text-xs font-semibold">${item.city.name}</span>
                    <span class="block h-1.5 w-full bg-[var(--track-bg)]"><span class="block h-full" style="width:${pct.toFixed(0)}%;background:${a.color}"></span></span>
                    <span class="text-right font-mono text-xs font-bold">${Math.round(item.current.windSpeedKmh)} ${compassDirection(item.current.windDirectionDeg)}</span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>`;
    return;
  }

  if (state.monitor === 'aqi') {
    const aqi = active.aqi;
    const cat = aqiCategory(aqi.usAqi);
    const markerPct = Math.min(98, Math.max(2, (aqi.usAqi / 250) * 100));
    const ranked = [...allCities].sort((a, b) => (b.aqi?.usAqi ?? 0) - (a.aqi?.usAqi ?? 0));

    el.monitorDetailPanel.innerHTML = `
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div class="xl:col-span-7">
          <div class="flex items-baseline justify-between">
            <span class="font-mono text-[11px] font-semibold uppercase tracking-[0.2em]" style="color:${cat.color}">AQI Air Quality Monitor</span>
            <span class="font-mono text-[11px] text-[var(--text-muted)]">${aqi.isLive ? 'Live Open-Meteo AQI' : 'Baseline AQI'}</span>
          </div>

          <div class="mt-3 flex flex-wrap items-baseline gap-4">
            <strong class="font-display text-4xl font-extrabold" style="color:${cat.color}">${aqi.usAqi}</strong>
            <span class="font-mono text-xs font-bold uppercase tracking-wider" style="color:${cat.color}">US AQI • ${cat.label}</span>
          </div>

          <!-- Gradient AQI Severity Scale -->
          <div class="relative mt-3">
            <div class="h-2 w-full" style="background:linear-gradient(90deg,#22c55e 0%,#eab308 28%,#f97316 55%,#ef4444 78%,#991b1b 100%)"></div>
            <div class="absolute top-1/2 h-4 w-1 -translate-y-1/2 bg-[var(--text)]" style="left:${markerPct.toFixed(1)}%"></div>
          </div>

          <div class="mt-4 grid grid-cols-4 gap-3 border-t border-[var(--hairline)] pt-3 font-mono text-xs">
            <div><span class="block text-[10px] text-[var(--text-muted)]">PM2.5</span><strong>${aqi.pm25} µg</strong></div>
            <div><span class="block text-[10px] text-[var(--text-muted)]">PM10</span><strong>${aqi.pm10} µg</strong></div>
            <div><span class="block text-[10px] text-[var(--text-muted)]">Ozone O₃</span><strong>${aqi.ozone} µg</strong></div>
            <div><span class="block text-[10px] text-[var(--text-muted)]">NO₂</span><strong>${aqi.no2} µg</strong></div>
          </div>
        </div>

        <div class="xl:col-span-5 xl:border-l xl:border-[var(--hairline)] xl:pl-5">
          <div class="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">Highest AQI Capitals (Redder = Worse)</div>
          <div class="divide-y divide-[var(--hairline)]">
            ${ranked
              .slice(0, 6)
              .map((item) => {
                const v = item.aqi?.usAqi ?? 40;
                const c = aqiCategory(v);
                const pct = Math.min(100, Math.max(8, (v / 220) * 100));
                return `
                  <button type="button" class="monitor-rank-row" data-monitor-city="${item.city.id}">
                    <span class="truncate text-xs font-semibold">${item.city.name}</span>
                    <span class="block h-1.5 w-full bg-[var(--track-bg)]"><span class="block h-full" style="width:${pct.toFixed(0)}%;background:${c.color}"></span></span>
                    <span class="text-right font-mono text-xs font-bold" style="color:${c.color}">${v}</span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>`;
    return;
  }

  if (state.monitor === 'flora') {
    const f = active.flora;
    const simVitality = Math.max(10, Math.min(100, f.vitality + state.floraHydrationBoost));
    const simMoisture = Math.max(10, Math.min(100, f.moistureScore + state.floraHydrationBoost));
    const circum = 2 * Math.PI * 30;
    const dashOffset = circum * (1 - simVitality / 100);
    const ranked = [...allCities].sort((a, b) => (b.flora?.vitality ?? 0) - (a.flora?.vitality ?? 0));

    el.monitorDetailPanel.innerHTML = `
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div class="xl:col-span-7">
          <div class="flex items-baseline justify-between">
            <span class="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-400">Flora &amp; Canopy Monitor</span>
            <span class="font-mono text-xs text-emerald-300/90">${f.biome}</span>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-5">
            <div class="relative h-20 w-20 shrink-0">
              <svg viewBox="0 0 72 72" class="h-full w-full -rotate-90">
                <circle cx="36" cy="36" r="30" fill="none" stroke="var(--track-bg)" stroke-width="5"/>
                <circle id="flora-sim-ring" cx="36" cy="36" r="30" fill="none" stroke="#22c55e" stroke-width="5" stroke-dasharray="${circum.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" stroke-linecap="butt"/>
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center">
                <span class="font-display text-lg font-extrabold text-[var(--text)]" id="flora-sim-val">${simVitality}%</span>
                <span class="font-mono text-[8px] uppercase text-emerald-400">Vitality</span>
              </div>
            </div>

            <div class="min-w-0 flex-1">
              <div class="font-display text-lg font-bold text-[var(--text)]">${f.label}</div>
              <p class="mt-0.5 text-xs text-[var(--text-muted)]">Native flora: <span class="text-[var(--text-secondary)]">${f.species}</span></p>
              <div class="mt-2.5 grid grid-cols-3 gap-2 font-mono text-[11px]">
                <div><span class="block text-[9px] text-[var(--text-muted)]">Hydration</span><strong class="text-emerald-400" id="flora-sim-moisture">${simMoisture}%</strong></div>
                <div><span class="block text-[9px] text-[var(--text-muted)]">Sunlight</span><strong class="text-lime-400">${f.sunlightScore}%</strong></div>
                <div><span class="block text-[9px] text-[var(--text-muted)]">Clean Air</span><strong class="text-teal-400">${f.airHealthScore}%</strong></div>
              </div>
            </div>
          </div>

          <!-- Interactive Botanical Hydration Simulator -->
          <div class="mt-4 border-t border-[var(--hairline)] pt-3">
            <div class="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              <label for="flora-sim-slider">Interactive Microclimate Hydration Shift</label>
              <span class="text-emerald-400" id="flora-sim-boost">${state.floraHydrationBoost >= 0 ? '+' : ''}${state.floraHydrationBoost}%</span>
            </div>
            <input type="range" id="flora-sim-slider" class="flora-slider" min="-20" max="25" step="1" value="${state.floraHydrationBoost}" />
          </div>
        </div>

        <div class="xl:col-span-5 xl:border-l xl:border-[var(--hairline)] xl:pl-5">
          <div class="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-400">Global Green Canopy Index</div>
          <div class="divide-y divide-[var(--hairline)]">
            ${ranked
              .slice(0, 6)
              .map((item) => {
                const v = item.flora?.vitality ?? 60;
                const col = v >= 76 ? '#16a34a' : v >= 60 ? '#22c55e' : v >= 45 ? '#84cc16' : '#d97706';
                return `
                  <button type="button" class="monitor-rank-row" data-monitor-city="${item.city.id}">
                    <span class="truncate text-xs font-semibold">${item.city.name}</span>
                    <span class="block h-1.5 w-full bg-[var(--track-bg)]"><span class="block h-full" style="width:${v}%;background:${col}"></span></span>
                    <span class="text-right font-mono text-xs font-bold" style="color:${col}">${v}%</span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>`;
  }
}

function renderHourlyStrip(hourly) {
  el.hourlyStrip.innerHTML = hourly
    .map((h) => {
      const desc = describeWeatherCode(h.weatherCode, h.isDay);
      const pop = h.precipProb >= 15 ? `💧 ${h.precipProb}%` : '';
      return `
        <div class="hour-slot ${h.isNow ? 'is-now' : ''}">
          <span class="hour-slot__time">${h.hourLabel}</span>
          <div class="h-7 w-7" aria-hidden="true">${renderWeatherIcon(desc.icon, h.isDay)}</div>
          <span class="hour-slot__temp">${formatTemp(h.tempC, state.unit)}</span>
          <span class="hour-slot__pop">${pop}</span>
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
  const padX = 38;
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
  const guideStroke = isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255,255,255,0.08)';
  const connectorStroke = isLight ? 'rgba(15, 23, 42, 0.15)' : 'rgba(255,255,255,0.13)';
  const dotStroke = isLight ? '#ffffff' : '#091426';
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

  const colW = plotW / Math.max(daily.length - 1, 1);

  const labelsAndDots = daily
    .map((d, i) => {
      const hp = highPts[i];
      const lp = lowPts[i];
      const dayLabel = formatShortWeekday(d.date, i);
      return `
        <g class="chart-day-col" data-day-index="${i}" data-day-key="${d.date}">
          <rect class="chart-hover-band" x="${(hp.x - colW / 2).toFixed(1)}" y="4" width="${colW.toFixed(1)}" height="${height - 8}" />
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
          <stop offset="100%" stop-color="${lowStroke}" stop-opacity="0.07"/>
        </linearGradient>
      </defs>
      ${guides}
      <path d="${bandPath}" fill="url(#tempBand)"/>
      <path d="${highPath}" fill="none" stroke="${highStroke}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="${lowPath}" fill="none" stroke="${lowStroke}" stroke-width="2.3" stroke-linecap="round"/>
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
        <div class="forecast-day ${isExpanded ? 'is-expanded' : ''}" data-day-key="${day.date}" data-day-index="${idx}">
          <button type="button" class="forecast-row" aria-expanded="${isExpanded}">
            <div class="flex flex-col">
              <span class="forecast-row__day">${dayName}</span>
              <span class="forecast-row__cal">${cal}</span>
            </div>
            <div class="h-8 w-8" aria-hidden="true">${renderWeatherIcon(desc.icon, true)}</div>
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
            <div>
              <span class="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Feels Like H / L</span>
              <span class="mt-1 block font-mono text-xs font-semibold text-[var(--text)]">${formatTemp(day.feelsMaxC, state.unit)} / ${formatTemp(day.feelsMinC, state.unit)}</span>
            </div>
            <div>
              <span class="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Precipitation</span>
              <span class="mt-1 block font-mono text-xs font-semibold text-[var(--text)]">${day.precipSumMm.toFixed(1)} mm (${day.precipProbMax}%)</span>
            </div>
            <div>
              <span class="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Max Wind</span>
              <span class="mt-1 block font-mono text-xs font-semibold text-[var(--text)]">${formatWind(day.windMaxKmh, state.unit)} ${compassDirection(day.windDirDeg)}</span>
            </div>
            <div>
              <span class="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">UV Peak</span>
              <span class="mt-1 block font-mono text-xs font-semibold text-[var(--text)]">${day.uvIndexMax.toFixed(1)} (${uvCategory(day.uvIndexMax)})</span>
            </div>
            <div>
              <span class="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Sunrise / Sunset</span>
              <span class="mt-1 block font-mono text-xs font-semibold text-[var(--text)]">${day.sunrise?.slice(11, 16) || '--:--'} / ${day.sunset?.slice(11, 16) || '--:--'}</span>
            </div>
          </div>
        </div>`;
    })
    .join('');
}

/* ==========================================================================
   Rendering: All 10 Capitals Editorial Overview Grid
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
    <svg viewBox="0 0 ${w} ${h}" class="block h-9 w-full" aria-hidden="true">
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
        <article class="spotlight-cell compare-tile" data-open-city="${city.id}" tabindex="0" role="button" aria-label="View 10-day forecast for ${city.name}">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="font-display text-lg font-bold leading-tight text-[var(--text)]">${city.name}</h3>
              <div class="mt-0.5 text-xs text-[var(--text-muted)]">${city.country}</div>
            </div>
            <span class="font-mono text-xs text-[var(--text-clock)]" data-clock-tz="${timezone}">${formatCityClock(timezone)}</span>
          </div>

          <div class="flex items-center justify-between">
            <div>
              <div class="font-display text-4xl font-extrabold tracking-tighter text-[var(--text)]">${formatTemp(current.tempC, state.unit)}</div>
              <div class="mt-1 text-xs font-medium text-[var(--text-secondary)]">${desc.label}</div>
            </div>
            <div class="h-12 w-12" aria-hidden="true">${renderWeatherIcon(desc.icon, current.isDay)}</div>
          </div>

          <div class="grid grid-cols-3 gap-2 border-t border-[var(--hairline)] pt-3 text-[11px]">
            <div>
              <span class="block text-[var(--text-muted)]">Feels</span>
              <span class="font-mono font-semibold text-[var(--text)]">${formatTemp(current.feelsLikeC, state.unit)}</span>
            </div>
            <div>
              <span class="block text-[var(--text-muted)]">Wind</span>
              <span class="font-mono font-semibold text-[var(--text)]">${formatWind(current.windSpeedKmh, state.unit)}</span>
            </div>
            <div>
              <span class="block text-[var(--text-muted)]">Humidity</span>
              <span class="font-mono font-semibold text-[var(--text)]">${Math.round(current.humidity)}%</span>
            </div>
          </div>

          <div class="border-t border-[var(--hairline)] pt-3">
            <div class="mb-1 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span>10-Day</span>
              <span>${formatTemp(min10, state.unit)} – ${formatTemp(max10, state.unit)}</span>
            </div>
            ${renderMiniSparkline(daily)}
          </div>

          <div class="mt-auto pt-1">
            <span class="compare-tile__cta">Inspect →</span>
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
  setStatus('loading', 'Syncing…');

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
    el.errorMessage.textContent = `Could not reach live weather feed (${err.message}). Check your connection and retry.`;
    el.errorBanner.hidden = false;
  } finally {
    state.isLoading = false;
    el.refreshBtn.classList.remove('is-spinning');
  }
}

/* ==========================================================================
   State Setters & Event Wiring
   ========================================================================== */
function setView(view) {
  state.view = view;
  const isCompare = view === 'compare';
  const isGlobe = view === 'globe';
  const isDetail = view === 'detail';

  el.detailView.hidden = isCompare;
  el.compareView.hidden = !isCompare;
  document.body.classList.toggle('is-globe-explore', isGlobe);
  if (el.globeExploreHud) el.globeExploreHud.hidden = !isGlobe;

  el.viewDetailBtn.classList.toggle('is-active', isDetail);
  el.viewDetailBtn.setAttribute('aria-selected', String(isDetail));
  el.viewCompareBtn.classList.toggle('is-active', isCompare);
  el.viewCompareBtn.setAttribute('aria-selected', String(isCompare));
  el.viewGlobeBtn.classList.toggle('is-active', isGlobe);
  el.viewGlobeBtn.setAttribute('aria-selected', String(isGlobe));

  if (el.globeExpandBtn) {
    el.globeExpandBtn.classList.toggle('is-active', isGlobe);
    el.globeExpandBtn.setAttribute('aria-pressed', String(isGlobe));
    const span = el.globeExpandBtn.querySelector('.word-action__text');
    if (span) span.textContent = isGlobe ? 'Exit Full' : 'Fullscreen';
  }

  weatherGlobe?.setViewPreset(isGlobe ? 'explore' : 'focus');
  if (!isCompare) {
    setTimeout(() => weatherGlobe?.resize(), 50);
    setTimeout(() => weatherGlobe?.resize(), 440);
  }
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
    weatherGlobe?.setAtmosphere(desc.theme, desc.effect, active.current.isDay);
    render10DayChart(active.daily);
  }
}

function setMonitor(monitorId) {
  const next = MONITOR_ORDER.includes(monitorId) ? monitorId : 'standard';
  state.monitor = next;
  state.floraHydrationBoost = 0;
  document.body.dataset.monitor = next;

  el.monitorDeck?.querySelectorAll('[data-monitor]').forEach((card) => {
    const active = card.dataset.monitor === next;
    card.classList.toggle('is-active', active);
    card.setAttribute('aria-checked', String(active));
  });

  weatherGlobe?.setMonitor(next);
  updateGlobeLegend();
  updateMonitorSidebarReadouts();
  renderMonitorPanel();
}

function selectCity(cityId, { fromGlobe = false } = {}) {
  if (!state.weatherById.has(cityId)) return;
  state.selectedId = cityId;
  state.floraHydrationBoost = 0;
  renderCapitalsList();
  renderActiveCity();
  if (!fromGlobe) {
    weatherGlobe?.focusCity(cityId);
  }
}

function toggleForecastDay(dayKey) {
  if (!dayKey) return;
  const fullKey = `${state.selectedId}:${dayKey}`;
  if (state.expandedDays.has(fullKey)) {
    state.expandedDays.delete(fullKey);
  } else {
    state.expandedDays.add(fullKey);
  }
  const active = state.weatherById.get(state.selectedId);
  if (active) render10DayList(active.daily);
}

function setHighlightedForecastIndex(idx) {
  document.querySelectorAll('.chart-day-col.is-highlighted').forEach((n) => n.classList.remove('is-highlighted'));
  document.querySelectorAll('.forecast-day.is-highlighted').forEach((n) => n.classList.remove('is-highlighted'));
  if (idx == null) return;
  const col = el.trendChartWrap.querySelector(`.chart-day-col[data-day-index="${idx}"]`);
  const row = el.forecastList.querySelector(`.forecast-day[data-day-index="${idx}"]`);
  col?.classList.add('is-highlighted');
  row?.classList.add('is-highlighted');
}

// Primary word-action controls
el.viewDetailBtn.addEventListener('click', () => setView('detail'));
el.viewCompareBtn.addEventListener('click', () => setView('compare'));
el.viewGlobeBtn.addEventListener('click', () => setView(state.view === 'globe' ? 'detail' : 'globe'));
el.unitCBtn.addEventListener('click', () => setUnit('C'));
el.unitFBtn.addEventListener('click', () => setUnit('F'));
el.modeLightBtn.addEventListener('click', () => setMode('light'));
el.modeDarkBtn.addEventListener('click', () => setMode('dark'));
el.refreshBtn.addEventListener('click', () => loadLiveWeather());
el.errorRetryBtn.addEventListener('click', () => loadLiveWeather());

// 3D Globe word-action controls
el.globeSpinBtn?.addEventListener('click', () => {
  if (!weatherGlobe) return;
  const spinning = weatherGlobe.toggleAutoRotate();
  el.globeSpinBtn.classList.toggle('is-active', spinning);
  el.globeSpinBtn.setAttribute('aria-pressed', String(spinning));
});

el.globeResetBtn?.addEventListener('click', () => weatherGlobe?.resetView());
el.globeZoomInBtn?.addEventListener('click', () => weatherGlobe?.zoomIn());
el.globeZoomOutBtn?.addEventListener('click', () => weatherGlobe?.zoomOut());
el.globeExpandBtn?.addEventListener('click', () => {
  setView(state.view === 'globe' ? 'detail' : 'globe');
});

// Capitals Index filter, click & hover-to-3D-globe sync
el.cityFilter.addEventListener('input', (e) => {
  state.filterQuery = e.target.value;
  renderCapitalsList();
});

el.capitalsList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-city-id]');
  if (!btn) return;
  selectCity(btn.dataset.cityId);
});

el.capitalsList.addEventListener('pointerover', (e) => {
  const btn = e.target.closest('[data-city-id]');
  if (!btn) return;
  weatherGlobe?.highlightCity(btn.dataset.cityId);
});

el.capitalsList.addEventListener('pointerleave', () => {
  weatherGlobe?.highlightCity(null);
});

// Interactive 10-day forecast cross-highlighting & expansion
el.forecastList.addEventListener('click', (e) => {
  const rowBtn = e.target.closest('.forecast-row');
  if (!rowBtn) return;
  const card = rowBtn.closest('.forecast-day');
  toggleForecastDay(card?.dataset.dayKey);
});

el.forecastList.addEventListener('pointerover', (e) => {
  const dayEl = e.target.closest('.forecast-day');
  if (dayEl) setHighlightedForecastIndex(dayEl.dataset.dayIndex);
});

el.forecastList.addEventListener('pointerleave', () => setHighlightedForecastIndex(null));

el.trendChartWrap.addEventListener('pointerover', (e) => {
  const col = e.target.closest('.chart-day-col');
  if (col) setHighlightedForecastIndex(col.dataset.dayIndex);
});

el.trendChartWrap.addEventListener('pointerleave', () => setHighlightedForecastIndex(null));

el.trendChartWrap.addEventListener('click', (e) => {
  const col = e.target.closest('.chart-day-col');
  if (col) toggleForecastDay(col.dataset.dayKey);
});

// Word-action Overview Sort Bar
el.compareSortBar?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-sort]');
  if (!btn) return;
  state.compareSort = btn.dataset.sort;
  el.compareSortBar.querySelectorAll('[data-sort]').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });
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

// Magnetic Cursor Spotlight & Subtle Ambient Glow Parallax
const glow1 = document.querySelector('.atmosphere__glow--1');
const glow2 = document.querySelector('.atmosphere__glow--2');

document.addEventListener('pointermove', (e) => {
  const cell = e.target.closest?.('.spotlight-cell');
  if (cell) {
    const rect = cell.getBoundingClientRect();
    cell.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cell.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }

  if (!atmosphere.reducedMotion && glow1 && glow2) {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    glow1.style.transform = `translate3d(${(-nx * 28).toFixed(1)}px, ${(-ny * 24).toFixed(1)}px, 0)`;
    glow2.style.transform = `translate3d(${(nx * 24).toFixed(1)}px, ${(ny * 20).toFixed(1)}px, 0)`;
  }
});

// 3D Monitor Sidebar clicks + interactive cursor-driven 3D tilt
el.monitorDeck?.addEventListener('click', (e) => {
  const card = e.target.closest('[data-monitor]');
  if (!card) return;
  setMonitor(card.dataset.monitor);
});

el.monitorDeck?.querySelectorAll('.monitor-3d-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    if (atmosphere.reducedMotion) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = ((0.5 - py) * 16).toFixed(2);
    const ry = ((px - 0.5) * 18).toFixed(2);
    card.style.setProperty('--rx', `${rx}deg`);
    card.style.setProperty('--ry', `${ry}deg`);
    const face = card.querySelector('.monitor-3d-card__face');
    if (face) {
      face.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      face.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    }
  });

  card.addEventListener('pointerleave', () => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  });
});

// Monitor Drawer interactions (click ranked city to fly 3D globe + Flora interactive slider)
el.monitorDetailPanel?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-monitor-city]');
  if (!btn) return;
  selectCity(btn.dataset.monitorCity);
});

el.monitorDetailPanel?.addEventListener('input', (e) => {
  if (e.target.id === 'flora-sim-slider') {
    state.floraHydrationBoost = Number(e.target.value) || 0;
    const active = state.weatherById.get(state.selectedId);
    if (!active) return;
    const f = active.flora;
    const simVitality = Math.max(10, Math.min(100, f.vitality + state.floraHydrationBoost));
    const simMoisture = Math.max(10, Math.min(100, f.moistureScore + state.floraHydrationBoost));
    const circum = 2 * Math.PI * 30;
    const ring = document.getElementById('flora-sim-ring');
    const valEl = document.getElementById('flora-sim-val');
    const moistEl = document.getElementById('flora-sim-moisture');
    const boostEl = document.getElementById('flora-sim-boost');
    if (ring) ring.setAttribute('stroke-dashoffset', (circum * (1 - simVitality / 100)).toFixed(1));
    if (valEl) valEl.textContent = `${simVitality}%`;
    if (moistEl) moistEl.textContent = `${simMoisture}%`;
    if (boostEl) boostEl.textContent = `${state.floraHydrationBoost >= 0 ? '+' : ''}${state.floraHydrationBoost}%`;
  }
});

// Keyboard shortcuts: 1-9 & 0 capitals, T light/dark, G 3D globe, M cycle monitors, Escape exits globe
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
    return;
  }
  if (e.key === 't' || e.key === 'T') {
    setMode(state.mode === 'dark' ? 'light' : 'dark');
    return;
  }
  if (e.key === 'g' || e.key === 'G') {
    setView(state.view === 'globe' ? 'detail' : 'globe');
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    const idx = MONITOR_ORDER.indexOf(state.monitor);
    setMonitor(MONITOR_ORDER[(idx + 1) % MONITOR_ORDER.length]);
    return;
  }
  if (e.key === 'Escape' && state.view === 'globe') {
    setView('detail');
    return;
  }
  if (e.key >= '1' && e.key <= '9') {
    const idx = Number(e.key) - 1;
    if (CAPITAL_CITIES[idx]) {
      selectCity(CAPITAL_CITIES[idx].id);
      if (state.view === 'compare') setView('detail');
    }
  } else if (e.key === '0' && CAPITAL_CITIES[9]) {
    selectCity(CAPITAL_CITIES[9].id);
    if (state.view === 'compare') setView('detail');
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
      if (state.view === 'compare') setView('detail');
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
          primary: 'Loading telemetry…',
          secondary: `${city.country} • ${formatCityClock(city.timezone)}`,
        };
      }
      if (state.monitor === 'precipitation') {
        const prob = getPeak24RainProb(data);
        return {
          name: city.name,
          primary: `${prob}% Rain Prob • ${data.daily[0].precipSumMm.toFixed(1)} mm`,
          secondary: `${city.country} • ${formatCityClock(data.timezone)}`,
        };
      }
      if (state.monitor === 'wind') {
        const alert = windStormAlert(data.current, data.daily);
        return {
          name: city.name,
          primary: `${formatWind(data.current.windSpeedKmh, state.unit)} ${compassDirection(data.current.windDirectionDeg)} • ${alert.label}`,
          secondary: `Gusts ${formatWind(data.current.windGustsKmh, state.unit)} • ${city.country}`,
        };
      }
      if (state.monitor === 'aqi') {
        const cat = aqiCategory(data.aqi.usAqi);
        return {
          name: city.name,
          primary: `US AQI ${data.aqi.usAqi} • ${cat.label}`,
          secondary: `PM2.5: ${data.aqi.pm25} µg/m³ • ${city.country}`,
        };
      }
      if (state.monitor === 'flora') {
        return {
          name: city.name,
          primary: `${data.flora.vitality}% Vitality • ${data.flora.label}`,
          secondary: `${data.flora.biome}`,
        };
      }
      const desc = describeWeatherCode(data.current.weatherCode, data.current.isDay);
      return {
        name: city.name,
        primary: `${formatTemp(data.current.tempC, state.unit, true)} • ${desc.label}`,
        secondary: `${city.country} • ${formatCityClock(data.timezone)}`,
      };
    },
  });

  if (weatherGlobe) {
    if (state.weatherById.size > 0) {
      weatherGlobe.updateWeatherData(state.weatherById);
    }
    weatherGlobe.setMonitor(state.monitor);
    const active = state.weatherById.get(state.selectedId);
    if (active) {
      const desc = describeWeatherCode(active.current.weatherCode, active.current.isDay);
      weatherGlobe.setAtmosphere(desc.theme, desc.effect, active.current.isDay);
    }
    const spinning = weatherGlobe.isAutoRotating();
    el.globeSpinBtn?.classList.toggle('is-active', spinning);
    el.globeSpinBtn?.setAttribute('aria-pressed', String(spinning));
  }
}

setMode(state.mode, { persist: false });
updateGlobeLegend();
resizeCanvas();
animateAtmosphere();
renderCapitalsList();
initGlobe();
loadLiveWeather();
setInterval(updateLiveClocks, 1000);
setInterval(loadLiveWeather, AUTO_REFRESH_MS);
