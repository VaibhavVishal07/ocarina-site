// The laptop. One model, one camera, and a scroll position that decides both.
// Built to film.js with tools/build.sh.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import panels from "./panels.json";

const film = document.querySelector(".film"), stage = film.querySelector(".hold"), canvas = film.querySelector("canvas");
const small = matchMedia("(max-width: 960px)");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const span = (t, a, b) => ease(clamp((t - a) / (b - a)));

/* ---------- the machine, one unit to 10 cm ---------- */
const W = 3.126, D = 2.212, H = .112, LID = .046, SW = 3.01, SH = SW * 10 / 16;

function plate(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
// A flat slab lying down, its top at y = 0.
function slab(w, d, r, h, bevel, detail = 20) {
  const g = new THREE.ExtrudeGeometry(plate(w - bevel * 2, d - bevel * 2, Math.max(.001, r - bevel)), { depth: h - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: detail });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel - h, 0);
  return g;
}
function drawing(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 60);

  // A room with nothing in it but lights, for the metal to have something to reflect.
  const room = new THREE.Scene();
  const lamp = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  room.background = new THREE.Color("#141b20");
  lamp("#f4f8fb", 8, 9, 3.4, 0, 7, -3); lamp("#b9d6e6", 5, 3, 7, -8, 2.5, 1); lamp("#ffffff", 6, 1.1, 7, 8, 3, 2); lamp("#7fa6bb", 2, 11, 2, 0, 1.5, 9); lamp("#d5e6ef", 4, 9, .8, 0, 1, -9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, .035).texture; pmrem.dispose();

  const loader = new THREE.TextureLoader(), cut = small.matches ? "-s" : "";
  const [now, done, bare] = await Promise.all(["now", "done", "bare"].map(async name => {
    const t = await loader.loadAsync("media/" + name + cut + ".webp");
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }));

  const metal = new THREE.MeshPhysicalMaterial({ color: "#b4bbc1", metalness: 1, roughness: .33, clearcoat: .25, clearcoatRoughness: .4 });
  const black = new THREE.MeshStandardMaterial({ color: "#06080a", metalness: .2, roughness: .42 });
  const keycap = new THREE.MeshStandardMaterial({ color: "#0d1115", metalness: .1, roughness: .55 });

  const mac = new THREE.Group(); scene.add(mac);
  const add = (parent, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };
  add(mac, slab(W, D, .13, H, .022), metal);

  // Keyboard
  const KW = 2.72, KD = 1.1, KZ = -.36, unit = KW / 14.5, row = KD / 6;
  add(mac, slab(KW + .05, KD + .05, .05, .02, .002), black, 0, .0015, KZ);
  const legend = [
    [["esc", 1.5], "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", ["", 1]],
    ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", ["delete", 1.5]],
    [["tab", 1.5], ..."QWERTYUIOP[]\\"],
    [["caps lock", 1.75], ..."ASDFGHJKL;'", ["return", 1.75]],
    [["shift", 2.25], ..."ZXCVBNM,./", ["shift", 2.25]],
    ["fn", "⌃", "⌥", ["⌘", 1.25], ["", 5], ["⌘", 1.25], "⌥", "◀", "▲", "▶"]
  ];
  const caps = [], spots = [];
  legend.forEach((keys, r) => {
    let x = -KW / 2;
    keys.forEach(key => {
      const [name, w] = Array.isArray(key) ? key : [key, 1], cx = x + w * unit / 2, cz = KZ - KD / 2 + (r + .5) * row;
      const g = slab(w * unit - .024, row - .024, .022, .016, .003, 4); g.translate(cx, .015, cz); caps.push(g);
      spots.push([name, (cx + KW / 2) / KW, (r + .5) / 6]); x += w * unit;
    });
  });
  add(mac, mergeGeometries(caps), keycap);
  const letters = drawing(2048, 828, (c, w, h) => {
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
    spots.forEach(([name, x, y]) => { c.font = `500 ${name.length > 2 ? 24 : 40}px Geist, -apple-system, sans-serif`; c.fillText(name, x * w, y * h); });
  });
  const backlight = new THREE.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false, toneMapped: false });
  add(mac, new THREE.PlaneGeometry(KW, KD).rotateX(-Math.PI / 2), backlight, 0, .0165, KZ);
  const pad = new THREE.MeshPhysicalMaterial({ color: "#aab1b7", metalness: 1, roughness: .42 });
  add(mac, slab(1.28, .78, .05, .01, .002), black, 0, .0008, .64); add(mac, slab(1.27, .77, .046, .01, .002), pad, 0, .002, .64);

  // Lid, hinged along the back edge
  const lid = new THREE.Group(); lid.position.set(0, .006, -D / 2 + .012); mac.add(lid);
  const shell = slab(W, D - .02, .13, LID, .016); shell.translate(0, LID + .004, D / 2 - .01); add(lid, shell, metal);
  const glassFront = slab(W - .02, D - .04, .12, .006, .001); add(lid, glassFront, new THREE.MeshPhysicalMaterial({ color: "#030506", roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05 }), 0, .005, D / 2 - .01);
  add(mac, new THREE.CylinderGeometry(.026, .026, W * .78, 20).rotateZ(Math.PI / 2), black, 0, .004, -D / 2 + .016);

  // The mark on the back: the icon's dotted O, lit from inside like the screen.
  const mark = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, color: "#fff", map: drawing(512, 640, (c, w) => {
    c.fillStyle = "#fff"; const s = w / 5;
    [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."].forEach((line, y) => [...line].forEach((on, x) => { if (on === "#") { c.beginPath(); c.arc((x + .5) * s, (y + .5) * s * .88, s * .36, 0, 7); c.fill(); } }));
  }) });
  add(lid, new THREE.PlaneGeometry(.36, .45).rotateX(-Math.PI / 2), mark, 0, LID + .0055, D / 2);

  // Screen. Everything on it is drawn by these two shaders, so it is exactly
  // the colour of the page's own drawing and never tinted by the room.
  const face = new THREE.Group(); face.rotation.x = Math.PI / 2; face.position.set(0, -.0035, SH / 2 + .12); lid.add(face);
  const shared = { now: { value: now }, done: { value: done }, after: { value: 0 } };
  const rounded = `float edge(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;
  const vertex = `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const screen = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...shared, bare: { value: bare }, split: { value: 0 }, on: { value: 1 } }, vertexShader: vertex, fragmentShader: `
    varying vec2 v; uniform sampler2D now, done, bare; uniform float after, split, on; ${rounded}
    void main(){
      vec4 full = mix(texture2D(now, v), texture2D(done, v), after);
      vec3 c = mix(full.rgb, texture2D(bare, v).rgb, split) * on;
      float d = edge((v - .5) * vec2(1.6, 1.), vec2(.8, .5), .022);
      gl_FragColor = vec4(mix(vec3(.0012, .0018, .0024), c, step(.001, on)), 1. - smoothstep(-fwidth(d), 0., d));
      #include <colorspace_fragment>
    }` });
  add(face, new THREE.PlaneGeometry(SW, SH), screen);

  const pieces = panels.map((panel, index) => {
    const px = SW / 1152, w = panel.w * px, h = panel.h * px;
    const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...shared, box: { value: new THREE.Vector4(panel.x / 1152, 1 - (panel.y + panel.h) / 720, panel.w / 1152, panel.h / 720) }, size: { value: new THREE.Vector2(panel.w, panel.h) }, r: { value: panel.r || 10 }, lift: { value: 0 }, alpha: { value: 1 } }, vertexShader: vertex, fragmentShader: `
      varying vec2 v; uniform sampler2D now, done; uniform vec4 box; uniform vec2 size; uniform float after, r, lift, alpha; ${rounded}
      void main(){
        vec2 at = box.xy + v * box.zw;
        vec3 c = mix(texture2D(now, at), texture2D(done, at), after).rgb;
        float d = edge((v - .5) * size, size * .5, r), aa = fwidth(d);
        float rim = smoothstep(-1.6 - aa, -1.2, d);
        c += lift * (rim * vec3(.34, .62, .78) * (.35 + .65 * v.y) + vec3(.035, .08, .11) * smoothstep(.2, 1., v.y));
        gl_FragColor = vec4(c, alpha * (1. - smoothstep(-aa, 0., d)));
        #include <colorspace_fragment>
      }` });
    const mesh = add(face, new THREE.PlaneGeometry(w, h), m);
    const home = new THREE.Vector3((panel.x + panel.w / 2 - 576) * px, (360 - panel.y - panel.h / 2) * px, .001);
    // Tabs come furthest forward, the terminal least, so the layers read as layers.
    const out = { pin: .74 + index * .07, tab: panel.on ? .95 : .5 + (index % 3) * .08, end: .42, term: .26, tasks: .66 }[panel.k];
    const side = { term: 0, tasks: .2 }[panel.k] ?? -.18;
    mesh.renderOrder = 2 + Math.round(out * 100);
    return { mesh, m, home, out, side, index };
  });

  // Ground: a shadow, and the light that gets out from under the lid.
  const blob = (inner, w, d, additive) => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, map: drawing(256, 256, c => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, inner); g.addColorStop(.45, inner.replace("1)", ".42)")); g.addColorStop(1, inner.replace("1)", "0)")); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }) });
    const o = add(mac, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, 0, -H - .004, 0); o.renderOrder = -1; return m;
  };
  const shadow = blob("rgba(0,8,14,1)", 5.2, 4, false), spill = blob("rgba(70,170,225,1)", 7, 5.4, true);
  // What the screen throws on the keys. Painted, because a point light leaves a hot spot on metal.
  const wash = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, map: drawing(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#7fa9bd"); g.addColorStop(.35, "#2b4350"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, w, h); }) });
  add(mac, new THREE.PlaneGeometry(W * .9, D * .94).rotateX(-Math.PI / 2), wash, 0, .019, 0);
  const key = new THREE.DirectionalLight("#e8f6ff", 1.1); key.position.set(-3, 5, 2); scene.add(key);

  /* ---------- the story, in screens of scroll ---------- */
  // turn and tilt are the camera's angle, far its distance, x where the laptop
  // sits across the page (1 is half the width), y the same downwards.
  const shots = [
    { t: 0,    turn: 0,    tilt: .2,  far: 9.0,  up: .72, x: 0,    y: .36, lid: 1.9 },
    { t: .22,  turn: 0,    tilt: .2,  far: 9.0,  up: .72, x: 0,    y: .36, lid: 1.9 },
    { t: 1.0,  turn: -.62, tilt: .24, far: 9.2,  up: .86, x: .4,  y: 0,   lid: 1.86 },
    { t: 1.85, turn: -.42, tilt: .2,  far: 8.9,  up: .86, x: .4,  y: 0,   lid: 1.86 },
    { t: 2.55, turn: .42,  tilt: .42, far: 9.0,  up: .5,  x: -.38, y: .02, lid: 1.5 },
    { t: 3.05, turn: .56,  tilt: .5,  far: 9.0,  up: .1,  x: -.38, y: .04, lid: 0 },
    { t: 4.3,  turn: .98,  tilt: .64, far: 8.6,  up: 0,   x: -.38, y: .04, lid: 0 },
    { t: 4.95, turn: .36,  tilt: .22, far: 8.8,  up: .74, x: .36,  y: 0,   lid: 1.88 },
    { t: 5.9,  turn: .22,  tilt: .18, far: 8.4,  up: .8,  x: .36,  y: 0,   lid: 1.88 },
    { t: 6.9,  turn: -.3,  tilt: .16, far: 8.3,  up: .86, x: -.38, y: 0,   lid: 1.88 },
    { t: 7.7,  turn: -.1,  tilt: .12, far: 7.7,  up: .9,  x: -.38, y: 0,   lid: 1.88 }
  ];
  function shot(t) {
    let i = 0; while (i < shots.length - 2 && t > shots[i + 1].t) i++;
    const a = shots[i], b = shots[i + 1], k = ease(clamp((t - a.t) / (b.t - a.t))), o = {};
    for (const name in a) o[name] = mix(a[name], b[name], k); return o;
  }

  // tools/stills.mjs asks for a fixed view of the same scene.
  const beats = [...film.querySelectorAll(".beat")].map(node => ({ node, from: +node.dataset.from, to: +node.dataset.to }));
  const head = film.querySelector(".lead"), sky = film.querySelector(".sky"), night = film.querySelector(".night");
  const list = film.querySelector(".night-list"), items = [...list.querySelectorAll(".task")], clock = list.querySelector("time");
  const corner = new THREE.Vector3();
  let width = 0, height = 0, t = 0, goal = 0, opened = 0, began = 0, px = 0, py = 0, mx = 0, my = 0, running = false, seen = false;

  // On a phone the laptop sits in the middle of whatever the words leave free.
  let free = [];
  function middle(t) {
    let i = 0; while (i < free.length - 2 && t > free[i + 1][0]) i++;
    const [a, b] = [free[i], free[i + 1]]; return mix(a[1], b[1], ease(clamp((t - a[0]) / (b[0] - a[0]))));
  }
  function measure() {
    width = stage.clientWidth; height = stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(width, height, false);
    camera.aspect = width / height;
    free = beats.map(b => [(b.from + b.to) / 2, (b.node.offsetTop + 40) / height - 1]); wake();
  }
  function where() { goal = clamp(-film.getBoundingClientRect().top / innerHeight, 0, 7.7); wake(); }

  function pose(time) {
    const s = shot(t), phone = small.matches, tall = width / height < 1, flat = phone && !tall;
    if (film.dataset.still) Object.assign(s, JSON.parse(film.dataset.still));
    opened = clamp((time - began) / 1500); const wakeUp = 1 - Math.pow(1 - opened, 4);
    // Phone: the words sit below and the laptop above, whatever the shot asks for.
    const x = phone ? (flat ? -.5 * span(t, .22, 1) : 0) : s.x, y = phone ? (flat ? .1 : middle(t)) : s.y, first = 1 - span(t, .22, 1);
    const fit = tall ? 1.16 / Math.max(.42, width / height) * mix(.86, .76, first) : Math.max(1, 1.62 / (width / height));
    const far = s.far * fit, turn = s.turn * (phone ? .62 : 1) + mx * .1, tilt = s.tilt + my * .05;
    camera.position.set(Math.sin(turn) * Math.cos(tilt) * far, s.up + Math.sin(tilt) * far, Math.cos(turn) * Math.cos(tilt) * far);
    camera.lookAt(0, s.up, 0); camera.clearViewOffset(); camera.updateMatrixWorld();
    // At the top of the page the laptop starts just under the button, however tall the page is.
    corner.set(0, 2.1, -D / 2 - .6).project(camera);
    const under = head.offsetTop + head.offsetHeight + (phone ? 22 : 34) - (1 - corner.y) / 2 * height;
    camera.setViewOffset(width, height, -x * width / 2, -mix(y * height / 2, under, first), width, height);
    lid.rotation.x = -mix(.25, 1, wakeUp) * s.lid;

    const lift = span(t, .35, 1.1) * (1 - span(t, 1.75, 2.3)), back = 1 - span(t, 5.95, 6.75);
    const off = span(t, 5.0, 5.14) * (1 - span(t, 5.82, 5.98)), away = t > 5.5 ? back : 0;
    const spread = Math.max(lift, away), power = (1 - off) * mix(.0, 1, clamp(opened * 2.2 - .5));
    shared.after.value = t > 3.6 ? 1 : 0;
    screen.uniforms.on.value = power; screen.uniforms.split.value = clamp(spread * 12);
    pieces.forEach(p => {
      // On the way back they arrive one after another instead of together.
      const own = away ? 1 - span(t, 5.95 + p.index * .035, 6.4 + p.index * .035) : lift, reach = away ? 2.6 : 1;
      p.mesh.position.set(p.home.x + p.side * own * (away ? 3.2 : 1), p.home.y + (away ? (p.index % 2 ? .3 : -.2) * own : .05 * own), p.home.z + p.out * own * reach + p.index * .0002);
      p.mesh.rotation.set(away ? own * (p.index % 2 ? .5 : -.4) : 0, away ? own * (p.side < 0 ? .9 : -.8) : 0, 0);
      p.m.uniforms.lift.value = clamp(own * 1.4); p.m.uniforms.alpha.value = away ? clamp((1 - own) * 2.6) * (1 - off) : 1;
      p.mesh.visible = own > .0005 && (away ? t > 5.9 : true);
    });
    const shut = 1 - clamp(s.lid / .6);
    wash.opacity = power * (1 - shut) * .2; backlight.opacity = power * .9; mark.opacity = mix(.55, 1, shut) * (off ? 1 - off * .9 : 1);
    spill.opacity = power * (shut > 0 ? .34 : .16) + (1 - span(t, .2, .9)) * .1; shadow.opacity = .62; if (film.dataset.still) spill.opacity = shadow.opacity = 0;
    scene.environmentIntensity = mix(1, .26, off) * mix(1, .72, shut); key.intensity = mix(1.1, .1, off) * mix(1, .5, shut);

    // The page around it.
    const lead = clamp(t / .42); head.style.opacity = 1 - lead; head.style.transform = `translate3d(0,${-t * height * .34}px,0)`; head.style.visibility = lead >= 1 ? "hidden" : "";
    sky.style.opacity = mix(1, .0, Math.max(span(t, 2.3, 3.0) * (1 - span(t, 4.35, 4.9)), span(t, 4.98, 5.2) * (1 - span(t, 5.85, 6.5))));
    sky.style.transform = `translate3d(${mx * -14}px,${-t * height * .035}px,0)`;
    night.style.opacity = 1 - off; night.style.transform = `translate3d(${mx * -22}px,${(4 - t) * height * .05}px,0)`;
    beats.forEach(b => {
      const show = Math.min(clamp((t - b.from) / .28), clamp((b.to - t) / .24)), mid = (t - (b.from + b.to) / 2) / (b.to - b.from);
      b.node.style.opacity = show; b.node.style.visibility = show > 0 ? "visible" : "hidden";
      b.node.style.transform = phone ? `translate3d(0,${(1 - show) * 24}px,0)` : `perspective(1200px) translate3d(0,${-mid * 90}px,0) rotateY(${mx * 3 + (1 - show) * 10}deg) rotateX(${my * -2}deg)`;
    });
    const hour = clamp((t - 3.05) / 1.05), minutes = Math.floor(23 * 60 + 42 + hour * 106) % 1440, h = Math.floor(minutes / 60);
    clock.textContent = `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    items.forEach((item, i) => item.classList.toggle("done", hour > (i + 1) / items.length - .02));
    renderer.render(scene, camera);
  }

  function frame(time) {
    if (!running) return;
    const dt = Math.min(50, time - (frame.last || time)); frame.last = time;
    const k = 1 - Math.exp(-dt / 95), p = 1 - Math.exp(-dt / 220);
    t = Math.abs(goal - t) > 2.5 ? goal : mix(t, goal, k); mx = mix(mx, px, p); my = mix(my, py, p);
    if (Math.abs(goal - t) < .0004) t = goal;
    pose(time);
    if (t === goal && Math.abs(mx - px) + Math.abs(my - py) < .002 && opened >= 1) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() { if (running || !seen) return; running = true; frame.last = 0; requestAnimationFrame(frame); }

  await document.fonts.ready;
  addEventListener("scroll", where, { passive: true }); addEventListener("resize", measure);
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; wake(); }, { passive: true });
  canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.remove("live"));
  goal = clamp(-film.getBoundingClientRect().top / innerHeight, 0, 7.7); t = goal; began = performance.now(); if (t > .5) began -= 1500;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else running = false; }).observe(stage);
  seen = true; measure(); canvas.style.opacity = 1;
}

if (document.documentElement.classList.contains("live")) start().catch(error => { console.warn(error); document.documentElement.classList.remove("live"); });
