// AC-26: a chrome 35 mm rangefinder camera for Aryan Chaudhary's Bio page.
// Built from the see-through skill's camera example; invented model mark, no real brands.
// Build: node scripts/build.mjs examples/camera/camera.js examples/camera/index.html
// (build.mjs inlines the kit; THREE and every kit helper are in scope.)
//
// ── The truth ────────────────────────────────────────────────────────────────────────────
// Body 138 × 80 × 34 mm (a classic coupled rangefinder is about 138 × 77 × 33), 50 mm f/2 lens
// about 31 mm long. Film runs right to left (seen from the front) out of a 135 cassette under
// the rewind knob, across a 36 × 24 mm gate, round a sprocket and onto a take-up spool under
// the advance lever. A horizontal-travel focal-plane shutter (two curtains of thin metal foil
// on spring drums) sits just in front of the film: the first curtain uncovers the gate, the
// second follows after the set time, so fast speeds expose through a narrow travelling slit.
// The advance lever winds one frame, cocks the shutter and steps the counter in one stroke;
// the rewind knob turns as the film comes out of the cassette. A swinging mirror behind the
// small front window, linked to a roller that rides a cam on the lens, makes the rangefinder.
//
// X right, Y up, Z toward the viewer (the lens faces +Z). Units are millimetres.

const W = 138;
const H = 80;
const D = 34;
const HW = W / 2;
const HH = H / 2;
const HD = D / 2;
const WALL = 2.2;
const BEZ = 1.4;
const TOP = HH; // top deck surface
const LENS = { x: 0, y: -6 };
const FILM_Z = -11.2;
const GATE = { w: 36, h: 24 };
const CASSETTE = { x: 48, y: LENS.y, z: -3, r: 12.4, h: 38 };
const TAKEUP = { x: -52, y: LENS.y, z: -4 };
const SPROCKET = { x: -34, y: LENS.y, z: FILM_Z + 6.05, r: 6 };
const DRUM_X = 25.5;
const LEVER = { x: -52, z: -4 };
const SPEED = { x: -28, z: 1, r: 9 };
const REWIND = { x: CASSETTE.x, z: CASSETTE.z, r: 8.5 };
const COUNTER = { x: -59, z: -12, r: 3.8 };
const VF = { x: 44, y: 26, w: 21, h: 13 };
const RF = { x: -46, y: 26, w: 12, h: 9 };
const FL = { x: 20, y: 26.5, w: 13, h: 8 };
const LEATHER_TOP = 15.5;
const LEATHER_BOTTOM = -33;
const BOSSES = [[-60, 30], [60, 30], [-60, -30], [60, -30]];

const SPEEDS = ['B', '1', '2', '4', '8', '15', '30', '60', '125', '250', '500', '1000'];
const DISTANCES = ['∞', '10', '5', '3', '2', '1.5', '1.2', '1'];
const DIST_M = [Infinity, 10, 5, 3, 2, 1.5, 1.2, 1];
const STOPS = ['2', '2.8', '4', '5.6', '8', '11', '16'];
const ISOS = ['25', '50', '100', '200', '400', '800'];
const FOCUS_STEP = 30;
const STOP_STEP = 22;
const FRAMES = 36;
const FRAME_MM = 38; // eight perforations of 4.75 mm
const CURTAIN_RUN = 0.24; // s for a curtain to cross the gate, slowed from 16 ms so you can see it
const REAL_RUN = 0.016;

// ── State: everything the mechanism shows ──────────────────────────────────────────────────
const state = {
  cocked: true,
  frame: 1,
  pos: 1, // film pulled onto the take-up side, in frames (continuous)
  posTarget: 1,
  loaded: true,
  speed: 7,
  focus: 0,
  stop: 2,
  wind: null, // { t0, blocked }
  fire: null, // { t0, T, bulb, released, t2 }
  e1: 19.5, // first curtain trailing edge (x)
  e2: DRUM_X, // second curtain leading edge (x)
  timer: null,
  now: 0,
};

const g = new Gadget({
  name: 'Camera',
  model: 'AC-26 · 35 mm rangefinder',
  tint: 'clear',
  hero: { yaw: -0.5, pitch: 0.42 },
  exploded: { yaw: -1.22, pitch: 0.3 },
  controlsHint: 'A wind · S shutter · D speed · F focus · G aperture · B back · T timer',
});

// ── Small helpers ──────────────────────────────────────────────────────────────────────────
const deg = (d) => (d * Math.PI) / 180;
const smooth01 = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** A metal material that reflects the bright light tent, so curved chrome reads as chrome. */
function bright(preset = 'chrome', over = {}) {
  const m = material(preset, over);
  m.userData.tent = true;
  return m;
}
const paint = () => material('blackCap', { color: [0.03, 0.03, 0.034] });

/** A straight rod between two points. */
function rod(a, b, r, mat) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const geo = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 16);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(A).lerp(B, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

/** Knurled grip ribs round an axis: 'z' for lens rings, 'y' for top-deck knobs. */
function ribRing({ r, from, to, n = 60, depth = 0.45, width = 0.55, axis = 'z' }) {
  const len = to - from;
  const geos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const box = axis === 'z' ? new THREE.BoxGeometry(width, depth, len) : new THREE.BoxGeometry(width, len, depth);
    if (axis === 'z') {
      box.translate(0, r, from + len / 2);
      box.rotateZ(a);
    } else {
      box.translate(0, from + len / 2, r);
      box.rotateY(a);
    }
    geos.push(box);
  }
  return merge(geos);
}

/** An engraved band on a turned part: canvas art wrapped round a cylinder along Z. The art's
 *  centre column sits on top (+Y) and reads from the front. draw(ctx, { W, H, cx }) in mm. */
function engravedBand({ r, from, to, draw, base = '#dcdde0', ink = '#141518', px = 14, preset = 'satin' }) {
  const len = to - from;
  const circ = 2 * Math.PI * r;
  const c = document.createElement('canvas');
  c.width = Math.ceil(circ * px);
  c.height = Math.ceil(len * px);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.scale(px, px);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.14;
  draw(ctx, { W: circ, H: len, cx: circ / 2, FONTS, tracked: (...a) => tracked(ctx, ...a) });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI;
  const geo = new THREE.CylinderGeometry(r, r, len, 160, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, from + len / 2);
  const m = bright(preset);
  m.color.setRGB(1, 1, 1);
  m.map = tex;
  return new THREE.Mesh(geo, m);
}

/** A round printed disc (top of a knob, a dial face) facing +Z, `r` in mm. */
function discPrint(r, draw, px = 40) {
  return printPlate({ w: r * 2, h: r * 2, px, draw: (ctx, o) => draw(ctx, { ...o, c: r }) });
}

/** Labels round a dial so that label i lands at the index after the dial turns i steps.
 *  For a dial turning about the plate's normal; `at0` is the index direction in canvas degrees
 *  (90 = canvas bottom), `dir` +1 or −1 for the way the labels run. */
function ringLabels(ctx, c, rr, labels, stepDeg, { at0 = 90, dir = 1, size = 1.4, font = 'mono', weight = 600, FONTS: F, colourOf } = {}) {
  labels.forEach((t, i) => {
    const a = deg(at0 + dir * i * stepDeg);
    ctx.save();
    ctx.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    ctx.rotate(a - Math.PI / 2);
    ctx.font = `${weight} ${size}px ${F[font]}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (colourOf) ctx.fillStyle = colourOf(i);
    ctx.fillText(t, 0, 0);
    ctx.restore();
  });
}

/** Black pebble-grain leatherette, tiled every 14 mm (extrude caps carry mm UVs). */
const LEATHER = (() => {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1b1c';
  ctx.fillRect(0, 0, s, s);
  const rand = seeded(19);
  for (let i = 0; i < 1500; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const rr = 2 + rand() * 4;
    const v = 10 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v + 1})`;
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, rr, rr * (0.7 + rand() * 0.3), rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 14, 1 / 14);
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tex, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5, bumpMap: tex, bumpScale: 1.5 });
  m.envMapIntensity = 0.3;
  return m;
})();

function leatherette(shape) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2, curveSegments: 48 });
  return new THREE.Mesh(geo, LEATHER);
}

/** The front leatherette: the body band with a notch round the lens mount. */
function frontLeatherShape() {
  const s = new THREE.Shape();
  const L = -HW + WALL + 2 * BEZ + 0.4;
  const R = -L;
  const rr = 25.6;
  const dy = LEATHER_TOP - LENS.y;
  const dx = Math.sqrt(rr * rr - dy * dy);
  const a = Math.atan2(dy, dx);
  s.moveTo(L, LEATHER_BOTTOM);
  s.lineTo(R, LEATHER_BOTTOM);
  s.lineTo(R, LEATHER_TOP);
  s.lineTo(LENS.x + dx, LEATHER_TOP);
  s.absarc(LENS.x, LENS.y, rr, a, Math.PI - a, true);
  s.lineTo(L, LEATHER_TOP);
  s.closePath();
  // the self-timer boss and the flash socket go through it
  for (const [x, y, r] of [[-40, -18, 3.4], [40, -20, 3.2]]) s.holes.push(new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true));
  return s;
}

// ── Case: polished chrome body, no window: take it apart to see in ─────────────────────────
const shell = glassShell({
  w: W,
  h: H,
  d: D,
  r: 7,
  wall: WALL,
  bezel: BEZ,
  rims: 1,
  finish: 'chrome',
  window: false,
  bosses: BOSSES,
  frontHoles: [
    { x: LENS.x, y: LENS.y, w: 42, h: 42, r: 21 },
    { x: RF.x, y: RF.y, w: RF.w, h: RF.h, r: 1.6 },
    { x: FL.x, y: FL.y, w: FL.w, h: FL.h, r: 1 },
    { x: VF.x, y: VF.y, w: VF.w, h: VF.h, r: 2 },
  ],
});

