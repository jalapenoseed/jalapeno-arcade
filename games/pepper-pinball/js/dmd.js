/* Pepper Pinball: the dot display. 128 x 32 orange dots, 16 levels of brightness.
 *
 *   PP.Dots       the little screen that animations draw on (the `d` in CONTRACT.md)
 *   PP.DotPanel   puts a PP.Dots on a canvas as crisp round dots
 *   PP.DMD        decides what is on it: shows by priority, otherwise the live score
 *
 * Text sizes: s = 5 rows, m = 7 rows (both hand-made), l = 13 rows, xl = 24 rows (Shrikhand). A number works too: rows of capital height.
 */
(function (root) {
'use strict';
const PP = root.PP, TAU = Math.PI * 2, clamp = PP.clamp;
const mix = (a, b, k) => a + (b - a) * k, ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1), smooth = k => k * k * (3 - 2 * k), out3 = k => 1 - (1 - k) ** 3;
const back = k => { const q = k - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; }; // overshoots a little, then settles
const bounce = k => k < .36 ? 7.5625 * k * k : k < .73 ? 7.5625 * (k -= .545) * k + .75 : k < .91 ? 7.5625 * (k -= .818) * k + .9375 : 7.5625 * (k -= .955) * k + .984;
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y); return mix(mix(hash2(X, Y), hash2(X + 1, Y), u), mix(hash2(X, Y + 1), hash2(X + 1, Y + 1), u), v); };
const comma = n => Math.round(n).toLocaleString('en-US');

/* ================================================================== *
 *  LETTERS. Two pixel fonts drawn by hand. Rows are split by /
 * ================================================================== */
const FS = { // 5 rows
  A: '.##./#..#/####/#..#/#..#', B: '###./#..#/###./#..#/###.', C: '.###/#.../#.../#.../.###', D: '###./#..#/#..#/#..#/###.', E: '####/#.../###./#.../####', F: '####/#.../###./#.../#...', G: '.###/#.../#.##/#..#/.###', H: '#..#/#..#/####/#..#/#..#', I: '###/.#./.#./.#./###', J: '..##/...#/...#/#..#/.##.', K: '#..#/#.#./##../#.#./#..#', L: '#../#../#../#../###', M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#', O: '.##./#..#/#..#/#..#/.##.', P: '###./#..#/###./#.../#...', Q: '.##./#..#/#..#/#.#./.#.#', R: '###./#..#/###./#.#./#..#', S: '.###/#.../.##./...#/###.', T: '###/.#./.#./.#./.#.', U: '#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/.#.#./.#.#./..#..', W: '#...#/#...#/#.#.#/##.##/#...#', X: '#..#/#..#/.##./#..#/#..#', Y: '#.#/#.#/.#./.#./.#.', Z: '####/..#./.#../#.../####',
  0: '.##./#..#/#..#/#..#/.##.', 1: '.#./##./.#./.#./###', 2: '###./...#/.##./#.../####', 3: '###./...#/.##./...#/###.', 4: '#..#/#..#/####/...#/...#', 5: '####/#.../###./...#/###.', 6: '.##./#.../###./#..#/.##.', 7: '####/...#/..#./.#../.#..', 8: '.##./#..#/.##./#..#/.##.', 9: '.##./#..#/.###/...#/.##.',
  '!': '#/#/#/./#', '¡': '#/./#/#/#', '?': '##./..#/.#./.../.#.', '¿': '.#./.../.#./#../.##', '.': '././././#', ',': '../../../../.#/.#/#.', ':': './#/./#/.', "'": '#/#/././.', '"': '#.#/#.#/.../.../...', '-': '.../.../###/.../...', '+': '.../.#./###/.#./...', '/': '...#/..#./.#../.#../#...', '%': '#..#/...#/.##./#.../#..#', '&': '.#../#.#./.#../#.#./.#.#', '(': '.#/#./#./#./.#', ')': '#./.#/.#/.#/#.', '=': '.../###/.../###/...', '*': '#.#/.#./#.#/.../...', '#': '.#.#./#####/.#.#./#####/.#.#.', '<': '..#/.#./#../.#./..#', '>': '#../.#./..#/.#./#..', '×': '.../#.#/.#./#.#/...', '•': './#/#/#/.', '_': '..../..../..../..../####', '$': '.###/#.#./.##./.#.#/###.', '°': '##/##/../../..',
};
const FM = { // 7 rows
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#', B: '####./#...#/#...#/####./#...#/#...#/####.', C: '.###./#...#/#..../#..../#..../#...#/.###.', D: '####./#...#/#...#/#...#/#...#/#...#/####.', E: '#####/#..../#..../####./#..../#..../#####', F: '#####/#..../#..../####./#..../#..../#....', G: '.###./#...#/#..../#.###/#...#/#...#/.###.', H: '#...#/#...#/#...#/#####/#...#/#...#/#...#', I: '###/.#./.#./.#./.#./.#./###', J: '...##/....#/....#/....#/....#/#...#/.###.', K: '#...#/#..#./#.#../##.../#.#../#..#./#...#', L: '#.../#.../#.../#.../#.../#.../####', M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#...#/##..#/##..#/#.#.#/#..##/#..##/#...#', O: '.###./#...#/#...#/#...#/#...#/#...#/.###.', P: '####./#...#/#...#/####./#..../#..../#....', Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', R: '####./#...#/#...#/####./#.#../#..#./#...#', S: '.####/#..../#..../.###./....#/....#/####.', T: '#####/..#../..#../..#../..#../..#../..#..', U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.', V: '#...#/#...#/#...#/#...#/.#.#./.#.#./..#..', W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#', Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '#####/....#/...#./..#../.#.../#..../#####',
  0: '.###./#...#/#...#/#...#/#...#/#...#/.###.', 1: '.#./##./.#./.#./.#./.#./###', 2: '.###./#...#/....#/...#./..#../.#.../#####', 3: '.###./#...#/....#/..##./....#/#...#/.###.', 4: '...#./..##./.#.#./#..#./#####/...#./...#.', 5: '#####/#..../####./....#/....#/#...#/.###.', 6: '..##./.#.../#..../####./#...#/#...#/.###.', 7: '#####/....#/...#./...#./..#../..#../..#..', 8: '.###./#...#/#...#/.###./#...#/#...#/.###.', 9: '.###./#...#/#...#/.####/....#/...#./.##..',
  '!': '#/#/#/#/#/./#', '¡': '#/./#/#/#/#/#', '?': '.##./#..#/...#/..#./.#../..../.#..', '¿': '..#./..../..#./.#../#.../#..#/.##.', '.': './././././#/#', ',': '../../../../../.#/.#/#.', ':': './#/#/./#/#/.', "'": '#/#/././././.', '"': '#.#/#.#/.../.../.../.../...', '-': '..../..../..../####/..../..../....', '+': '...../..#../..#../#####/..#../..#../.....', '/': '....#/...#./...#./..#../.#.../.#.../#....', '%': '##..#/##.#./...#./..#../.#.../.#.##/#..##', '&': '.##../#..#./#.#../.#.../#.#.#/#..#./.##.#', '(': '..#/.#./#../#../#../.#./..#', ')': '#../.#./..#/..#/..#/.#./#..', '=': '..../..../####/..../####/..../....', '*': '...../#.#.#/.###./#####/.###./#.#.#/.....', '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.', '<': '...#/..#./.#../#.../.#../..#./...#', '>': '#.../.#../..#./...#/..#./.#../#...', '×': '...../#...#/.#.#./..#../.#.#./#...#/.....', '•': './././#/././.', '_': '...../...../...../...../...../...../#####', '$': '..#../.####/#.#../.###./..#.#/####./..#..', '°': '.#./#.#/.#./.../.../.../...',
};
/* letters that would clog up if they were simply doubled for bold */
const FB = { M: '##....##/###..###/########/##.##.##/##....##/##....##/##....##', W: '##....##/##....##/##....##/##.##.##/########/###..###/##....##', N: '##...##/###..##/####.##/##.####/##..###/##...##/##...##' };
/* accents sit in the rows above the letter */
const ACC = { 'Á': 'A/', 'É': 'E/', 'Í': 'I/', 'Ó': 'O/', 'Ú': 'U/', 'Ñ': 'N~', 'Ü': 'U:', 'À': 'A\\', 'È': 'E\\', 'Ç': 'C', 'Ö': 'O:', 'Ä': 'A:' };
const fontOf = (src, rows) => { const o = {}; for (const [k, s] of Object.entries(src)) { const r = s.split('/'); o[k] = { w: r[0].length, r }; } o[' '] = { w: rows === 5 ? 2 : 3, r: null }; o['’'] = o["'"]; o['“'] = o['”'] = o['"']; o['–'] = o['—'] = o['-']; return o; };
const PIX = { s: Object.assign(fontOf(FS, 5), { rows: 5 }), m: Object.assign(fontOf(FM, 7), { rows: 7 }) }, BOLD = fontOf(FB, 7);

/* big letters come from the real display font, once each, read back as brightness */
const BIG = {}; let cv = null, cx = null; const SS = 5;
function bigGlyph(ch, rows) {
  const key = rows + ch; let g = BIG[key]; if (g) return g; if (typeof document === 'undefined') return null;
  if (!cv) { cv = document.createElement('canvas'); cv.width = 340; cv.height = 300; cx = cv.getContext('2d', { willReadFrequently: true }); }
  const F = PP.FONT; cx.font = `100px ${F}`; const cap = cx.measureText('H').actualBoundingBoxAscent || 72, px = rows / cap * 100 * SS; cx.font = `${px}px ${F}`; const m = cx.measureText(ch), adv = m.width / SS;
  if (ch === ' ') return BIG[key] = { adv: adv * 1.45, w: 0, h: 0 }; // its own space is too tight for dots
  const L = Math.ceil(m.actualBoundingBoxLeft / SS) + 1, A = Math.ceil(m.actualBoundingBoxAscent / SS) + 1, wd = L + Math.ceil(m.actualBoundingBoxRight / SS) + 1, hd = A + Math.ceil(Math.max(0, m.actualBoundingBoxDescent) / SS) + 1;
  cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = '#fff'; cx.textBaseline = 'alphabetic'; cx.fillText(ch, L * SS, A * SS); const im = cx.getImageData(0, 0, Math.min(cv.width, wd * SS), Math.min(cv.height, hd * SS)), a = new Float32Array(wd * hd), W = im.width, H = im.height;
  for (let y = 0; y < hd; y++) for (let x = 0; x < wd; x++) { let s = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const X = x * SS + i, Y = y * SS + j; if (X < W && Y < H) s += im.data[(Y * W + X) * 4 + 3]; } s /= 255 * SS * SS; a[y * wd + x] = clamp((s - .22) / .5, 0, 1); }
  return BIG[key] = { adv, w: wd, h: hd, ox: -L, oy: rows - A, a };
}
const ROWS = { s: 5, m: 7, l: 13, xl: 24 }, rowsOf = z => typeof z === 'number' ? z : ROWS[z] || 7;

/* ================================================================== *
 *  THE SCREEN. x to the right, y down, brightness 0..1
 * ================================================================== */
