import * as THREE from "./vendor/three.module.js";

const EARTH_RADIUS = 1.28;
const ORBIT_DIST = 4.35;
const GLOW_SCALE = 2.95;
const PITCH_MIN = -1.35;
const PITCH_MAX = 1.35;
const HOME = { city: "London", lat: 51.5074, lng: -0.1278 };

/** Same Christmas Eve route as the app tracker. */
const ROUTE = [
  { city: "North Pole", lat: 90, lng: 0 },
  { city: "Auckland", lat: -36.8509, lng: 174.7645 },
  { city: "Sydney", lat: -33.8688, lng: 151.2093 },
  { city: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { city: "Shanghai", lat: 31.2304, lng: 121.4737 },
  { city: "Singapore", lat: 1.3521, lng: 103.8198 },
  { city: "Bangkok", lat: 13.7563, lng: 100.5018 },
  { city: "Dhaka", lat: 23.8103, lng: 90.4125 },
  { city: "Delhi", lat: 28.7041, lng: 77.1025 },
  { city: "Dubai", lat: 25.2048, lng: 55.2708 },
  { city: "Moscow", lat: 55.7558, lng: 37.6173 },
  { city: "Cairo", lat: 30.0444, lng: 31.2357 },
  { city: "Istanbul", lat: 41.0082, lng: 28.9784 },
  { city: "Rome", lat: 41.9028, lng: 12.4964 },
  { city: "Paris", lat: 48.8566, lng: 2.3522 },
  { city: "London", lat: 51.5074, lng: -0.1278 },
  { city: "Reykjavík", lat: 64.1466, lng: -21.9426 },
  { city: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 },
  { city: "New York", lat: 40.7128, lng: -74.006 },
  { city: "Mexico City", lat: 19.4326, lng: -99.1332 },
  { city: "Los Angeles", lat: 34.0522, lng: -118.2437 },
  { city: "Vancouver", lat: 49.2827, lng: -123.1207 },
  { city: "Honolulu", lat: 21.3069, lng: -157.8583 },
  { city: "North Pole", lat: 90, lng: 0 },
];

const LABEL_CITIES = new Set([
  "North Pole",
  "Sydney",
  "Tokyo",
  "Dubai",
  "London",
  "New York",
  "Los Angeles",
]);

function latLngToVector3(lat, lng, radius) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function slerpVec(a, b, t, out) {
  const aa = a.clone().normalize();
  const bb = b.clone().normalize();
  const omega = Math.acos(Math.min(1, Math.max(-1, aa.dot(bb))));
  if (omega < 1e-5) return out.copy(a).lerp(b, t);
  const sinOmega = Math.sin(omega);
  const w0 = Math.sin((1 - t) * omega) / sinOmega;
  const w1 = Math.sin(t * omega) / sinOmega;
  return out.copy(aa).multiplyScalar(w0).addScaledVector(bb, w1).setLength(a.length());
}

function buildGreatCircle(a, b, segments) {
  const out = [];
  const start = a.clone().normalize();
  const end = b.clone().normalize();
  const tmp = new THREE.Vector3();
  for (let i = 0; i <= segments; i += 1) {
    slerpVec(start, end, i / segments, tmp);
    out.push(tmp.clone().multiplyScalar(EARTH_RADIUS * 1.045));
  }
  return out;
}

function createReindeer(rudolph) {
  const deer = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: rudolph ? 0x8d5a32 : 0x6b3f22, roughness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.8 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xd7b07a, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.045, 3, 6), coat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.045, 0);
  deer.add(body);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.02, 3, 5), coat);
  neck.position.set(0.032, 0.062, 0);
  neck.rotation.z = -1.05;
  deer.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), coat);
  head.position.set(0.05, 0.078, 0);
  deer.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), cream);
  muzzle.position.set(0.064, 0.074, 0);
  muzzle.scale.set(1.2, 0.8, 0.9);
  deer.add(muzzle);
  const noseMat = rudolph
    ? new THREE.MeshStandardMaterial({ color: 0xff2d2d, emissive: 0xff1a1a, emissiveIntensity: 1.6 })
    : dark;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(rudolph ? 0.007 : 0.004, 6, 6), noseMat);
  nose.position.set(0.074, 0.074, 0);
  deer.add(nose);
  const legs = [];
  [
    { x: 0.016, z: 0.012, phase: 0 },
    { x: 0.016, z: -0.012, phase: Math.PI },
    { x: -0.018, z: 0.012, phase: Math.PI },
    { x: -0.018, z: -0.012, phase: 0 },
  ].forEach((socket) => {
    const pivot = new THREE.Group();
    pivot.position.set(socket.x, 0.034, socket.z);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.022, 2, 4), dark);
    leg.position.y = -0.016;
    pivot.add(leg);
    deer.add(pivot);
    legs.push({ pivot, phase: socket.phase });
  });
  [-0.01, 0.01].forEach((z) => {
    const antler = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.028, 5), antlerMat);
    antler.position.set(0.048, 0.1, z * 0.7);
    antler.rotation.z = z > 0 ? -0.45 : 0.45;
    deer.add(antler);
  });
  if (rudolph) {
    const glow = new THREE.PointLight(0xff3030, 0.55, 0.45);
    glow.position.set(0.08, 0.074, 0);
    deer.add(glow);
  }
  return { deer, legs };
}

