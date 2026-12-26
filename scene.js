/*
  The 3D story. As you scroll, a product is assembled layer by layer, the way
  a sushi piece is stacked: rice, then filling, then the top.

    01 Data      scattered cubes fly together into a solid base     (Business Analyst)
    02 Insights  bar-chart columns drop onto the base               (Senior Business Analyst)
    03 Process   a glass plate and a looping process ring land      (Team Lead)
    04 Product   a phone drops on top, then the bots orbit it       (Associate Product Manager)
    05 Shipped   the finished stack turns and lights up

  Everything is driven by one number, p (0 to 1), the scroll progress through
  #story. To retime a layer, change the numbers in STEPS.
*/
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const STEPS = {
  data:     [0.08, 0.28],
  insights: [0.28, 0.46],
  plate:    [0.48, 0.58],
  ring:     [0.54, 0.64],
  phone:    [0.66, 0.76],
  bots:     [0.74, 0.86],
  finale:   [0.86, 1.00]
};
const STEP_LABELS = ['00 / raw data', '01 / data', '02 / insights', '03 / process', '04 / product', '05 / shipped'];

const canvas = document.getElementById('scene');
const story = document.getElementById('story');
const hudFill = document.getElementById('hudFill');
const hudStep = document.getElementById('hudStep');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- helpers ---------- */
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (p, [a, b]) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
function bounce(t) { // easeOutBounce: the "plop" when a layer lands
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}
function rand(seed) { // tiny deterministic RNG so the layout is the same on every visit
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
const rnd = rand(42);

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

if (canvas && story && webglOK()) init();
else document.documentElement.classList.add('no-webgl');

function init() {
  /* ---------- renderer, camera, lights ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xfaf6f0, 18, 38);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  // studio reflections: gives the rounded cubes and the phone a real, glossy look
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xffffff, 0xead9c8, 0.35));
  const root = new THREE.Group();   // moved left/right for layout
  const stack = new THREE.Group();  // turns slowly
  root.add(stack); scene.add(root);

  const key = new THREE.DirectionalLight(0xfff1e6, 1.8); key.position.set(3, 9, 5);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 7, bottom: -3, near: 1, far: 25 });
  root.add(key); root.add(key.target); key.target.position.set(0, 1, 0);
  const rim = new THREE.DirectionalLight(0xffc6ad, 0.9); rim.position.set(-6, 3, -5); scene.add(rim);

  // soft contact shadows land on an invisible floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);

  /* ---------- soft shadow under the stack ---------- */
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(120,70,40,0.32)'); grd.addColorStop(1, 'rgba(120,70,40,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; root.add(shadow);

  /* ---------- background dust ---------- */
  const dustN = 700, dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (rnd() - 0.5) * 30; dustPos[i * 3 + 1] = rnd() * 14 - 3; dustPos[i * 3 + 2] = (rnd() - 0.5) * 20 - 4;
  }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf0a58c, size: 0.04, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);

  /* ---------- 01 DATA: 49 cubes that become the base ---------- */
  const G = 7, S = 0.34, GAP = 0.045, N = G * G;
  const span = ((G - 1) * (S + GAP)) / 2;
  const cubes = new THREE.InstancedMesh(new RoundedBoxGeometry(S, S, S, 2, 0.05), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.15 }), N);
  const home = [], wild = [], spin = [], delay = [];
  const cA = new THREE.Color(0xf0d6b8), cB = new THREE.Color(0xff8f6b) /* rice cream to salmon */, tmpC = new THREE.Color();
  for (let i = 0; i < N; i++) {
    home.push(new THREE.Vector3((i % G) * (S + GAP) - span, S / 2, Math.floor(i / G) * (S + GAP) - span));
    const a = rnd() * Math.PI * 2, r = 2.8 + rnd() * 4.2;
    wild.push(new THREE.Vector3(Math.cos(a) * r * 0.75 + 0.6, 0.6 + rnd() * 4.8, Math.sin(a) * r * 0.7)); // biased right, away from the headline
    spin.push(new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1));
    delay.push(rnd() * 0.4);
    cubes.setColorAt(i, tmpC.copy(cA).lerp(cB, rnd()));
  }
  cubes.castShadow = true; cubes.receiveShadow = true;
  stack.add(cubes);
  const dummy = new THREE.Object3D();

  /* ---------- 02 INSIGHTS: bar chart columns ---------- */
  const BASE_TOP = S;
  const barH = [0.45, 0.7, 0.55, 0.85, 1.0];
  const bars = barH.map((h, i) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.36, h, 0.36, 2, 0.05),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(0x86d3be).lerp(new THREE.Color(0x22977f), i / 4), roughness: 0.35, metalness: 0.05 }));
    m.userData = { x: -1.16 + i * 0.58, y: BASE_TOP + h / 2, z: (i % 2 ? 0.4 : -0.4) };
    m.castShadow = true; m.receiveShadow = true;
    m.visible = false; stack.add(m); return m;
  });

  /* ---------- 03 PROCESS: glass plate + looping ring ---------- */
  const PLATE_Y = BASE_TOP + 1.0 + 0.05;
  const plate = new THREE.Group();
  plate.add(new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.1, 2.9, 2, 0.04),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0, clearcoat: 1, depthWrite: false })));
  plate.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.9, 0.1, 2.9)),
    new THREE.LineBasicMaterial({ color: 0xe8553a, transparent: true, opacity: 0.7 })));
  plate.visible = false; stack.add(plate);

  const ringMat = new THREE.MeshStandardMaterial({ color: 0xe8553a, emissive: 0xe8553a, emissiveIntensity: 0.25, roughness: 0.4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.025, 12, 160), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = PLATE_Y; ring.visible = false; stack.add(ring);
  const tokens = [0, 1, 2].map(() => {
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8553a, emissiveIntensity: 0.5 }));
    t.visible = false; stack.add(t); return t;
  });

  /* ---------- 04 PRODUCT: phone with an app screen ---------- */
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 512; screenCanvas.height = 1024;
  const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 4;
  drawScreen(screenCanvas, 0); screenTex.needsUpdate = true;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawScreen(screenCanvas, lastScreenStage); screenTex.needsUpdate = true; });
  let lastScreenStage = 0;

  const phone = new THREE.Group();
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.95, 0.1, 4, 0.09), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.1 })));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.76), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.z = 0.052; phone.add(screen);
  const screenBack = screen.clone(); screenBack.position.z = -0.052; screenBack.rotation.y = Math.PI; phone.add(screenBack); // screen on both faces, so it never shows a blank back while turning
  const PHONE_Y = PLATE_Y + 0.05 + 0.975;
  phone.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  phone.visible = false; stack.add(phone);

  /* bots that orbit the phone */
  const bubble = new THREE.Group(); // WhatsApp bot
  bubble.add(new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.34, 0.08, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0x2fcf73, roughness: 0.35 })));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x2fcf73, roughness: 0.35 }));
  tail.position.set(-0.17, -0.2, 0); tail.rotation.z = Math.PI * 0.85; bubble.add(tail);
  [-0.12, 0, 0.12].forEach((x) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.position.set(x, 0, 0.045); bubble.add(d); });

  const voice = new THREE.Group(); // voice bot
  const vMat = new THREE.MeshStandardMaterial({ color: 0xb9a6f7, emissive: 0x8c74f0, emissiveIntensity: 0.25, roughness: 0.4 });
  [0.1, 0.18, 0.26].forEach((r) => { const arc = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 8, 32, Math.PI * 0.6), vMat); arc.rotation.z = -Math.PI * 0.3; voice.add(arc); });
  voice.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), vMat));

  const doc = new THREE.Group(); // OCR verified document
  const docCanvas = document.createElement('canvas'); docCanvas.width = 256; docCanvas.height = 320; drawDoc(docCanvas);
  const docTex = new THREE.CanvasTexture(docCanvas); docTex.colorSpace = THREE.SRGBColorSpace;
  doc.add(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.54, 0.03, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })));
  const docFace = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshBasicMaterial({ map: docTex, toneMapped: false })); docFace.position.z = 0.017; doc.add(docFace);

  const bots = [
    { obj: bubble, angle: 0.3, y: PHONE_Y + 0.55, r: 1.45 },
    { obj: voice, angle: 2.4, y: PHONE_Y - 0.1, r: 1.5 },
    { obj: doc, angle: 4.4, y: PHONE_Y + 0.25, r: 1.4 }
  ];
  bots.forEach((b) => { b.obj.visible = false; stack.add(b.obj); });

  /* ---------- glow halo for the finale ---------- */
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,170,140,0.7)'); grd.addColorStop(0.45, 'rgba(255,190,160,0.25)'); grd.addColorStop(1, 'rgba(255,190,160,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, opacity: 0 }));
  halo.position.y = PHONE_Y; halo.scale.set(5, 5, 1); stack.add(halo);

  /* ---------- layout + input ---------- */
  let wide = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    wide = w >= 900;
    if (reduced) render(1, 0);
  }
  window.addEventListener('resize', resize);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  /* ---------- interaction state: cursor repels loose cubes, drag spins the stack, hover lifts a layer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), tagged = [];
  const localRay = new THREE.Ray(), inv = new THREE.Matrix4(), tmpV = new THREE.Vector3(), tmpP = new THREE.Vector3();
  const push = Array.from({ length: N }, () => new THREE.Vector3());
  let pointerIn = false, hoverObj = null;
  let spinUser = 0, spinVel = 0, dragging = false, dragMoved = false, lastX = 0, downX = 0;
  const lift = new Map();

  function scrollProgress() {
    const r = story.getBoundingClientRect();
    return clamp01(-r.top / Math.max(1, r.height - innerHeight));
  }

  /* ---------- one frame of the story at progress p ---------- */
  function render(p, time) {
    // layout: object on the right on desktop, centered on phones
    root.position.x = wide ? 2.3 : 0;
    const ty = lerp(0.9, 2.1, easeInOut(clamp01(p * 1.2)));
    const dist = (wide ? 1 : 1.45) * lerp(10.5, 12.5, p);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    camera.position.set(root.position.x * 0.55 + mouse.x * 1.2, ty + 2.6 - mouse.y * 0.8, dist);
    camera.lookAt(root.position.x * 0.55, ty, 0);
    if (!wide) camera.lookAt(0, ty - 2.4, 0); // phones: object sits in the top half, text below

    if (!dragging) { spinUser += spinVel; spinVel *= 0.94; }
    stack.rotation.y = -0.5 + time * 0.12 + p * Math.PI * 0.9 + easeInOut(seg(p, STEPS.finale)) * Math.PI * 2 + spinUser;
    stack.updateMatrixWorld();
    const repel = pointerIn && !reduced;
    if (repel) { ray.setFromCamera(ndc, camera); inv.copy(stack.matrixWorld).invert(); localRay.copy(ray.ray).applyMatrix4(inv); }
    dust.rotation.y = time * 0.01;

    // 01 data
    const pd = seg(p, STEPS.data);
    for (let i = 0; i < N; i++) {
      const t = easeInOut(clamp01((pd - delay[i]) / 0.6));
      const f = (1 - t);
      dummy.position.set(
        lerp(wild[i].x, home[i].x, t),
        lerp(wild[i].y + Math.sin(time * 0.8 + i) * 0.25, home[i].y, t),
        lerp(wild[i].z, home[i].z, t));
      // cursor pushes loose cubes away; the push fades out as they lock into the base
      if (repel && f > 0.02) {
        localRay.closestPointToPoint(dummy.position, tmpP);
        const d = dummy.position.distanceTo(tmpP);
        if (d < 1.5) push[i].lerp(tmpV.copy(dummy.position).sub(tmpP).normalize().multiplyScalar((1.5 - d) * 1.8 * f), 0.18);
        else push[i].multiplyScalar(0.94);
      } else push[i].multiplyScalar(0.9);
      dummy.position.add(push[i]);
      dummy.rotation.set(spin[i].x * (time * 0.6 + 3) * f + push[i].y, spin[i].y * (time * 0.6 + 3) * f + push[i].x, spin[i].z * f * 2);
      dummy.updateMatrix(); cubes.setMatrixAt(i, dummy.matrix);
    }
    cubes.instanceMatrix.needsUpdate = true;
    shadow.material.opacity = 0.2 + 0.6 * pd;
    floor.material.opacity = 0.1 * easeInOut(pd); // no stray shadows while cubes are still flying

    // 02 insights: bars drop one by one
    const pi = seg(p, STEPS.insights);
    bars.forEach((b, i) => {
      const t = clamp01((pi - i * 0.12) / 0.5);
      b.visible = t > 0;
      b.position.set(b.userData.x, b.userData.y + (1 - bounce(t)) * 7, b.userData.z);
    });

    // 03 process: plate lands, ring grows, tokens travel around it
    const pp = seg(p, STEPS.plate);
    plate.visible = pp > 0;
    plate.position.y = PLATE_Y + (1 - bounce(pp)) * 7;
    const pr = easeOut(seg(p, STEPS.ring));
    ring.visible = pr > 0; ring.scale.setScalar(Math.max(0.001, pr));
    tokens.forEach((t, i) => {
      t.visible = pr > 0.95;
      const a = time * 0.9 + (i * Math.PI * 2) / 3;
      t.position.set(Math.cos(a) * 2.05, PLATE_Y, Math.sin(a) * 2.05);
    });

    // 04 product: phone drops and spins into place, then bots
    const pph = seg(p, STEPS.phone);
    phone.visible = pph > 0;
    phone.position.y = PHONE_Y + (1 - bounce(pph)) * 8;
    phone.rotation.y = (1 - easeOut(pph)) * Math.PI * 1.5;
    const stage = p >= STEPS.finale[0] ? 2 : pph >= 1 ? 1 : 0;
    if (stage !== lastScreenStage) { lastScreenStage = stage; drawScreen(screenCanvas, stage); screenTex.needsUpdate = true; }

    const pb = seg(p, STEPS.bots);
    bots.forEach((b, i) => {
      const t = clamp01((pb - i * 0.2) / 0.6);
      b.obj.visible = t > 0;
      const a = b.angle + time * 0.35;
      b.obj.position.set(Math.cos(a) * b.r, b.y + (1 - bounce(t)) * 6 + Math.sin(time * 1.4 + i) * 0.06, Math.sin(a) * b.r);
      b.obj.lookAt(camera.position); // face the viewer
    });

    // hover: the layer under the cursor grows a little
    [...bars, plate, phone, bubble, voice, doc].forEach((o) => {
      const cur = lift.get(o) || 1, target = o === hoverObj ? 1.1 : 1;
      const v = cur + (target - cur) * 0.15; lift.set(o, v); o.scale.setScalar(v);
    });

    // 05 finale
    const pf = easeOut(seg(p, STEPS.finale));
    halo.material.opacity = pf * 0.75;
    ringMat.emissiveIntensity = 0.25 + pf * 0.8;

    // HUD
    if (hudFill) hudFill.style.transform = `scaleX(${p.toFixed(3)})`;
    if (hudStep) {
      const idx = p < STEPS.data[0] + 0.02 ? 0 : p < STEPS.insights[0] ? 1 : p < STEPS.plate[0] ? 2 : p < STEPS.phone[0] ? 3 : p < STEPS.finale[0] ? 4 : 5;
      if (hudStep.textContent !== STEP_LABELS[idx]) hudStep.textContent = STEP_LABELS[idx];
    }
    if (tip) tip.classList.toggle('on', wide && p > 0.3 && p < 0.97);
    renderer.render(scene, camera);
  }

  /* ---------- click a layer to jump to its chapter or project ---------- */
  const tip = document.getElementById('tip');
  const tag = (obj, id) => { obj.userData.go = id; tagged.push(obj); };
  tag(cubes, 'ch-data'); bars.forEach((b) => tag(b, 'ch-insights')); tag(plate, 'ch-process'); tag(ring, 'ch-process');
  tag(phone, 'ch-product'); tag(bubble, 'work-whatsapp'); tag(voice, 'work-voice'); tag(doc, 'work-ocr');
  function setNdc(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  function pick() {
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(tagged.filter((o) => o.visible), true)) {
      let o = h.object; while (o && !o.userData.go) o = o.parent;
      if (o) return o;
    }
    return null;
  }
  // the canvas sits under the text layer, so listen on the window and test the point
  window.addEventListener('pointermove', (e) => {
    setNdc(e);
    const r = canvas.getBoundingClientRect();
    pointerIn = e.pointerType === 'mouse' && e.clientY > r.top && e.clientY < r.bottom;
    if (dragging) {
      const dx = e.clientX - lastX; lastX = e.clientX;
      if (Math.abs(e.clientX - downX) > 5) dragMoved = true;
      spinVel = dx * 0.006; spinUser += spinVel;
      return;
    }
    hoverObj = e.target === canvas ? pick() : null;
    canvas.classList.toggle('hot', !!hoverObj);
  }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    dragging = true; dragMoved = false; lastX = downX = e.clientX; canvas.classList.add('grab');
  });
  window.addEventListener('pointerup', () => { dragging = false; canvas.classList.remove('grab'); });
  canvas.addEventListener('click', (e) => {
    if (dragMoved) return; // that was a drag, not a click
    setNdc(e); const o = pick();
    if (o && window.goTo) window.goTo(o.userData.go);
  });

  resize();

  if (reduced) { render(1, 0); return; } // assembled, still picture

  /* ---------- loop: only runs while the story is on screen ---------- */
  let sp = scrollProgress(), running = false, raf = 0;
  const clock = new THREE.Clock();
  function frame() {
    sp += (scrollProgress() - sp) * 0.09; // eased scroll so the motion feels smooth
    render(sp, clock.getElapsedTime());
    raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
    else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  }).observe(story);
}