class Dots {
  constructor(w = 128, h = 32) { this.w = w; this.h = h; this.b = new Float32Array(w * h); this.spoke = 0; }
  clear(v = 0) { this.b.fill(v); if (this.hue) this.hue.fill(0); return this; }
  /* lay another screen of the same size on top. hue: 0 the panel's own colour, 1 leaf, 2 ripe, 3 steel */
  over(src, hue = 0, cut) { const b = this.b, s = src.b, n = b.length; if (hue && !this.hue) this.hue = new Uint8Array(n); for (let i = 0; i < n; i++) if (s[i] > .04) { b[i] = s[i]; if (this.hue) this.hue[i] = hue; } else if (cut && s[i] < 0) b[i] = 0; return this; }
  px(x, y, v = 1) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.b[y * this.w + x] = v; }
  /* brighter only */
  add(x, y, v = 1) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; if (this.b[i] < v) this.b[i] = v; } }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.b[(y | 0) * this.w + (x | 0)] : 0; }
  _mix(x, y, v, a) { if (x >= 0 && y >= 0 && x < this.w && y < this.h && a > 0) { const i = y * this.w + x; this.b[i] += (v - this.b[i]) * (a > 1 ? 1 : a); } }
  rect(x, y, w, h, v = 1) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h); for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++) this.b[j * this.w + i] = v; }
  box(x, y, w, h, v = 1) { this.rect(x, y, w, 1, v); this.rect(x, y + h - 1, w, 1, v); this.rect(x, y, 1, h, v); this.rect(x + w - 1, y, 1, h, v); }
  line(x0, y0, x1, y1, v = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); }
  /* thick line with round ends */
  bar(x0, y0, x1, y1, r, v = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .7)); for (let i = 0; i <= n; i++) this.circle(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, v, true); }
  circle(x, y, r, v = 1, fill) { this.oval(x, y, r, r, v, fill); }
  oval(x, y, rx, ry, v = 1, fill) {
    const x0 = Math.max(0, Math.floor(x - rx - 1)), x1 = Math.min(this.w - 1, Math.ceil(x + rx + 1)), y0 = Math.max(0, Math.floor(y - ry - 1)), y1 = Math.min(this.h - 1, Math.ceil(y + ry + 1)), m = Math.min(rx, ry);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = (Math.hypot((i - x) / rx, (j - y) / ry) - 1) * m; if (fill ? d <= .25 : Math.abs(d) <= .5) this.b[j * this.w + i] = v; }
  }
  /* filled shape through [[x,y],...] */
  poly(P, v = 1) { let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } for (let y = Math.max(0, Math.ceil(y0)); y <= Math.min(this.h - 1, y1); y++) { const X = []; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y)) X.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.round(X[i])); x <= Math.min(this.w - 1, Math.round(X[i + 1])); x++) this.b[y * this.w + x] = v; } }
  /* rows of characters: 0..9 is brightness, space or . is see-through. o: {flip, v} */
  sprite(rows, x, y, o) { const f = o && o.flip, k = o && o.v != null ? o.v : 1; x = Math.round(x); y = Math.round(y); for (let j = 0; j < rows.length; j++) { const r = rows[j], n = r.length; for (let i = 0; i < n; i++) { const c = r.charCodeAt(f ? n - 1 - i : i) - 48; if (c >= 0 && c <= 9) this.px(x + i, y + j, c / 9 * k); } } }
  /* run fn(x, y, old) over every dot */
  each(fn) { for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) this.b[i] = fn(x, y, this.b[i]); }
  fade(k) { for (let i = 0; i < this.b.length; i++) this.b[i] *= k; }
  invert(x = 0, y = 0, w = this.w, h = this.h) { if (Dots.calm) return; for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.b[j * this.w + i] = 1 - this.b[j * this.w + i]; }
  /* another screen, turned (radians) and scaled around px,py, landing on x,y. Empty dots stay see-through. */
  stamp(src, x, y, o = {}) {
    const a = o.a || 0, s = o.s || 1, sy = o.sy || s, px = o.px == null ? src.w / 2 : o.px, py = o.py == null ? src.h / 2 : o.py, c = Math.cos(a), n = Math.sin(a), R = Math.hypot(Math.max(px, src.w - px) * s, Math.max(py, src.h - py) * sy) + 1, k = o.v == null ? 1 : o.v;
    for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(this.h - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(this.w - 1, x + R); i++) { const u = i - x, w = j - y, X = (u * c + w * n) / s + px, Y = (-u * n + w * c) / sy + py; if (X < -.5 || Y < -.5 || X > src.w - .5 || Y > src.h - .5) continue; const X0 = Math.floor(X), Y0 = Math.floor(Y), fx = X - X0, fy = Y - Y0, v = mix(mix(src.get(X0, Y0), src.get(X0 + 1, Y0), fx), mix(src.get(X0, Y0 + 1), src.get(X0 + 1, Y0 + 1), fx), fy); if (v > .06) { const q = j * this.w + i; this.b[q] = Math.max(o.over ? 0 : this.b[q] * (1 - v), v * k); } }
  }
  /* ---- text ---- */
  width(str, size = 'm', bold) { str = String(str).toUpperCase(); let w = 0; const F = PIX[size]; if (F) { for (const c of str) w += this._pix(F, c, bold).w + (bold && !this._solid(F, c) ? 2 : 1); return Math.max(0, w - 1); } const r = rowsOf(size); for (const c of str) { const g = bigGlyph(c, r); w += g ? g.adv : r * .7; } return Math.ceil(w) + 2; } // + 2: the last letter leans out
  _solid(F, c) { return F === PIX.m && !!BOLD[(ACC[c] || c)[0]] && c !== ' '; }
  _pix(F, c, bold) { if (bold && this._solid(F, c)) return BOLD[(ACC[c] || c)[0]]; return F[c] || F[(ACC[c] || '?')[0]] || F['?']; }
  /* the biggest size that fits in w dots, starting from `max` rows */
  fit(str, w, max = 24) { for (let r = max; r >= 10; r -= r > 16 ? 2 : 1) if (this.width(str, r) <= w) return r; return this.width(str, 'm') <= w ? 'm' : 's'; }
  /* o: size s m l xl or rows, align l c r, v brightness, v2 brightness at the bottom, cut: dark edge so it reads over a picture,
     bold (small sizes), n: only the first n letters, dx/dy: function(i) that moves letter i */
  text(str, x, y, o = {}) {
    str = String(str == null ? '' : str).toUpperCase(); this.spoke++; const z = o.size || 'm', F = PIX[z], rows = rowsOf(z), v = o.v == null ? 1 : o.v, v2 = o.v2 == null ? v : o.v2, al = o.align || 'l', w = this.width(str, z, o.bold); x = Math.round(al === 'c' ? x - w / 2 : al === 'r' ? x - w : x); y = Math.round(y);
    for (let pass = o.cut ? 0 : 1; pass < 2; pass++) {
      let X = x, i = 0; for (const c of str) {
        const show = o.n == null || i < o.n, dx = o.dx ? o.dx(i) : 0, dy = o.dy ? o.dy(i) : 0;
        if (F) { const g = this._pix(F, c, o.bold), fat = o.bold && !this._solid(F, c); if (g.r && show) for (let j = 0; j < g.r.length; j++) for (let q = 0; q < g.w; q++) if (g.r[j][q] === '#') this._dot(X + q + dx, y + j + dy, pass, mix(v, v2, j / (rows - 1)), fat); const a = ACC[c]; if (a && a[1] && show) this._accent(a[1], X + dx, y + dy, g.w, pass, v); X += g.w + (fat ? 2 : 1); }
        else { const g = bigGlyph(c, rows); if (!g) { X += rows * .7; continue; } if (g.a && show) { const gx = Math.round(X + g.ox + dx), gy = Math.round(y + g.oy + dy); for (let j = 0; j < g.h; j++) for (let q = 0; q < g.w; q++) { const a = g.a[j * g.w + q]; if (a > 0) { if (pass) this._mix(gx + q, gy + j, mix(v, v2, clamp((j + g.oy) / rows, 0, 1)), a); else if (a > .3) for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) this.px(gx + q + f, gy + j + e, 0); } } } X += g.adv; }
        i++;
      }
    }
    return w;
  }
  _dot(x, y, pass, v, bold) { if (pass) { this.px(x, y, v); if (bold) this.px(x + 1, y, v); } else for (let e = -1; e < 2; e++) for (let f = -1; f < (bold ? 3 : 2); f++) this.px(x + f, y + e, 0); }
  _accent(a, x, y, w, pass, v) { const m = Math.floor(w / 2), P = a === '~' ? (w > 4 ? [[1, -3], [4, -3], [0, -2], [2, -2], [3, -2]] : [[1, -3], [3, -3], [0, -2], [2, -2]]) : a === '/' ? [[m + 1, -3], [m, -2]] : a === '\\' ? [[m - 1, -3], [m, -2]] : [[0, -2], [w - 1, -2]]; for (const [i, j] of P) this._dot(x + i, Math.max(y + j, y - 2 < 0 ? 0 : y + j), pass, v); }
}
const POOL = []; let poolI = 0; const scratch = (w = 128, h = 32) => { let s = POOL[poolI = (poolI + 1) % 6]; if (!s || s.w !== w || s.h !== h) s = POOL[poolI] = new Dots(w, h); return s.clear(); };

/* ================================================================== *
 *  DOTS ON A CANVAS: a tiny picture scaled up, plus one mask of round holes
 * ================================================================== */
