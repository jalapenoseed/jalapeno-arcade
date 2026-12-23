/* Pepper Pinball: the engine. No DOM in here, so it runs in Node (tools/) and in the browser.
 *
 * Units are millimetres and seconds, close to a real table.
 *   x  0..520 left to right      y  0..1000 top to bottom, toward the player      h  height off the playfield
 * Angles are degrees: 0 = right, 90 = down (toward the player), 180 = left, 270 or -90 = up.
 */
(function (root) {
'use strict';
const PP = root.PP = root.PP || {};
const R = 13.5, STEP = 1 / 1000, W = 520, H = 1000, DEG = Math.PI / 180, TAU = Math.PI * 2;
const VMAX = 4200, GZ = 7000;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* how each surface bounces (e) and grips (mu) */
const MAT = {
  steel:   { e: .34, mu: .05 },
  wood:    { e: .42, mu: .10 },
  plastic: { e: .45, mu: .10 },
  rubber:  { e: .80, mu: .30 },
  post:    { e: .70, mu: .25 },
  target:  { e: .42, mu: .12 },
  flesh:   { e: .58, mu: .16 },
  flipper: { e: .72, mu: .32 },
  dead:    { e: .08, mu: .30 },
};

/* the heat scale: your score is in Scoville units, your rank is the pepper it matches */
const RANKS = [
  [0, 'BELL PEPPER'], [1000, 'POBLANO'], [2500, 'JALAPEÑO'], [10000, 'SERRANO'], [30000, 'CAYENNE'],
  [50000, 'THAI CHILI'], [100000, 'HABANERO'], [1000000, 'GHOST PEPPER'], [1600000, 'CAROLINA REAPER'],
  [2690000, 'PEPPER X'], [16000000, 'PURE CAPSAICIN'],
];
const rankOf = s => { let k = 0; while (k + 1 < RANKS.length && s >= RANKS[k + 1][0]) k++; return k; };

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* smooth curve through points (any dimension), sampled about every `gap` mm */
function spline(P, gap) {
  const n = P.length, out = [], D = P[0].length;
  if (n < 3) { const L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), m = Math.max(1, Math.ceil(L / gap)); for (let i = 0; i <= m; i++) out.push(P[0].map((v, k) => v + (P[1][k] - v) * i / m)); return out; }
  for (let i = 0; i < n - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)];
    const L = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(2, Math.ceil(L / gap));
    // centripetal Catmull-Rom: no loops, no overshoot
    const k = (p, q) => Math.max(1e-3, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])));
    const t0 = 0, t1 = t0 + (a === b ? k(b, c) : k(a, b)), t2 = t1 + k(b, c), t3 = t2 + (c === d ? k(b, c) : k(c, d));
    for (let j = i ? 1 : 0; j <= m; j++) {
      const t = t1 + (t2 - t1) * j / m, o = [];
      for (let e = 0; e < D; e++) {
        const pa = a === b ? 2 * b[e] - c[e] : a[e], pd = c === d ? 2 * c[e] - b[e] : d[e];
        const A1 = (t1 - t) / (t1 - t0) * pa + (t - t0) / (t1 - t0) * b[e], A2 = (t2 - t) / (t2 - t1) * b[e] + (t - t1) / (t2 - t1) * c[e], A3 = (t3 - t) / (t3 - t2) * c[e] + (t - t2) / (t3 - t2) * pd;
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        o.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2);
      }
      out.push(o);
    }
  }
  return out;
}

/* ================================================================== *
 *  LAYOUT: what a table is made of. A table's build(t) calls these.
 *  Every part is both something to hit and something to draw.
 *  A wall is a rounded bar: `rad` is half its thickness.
 * ================================================================== */