// ── Back door: hinged on the right-hand end (seen from the front) ──────────────────────────
{
  const back = shell.back;
  const leather = leatherette(new THREE.Shape(rrPath(0, 0, HW - WALL - 3.6, (LEATHER_TOP - LEATHER_BOTTOM) / 2, 1.2).map(([x, y]) => new THREE.Vector2(x, y))));
  leather.rotation.y = Math.PI;
  leather.position.set(0, (LEATHER_TOP + LEATHER_BOTTOM) / 2, -HD - 0.02);
  back.add(leather);
  // eyepiece: chrome surround, black rubber frame, a small glass
  const eyeShape = new THREE.Shape(rrPath(0, 0, 8, 6.2, 2).map(([x, y]) => new THREE.Vector2(x, y)));
  eyeShape.holes.push(new THREE.Path(rrPath(0, 0, 5, 3.8, 1.2).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const surround = new THREE.Mesh(new THREE.ExtrudeGeometry(eyeShape, { depth: 1.2, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 3 }), bright('chrome'));
  surround.rotation.y = Math.PI;
  surround.position.set(VF.x, VF.y, -HD - 0.1);
  const eyeGlass = glassPane({ w: 10.4, h: 8, r: 1.2, t: 1.0, tint: 'clear' });
  eyeGlass.position.set(VF.x, VF.y, -HD - 0.4);
  const eyeBack = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 8), paint());
  eyeBack.position.set(VF.x, VF.y, -HD + 0.6);
  eyeBack.rotation.y = Math.PI;
  back.add(surround, eyeGlass, eyeBack);
  // light-seal foam round the inside of the door
  for (const y of [LENS.y + 19.5, LENS.y - 19.5]) {
    const seal = new THREE.Mesh(new THREE.BoxGeometry(96, 1.4, 1.2), material('felt'));
    seal.position.set(-2, y, -HD + 1.9);
    back.add(seal);
  }
  // back print: engraved into the chrome band above the leatherette, read from behind
  const bp = printPlate({
    w: 120,
    h: 16,
    color: '#17181b',
    draw(ctx, { tracked: tr, FONTS }) {
      ctx.font = `700 1.5px ${FONTS.mono}`;
      tr('PULL TO OPEN ▶', 114, 9.5, 0.3, 'right');
      ctx.font = `600 1.2px ${FONTS.mono}`;
      tr('DO NOT OPEN IN DAYLIGHT · REWIND FIRST', 64, 9.5, 0.22, 'center');
      tr('No. 704512', 60 - (VF.x + 0), 14.2, 0.2, 'center');
    },
  });
  bp.rotation.y = Math.PI;
  bp.position.set(0, 25.6, -HD - 0.03);
  back.add(bp);
}
g.hinge(shell.back, {
  name: 'Back door',
  about: 'Swings open on its hinge to load film; the foam seals keep light out when it is shut.',
  key: 'b',
  pivot: [HW - 1, 0, -HD],
  axis: [0, 1, 0],
  open: -105,
  explode: [0, 0, -80],
  onToggle: (open) => {
    if (open) {
      state.frame = 0; // opening the back resets the counter to S
    } else if (!state.loaded) {
      // a fresh roll goes in while the back is open
      state.loaded = true;
      state.pos = state.posTarget = 0;
      state.frame = 0;
    }
  },
});

// pressure plate on the inside of the door, sprung toward the film
{
  const pp = new THREE.Group();
  const plate = metalPlate({ w: 62, h: 30, r: 2, t: 0.8, preset: 'aluminium', draw(ctx, { at }) {
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 0.1;
    for (let i = 0; i < 26; i++) {
      const [x, y] = at(-28 + i * 2.24, 0);
      ctx.beginPath();
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x, y + 13);
      ctx.stroke();
    }
  } });
  plate.rotation.y = Math.PI; // its grained face looks at the film
  pp.add(plate);
  for (const x of [-20, 20]) {
    const leaf = leafContact([[x - 6, 0], [x, 1.8], [x + 6, 0]], { width: 22, thick: 0.25, preset: 'satin' });
    leaf.rotation.x = Math.PI / 2;
    leaf.position.z = -1.2;
    leaf.scale.y = 1;
    pp.add(leaf);
  }
  g.part(pp, {
    name: 'Pressure plate',
    about: 'A flat sprung plate on the door that holds the film dead flat against the gate.',
    at: [LENS.x, LENS.y, FILM_Z - 0.5],
    explode: [0, 0, -50],
  });
}

// film reminder dial on the door
{
  const dial = new THREE.Group();
  dial.add(lathe([[0, 0], [6.6, 0], [7.2, 0.4], [7.2, 1.2], [6.8, 1.5], [0, 1.5]], { preset: 'chrome', axis: 'z' }));
  dial.children[0].material = bright('chrome');
  dial.add(new THREE.Mesh(ribRing({ r: 7.15, from: 0.3, to: 1.3, n: 48, depth: 0.35, width: 0.4 }), bright('satin')));
  const face = discPrint(6.4, (ctx, { c, FONTS }) => {
    ctx.fillStyle = '#121315';
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eceae4';
    ringLabels(ctx, c, 4.6, ISOS, 60, { at0: -90, dir: -1, size: 1.35, FONTS, weight: 700 });
    ctx.font = `600 1.05px ${FONTS.mono}`;
    tracked(ctx, 'ISO', c, c + 0.4, 0.2, 'center');
  });
  face.position.z = 1.55;
  dial.add(face);
  g.dial(dial, {
    name: 'Film reminder',
    about: 'A dial on the door you set to the film speed you loaded, so you remember it.',
    key: 'i',
    at: [-44, LENS.y, -HD - 0.05],
    rotate: [0, 180, 0],
    axis: [0, 0, 1],
    step: 60,
    steps: 6,
    start: 2,
    explode: [0, 0, -72],
  });
}

// ── Body shell: the chrome wall band, top deck, bottom plate, lugs, tripod socket ──────────
{
  const ring = shell.ring;
  for (const sx of [-1, 1]) {
    const post = lathe([[0, 0], [2.2, 0], [2.0, 2.6], [1.3, 3.2], [0, 3.2]], { preset: 'chrome', axis: 'x' });
    post.material = bright('chrome');
    post.scale.x = sx;
    post.position.set(sx * HW, 24, 1);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.75, 14, 36), bright('chrome'));
    eye.rotation.y = Math.PI / 2;
    eye.position.set(sx * (HW + 4.4), 24, 1);
    ring.add(post, eye);
  }
  // tripod socket and the bottom engraving
  const socket = lathe([[3.2, 0], [5.4, 0], [5.6, 0.4], [5.6, 1.1], [3.2, 1.1], [3.2, -2]], { preset: 'chrome', axis: 'y' });
  socket.material = bright('chrome');
  socket.position.set(0, -HH - 1.0, -2);
  const hole = cylinder(3.2, 0.1, 'darkSteel');
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, -HH - 0.02, -2);
  ring.add(socket, hole);
  const bottom = printPlate({
    w: 120,
    h: 28,
    color: '#17181b',
    draw(ctx, { tracked: tr, FONTS }) {
      ctx.font = `italic 800 3px ${FONTS.hardware}`;
      tr('AC-26', 6, 9, 0.3);
      ctx.font = `600 1.3px ${FONTS.mono}`;
      tr('No. 704512 · MADE FOR 135 FILM', 6, 12.5, 0.2);
      tr('1/4"', 60, 21.6, 0.2, 'center');
      tr('R ◀ PRESS TO REWIND', 60 + TAKEUP.x, 22, 0.2, 'center');
      ctx.lineWidth = 0.14;
      ctx.strokeStyle = '#17181b';
      ctx.strokeRect(3, 3, 114, 22);
    },
  });
  bottom.rotation.x = Math.PI / 2;
  bottom.position.set(0, -HH - 0.03, 0);
  ring.add(bottom);
  // top deck engraving, read from the front
  const top = printPlate({
    w: 124,
    h: 32,
    color: '#17181b',
    draw(ctx, { tracked: tr, FONTS }) {
      const cx = (x) => x + 62;
      const cz = (z) => z + 16;
      ctx.lineWidth = 0.16;
      // speed dial index and the frame counter index
      const tri = (x, z, s) => {
        ctx.beginPath();
        ctx.moveTo(cx(x), cz(z) - s);
        ctx.lineTo(cx(x) - s * 0.7, cz(z) + s * 0.4);
        ctx.lineTo(cx(x) + s * 0.7, cz(z) + s * 0.4);
        ctx.fill();
      };
      tri(SPEED.x, SPEED.z + SPEED.r + 1.6, 1);
      tri(COUNTER.x, COUNTER.z + COUNTER.r + 1.4, 0.8);
      ctx.font = `700 1.4px ${FONTS.mono}`;
      tr('SEC', cx(SPEED.x), cz(SPEED.z + SPEED.r + 4), 0.3, 'center');
      tr('◀ REWIND', cx(REWIND.x), cz(REWIND.z + REWIND.r + 3.4), 0.25, 'center');
      tr('WIND ▶', cx(LEVER.x + 8), cz(LEVER.z - 9.5), 0.25, 'center');
      ctx.font = `italic 800 3.2px ${FONTS.hardware}`;
      tr('AC-26', cx(18), cz(12.4), 0.35, 'center');
      ctx.font = `600 1.2px ${FONTS.mono}`;
      tr('No. 704512', cx(18), cz(14.4), 0.22, 'center');
      // a ruler-like scale either side of the shoe: the rangefinder base, 88 mm
      for (let i = 0; i <= 44; i++) {
        const x = cx(RF.x + i * 2);
        if (Math.abs(RF.x + i * 2 - 2) < 11) continue;
        ctx.fillRect(x, cz(-13), 0.12, i % 5 ? 0.6 : 1.2);
      }
      ctx.font = `600 1.1px ${FONTS.mono}`;
      tr('BASE 88 MM', cx(-26), cz(-10.6), 0.2, 'center');
    },
  });
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, TOP + 0.03, 0);
  ring.add(top);
}
g.part(shell.ring, { name: 'Body shell', about: 'The polished chrome wall: top deck, bottom plate and ends, with the strap lugs and tripod socket.', explode: [0, 0, -34] });