class DotPanel {
  constructor(cv, dots, color = '#ff8a1f') { this.cv = cv; this.c = cv.getContext('2d', { alpha: true }); this.dots = dots; this.small = document.createElement('canvas'); this.color(color); this.w = 0; this.gap = .16; this.shine = .22; this.dirty = true; }
  color(css) { if (this.css === css) return; this.css = css; this.luts = [css, '#7fd32a', '#ff3b2a', '#dfe8f2'].map(c => this._lut(c)); this.lut = this.luts[0]; this.dirty = true; }
  _lut(css) { const n = parseInt(css.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, L = new Uint32Array(16); for (let i = 0; i < 16; i++) { const k = i / 15, q = .085 + .915 * Math.pow(k, 1.25), h = Math.max(0, k - .72) * .55; L[i] = (255 << 24 | Math.min(255, mix(b * q, 235, h)) << 16 | Math.min(255, mix(g * q, 250, h)) << 8 | Math.min(255, mix(r * q, 255, h))) >>> 0; } return L; }
  /* size in real screen pixels. The dot pitch is a whole number of pixels, so every dot is the same. */
  size(W, H) { const d = this.dots, p = Math.max(1, Math.floor(Math.min(W / d.w, H / d.h))); if (this.p === p && this.W === W && this.H === H && this.dw === d.w && this.dh === d.h) return; this.p = p; this.W = W; this.H = H; this.dw = d.w; this.dh = d.h; this.cv.width = W; this.cv.height = H; this.small.width = d.w; this.small.height = d.h; this.sc = this.small.getContext('2d'); this.im = this.sc.createImageData(d.w, d.h); this.u = new Uint32Array(this.im.data.buffer); this.ox = Math.floor((W - p * d.w) / 2); this.oy = Math.floor((H - p * d.h) / 2);
    const m = this.mask = document.createElement('canvas'), n = 16; m.width = p * n; m.height = p * n; const x = m.getContext('2d'); x.fillStyle = '#0b0504'; x.fillRect(0, 0, m.width, m.height); x.globalCompositeOperation = 'destination-out'; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i + .5) * p, (j + .5) * p, p * (p < 4 ? .52 : .5 - this.gap / 2), 0, TAU); x.fill(); } this.pat = null; this.dirty = true; }
  draw() {
    const { c, p, u, lut, dots } = this, b = dots.b, w = p * dots.w, h = p * dots.h; if (!p) return; const hue = dots.hue; for (let i = 0; i < u.length; i++) { const v = b[i]; u[i] = (hue ? this.luts[hue[i]] : lut)[v <= 0 ? 0 : v >= 1 ? 15 : (v * 15 + .5) | 0]; } this.sc.putImageData(this.im, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (this.ox || this.oy) { c.fillStyle = '#0b0504'; c.fillRect(0, 0, this.W, this.H); } c.imageSmoothingEnabled = false; c.drawImage(this.small, this.ox, this.oy, w, h);
    c.save(); c.translate(this.ox, this.oy); c.fillStyle = this.pat || (this.pat = c.createPattern(this.mask, 'repeat')); c.fillRect(0, 0, w, h); c.restore();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.shine; c.imageSmoothingEnabled = true; c.drawImage(this.small, this.ox, this.oy, w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
}

/* ================================================================== *
 *  THE CAST. Everyone is drawn from parts so they can squash and pull faces.
 * ================================================================== */
/* a chile lying along direction a. o: len r bend tip lobes v stem */
function chile(d, x, y, a, o = {}) {
  const L = o.len || 20, R = o.r || 5, bend = o.bend || 0, tip = o.tip == null ? .15 : o.tip, v = o.v == null ? .62 : o.v, n = Math.ceil(L * 1.6), P = [], fat = o.fat || 1.6, sh = o.shoulder == null ? .2 : o.shoulder;
  for (let i = 0; i <= n; i++) { const k = i / n, q = a + bend * k * k, r = R * (k < sh ? Math.sqrt(1 - ((sh - k) / sh) ** 2 * .65) : mix(1, tip, Math.pow((k - sh) / (1 - sh), fat))) * (1 + (o.lobes ? .13 * Math.sin(k * o.lobes * TAU) : 0)); P.push([x, y, r, q]); x += Math.cos(q) * L / n; y += Math.sin(q) * L / n; }
  if (o.edge !== false) for (const p of P) d.circle(p[0], p[1], p[2] + 1, 0, true);
  for (const p of P) d.circle(p[0], p[1], p[2], v * .62, true); for (const p of P) d.circle(p[0] - p[2] * .2, p[1] - p[2] * .22, p[2] * .74, v, true); if (!o.flat) for (let i = Math.floor(n * .1); i < n * .72; i++) { const p = P[i], w = p[2] * .42; if (p[2] > 2 && !(o.lobes && i % 9 > 5)) { d.add(p[0] - w, p[1] - w, Math.min(1, v * 1.62)); if (p[2] > 5) d.add(p[0] - w - 1, p[1] - w, Math.min(1, v * 1.5)); } }
  if (o.stem !== 0) { const p = P[0], c = Math.cos(p[3]), s = Math.sin(p[3]), S = (o.stem || 1) * Math.max(2.4, R * .8); d.bar(p[0] - s * R * .62, p[1] + c * R * .62, p[0] + s * R * .62, p[1] - c * R * .62, Math.max(.8, R * .2), .34); d.bar(p[0] - c * R * .3, p[1] - s * R * .3, p[0] - c * S * .9, p[1] - s * S * .9, Math.max(.5, R * .16), .9); d.bar(p[0] - c * S * .9, p[1] - s * S * .9, p[0] - c * S * 1.3 - s * S * .5, p[1] - s * S * 1.3 + c * S * .5, Math.max(.5, R * .16), .9); }
  return P;
}
const EYES = {
  open: ['0999', '9999', '9900', '9900', ' 99 '], look: ['0999', '9999', '0099', '0099', ' 99 '], wide: [' 99 ', '9999', '9009', '9009', '9999', ' 99 '], shut: ['    ', '    ', ' 99 ', '9  9', '    '], dead: ['0 0', ' 0 ', '0 0'], mad: ['0   ', '900 ', '9990', '9009', ' 99 '], mad2: ['   0', ' 009', '0999', '9009', ' 99 '],
};
/* the star: a jalapeño with arms, legs and opinions. x,y is the ground between its feet.
   o: s size, sq squash, face, legs (phase or null), arms [left,right] in turns, hat, lean, v */
function guy(d, x, y, o = {}) {
  const s = o.s || 1, sq = o.sq || 0, v = o.v || .58, bw = 6.6 * s * (1 + sq * .8), bh = 17 * s * (1 - sq), leg = o.legs === null ? 0 : 5 * s, ln = o.lean || 0, face = o.face || 'grin', bot = y - leg - 2 * s, top = bot - bh + bw * .4;
  const mid = (top + bot) / 2, X = q => x + ln * (y - q); // x of the body at height q
  if (leg) for (const k of [0, 1]) { const f = o.legs == null ? null : o.legs + k * Math.PI, hx = X(bot) + (k ? 2.4 : -2.4) * s, fx = f == null ? x + (k ? 3.4 : -3.4) * s : x + Math.cos(f) * 6 * s, fy = f == null ? y : y - Math.max(0, Math.sin(f)) * 3.4 * s; d.line(hx, bot, fx, fy - 1, .85); d.line(hx + 1, bot, fx + 1, fy - 1, .5); d.rect(fx - 1, fy - 1, 4, 2, 1); }
  // body: wide shoulders, blunt tip
  const n = Math.ceil(bh * 1.3), rad = k => bw * (k < .18 ? Math.sqrt(1 - ((.18 - k) / .18) ** 2 * .55) : mix(1, .58, ((k - .18) / .82) ** 1.7)); const disc = (g, dx, dy, b) => { for (let i = 0; i <= n; i++) { const k = i / n, q = mix(top, bot, k); d.oval(X(q) + dx, q + dy, rad(k) * g, rad(k) * g * .8, b, true); } };
  for (let i = 0; i <= n; i += 2) { const k = i / n, q = mix(top, bot, k); d.oval(X(q), q, rad(k) + 1, rad(k) * .8 + 1, 0, true); } disc(1, 0, 0, v * .55); disc(.8, -bw * .16, -bw * .1, v); for (let i = Math.floor(n * .3); i < n * .78; i++) { const q = mix(top, bot, i / n); d.px(X(q) - rad(i / n) * .72, q, Math.min(1, v * 1.5)); }
  // cap and stem, unless there is a hat
  const ty = top - bw * .72; if (o.hat === 'chef') { const hx = X(ty), hy = ty + 2 * s; d.oval(hx - 4 * s, hy - 6 * s, 4 * s, 3.6 * s, 1, true); d.oval(hx + 4 * s, hy - 6 * s, 4 * s, 3.6 * s, .82, true); d.oval(hx, hy - 7.4 * s, 4.6 * s, 4 * s, .94, true); d.rect(hx - 5 * s, hy - 4 * s, 10 * s, 4.4 * s, .9); d.rect(hx - 5 * s, hy - .6 * s, 10 * s, 1, .5); for (const q of [-2, 1]) d.line(hx + q * s, hy - 6 * s, hx + q * s, hy - 2 * s, .6); }
  else { const cy = top - bw * .46, cw = bw * .66, ch = bw * .24; d.oval(X(top), cy, cw, ch, .85, true); for (let i = -1; i <= 1; i++) d.rect(X(top) + i * cw * .72 - .6 * s, cy + ch * .5, Math.max(1, 1.5 * s), ch * .5 + (i ? 1.1 : 1.4) * s, .85); d.bar(X(ty), ty + 1, X(ty) + .6 * s, ty - 1.4 * s, .7 * s, 1); d.bar(X(ty) + .6 * s, ty - 1.4 * s, X(ty) + 2.6 * s, ty - 2.5 * s, .6 * s, 1); }
  if (o.arms) for (const k of [0, 1]) { const a = o.arms[k]; if (a == null) continue; const sx = X(mid) + (k ? bw - .5 : -bw + .5), ex = sx + Math.cos(a) * 5.5 * s, ey = mid + Math.sin(a) * 5.5 * s; d.bar(sx, mid, ex, ey, .55, .85); d.circle(ex, ey, 1.4 * Math.max(.8, s), 1, true); }
  // face
  const fx = Math.round(X(top) + (o.turn || 0)), fy = Math.round(top + bw * .1 + (o.hat ? 1.6 : 3.2) * s + (o.nod || 0)), big = s > 1.35, eye = (n, m, sx) => { const E = EYES[n]; if (!big) d.sprite(E, fx + sx, fy - 3); else for (let j = 0; j < E.length; j++) for (let i = 0; i < E[j].length; i++) { const c = E[j].charCodeAt(i) - 48; if (c >= 0 && c <= 9) d.rect(fx + (sx < 0 ? sx * 1.5 : sx * 1.5 + 1) + i * 1.5, fy - 5 + j * 1.5, 2, 2, c / 9); } };
  const my = fy + Math.round((o.stache ? 5 : 3.4) * s + (big ? 2 : 0)), mw = Math.round((big ? 5 : 4) * (big ? s * .8 : 1));
  switch (face) {
    case 'cool': { const w = Math.round(5 * s), y = fy - Math.round(2.4 * s), h = Math.round(4 * s), g = ((o.t || 0) * 1.1) % 1.7 * 14 - w; d.rect(fx - bw, y, bw * 2 + .5, 1, 0); d.rect(fx - w, y, w, h, 0); d.rect(fx + 1, y, w, h, 0); d.rect(fx - 1, y, 2, 1, 0); d.px(fx - w, y + h - 1, v); d.px(fx + w, y + h - 1, v); for (let i = 0; i < h; i++) for (const q of [0, 1]) { const x = g - i + q; if (x > -w && x < w && Math.abs(x) > .6) d.px(fx + x, y + i, .9); } d.px(fx - w + 1, y + 1, .7); d.px(fx + 2, y + 1, .7); d.line(fx - 2, my + 2, fx + 3, my + 1, 0); d.px(fx + 4, my, 0); break; }
    case 'grin': eye('open', 0, -5); eye('open', 0, 1); d.rect(fx - mw, my - 1, mw * 2 + 1, 1, 0); d.rect(fx - mw + 1, my, mw * 2 - 1, 2, 1); d.rect(fx - mw + 1, my + 2, mw * 2 - 1, 1, 0); d.px(fx - mw, my, 0); d.px(fx + mw, my, 0); for (let i = -mw + 3; i < mw; i += 3) d.rect(fx + i, my, 1, 2, .35); break;
    case 'joy': eye('shut', 0, -5); eye('shut', 0, 1); d.oval(fx, my + 1, mw * .9, 2.8 * s, 0, true); d.rect(fx - 1, my + 2 * s, 3, 1.4, .8); break;
    case 'shock': eye('wide', 0, -5); eye('wide', 0, 1); d.oval(fx, my + 1.6 * s, 2.1 * s, 2.6 * s, 0, true); break;
    case 'dizzy': d.sprite(EYES.dead, fx - 4, fy - 2); d.sprite(EYES.dead, fx + 2, fy - 2); for (let i = -3; i <= 3; i++) d.px(fx + i, my + 1 + (i & 1), 0); break;
    case 'angry': eye('mad', 0, -5); eye('mad2', 0, 1); d.rect(fx - mw + 1, my, mw * 2 - 1, 3, 1); d.box(fx - mw, my - 1, mw * 2 + 1, 5, 0); d.rect(fx - mw + 1, my + 1, mw * 2 - 1, 1, 0); for (let i = -mw + 2; i < mw; i += 2) d.rect(fx + i, my, 1, 3, 0); break;
    case 'puff': eye('look', 0, -5); eye('look', 0, 1); d.oval(fx - bw * .75, my + 1, 3 * s, 2.6 * s, .85, true); d.oval(fx + bw * .75, my + 1, 3 * s, 2.6 * s, .7, true); d.rect(fx - 1, my + 1, 3, 1, 0); break;
    case 'blow': eye('shut', 0, -5); eye('shut', 0, 1); d.oval(fx + bw * .5, my + 1, 2.6 * s, 2.6 * s, 0, true); break;
    case 'flat': eye('open', 0, -5); eye('open', 0, 1); d.rect(fx - 2, my + 1, 5, 1, 0); break;
    case 'wink': eye('open', 0, -5); eye('shut', 0, 1); d.line(fx - 3, my, fx + 1, my + 2, 0); d.line(fx + 1, my + 2, fx + 4, my, 0); break;
    case 'burp': for (const k of [-1, 1]) { d.bar(fx + k * 3.4 * s - 2, fy - 2.4 * s - k * 0, fx + k * 3.4 * s + 2, fy - 1.4 * s, .8, 1); d.bar(fx + k * 3.4 * s - 2, fy - .4 * s, fx + k * 3.4 * s + 2, fy - 1.4 * s, .8, 1); } d.oval(fx + 2.4 * s, my + 1.4 * s, 4.4 * s, 3.7 * s, 0, true); d.oval(fx + 2.4 * s, my + 3.6 * s, 2.7 * s, 1.3 * s, .85, true); break;
    case 'gulp': eye('wide', 0, -5); eye('wide', 0, 1); d.rect(fx - 2, my + 2, 4, 1, 0); break;
  }
  if (o.stache) { const w = Math.sin((o.t || 0) * 16) * (o.stache - 1); for (const k of [-1, 1]) { const Y = my - 2.4 * s; d.bar(fx + k * .8, Y, fx + k * 3.6 * s, Y + .8 + w * k, .8 * s, 0); d.bar(fx + k * 3.6 * s, Y + .8 + w * k, fx + k * 6.4 * s, Y - 1.4 + w * k, .5, 0); } }
  return { x: X(top), y: top, fx, fy, my, top: ty };
}
const ball = (d, x, y, r = 4, o = {}) => { d.circle(x, y, r + 1, 0, true); d.circle(x, y, r, .55, true); d.circle(x - r * .18, y - r * .2, r * .74, .78, true); d.circle(x - r * .35, y - r * .4, Math.max(.6, r * .28), 1, true); if (o.dark) d.oval(x + r * .1, y + r * .5, r * .5, r * .22, .3, true); };
/* a ball with a face */
const pal = (d, x, y, r, o = {}) => { ball(d, x, y, r); const e = Math.max(1, Math.round(r * .26)), k = o.look || 0; for (const s of [-1, 1]) { d.oval(x + s * r * .36, y - r * .12, r * .26, o.blink ? .5 : r * .34, o.blink ? 0 : 1, true); if (!o.blink) d.rect(x + s * r * .36 + k - e / 2 + .5, y - r * .1, e, e, 0); } if (o.mouth === 'o') d.circle(x, y + r * .5, r * .2, 0, true); else { d.line(x - r * .38, y + r * .42, x, y + r * .62, 0); d.line(x, y + r * .62, x + r * .38, y + r * .42, 0); } };
const star = (d, x, y, r, v = 1) => { for (let i = -r; i <= r; i++) { const q = v * (1 - Math.abs(i) / (r + 1)); d.add(x + i, y, q); d.add(x, y + i, q); } d.add(x, y, v); };
const spark = (d, x, y, k, v = 1) => star(d, x, y, Math.round(Math.sin(k * Math.PI) * 3), v * Math.sin(k * Math.PI));
/* fire from the bottom edge up to about `h` dots */
function fire(d, t, h, o = {}) { const x0 = o.x0 || 0, x1 = o.x1 || d.w, v = o.v || 1; for (let y = Math.max(0, d.h - Math.ceil(h * 1.35)); y < d.h; y++) for (let x = x0; x < x1; x++) { const n = noise(x * .13 + 40, y * .16 + t * 5.4) * .62 + noise(x * .31 + 9, y * .3 + t * 9.5) * .38, e = o.x1 ? Math.min(1, (x - x0) / 5, (x1 - 1 - x) / 5) : 1, q = n * 1.75 - (d.h - y) / h - (1 - e) * .6; if (q > 0) { const i = y * d.w + x, w = Math.min(1, q * 1.5) * v; if (w > d.b[i]) d.b[i] = w; } } }
function rays(d, x, y, a, n, v, r0 = 0) { d.each((i, j, o) => { const X = i - x, Y = (j - y) * 1.15, r = Math.hypot(X, Y); if (r < r0) return o; const q = (Math.atan2(Y, X) + a) / TAU * n; return Math.max(o, (q - Math.floor(q)) < .5 ? v * clamp(1.15 - r / 90, .25, 1) : 0); }); }
const coin = (d, x, y, a, r = 3) => { const w = Math.max(.6, Math.abs(Math.cos(a)) * r); d.oval(x, y, w + 1, r + 1, 0, true); d.oval(x, y, w, r, .9, true); if (w > 1.6) d.oval(x, y, w * .45, r * .55, .5, true); };
function bolt(d, x, seed, y1 = 31, v = 1) { let X = x, y = -1; let i = 0; while (y < y1) { const nx = X + (hash(seed + i) - .5) * 13, ny = Math.min(y1, y + 4 + hash(seed + i + 50) * 5); d.line(X, y, nx, ny, v); d.line(X + 1, y, nx + 1, ny, v * .8); if (hash(seed + i + 9) > .7) d.line(nx, ny, nx + (hash(seed + i + 3) - .5) * 18, ny + 6, v * .5); X = nx; y = ny; i++; } return X; }

/* ---- the words that go with a picture ---- */
/* text (and sub under it) centred between x0 and x1, as big as fits. returns the size it picked. */
function say(d, q, o = {}) {
  const x0 = o.x0 == null ? 1 : o.x0, x1 = o.x1 == null ? 127 : o.x1, w = x1 - x0, c = (x0 + x1) / 2, sub = o.sub === false ? '' : q.sub, text = q.text == null ? '' : String(q.text), cut = o.cut !== false; if (!text && !sub) return;
  let rows = sub ? Math.min(o.max || 24, 18) : o.max || 24, z = d.fit(text, w, rows), lines = [text];
  if (z === 's' || (z === 'm' && w > 60) || (typeof z === 'number' && z < 12 && !sub)) { const W = text.split(' '); if (W.length > 1) { let best = null; for (let i = 1; i < W.length; i++) { const a = W.slice(0, i).join(' '), b = W.slice(i).join(' '), m = Math.max(d.width(a, 'm'), d.width(b, 'm')); if (!best || m < best.m) best = { m, l: [a, b] }; } const two = Math.max(...best.l.map(s => rowsOf(d.fit(s, w, sub ? 11 : 13)))) ; if (z === 's' || !sub) { lines = best.l; z = null; } } }
  const sz = lines.map(s => z == null ? d.fit(s, w, sub ? 7 : 13) : z), hs = sz.map(rowsOf), gap = 3, th = hs.reduce((a, b) => a + b, 0) + gap * (lines.length - 1), ss = sub ? (d.width(sub, 'm') <= w ? 'm' : 's') : null, sh = sub ? rowsOf(ss) : 0, free = d.h - th - sh, g = sub ? Math.min(5, Math.max(2, Math.floor(free / 3))) : 0; let y = o.y == null ? Math.max(typeof sz[0] === 'number' ? 1 : 2, Math.round((d.h - th - sh - g) / 2)) : o.y;
  lines.forEach((s, i) => { if (s) d.text(s, c + (o.sx || 0), y + (o.sy || 0), { size: sz[i], align: 'c', v: o.v == null ? 1 : o.v, v2: typeof sz[i] === 'number' ? (o.v2 == null ? .62 : o.v2) : undefined, cut, n: o.n, dy: o.dy, dx: o.dx, bold: sz[i] === 'm' && d.width(s, 'm', true) <= w }); y += hs[i] + gap; });
  if (sub && o.subK !== 0) d.text(sub, c, y - gap + g, { size: ss, align: 'c', v: o.sv == null ? .9 : o.sv, cut }); return sz[0];
}
const D = (q, text, sub) => { if (q.text == null && q.sub == null) { return { text, sub }; } return q; }; // default words when a show has none
/* draw words into a scratch screen so they can be zoomed or turned */
const words = (q, o) => { const s = scratch(); say(s, q, Object.assign({ cut: false }, o)); return s; };
const slam = (d, q, k, o = {}) => { const s = words(q, o); if (k < 1) { const z = mix(5, 1, out3(k)); d.stamp(s, 64, 16, { s: z, v: k }); } else { cutout(d, s); } };
/* put a scratch screen on top with a dark edge */
function cutout(d, s, dx = 0, dy = 0) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.b[y * s.w + x] > .3) for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) d.px(x + f + dx, y + e + dy, 0); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = s.b[y * s.w + x]; if (v > .06) d.add(x + dx, y + dy, v); } }

