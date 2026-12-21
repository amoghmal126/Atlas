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
- **Editorial Tailwind CSS UI**: Zero blocky buttons or boxed chrome — floating typographic words morph into high-contrast solid blocks on hover, paired with hairline dividers, a curved SVG solar daylight horizon arc, cursor-tracking radial spotlights, and cross-highlighted 10-day chart/row interactions.
- **Interactive 3D Weather Globe (Three.js)**: Full-interactive WebGL Earth with drag-to-orbit inertia, mouse parallax, orbiting Sun/Moon orb, thin orbital telemetry ring, 3D weather particles (including storm lightning pulses), sidebar-hover-to-3D-beacon sync, animated geodesic flight arcs, and an immersive `3D Globe` view (`G`).
- **Light & Dark mode**: Full Light/Dark theme switching (persisted in `localStorage`, toggle via `Light` / `Dark` words or `T` key) synchronized across the UI, 10-day SVG chart, ambient particles, and 3D Earth texture.
- **Zero build step**: Pure HTML, Tailwind CDN, CSS, and ES modules with `°C`/`°F` toggling and keyboard shortcuts (`1`–`9`, `0`, `T`, `G`, `Esc`).

## Running Locally
Serve the project folder with any static HTTP server (required for ES modules):

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8080](http://127.0.0.1:8080) in your browser.
