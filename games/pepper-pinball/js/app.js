/* Pepper Pinball: the cabinet. Screens, hands, the loop, scores.
 * Everything hangs off PP.app. Scripts can drive it without drawing: PP.app.auto = false; PP.app.step(2.5); PP.app.draw(); */
(function () {
'use strict';
const PP = globalThis.PP, $ = id => document.getElementById(id), { clamp, STEP, RANKS, rankOf } = PP, X = PP.dots;
const KEY = 'pepper-pinball-1', cab = $('cab'), TAU = Math.PI * 2;
const comma = n => Math.round(n).toLocaleString('en-US'), mix = (a, b, k) => a + (b - a) * k, { ramp, smooth, out3, back, bounce } = X;
const NICE = { 'BELL PEPPER': 'Bell pepper', 'THAI CHILI': 'Thai chili', 'GHOST PEPPER': 'Ghost pepper', 'CAROLINA REAPER': 'Carolina Reaper', 'PEPPER X': 'Pepper X', 'PURE CAPSAICIN': 'Pure capsaicin' }, nice = s => NICE[s] || s[0] + s.slice(1).toLowerCase(), plain = s => /Reaper| X$|^Thai/.test(nice(s)) ? nice(s) : nice(s).toLowerCase();
const levels = () => { const L = ['l1', 'l2'].filter(id => PP.tables[id]); return L.length ? L : Object.keys(PP.tables).slice(0, 2); }, other = id => levels().find(q => q !== id);

/* ---- what is kept between visits. storage may be missing: then it lasts as long as the page ---- */
const store = {
  d: { best: {}, set: {}, name: 'AAA', seen: false },
  load() { try { const q = JSON.parse(localStorage.getItem(KEY) || 'null'); if (q && typeof q === 'object') { if (q.best && typeof q.best === 'object') for (const k of Object.keys(q.best)) if (Array.isArray(q.best[k])) this.d.best[k] = q.best[k].filter(e => e && typeof e.n === 'string' && isFinite(e.s)).slice(0, 5); if (q.set && typeof q.set === 'object') this.d.set = q.set; if (/^.{3}$/.test(q.name || '')) this.d.name = q.name; this.d.seen = !!q.seen; } } catch (e) { /* first visit, or no storage */ } },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* no storage: fine */ } },
  list(id) { return this.d.best[id] || (this.d.best[id] = []); },
};
const calmPref = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const buzz = (() => { let last = 0; return (p, gap = 55) => { const n = performance.now(); if (n - last < gap) return; last = n; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not here */ } }; })();
const say = s => { $('live').textContent = s; };
const touchy = () => { try { return matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { return true; } };
const muted = new Proxy({}, { get: () => () => {} });

/* ================================================================== *
 *  THE WALL: a dot display as big as the screen. The studio's opening
 *  and the trip between the levels play on it.
 * ================================================================== */
const wall = {
  on: null, t: 0,
  fit(top = 0) { const w = cab.clientWidth, h = cab.clientHeight - top, r = Math.min(window.devicePixelRatio || 1, 3), css = clamp(Math.min(w, h) / 96, 3.6, 7.5), p = Math.max(1, Math.round(css * r)), W = Math.ceil(w * r / p), H = Math.ceil(h * r / p); this.top = top; const cv = $('wall'); cv.style.top = top + 'px'; cv.style.height = 'calc(100% - ' + top + 'px)'; if (!this.d || this.d.w !== W || this.d.h !== H) { this.d = new PP.Dots(W, H); this.l = new PP.Dots(W, H); if (this.panel) this.panel.dots = this.d; else { this.panel = new PP.DotPanel(cv, this.d); this.panel.gap = .1; this.panel.shine = .34; } } this.panel.size(W * p, H * p); cv.style.width = W * p / r + 'px'; cv.style.height = H * p / r + 'px'; this.pitch = p / r; },
  /* show(draw, top, [x, y] where the picture opens from) */
  open(draw, top, at) { this.fit(top); this.on = draw; this.t = 0; const cv = $('wall'); cv.hidden = false; cv.style.transition = 'none'; cv.style.opacity = 1; this.paint(); if (at && !app.set.calm) { const q = `at ${at[0]}px ${at[1] - top}px`; cv.style.clipPath = 'circle(0px ' + q + ')'; void cv.offsetWidth; cv.style.transition = 'clip-path .34s ease-in'; cv.style.clipPath = 'circle(' + Math.hypot(cab.clientWidth, cab.clientHeight) + 'px ' + q + ')'; } else cv.style.clipPath = 'none'; },
  close(at) { const cv = $('wall'); this.on = null; if (at && !app.set.calm) { const q = `at ${at[0]}px ${at[1] - this.top}px`; cv.style.transition = 'none'; cv.style.clipPath = 'circle(' + Math.hypot(cab.clientWidth, cab.clientHeight) + 'px ' + q + ')'; void cv.offsetWidth; cv.style.transition = 'clip-path .3s ease-out'; cv.style.clipPath = 'circle(0px ' + q + ')'; } else { cv.style.transition = 'opacity .22s'; cv.style.opacity = 0; } clearTimeout(this.bye); this.bye = setTimeout(() => { if (!this.on) cv.hidden = true; }, 330); },
  frame(dt, draw) { if (!this.on) return; this.t += dt; if (draw) this.paint(); },
  paint() { this.on(this.d.clear(), this.t, this.l); this.panel.draw(); },
};
/* the studio ident: a pinball drops, turns out to be a seed, and grows */
const IDENT = 3.25;
function ident(d, t, l) {
  const W = d.w, H = d.h, tall = H > W * .95, u = Math.min(W / 97, H / (tall ? 150 : 97)), cx = W / 2, gy = Math.round(tall ? H * .53 : H * .5), R = 5.2 * u, spin = (a, b) => ramp(t, a, b);
  // the drop: three falls, each lower
  const F = [[-.02, .34, H * .62], [.34, .66, 30 * u], [.66, .86, 10 * u]]; let by = gy - R, sq = 0, seed = t > .34; for (const [a, b, h] of F) if (t >= a && t < b) { const k = a < 0 ? .5 + .5 * (t - a) / (b - a) : (t - a) / (b - a); by = gy - R - h * 4 * k * (1 - k); } for (const b of [.34, .66, .86]) if (t >= b - .03 && t < b + .07) sq = 1 - Math.abs(t - b - .02) / .05;
  // ground
  const gl = spin(.3, .55) * W * .44; for (let x = -gl; x <= gl; x++) { d.px(cx + x, gy + 1, .75 * (1 - Math.abs(x) / (gl + 1)) + .1); if ((x | 0) % 3 === 0) d.px(cx + x, gy + 2, .3 * (1 - Math.abs(x) / (gl + 1))); }
  if (t < 1.02) {
    l.clear(); if (!seed) { X.ball(l, cx, by + sq * R * .3, R); d.over(l, 3); for (let i = 1; i < 7; i++) d.circle(cx, by - i * 5 * u, R * (1 - i / 8), .34 * (1 - i / 7), true); l.clear(); X.ball(l, cx, by + sq * R * .3, R); d.over(l, 3); }
    else { const rx = R * (.92 + sq * .4), ry = R * (.74 - sq * .22), a = t < .86 ? t * 11 : 0, sink = spin(.86, 1.02) * ry; for (let y = -R * 2; y <= R * 2; y++) for (let x = -R * 2; x <= R * 2; x++) { const X1 = x * Math.cos(a) + y * Math.sin(a), Y1 = -x * Math.sin(a) + y * Math.cos(a), e = Math.hypot(X1 / (rx * (1 + Y1 / R * .2)), Y1 / ry); if (e < 1 && by + y + sink < gy + 1) l.px(cx + x, by + y + sink + (R - ry) * .6, e > .8 ? .5 : X1 + Y1 < -R * .3 ? 1 : .82); } d.over(l, 0); }
    if (t > .34 && t < .6) { const k = spin(.34, .6); for (let i = 0; i < 14; i++) { const a = Math.PI + (i + .5) / 14 * Math.PI, r = (8 + k * 30) * u; d.line(cx + Math.cos(a) * r, gy + Math.sin(a) * r * .8, cx + Math.cos(a) * (r + 5 * u * (1 - k)), gy + Math.sin(a) * (r + 5 * u * (1 - k)) * .8, 1 - k); } }
  }
  // up it comes: leaves first, then BOING
  if (t > .9) {
    const lv = back(spin(.9, 1.12)), g = t < 1.14 ? 0 : 1 - Math.exp(-(t - 1.14) * 7.5) * Math.cos((t - 1.14) * 21), w = t < 1.14 ? 0 : Math.exp(-(t - 1.14) * 3.6) * Math.sin((t - 1.14) * 19), len = (tall ? 58 : 34) * u * g, rad = (tall ? 15.5 : 10) * u * g * (1 - w * .22), top = gy - len * .985 - rad * .52, lean = w * .24, px = y => cx + lean * (gy - y) + Math.sin((gy - y) / Math.max(1, len) * 2.2) * 3 * u * g;
    l.clear(); if (g > .03) { const n = Math.ceil(len * 1.2); for (const [k, v, ox, oy] of [[1, .3, 0, 0], [.86, .56, -.1, -.03], [.62, .78, -.2, -.05]]) for (let i = 0; i <= n; i++) { const q = i / n, r = rad * k * (q < .16 ? Math.sqrt(1 - ((.16 - q) / .16) ** 2 * .7) : mix(1, .3, Math.pow((q - .16) / .84, 2))); l.oval(px(top + q * len) + rad * ox, top + q * len + rad * .3 + rad * oy, r, r * .8, v, true); } for (let i = Math.floor(n * .13); i < n * .66; i++) { const y = top + i / n * len + rad * .3; l.oval(px(y) - rad * .5, y, Math.max(.6, 1.1 * u), 1, 1, true); } for (let i = 0; i < 5; i++) { const y = top + (.3 + i * .09) * len; l.line(px(y) + rad * .1, y + i, px(y) + rad * .5, y + i - 1, .36); } } d.over(l, 1);
    const sy = Math.min(gy - 2 * u, top + rad * .12), sx = px(sy), L = 11 * u * lv; l.clear(); for (const s of [-1, 1]) for (let i = 0; i <= 14; i++) { const k = i / 14, a = -.35 - k * .5 + w * .8 * s, x = sx + s * (Math.cos(a) * L * k * 1.5), y = sy + Math.sin(a) * L * k - Math.sin(k * 3.14) * 2.4 * u; l.oval(x, y, Math.max(.8, 3.4 * u * Math.sin(Math.min(1, k * 1.15 + .1) * 3) * lv), Math.max(.7, 2 * u * Math.sin(Math.min(1, k * 1.1 + .1) * 3) * lv), .95, true); } if (g > .1) for (let i = -2; i <= 2; i++) l.bar(sx, sy, sx + i * rad * .36, sy + rad * (.5 - Math.abs(i) * .05), 1.3 * u, .86); l.bar(sx, sy, sx + 1.4 * u + w * 6 * u, sy - 9 * u * lv, 1.5 * u, 1); l.bar(sx + 1.4 * u + w * 6 * u, sy - 9 * u * lv, sx + 5 * u + w * 7 * u, sy - 11.4 * u * lv, 1.4 * u, 1); d.over(l, 1);
  }
  // the name falls in, one letter at a time
  const lines = tall ? [['JALAPEÑO', 0], ['SEED', 8]] : [['JALAPEÑO SEED', 0]], fit = Math.floor(Math.min(tall ? 17 * u : 15 * u, 60)), size = lines.reduce((r, q) => { while (r > 8 && d.width(q[0], r) > W * .94) r--; return r; }, fit); let y = gy + Math.round((tall ? 9 : 5) * u);
  l.clear(); for (const [s, o] of lines) { l.text(s, cx, y, { size, align: 'c', v2: .72, dy: i => { const k = spin(1.42 + (i + o) * .052, 1.80 + (i + o) * .052); return Math.round(-(y + size + 6) * (1 - bounce(k))); } }); y += size + Math.round((tall ? 7 : 5) * u); }
  const small = PP.dots.rowsOf('m') * 2 < 11 * u ? 11 : 'm', pw = spin(2.3, 2.5), P = 'PRODUCTIONS'; l.text(P, cx, y, { size: small, align: 'c', v: .8, n: Math.floor(pw * P.length + .01), bold: small === 'm' }); y += (small === 'm' ? 7 : 11) + Math.round((tall ? 5 : 4) * u);
  if (t > 2.56) { const k = spin(2.56, 2.7), q = 'PRESENTS'; l.text(q, cx, y, { size: 'm', align: 'c', v: 1, dx: i => Math.round((i - 3.5) * (1 - out3(k)) * 9) }); }
  d.over(l, 0);
  if (t > 2.56 && t < 2.95) { const k = spin(2.56, 2.95); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = (18 + k * 90) * u; X.star(d, cx + Math.cos(a) * r, gy - 22 * u + Math.sin(a) * r, 1, 1 - k); } }
  if (t > IDENT - .25) d.fade(1 - spin(IDENT - .25, IDENT));
}
/* down: the ball falls through a throat, helped along. up: it leaves the way it came, faster. */
const trip = up => (d, t, l) => {
  const W = d.w, H = d.h, cx = W / 2, u = W / 97, k = clamp(t / 2.4, 0, 1), dir = up ? -1 : 1, run = up ? -(60 * t + 190 * Math.max(0, t - .7) ** 1.35) : 40 * t + 62 * t * t * .5, by = up ? mix(H * 1.15, H * .4, out3(ramp(t, .35, 1.1))) - ramp(k, .84, 1) ** 2 * H * .8 : mix(-14 * u, H * .46, out3(ramp(k, 0, .3))) + Math.sin(t * 5) * 3 * u + ramp(k, .86, 1) ** 2 * H * .8, gul = up ? 1 : Math.sin(t * 7.6) * .5 + .5, R = 9 * u;
  const pinchY = by - dir * (22 + 6 * gul) * u, sway = Y => Math.sin(Y * .035 / u) * 7 * u; l.clear();
  for (let y = 0; y < H; y++) { const Y = y + run, s = cx + sway(Y) * .7, p = Math.exp(-(((y - pinchY) / (11 * u)) ** 2)) * ramp(t, .15, .5), g = Math.exp(-(((y - by) / (13 * u)) ** 2)), rib = Math.sin(Y * .42 / u), base = W * .27 + rib * 1.6 * u; for (let x = 0; x < W; x++) { const side = x < s ? -1 : 1, n = X.noise(Y * .06 / u, side * 7 + 20) * 7 * u, h = base + n + g * 4 * u - p * W * .2, a = Math.abs(x - s) - h; if (a > 0) l.b[y * W + x] = a < 1.5 ? 1 : clamp(.62 - a * .011 / u, .16, .62) * (.62 + .38 * Math.sin(Y * .42 / u + a * .09 / u)); } }
  if (!up && run < 90 * u) { // teeth and the dangly thing, on the way past
    const y0 = -run; l.bar(cx + Math.sin(t * 13) * 2 * u, y0 + 10 * u, cx + Math.sin(t * 13) * 9 * u, y0 + 30 * u, 3.4 * u, .9); l.circle(cx + Math.sin(t * 13) * 10 * u, y0 + 33 * u, 5 * u, .95, true); }
  d.over(l, 2); if (!up && run < 90 * u) { l.clear(); for (let i = -3; i < 4; i++) { const x = cx + i * 9.4 * u; l.rect(x - 4 * u, -run - 9 * u, 8 * u, 15 * u - Math.abs(i) * 1.6 * u, i % 2 ? .85 : 1); } d.over(l, 3); } l.clear(); const n = up ? 44 : 15; for (let i = 0; i < n; i++) { const sp = up ? 60 + X.hash(i) * 120 : -70 - X.hash(i) * 70, y = up ? H + 14 - ((t * sp * 1.4 + X.hash(i + 3) * H * 1.3) % (H * 1.35)) : ((-t * sp + X.hash(i + 3) * H * 1.3) % (H * 1.3)) - 8, x = cx + sway(y + run) * .7 + (X.hash(i + 9) - .5) * W * .44, r = (1 + X.hash(i + 5) * 4) * u; if (up && y < by - 6 * u) continue; if (up) { l.circle(x, y, r, .75); l.px(x - r * .4, y - r * .4, 1); } else l.oval(x, y, r * .7, r * 1.1, .7, true); } d.over(l, up ? 1 : 0);
  l.clear(); X.pal(l, cx + sway(by + run) * .7, by, R, { mouth: 'o', look: Math.round(Math.sin(t * 9) * u) }); d.over(l, 3);
  const T = up ? 'BUUURP' : 'GULP', a = up ? .95 : .72, q = ramp(t, a, a + .22); if (q > 0) { let z = Math.round(30 * u); while (z > 9 && d.width(T, z) > W * .94) z--; const o = { size: z, align: 'c', v2: .75, dy: i => Math.round((1 - back(q)) * 40 * u + Math.sin(t * 12 - i * .9) * 2.4 * u) }, y = H * (up ? .66 : .72); d.text(T, cx, y, Object.assign({ cut: true }, o)); l.clear(); l.text(T, cx, y, o); d.over(l, 0); }
  if (k < .04) d.fade(k / .04);
};

