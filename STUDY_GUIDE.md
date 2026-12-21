# Atlas Weather — Project Study Guide

> **Architecture Note:** Atlas Weather is a **100% client-side, zero-dependency web application** (vanilla HTML, CSS, and ES Modules). It has **no custom backend server** and **no database**. Instead, the browser fetches live meteorological data directly from the external **Open-Meteo Forecast API** and holds all normalized data in **in-memory JavaScript data structures**. Sections 2, 3, and 4 below map those architectural concepts directly to how this codebase works.

---

## 1. 60-Second Elevator Pitch

**Atlas Weather** is a zero-dependency, real-time weather dashboard that tracks live conditions, 24-hour outlooks, and 10-day forecasts for **10 major world capital cities**—from Washington, D.C. and London to Tokyo, New Delhi, Brasília, and Cairo.

Built entirely with native HTML, CSS, and modular JavaScript (no frameworks, no build tools, no API keys required), it pulls live telemetry in a single batched HTTP request to the Open-Meteo API and automatically refreshes every 5 minutes. Users can inspect a single capital in depth—complete with a ticking local-timezone clock, sunrise-to-sunset daylight progress bar, 6 live telemetry cards, a smooth SVG dual-curve temperature trend chart, and expandable 10-day forecast rows—or switch to the **All 10 Overview** board to sort and compare every capital side-by-side with 10-day sparklines. To make the data feel alive, the background theme and an HTML5 Canvas particle engine dynamically adapt to the selected city's live weather and day/night cycle.

---

## 2. Request & Data Flow Diagram

Because there is no custom backend or persistent database, the traditional **Frontend → Backend → Database** pipeline maps to **Browser UI → External Open-Meteo API → In-Memory State**:

```text
+------------------------------------------------------------------------------+
|                            LOCAL STATIC HOST                                 |
|                (e.g. `python -m http.server 8080`)                           |
|  Serves: index.html, styles.css, app.js, weatherData.js, icons.js            |
+--------------------------------------+---------------------------------------+
                                       |  1. Initial page & ES module load
                                       v
+------------------------------------------------------------------------------+
|                       FRONTEND (Browser — app.js)                            |
|                                                                              |
|  Triggers:                                                                   |
|   • Page load bootstrap                                                      |
|   • Manual click on Refresh / Retry button                                   |
|   • Auto-refresh timer (every 5 minutes / 300,000 ms)                        |
|                                                                              |
|  [loadLiveWeather()]                                                         |
|         |                                                                    |
|         v  2. Calls fetchAllCapitalsWeather() in weatherData.js              |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  3. HTTPS GET (cache: 'no-store')
                                       |     Batched 10-city query
                                       |     (Parallel per-city fallback if
                                       |      batch array length != 10)
                                       v
+------------------------------------------------------------------------------+
|              "BACKEND" (External Third-Party REST API)                       |
|                https://api.open-meteo.com/v1/forecast                        |
|                                                                              |
|  • No custom server code in this repo                                        |
|  • Returns JSON array of 10 city payloads (current + hourly + 10-day daily)  |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  4. JSON Response
                                       v
+------------------------------------------------------------------------------+
|               NORMALIZATION (weatherData.js)                                 |
|  [normalizeCityPayload(city, raw)]                                           |
|   • Slices next 24 hours starting at each city's current local hour          |
|   • Maps 10 daily forecast records & current observations into clean objects |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  5. Writes normalized records
                                       v
+------------------------------------------------------------------------------+
|            "DATABASE" (In-Memory State — app.js `state` object)              |
|                                                                              |
|  • state.weatherById  --> Map<cityId, CityWeather>  (cleared & repopulated)  |
|  • state.expandedDays --> Set<"${cityId}:${YYYY-MM-DD}">                     |
|  • UI flags           --> selectedId, unit, view, filterQuery, compareSort   |
|  • (Ephemeral: no SQL/NoSQL DB, no localStorage, resets on page refresh)     |
+--------------------------------------+---------------------------------------+
                                       |
                                       |  6. Reads state -> renderAll()
                                       v
+------------------------------------------------------------------------------+
|                      UI RENDERING & LIVE LOOPS                               |
|                                                                              |
|  • renderCapitalsList() --> Left sidebar list (filtered by cityFilter)       |
|  • renderActiveCity()   --> Hero, Daylight bar, 6 Metrics, 24h Strip,        |
|                             10-Day SVG Chart, Expandable 10-Day Rows,        |
|                             body[data-theme] + Canvas particle effect        |
|  • renderCompareGrid()  --> All-10 sortable cards with mini SVG sparklines   |
|  • Background loops     --> 1s local clock ticker + rAF particle animation   |
+------------------------------------------------------------------------------+
```

