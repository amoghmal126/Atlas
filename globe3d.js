/**
 * Interactive Three.js 3D Global Weather Atlas
 * - Procedural dual-mode (Dark / Light) Earth canvas texture with world continents & graticule
 * - Real-time UTC solar lighting + custom GLSL Fresnel atmospheric halo
 * - Orbiting cloud sphere & 3D weather particle field matching the active city's live weather
 * - 10 clickable, hoverable temperature-coded 3D capital markers with animated flight arcs
 * - Smooth drag-to-orbit with inertia, wheel/button zoom, and spherical fly-to transitions
 */

const DEG2RAD = Math.PI / 180;
const GLOBE_RADIUS = 1;

// Simplified accurate world landmass polygons ([lon, lat] pairs) for procedural crisp Earth map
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
  // Asia (mainland)
  [[27,41],[36,37],[35,31],[40,21],[44,13],[53,16],[59,22],[56,26],[49,30],[60,25],[68,24],[73,19],[77,8],[81,16],[88,22],[93,21],[98,16],[100,7],[104,2],[105,10],[109,13],[108,21],[116,23],[121,25],[122,31],[120,36],[124,40],[129,35],[130,42],[135,44],[141,52],[138,56],[150,60],[162,60],[170,66],[180,68],[160,70],[135,72],[105,76],[82,73],[68,70],[60,68],[60,55],[48,47],[40,43],[36,41]],
  // Japan
  [[130,31],[132,33],[136,34],[140,36],[141,40],[145,44],[141,45],[140,41],[137,37],[132,35]],
  // Southeast Asia Islands (Sumatra / Java / Borneo / Philippines)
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
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

function tempToHex(tempC) {
  if (tempC == null || Number.isNaN(tempC)) return 0x38bdf8;
  if (tempC <= 4) return 0x60a5fa;
  if (tempC <= 14) return 0x38bdf8;
  if (tempC <= 23) return 0x34d399;
  if (tempC <= 30) return 0xfbbf24;
  return 0xfb7185;
}

function themeToHaloColor(theme, isLight) {
  switch (theme) {
    case 'clear-day':
      return isLight ? 0x38bdf8 : 0x38bdf8;
    case 'clear-night':
      return isLight ? 0x6366f1 : 0x818cf8;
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

  // Ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  if (isLight) {
    ocean.addColorStop(0, '#bae6fd');
    ocean.addColorStop(0.5, '#7dd3fc');
    ocean.addColorStop(1, '#bae6fd');
  } else {
    ocean.addColorStop(0, '#091830');
    ocean.addColorStop(0.5, '#0c2344');
    ocean.addColorStop(1, '#071428');
  }
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Subtle lat/lon graticule grid
  ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.16)' : 'rgba(56, 189, 248, 0.11)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // Equator highlight
  ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.28)' : 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // Draw continents
  ctx.fillStyle = isLight ? '#f8fafc' : '#1b3b63';
  ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
  ctx.lineWidth = isLight ? 2.2 : 2.0;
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

  // Soft dot texture inside landmasses for cartographic richness
  ctx.fillStyle = isLight ? 'rgba(14, 116, 144, 0.08)' : 'rgba(186, 230, 253, 0.06)';
  for (let i = 0; i < 900; i += 1) {
    const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const ry = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(rx) * w;
    const py = Math.abs(ry) * h;
    ctx.fillRect(px, py, 3, 3);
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

  // Deterministic soft swirling cloud wisps
  for (let i = 0; i < 110; i += 1) {
    const sx = Math.abs((Math.sin(i * 91.7 + 1.3) * 10000) % 1) * w;
    const sy = Math.abs((Math.sin(i * 37.3 + 4.7) * 10000) % 1) * h;
    const rx = 28 + Math.abs((Math.sin(i * 19.1) * 1000) % 1) * 75;
    const ry = 8 + Math.abs((Math.sin(i * 53.9) * 1000) % 1) * 22;
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rx);
    grad.addColorStop(0, 'rgba(255,255,255,0.34)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.12)');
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
  // Subsolar longitude: 0° at 12:00 UTC, moving westward 15°/hour
  const sunLon = (12 - utcHours) * 15;
  const dayOfYear = Math.floor(
    (now - new Date(Date.UTC(now.getUTCFullYear(), 0, 0))) / 86400000
  );
  const sunLat = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  return latLonToVec3(THREE, sunLat, sunLon, 6);
}