// ── Film: cassette, strip, sprocket, take-up spool ────────────────────────────────────────
function cassetteLabel() {
  const r = CASSETTE.r;
  const circ = 2 * Math.PI * r;
  const px = 10;
  const c = document.createElement('canvas');
  c.width = Math.ceil(circ * px);
  c.height = CASSETTE.h * px;
  const ctx = c.getContext('2d');
  ctx.scale(px, px);
  const w = circ;
  const h = CASSETTE.h;
  ctx.fillStyle = '#e8e3d4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#c8602a'; // the one accent: a muted orange band
  ctx.fillRect(0, 9, w, 6.5);
  ctx.fillStyle = '#1b1b1d';
  ctx.fillRect(0, h - 7, w, 7);
  const mid = w / 2;
  ctx.fillStyle = '#1b1b1d';
  ctx.font = `italic 800 6px ${FONTS.hardware}`;
  tracked(ctx, 'MONO 100', mid, 27, 0.4, 'center');
  ctx.font = `700 2px ${FONTS.mono}`;
  tracked(ctx, '135 · 36 EXP · ISO 100/21°', mid, 31, 0.25, 'center');
  ctx.fillStyle = '#f4efe2';
  ctx.font = `700 3.6px ${FONTS.hardware}`;
  tracked(ctx, '135-36', mid, 13.6, 0.4, 'center');
  ctx.font = `600 1.3px ${FONTS.mono}`;
  tracked(ctx, 'BLACK & WHITE NEGATIVE · DEVELOP BEFORE 1960', mid, h - 2.6, 0.18, 'center');
  // a checker code band by the end
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 3 === 1 ? '#1b1b1d' : '#b9bcc0';
    ctx.fillRect(mid - 26 + i * 2, 2.2, 2, 3);
    ctx.fillStyle = i % 2 ? '#1b1b1d' : '#b9bcc0';
    ctx.fillRect(mid - 26 + i * 2, 5.2, 2, 2.4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
const cassetteSpool = new THREE.Group();
{
  const cas = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(CASSETTE.r, CASSETTE.r, CASSETTE.h, 72), new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: cassetteLabel(), roughness: 0.42, clearcoat: 0.3, envMapIntensity: 0.3 }));
  cas.add(body);
  for (const s of [-1, 1]) {
    const cap = lathe([[0, 0], [CASSETTE.r + 0.4, 0], [CASSETTE.r + 0.5, 0.4], [CASSETTE.r + 0.3, 1.1], [CASSETTE.r - 0.6, 1.3], [0, 1.3]], { preset: 'tin', axis: 'y' });
    cap.scale.y = s;
    cap.position.y = s * (CASSETTE.h / 2 - 0.2);
    cas.add(cap);
  }
  // felt light-trap lip where the film comes out
  const lip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 36, 2.2), material('felt'));
  lip.position.set(-9.4, 0, -8.6);
  lip.rotation.y = deg(-30);
  cas.add(lip);
  // the spool's ends stick out of the caps; the top one carries the slot the rewind fork turns
  const hubTop = cylinder(3.4, 3, 'ivory');
  hubTop.rotation.x = Math.PI / 2;
  hubTop.position.y = CASSETTE.h / 2 + 1.3;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 1), material('chip'));
  slot.position.y = CASSETTE.h / 2 + 2.4;
  cassetteSpool.add(hubTop, slot);
  const hubBot = cylinder(2.6, 3.6, 'ivory');
  hubBot.rotation.x = Math.PI / 2;
  hubBot.position.y = -CASSETTE.h / 2 - 1.6;
  cassetteSpool.add(hubBot);
  cas.add(cassetteSpool);
  g.part(cas, {
    name: 'Film cassette',
    about: 'A light-tight metal can holding 36 frames of unexposed film; it feeds out through a felt lip.',
    at: [CASSETTE.x, CASSETTE.y, CASSETTE.z],
    explode: [8, 0, -30],
  });
}

const FILM_L = CASSETTE.x - 9.7 - TAKEUP.x;
const filmTex = (() => {
  const px = 6;
  const len = 8 * FRAME_MM;
  const c = document.createElement('canvas');
  c.width = len * px;
  c.height = 35 * px;
  const ctx = c.getContext('2d');
  ctx.scale(px, px);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, len, 35);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 3.6, len, 0.15);
  ctx.fillRect(0, 31.25, len, 0.15);
  for (let i = 0; i < len / 4.75; i++) {
    for (const y of [3.0, 32.0]) {
      const x = i * 4.75 + 1;
      ctx.clearRect(x, y - 0.99, 2.8, 1.98);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = FILM_L / len;
  tex.anisotropy = 8;
  return tex;
})();
const film = new THREE.Group();
{
  const geo = new THREE.PlaneGeometry(FILM_L, 35);
  const emulsion = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#6f7262'), map: filmTex, alphaTest: 0.5, roughness: 0.5, side: THREE.FrontSide }));
  const base = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#3b3530'), map: filmTex, alphaTest: 0.5, roughness: 0.3, clearcoat: 0.4, side: THREE.BackSide }));
  base.position.z = -0.02;
  film.add(emulsion, base);
  g.part(film, {
    name: 'Film',
    about: 'Thirty-five millimetre film, pulled one frame (eight perforations) across the gate per wind.',
    at: [(CASSETTE.x - 9.7 + TAKEUP.x) / 2, LENS.y, FILM_Z],
    explode: [0, 0, -24],
  });
}

const takeup = new THREE.Group();
const takeupRoll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 34.6, 64), new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#2e2a26'), roughness: 0.32, clearcoat: 0.5, envMapIntensity: 0.4 }));
{
  const core = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.8, 35, 48), bright('satin'));
  core.add(drum);
  for (const s of [-1, 1]) {
    const fl = lathe([[2, 0], [10.6, 0], [10.8, 0.3], [10.8, 0.9], [2, 0.9]], { preset: 'chrome', axis: 'y' });
    fl.material = bright('chrome');
    fl.position.y = s > 0 ? 17.5 : -18.4;
    core.add(fl);
  }
  for (let i = 0; i < 3; i++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 26, 0.6), material('darkSteel'));
    const a = (i / 3) * Math.PI * 2;
    slit.position.set(Math.cos(a) * 5.65, 0, Math.sin(a) * 5.65);
    slit.rotation.y = -a;
    core.add(slit);
  }
  takeup.add(core, takeupRoll);
  g.part(takeup, {
    name: 'Take-up spool',
    about: 'Each wind rolls the exposed film onto this slotted spool; the roll grows as you shoot.',
    at: [TAKEUP.x, TAKEUP.y, TAKEUP.z],
    explode: [-8, 0, -30],
  });
}

const sprocket = new THREE.Group();
{
  sprocket.add(rod([0, -18, 0], [0, 18, 0], 1.6, bright('chrome')));
  for (const y of [-14.5, 14.5]) {
    const wheel = gear({ r: SPROCKET.r, teeth: 8, t: 2.2, preset: 'satin' });
    wheel.material = bright('satin');
    wheel.rotation.x = -Math.PI / 2;
    wheel.position.y = y + 1.1;
    sprocket.add(wheel);
    const hub = cylinder(SPROCKET.r - 1.2, 3.6, 'darkSteel');
    hub.rotation.x = Math.PI / 2;
    hub.position.y = y;
    sprocket.add(hub);
  }
  g.part(sprocket, {
    name: 'Sprocket',
    about: 'Its teeth catch the perforations and measure exactly one frame of film per stroke.',
    at: [SPROCKET.x, SPROCKET.y, SPROCKET.z],
    explode: [0, 0, -18],
  });
}

// ── The film gate and chambers (the main casting) ───────────────────────────────────────────
{
  const cast = new THREE.Group();
  const gate = metalPlate({ w: 46, h: 36, r: 1.5, t: 1.0, preset: 'darkSteel', ink: '#c9c7c0', holes: [{ x: 0, y: 0, w: GATE.w, h: GATE.h, r: 0.4 }], draw(ctx, { at, FONTS }) {
    ctx.font = `600 1.1px ${FONTS.mono}`;
    const [x, y] = at(0, -15.2);
    tracked(ctx, 'GATE 24 × 36', x, y, 0.2, 'center');
  } });
  gate.position.set(LENS.x, LENS.y, FILM_Z + 1.25);
  gate.rotation.y = Math.PI; // its face looks at the film
  cast.add(gate);
  // polished rails the film edges ride on
  for (const y of [-16.4, -13.2, 13.2, 16.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(46, Math.abs(y) > 15 ? 1.4 : 0.9, 0.5), bright('chrome'));
    rail.position.set(LENS.x, LENS.y + y, FILM_Z + 0.4);
    cast.add(rail);
  }
  // chamber walls round the cassette and the spool, open toward the gate
  for (const [cx, cz, r, from] of [[CASSETTE.x, CASSETTE.z, 14.2, deg(-40)], [TAKEUP.x, TAKEUP.z, 12.6, deg(-130)]]) {
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 42, 48, 1, true, from, deg(170)), paint());
    wall.material.side = THREE.DoubleSide;
    wall.position.set(cx, LENS.y, cz);
    cast.add(wall);
  }
  g.part(cast, {
    name: 'Film gate',
    about: 'The cast frame that sets the 24 × 36 mm picture, with polished rails the film glides on.',
    explode: [0, 0, -8],
  });
}