/* ---------- 2D textures ---------- */
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

function drawScreen(c, stage) {
  const g = c.getContext('2d'), W = c.width, H = c.height, F = 'Manrope, system-ui, sans-serif';
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#fff3ea');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8a8496'; g.font = `600 22px ${F}`; g.fillText('9:41', 36, 52); g.fillText('5G', W - 80, 52);
  g.fillStyle = '#1d1a23'; g.font = `800 40px ${F}`; g.fillText('Policy servicing', 36, 130);
  g.fillStyle = '#5f5a6b'; g.font = `500 24px ${F}`; g.fillText('Health insurance · today', 36, 170);

  const rows = [
    ['Endorsement', 'Auto-verified by OCR', '#3fae98'],
    ['Health check-up', 'Booked in app', '#2fcf73'],
    ['Documents', 'Collected by voice bot', '#9b87f5'],
    ['Refund', 'Paid same day', '#e8553a']
  ];
  rows.forEach(([t, s, col], i) => {
    const y = 210 + i * 132, on = stage > 0 || i < 2;
    g.fillStyle = 'rgba(29,26,35,0.05)'; rr(g, 30, y, W - 60, 112, 22); g.fill();
    g.fillStyle = col; rr(g, 52, y + 30, 52, 52, 14); g.fill();
    g.fillStyle = '#ffffff'; g.font = `800 30px ${F}`; g.fillText(on ? '✓' : '…', 66, y + 67);
    g.fillStyle = '#1d1a23'; g.font = `700 28px ${F}`; g.fillText(t, 126, y + 50);
    g.fillStyle = '#5f5a6b'; g.font = `500 22px ${F}`; g.fillText(s, 126, y + 84);
  });

  const y = 760;
  g.fillStyle = stage === 2 ? '#e8553a' : '#ffe4d6'; rr(g, 30, y, W - 60, 190, 28); g.fill();
  g.fillStyle = stage === 2 ? '#ffffff' : '#c2401f'; g.font = `600 24px ${F}`; g.fillText('Turnaround time', 56, y + 50);
  g.font = `800 58px ${F}`; g.fillText(stage === 2 ? 'Same day' : '3 days', 56, y + 122);
  g.font = `600 22px ${F}`; g.fillText(stage === 2 ? 'Shipped ✓' : 'Building…', 56, y + 162);
}

function drawDoc(c) {
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#e3d8cf';
  [40, 70, 100, 130, 160].forEach((y, i) => g.fillRect(28, y, i % 2 ? 150 : 200, 12));
  g.fillStyle = '#2fcf73'; g.beginPath(); g.arc(190, 250, 42, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(170, 252); g.lineTo(186, 268); g.lineTo(212, 236); g.stroke();
  g.fillStyle = '#1b1f36'; g.font = '700 26px "JetBrains Mono", monospace'; g.fillText('OCR', 28, 262);
}
