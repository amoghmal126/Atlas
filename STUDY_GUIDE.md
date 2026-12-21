# Atlas Weather — Project Study Guide

> **Architecture Note:** Atlas Weather is a **100% client-side, zero-build web application** built with HTML5, **Tailwind CSS** (CDN), custom CSS animations, **Three.js** (ES module importmap), and native ES Modules. It has **no custom backend server** and **no SQL/NoSQL database**. Instead, the browser fetches live telemetry in parallel directly from Open-Meteo's **Forecast API** and **Air Quality API**, stores normalized records in **in-memory JavaScript data structures**, and persists only the Light/Dark appearance preference in `localStorage`. Sections 2, 3, and 4 below map those architectural concepts directly to how this codebase works.

---

## 1. 60-Second Elevator Pitch

**Atlas Weather** is a zero-build, interactive 3D global weather and environmental atlas tracking real-time conditions, rolling 24-hour outlooks, 10-day forecasts, air quality, and botanical vitality across **10 major world capital cities**—from Washington, D.C. and London to Tokyo, New Delhi, Brasília, and Cairo.

Built with Tailwind CSS, Three.js WebGL, inline SVG visualizations, and modular vanilla JavaScript (no frameworks, no bundler, no API keys required), it syncs live meteorological and air quality telemetry in parallel batched calls to Open-Meteo every 5 minutes. Instead of clunky boxed buttons, its editorial interface uses floating typographic words that sweep into solid tonal blocks on hover, a curved SVG solar daylight horizon arc, cursor-tracking spotlights, and full **Light & Dark mode** (`T`). An **interactive 3D Monitor Sidebar** with cursor-driven perspective tilt lets users switch between five live Three.js globe layers—**Atmosphere**, **Precipitation** (3D rain-probability ripples & columns), **Wind & Storm** (animated jet-streams, directional vectors & storm alerts), **AQI** (3D smog domes turning larger and redder where air quality is worse), and **Flora** (lush green botanical Earth retexturing, 3D canopy clusters & an interactive hydration simulator).

---

## 2. Request & Data Flow Diagram

Because there is no custom backend or relational database, the traditional **Frontend → Backend → Database** pipeline maps to **Browser UI + Three.js → External Open-Meteo APIs → In-Memory State (+ `localStorage` for theme mode)**:

```text
+------------------------------------------------------------------------------+
|                   LOCAL STATIC HOST & RUNTIME CDNs                           |
|  • Static server (`python -m http.server 8080`):                             |
|    index.html, styles.css, app.js, globe3d.js, weatherData.js, icons.js      |
|  • CDNs: Tailwind CSS, Three.js (r170 ESM), Google Fonts                     |
+--------------------------------------+---------------------------------------+
                                       |  1. Initial page, styles & ES modules
                                       v
+------------------------------------------------------------------------------+
|                       FRONTEND (Browser — app.js)                            |
|                                                                              |
|  Triggers:                                                                   |
|   • Page load bootstrap                                                      |
|   • Manual click on Sync / Retry word-action                                 |
|   • Auto-refresh timer (every 5 minutes / 300,000 ms)                        |
|                                                                              |
|  [loadLiveWeather()]  --->  fetchAllCapitalsWeather() in weatherData.js      |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  2. Parallel HTTPS GET (cache: 'no-store')
                                       |     (a) Batched 10-city Forecast (+ per-city fallback)
                                       |     (b) Batched 10-city Air Quality (soft fallback)
                                       v
+------------------------------------------------------------------------------+
|              "BACKEND" (External Third-Party REST APIs)                      |
|   • https://api.open-meteo.com/v1/forecast          (current/hourly/10d)     |
|   • https://air-quality-api.open-meteo.com/v1/air-quality  (US AQI/PM/O3)    |
|   • No custom backend code in this repository                                |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  3. Parallel JSON Responses
                                       v
+------------------------------------------------------------------------------+
|            NORMALIZATION & DERIVED MODELS (weatherData.js)                   |
|  • normalizeCityPayload() --> slices next 24h local window + 10 daily rows   |
|  • normalizeAqiPayload()  --> US/EU AQI, PM2.5, PM10, NO2, Ozone             |
|  • computeFloraProfile()  --> biome, native species, 0-100 vitality & scores |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  4. Writes normalized records
                                       v
+------------------------------------------------------------------------------+
|         "DATABASE" (In-Memory State + Lightweight localStorage)              |
|  • state.weatherById       --> Map<cityId, CityWeather> (RAM, ephemeral)     |
|  • state.expandedDays      --> Set<"${cityId}:${YYYY-MM-DD}">                |
|  • state UI controls       --> selectedId, unit, view, monitor, compareSort, |
|                                filterQuery, floraHydrationBoost              |
|  • localStorage            --> 'atlas-weather-mode' ('dark' | 'light')       |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  5. Reads state -> renderAll() + 3D Sync
                                       v
+------------------------------------------------------------------------------+
|               UI RENDERING, THREE.JS 3D GLOBE & LIVE LOOPS                   |
|  • Editorial Capitals Index (hover syncs 3D beacon on Three.js globe)        |
|  • Hero + Curved SVG Solar Arc + 6 Spotlight Metrics + 24h Strip + 10d SVG   |
|  • Interactive 3D Monitor Sidebar (tilt cards) + Active Monitor Drawer       |
|  • globe3d.js (WebGL Earth + 5 live 3D layers + geodesic flight arcs)        |
|  • Overview Board (word-sorted 10-city spotlight grid + mini sparklines)     |
|  • Background loops: 1s local clocks, 2D Canvas backdrop, Three.js WebGL rAF |
+------------------------------------------------------------------------------+
```