class Layout {
  constructor() {
    this.parts = []; this.cols = []; this.rolls = []; this.holes = []; this.ramps = []; this.zones = [];
    this.flips = []; this.lamps = []; this.movers = []; this.spins = []; this.captives = []; this.map = {};
    this.g = 1050; this.spawn = null;
  }
  _add(kind, id, o) {
    const p = Object.assign({ kind, id }, o);
    if (id != null) { const k = kind + ':' + id; if (this.map[k]) throw new Error('two parts called ' + k); this.map[k] = p; p.key = k; }
    this.parts.push(p); return p;
  }
  _seg(p, x1, y1, x2, y2, rad, mat, extra) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1e-9;
    const c = Object.assign({ t: 0, p, x1, y1, x2, y2, dx, dy, il2: 1 / l2, rad, mat: MAT[mat] || MAT.steel, m: mat, on: true }, extra);
    this.cols.push(c); (p.cols = p.cols || []).push(c); return c;
  }
  _circ(p, x, y, r, mat, extra) {
    const c = Object.assign({ t: 1, p, x, y, rad: r, mat: MAT[mat] || MAT.post, m: mat, on: true }, extra);
    this.cols.push(c); (p.cols = p.cols || []).push(c); return c;
  }
  /* wall([[x,y],[x,y],...], {rad:3, h:26, mat:'steel', closed:false, color, look, hidden, ev:'name'}) */
  wall(pts, o = {}) {
    o = Object.assign({ rad: 3, h: 26, mat: 'steel', closed: false }, o);
    const p = this._add('wall', o.id, Object.assign({}, o, { pts }));
    for (let i = 0; i + 1 < pts.length; i++) this._seg(p, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], o.rad, o.mat);
    if (o.closed) { const a = pts[pts.length - 1], b = pts[0]; this._seg(p, a[0], a[1], b[0], b[1], o.rad, o.mat); }
    return p;
  }
  /* same as wall, but a smooth curve through the points */
  curve(pts, o = {}) { return this.wall(spline(o.closed ? pts.concat([pts[0]]) : pts, o.gap || 9), Object.assign({}, o, { closed: false, smooth: true })); }
  /* a true circular arc: the ball glides along it without losing speed. r is the middle of the bar. */
  arc(cx, cy, r, a0, a1, o = {}) {
    o = Object.assign({ rad: 3, h: 26, mat: 'steel' }, o);
    const p = this._add('arc', o.id, Object.assign({}, o, { cx, cy, r, a0, a1 }));
    const c = { t: 2, p, x: cx, y: cy, r, a0: a0 * DEG, span: (a1 - a0) * DEG, rad: o.rad, mat: MAT[o.mat] || MAT.steel, m: o.mat, on: true };
    this.cols.push(c); p.cols = [c];
    this._circ(p, cx + Math.cos(a0 * DEG) * r, cy + Math.sin(a0 * DEG) * r, o.rad, o.mat); this._circ(p, cx + Math.cos(a1 * DEG) * r, cy + Math.sin(a1 * DEG) * r, o.rad, o.mat);
    return p;
  }
  post(x, y, r = 5, o = {}) { o = Object.assign({ mat: 'post', h: 26 }, o); const p = this._add('post', o.id, Object.assign({}, o, { x, y, r })); this._circ(p, x, y, r, o.mat); return p; }
  /* pop bumper: throws the ball back. Event bump:id */
  bump(id, x, y, r = 24, o = {}) { o = Object.assign({ kick: 1250, h: 34, mat: 'rubber' }, o); const p = this._add('bump', id, Object.assign({}, o, { x, y, r, hitT: -9 })); this._circ(p, x, y, r, o.mat, { act: 1 }); return p; }
  /* slingshot face from (x1,y1) to (x2,y2): kicks the ball away. Event sling:id */
  sling(id, x1, y1, x2, y2, o = {}) { o = Object.assign({ kick: 1150, rad: 4, h: 26, mat: 'rubber' }, o); const p = this._add('sling', id, Object.assign({}, o, { x1, y1, x2, y2, hitT: -9 })); this._seg(p, x1, y1, x2, y2, o.rad, o.mat, { act: 2 }); return p; }
  /* standup target, or a drop target with {drop:true}. Event target:id */
  target(id, x1, y1, x2, y2, o = {}) { o = Object.assign({ rad: 3, h: 30, mat: 'target', drop: false }, o); const p = this._add('target', id, Object.assign({}, o, { x1, y1, x2, y2, down: false, hitT: -9 })); this._seg(p, x1, y1, x2, y2, o.rad, o.mat, { act: 3 }); return p; }
  /* one-way gate. `from` is a direction in degrees: balls on that side bounce, balls coming the other way pass. Event gate:id */
  gate(id, x1, y1, x2, y2, o = {}) { o = Object.assign({ rad: 1.5, h: 26, mat: 'steel', from: -90 }, o); const p = this._add('gate', id, Object.assign({}, o, { x1, y1, x2, y2, hitT: -9 })); this._seg(p, x1, y1, x2, y2, o.rad, o.mat, { act: 4, ox: Math.cos(o.from * DEG), oy: Math.sin(o.from * DEG) }); return p; }
  /* rollover wire across a lane, centred on x,y. angle 0 = the wire's trigger line is horizontal. Event roll:id {dir} */
  roll(id, x, y, o = {}) { o = Object.assign({ w: 36, angle: 0 }, o); const c = Math.cos(o.angle * DEG) * o.w / 2, s = Math.sin(o.angle * DEG) * o.w / 2; const p = this._add('roll', id, Object.assign({}, o, { x, y, x1: x - c, y1: y - s, x2: x + c, y2: y + s, hitT: -9 })); this.rolls.push(p); return p; }
  /* spinner across a lane. Event spin:id once per half turn */
  spin(id, x1, y1, x2, y2, o = {}) { o = Object.assign({ gear: .034, decay: 1.5 }, o); const p = this._add('spin', id, Object.assign({}, o, { x1, y1, x2, y2, a: 0, w: 0, hitT: -9 })); this.rolls.push(p); this.spins.push(p); return p; }
  /* a hole that catches the ball. Event hole:id. It spits the ball out after `hold` seconds unless the rules say otherwise.
     eject:{a:degrees, v:speed, j:random speed +-, ja:random angle +-} */
  hole(id, x, y, o = {}) { o = Object.assign({ r: 20, cap: 1200, hold: .8, eject: { a: 90, v: 700, j: 40, ja: 2 } }, o); const p = this._add('hole', id, Object.assign({}, o, { x, y, ball: null, until: 0, on: o.on !== false })); this.holes.push(p); return p; }
  /* ramp: once the ball crosses `in` (a line) going forward it follows `path` [[x,y,h],...], rolling back out if it is too slow.
     Events ramp:id:in, ramp:id (made it past `made`, 0..1 of the way), ramp:id:out (rolled off the far end), ramp:id:fail */
  ramp(id, o) {
    o = Object.assign({ made: .55, w: 46, look: 'clear', exit: 1 }, o);
    const pts = spline(o.path, 4), n = pts.length, s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const p = this._add('ramp', id, Object.assign({}, o, { pts, s, len: s[n - 1], on: o.on !== false, hitT: -9 }));
    const [x1, y1, x2, y2] = o.in, tx = pts[1][0] - pts[0][0], ty = pts[1][1] - pts[0][1], l = Math.hypot(tx, ty); p.tx = tx / l; p.ty = ty / l; p.x1 = x1; p.y1 = y1; p.x2 = x2; p.y2 = y2;
    this.ramps.push(p); return p;
  }
  /* an area that does something to a ball: {x,y,r} or {poly:[[x,y]...]}, force(ball, dt, world, zone). Events zone:id:in, zone:id:out */
  zone(id, o) { const p = this._add('zone', id, Object.assign({ on: true, n: 0 }, o)); this.zones.push(p); return p; }
  flip(id, o) {
    o = Object.assign({ side: 'L', len: 76, r0: 11.5, r1: 6.5, rest: 30, up: -28, speed: 40, acc: 3000 }, o);
    const p = this._add('flip', id, o), m = o.side === 'R';
    p.rest = (m ? 180 - o.rest : o.rest) * DEG; p.upA = (m ? 180 - o.up : o.up) * DEG; p.a = p.rest; p.w = 0; p.on = false; p.b = (p.r0 - p.r1) / p.len; p.ca = Math.sqrt(1 - p.b * p.b);
    this.flips.push(p); return p;
  }
  /* a round thing that moves: update(m, dt, t, game) sets m.x, m.y. kick makes it throw the ball. Event mover:id {v} */
  mover(id, o) { const p = this._add('mover', id, Object.assign({ r: 20, mat: 'rubber', kick: 0, on: true, hitT: -9, vx: 0, vy: 0, h: 34 }, o)); p.x0 = p.x; p.y0 = p.y; this.movers.push(p); return p; }
  /* a loose ball trapped behind walls that you hit with your ball. Event captive:id {v} */
  captive(id, x, y, o = {}) { const p = this._add('captive', id, Object.assign({}, o, { x, y, hitT: -9 })); this.captives.push(p); return p; }
  /* a light in the playfield. shape: circle arrow tri rect star drop pepper. rot: where an arrow points, degrees. */
  lamp(id, x, y, o = {}) { const p = this._add('lamp', id, Object.assign({ shape: 'circle', s: 11, color: '#ff9a2e', rot: -90, text: '' }, o, { x, y, mode: 'off', base: o.color || '#ff9a2e', col: o.color || '#ff9a2e' })); this.lamps.push(p); return p; }
  /* something only the renderer cares about */
  prop(id, o) { return this._add('prop', id, o); }

  /* ---- ready-made pieces ---- */
  /* the outer walls and the round top. */
  shell(o = {}) {
    o = Object.assign({ rad: 7, h: 44, mat: 'wood', look: 'rail', r: 260, left: 0, right: W }, o); const k = o.rad, r = o.r, l = o.left, q = o.right, c = { rad: k, h: o.h, mat: o.mat, look: o.look };
    this.wall([[l - k, H + 40], [l - k, r]], c); this.wall([[q + k, H + 40], [q + k, r]], c);
    this.arc(l + r, r, r + k, -180, -90, c); this.arc(q - r, r, r + k, -90, 0, c);
    if (q - l > 2 * r + 1) this.wall([[l + r, -k], [q - r, -k]], c); this.prop('corners', { l, q, r, k, h: o.h });
  }
  /* shooter lane on the right, with a one-way gate at the top so the ball cannot come back in. */
  lane(o = {}) {
    o = Object.assign({ x: 481, top: 232, rest: 952, gateY: 188, mat: 'steel' }, o);
    this.wall([[o.x, H + 40], [o.x, o.top]], { id: 'lane', rad: 3, h: 30, mat: o.mat, look: 'guide' });
    const p = this._add('plunger', 'main', { x: (o.x + 3 + W) / 2, y: o.rest + R, pull: 0 }); this._seg(p, o.x, o.rest + R + 2, W + 4, o.rest + R + 2, 2, 'dead');
    if (o.gateY != null) this.gate('lane', o.x, o.top, W + 2, o.gateY, { from: -140 });
    this.spawn = { x: (o.x + 3 + W) / 2, y: o.rest - 1 }; this.laneX = o.x;
  }
  /* flippers, slingshots, inlanes and outlanes. cx is the middle between the flippers.
     Events: flip:L flip:R sling:L sling:R roll:inL roll:inR roll:outL roll:outR */
  lower(o = {}) {
    o = Object.assign({ cx: 239, half: 239, y: 868, gap: 38, slings: true, lanes: true, len: 76, rest: 30, up: -28, r0: 11.5, r1: 6.5, kick: 1150, guide: 'guide', mat: 'steel', divTop: 728, out: 31, nose: 13 }, o);
    const d = o.gap / 2 + o.len * Math.cos(o.rest * DEG) + o.r1, px = d, f = { len: o.len, r0: o.r0, r1: o.r1, rest: o.rest, up: o.up, y: o.y };
    this.flip('L', Object.assign({}, f, { x: o.cx - px, side: 'L' })); this.flip('R', Object.assign({}, f, { x: o.cx + px, side: 'R' }));
    const dy = o.y - 868, off = o.half - 239;
    for (const s of [-1, 1]) {
      const X = v => o.cx + s * v, n = s < 0 ? 'L' : 'R', wx = o.half; // v: distance from the middle
      if (o.lanes) {
        // divider between outlane and inlane, then the guide down to the flipper
        const q = o.out + 3; this.wall([[X(wx - q), o.divTop + dy], [X(wx - q), 782 + dy], [X(d + 7.5), 850.5 + dy]], { id: 'guide' + n, rad: 3, h: 24, mat: o.mat, look: o.guide });
        this.roll('in' + n, X(wx - q - 21), 752 + dy, { w: 38 }); this.roll('out' + n, X(wx - o.out / 2), 772 + dy, { w: o.out });
        // a rubber nose on the side wall that tips balls toward the safe lane
        if (o.nose) this.wall([[X(wx + 3), 640 + dy], [X(wx - o.nose + 4), 678 + dy], [X(wx + 3), 702 + dy]], { id: 'nose' + n, rad: 4, h: 24, mat: 'rubber', look: 'band' });
      } else this.wall([[X(wx + 3), 784 + dy], [X(d + 7.5), 850.5 + dy]], { id: 'guide' + n, rad: 3, h: 24, mat: o.mat, look: o.guide });
      if (o.slings) {
        const A = [X(157 + off), 688 + dy], B = [X(157 + off), 757 + dy], C = [X(106), 791 + dy];
        this.wall([A, B, C], { id: 'slingback' + n, rad: 4, h: 24, mat: 'rubber', look: 'band' });
        this.sling(n, A[0], A[1], C[0], C[1], { kick: o.kick }); this.prop('slingtop' + n, { pts: [A, B, C], side: n });
        for (const q of [A, B, C]) this.post(q[0], q[1], 5, { look: 'slingpost' });
      }
    }
  }
}