// ── Shutter: two foil curtains on spring drums, and the crate that carries them ────────────
const curtain1 = new THREE.Mesh(new THREE.BoxGeometry(1, 28, 0.1).translate(0.5, 0, 0), bright('tin'));
const curtain2 = new THREE.Mesh(new THREE.BoxGeometry(1, 28, 0.1).translate(-0.5, 0, 0), bright('tin', { color: [0.66, 0.67, 0.69] }));
const drums = [];
{
  const shutter = new THREE.Group();
  curtain1.position.set(-DRUM_X, LENS.y, -7.7);
  curtain2.position.set(DRUM_X, LENS.y, -8.4);
  shutter.add(curtain1, curtain2);
  // the leading edge of each curtain is a stiff brass bar
  g.part(shutter, {
    name: 'Shutter curtains',
    about: 'Two thin metal-foil curtains: the first uncovers the film, the second chases it; the gap between them is the exposure.',
    explode: [0, 0, 6],
  });
}
const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 28.4, 0.5), bright('brass'));
const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 28.4, 0.5), bright('brass'));
{
  const crate = new THREE.Group();
  const plate = metalPlate({
    w: 64,
    h: 36,
    r: 2,
    t: 0.9,
    preset: 'darkSteel',
    ink: '#dcdad3',
    holes: [{ x: 0, y: 0, w: 38, h: 26, r: 0.6 }, { x: -28, y: 13, w: 2.4, h: 2.4 }, { x: 28, y: 13, w: 2.4, h: 2.4 }, { x: -28, y: -13, w: 2.4, h: 2.4 }, { x: 28, y: -13, w: 2.4, h: 2.4 }],
    draw(ctx, { at, FONTS }) {
      ctx.font = `700 1.4px ${FONTS.mono}`;
      let [x, y] = at(0, 14.6);
      tracked(ctx, 'FOCAL-PLANE SHUTTER  ·  B, 1 – 1/1000', x, y, 0.22, 'center');
      ctx.font = `600 1.1px ${FONTS.mono}`;
      [x, y] = at(0, -16.2);
      tracked(ctx, 'FOIL CURTAINS · X SYNC 1/60 · TRAVEL 16 MS', x, y, 0.2, 'center');
      // travel arrow
      ctx.lineWidth = 0.16;
      [x, y] = at(-22, -15.8);
      ctx.beginPath();
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 0.8, y - 0.5);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.8, y + 0.5);
      ctx.stroke();
    },
  });
  plate.position.set(LENS.x, LENS.y, -5.6);
  crate.add(plate);
  for (const [i, sx] of [[0, -1], [1, 1]]) {
    const drum = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 32), bright(i ? 'satin' : 'chrome'));
    drum.add(core);
    for (const y of [-15.6, 15.6]) {
      const flange = cylinder(2.6, 0.5, 'brass');
      flange.material = bright('brass');
      flange.rotation.x = Math.PI / 2;
      flange.position.y = y;
      drum.add(flange);
    }
    drum.position.set(sx * DRUM_X, LENS.y, -8.6);
    drums.push(core);
    crate.add(drum);
    // the drive spring above each drum
    const sp = spring({ r: 1.2, length: 5, turns: 9, wire: 0.22, preset: 'chrome' });
    sp.position.set(sx * DRUM_X, LENS.y + 19.2, -8.6);
    crate.add(sp);
    // tapes to the second curtain run over small rollers top and bottom
    for (const y of [-17.6, 17.6]) {
      const roller = cylinder(0.9, 2.4, 'chrome');
      roller.rotation.x = Math.PI / 2;
      roller.position.set(sx * (DRUM_X + 3.4), LENS.y + y, -8.4);
      crate.add(roller);
    }
  }
  bar1.position.set(0, LENS.y, -7.55);
  bar2.position.set(0, LENS.y, -8.25);
  crate.add(bar1, bar2);
  g.part(crate, {
    name: 'Shutter crate',
    about: 'The frame that carries the curtain drums, their springs and the brakes; it sits right in front of the film.',
    explode: [0, 0, 16],
  });
}

// ── Rangefinder and viewfinder, behind the top windows ─────────────────────────────────────
const rfMirror = new THREE.Group();
const rfArm = new THREE.Group();
{
  const rf = new THREE.Group();
  const bridge = metalPlate({
    w: 96,
    h: 16,
    r: 1.5,
    t: 0.9,
    preset: 'aluminium',
    draw(ctx, { at, FONTS }) {
      ctx.font = `700 1.5px ${FONTS.mono}`;
      let [x, y] = at(-18, 4.5);
      tracked(ctx, 'RANGEFINDER BASE', x, y, 0.3, 'center');
      ctx.font = `600 1.1px ${FONTS.mono}`;
      [x, y] = at(-18, 2.4);
      tracked(ctx, 'MAG 0.72 × · FRAMES 35/50/90', x, y, 0.2, 'center');
      // a ruler 80 mm long
      for (let i = 0; i <= 80; i++) {
        [x, y] = at(-44 + i, -6.6);
        ctx.fillRect(x, y - (i % 10 ? 0.7 : i % 5 ? 1 : 1.5), 0.1, i % 10 ? 0.7 : 1.5);
      }
      ctx.font = `600 1.1px ${FONTS.mono}`;
      [x, y] = at(-18, -3.2);
      tracked(ctx, 'ADJ ◀ ▶ VERTICAL · ▲ ▼ INFINITY', x, y, 0.2, 'center');
      [x, y] = at(34, 4.5);
      tracked(ctx, 'VF', x, y, 0.3, 'center');
    },
  });
  bridge.position.set(8, 26.5, 1.5);
  rf.add(bridge);
  // the viewfinder's beam-splitter prism in a black cage
  const prism = new THREE.Mesh(new THREE.BoxGeometry(14, 11, 9), glassMaterial('clear', { fallback: 9 }));
  prism.position.set(VF.x, VF.y, 8);
  const split = new THREE.Mesh(new THREE.BoxGeometry(12.4, 10, 0.15), bright('satin', { color: [0.82, 0.74, 0.55] }));
  split.position.set(VF.x, VF.y, 8);
  split.rotation.y = deg(45);
  const cage = new THREE.Group();
  for (const [x, y, w, h] of [[0, 6, 16, 1], [0, -6, 16, 1], [-7.5, 0, 1, 12], [7.5, 0, 1, 12]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 9.4), paint());
    b.position.set(x, y, 0);
    cage.add(b);
  }
  cage.position.set(VF.x, VF.y, 8);
  rf.add(prism, split, cage);
  // the swinging rangefinder mirror on its pivot
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(9, 8, 0.4), bright('chrome'));
  const holder = new THREE.Mesh(new THREE.BoxGeometry(9.6, 8.6, 0.8), bright('brass'));
  holder.position.z = -0.6;
  const pin = rod([0, -6, 0], [0, 6, 0], 0.5, bright('chrome'));
  pin.position.x = 4.8;
  rfMirror.add(mirror, holder, pin);
  rfMirror.position.set(RF.x, RF.y, 8);
  rfMirror.rotation.y = deg(45);
  rf.add(rfMirror);
  // the lever that carries the roller on the lens cam, and the bar to the mirror
  rfArm.position.set(-14, 19.6, 12);
  rfArm.add(rod([0, 0, 0], [12, -3.5, 0], 0.7, bright('satin')));
  const roller = cylinder(1.3, 1.6, 'chrome');
  roller.position.set(12, -3.9, 0);
  rfArm.add(roller);
  const pivot = cylinder(1.4, 2, 'brass');
  rfArm.add(pivot);
  rf.add(rfArm);
  rf.add(rod([-14, 19.6, 11], [RF.x + 4.8, RF.y - 4, 8], 0.55, bright('chrome')));
  const spr = spring({ r: 0.7, length: 6, turns: 10, wire: 0.15 });
  spr.rotation.z = Math.PI / 2;
  spr.position.set(-24, 22.6, 11);
  rf.add(spr);
  // the eccentric adjusters and the small rangefinder lens
  for (const [x, y] of [[-37, 21], [-37, 31], [30, 21]]) {
    const s = screw(1.1, 'brass');
    s.position.set(x, y, 2.1);
    rf.add(s);
  }
  g.part(rf, {
    name: 'Rangefinder',
    about: 'A swinging mirror, linked by a roller to the lens, slides a second image until the two line up: then you are in focus.',
    explode: [0, 10, 14],
  });
}
{
  const mask = metalPlate({
    w: 18,
    h: 11,
    r: 1,
    t: 0.5,
    preset: 'brass',
    holes: [
      { x: -6, y: 3.9, w: 3, h: 0.5, r: 0.1 }, { x: -7.25, y: 2.65, w: 0.5, h: 3, r: 0.1 },
      { x: 6, y: 3.9, w: 3, h: 0.5, r: 0.1 }, { x: 7.25, y: 2.65, w: 0.5, h: 3, r: 0.1 },
      { x: -6, y: -3.9, w: 3, h: 0.5, r: 0.1 }, { x: -7.25, y: -2.65, w: 0.5, h: 3, r: 0.1 },
      { x: 6, y: -3.9, w: 3, h: 0.5, r: 0.1 }, { x: 7.25, y: -2.65, w: 0.5, h: 3, r: 0.1 },
    ],
    draw(ctx, { at, FONTS }) {
      ctx.font = `700 1.3px ${FONTS.mono}`;
      const [x, y] = at(0, -0.4);
      tracked(ctx, '50', x, y, 0.2, 'center');
    },
  });
  g.part(mask, {
    name: 'Frame mask',
    about: 'A brass mask with slots cut in it; light through the frosted window turns them into the bright frame you compose in.',
    at: [FL.x, FL.y, 13.2],
    explode: [0, 10, 20],
  });
}