/* ================================================================== *
 *  THE SHOWS
 * ================================================================== */
const A = (name, ms, draw) => PP.anim(name, { ms, draw, own: true });

A('flames', 1600, (d, t, k, q) => { fire(d, t, 27 * Math.min(1, t * 3.2) * (1 - ramp(k, .9, 1) * .6), { v: q.text ? .78 : 1 }); say(d, q, { sv: 1 }); });

A('pepper', 1900, (d, t, k, q) => {
  // struts in, takes a breath, and burns the words onto the screen
  const inn = ramp(k, 0, .2), br = ramp(k, .2, .32), jet = ramp(k, .32, .6), x = mix(-14, 15, out3(inn)), hot = jet > 0 && jet < 1, w = q.text ? 1 : 0;
  if (w && jet > 0) { const s = scratch(); say(s, q, { x0: 34, x1: 127, cut: false }); const f = mix(30, 134, jet); for (let y = 0; y < 32; y++) for (let i = 0; i < 128; i++) { const v = s.b[y * 128 + i]; if (v > 0 && i < f) d.b[y * 128 + i] = Math.min(1, v * (i > f - 22 ? 1 : 1)); } }
  if (hot) { const f = mix(24, 136, jet), b = Math.max(24, f - 52); for (let i = b; i < Math.min(128, f); i++) { const u = (i - b) / (f - b), h = 2 + 11 * Math.sin(Math.min(1, (i - 22) / 60) * 1.4) * (.55 + .45 * Math.sin(u * 3)); for (let y = 0; y < 32; y++) { const e = Math.abs(y - 17) / h, n = noise(i * .22 - t * 26, y * .36), z = (1.15 - e) * (.45 + n * .9) * Math.min(1, u * 3 + .15); if (z > .3) d.add(i, y, Math.min(1, z)); } } }
  guy(d, x + (hot ? Math.sin(t * 70) * .8 : 0), 31, { legs: inn < 1 ? t * 17 : undefined, face: hot ? 'blow' : br > 0 && br < 1 ? 'puff' : jet >= 1 ? 'cool' : 'grin', sq: br > 0 && br < 1 ? -.12 * br : hot ? .1 : 0, arms: inn < 1 ? [2.4 + Math.sin(t * 17) * .8, .7 - Math.sin(t * 17) * .8] : jet >= 1 ? [2.2, -.9] : [2.2, .9], t });
});

A('seeds', 1800, (d, t, k, q) => {
  for (let i = 0; i < 74; i++) { const x = hash(i) * 128, t0 = hash(i + 400) * 1.1, u = t - t0, pile = 30.5 - Math.floor(i / 26) * 2 - hash(i + 9); if (u < 0) continue; let y = -4 + 150 * u * u, X = x; if (y > pile) { const T = Math.sqrt((pile + 4) / 150), w = u - T, H = 7 + hash(i + 77) * 10, per = 2 * Math.sqrt(2 * H / 300); if (w < per) { y = pile - (Math.sqrt(2 * 300 * H) * w - 150 * w * w); X += (hash(i + 5) - .5) * 26 * w; } else { y = pile; X += (hash(i + 5) - .5) * 26 * per; } } const v = .5 + .5 * hash(i + 20), s = Math.sin(t * 9 + i) > 0; d.px(X, y, v); d.px(X + 1, y, v * .8); d.px(X, y - 1, v); if (s) d.px(X + 1, y - 1, v * .6); }
  const T = q.text ? String(q.text) : ''; say(d, q, { dy: i => { const u = ramp(t, .12 + i * .06, .62 + i * .06); return -34 * (1 - bounce(u)); }, subK: k > .3 ? 1 : 0 }); if (T && k > .5) for (let i = 0; i < 4; i++) spark(d, 12 + hash(i + Math.floor(t * 3)) * 104, 3 + hash(i * 7 + Math.floor(t * 3)) * 22, t * 3 % 1);
});

const BUZZ = [['  44  44  ', ' 4774 774 ', '  477774  ', '  0999990 ', '9 99899990', ' 99989099 ', '  9999990 ', '   09990  '], ['          ', '          ', '  0999990 ', '9 99899990', ' 99989099 ', '  4999944 ', ' 47700774 ', '  44   44 ']];
const BUZZ2 = [[' 66 6 ', '  999 ', '999898', '  999 '], ['      ', '  999 ', '999898', ' 6996 ', '  66  ']];
A('swarm', 2200, (d, t, k, q) => {
  // a cloud of flying chiles. they bring the word in and then will not leave it alone
  q = D(q, 'SWARM'); const at = ramp(k, .16, .42), front = mix(-30, 176, ramp(k, .02, .5));
  if (at > 0) { const s = words(q), j = Math.sin(t * 60) * (1 - ramp(k, .45, .7)); for (let y = 0; y < 32; y++) for (let x = 0; x < 128; x++) if (x < front - 14) { const v = s.b[y * 128 + x]; if (v > .06) d.add(x, y + (v > .5 && Math.sin(x * .8 + t * 40) > .7 ? j : 0), v); } }
  for (let i = 0; i < 46; i++) { const late = i > 33, sp = mix(100, 175, hash(i)), x0 = -14 - hash(i + 30) * 120, x = late ? 60 + Math.cos(t * (1.5 + hash(i)) + i * 1.7) * 66 : x0 + sp * t * 1.05, y = late ? 12 + Math.sin(t * (1.5 + hash(i)) + i * 1.7) * 17 + Math.sin(t * 9 + i) * 2 : 3 + hash(i + 60) * 22 + Math.sin(t * 7 + i * 2) * 3.5; if (late && k < .34) continue; const f = Math.floor(t * 26 + i) & 1, L = late && Math.sin(t * (1.5 + hash(i)) + i * 1.7) > 0, over = late && (y > 3 && y < 24 ? x > 6 && x < 112 : y > 20 && x > 22 && x < 100); if (over) continue; if (hash(i + 90) > .62) { const s = BUZZ[f]; for (let e = 0; e < 8; e++) d.rect(x + 1, y + e, 9, 1, d.get(clamp(x, 0, 127), clamp(y + e, 0, 31)) * 0); d.sprite(s, x, y, { flip: L }); } else d.sprite(BUZZ2[f], x, y, { flip: L, v: .82 }); }
});

A('blitz', 1700, (d, t, k, q) => {
  q = D(q, 'BLITZ'); const f = Math.floor(t * 11), hit = k < .34; if (hit) { for (let i = 0; i < 2; i++) if (hash(f * 3 + i) > .3) bolt(d, 10 + hash(f + i * 31) * 108, f * 17 + i * 100); }
  if (k > .1) { for (let i = 0; i < 16; i++) { const y = 1 + hash(i + 3) * 27, x = 140 - ((t * (150 + hash(i) * 170) + hash(i + 8) * 200) % 200), L = 10 + hash(i + 5) * 22; for (let j = 0; j < L; j++) d.add(x + j, y, .42 * (1 - j / L)); } guy(d, 17 + Math.sin(t * 9) * 2, 28, { s: .92, legs: t * 30, lean: .22, face: 'angry', arms: [2.6 + Math.sin(t * 30), .4 - Math.sin(t * 30)] }); d.rect(6 + Math.floor(t * 30) % 3, 28, 6, 1, .5); }
  if (k > .12) { const z = ramp(k, .12, .24); say(d, q, { x0: 34, x1: 127, y: q.sub ? 1 : 4, max: q.sub ? 15 : 20, sx: (1 - out3(z)) * 100, sy: hit && f % 2 ? 1 : 0 }); }
  // the fuse
  const e = mix(127, 2, k); for (let x = 0; x < e; x++) d.px(x, 31, .3 + .2 * (x % 3 === 0)); spark(d, e, 30, .5); for (let i = 0; i < 4; i++) d.add(e + (hash(f + i) - .3) * 9, 31 - hash(f * 2 + i) * 6, .9);
  if (hit && hash(f) > .72) d.invert();
});