---

## 3. Every API Route & Its Purpose

There are **zero custom backend API routes** defined in this repository. All network traffic goes to external public APIs, runtime CDNs, and the local static HTTP server.

### External Data APIs (Core Telemetry)

| Method | Endpoint | Caller | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `https://api.open-meteo.com/v1/forecast` **(Batched — Primary)** | `weatherData.js` → `fetchAllCapitalsWeather()` | Fetches live weather, hourly data, and 10-day forecasts for **all 10 capitals in one request** using comma-separated `latitude`/`longitude` lists (`cache: 'no-store'`). |
| `GET` | `https://api.open-meteo.com/v1/forecast` **(Single-City — Fallback)** | `weatherData.js` → `Promise.all` branch | Resilience fallback: if the batched response length does not equal `CAPITAL_CITIES.length` (10), automatically fires 10 parallel single-city requests. |
| `GET` | `https://air-quality-api.open-meteo.com/v1/air-quality` **(Batched — Parallel)** | `weatherData.js` → `buildAqiUrl()` / `fetchAllCapitalsWeather()` | Fetches live air quality telemetry for all 10 capitals in parallel with the forecast call (`cache: 'no-store'`). Gracefully falls back to baseline AQI values if unreachable so weather loading never breaks. |

#### Query Parameters Sent to `/v1/forecast`
- **`latitude`** / **`longitude`**: Comma-separated coordinates of the 10 capitals (or 1 capital in fallback mode).
- **`forecast_days`**: `10` · **`timezone`**: `auto`.
- **`current`** (12 fields): `temperature_2m`, `relative_humidity_2m`, `apparent_temperature`, `is_day`, `precipitation`, `rain`, `weather_code`, `cloud_cover`, `pressure_msl`, `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m`.
- **`hourly`** (4 fields): `temperature_2m`, `precipitation_probability`, `weather_code`, `is_day`.
- **`daily`** (12 fields): `weather_code`, `temperature_2m_max`, `temperature_2m_min`, `apparent_temperature_max`, `apparent_temperature_min`, `sunrise`, `sunset`, `uv_index_max`, `precipitation_sum`, `precipitation_probability_max`, `wind_speed_10m_max`, `wind_direction_10m_dominant`.