// ── Gear train under the top deck ──────────────────────────────────────────────────────────
const gearMain = gear({ r: 8, teeth: 30, t: 1.2, preset: 'brass' });
const gearIdle = gear({ r: 5, teeth: 18, t: 1.2, preset: 'brass' });
const gearCam = gear({ r: 7, teeth: 26, t: 1.2, preset: 'brass' });
const escape = [gear({ r: 3.2, teeth: 14, t: 0.8, preset: 'brass' }), gear({ r: 2.4, teeth: 11, t: 0.8, preset: 'brass' }), gear({ r: 3.6, teeth: 15, t: 0.8, preset: 'brass' })];
{
  const train = new THREE.Group();
  const deck = metalPlate({
    w: 52,
    h: 28,
    r: 2,
    t: 0.8,
    preset: 'aluminium',
    holes: [{ x: 0, y: 2, w: 3.4, h: 3.4 }, { x: 24, y: 7, w: 3.4, h: 3.4 }],
    draw(ctx, { at, FONTS }) {
      ctx.font = `700 1.4px ${FONTS.mono}`;
      let [x, y] = at(12, -7);
      tracked(ctx, 'WIND ⟳ 1 FRAME', x, y, 0.25, 'center');
      ctx.font = `600 1.1px ${FONTS.mono}`;
      [x, y] = at(12, -9.6);
      tracked(ctx, 'COCK · ADVANCE · COUNT', x, y, 0.2, 'center');
      tickRing(ctx, ...at(0, 2), 9, { count: 36, len: 0.6 });
    },
  });
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(-40, 37.2, -2);
  train.add(deck);
  for (const [m, x, z] of [[gearMain, LEVER.x, LEVER.z], [gearIdle, LEVER.x + 12.4, LEVER.z + 3.2], [gearCam, SPEED.x, SPEED.z]]) {
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 35.8, z);
    m.material = bright('brass');
    train.add(m);
  }
  [[-24, 8], [-29.2, 10.4], [-34.2, 8.2]].forEach(([x, z], i) => {
    const e = escape[i];
    e.rotation.x = -Math.PI / 2;
    e.position.set(x, 33.4 - i * 0.9, z);
    e.material = bright('brass');
    train.add(e);
  });
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(4, 0.6, 1), bright('satin'));
  pallet.position.set(-37.4, 32, 6.4);
  pallet.rotation.y = deg(30);
  train.add(pallet);
  // shafts: lever to take-up spool, dial to its cam
  train.add(rod([LEVER.x, 12.4, LEVER.z], [LEVER.x, 37.6, LEVER.z], 1.2, bright('chrome')));
  train.add(rod([SPEED.x, 30, SPEED.z], [SPEED.x, 37.6, SPEED.z], 1.0, bright('chrome')));
  train.add(rod([SPROCKET.x, 12.4, SPROCKET.z], [SPROCKET.x, 34, SPROCKET.z], 0.9, bright('chrome')));
  const rs = spring({ r: 1.4, length: 9, turns: 12, wire: 0.2 });
  rs.rotation.z = Math.PI / 2;
  rs.position.set(-44, 34.6, -12);
  train.add(rs);
  g.part(train, {
    name: 'Gear train',
    about: 'Brass gears under the top deck: one stroke turns the take-up spool and sprocket and winds the shutter springs.',
    explode: [0, 22, 0],
  });
}

// ── Front plate: chrome face, leatherette, windows, print, flash socket ──────────────────
{
  const front = shell.front;
  const leather = leatherette(frontLeatherShape());
  leather.position.z = HD + 0.02;
  front.add(leather);
  // windows: clear glass for the finders, frosted for the frame lights
  for (const o of [VF, RF]) {
    const pane = glassPane({ w: o.w + 1, h: o.h + 1, r: 1.8, t: 1.0, tint: 'clear' });
    pane.position.set(o.x, o.y, HD - 0.9);
    front.add(pane);
  }
  const frost = metalPlate({ w: FL.w + 1, h: FL.h + 1, r: 1, t: 0.8, preset: 'aluminium', grain: false, ink: '#c9cbcf', draw(ctx, { w, h }) {
    ctx.fillStyle = '#eef0f2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c9cbcf';
    for (let x = 0.3; x < w; x += 0.7) ctx.fillRect(x, 0, 0.25, h);
  } });
  frost.material = material('diffuser', { map: frost.material.map });
  frost.material.color.setRGB(1, 1, 1);
  frost.position.set(FL.x, FL.y, HD - 0.9);
  front.add(frost);
  // flash socket: a chrome lathe boss with an X
  const sock = lathe([[0, 0], [3, 0], [3, 1.4], [2.4, 2.6], [1.6, 2.6], [1.6, 1.2], [0, 1.2]], { preset: 'chrome', axis: 'z' });
  sock.material = bright('chrome');
  sock.position.set(40, -20, HD);
  front.add(sock);
  // print on the chrome band
  const fp = printPlate({
    w: 124,
    h: 20,
    color: '#17181b',
    draw(ctx, { tracked: tr, FONTS }) {
      const cx = (x) => x + 62;
      const cy = (y) => 34 - y;
      ctx.font = `italic 800 6.2px ${FONTS.hardware}`;
      tr('AC-26', cx(-14), cy(24.4), 0.5, 'center');
      ctx.font = `600 1.3px ${FONTS.mono}`;
      tr('COUPLED RANGEFINDER · 135', cx(-14), cy(21.4), 0.25, 'center');
      ctx.font = `700 1.4px ${FONTS.mono}`;
      tr('FINDER', cx(VF.x), cy(VF.y + VF.h / 2 + 1.4), 0.3, 'center');
      tr('RANGE', cx(RF.x), cy(RF.y + RF.h / 2 + 1.4), 0.3, 'center');
      tr('FRAMES', cx(FL.x), cy(FL.y + FL.h / 2 + 1.4), 0.3, 'center');
    },
  });
  fp.position.set(0, 24, HD + 0.03);
  front.add(fp);
  const sockPrint = printPlate({ w: 10, h: 4, color: '#e8e6e0', draw(ctx, { tracked: tr, FONTS }) {
    ctx.font = `700 1.5px ${FONTS.mono}`;
    tr('X  · M', 5, 2.6, 0.25, 'center');
  } });
  sockPrint.position.set(40, -25, HD + 0.65);
  front.add(sockPrint);
}
g.part(shell.front, { name: 'Front plate', about: 'The chrome face with its black leatherette, the three finder windows and the flash socket.', explode: [0, 0, 26] });

// ── Lens mount on the body, with the light throat behind it ──────────────────────────────
{
  const mount = new THREE.Group();
  const flange = lathe([[20.5, 0], [25, 0], [25, 1.2], [24.6, 1.8], [20.5, 1.8]], { preset: 'chrome', axis: 'z' });
  flange.material = bright('chrome');
  mount.add(flange);
  const throat = lathe([[19.8, 0.2], [19.8, -21], [21, -21], [21, 0.2]], { axis: 'z' });
  throat.material = paint();
  throat.material.side = THREE.DoubleSide;
  mount.add(throat);
  for (let i = 0; i < 3; i++) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 1), bright('satin'));
    const a = deg(90 + i * 120);
    lug.position.set(Math.cos(a) * 20.9, Math.sin(a) * 20.9, 0.9);
    lug.rotation.z = a - Math.PI / 2;
    mount.add(lug);
  }
  const release = lathe([[0, 0], [2.4, 0], [2.4, 1.6], [2.0, 2.2], [0, 2.2]], { preset: 'chrome', axis: 'z' });
  release.material = bright('chrome');
  release.position.set(24.5, -18.5 - LENS.y, 0);
  mount.add(release);
  g.part(mount, {
    name: 'Lens mount',
    about: 'A steel bayonet: the lens drops in and locks with a twist; the black throat behind it keeps out stray light.',
    at: [LENS.x, LENS.y, HD],
    explode: [0, 0, 36],
  });
}