function createSleigh() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.25, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0c35a,
    metalness: 0.85,
    roughness: 0.28,
    emissive: 0x5a3a10,
    emissiveIntensity: 0.35,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), bodyMat);
  body.position.y = 0.05;
  group.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.1), bodyMat);
  nose.position.set(0.12, 0.06, 0);
  nose.rotation.z = -0.45;
  group.add(nose);
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), goldMat);
  sack.position.set(-0.08, 0.12, 0);
  sack.scale.set(1.1, 0.85, 1);
  group.add(sack);
  [-0.05, 0.05].forEach((z) => {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.018), goldMat);
    runner.position.set(0.01, 0.01, z);
    group.add(runner);
  });
  const glow = new THREE.PointLight(0xffd27a, 0.9, 1.2);
  glow.position.set(0, 0.12, 0);
  group.add(glow);
  const gallopLegs = [];
  const team = [
    { x: 0.16, z: 0.04, rudolph: false, phase: 0 },
    { x: 0.16, z: -0.04, rudolph: false, phase: 0.4 },
    { x: 0.24, z: 0.032, rudolph: false, phase: 1.2 },
    { x: 0.24, z: -0.032, rudolph: false, phase: 1.6 },
    { x: 0.32, z: 0.022, rudolph: false, phase: 2.3 },
    { x: 0.32, z: -0.022, rudolph: false, phase: 2.7 },
    { x: 0.4, z: 0.012, rudolph: false, phase: 3.4 },
    { x: 0.4, z: -0.012, rudolph: false, phase: 3.8 },
    { x: 0.49, z: 0, rudolph: true, phase: 4.6 },
  ];
  team.forEach((member) => {
    const { deer, legs } = createReindeer(member.rudolph);
    deer.position.set(member.x, 0, member.z);
    legs.forEach((leg) => {
      leg.phase += member.phase;
    });
    gallopLegs.push(...legs);
    group.add(deer);
  });
  group.userData.gallopLegs = gallopLegs;
  group.scale.setScalar(0.46);
  return group;
}

function createStars() {
  const count = 700;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = 8 + Math.random() * 16;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: 0xfff6d6, size: 0.045, transparent: true, opacity: 0.85 })
  );
}