A('loop', 1500, (d, t, k, q) => {
  // the ball runs a loop and the words hop as it passes under them
  q = D(q, 'LOOP'); const cx = 20, cy = 14, r = 12, s0 = 24, arc = TAU * r, tot = s0 + arc + 130, pos = s => { if (s < s0) return [cx - s0 + s, cy + r]; s -= s0; if (s < arc) { const a = Math.PI / 2 - s / r; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; } return [cx + s - arc, cy + r]; }, lap = t * 1.35, s = (lap % 1) * tot;
  for (let i = 0; i < 128; i++) { d.px(i, 30, .55); if (i % 4 === 0) d.px(i, 31, .3); } d.circle(cx, cy, r + 3.4, .5); d.circle(cx, cy, r + 4.4, .2);
  const bx = pos(s)[0], w = d.width(q.text || '', d.fit(q.text || '', 86, q.sub ? 14 : 20)), x0 = 82 - w / 2; say(d, q, { x0: 38, x1: 127, y: q.sub ? 1 : 3, max: q.sub ? 14 : 20, dy: i => { const lx = x0 + (i + .5) * w / Math.max(1, String(q.text || '').length), g = Math.abs(bx - lx); return s > s0 + arc && g < 14 ? -Math.round((14 - g) / 5) : 0; } });
  for (let i = 14; i > 0; i--) { const p = pos(Math.max(0, s - i * 2.6)); d.circle(p[0], p[1], 2.4 * (1 - i / 18), .6 * (1 - i / 15), true); } const p = pos(s); ball(d, p[0], p[1], 3);
});

const ICON = [(d, x, y) => chile(d, x - 6, y - 7, .95, { len: 20, r: 5.4, bend: .5 }), (d, x, y) => { chile(d, x, y - 6, 1.57, { len: 13, r: 8, tip: .5, lobes: 2, fat: 2 }); }, (d, x, y) => { ball(d, x, y, 8); }, (d, x, y) => { d.rect(x - 5, y - 6, 11, 17, .9); d.poly([[x - 5, y - 6], [x, y - 12], [x + 5, y - 6]], .6); d.rect(x - 5, y - 1, 11, 6, .3); }];
A('jackpot', 2200, (d, t, k, q) => {
  q = D(q, 'JACKPOT'); const P = .46;
  if (k < P) { // three reels. it is always peppers.
    for (let r = 0; r < 3; r++) { const cx = 25 + r * 36, stop = .16 + r * .1, go = k < stop, s = scratch(32, 32), v = go ? t * 160 + r * 40 : 0; if (go) { for (let j = -1; j < 3; j++) { const n = Math.floor(v / 30) + j, y = v % 30 - 30 * j; ICON[((n % 4) + 4 + r) % 4](s, 16, 46 - y - 14); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const a = s.get(x, y), b = s.get(x, y - 2), c = s.get(x, y + 2); d.b[y * 128 + (cx - 16 + x)] = (a + b + c) / 3.4; } } else { const w = Math.sin(clamp((k - stop) * 40, 0, 3.14)) * 3; ICON[0](s, 16, 16 - w); for (let y = 0; y < 32; y++) for (let x = 1; x < 31; x++) d.b[y * 128 + cx - 16 + x] = s.get(x, y); } d.box(cx - 17, 0, 34, 32, .75); for (let y = 0; y < 5; y++) for (let x = -15; x < 16; x++) { d.b[y * 128 + cx + x] *= .25 + y * .15; d.b[(31 - y) * 128 + cx + x] *= .25 + y * .15; } }
    const a = ramp(k, 0, .1), h = Math.sin(a * Math.PI) * 18; d.bar(121, 24, 121, 6 + h, .8, .5); d.circle(121, 5 + h, 3, 1, true); if (k > .415 && k < .445) d.invert();
  } else {
    const u = (k - P) / (1 - P); rays(d, 64, 15, t * 2.2, 14, .32); for (let i = 0; i < 26; i++) { const t0 = hash(i) * .8, w = t - P * 2.2 * (1) - t0 + .4; if (w < 0) continue; const x = 64 + (hash(i + 7) - .5) * 190 * w, y = 34 - 74 * w * (.7 + hash(i + 3) * .5) + 95 * w * w; coin(d, x, y, t * 12 + i, 2.6); } slam(d, q, ramp(u, 0, .16)); if (u > .16 && u < .22) d.invert();
  }
});

A('super', 2600, (d, t, k, q) => {
  q = D(q, 'SUPER', 'JACKPOT'); const P = .34; rays(d, 64, 16, -t * 1.7, 12, k < P ? .22 : .4);
  if (k < P) { // is it a bird? no
    const u = k / P, x = mix(-30, 150, u), y = 17 + Math.sin(t * 8) * 2, w = Math.sin(t * 20); for (let i = 0; i < 26; i++) d.line(x - 30 - i * 1.2, y - 7 + i * .52 + Math.sin(i * .5 - t * 22) * 1.6, x - 6, y - 5 + i * .4, i % 6 < 3 ? .75 : .5); chile(d, x - 13, y, 0, { len: 27, r: 6, bend: .16, tip: .3, stem: 0 }); d.bar(x + 11, y + 3, x + 22, y + 4 + w * .4, .9, .9); d.circle(x + 24, y + 4, 2.2, 1, true); d.rect(x - 1, y - 5, 4, 4, 1); d.rect(x + 5, y - 4, 4, 4, 1); d.rect(x + 1, y - 4, 2, 2, 0); d.rect(x + 7, y - 3, 2, 2, 0); d.line(x, y + 2, x + 7, y + 2, 0); d.line(x - 8, y - 5, x - 8, y + 5, 1); for (let i = 0; i < 12; i++) d.add(x - 34 - hash(i + Math.floor(t * 20)) * 60, y + (hash(i + 3) - .5) * 16, .7);
  } else { const u = (k - P) / (1 - P), s = words(q), z = u < .2 ? mix(.1, 1, back(u / .2)) : 1 + Math.sin(t * 14) * .03; for (let e = 2; e > 0; e--) d.stamp(s, 64, 16, { s: z * (1 + e * .16), v: .3 / e }); if (u < .2) d.stamp(s, 64, 16, { s: z }); else cutout(d, s); for (let i = 0; i < 7; i++) { const q0 = Math.floor(t * 2.6 + i * .37); spark(d, hash(q0 * 3 + i) * 128, hash(q0 * 5 + i) * 32, (t * 2.6 + i * .37) % 1); } if (u > .2 && u < .25) d.invert(); }
});

A('hatch', 2200, (d, t, k, q) => {
  q = D(q, 'HATCH', 'OPEN'); const cx = 19, cy = 16, turn = smooth(ramp(k, .05, .32)) * 9, op = back(ramp(k, .36, .56)), w = Math.cos(op * 1.35), sh = k < .36 && k > .28 ? Math.sin(t * 80) * .8 : 0; d.circle(cx, cy, 15.4, .75, true); d.circle(cx, cy, 13, 0, true); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; d.px(cx + Math.cos(a) * 14.4, cy + Math.sin(a) * 14.4, .2); }
  if (op > .1) { const blink = (t * 1.3) % 1 > .9, up = ramp(k, .56, .66); if (up > 0) for (const s of [-1, 1]) { d.oval(cx + s * 4.4 + 1, cy + 9 - up * 9, 3, blink ? .6 : 3.8, 1, true); if (!blink) d.rect(cx + s * 4.4 + 1 + Math.round(Math.sin(t * 2.4) * 1.4), cy + 9 - up * 9 - 1, 2, 3, 0); } for (let i = 0; i < 5; i++) { const u = (t * .7 + i / 5) % 1; d.circle(cx + Math.sin(u * 7 + i) * 6, cy + 4 - u * 22, 1.6 * (1 - u), .5 * (1 - u), true); } }
  // the lid, swinging on its left edge
  const lw = 13 * Math.abs(w), lx = cx - 13 + lw * (w < 0 ? -1 : 1) + sh; d.oval(lx, cy, Math.max(1.4, lw), 13, .5, true); d.oval(lx, cy, Math.max(1, lw * .86), 11.4, .36, true); d.oval(lx, cy, Math.max(.8, lw * .55), 7, .95); for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2; d.line(lx, cy, lx + Math.cos(a) * lw * .55, cy + Math.sin(a) * 7, .95); } d.oval(lx, cy, Math.max(.8, lw * .18), 2.4, 1, true);
  if (k > .3) say(d, q, { x0: 42, x1: 127, max: 20, sy: Math.round((1 - bounce(ramp(k, .3, .55))) * -30) });
});

A('burp', 1900, (d, t, k, q) => {
  q = D(q, 'BUUURP'); const hold = ramp(k, 0, .3), go = k > .3, rel = ramp(k, .3, .9), sh = go ? Math.sin(t * 60) * (1 - rel) * 1.2 : Math.sin(t * 40) * hold; guy(d, 18 + sh, 35, { s: 1.4, face: go && rel < .8 ? 'burp' : go ? 'joy' : 'puff', sq: go ? -.05 + .1 * Math.sin(t * 24) * (1 - rel) : .02 + hold * .12, legs: null, arms: null });
  if (go) { for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i / 4) % 1, r = 8 + u * 116; if (u < rel * 1.6) for (let a = -.62; a <= .62; a += .012) d.add(24 + Math.cos(a) * r, 21 + Math.sin(a) * r * .9 + Math.sin(a * 16 + t * 20) * 1, (1 - u) * .42); } for (let i = 0; i < 13; i++) { const u = (t * (.7 + hash(i) * .5) + hash(i + 5)) % 1; d.circle(28 + u * 104, 21 - (hash(i + 2) - .3) * 34 * u + Math.sin(t * 6 + i) * 1.5, 1 + hash(i + 8) * 2.2, .75 * (1 - u * .6)); }
    say(d, q, { x0: 38, x1: 127, max: 18, dy: i => Math.round(Math.sin(t * 13 - i * .9) * 2.4 * (1 - rel * .7)), n: Math.floor(rel * 22) }); }
});

A('boss', 2400, (d, t, k, q) => {
  q = D(q, 'BOSS'); const P = .42, off = Math.floor(t * 34); if (k < P) { // two eyes open in the dark
    const o = back(ramp(k, .06, .24)), nar = ramp(k, .3, .38), lx = Math.round(Math.sin(t * 5) * 2); for (const s of [-1, 1]) { const x = 64 + s * 23, h = 9 * o * (1 - nar * .4); if (h > .6) { d.oval(x, 14, 15, h, 1, true); d.oval(x + lx, 14, 5, Math.min(h, 6), 0, true); d.oval(x + lx - 1.4, 12, 1.5, 1.5, .9, true); d.poly([[x - s * 20, 2 + nar * 9], [x + s * 20, -4], [x + s * 20, -8], [x - s * 20, -8]], 0); d.bar(x - s * 15, 5 + nar * 7, x + s * 17, -1 + nar * 2, 1.5, .8); } } const m = ramp(k, .26, .36); if (m > 0) for (let i = -5; i <= 5; i++) { const x = 64 + i * 7, y = 26 + Math.abs(i) * .5 - (1 - m) * 0; d.poly([[x - 3.6, y - 2], [x + 3.6, y - 2], [x, y + 5 * m]], 1); } if (nar && Math.floor(t * 24) & 1) d.each((x, y, v) => v ? v : hash2(x, y + off) > .93 ? .5 : 0);
  } else { const u = (k - P) / (1 - P); d.each((x, y) => y < 4 || y > 27 ? (((x + (y < 4 ? off : -off) + (y < 4 ? y : -y)) % 12 + 12) % 12 < 6 ? .85 : .08) : 0); const s = words(q, { max: q.sub ? 13 : 19, y: q.sub ? 5 : 6 }), z = ramp(u, 0, .16), j = u < .34 ? Math.round(Math.sin(t * 70) * 2 * (1 - u * 3)) : 0; if (z < 1) d.stamp(s, 64, 16, { s: mix(6, 1, out3(z)) }); else cutout(d, s, j, 0); if (u > .5 && (t * 5 % 1) < .16) d.fade(.35); }
});

A('milk', 2000, (d, t, k, q) => {
  // pours itself all over the screen. relief.
  q = D(q, 'MILK'); const tip = smooth(ramp(k, .04, .18)), end = smooth(ramp(k, .78, .9)), lvl = 33 - 34 * smooth(ramp(k, .16, .72)), a = 2.05 * tip * (1 - end), cx = 17, cy = 11, c = Math.cos(a), s = Math.sin(a), T = (x, y) => [cx + x * c - y * s, cy + x * s + y * c];
  say(d, q, { x0: 40, x1: 127, cut: false, v2: 1, sv: 1 }); const sf = x => lvl + Math.sin(x * .16 + t * 6) * 1.5 + Math.sin(x * .31 - t * 9) * .8; d.each((x, y, v) => { const h = sf(x); return y > h + 1.2 ? (v > .5 ? 0 : v > .2 ? .4 : .92) : y > h ? 1 : v; });
  if (tip > .5 && end < .5) { const m = T(5, -12), n = 3 + Math.sin(t * 22); for (let y = m[1]; y < lvl + 2; y++) for (let i = -n; i <= n; i++) d.px(m[0] + 3 + i * .6 + Math.sin(y * .5 - t * 18) * .8, y, .95); for (let i = 0; i < 7; i++) { const u = (t * 2.4 + i / 7) % 1; d.circle(m[0] + 3 + (hash(i) - .5) * 26 * u, lvl - 12 * u * (1 - u) * 4 * hash(i + 4), 1.1, 1, true); } }
  d.poly([T(-7, -8), T(7, -8), T(7, 11), T(-7, 11)].map(p => [p[0], p[1]]), 0); d.poly([T(-6, -7), T(6, -7), T(6, 10), T(-6, 10)], .95); d.poly([T(-6, -7), T(6, -7), T(3, -13), T(-3, -13)], .7); d.poly([T(-6, -1), T(6, -1), T(6, 6), T(-6, 6)], .34); const e = T(-2, 2), f = T(2.6, 2), g = T(0, 4.6); d.circle(e[0], e[1], 1.1, 1, true); d.circle(f[0], f[1], 1.1, 1, true); d.px(g[0], g[1], 1); d.px(g[0] + 1, g[1], 1);
});