/* ================================================================== *
 *  WORLD: moves the balls.
 * ================================================================== */
const CELL = 30, GX = 24, GY = 42, OX = 80, OY = 80; // broad-phase grid
let C_nx = 0, C_ny = 0, C_pen = 0;
class World {
  constructor(L, rnd) {
    this.L = L; this.rnd = rnd || Math.random; this.balls = []; this.t = 0; this.sink = () => {}; this.g = L.g; this.bn = 0; this.stats = { stuck: 0, lost: 0, vmax: 0 };
    const grid = this.grid = Array.from({ length: GX * GY }, () => []);
    for (const c of L.cols) {
      const m = R + c.rad + 3; let x0, x1, y0, y1;
      if (c.t === 0) { x0 = Math.min(c.x1, c.x2); x1 = Math.max(c.x1, c.x2); y0 = Math.min(c.y1, c.y2); y1 = Math.max(c.y1, c.y2); } else if (c.t === 1) { x0 = x1 = c.x; y0 = y1 = c.y; } else { x0 = c.x - c.r; x1 = c.x + c.r; y0 = c.y - c.r; y1 = c.y + c.r; }
      for (let gy = Math.max(0, Math.floor((y0 - m + OY) / CELL)); gy <= Math.min(GY - 1, Math.floor((y1 + m + OY) / CELL)); gy++) for (let gx = Math.max(0, Math.floor((x0 - m + OX) / CELL)); gx <= Math.min(GX - 1, Math.floor((x1 + m + OX) / CELL)); gx++) {
        const px = gx * CELL - OX + CELL / 2, py = gy * CELL - OY + CELL / 2, rr = m + CELL * .71;
        if (c.t === 0) { let k = ((px - c.x1) * c.dx + (py - c.y1) * c.dy) * c.il2; k = clamp(k, 0, 1); if (Math.hypot(px - c.x1 - c.dx * k, py - c.y1 - c.dy * k) > rr) continue; }
        if (c.t === 2 && Math.abs(Math.hypot(px - c.x, py - c.y) - c.r) > rr) continue;
        grid[gy * GX + gx].push(c);
      }
    }
    for (const c of L.captives) { const b = this.add(c.x, c.y); b.captive = c; }
  }
  add(x, y, vx = 0, vy = 0) { const b = { n: ++this.bn, x, y, px: x, py: y, vx, vy, w: 0, h: 0, vh: 0, st: 0, s: 0, vs: 0, lat: 0, ramp: null, hole: null, captive: null, born: this.t, sx: x, sy: y, st0: this.t, skip: null, skipT: 0, zones: new Set(), kicks: 0 }; this.balls.push(b); return b; }
  remove(b) { const i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1); for (const z of b.zones) z.n--; b.zones.clear(); if (b.hole) { b.hole.ball = null; b.hole = null; } b.gone = true; }
  emit(ev, d) { this.sink(ev, d || {}); }

  contact(c, b) {
    let nx, ny, d;
    if (c.t === 0) { let k = ((b.x - c.x1) * c.dx + (b.y - c.y1) * c.dy) * c.il2; k = k < 0 ? 0 : k > 1 ? 1 : k; nx = b.x - c.x1 - c.dx * k; ny = b.y - c.y1 - c.dy * k; const m = R + c.rad, q = nx * nx + ny * ny; if (q >= m * m) return false; d = Math.sqrt(q); if (d < 1e-5) { const l = Math.sqrt(c.il2); nx = -c.dy * l; ny = c.dx * l; d = 0; C_nx = nx; C_ny = ny; C_pen = m; return true; } C_nx = nx / d; C_ny = ny / d; C_pen = m - d; return true; }
    if (c.t === 1) { nx = b.x - c.x; ny = b.y - c.y; const m = R + c.rad, q = nx * nx + ny * ny; if (q >= m * m) return false; d = Math.sqrt(q) || 1e-5; C_nx = nx / d; C_ny = ny / d; C_pen = m - d; return true; }
    nx = b.x - c.x; ny = b.y - c.y; d = Math.sqrt(nx * nx + ny * ny) || 1e-5; const gap = d - c.r, m = R + c.rad; if (gap >= m || gap <= -m) return false;
    let a = Math.atan2(ny, nx) - c.a0; a %= TAU; if (a < 0) a += TAU; if (c.span >= 0 ? a > c.span : (a = TAU - a) > -c.span) return false;
    const s = gap < 0 ? -1 : 1; C_nx = nx / d * s; C_ny = ny / d * s; C_pen = m - Math.abs(gap); return true;
  }
  /* push out and bounce. returns the speed of the impact */
  bounce(b, nx, ny, pen, mat, sx, sy) {
    b.x += nx * pen; b.y += ny * pen;
    const rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny; if (vn >= 0) return 0;
    const v = -vn, e = v < 28 ? 0 : mat.e / (1 + v / 4200), jn = (1 + e) * v, tx = -ny, ty = nx;
    const vt = rx * tx + ry * ty - b.w * R, mx = mat.mu * jn; let jt = -vt * 2 / 7; jt = jt < -mx ? -mx : jt > mx ? mx : jt;
    b.vx += jn * nx + jt * tx; b.vy += jn * ny + jt * ty; b.w -= 2.5 * jt / R; return v;
  }
  flipContact(f, b) {
    const c = Math.cos(f.a), s = Math.sin(f.a), px = b.x - f.x, py = b.y - f.y, u = px * c + py * s, q = -px * s + py * c, sg = q < 0 ? -1 : 1, av = q * sg;
    if (u < -30 || u > f.len + 30 || av > 40) return false;
    const k = -f.b * av + f.ca * u; let d;
    if (k < 0) { const l = Math.hypot(px, py) || 1e-5; d = l - f.r0; C_nx = px / l; C_ny = py / l; }
    else if (k > f.ca * f.len) { const x = px - c * f.len, y = py - s * f.len, l = Math.hypot(x, y) || 1e-5; d = l - f.r1; C_nx = x / l; C_ny = y / l; }
    else { d = av * f.ca + u * f.b - f.r0; C_nx = -s * sg * f.ca + c * f.b; C_ny = c * sg * f.ca + s * f.b; }
    C_pen = R - d; return C_pen > 0;
  }
  static crosses(b, p) { // did the ball's centre cross the line this step? +1 / -1 / 0
    const dx = p.x2 - p.x1, dy = p.y2 - p.y1, a = (b.px - p.x1) * dy - (b.py - p.y1) * dx, c = (b.x - p.x1) * dy - (b.y - p.y1) * dx;
    if ((a > 0) === (c > 0)) return 0; const k = a / (a - c), x = b.px + (b.x - b.px) * k, y = b.py + (b.y - b.py) * k, u = ((x - p.x1) * dx + (y - p.y1) * dy) / (dx * dx + dy * dy);
    return u < 0 || u > 1 ? 0 : c > 0 ? 1 : -1;
  }
  step() {
    const dt = STEP, L = this.L; this.t += dt; const T = this.t;
    for (const f of L.flips) {
      const goal = f.on ? f.upA : f.rest; if (f.a === goal) { f.w = 0; continue; }
      const dir = goal > f.a ? 1 : -1; if (f.w * dir < 0) f.w = 0;
      f.w += dir * (f.on ? f.acc : f.acc * .35) * dt; const cap = f.on ? f.speed : f.speed * .55; if (f.w * dir > cap) f.w = dir * cap;
      f.a += f.w * dt; if ((goal - f.a) * dir <= 0) { f.a = goal; f.stop = f.w; }
    }
    for (const s of L.spins) if (s.w) { const o = Math.floor(s.a / Math.PI); s.a += s.w * dt; s.w *= 1 - s.decay * dt; if (Math.abs(s.w) < 3) { s.w = 0; s.a = Math.round(s.a / Math.PI) * Math.PI; } if (Math.floor(s.a / Math.PI) !== o) { s.hitT = T; this.emit('spin:' + s.id, { part: s, x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2, w: s.w }); } }
    for (const m of L.movers) { const ox = m.x, oy = m.y; if (m.update) m.update(m, dt, T, this.game); m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt; }
    for (const h of L.holes) if (h.ball && T >= h.until) this.eject(h);
    const B = this.balls;
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.st === 0) this.free(b, dt, T); else if (b.st === 1) this.onRamp(b, dt, T); else { const h = b.hole; b.x += (h.x - b.x) * .02; b.y += (h.y - b.y) * .02; b.h += (-14 - b.h) * .02; b.sx = b.x; b.sy = b.y; b.st0 = T; } }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (a.st !== b.st || a.st === 2) continue;
      if (a.st === 1) { if (a.ramp === b.ramp) { const d = b.s - a.s; if (Math.abs(d) < 2 * R) { const s = d < 0 ? -1 : 1, q = (2 * R - Math.abs(d)) / 2 * s; a.s -= q; b.s += q; if ((a.vs - b.vs) * s > 0) { const t = a.vs; a.vs = b.vs * .92; b.vs = t * .92; } } } continue; }
      const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; if (q >= 4 * R * R || Math.abs(a.h - b.h) > R) continue; const d = Math.sqrt(q) || 1e-5, nx = dx / d, ny = dy / d, p = (2 * R - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
      const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v > 0) { const k = v * .96; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; if (v > 90) { this.emit('clack', { x: a.x, y: a.y, v }); const c = a.captive || b.captive; if (c && T - c.hitT > .15) { c.hitT = T; this.emit('captive:' + c.id, { part: c, x: c.x, y: c.y, v }); } } }
    }
  }
  free(b, dt, T) {
    const L = this.L; b.vy += this.g * dt; b.vx += (this.rnd() - .5) * .5; // the .5 is a hair of table roughness, so nothing balances on a point
    for (const z of L.zones) {
      const inn = z.on && (z.poly ? inPoly(z.poly, b.x, b.y) : (b.x - z.x) ** 2 + (b.y - z.y) ** 2 < z.r * z.r), was = b.zones.has(z);
      if (inn !== was) { if (inn) { b.zones.add(z); z.n++; } else { b.zones.delete(z); z.n--; } if (!b.captive) this.emit('zone:' + z.id + (inn ? ':in' : ':out'), { part: z, ball: b, x: b.x, y: b.y }); if (b.st !== 0 || b.gone) return; }
      if (inn && z.force) z.force(b, dt, this, z);
    }
    const k = 1 - .11 * dt; b.vx *= k; b.vy *= k; b.w *= 1 - 1.4 * dt; let v = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (v > VMAX) { b.vx *= VMAX / v; b.vy *= VMAX / v; v = VMAX; } if (v > this.stats.vmax) this.stats.vmax = v;
    if (b.h > 0 || b.vh) { b.vh -= 9000 * dt; b.h += b.vh * dt; if (b.h <= 0) { const q = -b.vh; b.h = 0; b.vh = q > 260 ? q * .32 : 0; if (q > 260) this.emit('land', { x: b.x, y: b.y, v: q }); } } else if (b.h < 0) b.h = Math.min(0, b.h + 90 * dt);
    b.px = b.x; b.py = b.y; b.x += b.vx * dt; b.y += b.vy * dt;
    for (let it = 0; it < 2; it++) {
      let hit = false; const gx = (b.x + OX) / CELL | 0, gy = (b.y + OY) / CELL | 0; if (gx < 0 || gy < 0 || gx >= GX || gy >= GY) break; const near = this.grid[gy * GX + gx];
      for (let i = 0; i < near.length; i++) {
        const c = near[i]; if (!c.on || !this.contact(c, b)) continue;
        if (c.act === 4) { // one-way gate
          const side = (b.x - c.x1) * c.ox + (b.y - c.y1) * c.oy, going = b.vx * c.ox + b.vy * c.oy; if (side < 0 || going > 0 || C_pen > 9) { if (going > 0 && T - c.p.hitT > .25) { c.p.hitT = T; this.emit('gate:' + c.p.id, { part: c.p, ball: b, x: b.x, y: b.y, v }); } continue; }
        }
        hit = true; const nx = C_nx, ny = C_ny, im = this.bounce(b, nx, ny, C_pen, c.mat, 0, 0), p = c.p; if (im < 30) continue;
        if (c.act === 1) { if (T - p.hitT > .05) { const vn = b.vx * nx + b.vy * ny, q = p.kick * (.92 + .16 * this.rnd()); if (q > vn) { b.vx += nx * (q - vn); b.vy += ny * (q - vn); } p.hitT = T; p.nx = nx; p.ny = ny; this.emit('bump:' + p.id, { part: p, ball: b, x: p.x, y: p.y, v: im, nx, ny }); } }
        else if (c.act === 2) { const u = ((b.x - c.x1) * c.dx + (b.y - c.y1) * c.dy) * c.il2; if (im > 60 && u > .1 && u < .9 && T - p.hitT > .06) { const vn = b.vx * nx + b.vy * ny, q = p.kick * (.88 + .24 * this.rnd()); if (q > vn) { b.vx += nx * (q - vn); b.vy += ny * (q - vn); } p.hitT = T; this.emit('sling:' + p.id, { part: p, ball: b, x: b.x, y: b.y, v: im }); } else this.knock(c, b, im); }
        else if (c.act === 3) { if (T - p.hitT > .09) { p.hitT = T; if (p.drop) { p.down = true; c.on = false; } this.emit('target:' + p.id, { part: p, ball: b, x: (p.x1 + p.x2) / 2, y: (p.y1 + p.y2) / 2, v: im }); } }
        else this.knock(c, b, im);
        if (b.st !== 0 || b.gone) return;
      }
      if (!hit) break;
    }
    for (const m of L.movers) if (m.on) { const dx = b.x - m.x, dy = b.y - m.y, q = dx * dx + dy * dy, s = R + m.r; if (q < s * s) { const d = Math.sqrt(q) || 1e-5, nx = dx / d, ny = dy / d, im = this.bounce(b, nx, ny, s - d, MAT[m.mat], clamp(m.vx, -900, 900), clamp(m.vy, -900, 900)); if (im > 40 && T - m.hitT > .08) { m.hitT = T; if (m.kick) { const vn = b.vx * nx + b.vy * ny; if (m.kick > vn) { b.vx += nx * (m.kick - vn); b.vy += ny * (m.kick - vn); } } this.emit('mover:' + m.id, { part: m, ball: b, x: m.x, y: m.y, v: im, nx, ny }); } } }
    for (const f of L.flips) if (this.flipContact(f, b)) {
      const nx = C_nx, ny = C_ny, cx = b.x - nx * (R - C_pen) - f.x, cy = b.y - ny * (R - C_pen) - f.y, sx = -f.w * cy, sy = f.w * cx, rel = (b.vx - sx) * nx + (b.vy - sy) * ny;
      // a ball resting on a moving flipper rides it instead of rattling
      const mat = f.w && rel > -420 ? MAT.dead : MAT.flipper, im = this.bounce(b, nx, ny, C_pen, mat, sx, sy); if (im > 90) this.emit('hit', { m: 'flipper', x: b.x, y: b.y, v: im }); b.flipT = T; b.lastFlip = f.id; if (f.w) b.shotT = T;
    }
    for (const p of L.rolls) { const c = World.crosses(b, p); if (!c || b.captive) continue; if (p.kind === 'spin') { const s = b.vx * -(p.y2 - p.y1) + b.vy * (p.x2 - p.x1), l = Math.hypot(p.x2 - p.x1, p.y2 - p.y1); p.w = clamp(s / l * p.gear * (p.w * s > 0 ? 1.15 : 1), -75, 75); } else if (T - p.hitT > .12) { p.hitT = T; this.emit('roll:' + p.id, { part: p, ball: b, x: p.x, y: p.y, dir: c, up: b.vy < 0 }); if (b.st !== 0 || b.gone) return; } }
    if (!b.captive) {
      for (const h of L.holes) {
        const dx = h.x - b.x, dy = h.y - b.y, d = Math.sqrt(dx * dx + dy * dy); if (d > h.r || !h.on || h.ball || (b.skip === h && T < b.skipT)) continue;
        const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp < h.cap * 1.6) { b.vx += dx * 260 * dt; b.vy += dy * 260 * dt; const f = 1 - 5 * dt; b.vx *= f; b.vy *= f; }
        if (d < h.r * .62 && sp < h.cap) { b.st = 2; b.hole = h; h.ball = b; b.vx = b.vy = 0; h.until = T + h.hold; h.hitT = T; this.emit('hole:' + h.id, { part: h, ball: b, x: h.x, y: h.y, v: sp }); return; }
      }
      for (const p of L.ramps) if (p.on && b.h < 8 && b.vx * p.tx + b.vy * p.ty > 60 && World.crosses(b, p)) { const nx = -p.ty, ny = p.tx; b.st = 1; b.ramp = p; b.s = 1; b.vs = b.vx * p.tx + b.vy * p.ty; b.lat = clamp((b.x - p.pts[0][0]) * nx + (b.y - p.pts[0][1]) * ny, -p.w / 2 + R, p.w / 2 - R); b.done = false; p.hitT = T; this.emit('ramp:' + p.id + ':in', { part: p, ball: b, x: b.x, y: b.y, v: b.vs }); return; }
    }
    // stuck? a ball that stays inside a small circle gets a shake, like a real table's ball search
    if (Math.abs(b.x - b.sx) > 14 || Math.abs(b.y - b.sy) > 14) { b.sx = b.x; b.sy = b.y; b.st0 = T; }
    else if (T - b.st0 > 3.5 && !b.captive) {
      const cradle = L.flips.some(f => f.on) && b.flipT > T - .5, lane = L.laneX != null && b.x > L.laneX && b.y > (L.spawn ? L.spawn.y - 60 : 880);
      if (cradle || lane) b.st0 = T; else { b.st0 = T - 2.2; b.kicks++; this.stats.stuck++; this.lastStuck = [Math.round(b.x), Math.round(b.y)]; b.vx += (this.rnd() - .5) * 700; b.vy -= 250 + 300 * this.rnd(); this.emit('search', { ball: b, x: b.x, y: b.y }); if (b.kicks > 6) { b.kicks = 0; this.emit('rescue', { ball: b, x: b.x, y: b.y }); } }
    }
    if (!(b.x > -8 && b.x < W + 8 && b.y > -8)) { this.stats.lost++; this.lastLost = [b.px, b.py, b.vx, b.vy].map(Math.round); this.emit('rescue', { ball: b, x: b.px, y: b.py }); return; }
    if (b.y > H + 20 && !b.gone) this.emit('drain', { ball: b, x: b.x });
  }
  knock(c, b, im) { if (im > 110) this.emit('hit', { m: c.m, x: b.x, y: b.y, v: im, part: c.p }); }
  onRamp(b, dt, T) {
    const p = b.ramp, S = p.s, n = S.length; let i = clamp(Math.floor(b.s / p.len * (n - 1)), 0, n - 2); while (i < n - 2 && S[i + 1] < b.s) i++; while (i > 0 && S[i] > b.s) i--;
    const a = p.pts[i], c = p.pts[i + 1], l = S[i + 1] - S[i], ty = (c[1] - a[1]) / l, tx = (c[0] - a[0]) / l, dh = (c[2] - a[2]) / l;
    b.vs += (this.g * ty - GZ * dh) * dt; b.vs -= b.vs * .16 * dt + Math.sign(b.vs) * Math.min(Math.abs(b.vs), 40 * dt); b.s += b.vs * dt;
    b.lat *= 1 - 5 * dt; const k = (b.s - S[i]) / l; b.x = a[0] + (c[0] - a[0]) * k - ty * b.lat; b.y = a[1] + (c[1] - a[1]) * k + tx * b.lat; b.h = Math.max(0, a[2] + (c[2] - a[2]) * k); b.vx = tx * b.vs; b.vy = ty * b.vs; b.px = b.x; b.py = b.y;
    if (Math.abs(b.x - b.sx) > 14 || Math.abs(b.y - b.sy) > 14) { b.sx = b.x; b.sy = b.y; b.st0 = T; } else if (T - b.st0 > 3) { b.st0 = T; this.stats.stuck++; this.lastStuck = ['ramp ' + p.id, Math.round(b.s)]; b.vs = -400; }
    if (!b.done && b.s > p.len * p.made) { b.done = true; p.madeT = T; this.emit('ramp:' + p.id, { part: p, ball: b, x: b.x, y: b.y, v: b.vs }); if (b.st !== 1 || b.gone) return; }
    if (b.s >= p.len) { b.st = 0; b.ramp = null; b.x = p.pts[n - 1][0]; b.y = p.pts[n - 1][1]; b.vx = tx * b.vs * p.exit; b.vy = ty * b.vs * p.exit; b.vh = 0; b.w = 0; if (b.h < .5) b.h = 0; this.emit('ramp:' + p.id + ':out', { part: p, ball: b, x: b.x, y: b.y, v: b.vs }); }
    else if (b.s <= 0) { const o = p.pts[0]; b.st = 0; b.ramp = null; b.h = 0; b.x = o[0] - p.tx * 2 - p.ty * b.lat; b.y = o[1] - p.ty * 2 + p.tx * b.lat; const q = Math.max(60, Math.abs(b.vs)); b.vx = -p.tx * q; b.vy = -p.ty * q; b.px = b.x; b.py = b.y; this.emit('ramp:' + p.id + ':fail', { part: p, ball: b, x: b.x, y: b.y, v: b.vs }); }
  }
  eject(h, o) {
    const b = h.ball; if (!b) return; const e = Object.assign({}, h.eject, o), a = (e.a + (this.rnd() - .5) * 2 * (e.ja == null ? 2 : e.ja)) * DEG, v = e.v + (this.rnd() - .5) * 2 * (e.j == null ? 40 : e.j);
    b.st = 0; b.hole = null; h.ball = null; b.skip = h; b.skipT = this.t + .45; b.x = h.x; b.y = h.y; b.h = 0; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.w = 0; h.outT = this.t; this.emit('hole:' + h.id + ':out', { part: h, ball: b, x: h.x, y: h.y });
  }
}
function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }

/* ================================================================== *
 *  GAME: three balls, score, lights, timers, travelling between levels.
 *  Rules talk to it through `g` (see CONTRACT.md).
 *  Everything the player should see or hear goes into game.out.
 * ================================================================== */
const TABLES = PP.tables = PP.tables || {};
PP.table = def => { TABLES[def.id] = def; };
/* anyone can add a dot-display animation or a sound: see CONTRACT.md */
PP.anims = PP.anims || {}; PP.anim = (name, a) => { PP.anims[name] = a; };
PP.sounds = PP.sounds || {}; PP.sound = (name, fn) => { PP.sounds[name] = fn; };
PP.FONT = "'Shrikhand','Lobster','Cooper Black',Georgia,serif"; PP.SANS = "'Barlow Condensed','Arial Narrow',Arial,sans-serif";

class Run { // one table inside one game
  constructor(game, def) {
    this.game = game; this.def = def; this.id = def.id; const L = this.L = new Layout(); def.build(L); this.world = new World(L, game.rnd); this.world.game = game; this.on = {}; this.any = []; this.world.sink = (ev, d) => game._event(this, ev, d); this.seen = {}; this.state = {};
  }
}
class Game {
  constructor(o = {}) {
    this.rnd = rng(o.seed == null ? (Math.random() * 1e9) | 0 : o.seed); this.quiet = !!o.quiet; this.out = []; this.runs = {}; this.cur = null; this.phase = 'idle'; this.acc = 0; this.t = 0; this.timers = []; this.keys = { L: false, R: false }; this.balls = o.balls || 3;
  }
  /* ---- life cycle ---- */
  /* from: {score, ball, extra} picks a game back up after the page reloads */
  start(id, from) {
    this.runs = {}; this.timers = []; this.score = 0; this.rank = 0; this.ball = 0; this.extra = 0; this.mult = 1; this.bonus = 0; this.bonusX = 1; this.startId = id; this.saveT = 0; this.serveQ = []; this.tilted = false; this.tiltN = 0; this.out.length = 0; this.nextT = 0; this.first = true; this.hist = [];
    if (from) { this.score = from.score || 0; this.rank = rankOf(this.score); this.ball = Math.max(0, (from.ball || 1) - 1); this.extra = from.extra || 0; }
    this.cur = this.run(id); this.cur.started = true; if (this.cur.rules.enter) this.cur.rules.enter(null); this.newBall();
  }
  run(id) { let r = this.runs[id]; if (!r) { const def = TABLES[id]; if (!def) throw new Error('no table ' + id); r = this.runs[id] = new Run(this, def); r.api = this._api(r); r.rules = (def.rules && def.rules(r.api)) || {}; } return r; }
  newBall() { this.ball++; this.bonus = 0; this.bonusX = 1; this.mult = 1; this.tilted = false; this.tiltN = 0; this.phase = 'play'; this.saveT = 0; this.saveUsed = false; this.ballT0 = this.t; this.ballS0 = this.score; this.fresh = true; this.serveQ.push({ auto: false, t: this.t + (this.quiet ? .05 : .5) }); this.emit('ball', { ball: this.ball, of: this.balls }); const r = this.cur.rules; if (r.ballStart) r.ballStart(this.ball); }
  /* balls the player is responsible for right now */
  live() { let n = this.serveQ.length; for (const b of this.cur.world.balls) if (!b.captive) n++; return n; }
  laneBall() { const w = this.cur && this.cur.world, L = w && w.L; if (!L || !L.spawn) return null; for (const b of w.balls) if (b.st === 0 && !b.captive && b.x > L.laneX && b.y > L.spawn.y - 40 && Math.abs(b.vy) < 60) return b; return null; }
  /* true when a ball sits on the plunger waiting for the player */
  get ready() { const b = this.phase === 'play' && this.laneBall(); return !!b && !b.auto; }
  press(k) { if (this.keys[k]) return; this.keys[k] = true; if (this.phase === 'play' && !this.tilted) { this.emit('sfx', { name: 'flip', side: k, x: k === 'L' ? 150 : 330, y: 868 }); const r = this.cur; if (r) { const f = r.on['flip:' + k]; if (f) for (const q of f) q({}); } } }
  release(k) { if (!this.keys[k]) return; this.keys[k] = false; if (this.phase === 'play' && !this.tilted) this.emit('sfx', { name: 'unflip', side: k, x: k === 'L' ? 150 : 330, y: 868 }); }
  /* hold to pull the plunger back, let go to shoot */
  pull(on) { const pl = this.cur && this.cur.L.map['plunger:main']; if (!pl) return; if (on) { if (this.ready && !this.pulling) { this.pulling = true; this.pull0 = this.t; } } else if (this.pulling) { this.pulling = false; const p = this.power(); pl.pull = 0; const b = this.laneBall(); if (b) this.shoot(b, p); } }
  power() { const k = clamp((this.t - this.pull0) / .95, 0, 1); return this.pulling || k ? k * k * (3 - 2 * k) * .6 + k * .4 : 0; }
  /* the first half of the pull is the gentle half (good for skill shots), the second half is the hard launch */
  shoot(b, p) { b.vy = -(p < .5 ? 1340 + 440 * p : 1560 + 2700 * (p - .5)); b.vx = 0; b.shot = true; this.emit('sfx', { name: 'plunge', v: p, x: b.x, y: b.y }); const r = this.cur; this._event(r, 'plunge', { p, ball: b }); }
  nudge(dx, dy) {
    if (this.phase !== 'play' || this.tilted) return; for (const b of this.cur.world.balls) if (b.st === 0 && !b.captive) { b.vx += dx * 190; b.vy += dy * 190; } this.tiltN += 1; this.emit('nudge', { dx, dy });
    if (this.tiltN > 3.2) { this.tilted = true; this.saveT = 0; this.keys.L = this.keys.R = false; this.emit('tilt', {}); this.emit('dmd', { text: 'TILT', anim: 'tilt', ms: 2600, pri: 9 }); } else if (this.tiltN > 2.1) this.emit('dmd', { text: 'CAREFUL', sub: 'YOU WILL TILT IT', ms: 900, pri: 7 });
  }
  emit(t, d) { if (this.quiet) return; this.out.push(Object.assign({ t }, d)); if (this.out.length > 400) this.out.splice(0, 200); }
  flush() { const o = this.out; this.out = []; return o; }