/**
 * Initializes the interactive Three.js 3D Globe widget.
 * Gracefully degrades if WebGL or Three.js CDN cannot load.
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
    console.warn('Three.js could not be loaded; showing fallback message.', err);
    container.innerHTML =
      '<div class="globe-fallback">3D Globe requires Three.js (WebGL). Check network access to enable interactive 3D view.</div>';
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
    console.warn('WebGL unavailable for 3D globe:', err);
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
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

  // Spherical orbit camera state
  const camState = {
    lat: 26,
    lon: -30,
    radius: 3.15,
    targetLat: 26,
    targetLon: -30,
    targetRadius: 3.15,
    velLat: 0,
    velLon: 0,
    autoRotate: !reducedMotion,
    isDragging: false,
    pointerDownPos: { x: 0, y: 0 },
    lastPointer: { x: 0, y: 0 },
    moved: false,
  };

  // Lighting (solar directional + ambient + rim)
  const ambientLight = new THREE.AmbientLight(0xffffff, initialMode === 'light' ? 1.55 : 0.9);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, initialMode === 'light' ? 1.15 : 1.45);
  sunLight.position.copy(getRealSunDirection(THREE));
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
  rimLight.position.set(-5, -2, -4);
  scene.add(rimLight);

  // Globe group
  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  // Earth sphere
  const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
  let currentMode = initialMode;
  const earthTextures = {
    dark: createEarthTexture(THREE, 'dark'),
    light: createEarthTexture(THREE, 'light'),
  };
  const earthMat = new THREE.MeshPhongMaterial({
    map: earthTextures[currentMode],
    specular: new THREE.Color(currentMode === 'light' ? 0x38bdf8 : 0x1e3a5f),
    shininess: currentMode === 'light' ? 22 : 16,
  });
  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  globeGroup.add(earthMesh);

  // Translucent drifting cloud shell
  const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.02, 48, 36);
  const cloudMat = new THREE.MeshPhongMaterial({
    map: createCloudTexture(THREE),
    transparent: true,
    opacity: currentMode === 'light' ? 0.55 : 0.42,
    depthWrite: false,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  globeGroup.add(cloudMesh);

  // Fresnel Atmospheric Glow Halo (custom GLSL shader)
  const haloGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.13, 48, 36);
  const haloUniforms = {
    uColor: { value: new THREE.Color(0x38bdf8) },
    uIntensity: { value: currentMode === 'light' ? 0.48 : 0.72 },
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

  // 3D Orbital Weather Particle Field
  const PARTICLE_COUNT = 260;
  const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  const particleSeeds = [];
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const r = 1.45 + Math.random() * 1.9;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    particlePositions[i * 3 + 1] = r * Math.cos(phi);
    particlePositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    particleSeeds.push({
      r,
      theta,
      phi,
      speed: 0.001 + Math.random() * 0.0025,
      drift: (Math.random() - 0.5) * 0.003,
    });
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: currentMode === 'light' ? 0x0284c7 : 0xbae6fd,
    size: 0.032,
    transparent: true,
    opacity: currentMode === 'light' ? 0.5 : 0.72,
    depthWrite: false,
  });
  const weatherParticles = new THREE.Points(particleGeo, particleMat);
  scene.add(weatherParticles);

  // 10 Capital City 3D Markers
  const markersGroup = new THREE.Group();
  globeGroup.add(markersGroup);

  const markerMap = new Map();
  const hitMeshes = [];
  const pinGeo = new THREE.SphereGeometry(0.026, 16, 16);
  const hitGeo = new THREE.SphereGeometry(0.072, 12, 12);
  const ringGeo = new THREE.RingGeometry(0.034, 0.052, 24);
  const beamGeo = new THREE.CylinderGeometry(0.004, 0.009, 0.18, 10);

  for (const city of cities) {
    const surfacePos = latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.008);
    const normal = surfacePos.clone().normalize();

    const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.copy(surfacePos);

    // Larger invisible hit target for easy clicking & hovering
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.copy(surfacePos);
    hit.userData = { cityId: city.id };
    hitMeshes.push(hit);

    // Surface halo ring oriented tangent to globe
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS * 1.012));
    ring.lookAt(normal.clone().multiplyScalar(2));

    // Active vertical light spire (visible on selected city)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(latLonToVec3(THREE, city.lat, city.lon, GLOBE_RADIUS + 0.09));
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    beam.visible = false;

    markersGroup.add(pin, hit, ring, beam);
    markerMap.set(city.id, { city, pin, pinMat, hit, ring, ringMat, beam, beamMat, surfacePos });
  }

  // Animated geodesic arc between previously selected city and new city
  let activeArc = null;
  let selectedCityId = cities[0]?.id || null;
  let hoveredCityId = null;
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
    const mid = p0.clone().add(p1).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + 0.22 + dist * 0.2);

    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const pts = curve.getPoints(56);
    const arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const arcMat = new THREE.LineBasicMaterial({
      color: currentMode === 'light' ? 0x0284c7 : 0xfbbf24,
      transparent: true,
      opacity: 0.85,
    });
    activeArc = new THREE.Line(arcGeo, arcMat);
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

    // Update marker selection state
    for (const [id, m] of markerMap.entries()) {
      const isSel = id === cityId;
      m.beam.visible = isSel;
      m.pin.scale.setScalar(isSel ? 1.55 : 1);
      m.ring.scale.setScalar(isSel ? 1.35 : 0.9);
    }

    camState.targetLat = Math.max(-68, Math.min(68, entry.city.lat));
    camState.targetLon = entry.city.lon;
    if (!animate) {
      camState.lat = camState.targetLat;
      camState.lon = camState.targetLon;
    }
  }

  // Raycaster for interactive hover + click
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
    const x = Math.min(Math.max(clientX - rect.left + 14, 12), rect.width - 185);
    const y = Math.min(Math.max(clientY - rect.top - 12, 12), rect.height - 76);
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

    // Hover raycast against 10 capital markers
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.cityId;
      hoveredCityId = id;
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
    if (tooltipEl) tooltipEl.hidden = true;
  });

  dom.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camState.targetRadius = Math.max(1.85, Math.min(4.6, camState.targetRadius + e.deltaY * 0.0018));
    },
    { passive: false }
  );

  // Responsive resize observer
  function resize() {
    const w = container.clientWidth || 400;
    const h = container.clientHeight || 280;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // Shortest-angle delta helper for smooth longitude interpolation across ±180°
  function shortestAngleDelta(fromDeg, toDeg) {
    let diff = ((toDeg - fromDeg + 540) % 360) - 180;
    if (diff < -180) diff += 360;
    return diff;
  }

  // Animation loop
  let rafId = null;
  let clockT = 0;

  function animate() {
    clockT += 0.016;

    if (!camState.isDragging) {
      if (camState.autoRotate && !reducedMotion) {
        camState.targetLon += 0.1;
      } else {
        camState.targetLon += camState.velLon;
        camState.targetLat = Math.max(-75, Math.min(75, camState.targetLat + camState.velLat));
        camState.velLon *= 0.9;
        camState.velLat *= 0.9;
      }
    }

    // Smoothly approach target spherical coords
    camState.lat += (camState.targetLat - camState.lat) * 0.09;
    camState.lon += shortestAngleDelta(camState.lon, camState.targetLon) * 0.09;
    camState.radius += (camState.targetRadius - camState.radius) * 0.12;

    const camPos = latLonToVec3(THREE, camState.lat, camState.lon, camState.radius);
    camera.position.copy(camPos);
    camera.lookAt(0, 0, 0);

    // Subtle cloud drift & selected beacon pulse
    if (!reducedMotion) {
      cloudMesh.rotation.y += 0.00055;
      weatherParticles.rotation.y += activeEffect === 'storm' ? 0.0024 : 0.0008;

      const posArr = particleGeo.attributes.position.array;
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const s = particleSeeds[i];
        if (activeEffect === 'rain' || activeEffect === 'storm') {
          posArr[i * 3 + 1] -= activeEffect === 'storm' ? 0.025 : 0.014;
          if (posArr[i * 3 + 1] < -2.4) posArr[i * 3 + 1] = 2.4;
        } else if (activeEffect === 'snow') {
          posArr[i * 3 + 1] -= 0.005;
          posArr[i * 3] += Math.sin(clockT + i) * 0.0015;
          if (posArr[i * 3 + 1] < -2.4) posArr[i * 3 + 1] = 2.4;
        } else {
          s.theta += s.speed;
          posArr[i * 3] = s.r * Math.sin(s.phi) * Math.cos(s.theta);
          posArr[i * 3 + 2] = s.r * Math.sin(s.phi) * Math.sin(s.theta);
        }
      }
      particleGeo.attributes.position.needsUpdate = true;

      // Pulse selected city's surface ring
      const sel = markerMap.get(selectedCityId);
      if (sel) {
        const pulse = 1.2 + Math.sin(clockT * 4.2) * 0.35;
        sel.ring.scale.setScalar(pulse);
        sel.ringMat.opacity = 0.5 + Math.sin(clockT * 4.2) * 0.35;
      }
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }

  // Initial focus on first capital
  if (selectedCityId) {
    focusCity(selectedCityId, { animate: false, drawArc: false });
  }
  animate();

  // Public API
  return {
    focusCity(cityId) {
      focusCity(cityId, { animate: true, drawArc: true });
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
    setAtmosphere(theme, effect) {
      activeEffect = effect || 'sun';
      const isLight = currentMode === 'light';
      haloUniforms.uColor.value.setHex(themeToHaloColor(theme, isLight));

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
      earthMat.shininess = isLight ? 22 : 16;
      earthMat.needsUpdate = true;

      ambientLight.intensity = isLight ? 1.55 : 0.9;
      sunLight.intensity = isLight ? 1.15 : 1.45;
      cloudMat.opacity = isLight ? 0.55 : 0.42;
      haloUniforms.uIntensity.value = isLight ? 0.48 : 0.72;
      particleMat.opacity = isLight ? 0.5 : 0.72;
      if (activeArc) {
        activeArc.material.color.setHex(isLight ? 0x0284c7 : 0xfbbf24);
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
      camState.targetRadius = Math.max(1.85, camState.targetRadius - 0.42);
    },
    zoomOut() {
      camState.targetRadius = Math.min(4.6, camState.targetRadius + 0.42);
    },
    resetView() {
      camState.targetRadius = 3.15;
      if (selectedCityId) focusCity(selectedCityId, { animate: true, drawArc: false });
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
    },
  };
}