// ── The lens: body, focus ring, aperture ring, optical unit ───────────────────────────────
const Z0 = HD + 1.8; // lens seat
{
  const body = new THREE.Group();
  const shellL = lathe([[19, 0], [20.2, 0], [20.2, 2.2], [19.6, 2.4], [19.6, 10.2], [20.8, 10.4], [20.8, 13.6], [19, 13.6]], { axis: 'z' });
  shellL.material = bright('satin');
  body.add(shellL);
  body.add(engravedBand({
    r: 20.85,
    from: 10.6,
    to: 13.5,
    draw(ctx, { cx, H: hh, FONTS }) {
      ctx.fillRect(cx - 0.07, 0, 0.14, hh);
      ctx.font = `600 1.25px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      const per = (2 * Math.PI * 20.85) / 360;
      [['16', 15], ['8', 10], ['4', 5.5]].forEach(([t, a]) => {
        for (const s of [-1, 1]) ctx.fillText(t, cx + s * a * per * 1.6, hh * 0.72);
      });
    },
  }));
  // the rangefinder cam on the back of the lens
  const cam = lathe([[18.4, -0.2], [19.6, -0.2], [19.6, 0.8], [18.4, 0.8]], { preset: 'brass', axis: 'z' });
  cam.material = bright('brass');
  body.add(cam);
  g.part(body, {
    name: 'Lens body',
    about: 'The fixed outer tube: it carries the depth-of-field scale and the cam that tells the rangefinder how far you focused.',
    at: [LENS.x, LENS.y, Z0],
    explode: [0, 0, 48],
  });
}
const focusRing = new THREE.Group();
{
  const base = lathe([[20, 2.4], [22, 2.4], [22.2, 2.7], [22.2, 9.8], [21.9, 10.1], [20, 10.1]], { axis: 'z' });
  base.material = bright('satin');
  focusRing.add(base);
  focusRing.add(new THREE.Mesh(ribRing({ r: 22.1, from: 2.8, to: 5.6, n: 90, depth: 0.5, width: 0.55 }), bright('chrome')));
  focusRing.add(engravedBand({
    r: 22.25,
    from: 6.0,
    to: 9.7,
    draw(ctx, { cx, H: hh, FONTS }) {
      const per = (2 * Math.PI * 22.25) / 360;
      ctx.font = `700 1.75px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      DISTANCES.forEach((t, i) => {
        const x = cx - i * FOCUS_STEP * per;
        ctx.font = t === '∞' ? `700 2.4px ${FONTS.mono}` : `700 1.75px ${FONTS.mono}`;
        ctx.fillText(t, x, hh * 0.62);
        ctx.fillRect(x - 0.06, hh * 0.72, 0.12, hh * 0.28);
      });
      ctx.font = `600 1.3px ${FONTS.mono}`;
      ctx.fillText('m', cx - 7.5 * FOCUS_STEP * per, hh * 0.62);
    },
  }));
  // focus tab with its infinity lock
  const tab = new THREE.Mesh(roundedBox(6, 6.5, 3.2, 1.2, 0.35), bright('satin'));
  tab.position.set(0, -24.6, 5.2);
  const lock = cylinder(1.2, 1.2, 'blackCap');
  lock.position.set(0, -26, 6.9);
  focusRing.add(tab, lock);
}
g.dial(focusRing, {
  name: 'Focus ring',
  about: 'Turn it to focus from infinity to 1 m; the lens screws forward and the rangefinder mirror swings to match.',
  key: 'f',
  at: [LENS.x, LENS.y, Z0],
  axis: [0, 0, 1],
  step: FOCUS_STEP,
  steps: DISTANCES.length,
  explode: [0, 0, 60],
  onTurn: (i) => (state.focus = i),
});

const opticalUnit = new THREE.Group();
const iris = new THREE.Mesh(new THREE.BufferGeometry(), bright('darkSteel'));
const irisGeos = STOPS.map((s) => {
  const f = Number(s);
  const r = 11.4 * (2 / f);
  const shape = new THREE.Shape().absarc(0, 0, 13.6, 0, Math.PI * 2, false);
  const n = 10;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + f * 0.3;
    return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  });
  shape.holes.push(new THREE.Path(pts.reverse()));
  const geo = new THREE.ShapeGeometry(shape, 48);
  return geo;
});
{
  const barrel = lathe([[19.2, 16.5], [19.6, 16.5], [19.6, 26.4], [20, 26.6], [20, 27.8], [19.4, 28], [14.6, 28], [14.2, 27.6], [14.2, 25], [13.8, 24.6], [13.8, 4]], { axis: 'z' });
  barrel.material = bright('satin');
  opticalUnit.add(barrel);
  // filter thread grooves inside the front
  for (let i = 0; i < 4; i++) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(14.25, 0.14, 6, 64), bright('chrome'));
    thread.position.z = 25.3 + i * 0.6;
    opticalUnit.add(thread);
  }
  const baffle = lathe([[13.6, 4], [13.6, 24.6]], { axis: 'z' });
  baffle.material = paint();
  baffle.material.side = THREE.DoubleSide;
  opticalUnit.add(baffle);
  // black name ring round the front glass, white engraving
  const ring = lathe([[14.4, 27.4], [19.3, 27.4], [19.3, 28.05], [14.4, 28.05]], { axis: 'z' });
  ring.material = material('blackCap');
  opticalUnit.add(ring);
  const name = discPrint(19.2, (ctx, { c, FONTS }) => {
    ctx.fillStyle = '#ecebe6';
    const text = 'AC-LENS  1:2  f = 50 mm  ·  No. 2847193  ·  COATED  ·  ';
    ctx.font = `600 1.45px ${FONTS.mono}`;
    const rr = 16.4;
    let a = -Math.PI / 2 - 1.35;
    for (const ch of text) {
      const w = ctx.measureText(ch).width + 0.2;
      ctx.save();
      ctx.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(ch, -w / 2, 0.5);
      ctx.restore();
      a += w / rr;
    }
  });
  name.position.z = 28.1;
  opticalUnit.add(name);
  // the glass: a fat coated front element and a smaller rear one
  const front = lathe([[0, 25.6], [12.6, 24.2], [13.2, 23.6], [13.2, 20.6], [0, 21.4]], { axis: 'z', tint: 'clear' });
  opticalUnit.add(front);
  const rear = lathe([[0, 8.6], [10.8, 8.0], [11, 6.6], [0, 5.6]], { axis: 'z', tint: 'clear' });
  opticalUnit.add(rear);
  iris.geometry = irisGeos[state.stop];
  iris.position.z = 15;
  opticalUnit.add(iris);
}
g.part(opticalUnit, {
  name: 'Optical unit',
  about: 'The glass: five lenses in a satin tube, with the iris between them. It screws forward as you focus closer.',
  at: [LENS.x, LENS.y, Z0],
  explode: [0, 0, 96],
});

const apertureRing = new THREE.Group();
{
  const base = lathe([[19.7, 13.8], [21.1, 13.8], [21.3, 14.1], [21.3, 19.1], [21.1, 19.3], [19.7, 19.3]], { axis: 'z' });
  base.material = bright('satin');
  apertureRing.add(base);
  apertureRing.add(new THREE.Mesh(ribRing({ r: 21.2, from: 14.2, to: 15.6, n: 70, depth: 0.35, width: 0.45 }), bright('chrome')));
  apertureRing.add(engravedBand({
    r: 21.35,
    from: 15.9,
    to: 19.0,
    draw(ctx, { cx, H: hh, FONTS }) {
      const per = (2 * Math.PI * 21.35) / 360;
      ctx.textAlign = 'center';
      STOPS.forEach((t, i) => {
        const x = cx - i * STOP_STEP * per;
        ctx.font = `700 1.6px ${FONTS.mono}`;
        ctx.fillText(t, x, hh * 0.7);
        ctx.beginPath();
        ctx.arc(x, hh * 0.18, 0.18, 0, Math.PI * 2);
        ctx.fill();
      });
    },
  }));
}
g.dial(apertureRing, {
  name: 'Aperture ring',
  about: 'Sets the f-number: the iris blades inside close from f/2 to f/16 as you turn it.',
  key: 'g',
  at: [LENS.x, LENS.y, Z0],
  axis: [0, 0, 1],
  step: STOP_STEP,
  steps: STOPS.length,
  start: state.stop,
  explode: [0, 0, 78],
  onTurn: (i) => {
    state.stop = i;
    iris.geometry = irisGeos[i];
  },
});

// ── Top deck controls ─────────────────────────────────────────────────────────────────────
/** A knurled top-deck knob along +Y: lathe body, rib band, printed face. */
function topKnob({ r, h, face, ribs = 48, preset = 'chrome' }) {
  const k = new THREE.Group();
  const body = lathe([[0, 0], [r - 1.2, 0], [r - 0.6, 0.6], [r, 1.2], [r, h - 0.6], [r - 0.4, h], [0, h]], { preset, axis: 'y' });
  body.material = bright(preset);
  k.add(body);
  k.add(new THREE.Mesh(ribRing({ r: r - 0.05, from: 1.4, to: h - 0.8, n: ribs, depth: 0.5, width: 0.6, axis: 'y' }), bright('satin')));
  if (face) {
    face.rotation.x = -Math.PI / 2;
    face.position.y = h + 0.03;
    k.add(face);
  }
  return k;
}

{
  const face = discPrint(SPEED.r - 0.5, (ctx, { c, FONTS }) => {
    ctx.fillStyle = '#16171a';
    ringLabels(ctx, c, c - 1.9, SPEEDS, 30, { at0: 90, dir: -1, size: 1.45, FONTS, weight: 700 });
    tickRing(ctx, c, c, c - 0.9, { count: 12, len: 0.5, major: 1, from: 0, to: 360 });
    ctx.beginPath();
    ctx.arc(c, c, 2.6, 0, Math.PI * 2);
    ctx.lineWidth = 0.15;
    ctx.stroke();
  });
  const knob = topKnob({ r: SPEED.r, h: 4.6, face });
  g.dial(knob, {
    name: 'Shutter speed dial',
    about: 'Picks how long the shutter stays open, from 1 second to 1/1000; B keeps it open while you hold the release.',
    key: 'd',
    at: [SPEED.x, TOP, SPEED.z],
    axis: [0, 1, 0],
    step: 30,
    steps: SPEEDS.length,
    start: state.speed,
    explode: [0, 40, 0],
    onTurn: (i) => (state.speed = i),
  });
}