/* ================================================================== *
 *  THE APP
 * ================================================================== */
const app = PP.app = {
  screen: 'start', game: null, view: null, dmd: null, sound: muted, set: { sound: true, music: true, calm: false }, auto: true, t: 0, frames: 0, first: 'l1', trip: null, wall, store,

  async boot(ui) {
    store.load(); const q = store.d.set; this.set = { sound: q.sound !== false, music: q.music !== false, calm: q.calm == null ? calmPref() : !!q.calm };
    const hot = window.claude && window.claude.hot; const go = async was => {
      this.dmd = new PP.DMD($('dots')); if (PP.Sound) this.sound = new PP.Sound(); this.makeView(ui); if (!this.view) return; if (!levels().length) throw Object.assign(new Error('no tables'), { plain: 'The tables did not load. Check the connection, then try again.' });
      was = was && typeof was === 'object' ? was : {}; if (was.settings) this.set = Object.assign(this.set, was.settings); this.applySettings(); this.cards(); this.first = PP.tables[was.level] ? was.level : levels()[0]; this.layout();
      // both tables are built now, behind the line, so nothing stalls later. A slow phone gets the second one at a quiet moment instead.
      const beat = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))), W = { l1: 'Heating the kitchen', l2: 'Opening wide' }, two = other(this.first), t0 = performance.now(); ui.step(.78, W[this.first] || 'Building the table', 1100); await beat(); this.demo(this.first); this.view.setTable(PP.tables[this.first], this.attract.cur); this.view.frame(0, this.attract); const took = performance.now() - t0;
      if (two && was.screen !== 'play' && took < 2600) { ui.step(.98, W[two] || 'Building the table', took); await beat(); this.prepare(); } ui.step(1, '', 120); this.bind(); ui.done(); this.loop(); if (was.screen === 'play' && PP.tables[was.level]) this.pickUp(was); else if (was.screen === 'title') this.title(); else this.show('start');
      if (hot && hot.snapshot) try { hot.snapshot(() => this.state()); } catch (e) { /* fine without */ }
    };
    if (hot && hot.ready) await new Promise((ok, no) => { // the page host hands back what was going on. If it never answers, start anyway
      let on = false; const once = was => { if (on) return; on = true; go(was).then(ok, no); }; try { const r = hot.ready(once); if (r && r.catch) r.catch(() => once({})); } catch (e) { once({}); } setTimeout(() => once(hot.data || {}), 2500);
    }); else await go(hot && hot.data || {});
  },
  makeView(ui) {
    try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw 0; this.view = new PP.View($('field'), { calm: this.set.calm, dpr: 2 }); } catch (e) { console.error(e); this.view = null; (ui || window.PPboot).fail('This game draws with WebGL, and this browser has it switched off or does not have it. Try another browser, or turn on graphics acceleration in its settings.', 'No 3D graphics here'); return; }
    const cv = $('field'); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; if (this.screen === 'play') this.pause('The graphics stopped for a moment. The game is waiting for you.'); }); cv.addEventListener('webglcontextrestored', () => this.rebuild());
  },
  /* the graphics chip forgot everything: build it again */
  rebuild() { const old = $('field'), cv = old.cloneNode(false), id = this.now(); try { this.view.gl.dispose(); } catch (e) { /* already gone */ } old.replaceWith(cv); this.view = null; this.makeView(); if (!this.view) return; this.lost = false; this.layout(); const g = this.game || this.attract; this.view.setTable(PP.tables[id], g.run(id)); this.view.frame(0, g); },
  /* the table that is on the screen */
  now() { const g = this.game || this.attract; return g && g.cur ? g.cur.id : this.first; },
  state() { const g = this.game, live = g && g.phase !== 'over' && g.cur; return { v: 1, screen: live ? 'play' : this.screen === 'start' || this.screen === 'intro' ? 'start' : 'title', level: live ? g.cur.id : this.first, start: live ? g.startId : null, score: live ? g.score : 0, ball: live ? g.ball : 1, extra: live ? g.extra : 0, settings: Object.assign({}, this.set) }; },
  pickUp(was) { this.game = new PP.Game(); this.game.start(was.level, { score: +was.score || 0, ball: +was.ball || 1, extra: +was.extra || 0 }); if (PP.tables[was.start]) this.game.startId = was.start; this.view.setTable(PP.tables[was.level], this.game.cur); this.dmd.reset(); this.tint(was.level); this.screen = 'play'; this.pause('The game was updated while you played. Your score and ball are still here.'); },

  /* ---- where everything goes ---- */
  layout() {
    const w = cab.clientWidth || innerWidth, h = cab.clientHeight || innerHeight, r = Math.min(window.devicePixelRatio || 1, 3), wide = w > h * 1.15; if (!w || !h) return; cab.classList.toggle('wide', wide); cab.classList.toggle('tall', !wide); let col = 0, room = w;
    if (wide) { col = Math.round(Math.min(w - h * .66, w * .53)); room = col - 14; } const p = Math.max(1, Math.floor(Math.min(room / 128, wide ? h * .3 / 32 : h * .165 / 32, 7) * r)), dw = 128 * p / r, dh = 32 * p / r, bar = Math.round(dh + (wide ? 14 : 8)); const cv = $('dots'); this.dmd.size(128 * p, 32 * p); cv.style.width = dw + 'px'; cv.style.height = dh + 'px'; cv.style.marginLeft = (Math.round(((wide ? col : w) - dw) / 2 * r) / r - ((wide ? col : w) - dw) / 2) + 'px';
    cab.style.setProperty('--dh', bar + 'px'); cab.style.setProperty('--col', col + 'px'); this.size = { w, h, wide, bar, col }; if (this.view) this.view.resize(w, h, { top: wide ? 12 : bar - 6, left: wide ? col : 0, right: 0, bottom: 0 }); if (wall.on) { const q = wall.top ? (wide ? 0 : bar) : 0; wall.fit(q); if (!this.auto) wall.paint(); }
  },
  show(s) { if (this.screen !== s) this.screen = s; cab.dataset.screen = s; for (const [id, on] of [['start', s === 'start'], ['title', s === 'title'], ['paused', s === 'paused'], ['how', s === 'how'], ['over', s === 'over']]) $(id).hidden = !on; $('pause').hidden = s !== 'play'; if (s !== 'play') $('hint').hidden = true; },
  tint(id) { const p = (PP.tables[id] || {}).palette || {}; this.dmd.color(/^#[0-9a-f]{6}$/i.test(p.dmd || '') ? p.dmd : '#ff8a1f'); },

  /* ---- screens ---- */
  intro() { clearTimeout(this.quiet); this.skip = false; this.show('intro'); wall.open(ident, 0); this.sound.ident(); },
  title() {
    this.game = null; this.over = null; this.trip = null; if (wall.on) wall.close(); this.release(); if (!this.attract || !this.view.stage || this.view.stage.def.id !== this.attract.cur.id) { this.demo(this.first); this.view.setTable(PP.tables[this.first], this.attract.cur); } this.tint(this.first); this.cards(); this.dmd.reset(); this.dmd.attractList = this.attractions(); this.dmd.t = 0; this.show('title'); this.sound.play('title'); clearTimeout(this.quiet); this.quiet = setTimeout(() => this.prepare(), 1500);
  },
  /* the table plays itself behind the title */
  demo(id) { this.attract = new PP.Game({ seed: (Math.random() * 1e9) | 0 }); this.attract.start(id); this.bot = new PP.Bot(this.attract, { seed: (Math.random() * 1e6) | 0, skill: .92 }); this.acc = 0; },
  /* build the other table while nobody is looking, so nothing stalls later */
  prepare() { const id = other(this.now()), g = this.game || this.attract; if (!id || !this.view || this.view.stages[id] || this.lost) return false; const v = this.view, s = v.stage; try { v.prepare(PP.tables[id], g.run(id)); const n = v.stages[id]; if (n && s) { v.gl.render(n.scene, v.cam); v.gl.render(s.scene, v.cam); } } catch (e) { console.error(e); } this.skipT = 3; return true; },
  play(id) {
    this.sound.unlock(); clearTimeout(this.quiet); this.attract = null; this.first = id; const g = this.game = new PP.Game(); g.start(id); this.dmd.reset(); this.dmd.lastBall = null; this.tint(id); this.view.setTable(PP.tables[id], g.cur); this.view.hot = 0; this.over = null; this.stuck = 0; this.slow = { t: 0, n: 0, bad: 0, last: 0, stop: false }; if (this.view.dprMax < 2) { this.view.dprMax = 2; this.layout(); } this.show('play'); this.release(); this.sound.fromTop(); this.sound.play(id); this.songT = 0; $('pause').blur(); if (!store.d.seen) { $('hint').hidden = false; $('hint').classList.remove('off'); if (!touchy()) { const [a, b] = document.querySelectorAll('.half span'); a.textContent = 'Left flipper: Z'; b.textContent = 'Right flipper: /'; $('hint-say').innerHTML = '<strong>Hold Space</strong> to pull the plunger.<br>Let go to shoot.'; } this.hintT = 25; } say(PP.tables[id].name + '. Ball 1.');
  },
  pause(why) { if (this.screen !== 'play') return; this.release(); this.show('paused'); const w = $('paused-why'); w.hidden = !why; w.textContent = why || ''; this.sound.hush(true); this.dmd.hold = { t: 0, draw: (d, t) => { X.guy(d, 18, 31, { face: 'flat', arms: [2.4, .7], t }); if (t % 1.2 < .85) d.text('PAUSED', 80, 9, { size: 14, align: 'c', v2: .7 }); } }; if (this.dmd.cur && this.dmd.cur.pri < 9) this.dmd.cur = null; this.focus('[data-do=resume]', 'paused'); },
  resume() { if (this.screen !== 'paused') return; if (this.lost) return; this.sound.unlock(); this.sound.hush(false); this.dmd.hold = null; this.skipT = 1; this.show('play'); this.sound.play(this.sound.song || this.game.cur.song || this.game.cur.id); document.activeElement && document.activeElement.blur(); },
  how(from) { this.back = from || this.screen; $('how-body').innerHTML = ''; $('how-body').append(...this.lessons()); this.show('how'); $('how-body').scrollTop = 0; this.focus('[data-do=back]', 'how'); },
  leave() { const b = this.back || 'title'; this.show(b); this.focus(b === 'paused' ? '[data-do=how]' : '.tool', b); },
  focus(sel, id) { const e = $(id).querySelector(sel); if (e) try { e.focus({ preventScroll: true }); } catch (x) { /* fine */ } },

  /* ---- between the levels ---- */
  travel(e) { this.release(); const p = this.view.toScreen(...this.where()); this.trip = { to: e.to, t: 0, set: false }; wall.open(trip(e.to === 'l1'), this.size.wide ? 0 : this.size.bar, p); buzz([30, 60, 90]); say(e.to === 'l1' ? 'Back up to ' + PP.tables.l1.name : 'Down the hatch'); },
  where() { const h = this.game.cur.L.holes.filter(q => q.hitT != null).sort((a, b) => b.hitT - a.hitT)[0]; return h ? [h.x, h.y] : [240, 420]; },
  switch() { const q = this.trip; if (!q || q.set) return; q.set = true; const id = q.to; this.view.setTable(PP.tables[id], this.game.run(id)); this.view.hot = 0; this.view.frame(0, this.game, false); this.tint(id); this.skipT = 1; },
  arrived() { this.switch(); const a = this.game.cur.def.arrive || {}; wall.close(this.view.toScreen(a.x == null ? 240 : a.x, a.y == null ? 400 : a.y)); this.trip = null; this.songT = 0; say(this.game.cur.def.name); },

  /* ---- the end ---- */
  finish(e) {
    const id = e.start, list = store.list(id), s = Math.round(e.score); this.release(); this.over = { s, id, rank: rankOf(s), i: -1 }; const at = list.findIndex(q => s > q.s), pos = at < 0 ? list.length : at;
    if (s > 0 && pos < 5) { const row = { n: store.d.name, s, r: rankOf(s) }; list.splice(pos, 0, row); list.length = Math.min(5, list.length); store.save(); this.over.row = row; this.over.pos = pos; this.over.i = 0; this.over.L = Array.from(store.d.name); }
    this.result(); this.show('over'); this.sound.play('over'); this.dmd.reset(); this.dmdOver(); say('Game over. ' + comma(s) + ' Scoville heat units. ' + nice(RANKS[this.over.rank][1]) + '.'); this.focus(this.over.i >= 0 ? '[data-do=ini-ok]' : '[data-do=again]', 'over'); buzz([60, 80, 60, 80, 140]); this.guard = this.t + .7;
  },
  result() {
    const o = this.over, r = o.rank, L = $('ladder'), up = RANKS[r + 1], n = RANKS.length, name = plain(RANKS[r][1]); $('over-score').textContent = comma(o.s); $('over-verdict').textContent = r === n - 1 ? 'That is pure capsaicin. Seek help.' : r ? 'As hot as a ' + name + '.' : 'Mild. A bell pepper would not notice.';
    L.innerHTML = ''; const m = document.createElement('i'); m.className = 'mercury'; m.style.height = '0'; RANKS.forEach(([v, s], i) => { const li = document.createElement('li'); li.textContent = nice(s); li.title = comma(v) + ' Scoville'; if (i < r) li.className = 'had'; else if (i === r) { li.className = 'now'; li.setAttribute('aria-current', 'true'); } else if (i === r + 1) li.className = 'goal'; L.append(li); }); L.append(m);
    const part = up ? clamp((o.s - RANKS[r][0]) / (up[0] - RANKS[r][0]), 0, 1) : 1, grow = () => { m.style.height = 'calc(' + ((r + .5 + part * .9) / n * 100).toFixed(1) + '% - 7px)'; }; requestAnimationFrame(() => requestAnimationFrame(grow)); setTimeout(grow, 60);
    $('next').innerHTML = ''; const b = document.createElement('b'); if (up) { b.textContent = comma(up[0] - o.s); $('next').append(b, 'more makes it ' + (r === n - 2 ? '' : 'a ') + plain(up[1]) + '.'); } else { b.textContent = 'Nothing'; $('next').append(b, 'is hotter than this.'); } $('five-h').textContent = PP.tables[o.id].name; this.five();
  },
  five() {
    const o = this.over, list = store.list(o.id), F = $('five'); F.innerHTML = ''; for (let i = 0; i < 5; i++) { const q = list[i], li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'), c = document.createElement('span'); a.className = 'i'; b.className = 'n'; c.className = 's'; a.textContent = i + 1; if (q) { if (q === o.row) { li.className = 'me'; (o.i >= 0 ? o.L : Array.from(q.n)).forEach((ch, k) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? '_' : ch; if (k === o.i) s.className = 'cur'; b.append(s); }); } else b.textContent = q.n; c.textContent = comma(q.s); } else { li.className = 'empty'; b.textContent = '- - -'; } li.append(a, b, c); F.append(li); }
    const ask = o.i >= 0; $('initials').hidden = !ask; $('over-go').hidden = ask; $('next').hidden = ask && this.size.h < 640 && !this.size.wide; if (ask) $('initials').querySelector('[data-do=ini-ok]').textContent = o.i < 2 ? 'Lock it' : 'Sign it';
  },
  AZ: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789! ',
  letter(d) { const o = this.over; if (!o || o.i < 0) return; const A = Array.from(this.AZ), k = A.indexOf(o.L[o.i]); o.L[o.i] = A[((k < 0 ? 0 : k) + d + A.length) % A.length]; this.sound.sfx('spin', { v: 600 }); buzz(5, 20); this.five(); },
  lock() { const o = this.over; if (!o || o.i < 0) return; this.sound.sfx(o.i < 2 ? 'award' : 'fanfare'); buzz(20); if (++o.i > 2) { o.i = -1; o.row.n = o.L.join(''); if (!o.row.n.trim()) o.row.n = 'AAA'; store.d.name = o.row.n; store.save(); this.five(); this.focus('[data-do=again]', 'over'); this.guard = this.t + .35; say('Saved as ' + o.row.n + ', number ' + (o.pos + 1) + '.'); } else this.five(); },
  dmdOver() {
    const o = this.over, name = RANKS[o.rank][1]; this.dmd.hold = { t: 0, draw: (d, t) => {
      if (o.i >= 0) { const L = o.L; d.text(t % 6 < 3 ? 'YOU MADE THE LIST' : 'SIGN HERE', 64, 0, { size: 's', align: 'c', v: .85 }); for (let i = 0; i < 3; i++) { const x = 40 + i * 24, on = i === o.i; if (!on || t % .5 < .34) d.text(L[i] === ' ' ? '_' : L[i], x, 8, { size: 16, align: 'c', v2: on ? .8 : .5, v: on ? 1 : .7 }); d.rect(x - 9, 29, 18, 2, on ? 1 : .25); } if (!o.i || t % .8 < .5) { X.star(d, 14, 17, 2, .8); X.star(d, 114, 17, 2, .8); } return; }
      const p = t % 11; if (p < 3) { const s = 'GAME OVER'; d.text(s, 64, 8, { size: d.fit(s, 124, 18), align: 'c', v2: .65, n: Math.floor(p * 12) }); } else if (p < 6) { d.text(comma(o.s), 64, 3, { size: d.fit(comma(o.s), 124, 19), align: 'c', v2: .65 }); d.text('SCOVILLE HEAT UNITS', 64, 25, { size: 's', align: 'c', v: .8 }); } else { X.portrait(d, o.rank, 18, 17, t); const W = name.split(' '); if (W.length > 1) { d.text(W[0], 82, 3, { size: d.fit(W[0], 88, 12), align: 'c', v2: .7 }); d.text(W.slice(1).join(' '), 82, 18, { size: d.fit(W.slice(1).join(' '), 88, 12), align: 'c', v2: .7 }); } else d.text(name, 82, 9, { size: d.fit(name, 90, 15), align: 'c', v2: .7 }); } } };
  },

  /* ---- words ---- */
  cards() {
    const C = $('cards'); C.innerHTML = ''; for (const id of levels()) { const T = PP.tables[id], b = document.createElement('button'), best = (store.d.best[id] || [])[0]; b.className = 'card'; b.dataset.level = id; b.innerHTML = '<svg aria-hidden="true"><use href="#' + (id === 'l2' ? 'i-mouth' : 'i-pot') + '"/></svg><span class="name"></span><span class="tag"></span><span class="best"></span>'; b.querySelector('.name').textContent = T.name; b.querySelector('.tag').textContent = T.tagline || ''; b.querySelector('.best').textContent = best ? 'Best ' + comma(best.s) + ' by ' + best.n : 'No score yet'; C.append(b); }
  },
  lessons() {
    const el = (t, s, c) => { const e = document.createElement(t); if (s) e.textContent = s; if (c) e.className = c; return e; }, touch = touchy(), list = L => { const u = el('ul'); for (const s of L) u.append(el('li', s)); return u; }, keys = () => { const g = el('div', '', 'keys'); for (const [a, b] of [['Left flipper', 'Z, A or Left'], ['Right flipper', '/, L, M or Right'], ['Plunger', 'hold Space or Down'], ['Nudge', 'Q, Up, P'], ['Pause', 'Escape']]) g.append(el('b', a), el('span', b)); return g; }, out = [el('h3', 'Your hands')];
    if (touch) out.push(list(['Left half of the screen is the left flipper, right half is the right one.', 'Ball waiting? Hold anywhere to pull the plunger, let go to shoot.', 'Flick up or sideways to nudge the table. Too much and it tilts.'])); else out.push(keys());
    for (const id of levels()) { const T = PP.tables[id]; out.push(el('h3', T.name), list(T.help && T.help.length ? T.help : [T.tagline || 'Hit everything.'])); }
    out.push(el('h3', 'Score'), list(['Points are Scoville heat units. Your rank is the pepper your score matches, from bell pepper up to pure capsaicin at 16,000,000.', 'You get three balls. GO GO GO means the ball was saved and comes straight back.'])); if (touch) out.push(el('h3', 'On a keyboard'), keys()); return out;
  },
  /* what the display does while it waits for a coin */
  attractions() {
    const L = [], T = id => PP.tables[id].name.toUpperCase(), J = [['WASH YOUR HANDS', 'BEFORE AND AFTER'], ['DO NOT RUB', 'YOUR EYES'], ['MILK IS', 'IN THE FRIDGE'], ['WATER', 'DOES NOT HELP'], ['NO PEPPERS', 'WERE CONSULTED']]; let j = Math.floor(Math.random() * J.length); const joke = f => { const q = J[j++ % J.length]; return { ms: 2900, draw: (d, t) => { X.guy(d, 16, 31, { face: f, arms: [2.4, t % .6 < .3 ? -.7 : -1.1], t }); X.say(d, { text: q[0], sub: q[1] }, { x0: 32, x1: 127, max: 13, cut: false }); } }; };
    L.push({ ms: 3600, draw: (d, t) => { const a = out3(ramp(t, 0, .5)), b = out3(ramp(t, .25, .75)); d.text('PEPPER', 64 - (1 - a) * 130, 1, { size: 14, align: 'c', v2: .7 }); d.text('PINBALL', 64 + (1 - b) * 130, 17, { size: 14, align: 'c', v2: .7 }); const x = ramp(t, .9, 2.1) * 170 - 20; if (x < 145) X.ball(d, x, 16, 6); } }, { ms: 2200, anim: 'pepper', text: 'PICK', sub: 'A TABLE' });
    for (const id of levels()) { const b = (store.d.best[id] || []).slice(0, 3); if (b.length) L.push({ ms: 3200, draw: (d, t) => { d.text(T(id), 64, 0, { size: 'm', align: 'c', v: .8 }); const k = Math.floor(t / 1.07) % b.length, q = b[k]; d.text((k + 1) + ' ' + q.n, 2, 13, { size: 13, v2: .7 }); const s = comma(q.s); d.text(s, 126, 13, { size: d.fit(s, 66, 13), align: 'r', v2: .7 }); } }); L.push(joke(id === 'l1' ? 'cool' : 'joy')); }
    L.push({ ms: 5200, draw: (d, t) => { const r = 1 + Math.floor(t / .52) % (RANKS.length - 1); X.portrait(d, r, 18, 17, t); d.text(nice(RANKS[r][1]).toUpperCase(), 82, 6, { size: d.fit(RANKS[r][1], 90, 12), align: 'c', v2: .7 }); d.text(comma(RANKS[r][0]), 82, 23, { size: 'm', align: 'c', v: .85 }); } }, joke('shock')); return L;
  },

  /* ---- settings ---- */
  applySettings() { const s = this.set; store.d.set = Object.assign({}, s); if (this.view) this.view.calm = s.calm; PP.Dots.calm = s.calm; this.sound.levels(s.sound, s.music); for (const b of document.querySelectorAll('[data-set]')) { const k = b.dataset.set, on = k === 'calm' ? !s.calm : !!s[k]; b.setAttribute('aria-pressed', on); b.lastElementChild.textContent = { calm: 'Shakes ', sound: 'Sound ', music: 'Music ' }[k] + (on ? 'on' : 'off'); b.setAttribute('aria-label', { calm: 'Screen shakes, flashes and extra sparks', sound: 'Sound effects', music: 'Music' }[k]); } }, // shakes off is what the code calls calm
  toggle(k) { this.set[k] = !this.set[k]; this.applySettings(); store.save(); if (k !== 'calm') this.sound.unlock(); if (this.set.sound) this.sound.sfx('roll', { v: 400 }); },

  /* ================================================================== *
   *  HANDS
   * ================================================================== */
  fingers: new Map(), held: { L: new Set(), R: new Set(), pull: new Set() }, puller: null,
  half(x) { return x < (cab.clientWidth || innerWidth) / 2 ? 'L' : 'R'; },
  /* the flippers follow every finger and key at once */
  sync() { const g = this.game; if (!g || this.screen !== 'play') return; let L = this.held.L.size > 0, R = this.held.R.size > 0; for (const p of this.fingers.values()) p.side === 'L' ? L = true : R = true; this.flip('L', L); this.flip('R', R); },
  flip(k, on) { const g = this.game; if (g.keys[k] === on) return; const loud = g.phase === 'play' && !g.tilted; if (on) { g.press(k); if (loud) { this.sound.flip(k, true); buzz(6, 30); } } else { g.release(k); if (loud) this.sound.flip(k, false); } },
  release() { this.fingers.clear(); this.held.L.clear(); this.held.R.clear(); this.held.pull.clear(); this.puller = null; const g = this.game; if (g) { if (g.pulling) { g.pulling = false; const p = g.cur && g.cur.L.map['plunger:main']; if (p) p.pull = 0; } if (g.keys.L) g.release('L'); if (g.keys.R) g.release('R'); } },
  pullStart(who) { const g = this.game; if (g && g.ready && !g.pulling && this.puller == null) { g.pull(true); if (g.pulling) { this.puller = who; this.sound.pull(true); $('hint').classList.add('off'); } } },
  pullEnd(who) { const g = this.game; if (this.puller === who) { this.puller = null; if (g && g.pulling) { g.pull(false); this.sound.pull(false); if (!store.d.seen) { store.d.seen = true; store.save(); } $('hint').hidden = true; } } },
  nudge(x, y) { const g = this.game; if (!g || this.screen !== 'play' || g.phase !== 'play' || g.tilted || g.ready) return; g.nudge(x, y); buzz(25); },
  down(e) { if (e.target.closest && e.target.closest('button, .pad')) return; if (this.screen === 'intro') { /* a double tap on Start is not a wish to skip */ if (wall.t > .5) this.skip = true; return; } if (this.screen === 'over') { this.tapOver(e); return; } if (this.screen !== 'play' || (e.pointerType === 'mouse' && e.button > 0)) return; if (e.cancelable) e.preventDefault(); const p = { id: e.pointerId, side: this.half(e.clientX), x: e.clientX, y: e.clientY, h: [[e.clientX, e.clientY, e.timeStamp]] }; this.fingers.set(e.pointerId, p); this.sync(); this.pullStart('p' + e.pointerId); },
  move(e) {
    const p = this.fingers.get(e.pointerId); if (!p) return; const x = e.clientX, y = e.clientY, t = e.timeStamp, H = p.h; H.push([x, y, t]); while (H.length > 1 && t - H[0][2] > 105) H.shift(); const dx = x - H[0][0], dy = y - H[0][1], d = Math.hypot(dx, dy);
    if (!p.flick && d > 54 && dy < 26 && this.puller == null) { p.flick = true; this.nudge(dx / d, Math.min(0, dy / d)); return; }
    if (!p.flick) { const m = (cab.clientWidth || innerWidth) / 2, s = x < m - 12 ? 'L' : x > m + 12 ? 'R' : p.side; if (s !== p.side) { p.side = s; this.sync(); } }
  },
  up(e) { this.sound.wake(); const p = this.fingers.get(e.pointerId); if (!p) return; this.fingers.delete(e.pointerId); this.sync(); this.pullEnd('p' + e.pointerId); },
  cancel(e) { const p = this.fingers.get(e.pointerId); if (!p) return; this.fingers.delete(e.pointerId); this.sync(); if (this.puller === 'p' + e.pointerId) { this.puller = null; const g = this.game; if (g && g.pulling) { g.pulling = false; const q = g.cur.L.map['plunger:main']; if (q) q.pull = 0; this.sound.pull(false); } } },
  tapOver(e) { if (this.over && this.over.i >= 0 && this.t > this.guard) this.letter(this.half(e.clientX) === 'L' ? -1 : 1); },
  KEYS: { z: 'L', a: 'L', arrowleft: 'L', '/': 'R', l: 'R', m: 'R', arrowright: 'R', ' ': 'pull', arrowdown: 'pull', arrowup: 'up', q: 'left', p: 'right' },
  key(e, on) {
    const k = (e.key || '').toLowerCase(), w = this.KEYS[k] || (e.code === 'Slash' ? 'R' : e.code === 'Space' ? 'pull' : null), s = this.screen; if (on) this.sound.wake(); if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'escape' && on && !e.repeat) { if (s === 'play') this.pause(); else if (s === 'paused') this.resume(); else if (s === 'how') this.leave(); else if (s === 'intro') this.skip = true; e.preventDefault(); return; }
    if (s === 'play') { if (!w) return; e.preventDefault(); if (w === 'L' || w === 'R') { on ? this.held[w].add(k) : this.held[w].delete(k); this.sync(); } else if (w === 'pull') { if (on) { this.held.pull.add(k); if (!e.repeat) this.pullStart('k' + k); } else { this.held.pull.delete(k); this.pullEnd('k' + k); } } else if (on && !e.repeat) this.nudge(w === 'left' ? -.92 : w === 'right' ? .92 : 0, w === 'up' ? -1 : -.38); return; }
    if (!on) return; if (s === 'intro') { this.skip = true; e.preventDefault(); return; }
    if (s === 'over' && this.over && this.over.i >= 0) { if (w === 'L' || w === 'R') { this.letter(w === 'L' ? -1 : 1); e.preventDefault(); } else if ((k === 'enter' || w === 'pull') && !e.repeat) { if (this.t > this.guard) this.lock(); e.preventDefault(); } else if (/^[a-z0-9ñ!]$/.test(k) && !e.repeat) { this.over.L[this.over.i] = k.toUpperCase(); this.lock(); e.preventDefault(); } return; }
    if (s === 'title' && (k === 'arrowleft' || k === 'arrowright')) { const c = [...document.querySelectorAll('.card')]; (c[k === 'arrowleft' ? 0 : c.length - 1] || c[0]).focus(); e.preventDefault(); }
  },
  /* a button was pressed */
  act(what) {
    if (this.screen === 'over' && this.t < (this.guard || 0)) return; const s = this.sound; s.unlock(); switch (what) {
      case 'how': s.sfx('roll', { v: 500 }); this.how(); break; case 'back': s.sfx('roll', { v: 500 }); this.leave(); break; case 'resume': this.resume(); break; case 'quit': s.hush(false); this.title(); break; case 'again': this.play(this.over.id); break; case 'title': this.title(); break;
      case 'ini-': this.letter(-1); break; case 'ini+': this.letter(1); break; case 'ini-ok': this.lock(); break;
    }
  },
  bind() {
    const c = cab, o = { passive: false }; c.addEventListener('pointerdown', e => this.down(e), o); window.addEventListener('pointermove', e => this.move(e), { passive: true }); window.addEventListener('pointerup', e => this.up(e)); window.addEventListener('pointercancel', e => this.cancel(e));
    for (const n of ['touchstart', 'touchmove']) c.addEventListener(n, e => { if (this.screen === 'play' && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); }, o); for (const n of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart', 'dragstart']) document.addEventListener(n, e => e.preventDefault(), o);
    window.addEventListener('keydown', e => this.key(e, true)); window.addEventListener('keyup', e => this.key(e, false));
    c.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (!b) return; if (b.id === 'go') { this.sound.unlock(); if (globalThis.CabinetRecords?.circuit) this.play(levels()[0]); else this.intro(); } else if (b.id === 'pause') { this.sound.sfx('roll', { v: 500 }); this.pause(); } else if (b.dataset.level) { if (this.screen === 'title') this.play(b.dataset.level); } else if (b.dataset.set) this.toggle(b.dataset.set); else if (b.dataset.do) this.act(b.dataset.do); });
    window.addEventListener('blur', () => { this.release(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { this.release(); if (this.screen === 'play') this.pause(); this.sound.sleep(true); } else { this.sound.sleep(false); this.last = 0; } }); window.addEventListener('pagehide', () => { this.release(); this.sound.sleep(true); });
    let rz = 0; const fit = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { this.layout(); this.still = true; }); }; window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(cab);
  },

  /* ================================================================== *
   *  THE LOOP
   * ================================================================== */
  loop() { const f = now => { requestAnimationFrame(f); const raw = this.last ? (now - this.last) / 1000 : 0; this.last = now; if (!this.auto) return; this.tick(Math.min(.1, raw), true); this.pace(raw); }; requestAnimationFrame(f); },
  /* one frame. draw = false moves time without drawing, for tests */
  tick(dt, draw) {
    this.t += dt; this.frames++; const s = this.screen, v = this.view, g = this.game; if (!v) return;
    if (s === 'start') { if (draw && this.still) this.still = false; return; }
    if (s === 'intro') { wall.frame(dt, draw); if (wall.t >= IDENT || (this.skip && wall.t > .5)) { this.skip = false; this.sound.stopIdent(); this.title(); } return; }
    if (wall.on && s === 'play') wall.frame(dt, draw);
    if (s === 'play') { this.run(dt, draw); return; }
    if (this.attract && !g) { this.watch(dt); if (!this.lost) this.paint(dt, this.attract, draw); this.dmd.frame(dt, null); this.sound.frame(dt, null); return; }
    // paused, or reading, or the result: the picture waits
    this.dmd.frame(dt, g); this.sound.frame(dt, null); if (draw && !this.lost && (this.still || s === 'over')) { this.still = false; if (s !== 'over' || this.frames % 2) this.paint(s === 'over' ? dt * 2 : 0, g, true); }
  },
  run(dt, draw) {
    const g = this.game, v = this.view; if (this.trip) { this.trip.t += dt; if (this.trip.t > .42) this.switch(); }
    // a finger that was already down when the ball arrived pulls the plunger too
    if (g.ready && !g.pulling) { this.stuck += dt; if (this.stuck > .28 && this.puller == null && this.fingers.size) this.pullStart('p' + this.fingers.keys().next().value); } else this.stuck = 0;
    if (g.pulling && this.puller != null) { const w = this.puller, on = w[0] === 'p' ? this.fingers.has(+w.slice(1)) : this.held.pull.has(w.slice(1)); if (!on) this.pullEnd(w); }
    try { g.update(dt); } catch (e) { this.oops('the rules', e); } const E = g.flush(); let song = false; for (const e of E) { if (e.t !== 'pop' || !this.trip) this.see(e); this.dmd.handle(e, g); if (e.t === 'music') song = true; this.sound.handle(e, g); this.on(e); if (this.screen !== 'play') break; }
    if (this.songT != null) { this.songT += dt; if (song) this.songT = null; else if (this.songT > .12) { this.songT = null; this.sound.play(g.cur.id); } }
    if (this.prepSoon && this.t > this.prepSoon) { this.prepSoon = 0; if (g.phase === 'bonus') this.prepare(); } // between balls is a quiet moment
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) $('hint').hidden = true; if (this.screen !== 'play') return; if (!this.lost) this.paint(dt, g, draw && !(wall.on && wall.t > .36)); this.dmd.frame(dt, g); this.sound.frame(dt, g);
  },
  /* a mistake in one level's rules or scenery should cost a message, not the game */
  oops(where, e) { const k = where + ': ' + (e && e.message), T = this.told || (this.told = {}); if (!T[k]) { T[k] = 1; console.error('in ' + k, e); } },
  see(e) { try { this.view.handle(e); } catch (x) { this.oops('a hit effect', x); } },
  paint(dt, g, draw) { try { this.view.frame(dt, g, draw); } catch (x) { this.oops('the picture', x); } },
  on(e) {
    switch (e.t) {
      case 'travel': this.travel(e); break; case 'arrive': this.arrived(); break; case 'over': this.finish(e); break;
      case 'part': if (e.kind === 'bump' || e.kind === 'sling') buzz(9); else if (e.kind === 'target') { buzz(6); if (/^(tomato|onion|garlic|lime)$/.test(e.id)) globalThis.CabinetRecords?.score(); } break; // in the Seed Arcade every ingredient counts toward this cabinet's stamp
      case 'rank': buzz([20, 40, 20]); say(nice(e.name)); break; case 'tilt': buzz(160); say('Tilt'); break; case 'saved': buzz([15, 40, 15]); break;
      case 'ball': if (this.game.ball > 1) say('Ball ' + e.ball); break; case 'bonus': this.prepSoon = this.t + .5; break;
    }
  },
  /* the robot at the title */
  watch(dt) { const g = this.attract, b = this.bot; this.acc += Math.min(dt, .05); try { while (this.acc >= STEP) { this.acc -= STEP; b.tick(); g.tick(); } } catch (e) { this.oops('the rules', e); this.acc = 0; } for (const e of g.flush()) { if (e.t === 'travel' || e.t === 'over') { this.demo(this.first); this.view.setTable(PP.tables[this.first], this.attract.cur); return; } if (e.t !== 'pop' && e.t !== 'shake') this.see(e); } },
  /* if the phone cannot keep up, draw fewer pixels. It never goes back up in the same game. */
  pace(dt) {
    const s = this.slow; if (!s || s.stop || this.screen !== 'play' || wall.on || !dt) return; if (this.skipT > 0 || dt > 1.2) { this.skipT -= dt; s.t = s.n = 0; return; } s.t += dt; if (++s.n < 6 || s.t < 1.5) return; const ms = s.t / s.n * 1000; s.t = s.n = 0; if (ms < 23) { s.bad = 0; return; } if (++s.bad < 2) return; s.bad = 0;
    if (s.last && ms > s.last * .93) { s.stop = true; return; } // fewer pixels did not help, so it is not the pixels
    const v = this.view, n = [2, 1.5, 1.2, 1].find(q => q < Math.min(v.dprMax, window.devicePixelRatio || 1) - .01); if (!n) { s.stop = true; return; } s.last = ms; v.dprMax = n; this.layout();
  },
  /* for scripts: move time by `sec`, optionally drawing the last frame */
  step(sec, o = {}) { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { this.tick(1 / 60, false); if (o.until && o.until(this)) break; } if (o.draw) this.draw(); return this.screen; },
  draw() { const v = this.view, s = this.screen; if (wall.on) wall.paint(); this.dmd.acc = 1; if (s !== 'start' && s !== 'intro') { if (v && !this.lost && !(wall.on && wall.t > .36)) this.paint(0, this.game || this.attract, true); this.dmd.frame(0, this.game); } },
};
})();
