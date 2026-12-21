# Atlas Weather

A real-time weather dashboard and **10-day forecast** web app for **10 major world capital cities**, powered by the free, keyless [Open-Meteo Forecast API](https://open-meteo.com/).

## Featured World Capitals
- Washington, D.C. (United States)
- London (United Kingdom)
- Paris (France)
- Tokyo (Japan)
- Beijing (China)
- New Delhi (India)
- Berlin (Germany)
- Canberra (Australia)
- Brasília (Brazil)
- Cairo (Egypt)

## Features
- **Real-time weather telemetry**: Temperature, feels-like, humidity, wind speed/direction/gusts, sea-level pressure, UV peak, cloud cover, precipitation, and daylight progress (sunrise/sunset) with live ticking local clocks in each city's timezone.
- **10-day forecast**: Dual high/low temperature trend SVG chart and 10 expandable daily rows showing detailed wind, UV, precipitation, feels-like range, and sunrise/sunset.
- **Next 24 hours**: Hourly temperature and precipitation probability outlook.
- **All 10 Overview mode**: Side-by-side comparison grid with 10-day sparklines and sorting.
- **Interactive 3D Monitor Sidebar & Globe Layers (Three.js)**: Perspective-tilting 3D monitor dock with five live layers that transform the Three.js Earth in real time:
  - **Atmosphere**: Temperature-coded beacons, clouds, solar lighting, and animated geodesic flight arcs.
  - **Precipitation Monitor**: 3D rain-probability ripple rings, translucent rain columns, 12-hour rain bars, and global wettest-city ranking.
  - **Wind & Storm Monitor**: 3D jet-stream flow ribbons, real-bearing directional wind vectors, pulsing storm warning rings, and rotating compass dial.
  - **AQI Monitor**: Live Open-Meteo US AQI, PM2.5, PM10, Ozone & NO₂ telemetry with 3D glowing haze domes that scale larger and redder where air quality is worse.
  - **Flora Monitor**: Lush green botanical Earth retexturing, 3D emerald canopy clusters, drifting pollen particles, biome/native species insights, and an interactive hydration simulator.
- **Editorial Tailwind CSS UI**: Floating typographic words that sweep cleanly into solid tonal blocks on hover, paired with hairline dividers, a curved SVG solar horizon arc, cursor-tracking spotlights, and Light/Dark mode (`T`).
- **Zero build step**: Pure HTML, Tailwind CDN, CSS, and ES modules with `°C`/`°F` toggling and keyboard shortcuts (`1`–`9`, `0`, `T`, `G`, `M`, `Esc`).

## Running Locally
Serve the project folder with any static HTTP server (required for ES modules):

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8080](http://127.0.0.1:8080) in your browser.