const rewindSpin = new THREE.Group();
{
  const knob = new THREE.Group();
  const face = discPrint(REWIND.r - 0.5, (ctx, { c, FONTS }) => {
    ctx.fillStyle = '#16171a';
    ctx.lineWidth = 0.2;
    ctx.strokeStyle = '#16171a';
    ctx.beginPath();
    ctx.arc(c, c, c - 1.6, deg(200), deg(-20));
    ctx.stroke();
    ctx.beginPath();
    const tip = [c + Math.cos(deg(-20)) * (c - 1.6), c + Math.sin(deg(-20)) * (c - 1.6)];
    ctx.moveTo(tip[0] + 0.9, tip[1] - 0.5);
    ctx.lineTo(tip[0], tip[1] + 0.9);
    ctx.lineTo(tip[0] - 0.9, tip[1] - 0.3);
    ctx.fill();
    ctx.font = `800 2.6px ${FONTS.hardware}`;
    ctx.textAlign = 'center';
    ctx.fillText('R', c, c + 3.8);
    ctx.font = `600 1.1px ${FONTS.mono}`;
    tracked(ctx, 'FILM', c, c - 2.4, 0.2, 'center');
  });
  const top = topKnob({ r: REWIND.r, h: 6.4, face, ribs: 44 });
  top.position.y = 2.4;
  rewindSpin.add(top);
  // the collar it rises out of and the shaft and fork down to the cassette
  const collar = lathe([[0, 0], [5.6, 0], [5.6, 2.4], [0, 2.4]], { axis: 'y' });
  collar.material = bright('satin');
  rewindSpin.add(collar);
  rewindSpin.add(rod([0, -TOP + CASSETTE.y + CASSETTE.h / 2 + 2.4, 0], [0, 0, 0], 1.1, bright('chrome')));
  const fork = new THREE.Mesh(new THREE.BoxGeometry(5, 2.2, 0.9), bright('satin'));
  fork.position.y = -TOP + CASSETTE.y + CASSETTE.h / 2 + 3.4;
  rewindSpin.add(fork);
  knob.add(rewindSpin);
  g.dial(knob, {
    name: 'Rewind knob',
    about: 'Spins while you wind, proof the film is moving. With the rewind button pressed, turn it to wind the film back into the cassette.',
    key: 'w',
    at: [REWIND.x, TOP, REWIND.z],
    axis: [0, 1, 0],
    step: 45,
    steps: 8,
    explode: [0, 40, 0],
    onTurn: () => {
      if (!g.isLatched('Rewind button') || !state.loaded) return;
      state.posTarget -= 3;
    },
  });
}

const leverArm = new THREE.Group();
{
  const lever = new THREE.Group();
  const hub = lathe([[3.2, 0], [6, 0], [6, 2.4], [5.6, 2.8], [3.2, 2.8]], { axis: 'y' });
  hub.material = bright('chrome');
  lever.add(hub);
  lever.add(new THREE.Mesh(ribRing({ r: 5.95, from: 0.4, to: 2.2, n: 40, depth: 0.4, width: 0.5, axis: 'y' }), bright('satin')));
  // the arm: a tapered chrome blade with a black plastic tip that stands off the deck
  const blade = new THREE.Shape();
  blade.moveTo(0, -4.4);
  blade.lineTo(30, -1.6);
  blade.absarc(30, 0, 1.6, -Math.PI / 2, Math.PI / 2, false);
  blade.lineTo(0, 4.4);
  blade.absarc(0, 0, 4.4, Math.PI / 2, (3 * Math.PI) / 2, false);
  const bgeo = new THREE.ExtrudeGeometry(blade, { depth: 0.9, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 16 });
  bgeo.rotateX(Math.PI / 2);
  const arm = new THREE.Mesh(bgeo, bright("satin"));
  arm.position.y = 3.9;
  leverArm.add(arm);
  const tip = new THREE.Mesh(roundedBox(5, 3.6, 4.2, 1.2, 0.4), material('blackCap'));
  tip.position.set(31, 4.4, 0);
  leverArm.add(tip);
  leverArm.rotation.y = deg(24);
  lever.add(leverArm);
  g.button(lever, {
    name: 'Advance lever',
    about: 'One stroke pulls on the next frame, winds the shutter and steps the counter; it locks until you take the picture.',
    key: 'a',
    at: [LEVER.x, TOP, LEVER.z],
    axis: [0, 1, 0],
    travel: 0.15,
    explode: [0, 46, 0],
    pitch: 1.3,
    onPress: () => startWind(),
  });
}

{
  const btn = new THREE.Group();
  const collar = lathe([[2.2, 0], [3.3, 0], [3.3, 1.6], [2.2, 1.6]], { axis: 'y' });
  collar.material = bright('satin');
  btn.add(collar);
  for (let i = 0; i < 4; i++) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.12, 6, 48), bright('chrome'));
    thread.rotation.x = Math.PI / 2;
    thread.position.y = 0.3 + i * 0.35;
    btn.add(thread);
  }
  const cap = lathe([[0, 1.2], [2.1, 1.2], [2.1, 3.4], [1.8, 3.9], [0, 4.0]], { axis: 'y' });
  cap.material = bright('chrome');
  btn.add(cap);
  g.button(btn, {
    name: 'Shutter release',
    about: 'Press to take the picture: it trips the first curtain. The collar is threaded for a cable release.',
    key: 's',
    at: [LEVER.x, TOP + 5.1, LEVER.z],
    axis: [0, -1, 0],
    travel: 1.0,
    explode: [0, 54, 0],
    pitch: 0.8,
    onPress: () => fire(),
    onRelease: () => {
      if (state.fire?.bulb) state.fire.released = state.now;
    },
  });
}

const counterDisc = new THREE.Group();
{
  const cnt = new THREE.Group();
  const step = 300 / FRAMES;
  const disc = discPrint(COUNTER.r - 0.4, (ctx, { c, FONTS }) => {
    ctx.fillStyle = '#efeee9';
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16171a';
    const labels = Array.from({ length: FRAMES + 1 }, (_, i) => (i === 0 ? 'S' : i % 6 === 0 ? String(i) : ''));
    ringLabels(ctx, c, c - 1.15, labels, step, { at0: 90, dir: -1, size: 1.1, FONTS, weight: 700 });
    tickRing(ctx, c, c, c - 0.45, { count: 36, len: 0.25, major: 6, from: 90 - 300, to: 90, width: 0.08 });
  });
  disc.rotation.x = -Math.PI / 2;
  counterDisc.add(disc);
  counterDisc.position.y = 0.6;
  cnt.add(counterDisc);
  const bezel = lathe([[COUNTER.r - 0.4, 0], [COUNTER.r + 0.9, 0], [COUNTER.r + 0.9, 0.9], [COUNTER.r, 1.4], [COUNTER.r - 0.4, 1.4]], { axis: 'y' });
  bezel.material = bright('chrome');
  cnt.add(bezel);
  const dome = glassDome({ r: 4.6, height: 1.3, tint: 'clear' });
  dome.rotation.x = -Math.PI / 2;
  dome.position.y = 0.4;
  cnt.add(dome);
  g.part(cnt, {
    name: 'Frame counter',
    about: 'Steps one number for every frame you wind on, under a little glass dome; it goes back to S when the door opens.',
    at: [COUNTER.x, TOP, COUNTER.z],
    explode: [0, 34, 0],
  });
}

{
  const shoe = new THREE.Group();
  const base = new THREE.Mesh(roundedBox(18, 18, 0.8, 1.2, 0.2), bright('satin'));
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.4;
  shoe.add(base);
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(roundedBox(1.0, 18, 2.2, 0.3, 0.15), bright('chrome'));
    rail.rotation.x = -Math.PI / 2;
    rail.position.set(s * 8.4, 1.6, 0);
    shoe.add(rail);
    const lip = new THREE.Mesh(roundedBox(2.6, 18, 0.6, 0.2, 0.1), bright('chrome'));
    lip.rotation.x = -Math.PI / 2;
    lip.position.set(s * 7.2, 2.6, 0);
    shoe.add(lip);
  }
  const spr = leafContact([[-5, 0], [0, 1], [5, 0]], { width: 10, thick: 0.2, preset: 'satin' });
  spr.position.y = 0.8;
  shoe.add(spr);
  for (const [x, z] of [[-5, -6], [5, 6]]) {
    const s = screw(0.9);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, 0.85, z);
    shoe.add(s);
  }
  g.part(shoe, {
    name: 'Accessory shoe',
    about: 'Sprung metal rails that hold a separate finder or a light meter on top of the camera.',
    at: [2, TOP, -1],
    explode: [0, 30, 0],
  });
}

