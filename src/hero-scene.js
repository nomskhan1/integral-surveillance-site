// Homepage 3D scene. Edit this file, then rebuild /hero-scene.js:
//   npm i three esbuild && npx esbuild src/hero-scene.js --bundle --minify --format=esm --outfile=hero-scene.js
import {
  Scene, PerspectiveCamera, WebGLRenderer, Fog, Color, Group, Mesh, InstancedMesh, LineSegments,
  BoxGeometry, PlaneGeometry, CylinderGeometry, CapsuleGeometry, RingGeometry, CircleGeometry, BufferGeometry, EdgesGeometry,
  Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, ShaderMaterial,
  HemisphereLight, DirectionalLight, PointLight, Object3D, Vector3, AdditiveBlending, DoubleSide, MathUtils,
} from 'three';

const GOLD = 0xf2c14e, BLUE = 0x6ea0ff, GREEN = 0x34d399, RED = 0xf87171;

export function start(host, canvas, opts) {
  const still = opts.still;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  const scene = new Scene();
  scene.fog = new Fog(0x0d1930, 44, 92);
  const cam = new PerspectiveCamera(30, 1, 1, 160);

  const hemi = new HemisphereLight(0x9db8ea, 0x0b1220, 1.5);
  const sun = new DirectionalLight(0xffffff, 2);
  sun.position.set(16, 22, 24);
  scene.add(hemi, sun);

  // small seeded random, so the block looks the same on every visit
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const std = (color, o) => new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...o });
  const box = (w, h, d, mat, x, y, z, parent = scene) => {
    const m = new Mesh(new BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const edgeMat = new LineBasicMaterial({ color: 0x6f8fc4, transparent: true, opacity: 0.45 });
  const outline = (m) => m.add(new LineSegments(new EdgesGeometry(m.geometry), edgeMat));

  // ---------- ground, street, sidewalk
  const ground = new Mesh(new PlaneGeometry(240, 240), std(0x101d36));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  box(240, 0.05, 7.4, std(0x0a1326), 0, 0.03, 12.4);
  box(240, 0.16, 2.6, std(0x26365a), 0, 0.08, 7.3);
  const dash = new InstancedMesh(new BoxGeometry(1.7, 0.02, 0.18), new MeshBasicMaterial({ color: GOLD }), 40);
  const dummy = new Object3D();
  for (let i = 0; i < 40; i++) {
    dummy.position.set(-70 + i * 3.6, 0.08, 12.4);
    dummy.updateMatrix();
    dash.setMatrixAt(i, dummy.matrix);
  }
  scene.add(dash);

  // ---------- main building
  const W = 9, H = 15, D = 8;
  const wall = std(0x2a3f69);
  const tower = box(W, H, D, wall, 0, H / 2, 0);
  outline(tower);
  outline(box(W + 0.5, 0.4, D + 0.5, std(0x3a5488), 0, H + 0.2, 0));
  box(2.4, 1.3, 2, std(0x3a5488), -2, H + 1, -1.4);

  const winSpots = [];
  for (let f = 0; f < 6; f++) {
    const y = 4.1 + f * 1.86;
    for (let c = 0; c < 6; c++) winSpots.push([-3.6 + c * 1.44, y, D / 2 + 0.03, 0]);
    for (let c = 0; c < 5; c++) winSpots.push([W / 2 + 0.03, y, -3 + c * 1.5, Math.PI / 2]);
  }
  const windows = new InstancedMesh(new PlaneGeometry(0.92, 1.16), new MeshBasicMaterial({ color: 0xffffff }), winSpots.length);
  const winState = winSpots.map(([x, y, z, r], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, r, 0);
    dummy.updateMatrix();
    windows.setMatrixAt(i, dummy.matrix);
    return { lit: rnd() < 0.55, v: 0, at: rnd(), warm: rnd() };
  });
  dummy.rotation.set(0, 0, 0);
  scene.add(windows);

  // ground floor glass, canopy, door and card reader
  const lobby = new Mesh(new PlaneGeometry(7.6, 2.1), new MeshBasicMaterial({ color: 0xffd98a }));
  lobby.position.set(0, 1.3, D / 2 + 0.03);
  scene.add(lobby);
  for (let i = 0; i < 5; i++) box(0.12, 2.2, 0.12, wall, -3.8 + i * 1.9, 1.3, D / 2 + 0.06);
  box(4.4, 0.22, 1.7, std(0x3a5488), 0.95, 2.75, D / 2 + 0.8);
  const door = box(1.5, 2, 0.1, std(0x16264a), 0.95, 1.12, D / 2 + 0.1);
  const reader = box(0.26, 0.42, 0.12, new MeshBasicMaterial({ color: RED }), 2.15, 1.35, D / 2 + 0.16);
  const halo = new Mesh(new CircleGeometry(0.75, 28), new MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false }));
  halo.position.set(2.15, 1.35, D / 2 + 0.26);
  scene.add(halo);
  const lobbyLight = new PointLight(0xffd07a, 40, 14);
  lobbyLight.position.set(0.9, 2.2, 6);
  scene.add(lobbyLight);

  // ---------- parking garage: open decks with cars
  const garage = new Group();
  garage.position.set(12.6, 0, 0.2);
  scene.add(garage);
  const GW = 11.5, GD = 8;
  const deckMat = std(0x33497a);
  for (let l = 0; l < 4; l++) {
    outline(box(GW, 0.34, GD, deckMat, 0, l * 2.25 + 0.17, 0, garage));
    if (l) outline(box(GW, 0.6, 0.14, deckMat, 0, l * 2.25 + 0.6, GD / 2 - 0.07, garage));
    if (l) outline(box(0.14, 0.6, GD, deckMat, GW / 2 - 0.07, l * 2.25 + 0.6, 0, garage));
  }
  for (let i = 0; i < 4; i++) for (const z of [-GD / 2 + 0.3, GD / 2 - 0.3]) box(0.34, 6.9, 0.34, deckMat, -GW / 2 + 0.3 + i * ((GW - 0.6) / 3), 3.4, z, garage);
  box(GW - 0.4, 6.6, 0.1, new MeshBasicMaterial({ color: 0x4a4a45 }), 0, 3.5, -GD / 2 + 0.6, garage);
  for (let l = 0; l < 3; l++) {
    const strip = new Mesh(new PlaneGeometry(GW - 1.6, 0.18), new MeshBasicMaterial({ color: 0xffe3a6, side: DoubleSide }));
    strip.rotation.x = Math.PI / 2;
    strip.position.set(0, l * 2.25 + 2.2, 1.4);
    garage.add(strip);
  }
  const garageLight = new PointLight(0xffd9a0, 60, 16);
  garageLight.position.set(0, 4.6, 5.4);
  garage.add(garageLight);
  const paint = [0xe8edf5, 0x3f6fd8, 0xb23b48, 0x8d99ad, 0xf2c14e, 0x5b6c8c];
  const carBody = new BoxGeometry(2.3, 0.52, 1.06), carTop = new BoxGeometry(1.25, 0.42, 0.92);
  const carUnder = new BoxGeometry(1.9, 0.3, 1.1), tyre = std(0x070d1a);
  const glass = std(0x0c1730, { roughness: 0.3 });
  function car(color, parent) {
    const g = new Group();
    const b = new Mesh(carBody, std(color, { roughness: 0.45 }));
    b.position.y = 0.48;
    const t = new Mesh(carTop, glass);
    t.position.set(-0.12, 0.93, 0);
    const u = new Mesh(carUnder, tyre);
    u.position.y = 0.17;
    g.add(b, t, u);
    parent.add(g);
    return g;
  }
  for (let l = 0; l < 4; l++) for (let i = 0; i < 6; i++) {
    if (rnd() < 0.24) continue;
    const c = car(paint[Math.floor(rnd() * paint.length)], garage);
    c.rotation.y = Math.PI / 2;
    c.scale.setScalar(0.82);
    c.position.set(-4.6 + i * 1.84, l * 2.25 + 0.34, l === 3 ? 0.6 : 1.7);
  }

  // ---------- neighbours, fading into the distance
  const far = std(0x182747);
  for (const [x, z, w, h, d] of [[-13, -4, 8, 9, 8], [-25, -7, 9, 14, 9], [3, -15, 11, 20, 8], [17, -15, 9, 13, 8], [31, -8, 10, 17, 10], [-12, -19, 9, 16, 8], [29, -26, 12, 24, 9], [-29, -24, 12, 20, 10], [-17, 24, 9, 5, 7], [27, 25, 11, 6, 8]]) outline(box(w, h, d, far, x, h / 2, z));

  // ---------- moving cars
  const lightGeo = new BoxGeometry(0.08, 0.16, 0.24);
  const beamMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;void main(){float a=(1.-u.x)*(1.-u.x)*smoothstep(.0,.35,u.y)*smoothstep(1.,.65,u.y);gl_FragColor=vec4(1.,.88,.6,a*.4);}',
  });
  const traffic = [[0xe8edf5, 1, 10.8, 5.2, 0], [0xb23b48, -1, 14, 4.4, 14], [0x3f6fd8, 1, 10.8, 5.2, 27], [0xf2c14e, -1, 14, 4.4, 38], [0x8d99ad, -1, 14, 4.4, 52]].map(([color, dir, z, speed, off]) => {
    const g = car(color, scene);
    g.scale.setScalar(1.12);
    for (const s of [-0.34, 0.34]) {
      const f = new Mesh(lightGeo, new MeshBasicMaterial({ color: 0xfff2cf })); f.position.set(1.16, 0.52, s);
      const r = new Mesh(lightGeo, new MeshBasicMaterial({ color: 0xff4d4d })); r.position.set(-1.16, 0.52, s);
      g.add(f, r);
    }
    const beam = new Mesh(new PlaneGeometry(4.6, 2), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(3.5, 0.1, 0);
    g.add(beam);
    g.position.set(0, 0.05, z);
    if (dir < 0) g.rotation.y = Math.PI;
    return { g, dir, speed, off };
  });
  const SPAN = 66;

  // ---------- security cameras with sweeping, tracking beams
  const coneGeo = new CylinderGeometry(0, 1, 1, 40, 1, true);
  coneGeo.translate(0, -0.5, 0);
  coneGeo.rotateX(-Math.PI / 2); // tip at the origin, opening along +z
  const coneMat = (color) => new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    uniforms: { c: { value: new Color(color) }, k: { value: 1 } },
    vertexShader: 'varying float d;void main(){d=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 c;uniform float k;varying float d;void main(){gl_FragColor=vec4(c,k*(.05+.3*pow(1.-d,1.6)));}',
  });
  const shell = std(0xf4f7fb, { roughness: 0.4 });
  const watchers = [
    { p: [-4.7, 5.4, 4.5], home: [-7, 11.4], sweep: 6, color: BLUE, rate: 0.34, ph: 0 },
    { p: [4.9, 7.4, 4.5], home: [5, 11.8], sweep: 6, color: GOLD, rate: 0.27, ph: 2 },
    { p: [18.5, 7.6, 4.6], home: [17, 11.4], sweep: 6, color: BLUE, rate: 0.31, ph: 4 },
  ].map((w) => {
    const head = new Group();
    head.position.set(...w.p);
    const b = new Mesh(new BoxGeometry(0.46, 0.42, 1), shell);
    const lens = new Mesh(new CylinderGeometry(0.17, 0.17, 0.2, 18), new MeshBasicMaterial({ color: w.color }));
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.56;
    head.add(b, lens);
    const cone = new Mesh(coneGeo, coneMat(w.color));
    cone.position.z = 0.6;
    head.add(cone);
    scene.add(head);
    const spot = new Mesh(new RingGeometry(0.94, 1, 48), new MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }));
    spot.rotation.x = -Math.PI / 2;
    spot.position.y = 0.12;
    scene.add(spot);
    // corner brackets drawn around the car this camera is following
    const pts = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push(x, y, z, x * 0.6, y, z, x, y, z, x, y * 0.45, z, x, y, z, x, y, z * 0.45);
    const bg = new BufferGeometry();
    bg.setAttribute('position', new Float32BufferAttribute(pts, 3));
    const bracket = new LineSegments(bg, new LineBasicMaterial({ color: w.color, transparent: true, opacity: 0, depthTest: false }));
    bracket.scale.set(1.65, 0.85, 0.95);
    scene.add(bracket);
    return { ...w, head, cone, spot, bracket, target: new Vector3(w.home[0], 0, w.home[1]), seen: 0 };
  });

  // ---------- Wi-Fi on the roof
  const ap = box(0.9, 0.24, 0.9, shell, 2.1, H + 0.55, 1.6);
  box(0.12, 1, 0.12, shell, 2.1, H + 0.2, 1.6);
  const rings = [0, 1, 2].map(() => {
    const r = new Mesh(new RingGeometry(0.965, 1, 72), new MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0, side: DoubleSide, blending: AdditiveBlending, depthWrite: false }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(2.1, H + 0.75, 1.6);
    scene.add(r);
    return r;
  });

  // ---------- a visitor with a key card
  const person = new Group();
  const pb = new Mesh(new CapsuleGeometry(0.2, 0.62, 4, 12), std(0xe8edf5));
  pb.position.y = 0.6;
  const ph = new Mesh(new CapsuleGeometry(0.15, 0.05, 4, 12), std(0xd9a679));
  ph.position.y = 1.24;
  person.add(pb, ph);
  scene.add(person);

  // ---------- labels
  const anchors = { cameras: new Vector3(-4.7, 6.2, 4.6), door: new Vector3(2.15, 2.2, 5), wifi: new Vector3(2.1, H + 1.3, 1.6) };
  const labels = [...host.querySelectorAll('[data-anchor]')].map((el) => ({ el, a: anchors[el.dataset.anchor] }));

  // ---------- layout
  let w = 0, h = 0, wide = true, dist = 50, quality = 1;
  const look = new Vector3();
  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    if (!w || !h) return;
    wide = w > 960;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, wide ? 1.75 : 1.5) * quality);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    dist = wide ? 55 : 58;
    if (wide) cam.setViewOffset(w, h, -w * 0.205, h * 0.015, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }

  const px = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!still) addEventListener('pointermove', (e) => {
    px.tx = e.clientX / innerWidth - 0.5; px.ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  const col = new Color(), cold = new Color(0x1a2947), warm = new Color(0xffd282), cool = new Color(0xcfe0ff);
  const duskHaze = new Color(0x343c69), nightHaze = new Color(0x0d1930); // match .sky and .hero3d in styles.css
  const duskSun = new Color(0xffb27a), nightSun = new Color(0x8fb0ff), v = new Vector3(), goal = new Vector3();
  const ease = (x) => MathUtils.smoothstep(x, 0, 1);

  function frame(t, dt, draw = true) {
    // dusk (0) to night (1) and back, about once every 50 seconds
    const night = ease(0.5 - 0.5 * Math.cos(t * 0.125 + 0.9));
    host.style.setProperty('--dusk', (1 - night).toFixed(3));
    scene.fog.color.lerpColors(duskHaze, nightHaze, night);
    sun.color.lerpColors(duskSun, nightSun, night);
    sun.intensity = 2.7 - 1.4 * night;
    hemi.intensity = 2.2 - 0.8 * night;
    lobbyLight.intensity = 18 + 40 * night;

    winState.forEach((s, i) => {
      const on = s.lit || night > 0.35 + s.at * 0.8 ? 1 : 0;
      if (!still && Math.random() < dt * 0.012) s.lit = !s.lit;
      s.v += (on - s.v) * Math.min(1, dt * 3);
      col.lerpColors(cold, s.warm < 0.75 ? warm : cool, s.v * (0.55 + 0.45 * night));
      windows.setColorAt(i, col);
    });
    windows.instanceColor.needsUpdate = true;

    for (const c of traffic) {
      const x = ((c.off + t * c.speed) % SPAN) - SPAN / 2;
      c.g.position.x = c.dir * x + 4;
    }

    for (const c of watchers) {
      let best = null, bd = 7.5;
      for (const tr of traffic) {
        const d = Math.abs(tr.g.position.x - c.home[0]);
        if (d < bd) { bd = d; best = tr; }
      }
      if (best) goal.set(best.g.position.x, 0, best.g.position.z);
      else goal.set(c.home[0] + Math.sin(t * c.rate * 2 + c.ph) * c.sweep, 0, c.home[1]);
      c.target.lerp(goal, Math.min(1, dt * (best ? 4 : 1.6)));
      const locked = best && c.target.distanceTo(goal) < 1.6;
      c.seen += ((locked ? 1 : 0) - c.seen) * Math.min(1, dt * 7);
      c.head.lookAt(c.target);
      const len = c.head.position.distanceTo(c.target), r = 2;
      c.cone.scale.set(r, r, len);
      c.cone.material.uniforms.k.value = 0.65 + 0.45 * night + 0.25 * c.seen;
      c.spot.position.x = c.target.x; c.spot.position.z = c.target.z;
      c.spot.scale.set(r * 1.05, r * 1.25, 1);
      if (best) c.bracket.position.set(best.g.position.x, 0.72, best.g.position.z);
      c.bracket.material.opacity = c.seen;
    }

    rings.forEach((r, i) => {
      const p = (t * 0.24 + i / 3) % 1;
      r.scale.setScalar(0.6 + p * 6.4);
      r.material.opacity = 0.75 * (1 - p) * Math.min(1, p * 6);
    });
    ap.rotation.y = 0.4;

    // walk up, tap the card, door opens, go in
    const s = t % 13;
    const walk = MathUtils.clamp(s / 6, 0, 1), enter = MathUtils.clamp((s - 7.6) / 1.4, 0, 1);
    person.position.set(MathUtils.lerp(-9, 1.7, walk) - 0.75 * enter, 0.16 + Math.abs(Math.sin(s * 7)) * 0.06 * (s < 6 || (enter > 0 && enter < 1) ? 1 : 0), MathUtils.lerp(MathUtils.lerp(7.3, 5.1, ease(MathUtils.clamp((walk - 0.75) * 4, 0, 1))), 3.4, enter));
    person.visible = enter < 1;
    const ok = s > 6.7 && s < 10;
    reader.material.color.set(ok ? GREEN : RED);
    halo.material.color.set(ok ? GREEN : RED);
    halo.material.opacity = ok ? 0.75 : 0.35;
    const open = MathUtils.clamp((s - 6.9) / 0.6, 0, 1) * (1 - MathUtils.clamp((s - 9.4) / 0.6, 0, 1));
    door.scale.x = 1 - 0.85 * open;
    door.position.x = 0.95 - 0.64 * open;

    // slow orbit, plus a little movement with the pointer
    px.x += (px.tx - px.x) * Math.min(1, dt * 2); px.y += (px.ty - px.y) * Math.min(1, dt * 2);
    const az = 0.56 + Math.sin(t * 0.09) * 0.13 + px.x * 0.14, el = 0.36 + Math.sin(t * 0.07 + 1) * 0.03 - px.y * 0.06;
    look.set(wide ? 5 : 4.5, 6.4, 2);
    cam.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(look);
    if (!draw) return;
    renderer.render(scene, cam);

    for (const l of labels) {
      v.copy(l.a).project(cam);
      l.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
    }
  }

  let t = opts.time || 8.2, last = 0, raf = 0, onScreen = true, paused = !!opts.paused, frames = 0, since = 0, slow = 0, gaveUp = false;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    // slow device: draw with less detail, and if that is not enough keep the still picture
    if (++frames === 45) {
      const ms = (now - since) / frames;
      frames = 0; since = now;
      if (ms > 42 && ++slow > 1) {
        slow = 0;
        if (quality > 0.6) { quality -= 0.2; size(); } else if (ms > 70) { gaveUp = true; raf = 0; frame(t, 0); return; }
      } else if (ms <= 42) slow = 0;
    }
    last = now; t += dt;
    frame(t, dt);
    raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    const run = !still && !gaveUp && !paused && onScreen && !document.hidden;
    if (run && !raf) { last = since = performance.now(); frames = 0; raf = requestAnimationFrame(tick); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  size();
  for (let i = 0; i < 40; i++) frame(t - 2 + i * 0.05, 0.05, false); // settle, so the first view is a finished one
  frame(t, 0);
  new ResizeObserver(() => { size(); if (!raf && w) frame(t, 0); }).observe(canvas);
  new IntersectionObserver((e) => { onScreen = e[0].isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', () => { paused = true; sync(); host.classList.remove('scene-on'); });
  host.classList.add('scene-on');
  sync();
  return { pause(p) { paused = p; sync(); } };
}