  /* ---- called once per screen frame ---- */
  update(dt) {
    if (!this.cur || this.phase === 'idle' || this.phase === 'over') { if (this.cur) this._flips(false); return; }
    this.acc += Math.min(dt, .05); while (this.acc >= STEP) { this.acc -= STEP; this.tick(); }
  }
  _flips(ok) { for (const f of this.cur.L.flips) f.on = ok && this.keys[f.side]; }
  tick() {
    this.t += STEP; const r = this.cur, w = r.world; this.tiltN = Math.max(0, this.tiltN - STEP * .55); this._flips(this.phase === 'play' && !this.tilted);
    if (this.phase === 'travel') { if (this.t >= this.nextT) this._arrive(); return; }
    if (this.phase === 'bonus') { w.step(); if (this.t >= this.nextT) this._afterBonus(); return; }
    if (this.timers.length) for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; if (q && this.t >= q.at) { this.timers.splice(i, 1); q.fn(); } }
    if (this.cur !== r || this.phase !== 'play') return;
    if (this.pulling) { const pl = r.L.map['plunger:main']; if (pl) pl.pull = this.power(); }
    if (this.serveQ.length && this.t >= this.serveQ[0].t && !w.balls.some(b => !b.captive && b.st === 0 && b.x > w.L.laneX && b.y > 700)) { const q = this.serveQ.shift(), s = w.L.spawn, b = w.add(s.x, s.y); b.auto = q.auto; if (q.auto) this.after(.3, () => { if (!b.gone && b.x > w.L.laneX) this.shoot(b, .82 + .16 * this.rnd()); }); this.emit('sfx', { name: 'serve', x: s.x, y: s.y }); }
    // an auto ball that fell back gets shot again
    if ((this.t * 1000 | 0) % 500 === 0) { const b = this.laneBall(); if (b && b.auto && this.t - (b.reT || 0) > 1.2) { b.reT = this.t; this.shoot(b, .95); } }
    w.step(); if (r.rules.tick && this.cur === r) r.rules.tick(STEP);
    if (this.phase === 'play' && this.live() === 0) this._ballOver();
  }
  _event(r, ev, d) {
    r.seen[ev] = (r.seen[ev] || 0) + 1; const fn = r.on[ev]; if (fn) for (const f of fn) f(d); for (const f of r.any) f(ev, d);
    if (ev === 'drain') { const w = r.world, b = d.ball; if (b.gone) return; w.remove(b); if (this.phase !== 'play') return; if (this.saveT > this.t && !this.tilted) { this.serveQ.push({ auto: true, t: this.t + .4 }); if (this.live() === 1) { this.saveT = Math.min(this.saveT, this.t + .2); } this.emit('saved', { x: d.x }); this.emit('sfx', { name: 'saved' }); } else { this.emit('sfx', { name: 'drain', last: this.live() === 0 }); const s = d.x < 40 ? 'left' : d.x > r.L.laneX - 45 ? 'right' : 'middle'; r.seen['drain ' + s] = (r.seen['drain ' + s] || 0) + 1; } }
    else if (ev === 'rescue') { const b = d.ball; r.world.remove(b); if (this.phase === 'play') this.serveQ.push({ auto: !this.fresh, t: this.t + .2 }); }
    else if (!this.quiet) {
      if (ev === 'hit') this.emit('sfx', { name: 'tap', m: d.m, v: d.v, x: d.x, y: d.y }); else if (ev === 'clack' || ev === 'land') this.emit('sfx', { name: ev, v: d.v, x: d.x, y: d.y });
      const c = ev.indexOf(':'); if (c > 0) this.emit('part', { ev, kind: ev.slice(0, c), id: ev.slice(c + 1), x: d.x, y: d.y, v: d.v, nx: d.nx, ny: d.ny, part: d.part });
    }
    if (ev === 'gate:lane' && this.fresh) { this.fresh = false; const s = r.def.save == null ? 9 : r.def.save; if (s && !this.saveUsed) { this.saveUsed = true; this.saveT = Math.max(this.saveT, this.t + s); } }
  }
  _ballOver() {
    this.phase = 'bonus'; const r = this.cur.rules; let L = (r.ballEnd && r.ballEnd()) || []; if (this.tilted) L = []; let sum = this.tilted ? 0 : this.bonus; for (const l of L) sum += l[1]; const tot = sum * this.bonusX; this.hist.push({ sec: this.t - this.ballT0, pts: this.score - this.ballS0 });
    this.nextT = this.t + (this.quiet ? .01 : tot ? 3.4 : 1.6); this.emit('bonus', { lines: L, base: this.bonus, x: this.bonusX, total: tot, tilted: this.tilted }); this.timers.length = 0; if (tot) this.add(tot, true);
  }
  _afterBonus() { const w = this.cur.world; for (const b of w.balls.slice()) if (!b.captive) w.remove(b); if (this.extra > 0) { this.extra--; this.ball--; this.emit('dmd', { text: 'SHOOT AGAIN', anim: 'extra', ms: 1600, pri: 8 }); this.newBall(); } else if (this.ball >= this.balls) { this.phase = 'over'; this.emit('over', { score: this.score, rank: this.rank, start: this.startId }); } else this.newBall(); }
  add(n, flat) { n = Math.round(n * (flat ? 1 : this.mult)); this.score += n; const k = rankOf(this.score); if (k > this.rank) { this.rank = k; this.emit('rank', { rank: k, name: RANKS[k][1] }); } return n; }
  after(s, fn) { const q = { at: this.t + s, fn }; this.timers.push(q); return q; }
  _arrive() {
    const a = this.trip; this.trip = null; this.cur = this.run(a.to); this.phase = 'play'; const w = this.cur.world, p = this.cur.def.arrive || {}; this.emit('arrive', { to: a.to });
    if (p.x != null) { const b = w.add(p.x, p.y, p.vx || 0, p.vy || 0); b.h = p.h || 0; } else this.serveQ.push({ auto: true, t: this.t + .3 }); this.fresh = false; this.saveT = Math.max(this.saveT, this.t + 8); this.cur.started = true; if (this.cur.rules.enter) this.cur.rules.enter(a.from);
  }
  _api(r) {
    const G = this, w = r.world, L = r.L, get = k => { const p = L.map[k]; if (!p) throw new Error(r.id + ' has no part called ' + k); return p; };
    return {
      game: G, state: r.state, world: w, rnd: G.rnd, get t() { return G.t; }, get ball() { return G.ball; }, get mult() { return G.mult; }, set mult(v) { if (v !== G.mult) { G.mult = v; G.emit('mult', { x: v }); } }, get bonusX() { return G.bonusX; }, set bonusX(v) { G.bonusX = v; }, get total() { return G.score; },
      part: get, has: k => !!L.map[k],
      on(ev, fn) { for (const e of [].concat(ev)) { const c = e.split(':'); if (c.length > 1) get(c[0] + ':' + c[1]); (r.on[e] = r.on[e] || []).push(fn); } }, any(fn) { r.any.push(fn); },
      /* points. at:{x,y} floats the number up from the table; label adds words */
      score(n, at) { const v = G.add(n); if (at) G.emit('pop', { v, x: at.x, y: at.y, label: at.label, big: at.big }); return v; },
      bonus(n) { G.bonus += n; },
      lamp(id, mode = 'on', color) { const p = get('lamp:' + id); p.mode = mode === true ? 'on' : mode || 'off'; if (color) p.col = color; else if (mode !== 'keep') p.col = p.base; }, lit: id => get('lamp:' + id).mode !== 'off',
      after: (s, fn) => G.after(s, fn), cancel(q) { const i = G.timers.indexOf(q); if (i >= 0) G.timers.splice(i, 1); }, dmd: o => G.emit('dmd', typeof o === 'string' ? { text: o } : o), sfx: (name, o) => G.emit('sfx', Object.assign({ name }, o)), music: name => { if (r.song !== name) { r.song = name; G.emit('music', { name }); } },
      shake: (a = 1) => G.emit('shake', { a }), flash: (x, y, color = '#ffd9a0', size = 90, ms = 220) => G.emit('flash', { x, y, color, size, ms }), burst: (what, x, y, o) => G.emit('burst', Object.assign({ what, x, y }, o)), /* make the ball glow red hot, 0..1 */ heat: v => G.emit('heat', { v }), lights: (show, ms = 900, color) => G.emit('lights', { show, ms, color }),
      balls: () => G.live(), save(s) { G.saveT = Math.max(G.saveT, G.t + s); },
      /* more balls, shot out of the lane by themselves */
      serve(n = 1, o = {}) { for (let i = 0; i < n; i++) G.serveQ.push({ auto: o.auto !== false, t: G.t + (o.wait || .2) + i * .75 }); },
      hold(id, s) { const h = get('hole:' + id); if (h.ball) h.until = w.t + s; }, kick(id, o) { w.eject(get('hole:' + id), o); },
      /* take the ball in a hole out of play (for locks). Put one back with spit. Serve a new one in the same breath or the ball is over. */
      swallow(id) { const h = get('hole:' + id); if (h.ball) { const b = h.ball; w.remove(b); } }, spit(id, o) { const h = get('hole:' + id); if (h.ball) w.eject(h); const b = w.add(h.x, h.y); b.st = 2; b.hole = h; h.ball = b; h.until = w.t + (o && o.wait || .05); if (o && o.eject) { w.eject(h, o.eject); } },
      raise(ids) { for (const id of [].concat(ids)) { const p = get('target:' + id); if (p.down) { const c = p.cols[0], hit = w.balls.some(b => b.st === 0 && w.contact(c, b)); if (hit) { G.after(.25, () => this.raise(id)); continue; } p.down = false; c.on = true; p.upT = w.t; } } }, drop(ids) { for (const id of [].concat(ids)) { const p = get('target:' + id); p.down = true; p.cols[0].on = false; } },
      enable(k, on) { const p = get(k); if ('on' in p && !p.cols) p.on = !!on; else for (const c of p.cols || []) c.on = !!on; p.off = !on; },
      extraBall() { G.extra++; G.emit('dmd', { text: 'EXTRA BALL', anim: 'extra', ms: 2200, pri: 8 }); G.emit('sfx', { name: 'extra' }); },
      /* fall into the other level. Only with one ball in play. */
      canTravel: to => !!TABLES[to] && G.live() <= 1 && G.phase === 'play', travel(to) { if (!this.canTravel(to)) return false; for (const b of w.balls.slice()) if (!b.captive) w.remove(b); if (r.rules.leave) r.rules.leave(to); G.timers.length = 0; G.trip = { to, from: r.id }; G.phase = 'travel'; G.nextT = G.t + (G.quiet ? .01 : 2.4); r.song = null; G.emit('travel', { to, from: r.id }); return true; },
    };
  }
}