// ── Front controls: self-timer and the rewind button underneath ───────────────────────────
const timerArm = new THREE.Group();
{
  const st = new THREE.Group();
  const boss = lathe([[0, 0], [3.4, 0], [3.4, 1.2], [2.8, 2], [0, 2]], { axis: 'z' });
  boss.material = bright('chrome');
  st.add(boss);
  const armShape = new THREE.Shape();
  armShape.moveTo(-1.8, 0);
  armShape.lineTo(-1.0, -14);
  armShape.absarc(0, -14, 1.0, Math.PI, 0, false);
  armShape.lineTo(1.8, 0);
  armShape.absarc(0, 0, 1.8, 0, Math.PI, false);
  const ageo = new THREE.ExtrudeGeometry(armShape, { depth: 0.8, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2 });
  const arm = new THREE.Mesh(ageo, bright('chrome'));
  arm.position.z = 2.1;
  timerArm.add(arm);
  const knobTip = cylinder(1.6, 1.4, 'blackCap');
  knobTip.position.set(0, -13.4, 3.6);
  timerArm.add(knobTip);
  timerArm.rotation.z = deg(-35);
  st.add(timerArm);
  g.button(st, {
    name: 'Self-timer',
    about: 'Flick it and it buzzes for a few seconds, then fires the shutter so you can be in the picture.',
    key: 't',
    at: [-40, -18, HD],
    axis: [0, 0, -1],
    travel: 0.4,
    explode: [0, 0, 32],
    onPress: () => {
      if (state.cocked && !state.timer && !state.fire) state.timer = { t0: state.now };
    },
  });
}

{
  const rb = new THREE.Group();
  const cap = lathe([[0, 0], [2.8, 0], [2.8, 1.4], [2.3, 2], [0, 2]], { axis: 'y' });
  cap.material = bright('chrome');
  cap.scale.y = -1;
  rb.add(cap);
  g.button(rb, {
    name: 'Rewind button',
    about: 'Press it in to free the sprocket, so the rewind knob can pull the film back into its cassette.',
    key: 'q',
    at: [TAKEUP.x, -HH, TAKEUP.z],
    axis: [0, 1, 0],
    travel: 1.4,
    latch: 'rewind',
    explode: [0, -22, 0],
  });
}

{
  const screws = new THREE.Group();
  for (const [x, y] of BOSSES.slice(0, 2)) {
    const s = screw(1.25);
    s.position.set(x, y, HD + 0.02);
    screws.add(s);
  }
  for (const x of [-56, 56]) {
    const s = screw(1.25);
    s.rotation.x = Math.PI / 2;
    s.position.set(x, -HH - 0.02, 0);
    screws.add(s);
  }
  g.part(screws, { name: 'Case screws', about: 'Small chrome screws that hold the top and bottom plates to the body casting.', explode: [0, 0, 40] });
}

// ── Behaviour ─────────────────────────────────────────────────────────────────────────────
const WIND_OUT = 0.34;
const WIND_BACK = 0.26;
const buzz = drone({ kind: 'square', freq: 95, filter: 900 });

function startWind() {
  if (state.wind) return;
  // with no film in, the lever still cocks the shutter (a dry fire), it just moves no film
  const blocked = state.cocked || state.fire || (state.loaded && state.frame >= FRAMES);
  state.wind = { t0: state.now, blocked, from: state.pos };
  g.unlatch('Rewind button');
  if (!blocked) [0, 70, 140, 210].forEach((ms, i) => setTimeout(() => click(1.7 + i * 0.05, 0.18), ms));
}

function fire() {
  if (!state.cocked || state.fire || (state.wind && !state.wind.blocked)) return;
  const T = SPEEDS[state.speed] === 'B' ? 0 : 1 / Number(SPEEDS[state.speed]);
  state.cocked = false;
  state.timer = null;
  state.fire = { t0: state.now, T, bulb: T === 0, released: null };
  clack(0.55);
}

/** Curtain positions while firing: real slit width, slowed travel. */
function runShutter(t) {
  const f = state.fire;
  const k1 = smooth01((t - f.t0) / CURTAIN_RUN);
  state.e1 = 19.5 - (19.5 + DRUM_X) * k1;
  let start2;
  if (f.bulb) start2 = f.released == null ? Infinity : Math.max(f.released, f.t0 + CURTAIN_RUN);
  else start2 = f.t0 + (f.T < REAL_RUN ? CURTAIN_RUN * (f.T / REAL_RUN) : CURTAIN_RUN + (f.T - REAL_RUN));
  const k2 = smooth01((t - start2) / CURTAIN_RUN);
  state.e2 = DRUM_X - (DRUM_X + 19.5) * k2;
  if (k2 >= 1) {
    state.fire = null;
    if (f.T >= 1 / 30 || f.bulb) click(0.6, 0.35);
  }
}

// The door carries its pressure plate and film reminder. (Done here rather than with rideWith:
// the kit's ride() adds the host's motion twice, so riders fly off when the door swings.)
const doorRiders = ['Pressure plate', 'Film reminder'];
function rideDoor() {
  const door = g.parts.find((p) => p.name === 'Back door');
  if (!door.rest) return;
  const q = door.object.quaternion;
  for (const name of doorRiders) {
    const p = g.parts.find((r) => r.name === name);
    if (!p.rest) continue;
    p.object.position.copy(door.object.position).add(p.rest.clone().sub(door.rest).applyQuaternion(q));
    if (!p.control) p.object.quaternion.copy(p.baseQ);
    p.object.quaternion.premultiply(q);
  }
}

g.every((t, dt) => {
  state.now = t;
  rideDoor();
  // advance lever stroke: out, then spring back
  let leverAngle = 0;
  const w = state.wind;
  if (w) {
    const u = t - w.t0;
    const out = w.blocked ? 0.12 : WIND_OUT;
    const back = w.blocked ? 0.12 : WIND_BACK;
    const reach = w.blocked ? 8 : 138;
    if (u < out) leverAngle = reach * smooth01(u / out);
    else if (u < out + back) leverAngle = reach * (1 - smooth01((u - out) / back));
    if (!w.blocked) {
      const k = smooth01(u / out);
      if (state.loaded) state.pos = state.posTarget = w.from + k;
      state.e2 = -19.5 + (DRUM_X + 19.5) * k; // second curtain rolls back
      state.e1 = Math.min(19.5, Math.max(state.e2 + 2.5, -DRUM_X)); // first curtain follows, overlapping
      if (u >= out && !w.done) {
        w.done = true;
        if (state.loaded) state.frame += 1;
        state.cocked = true;
        state.e1 = 19.5;
        state.e2 = DRUM_X;
      }
    }
    if (u >= out + back) state.wind = null;
  }
  leverArm.rotation.y = deg(24 + leverAngle);

  if (state.fire) runShutter(t);

  // self-timer: the lever runs back for four seconds, then trips the shutter
  let timerAngle = -35;
  if (state.timer) {
    const u = t - state.timer.t0;
    if (u < 0.25) timerAngle = -35 - 95 * smooth01(u / 0.25);
    else if (u < 4.25) timerAngle = -130 + 95 * ((u - 0.25) / 4);
    else {
      state.timer = null;
      fire();
    }
  }
  timerArm.rotation.z = deg(timerAngle);
  buzz.set({ level: state.timer && t - state.timer.t0 > 0.25 ? 0.035 : 0, freq: 90 + 6 * Math.sin(t * 40) });

  // rewinding: film slides back into the cassette
  if (!state.wind && state.posTarget < state.pos) {
    state.pos = Math.max(state.posTarget, state.pos - dt * 6);
    if (state.pos <= -2) {
      state.loaded = false;
      state.posTarget = state.pos = -2;
    }
  }

  // curtains and drums
  curtain1.scale.x = Math.max(0.01, state.e1 + DRUM_X);
  curtain2.scale.x = Math.max(0.01, DRUM_X - state.e2);
  bar1.position.x = state.e1;
  bar2.position.x = state.e2;
  bar1.visible = state.e1 > -DRUM_X + 1;
  bar2.visible = state.e2 < DRUM_X - 1;
  drums[0].scale.set(1 + (19.5 - state.e1) * 0.03, 1, 1 + (19.5 - state.e1) * 0.03);
  drums[1].scale.set(1 + (state.e2 + 19.5) * 0.03, 1, 1 + (state.e2 + 19.5) * 0.03);
  drums[0].rotation.y = state.e1 * 0.6;
  drums[1].rotation.y = state.e2 * 0.6;

  // film, spools, sprocket, counter, rewind knob
  const mm = state.pos * FRAME_MM;
  filmTex.offset.x = mm / (8 * FRAME_MM);
  film.visible = state.loaded;
  takeupRoll.visible = state.loaded;
  const rollR = Math.sqrt(36 + (Math.max(state.pos + 2, 0) * FRAME_MM * 0.13) / Math.PI);
  takeupRoll.scale.set(rollR, 1, rollR);
  takeup.children[0].rotation.y = -mm / 7;
  takeupRoll.rotation.y = -mm / 7;
  sprocket.rotation.y = -mm / SPROCKET.r;
  cassetteSpool.rotation.y = -mm / 9;
  rewindSpin.rotation.y = -mm / 9;
  gearMain.rotation.z = deg(leverAngle);
  gearIdle.rotation.z = -deg(leverAngle) * 1.6;
  gearCam.rotation.z = deg(leverAngle) * 1.1;
  escape.forEach((e, i) => (e.rotation.z = (state.fire ? t * (i % 2 ? -9 : 7) : 0)));
  counterDisc.rotation.y = deg(-(300 / FRAMES) * Math.min(state.frame, FRAMES));

  // focusing: the optical unit and the aperture ring screw forward; the mirror swings to match
  const d = DIST_M[state.focus];
  const ext = d === Infinity ? 0 : (2500 / (d * 1000 - 50)) * 1.6;
  opticalUnit.position.z += ext;
  apertureRing.position.z += ext;
  rfMirror.rotation.y = deg(45 + ext * 1.2);
  rfArm.rotation.z = -ext * 0.06;
});

g.start();
