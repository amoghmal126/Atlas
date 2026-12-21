/**
 * Interactive Three.js 3D Global Weather Stage
 * - Full-viewport / interactive WebGL Earth with procedural Light & Dark cartographic textures
 * - Real-time UTC solar lighting + orbiting 3D Sun/Moon celestial body + Fresnel atmosphere shader
 * - Drifting cloud shell + 3D volumetric weather particles (rain, storm + lightning pulse, snow, stars, clouds, solar motes)
 * - 10 clickable, hoverable temperature-coded 3D capital beacons with sidebar hover sync & geodesic flight arcs
 * - Smooth camera framing presets ('focus', 'overview', 'explore'), drag-to-orbit inertia, wheel zoom, and subtle mouse parallax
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

function themeToHaloColor(theme) {
  switch (theme) {
    case 'clear-day':
      return 0x38bdf8;
    case 'clear-night':
      return 0x818cf8;
    case 'cloudy-day':
    case 'cloudy-night':
      return 0x94a3b8;
    case 'rain':
      return 0x3b82f6;
    case 'storm':
      return 0xa855f7;
    case 'snow':
      return 0xbae6fd;
    case 'fog':
      return 0xcbd5e1;
    default:
      return 0x38bdf8;
  }
}

function createEarthTexture(THREE, mode) {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const isLight = mode === 'light';

  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  if (isLight) {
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

  // Subtle architectural graticule
  ctx.strokeStyle = isLight ? 'rgba(3, 105, 161, 0.14)' : 'rgba(56, 189, 248, 0.1)';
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
  ctx.strokeStyle = isLight ? 'rgba(3, 105, 161, 0.28)' : 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // Landmasses
  ctx.fillStyle = isLight ? '#f8fafc' : '#163254';
  ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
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

  // Subtle stippled relief
  ctx.fillStyle = isLight ? 'rgba(14, 116, 144, 0.08)' : 'rgba(186, 230, 253, 0.06)';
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
 * Initializes the interactive Three.js 3D Weather Stage.
 */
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

  // Lighting
  let currentMode = initialMode;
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

  // Globe Assembly
  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  const earthTextures = {
    dark: createEarthTexture(THREE, 'dark'),
    light: createEarthTexture(THREE, 'light'),
  };
  const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
  const earthMat = new THREE.MeshPhongMaterial({
    map: earthTextures[currentMode],
    specular: new THREE.Color(currentMode === 'light' ? 0x38bdf8 : 0x1e3a5f),
    shininess: currentMode === 'light' ? 24 : 18,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  globeGroup.add(earthMesh);

  // Drifting clouds
  const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.022, 48, 36);
  const cloudMat = new THREE.MeshPhongMaterial({
    map: createCloudTexture(THREE),
    transparent: true,
    opacity: currentMode === 'light' ? 0.55 : 0.42,
    depthWrite: false,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  globeGroup.add(cloudMesh);

  // Sculptural thin orbital telemetry ring around Earth
  const orbitRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.0032, 12, 128);
  const orbitRingMat = new THREE.MeshBasicMaterial({
    color: currentMode === 'light' ? 0x0284c7 : 0x38bdf8,
    transparent: true,
    opacity: currentMode === 'light' ? 0.24 : 0.22,
  });
  const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = 0.25;
  globeGroup.add(orbitRing);

  // Distant celestial Sun / Moon orb
  const celestialGeo = new THREE.SphereGeometry(0.11, 24, 24);
  const celestialMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.9,
  });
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

  // Volumetric 3D Weather Particle Field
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
    particleSeeds.push({
      r,
      theta,
      phi,
      speed: 0.0009 + Math.random() * 0.0024,
    });
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: currentMode === 'light' ? 0x0284c7 : 0xbae6fd,
    size: 0.03,
    transparent: true,
    opacity: currentMode === 'light' ? 0.45 : 0.72,
    depthWrite: false,
  });
  const weatherParticles = new THREE.Points(particleGeo, particleMat);
  scene.add(weatherParticles);

  // 10 Capital City 3D Markers
  const markersGroup = new THREE.Group();
  globeGroup.add(markersGroup);

  const markerMap = new Map();
  const hitMeshes = [];
  const pinGeo = new THREE.SphereGeometry(0.027, 16, 16);
  const hitGeo = new THREE.SphereGeometry(0.078, 12, 12);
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

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS + 0.1));
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    beam.visible = false;

    markersGroup.add(pin, hit, ring, beam);
    markerMap.set(city.id, { city, pin, pinMat, hit, ring, ringMat, beam, beamMat, surfacePos });
  }

  // Animated geodesic arc between capitals
  let activeArc = null;
  let arcProgress = 1;
  let arcTotalPts = 64;
  let selectedCityId = cities[0]?.id || null;
  let hoveredCityId = null;
  let externalHoverId = null;
  let activeEffect = 'sun';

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
      color: currentMode === 'light' ? 0x0284c7 : 0xfbbf24,
      transparent: true,
      opacity: 0.9,
    });
    activeArc = new THREE.Line(arcGeo, arcMat);
    arcProgress = 0;
    globeGroup.add(activeArc);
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
      m.beam.visible = isSel;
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
      <div class="globe-tooltip__meta">${summary.temp} • ${summary.condition}</div>
      <div class="globe-tooltip__sub">${summary.country} • ${summary.time}</div>
    `;
    const x = Math.min(Math.max(clientX - rect.left + 16, 12), rect.width - 190);
    const y = Math.min(Math.max(clientY - rect.top - 14, 12), rect.height - 80);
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

    // Subtle global mouse parallax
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
    camera.position.set(
      camPos.x + camState.parallaxX,
      camPos.y + camState.parallaxY,
      camPos.z
    );
    camera.lookAt(0, 0, 0);

    // Animate geodesic flight arc draw-in
    if (activeArc && arcProgress < 1) {
      arcProgress = Math.min(1, arcProgress + 0.045);
      activeArc.geometry.setDrawRange(0, Math.max(2, Math.floor(arcProgress * (arcTotalPts + 1))));
    }

    if (!reducedMotion) {
      cloudMesh.rotation.y += 0.00055;
      orbitRing.rotation.z += 0.0008;
      weatherParticles.rotation.y += activeEffect === 'storm' ? 0.0026 : 0.00075;

      // Subtle lightning flicker during storms
      if (activeEffect === 'storm' && Math.random() > 0.985) {
        lightningLight.intensity = 2.4;
      } else {
        lightningLight.intensity *= 0.84;
      }

      const posArr = particleGeo.attributes.position.array;
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const s = particleSeeds[i];
        if (activeEffect === 'rain' || activeEffect === 'storm') {
          posArr[i * 3 + 1] -= activeEffect === 'storm' ? 0.026 : 0.015;
          if (posArr[i * 3 + 1] < -2.6) posArr[i * 3 + 1] = 2.6;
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

      // Pulse selected city & highlighted city rings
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
      for (const [id, marker] of markerMap.entries()) {
        const data = weatherById.get(id);
        if (!data) continue;
        const hex = tempToHex(data.current.tempC);
        marker.pinMat.color.setHex(hex);
        marker.ringMat.color.setHex(hex);
      }
    },
    setAtmosphere(theme, effect, isDay = true) {
      activeEffect = effect || 'sun';
      const isLight = currentMode === 'light';
      haloUniforms.uColor.value.setHex(themeToHaloColor(theme));
      celestialMat.color.setHex(isDay ? 0xfde047 : 0xc7d2fe);

      if (effect === 'rain' || effect === 'storm') {
        particleMat.color.setHex(isLight ? 0x2563eb : 0x93c5fd);
      } else if (effect === 'snow') {
        particleMat.color.setHex(isLight ? 0x0284c7 : 0xf1f5f9);
      } else if (effect === 'stars') {
        particleMat.color.setHex(isLight ? 0x4f46e5 : 0xe0e7ff);
      } else {
        particleMat.color.setHex(isLight ? 0x0284c7 : 0xfde68a);
      }
    },
    setMode(mode) {
      currentMode = mode === 'light' ? 'light' : 'dark';
      const isLight = currentMode === 'light';
      earthMat.map = earthTextures[currentMode];
      earthMat.specular.setHex(isLight ? 0x38bdf8 : 0x1e3a5f);
      earthMat.shininess = isLight ? 24 : 18;
      earthMat.needsUpdate = true;

      ambientLight.intensity = isLight ? 1.65 : 0.95;
      sunLight.intensity = isLight ? 1.15 : 1.5;
      cloudMat.opacity = isLight ? 0.55 : 0.42;
      orbitRingMat.color.setHex(isLight ? 0x0284c7 : 0x38bdf8);
      orbitRingMat.opacity = isLight ? 0.24 : 0.22;
      haloUniforms.uIntensity.value = isLight ? 0.45 : 0.78;
      particleMat.opacity = isLight ? 0.45 : 0.72;
      if (activeArc) {
        activeArc.material.color.setHex(isLight ? 0x0284c7 : 0xfbbf24);
      }
    },
    setViewPreset(preset) {
      if (preset === 'explore') {
        camState.targetRadius = 2.55;
      } else {
        camState.targetRadius = 3.0;
      }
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