A('chef', 2300, (d, t, k, q) => {
  q = D(q, 'PERFECT');
  // tastes it. thinks about it. kisses his fingers.
  const sip = ramp(k, .08, .22), think = k > .24 && k < .46, kiss = ramp(k, .46, .56), done = k > .56, x = 18, g = guy(d, x, 37, { s: 1.12, hat: 'chef', legs: null, face: done ? 'joy' : think ? 'flat' : k < .24 ? 'gulp' : 'shut', stache: think ? 3 : 1.6, t, turn: think ? Math.round(Math.sin(t * 7)) : 0, sq: done ? .04 * Math.sin(t * 20) * (1 - ramp(k, .56, .7)) : 0, arms: [done ? 2.6 : 2.2, null] });
  if (k < .3) { const u = Math.sin(clamp(sip, 0, 1) * Math.PI / 2), hx = mix(40, 28, u), hy = mix(30, 21, u); d.bar(hx, hy, hx + 9, hy + 8, .9, .9); d.oval(hx - 1, hy, 3.4, 2, 1, true); d.oval(hx - 1, hy - 1, 2.2, .8, .3, true); for (let i = 0; i < 3; i++) d.add(hx - 1 + Math.sin(t * 9 + i * 2) * 2, hy - 4 - i * 3 - (t * 9 % 3), .5); } else { const r = kiss < 1 ? kiss : 1, ax = mix(27, done ? 34 : 24, done ? out3(ramp(k, .56, .64)) : r), ay = mix(26, done ? 14 : 21, done ? out3(ramp(k, .56, .64)) : r); d.bar(25, 26, ax, ay, .8, .85); d.circle(ax, ay, 2, 1, true); if (done) for (let i = 0; i < 3; i++) d.line(ax + 1, ay - 1, ax + 3 + i, ay - 4 + i * 2, 1); }
  if (done) for (let i = 0; i < 6; i++) { const u = clamp((t - .56 * 2.3) * 1.4 - i * .1, 0, 1); if (u > 0 && u < 1) star(d, 36 + u * (14 + i * 15), 12 - Math.sin(u * 3) * 8 + i * 2.4, Math.round(3 * (1 - u)) + 1, 1 - u * .7); }
  if (q.text || q.sub) { if (k > .5) say(d, q, { x0: 40, x1: 127, max: 18, sy: Math.round((1 - back(ramp(k, .5, .66))) * 30) }); } if (think) for (let i = 0; i < 3; i++) if (Math.floor((k - .24) * 26) > i) d.circle(48 + i * 9, 17, 2, .9, true);
});

A('boil', 1800, (d, t, k, q) => {
  q = D(q, 'BOIL'); const r = Math.sin(t * 34) * 1.4 + Math.sin(t * 21), x = 19, jump = Math.abs(Math.sin(t * 13)) * 3.4; for (let i = 0; i < 22; i++) { const u = (t * (.5 + hash(i) * .6) + hash(i + 40)) % 1, bx = i < 9 ? x - 12 + hash(i + 3) * 24 + Math.sin(u * 9 + i) * 2 : 40 + hash(i + 3) * 88 + Math.sin(u * 9 + i) * 3, y = i < 9 ? 13 - u * 16 : 34 - u * 38, R = (1 + hash(i + 6) * 3) * Math.min(1, u * 3); d.circle(bx, y, R, .6 * (1 - u * .5)); if (R > 2) d.px(bx - 1, y - 1, .9); }
  fire(d, t, 7, { x0: 3, x1: 36 }); d.rect(x - 14, 14, 29, 14, 0); for (let y = 0; y < 12; y++) { const w = 13 - (y > 9 ? (y - 9) : 0); for (let i = -w; i <= w; i++) d.px(x + i, 15 + y, i < -w + 3 ? .85 : i < -w + 5 ? .65 : i > w - 4 ? .26 : .42); } d.rect(x - 14, 14, 29, 2, .95); d.rect(x - 18, 17, 4, 2, .8); d.rect(x + 15, 17, 4, 2, .5);
  for (const s of [-1, 1]) { d.rect(x + s * 4 - 1, 19, 3, 3, 1); d.px(x + s * 4 + (s > 0 ? 0 : 1), 20, 0); } d.oval(x + .5, 24, 3, 1.4, 0, true); d.poly([[x - 13, 12 - jump + r], [x + 14, 12 - jump - r], [x + 9, 8 - jump - r * .6], [x - 8, 8 - jump + r * .6]], .75); d.line(x - 13, 12 - jump + r, x + 14, 12 - jump - r, 1); d.circle(x + .5, 6 - jump, 1.8, 1, true); for (const s of [-1, 1]) { const u = (t * 3 + (s > 0 ? .5 : 0)) % 1; d.circle(x + s * (13 + u * 5), 12 - u * 9, 1.4 + u * 2, .7 * (1 - u), true); }
  say(d, q, { x0: 41, x1: 127, max: 19, dy: i => Math.round(Math.sin(t * 6 + i * 1.1) * 1.6) });
});

A('explode', 1900, (d, t, k, q) => {
  q = D(q, 'KABOOM');
  // swells, thinks better of it, too late
  const P = .36; if (k < P) { const u = k / P, s = .8 + u * u * .95 + Math.sin(t * 46) * .05 * u; guy(d, 64 + Math.sin(t * 52) * 2 * u, 31 + u * 7, { s, sq: .1 + u * .3, face: u < .4 ? 'gulp' : 'shock', arms: [2.9 + Math.sin(t * 30) * .5, .2 + Math.sin(t * 34) * .5] }); for (let i = 0; i < 5; i++) { const a = -2.6 + i * .5, r = 20 + (t * 40 + i * 9) % 14; d.line(64 + Math.cos(a) * r * 1.3, 16 + Math.sin(a) * r * .7, 64 + Math.cos(a) * (r + 5) * 1.3, 16 + Math.sin(a) * (r + 5) * .7, .6 * u); } if (u > .8) d.invert(); return; }
  const w = t - P * (k > 0 ? t / k : 1.9); if (w < .07 && !Dots.calm) { d.clear(1); return; } const R = 130 * Math.sqrt(w * 1.1); d.each((x, y) => { const r = Math.hypot(x - 64, (y - 16) * 1.25), n = noise(x * .14 + 5, y * .2 - w * 6), c = clamp(1.25 - w * 1.5, 0, 1); let v = 0; if (r < R && r > R - 9) v = 1 - (R - r) / 12; const q = c * 1.5 - r / (34 + w * 60) + n * .8 - .35; if (q > 0) v = Math.max(v, Math.min(1, q * 1.3)); return v * (1 - ramp(w, .9, 1.3)); });
  for (let i = 0; i < 46; i++) { const a = hash(i) * TAU, sp = 40 + hash(i + 9) * 110, x = 64 + Math.cos(a) * sp * w * 1.3, y = 16 + Math.sin(a) * sp * w * .8 + 46 * w * w - 12 * w, v = 1 - ramp(w, .5, 1.2); if (v > 0) { d.add(x, y, v); if (i % 3 === 0) { d.add(x + 1, y, v); d.add(x, y + 1, v * .7); d.add(x + 1, y + 1, v * .7); } } } if (q.text || q.sub) slam(d, q, ramp(w, .12, .26));
});

A('spin', 1700, (d, t, k, q) => {
  q = D(q, 'SPIN');
  const cx = 18, a = t * 9 * (1 - k * .45); d.each((x, y) => { const X = x - cx, Y = (y - 16) * 1.1, r = Math.hypot(X, Y), s = Math.sin(Math.atan2(Y, X) * 3 - r * .22 + a); return s > 0 ? clamp(.5 - r * .0032, .1, .5) * (r > 15 ? .72 : 0) : 0; });
  const w = Math.cos(t * 15 * (1 - k * .5)); d.circle(cx, 16, 15, 0, true); const s = scratch(32, 32); guy(s, 16, 31, { s: 1, face: 'dizzy', arms: [3.1, 0] }); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const u = (x - 16) / (Math.abs(w) < .15 ? .15 : w) + 16, v = s.get(Math.round(u), y); if (v > .04) d.px(cx - 16 + x, y, v); } for (let i = 0; i < 3; i++) { const b = t * 6 + i * TAU / 3; star(d, cx + Math.cos(b) * 11, 4 + Math.sin(b) * 2.4, 1, .95); }
  say(d, q, { x0: 36, x1: 127, max: 19 });
});

A('arrow', 1400, (d, t, k, q) => {
  q = D(q, 'SHOOT');
  const dir = q.dir || (/LEFT/.test(q.text || '') ? 'left' : /RIGHT/.test(q.text || '') ? 'right' : 'up'), chev = (x, y, s, v) => { for (let i = 0; i <= 9; i++) for (let j = 0; j < 4; j++) dir === 'up' ? (d.px(x - i, y + i * .8 + j, v), d.px(x + i, y + i * .8 + j, v)) : (d.px(x - s * (i * .8 + j), y - i, v), d.px(x - s * (i * .8 + j), y + i, v)); };
  if (dir === 'up') { for (const x of [12, 115]) for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i / 4) % 1; chev(x, 32 - u * 44, 1, .2 + .8 * Math.sin(u * Math.PI)); } say(d, q, { x0: 26, x1: 102, max: 19 }); }
  else { const s = dir === 'left' ? -1 : 1; for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i / 4) % 1; chev(s < 0 ? 44 - u * 44 : 84 + u * 44, 15.5, s, .15 + .85 * Math.sin(u * Math.PI)); } say(d, q, s < 0 ? { x0: 46, x1: 127, max: 19 } : { x0: 1, x1: 82, max: 19 }); }
});

A('extra', 2200, (d, t, k, q) => {
  // the ball has a baby
  q = D(q, 'EXTRA', 'BALL'); const inn = out3(ramp(k, 0, .2)), sw = ramp(k, .22, .42), sp = back(ramp(k, .42, .56)), x = mix(-14, 19, inn), hop = k > .58 ? Math.abs(Math.sin(t * 9)) * 5 : 0; for (let y = 30; y < 32; y++) for (let i = 0; i < 42; i++) d.px(i, y, y === 30 ? .5 : .15);
  if (k < .42) { const r = 9 + sw * 1.6 + Math.sin(t * 40) * sw * .6; pal(d, x, 29 - r, r, { look: k > .2 ? Math.round(Math.sin(t * 12)) : 1, mouth: sw > .3 ? 'o' : '', blink: sw > .8 }); if (sw > .5) d.line(x, 29 - r * 2, x, 29, 0); } else { const e = 9.5 * sp; pal(d, x - e, 21 - hop, mix(9, 7.6, ramp(k, .42, .56)), { look: 1 }); pal(d, x + e, 21 - (k > .58 ? Math.abs(Math.cos(t * 9)) * 5 : 0), mix(9, 7.6, ramp(k, .42, .56)), { look: -1 }); if (k < .56) for (let i = 0; i < 8; i++) star(d, x + Math.cos(i) * 20 * sp, 18 + Math.sin(i) * 12 * sp, 1, 1 - sp * .5); }
  if (k > .18) say(d, q, { x0: 42, x1: 127, max: 19, dy: i => k > .56 ? -Math.round(Math.max(0, Math.sin(t * 9 - i * .7)) * 2) : 0, n: Math.floor(ramp(k, .18, .5) * 14) });
});

A('tilt', 2600, (d, t, k, q) => {
  // the sign falls off one of its two nails
  q = D(q, 'TILT'); const s = scratch(88, 18), fs = s.fit(q.text || '', 80, 13), r = rowsOf(fs); s.rect(0, 0, 88, 18, .2); s.box(0, 0, 88, 18, 1); s.text(q.text || '', 45, Math.round((18 - r) / 2), { size: fs, align: 'c', v2: .85 }); const u = Math.max(0, t - .32), a = t < .32 ? Math.sin(t * 50) * .02 : .165 * (1 - Math.exp(-u * 1.9) * Math.cos(u * 9.5) * 1.5) + (t < .5 ? 0 : 0);
  d.stamp(s, 8, 4, { a: Math.max(-.05, a), px: 4, py: 3, over: true }); d.circle(8, 4, 1.4, 1, true); if (t > .32) { const y = 5 + 110 * u * u; d.circle(88 + u * 14, y, 1.4, 1, true); } else d.circle(88, 4, 1.4, 1, true);
  if (k > .3) { const z = Math.floor(t * 2) & 1; guy(d, 113, 31, { s: .9, face: 'dizzy', arms: [2.4, .7] }); star(d, 104 + (z ? 0 : 14), 4, 1, 1); star(d, 112, 2 + z, 1, .8); }
});

