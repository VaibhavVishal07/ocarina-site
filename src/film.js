// The laptop. One model, one camera, and a scroll position that decides both.
// Built to film.js with tools/build.sh.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Reflector } from "three/addons/objects/Reflector.js";

const film = document.querySelector(".film"), stage = film.querySelector(".hold"), canvas = film.querySelector("canvas");
const small = matchMedia("(max-width: 960px)");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
// Leaves slowly, arrives softly.
const swing = t => t < .32 ? 2.6 * t * t * (1.15 - .4 * t) : 1 - Math.pow(1 - (t - .32) / .68, 2.7) * (1 - 2.6 * .1024 * (1.15 - .128));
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
  const [now, done, bare, blank, voice] = await Promise.all(["now", "done", "bare", "blank", "voice"].map(async name => {
    const t = await loader.loadAsync("media/" + name + cut + ".webp");
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }));

  voice.generateMipmaps = false; voice.minFilter = THREE.LinearFilter; // or a hairline shows where the words end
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

  // Screen. Drawn by its own shader, so it is exactly the colour of the page's
  // drawing and never tinted by the room. Positions are in the drawing's pixels.
  const face = new THREE.Group(); face.rotation.x = Math.PI / 2; face.position.set(0, -.0035, SH / 2 + .12); lid.add(face);
  const screen = new THREE.ShaderMaterial({ transparent: true, uniforms: {
    now: { value: now }, done: { value: done }, bare: { value: bare }, blank: { value: blank }, voice: { value: voice },
    clear: { value: 0 }, dead: { value: 0 }, bar: { value: 0 }, heard: { value: 0 }, flip: { value: 0 },
    after: { value: 0 }, on: { value: 1 }, typed: { value: 0 }, back: { value: 1 }, spot: { value: new THREE.Vector4(0, 0, 1, 1) }, dim: { value: 0 }
  }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `
    varying vec2 v; uniform sampler2D now, done, bare, blank, voice; uniform float after, on, typed, back, dim, clear, dead, bar, heard, flip; uniform vec4 spot;
    float edge(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){
      vec2 p = vec2(v.x * 1152., (1. - v.y) * 720.);
      vec3 full = mix(texture2D(now, v), texture2D(done, v), after).rgb, none = texture2D(bare, v).rgb;
      // The agent types: whole lines above the cursor, part of the line it is on.
      if (typed < 17.) {
        float line = floor((p.y - 108.2) / 24.3), head = floor(typed), x = 340. + fract(typed) * 462.;
        if (p.x > 330. && p.x < 806. && p.y > 104. && p.y < 540.) {
          float shown = line < head ? 1. : line > head ? 0. : step(p.x, x);
          full = mix(texture2D(blank, v).rgb, full, shown);
          if (line == head && p.x > x && p.x < x + 8. && fract((p.y - 108.2) / 24.3) > .12 && fract((p.y - 108.2) / 24.3) < .86) full = vec3(.62);
        }
      }
      if (p.x > 330. && p.x < 806. && p.y > 104. && p.y < 540.) full = mix(full, texture2D(blank, v).rgb, clear);
      // Speaking: the bar grows out of the microphone, and the words arrive one after another.
      if (bar > 0. && p.x > 316. && p.x < 820. && p.y > 620. && p.y < 693.) {
        vec2 q = vec2((p.x - 316.) / 504., 1. - (p.y - 620.) / 73.); float said = heard;
        if (p.x > said && p.x < 700.) q.x = 384. / 504.;
        if (p.x > 346.3 && p.x < 376.3 && abs(q.y - .5205) < .2) { float loud = .45 + .55 * abs(sin(heard * .14 + floor((p.x - 346.3) / 6.) * 1.9)); q.y = .5205 + clamp((q.y - .5205) / loud, -.2, .2); }
        float left = mix(757., 332.2, bar), d = edge(p - vec2((left + 805.) * .5, 655.), vec2((805. - left) * .5, 24.), 24.);
        vec3 pill = mix(texture2D(voice, q).rgb, vec3(.07), (1. - smoothstep(.4, 1.1, abs(d + .6))) * step(p.x, left + 26.) * step(bar, .999)); full = mix(full, pill, (1. - smoothstep(-.4, .4, d)) * smoothstep(0., .15, bar));
      }
      // The switch, off until it is pressed.
      if (flip < 1. && p.x > 260. && p.x < 295. && p.y > 612. && p.y < 637.) {
        vec3 under = texture2D(now, vec2(254. / 1152., v.y)).rgb;
        vec3 track = mix(mix(under, vec3(1.), .13), vec3(.0762, .3325, .9131), flip);
        full = mix(under, track, 1. - smoothstep(-.5, .5, edge(p - vec2(277.4, 624.4), vec2(14.4, 8.4), 8.4)));
        full = mix(full, vec3(1.), 1. - smoothstep(-.5, .5, length(p - vec2(mix(271.5, 283.4, flip), 624.4)) - 6.6));
      }
      // Coming back on: each column fills from the top, left to right.
      float col = p.x < 316. ? 0. : p.x < 822. ? .22 : .44;
      vec3 c = mix(none, full, smoothstep(0., .14, back * 1.7 - col - p.y / 720. * .95));
      float lit = 1. - smoothstep(-1., 1., edge(p - (spot.xy + spot.zw) * .5, (spot.zw - spot.xy) * .5, 13.));
      c *= on * (1. - dim * .74 * (1. - lit));
      // Out of power: the empty battery a Mac shows.
      if (dead > 0.) {
        vec2 b = p - vec2(576., 360.); float shell = abs(edge(b, vec2(76., 36.), 15.)) - 2.6, nub = edge(b - vec2(85., 0.), vec2(3.5, 11.), 3.), red = edge(b + vec2(58., 0.), vec2(8., 25.), 5.);
        c = mix(c, vec3(.36), dead * (1. - smoothstep(-.7, .7, min(shell, nub)))); c = mix(c, vec3(.9, .045, .03), dead * (1. - smoothstep(-.7, .7, red)));
      }
      float d = edge((v - .5) * vec2(1.6, 1.), vec2(.8, .5), .022);
      gl_FragColor = vec4(mix(vec3(.0012, .0018, .0024), c, step(.001, max(on, dead))), 1. - smoothstep(-fwidth(d), 0., d));
      #include <colorspace_fragment>
    }` });
  add(face, new THREE.PlaneGeometry(SW, SH), screen);

  // The light that pours out while the lid is on its way: thin sheets of it,
  // each fainter and wider than the one behind.
  const haze = drawing(256, 160, (c, w, h) => { c.filter = "blur(16px)"; c.fillStyle = "#fff"; c.fillRect(30, 24, w - 60, h - 48); });
  const beams = Array.from({ length: 22 }, (_, i) => {
    const m = new THREE.MeshBasicMaterial({ map: haze, color: "#6cc4f2", transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const o = add(face, new THREE.PlaneGeometry(SW * (1.02 + i * .016), SH * (1.02 + i * .02)), m, 0, 0, .02 + i * .075); o.renderOrder = 5; return { o, m, k: Math.pow(1 - i / 22, 1.7) };
  });

  // The floor: polished, and it forgets the laptop within a hand's width or two.
  const floor = new Reflector(new THREE.PlaneGeometry(16, 12), { textureWidth: small.matches ? 512 : 1024, textureHeight: small.matches ? 512 : 1024, clipBias: .002, shader: {
    name: "floor", uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: .5 } },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix * vec4(position, 1.); w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float strength; varying vec4 u; varying vec3 w;
      void main(){
        vec2 at = u.xy / u.w, out_ = max(abs(w.xz) - vec2(1.5, 1.05), 0.); float far = length(out_); vec4 sum = vec4(0.);
        for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 16.) * (.0025 + far * .012); vec4 s = texture2D(tDiffuse, at + vec2(cos(a), sin(a)) * q); sum += vec4(s.rgb * s.a, s.a); }
        sum /= 16.; gl_FragColor = vec4(sum.rgb / max(sum.a, .001), sum.a * strength * pow(1. - smoothstep(0., 1.7, far), 1.6));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` } });
  floor.material.transparent = true; floor.material.depthWrite = false; floor.rotation.x = -Math.PI / 2; floor.position.y = -H - .006; floor.renderOrder = -2; scene.add(floor);

  // The light on the ground around it.
  const spill = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, map: drawing(256, 256, c => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(70,170,225,1)"); g.addColorStop(.45, "rgba(70,170,225,.42)"); g.addColorStop(1, "rgba(70,170,225,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }) });
  const pool = add(scene, new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), spill, 0, -H - .008, .3); pool.renderOrder = -3;
  // What the screen throws on the keys. Painted, because a point light leaves a hot spot on metal.
  const wash = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, map: drawing(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#7fa9bd"); g.addColorStop(.35, "#2b4350"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, w, h); }) });
  add(mac, new THREE.PlaneGeometry(W * .9, D * .94).rotateX(-Math.PI / 2), wash, 0, .019, 0);
  const key = new THREE.DirectionalLight("#e8f6ff", 1.1); key.position.set(-3, 5, 2); scene.add(key);

  /* ---------- the story, in screens of scroll ---------- */
  // The laptop always faces you. tilt is how far the camera looks down, far its
  // distance, y how low the laptop sits, lid how open it is, under how much it
  // hangs below its words. With a frame, the camera is square to the glass and
  // the laptop slides to where that feature's words leave room for it.
  const END = 10, OPEN = 1.88;
  const shots = [
    { t: 0,    tilt: .13, far: 9.2,  up: .74, lid: OPEN },
    { t: .12,  tilt: .13, far: 9.2,  up: .74, lid: OPEN },
    { t: .95,  frame: "tabs" },  { t: 1.6,  frame: "tabs" },
    { t: 2.1,  frame: "tasks" }, { t: 2.7,  frame: "tasks" },
    { t: 3.2,  frame: "voice" }, { t: 3.8,  frame: "voice" },
    { t: 4.35, frame: "awake" }, { t: 5,    frame: "awake" },
    { t: 5.45, tilt: .26, far: 9.6,  up: .5,  y: .06, lid: 1.5, under: .3 },
    { t: 5.95, tilt: .42, far: 8.6,  up: .02, lid: 0, under: 1 },
    { t: 7.05, tilt: .56, far: 7.8,  up: .02, lid: 0, under: 1 },
    { t: 7.62, tilt: .16, far: 9,    up: .72, lid: OPEN, under: 1, words: "off" },
    { t: 8.1,  tilt: .13, far: 8.9,  up: .74, lid: OPEN, under: 1, words: "off" },
    { t: 8.85, tilt: .12, far: 8.5,  up: .74, lid: OPEN, under: 1, words: "off" },
    { t: 9.4,  frame: "back" }, { t: END, frame: "back" }
  ].map(s => ({ tilt: .2, far: 7, up: .9, y: 0, lid: OPEN, under: 0, ...s, dock: s.frame ? 1 : 0 }));
  // What to light on the glass, in the drawing's pixels.
  const words = [384, 420.4, 442.1, 469.6, 512.4, 536.4, 563.7, 628.2, 663.7]; // where each spoken word ends
  const lit = { tabs: [23, 86, 312, 520], tasks: [829, 86, 1125, 693], voice: [316, 86, 819, 693], awake: [23, 602, 311, 647], back: [0, 0, 1152, 720] };
  function shot(t) {
    let i = 0; while (i < shots.length - 2 && t > shots[i + 1].t) i++;
    const a = shots[i], b = shots[i + 1], k = ease(clamp((t - a.t) / (b.t - a.t))), o = {};
    for (const name in a) if (typeof a[name] === "number") o[name] = mix(a[name], b[name], k);
    // The light on the glass goes out while the laptop slides, and comes up on the next thing.
    if (a.x0 !== b.x0 || a.y0 !== b.y0) { const near = k < .5 ? a : b; for (const name of ["x0", "y0", "x1", "y1"]) o[name] = near[name]; o.dim = near.dim * Math.abs(k * 2 - 1); }
    return o;
  }

  const head = film.querySelector(".lead"), sky = film.querySelector(".sky"), night = film.querySelector(".night"), flare = film.querySelector(".flare");
  const says = [...film.querySelectorAll(".say")].map(node => ({ node, lines: [...node.children], from: +node.dataset.from, to: +node.dataset.to, side: node.dataset.side, name: node.dataset.name, gap: +node.dataset.gap || .07 }));
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), glassEye = new THREE.Vector3(), glassAim = new THREE.Vector3(), glassUp = new THREE.Vector3(), corner = new THREE.Vector3();
  let width = 0, height = 0, t = 0, goal = 0, played = 0, intro = 0, px = 0, py = 0, mx = 0, my = 0, running = false, seen = false, headEnd = 0;

  // Sets the words as large as they go, then finds the laptop's place around them.
  function arrange() {
    const tall = width / height < .8, frames = {}, hangs = {};
    for (const say of says) {
      const { node, side } = say, stack = tall || side || "stack" in node.dataset, css = node.style;
      css.fontSize = "100px"; css.gap = stack ? "0" : ""; css.flexDirection = stack ? "column" : "row"; css.alignItems = side && !tall ? "flex-start" : "center";
      const ems = node.offsetWidth / 100, deep = node.offsetHeight / 100, room = tall ? .9 : side ? .5 : .88, cap = tall ? .125 : side ? .27 : stack ? .22 : .27;
      const size = Math.min(width * room / ems, height * cap); css.fontSize = size + "px"; say.size = size;
      const high = size * deep, wide = node.offsetWidth;
      const x = side && !tall ? side === "left" ? width * .05 : width * .95 - wide : (width - wide) / 2, y = side && !tall ? (height - high) * .5 : Math.max(tall ? 72 : 24, height * (tall ? say.name === "shut" || say.name === "off" ? .17 : .1 : .07));
      say.x = x; say.y = y; say.end = y + high;
      const top = say.end - size * .06, rim = .063;
      let sw, cx = width / 2, cy;
      if (tall) {
        const [zoom, u] = { tabs: [2.5, .18], tasks: [2.5, .82], awake: [2.5, .18], back: [.98, .5] }[say.name] || [1, .5];
        sw = width * zoom; if (say.name === "awake") sw = Math.min(sw, (height - top) * .97 / (.6 + rim)); // it sits at the foot of the screen
        cx = width / 2 + (.5 - u) * sw; cy = top + sw * (rim + .3125);
      } else if (side) {
        sw = width * (say.name === "awake" ? 1.45 : 1.12); cx = side === "left" ? width * .57 + sw / 2 : width * .43 - sw / 2;
        cy = say.name === "awake" ? height * .84 - sw * .3125 : height * .1 + sw * (rim + .3125);
      } else { sw = Math.min(width * .76, (height - top) * .97 / (.625 + rim)); cy = top + sw * (rim + .3125); }
      if (say.name === "voice") {
        // Right up to the bar, with the words on the empty chat above it.
        sw = width * (tall ? 2.16 : 1.94); cx = width / 2 + (.5 - 568.6 / 1152) * sw; const line = height * (tall ? .64 : .8); cy = line - (655 / 1152 - .3125) * sw;
        say.y = Math.max(tall ? 72 : 24, (line - 24 / 1152 * sw - high) * (tall ? .62 : .56));
      }
      frames[say.name] = { sw, cx: cx - width / 2, cy: cy - height / 2 };
      hangs[say.name] = say.end + (say.name === "shut" ? size * .04 : -size * .02);
    }
    shots.forEach((s, i) => {
      const near = s.frame || (shots[i + 1] || s).frame || (shots[i - 1] || s).frame || "back", [x0, y0, x1, y1] = lit[near];
      Object.assign(s, frames[near], { hang: hangs[s.words || "shut"], x0, y0, x1, y1, dim: s.frame && near !== "back" ? 1 : 0 });
    });
  }
  function measure() {
    width = stage.clientWidth; height = stage.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(width, height, false); camera.aspect = width / height;
    arrange(); headEnd = head.offsetTop + head.offsetHeight; wake();
  }
  function where() { goal = clamp(-film.getBoundingClientRect().top / innerHeight, 0, END); wake(); }

  function pose() {
    const s = shot(t), tall = width / height < .8, first = 1 - span(t, .12, .95);
    if (film.dataset.still) Object.assign(s, JSON.parse(film.dataset.still));
    intro = clamp(played / 5600);
    const past = (a, b) => clamp((intro * 5.6 - a) / (b - a)), lift = swing(past(.45, 2.35)), settle = swing(past(.3, 2.8));
    const fit = tall ? mix(.98, .84, first) * 1.16 / Math.max(.42, width / height) : Math.max(1, 1.5 / (width / height));
    const far = s.far * fit * mix(.82, 1, settle), tilt = mix(.62, s.tilt, settle) + my * .025 * (1 - s.dock), turn = (s.turn || 0) + mx * .07 * (1 - s.dock);
    lid.rotation.x = -s.lid * (film.dataset.still ? 1 : lift);
    mac.updateMatrixWorld(true);

    // Camera: around the laptop, or square to the glass.
    eye.set(Math.sin(turn) * Math.cos(tilt) * far, s.up + Math.sin(tilt) * far, Math.cos(turn) * Math.cos(tilt) * far); aim.set(0, s.up, 0); up.set(0, 1, 0);
    const back = SW * width / s.sw / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
    glassAim.set(0, 0, 0); face.localToWorld(glassAim); glassUp.set(0, 1, 0).transformDirection(face.matrixWorld); glassEye.set(0, 0, 1).transformDirection(face.matrixWorld).multiplyScalar(back).add(glassAim);
    camera.position.lerpVectors(eye, glassEye, s.dock); aim.lerp(glassAim, s.dock); camera.up.lerpVectors(up, glassUp, s.dock).normalize(); camera.lookAt(aim);
    camera.clearViewOffset(); camera.updateMatrixWorld();
    // At the top of the page the laptop starts just under the button, however tall the page is.
    corner.set(0, 2.1, -D / 2 - .6).project(camera);
    const under = headEnd + (tall ? 24 : 36) - (1 - corner.y) / 2 * height;
    let peak = -9; for (const z of [0, D]) for (const y of [0, LID]) peak = Math.max(peak, corner.set(0, y, z).applyMatrix4(lid.matrixWorld).project(camera).y);
    const rest = mix(mix(s.y * height / 2, s.hang - (1 - peak) / 2 * height, s.under), s.cy, s.dock);
    camera.setViewOffset(width, height, -s.cx * s.dock, -mix(rest, mix(rest, under, swing(past(.3, 1.9))), first), width, height);

    // Power, and what is on the glass.
    const off = span(t, 7.72, 7.78) * (1 - span(t, 8.82, 8.96)), power = (1 - off) * past(.6, 1.0), u = screen.uniforms;
    u.on.value = power; u.after.value = t > 6.35 ? 1 : 0; u.typed.value = t > .5 ? 17 : mix(2, 17.01, past(2.2, 5.6)); u.back.value = t > 7.77 ? span(t, 8.9, 9.55) : 1;
    u.dim.value = s.dim * (tall ? .8 : 1); u.spot.value.set(s.x0, s.y0, s.x1, s.y1);
    u.bar.value = span(t, 3.02, 3.26) * (1 - span(t, 3.86, 4)); u.heard.value = words[Math.round(clamp((t - 3.24) / .42) * (words.length - 1))];
    u.clear.value = span(t, 2.86, 3.02) * (1 - span(t, 3.94, 4.1)); u.dead.value = off * span(t, 7.84, 7.92); u.flip.value = span(t, 4.57, 4.75);
    const angle = -lid.rotation.x, shut = 1 - clamp(angle / .5), moving = span(angle, .01, .3) * (1 - span(angle, .55, 1.5)), beam = power * moving * (1 - s.dock);
    beams.forEach(l => { l.m.opacity = beam * l.k * .12; l.o.visible = beam > .004; });
    wash.opacity = power * (1 - shut) * (.2 + beam * .5); backlight.opacity = power * .9; mark.opacity = mix(.5, 1, shut) * (1 - off * .92);
    spill.opacity = film.dataset.still ? 0 : power * (.1 + beam * .55 + shut * .12); floor.visible = !film.dataset.still && s.dock < .98; floor.material.uniforms.strength.value = .55 * (1 - s.dock);
    scene.environmentIntensity = mix(1, .2, off) * mix(1, .6, shut) * mix(.62, 1, past(.5, 1.6)); key.intensity = mix(1.1, .06, off) * mix(1, .5, shut);
    // The room turns, so a highlight travels across the metal.
    scene.environmentRotation.y = (1 - settle) * 2.2 + t * .42;

    // The page around it.
    const lead = clamp(t / .36), dusk = Math.max(span(t, 5.3, 5.9) * (1 - span(t, 7.15, 7.55)), off, span(t, 7.7, 7.76) * (1 - span(t, 8.88, 9.35)));
    head.style.opacity = 1 - lead; head.style.transform = `translate3d(0,${-t * height * .4}px,0) scale(${1 + t * .12})`; head.style.visibility = lead >= 1 ? "hidden" : "";
    sky.style.opacity = (1 - dusk) * past(.7, 2.1) * mix(1, .62, s.dock); sky.style.transform = `translate3d(${mx * -14}px,${-t * height * .03}px,0) scale(${mix(1.25, 1, settle)})`;
    night.style.opacity = 1 - off; night.style.transform = `translate3d(${mx * -22}px,0,0)`;
    flare.style.opacity = beam * .85; flare.style.transform = `translate3d(-50%,-50%,0) scale(${.6 + moving * .6})`;
    // Words come out from behind the laptop: up from under it, or sideways from its edge.
    says.forEach(({ node, lines, gap, name, from, to, side, size, x, y }) => {
      const gone = clamp((t - to + .2) / .2), here = t > from && gone < 1; node.style.visibility = here ? "visible" : "hidden"; if (!here) return;
      const away = side && !tall ? side === "left" ? 1 : -1 : 0, drift = (from + .9 - t) * height * .035;
      node.style.opacity = 1 - gone; node.style.transform = `translate3d(${x - away * ease(gone) * width * .08 + mx * 14}px,${y + (away ? drift : 0) - (away ? 0 : ease(gone) * size * .5)}px,0)`;
      lines.forEach((line, i) => {
        const k = 1 - swing(clamp((t - from - i * gap) / .36)); line.style.opacity = clamp((1 - k) * 4);
        line.style.transform = away ? `translate3d(${away * k * width * .5}px,0,0)` : `translate3d(0,${k * size * (name === "voice" ? .5 : 1.5)}px,0) scale(${1 - k * .08})`;
      });
    });
    renderer.render(scene, camera);
  }

  function frame(time) {
    if (!running) return;
    const dt = Math.min(50, time - (frame.last || time)); frame.last = time;
    const k = 1 - Math.exp(-dt / 95), p = 1 - Math.exp(-dt / 220);
    t = Math.abs(goal - t) > 2.5 ? goal : mix(t, goal, k); mx = mix(mx, px, p); my = mix(my, py, p);
    if (Math.abs(goal - t) < .0004) t = goal;
    played += Math.min(dt, 34); pose();
    if (played > 1000) document.documentElement.classList.add("open");
    if (t === goal && Math.abs(mx - px) + Math.abs(my - py) < .002 && intro >= 1) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() { if (running || !seen) return; running = true; frame.last = 0; requestAnimationFrame(frame); }

  await document.fonts.ready;
  addEventListener("scroll", where, { passive: true }); addEventListener("resize", measure);
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; wake(); }, { passive: true });
  canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.remove("live"));
  goal = clamp(-film.getBoundingClientRect().top / innerHeight, 0, END); t = goal; if (t > .3) played = 5600;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else running = false; }).observe(stage);
  measure(); pose(); await new Promise(requestAnimationFrame); seen = true; wake(); canvas.style.opacity = 1;
}

if (document.documentElement.classList.contains("live")) start().catch(error => { console.warn(error); document.documentElement.classList.remove("live"); document.documentElement.classList.add("open"); });
