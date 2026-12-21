/**
 * Interactive Three.js 3D Global Weather & Environmental Monitor Stage
 * Supports 5 interactive 3D visual monitor layers:
 *   1. 'standard'      — Real-time temperature beacons, clouds, solar lighting & weather particles
 *   2. 'precipitation' — 3D rain probability ripple rings, translucent rain columns & falling rain field
 *   3. 'wind'          — 3D animated jet-stream flow ribbons, per-city wind direction arrows & storm warning halos
 *   4. 'aqi'           — 3D color-graded AQI smog domes & vertical spires (progressively larger & redder where AQI is worse)
 *   5. 'flora'         — Lush emerald botanical Earth texture, 3D canopy clusters & drifting golden/emerald pollen spores
 */

const DEG2RAD = Math.PI / 180;
const GLOBE_RADIUS = 1;

const WORLD_POLYGONS = [
  // North America
  [[-168,66],[-162,70],[-140,70],[-125,70],[-105,69],[-92,63],[-82,63],[-79,52],[-64,60],[-56,52],[-60,46],[-67,45],[-70,42],[-75,35],[-81,25],[-83,30],[-90,29],[-97,26],[-97,19],[-88,21],[-84,10],[-78,8],[-84,9],[-92,15],[-105,20],[-110,24],[-117,32],[-124,40],[-124,49],[-135,57],[-152,60],[-162,55],[-166,60]],
  // Greenland
  [[-52,60],[-42,60],[-20,70],[-18,82],[-42,83],[-62,80],[-72,76],[-55,68]],
  // South America
  [[-78,9],[-71,12],[-61,10],[-50,1],[-35,-6],[-38,-14],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-43],[-68,-55],[-74,-52],[-73,-40],[-71,-30],[-71,-18],[-81,-5],[-80,1]],
  // Europe
  [[-9,37],[-9,43],[-2,43],[-5,48],[2,51],[8,54],[10,58],[5,61],[12,66],[20,70],[30,70],[42,67],[58,68],[60,55],[48,47],[40,45],[30,46],[28,41],[24,38],[18,40],[15,38],[12,42],[14,45],[7,44],[3,42],[-5,36]],
  // UK & Ireland
  [[-6,50],[1,51],[1,53],[-2,56],[-5,58],[-6,55],[-5,51]],
  // Africa
  [[-17,15],[-13,28],[-6,36],[10,37],[12,33],[25,32],[33,31],[38,22],[43,12],[51,12],[49,5],[41,-2],[40,-11],[35,-24],[28,-33],[18,-35],[15,-26],[12,-16],[12,-6],[9,4],[2,6],[-8,5],[-15,11]],
  // Madagascar
  [[44,-25],[47,-25],[50,-15],[49,-12],[44,-18]],
  // Asia
  [[27,41],[36,37],[35,31],[40,21],[44,13],[53,16],[59,22],[56,26],[49,30],[60,25],[68,24],[73,19],[77,8],[81,16],[88,22],[93,21],[98,16],[100,7],[104,2],[105,10],[109,13],[108,21],[116,23],[121,25],[122,31],[120,36],[124,40],[129,35],[130,42],[135,44],[141,52],[138,56],[150,60],[162,60],[170,66],[180,68],[160,70],[135,72],[105,76],[82,73],[68,70],[60,68],[60,55],[48,47],[40,43],[36,41]],
  // Japan
  [[130,31],[132,33],[136,34],[140,36],[141,40],[145,44],[141,45],[140,41],[137,37],[132,35]],
  // SE Asia islands
  [[95,5],[105,-5],[103,-6],[95,2]],
  [[106,-6],[115,-8],[114,-9],[106,-7]],
  [[109,1],[115,6],[119,5],[118,-3],[112,-3]],
  [[120,18],[123,14],[126,7],[123,7],[120,13]],
  // Australia
  [[114,-22],[122,-18],[130,-12],[136,-12],[137,-16],[142,-11],[146,-18],[153,-26],[151,-34],[147,-38],[140,-38],[135,-34],[128,-32],[122,-34],[115,-34],[113,-26]],
  // New Zealand
  [[167,-46],[172,-43],[178,-37],[174,-35],[172,-40],[166,-45]],
  // Antarctica
  [[-180,-72],[-120,-74],[-60,-65],[0,-70],[60,-68],[120,-67],[180,-72],[180,-89],[-180,-89]],
];

function latLonToVec3(THREE, lat, lon, radius = GLOBE_RADIUS) {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lon + 180) * DEG2RAD;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function tempToHex(tempC) {
  if (tempC == null || Number.isNaN(tempC)) return 0x38bdf8;
  if (tempC <= 4) return 0x60a5fa;
  if (tempC <= 14) return 0x38bdf8;
  if (tempC <= 23) return 0x34d399;
  if (tempC <= 30) return 0xfbbf24;
  return 0xfb7185;
}

function aqiToHex(usAqi) {
  if (usAqi <= 50) return 0x22c55e;
  if (usAqi <= 100) return 0xeab308;
  if (usAqi <= 150) return 0xf97316;
  if (usAqi <= 200) return 0xef4444;
  if (usAqi <= 300) return 0xdc2626;
  return 0x991b1b;
}

function precipToHex(prob) {
  if (prob >= 70) return 0x2563eb;
  if (prob >= 45) return 0x0ea5e9;
  if (prob >= 20) return 0x38bdf8;
  return 0x94a3b8;
}

function floraToHex(vitality) {
  if (vitality >= 76) return 0x16a34a;
  if (vitality >= 60) return 0x22c55e;
  if (vitality >= 45) return 0x84cc16;
  return 0xd97706;
}