/* one portrait per pepper on the heat scale */
const PORTRAIT = [
  (d, x, y) => { for (const [o, r, v] of [[6, 6, .4], [-6, 6, .62], [0, 7, .56]]) d.oval(x + o, y + 1, r, 11, v, true); for (const o of [-8, -2, 5]) d.line(x + o, y - 6, x + o - 1, y + 4, .95); d.bar(x - 4, y - 10, x + 4, y - 10, 1, .3); d.bar(x, y - 11, x + 2, y - 15, 1.2, .95); },
  (d, x, y) => chile(d, x - 1, y - 9, 1.5, { len: 23, r: 8.4, tip: .1, fat: 1.2, bend: .15 }),
  (d, x, y) => chile(d, x - 7, y - 8, .86, { len: 25, r: 6.4, tip: .42, fat: 2.2, bend: .35 }),
  (d, x, y) => chile(d, x - 9, y - 9, .8, { len: 27, r: 4.4, tip: .42, fat: 2, bend: .2 }),
  (d, x, y) => chile(d, x - 11, y - 10, .32, { len: 34, r: 3.9, tip: .1, fat: 1.2, bend: 1.5 }),
  (d, x, y) => { chile(d, x - 7, y - 10, 1.9, { len: 17, r: 2.7, tip: .2 }); chile(d, x, y - 9, 1.45, { len: 21, r: 2.8, tip: .2, bend: .15 }); chile(d, x + 7, y - 10, 1.1, { len: 17, r: 2.7, tip: .2, bend: .3 }); },
  (d, x, y) => { d.oval(x, y - 1, 10, 8.4, .4, true); for (const o of [-6, 0, 6]) d.oval(x + o, y - 1, 4.6, 8.6, o ? .56 : .66, true); d.poly([[x - 7, y + 3], [x + 7, y + 3], [x + 2, y + 13], [x - 1, y + 12]], .5); for (const o of [-8, -2, 4]) d.line(x + o, y - 6, x + o, y + 2, 1); d.bar(x - 4, y - 9, x + 4, y - 9, 1, .3); d.bar(x, y - 9, x + 2, y - 14, 1.1, .95); },
  (d, x, y, t) => { const w = Math.sin(t * 5); d.oval(x, y - 5, 9.5, 8, .85, true); d.rect(x - 9, y - 5, 19, 12, .85); for (let i = -1; i < 2; i++) d.poly([[x + i * 6.4 - 3.4, y + 6], [x + i * 6.4 + 3.4, y + 6], [x + i * 6.4 + w, y + 12]], .85); d.oval(x - 4, y - 4, 2.2, 3, 0, true); d.oval(x + 4, y - 4, 2.2, 3, 0, true); d.oval(x, y + 3, 2, 2.8, 0, true); d.line(x - 7, y - 8, x - 7, y + 2, 1); d.bar(x - 3, y - 12, x + 3, y - 12, 1, .4); d.bar(x, y - 12, x + 2, y - 15, .9, .95); },
  (d, x, y, t) => { d.oval(x, y - 3, 9.6, 8, .4, true); for (const o of [-6, 0, 6]) d.oval(x + o, y - 3 + (o ? 0 : 1), 4.4, 7.6, .62, true); d.poly([[x - 6, y + 2], [x + 5, y + 2], [x + 3, y + 7], [x + 9, y + 12], [x + 1, y + 11], [x - 3, y + 7]], .7); for (let i = 0; i < 12; i++) d.px(x - 8 + hash(i) * 16, y - 8 + hash(i + 5) * 11, 1); d.line(x + 9, y + 12, x + 14, y + 13, 1); d.bar(x - 4, y - 11, x + 4, y - 11, 1, .3); d.bar(x, y - 11, x + 2, y - 15, 1, .95); },
  (d, x, y) => { d.oval(x, y - 1, 10, 9, .3, true); for (let i = 0; i < 9; i++) d.circle(x - 7 + (i % 3) * 7 + hash(i) * 2, y - 7 + Math.floor(i / 3) * 5.6, 3.3, .6 + hash(i + 3) * .3, true); d.poly([[x - 4, y + 6], [x + 4, y + 6], [x + 3, y + 13]], .55); for (let i = -4; i <= 4; i++) { d.px(x + i, y + i - 1, 0); d.px(x + i + 1, y + i - 1, 0); d.px(x + i, y - i - 1, 0); d.px(x + i + 1, y - i - 1, 0); } d.bar(x, y - 10, x + 3, y - 14, 1, .95); },
  (d, x, y, t) => { d.poly([[x - 3, y - 13], [x + 3, y - 13], [x + 3, y - 5], [x + 11, y + 11], [x - 11, y + 11], [x - 3, y - 5]], .22); d.poly([[x - 6, y + 2], [x + 7, y + 2], [x + 10, y + 10], [x - 10, y + 10]], .9); d.line(x - 3, y - 13, x - 3, y - 5, 1); d.line(x - 3, y - 5, x - 11, y + 11, 1); d.line(x + 3, y - 13, x + 3, y - 5, 1); d.line(x + 3, y - 5, x + 11, y + 11, 1); d.line(x - 11, y + 11, x + 11, y + 11, 1); d.rect(x - 5, y - 14, 11, 2, 1); for (let i = 0; i < 5; i++) { const u = (t * .8 + i / 5) % 1; d.circle(x - 4 + i * 2, y + 9 - u * 12, 1.2, 0); } d.rect(x - 3, y + 4, 2, 2, 0); d.rect(x + 2, y + 4, 2, 2, 0); d.rect(x - 2, y + 8, 5, 1, 0); },
];
A('rank', 2400, (d, t, k, q) => {
  const r = q.rank == null ? PP.rankOf(q.score || 0) : q.rank, name = q.name || (q.text && q.text.replace(/^NOW /, '')) || PP.RANKS[r][1], dr = bounce(ramp(k, 0, .3)), pop = ramp(k, .28, .4); fire(d, t, 15 * ramp(k, .2, .4), { v: .55 }); if (pop > 0 && pop < 1) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; d.line(18 + Math.cos(a) * 22 * pop, 16 + Math.sin(a) * 18 * pop, 18 + Math.cos(a) * 28 * pop, 16 + Math.sin(a) * 23 * pop, 1 - pop); }
  const s = scratch(40, 32); PORTRAIT[r](s, 17, 17, t); for (let y = 0; y < 32; y++) for (let x = 0; x < 40; x++) if (s.b[y * 40 + x] > .05) for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) d.px(x + f, y + e - (1 - dr) * 34, 0); for (let y = 0; y < 32; y++) for (let x = 0; x < 40; x++) if (s.b[y * 40 + x] > .05) d.px(x, y - (1 - dr) * 34, s.b[y * 40 + x]);
  if (k > .16) { const W = name.split(' '), two = W.length > 1; d.text('NOW', 83, 1, { size: two ? 's' : 'm', align: 'c', v: .9, cut: true }); if (two) { d.text(W[0], 83, 8, { size: d.fit(W[0], 92, 11), align: 'c', cut: true, v2: .75 }); d.text(W.slice(1).join(' '), 83, 21, { size: d.fit(W.slice(1).join(' '), 92, 11), align: 'c', cut: true, v2: .75 }); } else { const z = d.fit(name, 92, 15); d.text(name, 83, 10, { size: z, align: 'c', cut: true, v2: .75 }); d.text(comma(PP.RANKS[r][0]) + ' SHU', 83, 25, { size: 's', align: 'c', v: .95, cut: true }); } }
});

A('saved', 1500, (d, t, k, q) => {
  // a glove comes up out of the drain and throws it back
  q = D(q, 'GO GO GO'); const x = 17, c = .24, th = .42, up = out3(ramp(k, .1, c)), dn = ramp(k, .62, .8), hy = 34 - 15 * up + 5 * Math.sin(ramp(k, c, .33) * Math.PI) - 7 * Math.sin(ramp(k, .33, .5) * Math.PI) + 20 * dn, by = k < c ? mix(-6, 14, (k / c) ** 2) : k < .38 ? hy - 7 : hy - 7 - 260 * (k - .38) ** 1; if (by > -8) { if (k > .38) for (let i = 1; i < 9; i++) d.circle(x, by + i * 3, 2.6 * (1 - i / 10), .55 * (1 - i / 10), true); ball(d, x, by, 4.4); }
  const cl = k > c && k < .4; d.rect(x - 4, hy + 5, 9, 14, .45); d.rect(x - 6, hy + 4, 13, 3, 1); d.oval(x, hy + 1, 6.4, 4.4, .95, true); for (const [i, h] of [[-6, 6], [-2, 8], [2, 8], [6, 6]]) d.bar(x + i * (cl ? .9 : 1.15), hy, x + i * (cl ? .8 : 1.5), hy - h * (cl ? .75 : .9), 1.3, .95); for (const i of [-3, 1]) d.line(x + i, hy, x + i, hy + 3, .5);
  const W = String(q.text || '').split(' '); if (W.length === 3 && W[0].length < 4) { W.forEach((w, i) => { const u = ramp(k, .3 + i * .14, .4 + i * .14); if (u > 0) d.text(w, 50 + i * 31, (q.sub ? 4 : 9) + Math.round((1 - back(u)) * 16), { size: 13, align: 'c', cut: true, v: i === Math.floor(t * 9) % 3 || k < .7 ? 1 : .5, v2: i === Math.floor(t * 9) % 3 || k < .7 ? .75 : .4 }); }); if (q.sub && k > .4) d.text(q.sub, 84, 23, { size: d.width(q.sub, 'm') < 88 ? 'm' : 's', align: 'c', v: .9 }); } else if (k > .3) say(d, q, { x0: 34, x1: 127, max: 19 });
});

A('travel', 2400, (d, t, k, q) => {
  // down: the ball goes down a throat, one gulp at a time. up: it comes back faster than it went
  const down = q.to ? q.to !== 'l1' : !/BURP|UP/.test(q.text || ''), sp = t * 26, wob = (x, s) => { let r = 9 + Math.sin(x * .16 - sp * .3 * (down ? 1 : -1.6)) * 2.2 + noise(x * .2, s * 9 + 3) * 2; return r; }, u = down ? smooth(ramp(k, .02, .86)) : smooth(ramp(k, .22, .72)), bx = down ? mix(-12, 142, u) : mix(140, -14, u), cy = 16;
  for (let x = 0; x < 128; x++) { const g = Math.exp(-(((x - bx) / 11) ** 2)), r1 = wob(x, 1) + g * 4 - (down ? Math.exp(-(((x - bx + 20) / 8) ** 2)) * 7 : 0), r2 = wob(x + 40, 2) + g * 4 - (down ? Math.exp(-(((x - bx + 20) / 8) ** 2)) * 7 : 0), rib = Math.sin(x * .55 - sp * .35 * (down ? 1 : -1)) * .5 + .5; for (let y = 0; y < 32; y++) { const o = y - cy, r = o < 0 ? r1 : r2, a = Math.abs(o); if (a > r) d.b[y * 128 + x] = a - r < 1.2 ? .95 : clamp(.5 - (a - r) * .035, .12, .5) * (.45 + rib * .75); } }
  if (down) { for (let i = 0; i < 7; i++) { const z = bx + 14 + i * 7 + hash(i) * 6; d.circle(z, cy + Math.sin(i * 2 + t * 7) * 5, 1, .5, true); } } else for (let i = 0; i < 26; i++) { const z = bx + 8 + hash(i) * 70, y = cy + (hash(i + 4) - .5) * 15; d.circle(z, y, 1 + hash(i + 8) * 2.4, .7); }
  pal(d, bx, cy, 6.4, { look: down ? 1 : -1, mouth: 'o' }); const W = down ? D(q, 'GULP') : D(q, 'BUUURP'), a = down ? k > .4 : k > .5; if (a && (W.text || W.sub)) say(d, W, { max: 18, dy: i => Math.round(Math.sin(t * 11 - i) * 1.6) });
});

