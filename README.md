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
- **Interactive 3D Weather Globe**: Powered by Three.js WebGL with drag-to-orbit, zoom, real-time solar lighting, 10 temperature-coded clickable capital beacons, hover tooltips, and animated geodesic flight arcs between cities.
- **Light & Dark mode**: Full Light/Dark theme switching (persisted in `localStorage`, toggle via topbar or `T` key) synchronized across the UI, 10-day SVG chart, ambient particles, and 3D Earth texture.
- **Dynamic atmosphere**: Ambient theme and weather particle backdrop shift to match the selected city's live weather and day/night cycle.
- **Zero build step**: Pure HTML, CSS, and ES modules with `°C`/`°F` toggling and keyboard shortcuts (`1`–`9`, `0`, `T`).

## Running Locally
Serve the project folder with any static HTTP server (required for ES modules):

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8080](http://127.0.0.1:8080) in your browser.