---

## 3. Every API Route & Its Purpose

There are **zero custom backend API routes** defined in this repository. All network traffic goes to external services (plus the local static file server during development).

### External Weather API (Core Data Source)

| Method | Endpoint | Caller | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `https://api.open-meteo.com/v1/forecast` **(Batched — Primary)** | `weatherData.js` → `fetchAllCapitalsWeather()` | Fetches live weather, hourly data, and 10-day forecasts for **all 10 capitals in one request** by passing comma-separated `latitude` and `longitude` lists. Uses `{ cache: 'no-store' }` so refreshes always bypass browser cache. |
| `GET` | `https://api.open-meteo.com/v1/forecast` **(Single-City — Fallback)** | `weatherData.js` → `fetchAllCapitalsWeather()` (`Promise.all` branch) | Automatic resilience fallback: if the batched response array length does not equal `CAPITAL_CITIES.length` (10), fires 10 parallel single-city `GET` requests for each capital individually. |

#### Query Parameters Sent to `/v1/forecast`
- **`latitude`** / **`longitude`**: Comma-separated coordinates of the 10 capitals (or 1 capital in fallback mode).
- **`forecast_days`**: `10` (requests a 10-day daily forecast).
- **`timezone`**: `auto` (instructs Open-Meteo to resolve each city's local IANA timezone and return local timestamps).
- **`current`**: `temperature_2m`, `relative_humidity_2m`, `apparent_temperature`, `is_day`, `precipitation`, `rain`, `weather_code`, `cloud_cover`, `pressure_msl`, `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m`.
- **`hourly`**: `temperature_2m`, `precipitation_probability`, `weather_code`, `is_day`.
- **`daily`**: `weather_code`, `temperature_2m_max`, `temperature_2m_min`, `apparent_temperature_max`, `apparent_temperature_min`, `sunrise`, `sunset`, `uv_index_max`, `precipitation_sum`, `precipitation_probability_max`, `wind_speed_10m_max`, `wind_direction_10m_dominant`.

### Other External & Static Asset Requests

| Method | Endpoint / Path | Caller | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `https://fonts.googleapis.com/css2?family=Inter...&family=JetBrains+Mono...&family=Plus+Jakarta+Sans...&display=swap` | `index.html` (`<link rel="stylesheet">`) | Loads the three UI font families (`Inter` for body text, `Plus Jakarta Sans` for headings/temperatures, `JetBrains Mono` for clocks/metrics). |
| `GET` | `/`, `/styles.css`, `/app.js`, `/weatherData.js`, `/icons.js` | Browser → Local static HTTP server | Serves the HTML shell, stylesheet, and native ES modules (an HTTP server is required because browsers block ES module imports over `file://`). |

---

## 4. Database Tables & Relationships (In-Memory Data Model)

There are **no database tables** (no PostgreSQL, MySQL, SQLite, MongoDB, `localStorage`, or `IndexedDB`). All data is either **static lookup data** bundled in `weatherData.js` or **ephemeral in-memory state** held in `app.js`.

If you model this application's in-memory structures as relational entities ("virtual tables"), here is how they relate:

### Entity-Relationship (ER) Diagram

```text
+-----------------------+       1 : 1        +----------------------------+
|   CAPITAL_CITIES      |<------------------>|  CityWeather               |
|  (static array, 10)   |  key: city.id      |  (state.weatherById Map)   |
+-----------------------+                    +----------------------------+
           ^                                    | 1          | 1        | 1
           | selectedId (FK)                    |            |          |
           |                                    v 1          v 24       v 10
+-----------------------+             +----------------+ +-----------+ +---------------+
|   AppState (singleton)|             | CurrentObs     | | Hourly    | | DailyForecast |
|  • selectedId         |             | (embedded obj) | | (array)   | | (array)       |
|  • unit ('C'|'F')     |             +----------------+ +-----------+ +---------------+
|  • view               |                    |                 |              |
|  • filterQuery        |                    | weatherCode     | weatherCode  | weatherCode
|  • compareSort        |                    +-----------------+--------------+
|  • expandedDays (Set) |------------------->                  |
|    "${cityId}:${date}"|  composite ref                       v
+-----------------------+                          +-----------------------+
                                                   |   WMO_TABLE           |
                                                   |  (static map, 28)     |
                                                   |  PK: code (0..99)     |
                                                   +-----------------------+
```

### Entity Schemas

#### 1. `CAPITAL_CITIES` (Static Lookup — `weatherData.js`)
Hardcoded array of the 10 featured world capitals.
- **`id`** *(PK, string)*: Slug identifier (e.g., `'washington-dc'`, `'tokyo'`, `'new-delhi'`).
- **`name`** *(string)*: Display city name (e.g., `'Washington, D.C.'`).
- **`country`** *(string)*: Country name.
- **`region`** *(string)*: Geographic region badge (e.g., `'North America'`, `'Europe'`, `'East Asia'`).
- **`lat`** / **`lon`** *(number)*: Decimal latitude & longitude sent to Open-Meteo.
- **`timezone`** *(string)*: Default IANA timezone (e.g., `'America/New_York'`).

#### 2. `WMO_TABLE` (Static Lookup — `weatherData.js`)
Maps 28 standard WMO weather interpretation codes (`0`–`99`) to UI presentation metadata via `describeWeatherCode(code, isDay)`.
- **`code`** *(PK, integer)*: WMO weather code (e.g., `0`, `2`, `61`, `95`).
- **`label`** *(string)*: Human-readable condition (e.g., `'Clear Sky'`, `'Thunderstorm'`).
- **`icon`** *(string)*: Icon key passed to `renderWeatherIcon()` in `icons.js`.
- **`theme`** *(string)*: Base theme name resolved to `body[data-theme]` (`clear-day`, `clear-night`, `cloudy-day`, `cloudy-night`, `rain`, `storm`, `snow`, `fog`).
- **`effect`** *(string)*: Particle mode passed to the HTML5 Canvas engine (`sun`, `stars`, `clouds`, `fog`, `rain`, `snow`, `storm`).

#### 3. `CityWeather` (`state.weatherById` Map — `app.js` / `weatherData.js`)
One entry per capital city, keyed by `city.id`.
- **`city`** *(FK → `CAPITAL_CITIES`)*: Reference to the static city object.
- **`timezone`** *(string)*: Resolved IANA timezone returned by Open-Meteo (falls back to `city.timezone`).
- **`utcOffsetSeconds`** *(number)*: Offset from UTC in seconds.
- **`current`** *(1:1 embedded `CurrentObservation`)*: Latest real-time telemetry.
- **`hourly`** *(1:24 embedded `HourlyForecast[]`)*: Next 24 hours starting from the city's current local hour.
- **`daily`** *(1:10 embedded `DailyForecast[]`)*: 10-day forecast array.

#### 4. `CurrentObservation` (`CityWeather.current`)
- **`time`** *(ISO string)*: Local observation timestamp.
- **`tempC`**, **`feelsLikeC`** *(number)*: Actual and apparent temperature in °C (converted to °F on render when `state.unit === 'F'`).
- **`humidity`** *(number)*: Relative humidity `%`.
- **`isDay`** *(boolean)*: Daytime vs. nighttime flag (drives themes, icons, and day/night badge).
- **`precipitationMm`**, **`rainMm`** *(number)*: Current precipitation / rain in mm.
- **`weatherCode`** *(FK → `WMO_TABLE.code`)*: Current WMO weather code.
- **`cloudCover`** *(number)*: Cloud cover `%`.
- **`pressureHpa`** *(number)*: Sea-level atmospheric pressure in hPa.
- **`windSpeedKmh`**, **`windGustsKmh`** *(number)*: Wind speed and gusts in km/h (converted to mph when `state.unit === 'F'`).
- **`windDirectionDeg`** *(number)*: Wind direction in degrees (0–360°, rotates compass arrow & maps to `N/NE/E/...`).

#### 5. `HourlyForecast` (`CityWeather.hourly[0..23]`)
- **`time`** *(ISO string)*: Hourly local timestamp.
- **`hourLabel`** *(string)*: `'Now'` for index 0, otherwise `'HH:MM'`.
- **`tempC`** *(number)*: Forecast temperature in °C.
- **`precipProb`** *(number)*: Precipitation probability `%`.
- **`weatherCode`** *(FK → `WMO_TABLE.code`)*: WMO code for that hour.
- **`isDay`** *(boolean)*: Day/night flag for that hour.
- **`isNow`** *(boolean)*: Highlights the current hour pill.

#### 6. `DailyForecast` (`CityWeather.daily[0..9]`)
- **`date`** *(string, `'YYYY-MM-DD'`)*: Forecast date (acts as local key within a city).
- **`weatherCode`** *(FK → `WMO_TABLE.code`)*: Dominant daily WMO code.
- **`tempMaxC`**, **`tempMinC`** *(number)*: Daily high and low in °C.
- **`feelsMaxC`**, **`feelsMinC`** *(number)*: Apparent high and low in °C.
- **`sunrise`**, **`sunset`** *(ISO string)*: Local sunrise and sunset timestamps (used for the daylight progress bar on day 0 and expanded day details).
- **`uvIndexMax`** *(number)*: Peak UV index for the day.
- **`precipSumMm`**, **`precipProbMax`** *(number)*: Total precipitation (mm) and max probability (`%`).
- **`windMaxKmh`**, **`windDirDeg`** *(number)*: Max wind speed and dominant direction.

#### 7. `AppState` & `AtmosphereState` (Singletons — `app.js`)
- **`state`**: Holds `weatherById` (`Map`), `selectedId` (default `'washington-dc'`), `unit` (`'C'` or `'F'`), `view` (`'detail'` or `'compare'`), `filterQuery` (sidebar search), `compareSort` (`default` | `temp-desc` | `temp-asc` | `wind-desc` | `humidity-desc` | `name-asc`), `expandedDays` (`Set` of `"${cityId}:${date}"` keys), `lastUpdated` (`Date`), and `isLoading` (`boolean`).
- **`atmosphere`**: Holds the 2D `<canvas>` context, active particle `mode`, `particles[]` array, `rafId`, and `prefers-reduced-motion` flag.

---

## 5. Codebase Quick Reference

| File | Lines | Responsibility |
| :--- | :---: | :--- |
| `index.html` | 248 | Semantic HTML shell: ambient backdrop + `<canvas>`, topbar controls, error banner, `City Focus` detail workspace, `All 10 Overview` comparison view, and footer. |
| `app.js` | 830 | Application controller: in-memory state, Canvas particle animation loop, DOM rendering (sidebar, hero, daylight bar, metrics, 24h strip, 10-day SVG trend chart & rows, comparison grid & sparklines), event delegation, keyboard shortcuts (`1`–`9`, `0`), 1s clock interval, and 5-min auto-refresh. |
| `weatherData.js` | 381 | Data layer: `CAPITAL_CITIES`, `WMO_TABLE`, Open-Meteo URL builder, batched fetch + per-city fallback, payload normalizer, and unit/date/meteorological formatting helpers. |
| `icons.js` | 173 | Pure SVG icon generator (`renderWeatherIcon(iconType, isDay)`) returning crisp inline SVGs for 10 weather icon types with day/night variants. |
| `styles.css` | 1,373 | Glassmorphic dark UI styling, 8 dynamic `body[data-theme]` color palettes, keyframe animations (live pulse, spinner, shimmer skeleton), responsive breakpoints (`1180px`, `980px`, `720px`), and `prefers-reduced-motion` support. |
| `README.md` | 32 | Project overview, capital list, feature summary, and local static server command. |