/* ---- shows the cabinet itself uses ---- */
A('bonus', 3400, (d, t, k, q) => {
  // adds up the ball: one line at a time, then the multiplier, then the total runs up
  const L = [['BONUS', q.base || 0]].concat(q.lines || []).filter(l => l[1]), n = L.length, T = q.total || 0, each = Math.min(.5, 1.5 / Math.max(1, n)), i = Math.floor(t / each); if (q.tilted) { d.text('NO BONUS', 64, 6, { size: 'l', align: 'c' }); d.text('YOU TILTED IT', 64, 23, { size: 's', align: 'c', v: .8 }); return; } if (!T) { guy(d, 16, 31, { face: 'flat', arms: [2.4, .7], t }); d.text('BALL ' + (q.ball || 1), 80, 3, { size: 'l', align: 'c', v2: .7 }); d.text('BETTER LUCK', 80, 22, { size: 'm', align: 'c', v: .8 }); return; }
  if (i < n) { const [nm, v] = L[i], u = ramp(t - i * each, 0, .12); d.text(nm, 64, 3 - Math.round((1 - u) * 10), { size: d.fit(nm, 124, 11), align: 'c', v2: .7 }); d.text(comma(v), 64, 19, { size: 11, align: 'c', n: 99 }); for (let j = 0; j < n; j++) d.rect(64 - n * 2 + j * 4, 31, 2, 1, j <= i ? 1 : .3); return; }
  const u = t - n * each, xk = (q.x || 1) > 1; if (xk && u < .55) { const s = scratch(); s.text(q.x + 'X', 64, 4, { size: 24, align: 'c', v2: .7 }); d.stamp(s, 64, 16, { s: mix(3.4, 1, out3(ramp(u, 0, .2))) }); return; } const w = u - (xk ? .55 : 0), c = smooth(ramp(w, 0, .7)), v = T * c; d.text('BALL BONUS', 64, 1, { size: 'm', align: 'c', v: .8 }); const z = d.fit(comma(T), 122, 19), h = rowsOf(z); if (c >= 1) for (let j = 0; j < 9; j++) { const g = Math.floor(t * 3 + j * .3); spark(d, hash(g + j * 7) * 128, 10 + hash(g * 3 + j) * 20, (t * 3 + j * .3) % 1); } d.text(comma(v), 64, 11 + Math.round((19 - h) / 2), { size: z, align: 'c', v2: .65, cut: true });
});
A('ball', 1300, (d, t, k, q) => { const x = mix(-10, 24, out3(ramp(k, 0, .35))), h = Math.abs(Math.sin(ramp(k, .35, .8) * 9)) * 9 * (1 - ramp(k, .35, .8)); for (let i = 0; i < 128; i++) d.px(i, 30, .35); pal(d, x, 20 - h, 9, { look: k > .4 ? 1 : 0, blink: k > .6 && k < .68 }); d.text('BALL ' + (q.ball || 1), 82, q.sub ? 3 : 8, { size: q.sub ? 14 : 15, align: 'c', v2: .65, n: Math.floor(ramp(k, .1, .4) * 8) }); if (q.sub) d.text(q.sub, 84, 21, { size: 'm', align: 'c', v: .85 }); });

/* ================================================================== *
 *  THE DISPLAY: what to show, and when
 * ================================================================== */
const HEAT = [[0, 'MILD'], [.3, 'MEDIUM'], [.55, 'HOT'], [.78, 'EXTRA HOT'], [.97, 'REGRETTABLE']];
class DMD {
  constructor(cv, o = {}) { this.d = new Dots(); this.panel = cv ? new DotPanel(cv, this.d, o.color) : null; this.cur = null; this.q = []; this.t = 0; this.acc = 1; this.stat = ''; this.statT = 0; this.shown = 0; this.pullV = 0; this.attractList = null; this.hold = null; this.own = {}; this.waitT = 0; }
  color(c) { if (this.panel) this.panel.color(c || '#ff8a1f'); }
  size(w, h) { this.panel.size(w, h); this.acc = 1; }
  reset() { this.cur = null; this.q.length = 0; this.hold = null; this.shown = 0; this.pullV = 0; this.waitT = 0; this.acc = 1; }
  /* {text, sub, anim, ms, pri}. Higher pri cuts in, the rest wait their turn for a moment. */
  show(e) {
    const a = e.anim && PP.anims[e.anim], s = { e, a, ms: e.ms || (a && a.ms) || 1500, pri: e.pri == null ? 4 : e.pri, t: 0, at: this.t }; const c = this.cur;
    if (!c || s.pri >= c.pri || c.t * 1000 > c.ms * .8) { if (c && c.pri > s.pri && c.t * 1000 < c.ms) this.q.push(s); else this.cur = s; } else { this.q.push(s); if (this.q.length > 3) { this.q.sort((x, y) => y.pri - x.pri || x.at - y.at); this.q.length = 3; } }
  }
  /* everything in game.out that belongs on the display */
  handle(e, game) {
    switch (e.t) {
      case 'dmd': this.show(e); break;
      case 'travel': this.q.length = 0; this.cur = null; this.show({ anim: 'travel', to: e.to, text: e.to === 'l1' ? 'BUUURP' : 'GULP', ms: 2400, pri: 9 }); break;
      case 'bonus': this.q.length = 0; if (this.cur && this.cur.pri < 9) this.cur = null; this.show(Object.assign({ anim: 'bonus', ms: e.total ? 3400 : 1600, pri: 8, ball: game && game.ball }, { lines: e.lines, base: e.base, x: e.x, total: e.total, tilted: e.tilted })); break;
      case 'rank': if (e.rank < 2) break; this.q = this.q.filter(q => q.e.anim !== 'rank'); this.show({ anim: 'rank', rank: e.rank, name: e.name, pri: e.rank > 5 ? 7 : 5, ms: e.rank > 5 ? 2600 : 1500 }); break; // the first steps come fast, so they are short
      case 'saved': this.show({ anim: 'saved', text: 'GO GO GO', sub: 'BALL SAVED', pri: 7 }); break;
      case 'ball': if (game && game.ball !== this.lastBall) { this.lastBall = game.ball; this.show({ anim: 'ball', ball: e.ball, sub: e.ball === e.of ? 'LAST ONE' : 'OF ' + e.of, ms: 1300, pri: 3 }); } this.waitT = 0; break;
      case 'mult': if (e.x > 1) this.show({ text: e.x + 'X', sub: 'EVERYTHING', ms: 1000, pri: 3 }); break;
    }
  }
  /* is a big show on? (the app keeps quiet things for later) */
  get busy() { return !!this.cur; }
  frame(dt, game) {
    this.t += dt; const c = this.cur; if (c) { c.t += dt; if (c.t * 1000 >= c.ms) { this.cur = null; while (this.q.length && !this.cur) { this.q.sort((x, y) => y.pri - x.pri || x.at - y.at); const n = this.q.shift(); if (this.t - n.at < 3.2) { n.t = 0; this.cur = n; } } } }
    if (this.hold) this.hold.t += dt; this.acc += dt; if (this.acc < .029) return; this.acc = 0; this.paint(game); if (this.panel) this.panel.draw();
  }
  paint(game) {
    const d = this.d.clear(), c = this.cur, pulling = game && game.pulling; if (c && !(pulling && c.pri < 6)) return this.play(d, c); if (this.hold) return this.hold.draw(d, this.hold.t, this); if (!game || !game.cur) return this.idle(d); if (game.phase === 'play' && game.ready && !game.tilted) return this.plunger(d, game); this.waitT = 0; this.score(d, game);
  }
  play(d, c) {
    const a = c.a, t = c.t, k = clamp(t * 1000 / c.ms, 0, 1); if (!a) { const fl = t < .5 && Math.floor(t * 14) & 1; say(d, c.e, { cut: false }); if (fl) d.fade(.35); return; }
    try { d.spoke = 0; if (a.own == null && c.e.text != null && this.own[c.e.anim] == null) this.own[c.e.anim] = this.speaks(a, c); a.draw(d, t, k, c.e); if (a.own == null && this.own[c.e.anim] === false) say(d, c.e); } catch (err) { if (!a.bad) { a.bad = true; console.error('dot display animation ' + c.e.anim, err); } d.clear(); say(d, c.e, { cut: false }); }
  }
  /* does this animation print its own words? If not, the display prints them on top. */
  speaks(a, c) { const s = new Dots(); for (let i = 0; i < 10; i++) a.draw(s.clear(), i / 10 * c.ms / 1000, i / 10, c.e); return s.spoke > 0; }
  /* ---- the live score ---- */
  score(d, game) {
    const s = game.score || 0, df = s - this.shown; if (Math.abs(df) < 10 || df < 0) this.shown = s; else this.shown += Math.ceil(df * .3 / 10) * 10; const v = this.shown > s ? s : this.shown, str = comma(v), z = d.fit(comma(s), 125, 21), h = rowsOf(z), up = Math.round(h * .16); d.text(str, 64, Math.round((21 - h) / 2) + 1, { size: z, align: 'c', v: 1, v2: .6, dy: i => str[i] === ',' ? -up : 0 }); // commas sit up a little, clear of the line below
    if (this.t - this.statT > .25) { this.statT = this.t; let q = ''; try { q = game.cur.rules.status ? String(game.cur.rules.status() || '') : ''; } catch (e) { q = ''; } if (q !== this.stat) { this.stat = q; this.statAt = this.t; } }
    const ph = this.t % 9, st = this.stat && (ph < 6 || this.t - (this.statAt || 0) < 3); if (st) { const m = d.width(this.stat, 'm') <= 126 ? 'm' : 's'; d.text(this.stat, 64, m === 'm' ? 23 : 24, { size: m, align: 'c', v: .85 }); }
    else { const M = [game.mult > 1 ? game.mult + 'X POINTS' : '', game.bonusX > 1 ? 'BONUS ' + game.bonusX + 'X' : ''].filter(Boolean)[0]; d.text('BALL ' + game.ball, M ? 1 : 64, 23, { size: 'm', align: M ? 'l' : 'c', v: .75 }); if (M) d.text(M, 127, 23, { size: 'm', align: 'r', v: .95 }); }
    if (game.saveT > game.t && game.phase === 'play' && !game.fresh) { const w = clamp((game.saveT - game.t) / 9, 0, 1) * 62; for (let i = 0; i < w; i++) { d.px(63 - i, 31, .5); d.px(64 + i, 31, .5); } } // the ball is still safe while this line lasts
  }
  /* ---- waiting on the plunger ---- */
  plunger(d, game) {
    const p = game.pulling ? game.power() : 0; this.pullV += (p - this.pullV) * .6; this.waitT += .033; const v = this.pullV, t = this.t; if (!game.pulling) { if (game.score > 0 && this.waitT > 3 && this.waitT % 7 > 4.4) return this.score(d, game); }
    const px = 5 + v * 12; for (let i = 0; i < 7; i++) { const x = mix(px + 3, 25, i / 6); d.line(x, 11, x + 1.4, 20, .65); } d.rect(px - 4, 10, 4, 12, .9); d.rect(px, 13, 3, 6, .6); d.rect(25, 9, 3, 14, .95); ball(d, 34, 16, 5);
    if (!game.pulling) { const b = t % 1 < .62; for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; d.line(43 + u * 9, 12, 46 + u * 9, 15.5, .7 * (1 - u)); d.line(46 + u * 9, 15.5, 43 + u * 9, 19, .7 * (1 - u)); } if (b) { d.text('HOLD', 91, 4, { size: 11, align: 'c' }); } else d.text('HOLD', 91, 4, { size: 11, align: 'c', v: .5 }); d.text('THEN LET GO', 91, 21, { size: 's', align: 'c', v: .85 }); return; }
    let n = HEAT[0][1]; for (const [a, s] of HEAT) if (v >= a) n = s; const sh = v > .95 ? Math.round(Math.sin(t * 60)) : 0; for (let i = 0; i < 17; i++) { const on = i / 17 < v, x = 44 + i * 5, h = 4 + i * .62; d.rect(x, 16 - h, 4, h + 1, on ? .45 + .55 * i / 16 : .13); } d.text(n, 86 + sh, 21, { size: 'm', align: 'c', bold: d.width(n, 'm', true) < 84 }); if (v > .9) fire(d, t, 9 * (v - .9) * 10, { x0: 42, x1: 128, v: .5 });
  }
  /* ---- nobody is playing ---- */
  idle(d) { const L = this.attractList; if (!L || !L.length) { say(d, { text: 'PEPPER', sub: 'PINBALL' }, { cut: false }); return; } let T = L.reduce((a, q) => a + q.ms, 0), t = this.t * 1000 % T, i = 0; while (t >= L[i].ms) { t -= L[i].ms; i++; } const e = L[i], c = this._id && this._id.e === e ? this._id : (this._id = { e, a: e.anim && PP.anims[e.anim], ms: e.ms }); c.t = t / 1000; if (e.draw) e.draw(d, c.t, t / e.ms); else this.play(d, c); }
}
Object.assign(PP, { Dots, DotPanel, DMD });
/* parts for anyone who wants to make a new show */
PP.dots = { guy, chile, ball, pal, star, spark, fire, rays, bolt, coin, say, words, cutout, scratch, noise, hash, portrait: (d, r, x, y, t = 0) => PORTRAIT[r](d, x, y, t), ramp, smooth, out3, back, bounce, comma, rowsOf };
})(typeof globalThis !== 'undefined' ? globalThis : this);