#### Query Parameters Sent to `/v1/air-quality`
- **`latitude`** / **`longitude`**: Comma-separated coordinates of the 10 capitals · **`timezone`**: `auto`.
- **`current`** (6 fields): `us_aqi`, `european_aqi`, `pm2_5`, `pm10`, `nitrogen_dioxide`, `ozone`.

### External CDN & Local Static Asset Routes

| Method | Endpoint / Path | Caller | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `https://cdn.tailwindcss.com` | `index.html` (`<script>`) | Zero-build Tailwind CSS utility runtime with custom font-family config (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`). |
| `GET` | `https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js` | `index.html` (`importmap`) → `globe3d.js` (`import('three')`) | Loads Three.js r170 ES module for the interactive WebGL 3D Earth and its 5 environmental visualization layers (gracefully degrades if offline/WebGL unavailable). |
| `GET` | `https://fonts.googleapis.com/css2?family=Inter...` | `index.html` (`<link rel="stylesheet">`) | Loads the three typography families (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`). |
| `GET` | `/`, `/styles.css`, `/app.js`, `/globe3d.js`, `/weatherData.js`, `/icons.js` | Browser → Local static HTTP server | Serves the HTML shell, companion stylesheet, and native ES modules (HTTP server required because browsers block ES module imports over `file://`). |

---

## 4. Database Tables & Relationships (In-Memory Data Model)

There are **no SQL/NoSQL database tables**. Weather, AQI, and flora telemetry live in **ephemeral in-memory JavaScript structures** (`app.js`), static city/WMO catalogs live in `weatherData.js`, and only the user's Light/Dark mode preference is persisted in browser `localStorage` (`atlas-weather-mode`).

If modeled as relational entities ("virtual tables"), here is how the data structures relate:

### Entity-Relationship (ER) Diagram

```text
+-----------------------+       1 : 1        +----------------------------+
|   CAPITAL_CITIES      |<------------------>|  CityWeather               |
|  (static array, 10)   |  key: city.id      |  (state.weatherById Map)   |
|  + biome, species,    |                    +----------------------------+
|    canopyBaseline     |                     |1    |1      |1      |1    |1
+-----------------------+                     |     |       |       |     |
           ^                                  v1    v24     v10     v1    v1
           | selectedId (FK)            +--------+ +------+ +-----+ +---+ +-----+
           |                            |Current | |Hourly| |Daily| |AQI| |Flora|
+-----------------------+               |  Obs   | | [24] | |[10] | |Obs| |Prof |
|   AppState (singleton)|               +--------+ +------+ +-----+ +---+ +-----+
|  • selectedId         |                   |         |        |      |      ^
|  • unit ('C'|'F')     |                   +----+----+--------+      +------+
|  • mode ('dark'|'lt') |--- localStorage        | weatherCode (FK)   (feeds airHealth)
|  • view (3 modes)     |                        v
|  • monitor (5 layers) |               +-----------------------+
|  • floraHydrationBoost|               |   WMO_TABLE           |
|  • expandedDays (Set) |               |  (static map, 28)     |
+-----------------------+               |  PK: code (0..99)     |
                                        +-----------------------+
```

### Entity Schemas

#### 1. `CAPITAL_CITIES` (Static Lookup — `weatherData.js`)
Hardcoded array of the 10 featured world capitals, now including botanical metadata.
- **`id`** *(PK, string)*: Slug identifier (e.g., `'washington-dc'`, `'tokyo'`, `'new-delhi'`).
- **`name`**, **`country`**, **`region`** *(string)*: Display labels & geographic grouping.
- **`lat`** / **`lon`** *(number)*: Coordinates sent to Open-Meteo Forecast & Air Quality APIs and mapped onto the 3D sphere.
- **`timezone`** *(string)*: Default IANA timezone (e.g., `'Asia/Kolkata'`).
- **`biome`** *(string)*: Bioclimatic zone (e.g., `'Neotropical Cerrado Savanna'`, `'Arid Nile River Oasis'`).
- **`floraSpecies`** *(string)*: Representative native urban/regional tree & plant species.
- **`canopyBaseline`** *(integer)*: Baseline canopy greenery score used in `computeFloraProfile()`.

#### 2. `WMO_TABLE` (Static Lookup — `weatherData.js`)
Maps 28 WMO weather codes (`0`–`99`) via `describeWeatherCode(code, isDay)` into `{ label, icon, theme, effect }`.

#### 3. `CityWeather` (`state.weatherById` Map — `app.js` / `weatherData.js`)
Keyed by `city.id`; contains `city` ref, `timezone`, `utcOffsetSeconds`, and five embedded children:
- **`current`** (`CurrentObservation`, 1:1): `time`, `tempC`, `feelsLikeC`, `humidity`, `isDay`, `precipitationMm`, `rainMm`, `weatherCode` (FK → `WMO_TABLE`), `cloudCover`, `pressureHpa`, `windSpeedKmh`, `windDirectionDeg`, `windGustsKmh`.
- **`hourly`** (`HourlyForecast[]`, 1:24): Rolling 24-hour slice starting at the city's current local hour (`time`, `hourLabel`, `tempC`, `precipProb`, `weatherCode`, `isDay`, `isNow`).
- **`daily`** (`DailyForecast[]`, 1:10): 10-day forecast (`date`, `weatherCode`, `tempMaxC`, `tempMinC`, `feelsMaxC`, `feelsMinC`, `sunrise`, `sunset`, `uvIndexMax`, `precipSumMm`, `precipProbMax`, `windMaxKmh`, `windDirDeg`).
- **`aqi`** (`AqiSnapshot`, 1:1): Live Open-Meteo air quality (`usAqi`, `euAqi`, `pm25`, `pm10`, `no2`, `ozone`, `isLive`). Classified via `aqiCategory(usAqi)`.
- **`flora`** (`FloraProfile`, 1:1): Derived botanical telemetry (`vitality`, `label`, `moistureScore`, `sunlightScore`, `airHealthScore`, `thermalScore`, `biome`, `species`) computed by `computeFloraProfile()`.

#### 4. `AppState`, `AtmosphereState`, `GlobeState` & `localStorage`
- **`state`** (`app.js`): `weatherById` (`Map`), `selectedId`, `unit` (`'C'` | `'F'`), `mode` (`'dark'` | `'light'`), `view` (`'detail'` | `'compare'` | `'globe'`), `monitor` (`'standard'` | `'precipitation'` | `'wind'` | `'aqi'` | `'flora'`), `floraHydrationBoost` (`-20` to `+25` interactive slider offset), `filterQuery`, `compareSort`, `expandedDays` (`Set<"${cityId}:${date}">`), `lastUpdated`, `isLoading`.
- **`localStorage`**: Single persisted key `atlas-weather-mode` storing `'dark'` or `'light'`.
- **`atmosphere`** (`app.js`): 2D ambient `<canvas>` context, particle mode, `particles[]`, `rafId`, `reducedMotion`.
- **Three.js Scene State** (`globe3d.js`): `camState` (spherical orbit `lat`/`lon`/`radius`, velocity inertia, mouse parallax, `autoRotate`), 4 Earth canvas textures (`dark`, `light`, `flora-dark`, `flora-light`), `markerMap`, `precipVisuals`, `windVisuals`, `windJetStreams`, `aqiVisuals`, `floraVisuals`, and animated geodesic `activeArc`.

---

## 5. Interactive 3D Globe & Monitor Layers Reference

Switching monitors via the cursor-tilting **3D Monitor Sidebar** (or pressing `M`) simultaneously updates the Three.js 3D Globe, the `body[data-monitor]` CSS theme palette, the 3D hover tooltip, the color legend, and the interactive Monitor Telemetry Drawer:

| Monitor Key | Three.js 3D Globe Illustration | Data Source / Helper | Interactive Drawer & Theme |
| :--- | :--- | :--- | :--- |
| `standard` *(Atmosphere)* | Temperature-coded beacons, drifting clouds, solar lighting, Fresnel halo, geodesic flight arcs | `/v1/forecast` (`current`, `daily`) | Default weather mood theme (`body[data-theme]`) |
| `precipitation` | Expanding 3D cyan rain-probability ripple rings, translucent rain columns scaled by `%`, falling 3D rain particles | `hourly[].precipProb`, `daily[0].precipProbMax`, `precipSumMm` | 12-hour vertical probability bars + clickable global wettest-city ranking; cerulean accents |
| `wind` | Animated 3D global jet-stream ribbons, true-bearing 3D directional arrows on each city, pulsing storm warning rings & lightning flashes | `windSpeedKmh`, `windGustsKmh`, `windDirectionDeg`, `windStormAlert()` | Rotating compass rose, storm/gust warning banner + windiest-city ranking; amber accents |
| `aqi` | 3D glowing haze domes & vertical spires that grow larger and deeper red as US AQI worsens (emerald → yellow → orange → vivid crimson) | `/v1/air-quality` (`us_aqi`, `pm2_5`, `pm10`, `ozone`, `no2`) + `aqiCategory()` | Live US AQI gauge bar, pollutant breakdown + worst-AQI global ranking; crimson accents |
| `flora` | Lush emerald botanical Earth texture (`flora-dark`/`flora-light`), 2-tier 3D green canopy cones per city, drifting emerald pollen | `computeFloraProfile()` (biome, humidity, rain, UV, temp, AQI) | Lush green botanical UI (`body[data-monitor="flora"]`), SVG vitality ring, biome/species info, **interactive hydration simulator slider** + greenest-city ranking |

---

## 6. Codebase Quick Reference

| File | Lines | Responsibility |
| :--- | :---: | :--- |
| `index.html` | 497 | Tailwind CSS CDN + config, Three.js ESM `importmap`, borderless editorial masthead with hover-to-solid-block word actions, 3-column workspace (Capitals Index, Hero + Curved SVG Solar Arc + 3D Globe + Monitor Drawer + 6 Spotlight Metrics + 24h & 10-Day sections, Interactive 3D Monitor Sidebar), and Overview Board. |
| `app.js` | 1,584 | Application controller: state management, `localStorage` Light/Dark mode, 2D ambient canvas, DOM & SVG renderers (curved solar arc, cross-highlighted 10-day chart/rows, 4 specialized monitor drawers, Overview grid), cursor spotlights, 3D sidebar tilt physics, keyboard shortcuts (`1`–`9`, `0`, `T`, `G`, `M`, `Esc`), 1s clock ticker, and 5-min auto-refresh. |
| `globe3d.js` | 1,246 | Full Three.js WebGL 3D Earth module: procedural 2048×1024 Earth textures (4 variants), drifting clouds, custom GLSL Fresnel halo, Sun/Moon orb, 340 volumetric weather particles, raycasted hover tooltips & clickable beacons, geodesic flight arcs, and 4 dedicated 3D monitor layers (`precipitation`, `wind`, `aqi`, `flora`). |
| `styles.css` | 1,228 | Companion stylesheet to Tailwind: Dark/Light + 8 weather palettes + 4 monitor theme overrides (`flora`, `aqi`, `wind`, `precipitation`), solid-block sweep hover animations (`.word-action`, `.capital-row`, `.hour-slot`, `.forecast-row`, `.monitor-rank-row`), 3D perspective card tilt styles, cursor spotlights, and `prefers-reduced-motion` support. |
| `weatherData.js` | 583 | Data & domain layer: `CAPITAL_CITIES` (with biome/flora metadata), `WMO_TABLE`, parallel batched Open-Meteo Forecast + Air Quality fetchers with fallback, `normalizeCityPayload()`, `normalizeAqiPayload()`, `computeFloraProfile()`, `aqiCategory()`, `windStormAlert()`, and formatting helpers. |
| `icons.js` | 173 | Pure SVG icon generator (`renderWeatherIcon(iconType, isDay)`) returning crisp inline SVGs for 10 weather icon types with day/night variants. |
| `README.md` | 38 | Project overview, featured capitals, 3D monitor feature summary, and local static server command. |