function themeToHaloColor(theme) {
  switch (theme) {
    case 'clear-day': return 0x38bdf8;
    case 'clear-night': return 0x818cf8;
    case 'cloudy-day':
    case 'cloudy-night': return 0x94a3b8;
    case 'rain': return 0x3b82f6;
    case 'storm': return 0xa855f7;
    case 'snow': return 0xbae6fd;
    case 'fog': return 0xcbd5e1;
    default: return 0x38bdf8;
  }
}

function createEarthTexture(THREE, variant) {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const isLight = variant === 'light' || variant === 'flora-light';
  const isFlora = variant === 'flora-dark' || variant === 'flora-light';

  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  if (isFlora && isLight) {
    ocean.addColorStop(0, '#bae6fd');
    ocean.addColorStop(0.5, '#99f6e4');
    ocean.addColorStop(1, '#bae6fd');
  } else if (isFlora) {
    ocean.addColorStop(0, '#041d21');
    ocean.addColorStop(0.5, '#072a2f');
    ocean.addColorStop(1, '#04181c');
  } else if (isLight) {
    ocean.addColorStop(0, '#c7e8fd');
    ocean.addColorStop(0.5, '#93d5fb');
    ocean.addColorStop(1, '#c7e8fd');
  } else {
    ocean.addColorStop(0, '#071326');
    ocean.addColorStop(0.5, '#0b1e3b');
    ocean.addColorStop(1, '#061021');
  }
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Graticule
  ctx.strokeStyle = isFlora
    ? isLight ? 'rgba(5, 150, 105, 0.16)' : 'rgba(52, 211, 153, 0.12)'
    : isLight ? 'rgba(3, 105, 161, 0.14)' : 'rgba(56, 189, 248, 0.1)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 20) {
    const x = ((lon + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 20) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = isFlora
    ? isLight ? 'rgba(5, 150, 105, 0.3)' : 'rgba(52, 211, 153, 0.25)'
    : isLight ? 'rgba(3, 105, 161, 0.28)' : 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // Continents
  if (isFlora && isLight) {
    ctx.fillStyle = '#dcfce7';
    ctx.strokeStyle = '#15803d';
  } else if (isFlora) {
    ctx.fillStyle = '#14452f';
    ctx.strokeStyle = '#4ade80';
  } else if (isLight) {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0284c7';
  } else {
    ctx.fillStyle = '#163254';
    ctx.strokeStyle = '#38bdf8';
  }
  ctx.lineWidth = isLight ? 2.2 : 1.9;
  ctx.lineJoin = 'round';

  for (const poly of WORLD_POLYGONS) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Stippled relief
  ctx.fillStyle = isFlora
    ? 'rgba(74, 222, 128, 0.14)'
    : isLight ? 'rgba(14, 116, 144, 0.08)' : 'rgba(186, 230, 253, 0.06)';
  for (let i = 0; i < 1000; i += 1) {
    const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const ry = (Math.sin(i * 78.233) * 43758.5453) % 1;
    ctx.fillRect(Math.abs(rx) * w, Math.abs(ry) * h, 2.5, 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createCloudTexture(THREE) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < 120; i += 1) {
    const sx = Math.abs((Math.sin(i * 91.7 + 1.3) * 10000) % 1) * w;
    const sy = Math.abs((Math.sin(i * 37.3 + 4.7) * 10000) % 1) * h;
    const rx = 26 + Math.abs((Math.sin(i * 19.1) * 1000) % 1) * 76;
    const ry = 8 + Math.abs((Math.sin(i * 53.9) * 1000) % 1) * 22;
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rx);
    grad.addColorStop(0, 'rgba(255,255,255,0.34)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.11)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getRealSunDirection(THREE) {
  const now = new Date();
  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
  const sunLon = (12 - utcHours) * 15;
  const dayOfYear = Math.floor(
    (now - new Date(Date.UTC(now.getUTCFullYear(), 0, 0))) / 86400000
  );
  const sunLat = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  return latLonToVec3(THREE, sunLat, sunLon, 6);
}

/**
 * Computes tangent North & East unit vectors on the sphere surface at (lat, lon)
 * so 3D wind vectors can point in the exact real meteorological bearing!
 */
function getSurfaceBasis(THREE, lat, lon) {
  const normal = latLonToVec3(THREE, lat, lon, 1).normalize();
  const northPole = new THREE.Vector3(0, 1, 0);
  const east = new THREE.Vector3().crossVectors(northPole, normal).normalize();
  const north = new THREE.Vector3().crossVectors(normal, east).normalize();
  return { normal, east, north };
}

export async function createWeatherGlobe({
  container,
  tooltipEl,
  cities,
  onSelectCity,
  onAutoRotateChange,
  getCitySummary,
  initialMode = 'dark',
}) {
  if (!container) return null;

  let THREE;
  try {
    THREE = await import('three');
  } catch (err) {
    console.warn('Three.js could not be loaded:', err);
    container.innerHTML =
      '<div class="globe-fallback">Interactive 3D Globe requires Three.js (WebGL). Check network access to enable 3D mode.</div>';
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGL unavailable:', err);
    container.innerHTML =
      '<div class="globe-fallback">WebGL is unavailable in this browser session.</div>';
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);

  const camState = {
    lat: 26,
    lon: -30,
    radius: 3.0,
    targetLat: 26,
    targetLon: -30,
    targetRadius: 3.0,
    velLat: 0,
    velLon: 0,
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0,
    autoRotate: !reducedMotion,
    isDragging: false,
    pointerDownPos: { x: 0, y: 0 },
    lastPointer: { x: 0, y: 0 },
    moved: false,
  };

  let currentMode = initialMode;
  let activeMonitor = 'standard'; // 'standard' | 'precipitation' | 'wind' | 'aqi' | 'flora'
  let activeTheme = 'clear-day';
  let activeEffect = 'sun';
  let activeIsDay = true;
  let latestWeatherMap = new Map();

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, currentMode === 'light' ? 1.65 : 0.95);
  scene.add(ambientLight);

  const sunDir = getRealSunDirection(THREE);
  const sunLight = new THREE.DirectionalLight(0xfffbeb, currentMode === 'light' ? 1.15 : 1.5);
  sunLight.position.copy(sunDir);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
  rimLight.position.set(-5, -2, -4);
  scene.add(rimLight);

  const lightningLight = new THREE.PointLight(0xe0e7ff, 0, 8);
  lightningLight.position.set(1.6, 1.4, 1.8);
  scene.add(lightningLight);

  // Globe Group
  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  const earthTextures = {
    dark: createEarthTexture(THREE, 'dark'),
    light: createEarthTexture(THREE, 'light'),
    'flora-dark': createEarthTexture(THREE, 'flora-dark'),
    'flora-light': createEarthTexture(THREE, 'flora-light'),
  };

  const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
  const earthMat = new THREE.MeshPhongMaterial({
    map: earthTextures[currentMode],
    specular: new THREE.Color(currentMode === 'light' ? 0x38bdf8 : 0x1e3a5f),
    shininess: currentMode === 'light' ? 24 : 18,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  globeGroup.add(earthMesh);

  // Cloud layer
  const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.022, 48, 36);
  const cloudMat = new THREE.MeshPhongMaterial({
    map: createCloudTexture(THREE),
    transparent: true,
    opacity: currentMode === 'light' ? 0.55 : 0.42,
    depthWrite: false,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  globeGroup.add(cloudMesh);

  // Sculptural orbital telemetry ring
  const orbitRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.0032, 12, 128);
  const orbitRingMat = new THREE.MeshBasicMaterial({
    color: currentMode === 'light' ? 0x0284c7 : 0x38bdf8,
    transparent: true,
    opacity: 0.22,
  });
  const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = 0.25;
  globeGroup.add(orbitRing);

  // Celestial Sun/Moon Orb
  const celestialGeo = new THREE.SphereGeometry(0.11, 24, 24);
  const celestialMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9 });
  const celestialOrb = new THREE.Mesh(celestialGeo, celestialMat);
  celestialOrb.position.copy(sunDir.clone().normalize().multiplyScalar(2.15));
  scene.add(celestialOrb);

  // Fresnel Atmospheric Glow Halo
  const haloGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.14, 48, 36);
  const haloUniforms = {
    uColor: { value: new THREE.Color(0x38bdf8) },
    uIntensity: { value: currentMode === 'light' ? 0.45 : 0.78 },
  };
  const haloMat = new THREE.ShaderMaterial({
    uniforms: haloUniforms,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(max(0.0, 0.72 - dot(vNormal, vViewDir)), 2.8);
        gl_FragColor = vec4(uColor, rim * uIntensity);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  globeGroup.add(haloMesh);

  // Volumetric 3D Particle Field
  const PARTICLE_COUNT = 340;
  const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  const particleSeeds = [];
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const r = 1.4 + Math.random() * 2.4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    particlePositions[i * 3 + 1] = r * Math.cos(phi);
    particlePositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    particleSeeds.push({ r, theta, phi, speed: 0.0009 + Math.random() * 0.0024 });
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: currentMode === 'light' ? 0x0284c7 : 0xbae6fd,
    size: 0.032,
    transparent: true,
    opacity: currentMode === 'light' ? 0.45 : 0.72,
    depthWrite: false,
  });
  const weatherParticles = new THREE.Points(particleGeo, particleMat);
  scene.add(weatherParticles);

  // ==========================================================================
  // Base 10 Capital City Beacons
  // ==========================================================================
  const markersGroup = new THREE.Group();
  globeGroup.add(markersGroup);

  const markerMap = new Map();
  const hitMeshes = [];
  const pinGeo = new THREE.SphereGeometry(0.027, 16, 16);
  const hitGeo = new THREE.SphereGeometry(0.082, 12, 12);
  const ringGeo = new THREE.RingGeometry(0.036, 0.056, 28);
  const beamGeo = new THREE.CylinderGeometry(0.004, 0.01, 0.2, 10);

  for (const city of cities) {
    const surfacePos = latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.008);
    const normal = surfacePos.clone().normalize();

    const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.copy(surfacePos);

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.copy(surfacePos);
    hit.userData = { cityId: city.id };
    hitMeshes.push(hit);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.013));
    ring.lookAt(normal.clone().multiplyScalar(2));

    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS + 0.1));
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    beam.visible = false;

    markersGroup.add(pin, hit, ring, beam);
    markerMap.set(city.id, { city, pin, pinMat, hit, ring, ringMat, beam, beamMat, surfacePos, normal });
  }

  // ==========================================================================
  // Dedicated 3D Monitor Layer Groups on the Globe
  // ==========================================================================
  const precipLayerGroup = new THREE.Group();
  const windLayerGroup = new THREE.Group();
  const aqiLayerGroup = new THREE.Group();
  const floraLayerGroup = new THREE.Group();

  precipLayerGroup.visible = false;
  windLayerGroup.visible = false;
  aqiLayerGroup.visible = false;
  floraLayerGroup.visible = false;

  globeGroup.add(precipLayerGroup, windLayerGroup, aqiLayerGroup, floraLayerGroup);

  // Per-city references for dynamic animation
  const precipVisuals = new Map();
  const windVisuals = new Map();
  const windJetStreams = [];
  const aqiVisuals = new Map();
  const floraVisuals = new Map();

  // Build global animated 3D jet-stream bands for Wind Monitor
  const jetLatitudes = [52, 34, 12, -24, -44];
  for (let j = 0; j < jetLatitudes.length; j += 1) {
    const lat = jetLatitudes[j];
    const pts = [];
    const segs = 90;
    const alt = GLOBE_RADIUS + 0.055 + (j % 2) * 0.025;
    for (let s = 0; s <= segs; s += 1) {
      const lon = -180 + (s / segs) * 360;
      const waveLat = lat + Math.sin((lon * Math.PI) / 45 + j * 1.4) * 5.5;
      pts.push(latLonToVec3(THREE, waveLat, lon, alt));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: j % 2 === 0 ? 0x38bdf8 : 0xf59e0b,
      transparent: true,
      opacity: 0.42,
    });
    const line = new THREE.Line(geo, mat);
    windLayerGroup.add(line);
    windJetStreams.push({ line, speed: (j % 2 === 0 ? 1 : -0.7) * (0.002 + j * 0.0004) });
  }

  // Build per-city 3D meshes for all 4 monitor layers
  const rippleGeo = new THREE.RingGeometry(0.045, 0.068, 32);
  const rainColGeo = new THREE.CylinderGeometry(0.018, 0.036, 1, 14, 1, true);
  const aqiDomeGeo = new THREE.SphereGeometry(0.11, 20, 14);
  const aqiSpireGeo = new THREE.CylinderGeometry(0.007, 0.024, 1, 12);
  const floraConeGeo = new THREE.ConeGeometry(0.034, 0.14, 7);
  const floraCrownGeo = new THREE.ConeGeometry(0.024, 0.1, 7);
  const stormRingGeo = new THREE.TorusGeometry(0.075, 0.006, 8, 28);
  const windShaftGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8);
  const windHeadGeo = new THREE.ConeGeometry(0.016, 0.04, 10);

  for (const city of cities) {
    const m = markerMap.get(city.id);
    const { normal } = m;
    const up = new THREE.Vector3(0, 1, 0);
    const surfaceQuat = new THREE.Quaternion().setFromUnitVectors(up, normal);

    // 1. PRECIPITATION LAYER: pulsing rain ripple + translucent rain column
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const ripple = new THREE.Mesh(rippleGeo, rippleMat);
    ripple.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.016));
    ripple.lookAt(normal.clone().multiplyScalar(2));

    const colMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rainCol = new THREE.Mesh(rainColGeo, colMat);
    rainCol.quaternion.copy(surfaceQuat);
    precipLayerGroup.add(ripple, rainCol);
    precipVisuals.set(city.id, { ripple, rippleMat, rainCol, colMat, prob: 0, normal });

    // 2. WIND & STORM LAYER: 3D directional arrow + storm warning torus
    const arrowGroup = new THREE.Group();
    const shaftMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const shaft = new THREE.Mesh(windShaftGeo, shaftMat);
    shaft.position.y = 0.07;
    const head = new THREE.Mesh(windHeadGeo, headMat);
    head.position.y = 0.155;
    arrowGroup.add(shaft, head);
    arrowGroup.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.032));

    const stormMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
    });
    const stormRing = new THREE.Mesh(stormRingGeo, stormMat);
    stormRing.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.022));
    stormRing.lookAt(normal.clone().multiplyScalar(2));
    stormRing.visible = false;

    windLayerGroup.add(arrowGroup, stormRing);
    windVisuals.set(city.id, { arrowGroup, shaftMat, headMat, stormRing, stormMat, isStorm: false, speed: 10 });

    // 3. AQI LAYER: translucent glowing smog dome + thermal spire (redder & bigger where AQI is worse)
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(aqiDomeGeo, domeMat);
    dome.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.005));

    const spireMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
    });
    const spire = new THREE.Mesh(aqiSpireGeo, spireMat);
    spire.quaternion.copy(surfaceQuat);

    aqiLayerGroup.add(dome, spire);
    aqiVisuals.set(city.id, { dome, domeMat, spire, spireMat, usAqi: 40, normal });

    // 4. FLORA LAYER: lush emerald 2-tier 3D botanical canopy cluster
    const floraGroup = new THREE.Group();
    const baseConeMat = new THREE.MeshPhongMaterial({
      color: 0x16a34a,
      emissive: 0x064e3b,
      shininess: 30,
    });
    const topConeMat = new THREE.MeshPhongMaterial({
      color: 0x4ade80,
      emissive: 0x14532d,
      shininess: 40,
    });
    const baseCone = new THREE.Mesh(floraConeGeo, baseConeMat);
    baseCone.position.y = 0.065;
    const topCone = new THREE.Mesh(floraCrownGeo, topConeMat);
    topCone.position.y = 0.135;
    floraGroup.add(baseCone, topCone);
    floraGroup.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.005));
    floraGroup.quaternion.copy(surfaceQuat);

    floraLayerGroup.add(floraGroup);
    floraVisuals.set(city.id, { floraGroup, baseConeMat, topConeMat, vitality: 70 });
  }

  // Animated geodesic arc
  let activeArc = null;
  let arcProgress = 1;
  const arcTotalPts = 64;
  let selectedCityId = cities[0]?.id || null;
  let hoveredCityId = null;
  let externalHoverId = null;

  function buildFlightArc(fromId, toId) {
    if (activeArc) {
      globeGroup.remove(activeArc);
      activeArc.geometry.dispose();
      activeArc.material.dispose();
      activeArc = null;
    }
    if (!fromId || !toId || fromId === toId) return;
    const fromM = markerMap.get(fromId);
    const toM = markerMap.get(toId);
    if (!fromM || !toM) return;

    const p0 = fromM.surfacePos.clone();
    const p1 = toM.surfacePos.clone();
    const dist = p0.distanceTo(p1);
    const mid = p0
      .clone()
      .add(p1)
      .multiplyScalar(0.5)
      .normalize()
      .multiplyScalar(GLOBE_RADIUS + 0.24 + dist * 0.22);

    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const pts = curve.getPoints(arcTotalPts);
    const arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
    arcGeo.setDrawRange(0, 2);
    const arcMat = new THREE.LineBasicMaterial({
      color: activeMonitor === 'flora' ? 0x4ade80 : currentMode === 'light' ? 0x0284c7 : 0xfbbf24,
      transparent: true,
      opacity: 0.9,
    });
    activeArc = new THREE.Line(arcGeo, arcMat);
    arcProgress = 0;
    globeGroup.add(activeArc);
  }

  function applyMonitorVisualStyling() {
    precipLayerGroup.visible = activeMonitor === 'precipitation';
    windLayerGroup.visible = activeMonitor === 'wind';
    aqiLayerGroup.visible = activeMonitor === 'aqi';
    floraLayerGroup.visible = activeMonitor === 'flora';

    const isLight = currentMode === 'light';
    const texKey = activeMonitor === 'flora' ? (isLight ? 'flora-light' : 'flora-dark') : currentMode;
    earthMat.map = earthTextures[texKey];
    earthMat.specular.setHex(activeMonitor === 'flora' ? 0x22c55e : isLight ? 0x38bdf8 : 0x1e3a5f);
    earthMat.needsUpdate = true;

    // Cloud & atmosphere tuning per monitor
    if (activeMonitor === 'precipitation') {
      cloudMat.opacity = isLight ? 0.72 : 0.62;
      haloUniforms.uColor.value.setHex(0x0ea5e9);
      orbitRingMat.color.setHex(0x0ea5e9);
      particleMat.color.setHex(isLight ? 0x0284c7 : 0x7dd3fc);
      particleMat.size = 0.036;
    } else if (activeMonitor === 'wind') {
      cloudMat.opacity = isLight ? 0.45 : 0.35;
      haloUniforms.uColor.value.setHex(0xf59e0b);
      orbitRingMat.color.setHex(0xf59e0b);
      particleMat.color.setHex(isLight ? 0xd97706 : 0xfde68a);
      particleMat.size = 0.032;
    } else if (activeMonitor === 'aqi') {
      cloudMat.opacity = isLight ? 0.25 : 0.2;
      haloUniforms.uColor.value.setHex(0xef4444);
      orbitRingMat.color.setHex(0xef4444);
      particleMat.color.setHex(isLight ? 0xdc2626 : 0xfca5a5);
      particleMat.size = 0.036;
    } else if (activeMonitor === 'flora') {
      cloudMat.opacity = isLight ? 0.36 : 0.26;
      haloUniforms.uColor.value.setHex(0x22c55e);
      orbitRingMat.color.setHex(0x22c55e);
      particleMat.color.setHex(isLight ? 0x15803d : 0x86efac);
      particleMat.size = 0.038;
    } else {
      cloudMat.opacity = isLight ? 0.55 : 0.42;
      haloUniforms.uColor.value.setHex(themeToHaloColor(activeTheme));
      orbitRingMat.color.setHex(isLight ? 0x0284c7 : 0x38bdf8);
      particleMat.size = 0.03;
      if (activeEffect === 'rain' || activeEffect === 'storm') {
        particleMat.color.setHex(isLight ? 0x2563eb : 0x93c5fd);
      } else if (activeEffect === 'snow') {
        particleMat.color.setHex(isLight ? 0x0284c7 : 0xf1f5f9);
      } else if (activeEffect === 'stars') {
        particleMat.color.setHex(isLight ? 0x4f46e5 : 0xe0e7ff);
      } else {
        particleMat.color.setHex(isLight ? 0x0284c7 : 0xfde68a);
      }
    }

    if (activeArc) {
      activeArc.material.color.setHex(
        activeMonitor === 'flora'
          ? 0x4ade80
          : activeMonitor === 'aqi'
            ? 0xf87171
            : isLight
              ? 0x0284c7
              : 0xfbbf24
      );
    }

    // Re-color base beacons according to active monitor
    syncWeatherVisuals();
  }

  function syncWeatherVisuals() {
    for (const [id, marker] of markerMap.entries()) {
      const data = latestWeatherMap.get(id);
      if (!data) continue;

      const today = data.daily[0];
      const maxProb24 = Math.max(
        today?.precipProbMax ?? 0,
        ...data.hourly.map((h) => h.precipProb ?? 0)
      );
      const usAqi = data.aqi?.usAqi ?? 42;
      const vitality = data.flora?.vitality ?? 65;
      const windSpeed = data.current.windSpeedKmh ?? 0;
      const windGusts = data.current.windGustsKmh ?? 0;
      const windDeg = data.current.windDirectionDeg ?? 0;
      const isStorm = [82, 95, 96, 99].includes(data.current.weatherCode) || windGusts >= 38 || windSpeed >= 26;

      // Base marker color
      let pinHex = tempToHex(data.current.tempC);
      if (activeMonitor === 'precipitation') pinHex = precipToHex(maxProb24);
      else if (activeMonitor === 'wind') pinHex = isStorm ? 0xf97316 : windSpeed >= 15 ? 0x38bdf8 : 0x22c55e;
      else if (activeMonitor === 'aqi') pinHex = aqiToHex(usAqi);
      else if (activeMonitor === 'flora') pinHex = floraToHex(vitality);

      marker.pinMat.color.setHex(pinHex);
      marker.ringMat.color.setHex(pinHex);
      marker.beamMat.color.setHex(activeMonitor === 'standard' ? 0xfbbf24 : pinHex);

      // Update Precipitation 3D layer
      const pv = precipVisuals.get(id);
      if (pv) {
        pv.prob = maxProb24;
        const pHex = precipToHex(maxProb24);
        pv.rippleMat.color.setHex(pHex);
        pv.colMat.color.setHex(pHex);
        const colH = 0.04 + (maxProb24 / 100) * 0.28;
        pv.rainCol.scale.set(0.6 + (maxProb24 / 100) * 0.9, colH, 0.6 + (maxProb24 / 100) * 0.9);
        pv.rainCol.position.copy(
          latLonToVec3(THREE, marker.city.lat, marker.city.lon, GLOBE_RADIUS + colH / 2 + 0.01)
        );
        pv.colMat.opacity = 0.16 + (maxProb24 / 100) * 0.55;
      }

      // Update Wind & Storm 3D layer
      const wv = windVisuals.get(id);
      if (wv) {
        wv.isStorm = isStorm;
        wv.speed = windSpeed;
        const { east, north } = getSurfaceBasis(THREE, marker.city.lat, marker.city.lon);
        // Meteorological wind direction is where wind comes FROM; flow goes toward deg + 180
        const flowRad = ((windDeg + 180) % 360) * DEG2RAD;
        const flowDir = new THREE.Vector3()
          .addScaledVector(north, Math.cos(flowRad))
          .addScaledVector(east, Math.sin(flowRad))
          .normalize();
        wv.arrowGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), flowDir);
        const windScale = 0.72 + Math.min(windSpeed / 36, 1.35);
        wv.arrowGroup.scale.setScalar(windScale);
        const wHex = isStorm ? 0xef4444 : windSpeed >= 18 ? 0xf59e0b : 0x38bdf8;
        wv.shaftMat.color.setHex(wHex);
        wv.headMat.color.setHex(isStorm ? 0xfbbf24 : 0xe0f2fe);
        wv.stormRing.visible = isStorm;
        wv.stormMat.color.setHex(windGusts >= 50 || [95, 96, 99].includes(data.current.weatherCode) ? 0xef4444 : 0xf59e0b);
      }

      // Update AQI 3D layer (more red & larger where AQI is worse!)
      const av = aqiVisuals.get(id);
      if (av) {
        av.usAqi = usAqi;
        const aHex = aqiToHex(usAqi);
        const severity = Math.min(1, usAqi / 220);
        av.domeMat.color.setHex(aHex);
        av.domeMat.opacity = 0.18 + severity * 0.44;
        const domeScale = 0.45 + severity * 1.45;
        av.dome.scale.setScalar(domeScale);

        const spireH = 0.04 + severity * 0.34;
        av.spireMat.color.setHex(aHex);
        av.spire.scale.set(0.7 + severity * 0.7, spireH, 0.7 + severity * 0.7);
        av.spire.position.copy(
          latLonToVec3(THREE, marker.city.lat, marker.city.lon, GLOBE_RADIUS + spireH / 2 + 0.008)
        );
      }

      // Update Flora 3D layer
      const fv = floraVisuals.get(id);
      if (fv) {
        fv.vitality = vitality;
        const fScale = 0.55 + (vitality / 100) * 1.15;
        fv.floraGroup.scale.setScalar(fScale);
        const fHex = floraToHex(vitality);
        fv.baseConeMat.color.setHex(fHex);
        fv.topConeMat.color.setHex(vitality >= 60 ? 0x4ade80 : vitality >= 45 ? 0xa3e635 : 0xfbbf24);
      }
    }
  }

  function focusCity(cityId, { animate = true, drawArc = true } = {}) {
    const entry = markerMap.get(cityId);
    if (!entry) return;
    const prevId = selectedCityId;
    selectedCityId = cityId;

    if (drawArc && prevId && prevId !== cityId) {
      buildFlightArc(prevId, cityId);
    }

    for (const [id, m] of markerMap.entries()) {
      const isSel = id === cityId;
      m.beam.visible = isSel && activeMonitor === 'standard';
      m.pin.scale.setScalar(isSel ? 1.6 : 1);
      m.ring.scale.setScalar(isSel ? 1.35 : 0.9);
    }

    camState.targetLat = Math.max(-68, Math.min(68, entry.city.lat));
    camState.targetLon = entry.city.lon;
    if (!animate) {
      camState.lat = camState.targetLat;
      camState.lon = camState.targetLon;
    }
  }

  // Raycaster + Pointer Interaction
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-10, -10);

  function updatePointerNDC(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return rect;
  }

  function updateTooltip(clientX, clientY, rect) {
    if (!tooltipEl) return;
    if (!hoveredCityId) {
      tooltipEl.hidden = true;
      return;
    }
    const summary = getCitySummary?.(hoveredCityId);
    if (!summary) {
      tooltipEl.hidden = true;
      return;
    }
    tooltipEl.innerHTML = `
      <div class="globe-tooltip__title">${summary.name}</div>
      <div class="globe-tooltip__meta">${summary.primary}</div>
      <div class="globe-tooltip__sub">${summary.secondary}</div>
    `;
    const x = Math.min(Math.max(clientX - rect.left + 16, 12), rect.width - 196);
    const y = Math.min(Math.max(clientY - rect.top - 14, 12), rect.height - 84);
    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
    tooltipEl.hidden = false;
  }

  const dom = renderer.domElement;

  dom.addEventListener('pointerdown', (e) => {
    camState.isDragging = true;
    camState.moved = false;
    if (camState.autoRotate) {
      camState.autoRotate = false;
      onAutoRotateChange?.(false);
    }
    camState.pointerDownPos = { x: e.clientX, y: e.clientY };
    camState.lastPointer = { x: e.clientX, y: e.clientY };
    dom.setPointerCapture(e.pointerId);
    dom.style.cursor = 'grabbing';
  });

  dom.addEventListener('pointermove', (e) => {
    const rect = updatePointerNDC(e.clientX, e.clientY);
    camState.targetParallaxX = pointerNDC.x * 0.14;
    camState.targetParallaxY = pointerNDC.y * 0.1;

    if (camState.isDragging) {
      const dx = e.clientX - camState.lastPointer.x;
      const dy = e.clientY - camState.lastPointer.y;
      if (Math.hypot(e.clientX - camState.pointerDownPos.x, e.clientY - camState.pointerDownPos.y) > 4) {
        camState.moved = true;
      }
      camState.targetLon -= dx * 0.34;
      camState.targetLat = Math.max(-75, Math.min(75, camState.targetLat + dy * 0.28));
      camState.velLon = -dx * 0.14;
      camState.velLat = dy * 0.1;
      camState.lastPointer = { x: e.clientX, y: e.clientY };
      if (tooltipEl) tooltipEl.hidden = true;
      return;
    }

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      hoveredCityId = hits[0].object.userData.cityId;
      dom.style.cursor = 'pointer';
      updateTooltip(e.clientX, e.clientY, rect);
    } else {
      hoveredCityId = null;
      dom.style.cursor = 'grab';
      if (tooltipEl) tooltipEl.hidden = true;
    }
  });

  dom.addEventListener('pointerup', (e) => {
    const wasClick = !camState.moved;
    camState.isDragging = false;
    if (dom.hasPointerCapture(e.pointerId)) {
      dom.releasePointerCapture(e.pointerId);
    }
    dom.style.cursor = hoveredCityId ? 'pointer' : 'grab';

    if (wasClick) {
      updatePointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const clickedId = hits[0].object.userData.cityId;
        focusCity(clickedId, { animate: true, drawArc: true });
        onSelectCity?.(clickedId);
      }
    }
  });

  dom.addEventListener('pointerleave', () => {
    hoveredCityId = null;
    camState.targetParallaxX = 0;
    camState.targetParallaxY = 0;
    if (tooltipEl) tooltipEl.hidden = true;
  });

  dom.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camState.targetRadius = Math.max(1.75, Math.min(4.6, camState.targetRadius + e.deltaY * 0.0018));
    },
    { passive: false }
  );

  function resize() {
    const w = container.clientWidth || 420;
    const h = container.clientHeight || 320;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  function shortestAngleDelta(fromDeg, toDeg) {
    let diff = ((toDeg - fromDeg + 540) % 360) - 180;
    if (diff < -180) diff += 360;
    return diff;
  }

  let rafId = null;
  let clockT = 0;

  function animate() {
    clockT += 0.016;

    if (!camState.isDragging) {
      if (camState.autoRotate && !reducedMotion) {
        camState.targetLon += 0.095;
      } else {
        camState.targetLon += camState.velLon;
        camState.targetLat = Math.max(-75, Math.min(75, camState.targetLat + camState.velLat));
        camState.velLon *= 0.9;
        camState.velLat *= 0.9;
      }
    }

    camState.lat += (camState.targetLat - camState.lat) * 0.085;
    camState.lon += shortestAngleDelta(camState.lon, camState.targetLon) * 0.085;
    camState.radius += (camState.targetRadius - camState.radius) * 0.1;
    camState.parallaxX += (camState.targetParallaxX - camState.parallaxX) * 0.06;
    camState.parallaxY += (camState.targetParallaxY - camState.parallaxY) * 0.06;

    const camPos = latLonToVec3(THREE, camState.lat, camState.lon, camState.radius);
    camera.position.set(camPos.x + camState.parallaxX, camPos.y + camState.parallaxY, camPos.z);
    camera.lookAt(0, 0, 0);

    if (activeArc && arcProgress < 1) {
      arcProgress = Math.min(1, arcProgress + 0.045);
      activeArc.geometry.setDrawRange(0, Math.max(2, Math.floor(arcProgress * (arcTotalPts + 1))));
    }

    if (!reducedMotion) {
      cloudMesh.rotation.y += activeMonitor === 'wind' ? 0.0018 : 0.00055;
      orbitRing.rotation.z += 0.0008;

      // Animate monitor-specific 3D elements
      if (activeMonitor === 'precipitation') {
        let idx = 0;
        for (const pv of precipVisuals.values()) {
          const phase = (clockT * (0.7 + pv.prob / 100) + idx * 0.6) % 1;
          const sc = 0.7 + phase * (1.2 + (pv.prob / 100) * 1.4);
          pv.ripple.scale.setScalar(sc);
          pv.rippleMat.opacity = (1 - phase) * (0.25 + (pv.prob / 100) * 0.65);
          idx += 1;
        }
      } else if (activeMonitor === 'wind') {
        for (const js of windJetStreams) {
          js.line.rotation.y += js.speed;
        }
        for (const wv of windVisuals.values()) {
          if (wv.isStorm) {
            const p = 0.95 + Math.sin(clockT * 6) * 0.25;
            wv.stormRing.scale.setScalar(p);
          }
        }
      } else if (activeMonitor === 'aqi') {
        let idx = 0;
        for (const av of aqiVisuals.values()) {
          const sev = Math.min(1, av.usAqi / 200);
          const pulse = 1 + Math.sin(clockT * (2.5 + sev * 3) + idx) * (0.06 + sev * 0.12);
          const base = 0.45 + sev * 1.45;
          av.dome.scale.setScalar(base * pulse);
          idx += 1;
        }
      } else if (activeMonitor === 'flora') {
        let idx = 0;
        for (const fv of floraVisuals.values()) {
          const sway = Math.sin(clockT * 1.8 + idx) * 0.03;
          fv.floraGroup.scale.y = (0.55 + (fv.vitality / 100) * 1.15) * (1 + sway);
          idx += 1;
        }
      }

      // Storm lightning flicker (in standard storm OR wind monitor)
      const shouldLightning = activeEffect === 'storm' || (activeMonitor === 'wind' && Math.random() > 0.985);
      if (shouldLightning && Math.random() > 0.982) {
        lightningLight.intensity = 2.6;
      } else {
        lightningLight.intensity *= 0.84;
      }

      // 3D Particle motion per monitor/weather
      const posArr = particleGeo.attributes.position.array;
      const modeRain = activeMonitor === 'precipitation' || activeEffect === 'rain' || activeEffect === 'storm';
      const modeWind = activeMonitor === 'wind';
      const modeFlora = activeMonitor === 'flora';

      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const s = particleSeeds[i];
        if (modeRain) {
          posArr[i * 3 + 1] -= activeEffect === 'storm' ? 0.028 : 0.018;
          if (posArr[i * 3 + 1] < -2.6) posArr[i * 3 + 1] = 2.6;
        } else if (modeWind) {
          s.theta += s.speed * 4.5;
          posArr[i * 3] = s.r * Math.sin(s.phi) * Math.cos(s.theta);
          posArr[i * 3 + 2] = s.r * Math.sin(s.phi) * Math.sin(s.theta);
        } else if (modeFlora) {
          s.theta += s.speed * 1.1;
          posArr[i * 3] = s.r * Math.sin(s.phi) * Math.cos(s.theta);
          posArr[i * 3 + 1] += Math.sin(clockT + i) * 0.0025;
          posArr[i * 3 + 2] = s.r * Math.sin(s.phi) * Math.sin(s.theta);
        } else if (activeEffect === 'snow') {
          posArr[i * 3 + 1] -= 0.0055;
          posArr[i * 3] += Math.sin(clockT + i) * 0.0014;
          if (posArr[i * 3 + 1] < -2.6) posArr[i * 3 + 1] = 2.6;
        } else {
          s.theta += s.speed;
          posArr[i * 3] = s.r * Math.sin(s.phi) * Math.cos(s.theta);
          posArr[i * 3 + 2] = s.r * Math.sin(s.phi) * Math.sin(s.theta);
        }
      }
      particleGeo.attributes.position.needsUpdate = true;
      weatherParticles.rotation.y += modeWind ? 0.003 : 0.00075;

      // Pulse selected & hovered beacons
      for (const [id, m] of markerMap.entries()) {
        if (id === selectedCityId) {
          const pulse = 1.25 + Math.sin(clockT * 4.2) * 0.38;
          m.ring.scale.setScalar(pulse);
          m.ringMat.opacity = 0.55 + Math.sin(clockT * 4.2) * 0.35;
        } else if (id === externalHoverId || id === hoveredCityId) {
          const pulse = 1.45 + Math.sin(clockT * 7) * 0.25;
          m.ring.scale.setScalar(pulse);
          m.pin.scale.setScalar(1.4);
          m.ringMat.opacity = 0.95;
        } else {
          m.ring.scale.setScalar(0.9);
          m.pin.scale.setScalar(1.0);
          m.ringMat.opacity = 0.7;
        }
      }
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }

  if (selectedCityId) {
    focusCity(selectedCityId, { animate: false, drawArc: false });
  }
  animate();

  return {
    focusCity(cityId) {
      focusCity(cityId, { animate: true, drawArc: true });
    },
    highlightCity(cityId) {
      externalHoverId = cityId || null;
      if (cityId && markerMap.has(cityId) && !camState.isDragging) {
        const entry = markerMap.get(cityId);
        camState.targetLat = Math.max(-68, Math.min(68, entry.city.lat));
        camState.targetLon = entry.city.lon;
      }
    },
    updateWeatherData(weatherById) {
      latestWeatherMap = weatherById;
      syncWeatherVisuals();
    },
    setMonitor(monitorId) {
      activeMonitor = monitorId || 'standard';
      for (const [id, m] of markerMap.entries()) {
        m.beam.visible = id === selectedCityId && activeMonitor === 'standard';
      }
      applyMonitorVisualStyling();
    },
    setAtmosphere(theme, effect, isDay = true) {
      activeTheme = theme;
      activeEffect = effect || 'sun';
      activeIsDay = isDay;
      celestialMat.color.setHex(isDay ? 0xfde047 : 0xc7d2fe);
      applyMonitorVisualStyling();
    },
    setMode(mode) {
      currentMode = mode === 'light' ? 'light' : 'dark';
      const isLight = currentMode === 'light';
      ambientLight.intensity = isLight ? 1.65 : 0.95;
      sunLight.intensity = isLight ? 1.15 : 1.5;
      haloUniforms.uIntensity.value = isLight ? 0.45 : 0.78;
      particleMat.opacity = isLight ? 0.45 : 0.72;
      applyMonitorVisualStyling();
    },
    setViewPreset(preset) {
      camState.targetRadius = preset === 'explore' ? 2.55 : 3.0;
    },
    toggleAutoRotate() {
      camState.autoRotate = !camState.autoRotate;
      return camState.autoRotate;
    },
    isAutoRotating() {
      return camState.autoRotate;
    },
    zoomIn() {
      camState.targetRadius = Math.max(1.75, camState.targetRadius - 0.42);
    },
    zoomOut() {
      camState.targetRadius = Math.min(4.6, camState.targetRadius + 0.42);
    },
    resetView() {
      camState.targetRadius = 3.0;
      if (selectedCityId) focusCity(selectedCityId, { animate: true, drawArc: false });
    },
    resize,
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    },
  };
}
