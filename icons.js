/**
 * Crisp custom SVG weather icons supporting Day and Night variants.
 */
export function renderWeatherIcon(iconType, isDay = true) {
  switch (iconType) {
    case 'clear':
      return isDay ? sunIcon() : moonIcon();
    case 'partly-cloudy':
      return isDay ? partlyCloudyDayIcon() : partlyCloudyNightIcon();
    case 'cloudy':
      return cloudyIcon();
    case 'fog':
      return fogIcon();
    case 'drizzle':
      return rainIcon(false);
    case 'rain':
      return rainIcon(true);
    case 'showers':
      return isDay ? showersDayIcon() : rainIcon(true);
    case 'freezing-rain':
      return freezingRainIcon();
    case 'snow':
      return snowIcon();
    case 'thunderstorm':
      return thunderIcon();
    default:
      return isDay ? partlyCloudyDayIcon() : partlyCloudyNightIcon();
  }
}

function sunIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="sunCore" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#FEF08A"/>
          <stop offset="60%" stop-color="#FBBF24"/>
          <stop offset="100%" stop-color="#F59E0B"/>
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="14" fill="url(#sunCore)"/>
      <g stroke="#FCD34D" stroke-width="3.2" stroke-linecap="round">
        <line x1="32" y1="7" x2="32" y2="12"/>
        <line x1="32" y1="52" x2="32" y2="57"/>
        <line x1="7" y1="32" x2="12" y2="32"/>
        <line x1="52" y1="32" x2="57" y2="32"/>
        <line x1="14.3" y1="14.3" x2="17.9" y2="17.9"/>
        <line x1="46.1" y1="46.1" x2="49.7" y2="49.7"/>
        <line x1="49.7" y1="14.3" x2="46.1" y2="17.9"/>
        <line x1="17.9" y1="46.1" x2="14.3" y2="49.7"/>
      </g>
    </svg>`;
}

function moonIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="moonGrad" x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#E0E7FF"/>
          <stop offset="100%" stop-color="#93C5FD"/>
        </linearGradient>
      </defs>
      <path d="M41.5 40.5A17 17 0 0 1 23.5 16a17.5 17.5 0 1 0 24.5 22.8 16.9 16.9 0 0 1-6.5 1.7Z" fill="url(#moonGrad)"/>
      <circle cx="46" cy="18" r="2" fill="#E0E7FF" opacity="0.9"/>
      <circle cx="52" cy="26" r="1.4" fill="#BFDBFE" opacity="0.75"/>
      <circle cx="38" cy="13" r="1.3" fill="#E0E7FF" opacity="0.7"/>
    </svg>`;
}

function partlyCloudyDayIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="10.5" fill="#FBBF24"/>
      <g stroke="#FCD34D" stroke-width="2.6" stroke-linecap="round">
        <line x1="24" y1="7" x2="24" y2="10"/>
        <line x1="7" y1="24" x2="10" y2="24"/>
        <line x1="12" y1="12" x2="14.2" y2="14.2"/>
        <line x1="36" y1="12" x2="33.8" y2="14.2"/>
      </g>
      <path d="M22 48h24.5a9.5 9.5 0 0 0 1.4-18.9A13.5 13.5 0 0 0 22.4 25a11.5 11.5 0 0 0-.4 23Z" fill="#E2E8F0"/>
      <path d="M22 48h24.5a9.5 9.5 0 0 0 8.5-5.3H15.5A11.4 11.4 0 0 0 22 48Z" fill="#CBD5E1" opacity="0.6"/>
    </svg>`;
}

function partlyCloudyNightIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M29 29a11 11 0 0 1-11.4-15.6 11.5 11.5 0 1 0 15.8 14.5A11 11 0 0 1 29 29Z" fill="#BFDBFE"/>
      <path d="M22 48h24.5a9.5 9.5 0 0 0 1.4-18.9A13.5 13.5 0 0 0 22.4 25a11.5 11.5 0 0 0-.4 23Z" fill="#CBD5E1"/>
    </svg>`;
}

function cloudyIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 38h26a8.5 8.5 0 0 0 1.5-16.9A12 12 0 0 0 24.4 17a9.8 9.8 0 0 0-4.4 21Z" fill="#94A3B8"/>
      <path d="M17 48h28.5a10 10 0 0 0 1.6-19.9A14 14 0 0 0 20.5 24 12 12 0 0 0 17 48Z" fill="#E2E8F0"/>
    </svg>`;
}

function fogIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 36h28a8.5 8.5 0 0 0 1.5-16.9A12.5 12.5 0 0 0 23.2 15 10.5 10.5 0 0 0 18 36Z" fill="#CBD5E1"/>
      <g stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round">
        <line x1="14" y1="43" x2="50" y2="43"/>
        <line x1="18" y1="50" x2="46" y2="50"/>
        <line x1="23" y1="56.5" x2="41" y2="56.5"/>
      </g>
    </svg>`;
}

function rainIcon(heavy) {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 39h27.5a9.5 9.5 0 0 0 1.5-18.9A13.5 13.5 0 0 0 21.2 16 11.5 11.5 0 0 0 18 39Z" fill="#CBD5E1"/>
      <g stroke="#60A5FA" stroke-width="3.2" stroke-linecap="round">
        <line x1="23" y1="45" x2="20" y2="54"/>
        <line x1="33" y1="45" x2="30" y2="56"/>
        <line x1="43" y1="45" x2="40" y2="54"/>
        ${heavy ? '<line x1="28" y1="49" x2="25.5" y2="57"/><line x1="38" y1="49" x2="35.5" y2="57"/>' : ''}
      </g>
    </svg>`;
}

function showersDayIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="22" cy="21" r="9.5" fill="#FBBF24"/>
      <path d="M20 40h26a9 9 0 0 0 1.4-17.9A13 13 0 0 0 22.8 18 11 11 0 0 0 20 40Z" fill="#E2E8F0"/>
      <g stroke="#60A5FA" stroke-width="3.2" stroke-linecap="round">
        <line x1="24" y1="46" x2="21.5" y2="54"/>
        <line x1="34" y1="46" x2="31.5" y2="55"/>
        <line x1="44" y1="46" x2="41.5" y2="54"/>
      </g>
    </svg>`;
}

function freezingRainIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 38h27.5a9.5 9.5 0 0 0 1.5-18.9A13.5 13.5 0 0 0 21.2 15 11.5 11.5 0 0 0 18 38Z" fill="#CBD5E1"/>
      <line x1="23" y1="44" x2="20" y2="53" stroke="#60A5FA" stroke-width="3" stroke-linecap="round"/>
      <line x1="41" y1="44" x2="38" y2="53" stroke="#60A5FA" stroke-width="3" stroke-linecap="round"/>
      <circle cx="31.5" cy="49" r="3.2" fill="#E0F2FE"/>
      <circle cx="31.5" cy="57" r="2.2" fill="#BAE6FD"/>
    </svg>`;
}

function snowIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 38h27.5a9.5 9.5 0 0 0 1.5-18.9A13.5 13.5 0 0 0 21.2 15 11.5 11.5 0 0 0 18 38Z" fill="#E2E8F0"/>
      <g fill="#E0F2FE">
        <circle cx="22" cy="46" r="2.8"/>
        <circle cx="32" cy="49" r="3"/>
        <circle cx="42" cy="46" r="2.8"/>
        <circle cx="26" cy="55" r="2.3"/>
        <circle cx="38" cy="55" r="2.3"/>
      </g>
    </svg>`;
}

function thunderIcon() {
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 38h27.5a9.5 9.5 0 0 0 1.5-18.9A13.5 13.5 0 0 0 21.2 15 11.5 11.5 0 0 0 18 38Z" fill="#94A3B8"/>
      <polygon points="34,37 25,50 32,50 29,60 41,45 34,45" fill="#FACC15"/>
      <line x1="20" y1="44" x2="18" y2="52" stroke="#60A5FA" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="45" y1="44" x2="43" y2="52" stroke="#60A5FA" stroke-width="2.8" stroke-linecap="round"/>
    </svg>`;
}