async function loadTexture(url) {
  const texture = await new THREE.TextureLoader().loadAsync(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function mount(stage) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  const labels = document.createElement("div");
  labels.className = "globe-labels";
  stage.append(canvas, labels);
  const labelEls = new Map();
  ROUTE.forEach((stop) => {
    if (!LABEL_CITIES.has(stop.city) || labelEls.has(stop.city)) return;
    const el = document.createElement("span");
    el.textContent = stop.city;
    el.hidden = true;
    labels.append(el);
    labelEls.set(stop.city, el);
  });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  scene.add(createStars());
  scene.add(new THREE.AmbientLight(0x3a4466, 0.14));
  const moon = new THREE.DirectionalLight(0x8aa0ff, 0.28);
  moon.position.set(-3.2, 1.4, 2);
  scene.add(moon);
  const goldRim = new THREE.DirectionalLight(0xf4c86a, 0.35);
  goldRim.position.set(2.8, 0.2, -1.8);
  scene.add(goldRim);

  const earth = new THREE.Group();
  scene.add(earth);
  const sleigh = createSleigh();
  scene.add(sleigh);

  let yaw = 0.4;
  let pitch = 0.16;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let spin = reduced ? 0 : 0.0012;

  stage.addEventListener("pointerdown", (event) => {
    dragging = true;
    spin = 0;
    lastX = event.clientX;
    lastY = event.clientY;
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    yaw -= (event.clientX - lastX) * 0.008;
    pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch + (event.clientY - lastY) * 0.006));
    lastX = event.clientX;
    lastY = event.clientY;
  });
  const endDrag = () => {
    dragging = false;
    if (!reduced) spin = 0.0012;
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  const resize = () => {
    const size = stage.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  let pathPoints = [];
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const targetQuat = new THREE.Quaternion();
  const sleighQuat = new THREE.Quaternion();
  let running = true;

  const frame = () => {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (!dragging) yaw += spin;

    const cp = Math.cos(pitch);
    camera.position.set(Math.sin(yaw) * cp * ORBIT_DIST, Math.sin(pitch) * ORBIT_DIST, Math.cos(yaw) * cp * ORBIT_DIST);
    camera.lookAt(0, 0, 0);

    if (pathPoints.length > 1 && !reduced) {
      const p = (t / 90) % 1;
      const pathMax = pathPoints.length - 1;
      const pathF = p * pathMax;
      const idx = Math.min(pathMax, Math.floor(pathF));
      const nextIdx = Math.min(pathMax, idx + 1);
      const pos = slerpVec(pathPoints[idx], pathPoints[nextIdx], pathF - idx, tmp);
      const radial = pos.clone().normalize();
      const aheadF = Math.min(pathMax, pathF + 6);
      const aheadIdx = Math.floor(aheadF);
      slerpVec(pathPoints[aheadIdx], pathPoints[Math.min(pathMax, aheadIdx + 1)], aheadF - aheadIdx, ahead);
      const forward = ahead.sub(pos);
      forward.sub(radial.clone().multiplyScalar(forward.dot(radial)));
      if (forward.lengthSq() < 1e-8) forward.set(1, 0, 0).cross(radial);
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, radial).normalize();
      const up = new THREE.Vector3().crossVectors(right, forward).normalize();
      targetQuat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(forward, up, right));
      sleighQuat.slerp(targetQuat, 1 - Math.exp(-10 * dt));
      sleigh.quaternion.copy(sleighQuat);
      const bob = Math.sin(t * 3.2) * 0.008;
      sleigh.position.copy(pos).addScaledVector(radial, 0.028 + bob);
      const legs = sleigh.userData.gallopLegs;
      if (legs) {
        legs.forEach((leg) => {
          leg.pivot.rotation.z = Math.sin(t * 9 + leg.phase) * 0.62;
        });
      }
    }

    renderer.render(scene, camera);

    const width = stage.clientWidth;
    const camDir = camera.position.clone().normalize();
    labelEls.forEach((el, city) => {
      const stop = ROUTE.find((item) => item.city === city);
      const world = latLngToVector3(stop.lat, stop.lng, EARTH_RADIUS * 1.08);
      const facing = world.clone().normalize().dot(camDir);
      if (facing < 0.2) {
        el.hidden = true;
        return;
      }
      const projected = world.project(camera);
      el.hidden = false;
      el.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
      el.style.top = `${(-projected.y * 0.5 + 0.5) * width}px`;
      el.style.opacity = String(Math.min(1, (facing - 0.2) / 0.35));
    });
  };

  Promise.all([
    loadTexture("assets/textures/earth/earth-day.jpg"),
    loadTexture("assets/textures/earth/earth-night.jpg"),
    loadTexture("assets/textures/earth/earth-gold-glow.png"),
  ]).then(([dayMap, nightMap, glowMap]) => {
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_RADIUS, 64, 48),
      new THREE.MeshStandardMaterial({
        map: dayMap,
        color: new THREE.Color(0x07101f),
        emissiveMap: nightMap,
        emissive: new THREE.Color(0xffd28a),
        emissiveIntensity: 1.85,
        roughness: 0.96,
        metalness: 0,
      })
    );
    earth.add(globe);
    earth.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(EARTH_RADIUS * 1.003, 64, 48),
        new THREE.MeshBasicMaterial({
          map: nightMap,
          color: new THREE.Color(0xffefc0),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    glowMap.premultiplyAlpha = true;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        color: 0xffe6b0,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(EARTH_RADIUS * GLOW_SCALE, EARTH_RADIUS * GLOW_SCALE, 1);
    scene.add(glow);

    const surface = ROUTE.map((stop) => latLngToVector3(stop.lat, stop.lng, EARTH_RADIUS));
    pathPoints = [];
    for (let i = 0; i < surface.length - 1; i += 1) {
      const segment = buildGreatCircle(surface[i], surface[i + 1], 48);
      if (i > 0) segment.shift();
      pathPoints.push(...segment);
    }
    earth.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pathPoints),
        new THREE.LineBasicMaterial({ color: 0xf0c35a, transparent: true, opacity: 0.85 })
      )
    );
    ROUTE.forEach((stop, index) => {
      if (index === ROUTE.length - 1) return;
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(index === 0 ? 0.028 : 0.012, 10, 10),
        new THREE.MeshStandardMaterial({
          color: index === 0 ? 0xffffff : 0xf0c35a,
          emissive: 0xf0c35a,
          emissiveIntensity: 0.5,
        })
      );
      pin.position.copy(latLngToVector3(stop.lat, stop.lng, EARTH_RADIUS * 1.012));
      earth.add(pin);
    });
    const homePin = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.012, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0xf4c86a, emissive: 0xf4c86a, emissiveIntensity: 0.4 })
    );
    stem.position.y = 0.03;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.03, 4),
      new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xf4c86a, emissiveIntensity: 0.35 })
    );
    roof.position.y = 0.075;
    homePin.add(stem, roof);
    homePin.position.copy(latLngToVector3(HOME.lat, HOME.lng, EARTH_RADIUS * 1.02));
    homePin.lookAt(0, 0, 0);
    homePin.rotateX(Math.PI / 2);
    earth.add(homePin);

    if (reduced && pathPoints[0]) sleigh.position.copy(pathPoints[0]);
    frame();
  });

  document.addEventListener("visibilitychange", () => {
    running = document.visibilityState === "visible";
    if (running) {
      clock.getDelta();
      frame();
    }
  });
}

const stage = document.querySelector("#globe");
if (stage) {
  requestAnimationFrame(() => mount(stage));
}