/* ================================================================== *
 *  BOT: plays by itself. Used by the tests and by the title screen.
 * ================================================================== */
class Bot {
  constructor(game, o = {}) { this.g = game; this.rnd = rng(o.seed || 7); this.skill = o.skill == null ? .85 : o.skill; this.pl = 0; this.f = { L: this.fresh(), R: this.fresh() }; }
  fresh() { return { aim: .4 + .58 * this.rnd(), up: 0, cool: 0, mode: 0 }; } // mode 1: holding the ball still, 2: letting it roll to where we want it
  tick() {
    const g = this.g, t = g.t; if (g.phase !== 'play' || !g.cur) { if (g.keys.L) g.release('L'); if (g.keys.R) g.release('R'); return; }
    if (g.ready) { if (!g.pulling) { g.pull(true); this.pl = t + .15 + this.rnd() * .85; } else if (t > this.pl) g.pull(false); }
    for (const f of g.cur.L.flips) {
      const k = f.side, q = this.f[k]; if (f !== g.cur.L.flips.find(z => z.side === k)) continue;
      const c = Math.cos(f.rest), s = Math.sin(f.rest), m = k === 'L' ? 1 : -1; let best = null, bd = 1e9;
      for (const b of g.cur.world.balls) { if (b.st !== 0 || b.captive) continue; const px = b.x - f.x, py = b.y - f.y, u = (px * c + py * s) / f.len, d = m * (px * s - py * c) - R - f.r0 + 2, v = Math.hypot(b.vx, b.vy); if (u > -1.1 && u < 1.15 && d < 80 && d > -24 && b.y < f.y + 60 && d + v * .001 < bd) { bd = d; best = { b, u, d, v }; } }
      if (q.mode === 1) { // cradled: wait until it settles, then drop the flipper
        if (t > q.up || !best) { g.release(k); q.mode = best ? 2 : 0; q.aim = .35 + .65 * this.rnd(); q.cool = t + .05; } continue; }
      if (g.keys[k]) { if (t > q.up) { g.release(k); q.cool = t + .06; } continue; }
      if (t < q.cool || !best) continue;
      if (q.mode === 0 && best.v < 760 && best.b.vy > 0 && best.u < .3 && best.u > -1 && best.d < 26 && this.rnd() < .02 * this.skill && g.live() === 1) { g.press(k); q.mode = 1; q.up = t + .7 + this.rnd() * .7; continue; }
      if (best.u > q.aim && best.u < 1.12 && best.d < 3 + best.v * .02 && best.b.vy > -200) { q.mode = 0; if (this.rnd() < this.skill) { g.press(k); q.up = t + .07 + this.rnd() * .16; } else q.cool = t + .12; q.aim = .4 + .58 * this.rnd(); }
    }
  }
}

Object.assign(PP, { R, STEP, W, H, DEG, MAT, RANKS, rankOf, rng, spline, Layout, World, Game, Bot, clamp, inPoly });
if (typeof module === 'object' && module.exports) module.exports = PP;
})(typeof globalThis !== 'undefined' ? globalThis : this);
