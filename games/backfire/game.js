(function(){"use strict";
"use strict";
// ============================================================
// BACKBURN — util.ts : math, noise, color, palette
// Jalapeño Seed Productions
// ============================================================
const TAU = Math.PI * 2;
const ZOOM = 1.5; // screen px per world unit (ground plane)
const PITCH = 0.74; // vertical squash of the ground plane (3/4 view)
function clamp(v, a = 0, b = 1) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth01(t) { return t * t * (3 - 2 * t); }
function rand(a = 0, b = 1) { return a + (b - a) * Math.random(); }
function randi(a, b) { return Math.floor(rand(a, b + 1)); }
function chance(p) { return Math.random() < p; }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI)
    d -= TAU; if (d < -Math.PI)
    d += TAU; return d; }
function norm3(x, y, z) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
class RNG {
    constructor(seed) { this.s = (seed >>> 0) || 1; }
    next() { let t = (this.s += 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }
    pick(a) { return a[Math.floor(this.next() * a.length)]; }
}
function hash2(x, y, s = 0) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}
function hash3(x, y, z, s = 0) { return hash2(x + Math.imul(z | 0, 7919), y - Math.imul(z | 0, 104729), s); }
function vnoise(x, y, s = 0) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = smooth01(x - xi), v = smooth01(y - yi);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s = 0, oct = 4) {
    let sum = 0, amp = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) {
        sum += amp * vnoise(x * f, y * f, s + i * 31);
        n += amp;
        amp *= 0.5;
        f *= 2.03;
    }
    return sum / n;
}
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function pack(r, g, b) {
    r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
    g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
    b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
    return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}
function rgbStr(c, a = 1) { return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function ctx2d(c, rf = false) {
    const x = c.getContext('2d', rf ? { willReadFrequently: true } : undefined);
    x.imageSmoothingEnabled = false;
    return x;
}
// ---- Palette: Backdraft × TF2 × Infantry Online × Jet Set Radio × Tomb Raider ----
const PAL = {
    // Backdraft: hot whites, sodium oranges, smoke blacks, steel-teal night
    fireWhite: hex('#fff6d8'), fireYellow: hex('#ffd34a'), fireOrange: hex('#ff7a1a'), fireRed: hex('#d0301a'), fireDeep: hex('#5a1408'),
    smoke: hex('#1c1a1e'), steelTeal: hex('#2e5560'), night: hex('#0b1418'),
    // TF2: warm painterly reds / tans / blus
    tf2Red: hex('#b8383b'), tf2Blu: hex('#5885a2'), tf2Tan: hex('#d8c08a'), tf2Brown: hex('#6b4a2e'), tf2Cream: hex('#efe3c2'), tf2Dark: hex('#2b2018'),
    // Infantry Online: military olives + phosphor HUD green
    infGreen: hex('#3d4a2a'), infOlive: hex('#5e6436'), infSteel: hex('#59636b'), infHud: hex('#8fd16a'),
    // Jet Set Radio: graffiti-saturated
    jsrMagenta: hex('#ff3fa4'), jsrCyan: hex('#3ff2ff'), jsrLime: hex('#b6ff3a'), jsrYellow: hex('#ffe23f'), jsrPurple: hex('#7a3cff'), jsrBlue: hex('#2a6aff'),
    // Tomb Raider: earth, moss, stone, gold
    trMoss: hex('#4f5f2c'), trStone: hex('#8a8170'), trEarth: hex('#6e5434'), trJungle: hex('#2c4220'), trGold: hex('#c9a24a'),
    white: hex('#ffffff'), black: hex('#000000'),
};
const COL = {
    red: '#e8403a', heart: '#ff2a4a', gold: '#ffd34a', cyan: '#3ff2ff', magenta: '#ff3fa4', lime: '#b6ff3a', white: '#fff6e8',
    ink: '#120c10', navy: '#16203a', field: '#2f7a36', dirt: '#b8763a', cream: '#efe3c2', orange: '#ff7a1a', hud: '#8fd16a', blu: '#5885a2',
};

"use strict";
// ============================================================
// audio.ts — fully synthesized SFX + funky chiptune sequencer
// ============================================================
class SoundSys {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.music = false;
        this.nextT = 0;
        this.step = 0;
        this.intensity = 1;
    }
    init() {
        if (this.ctx) {
            if (this.ctx.state === 'suspended')
                this.ctx.resume();
            return;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC)
            return;
        const c = this.ctx = new AC();
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 4;
        comp.connect(c.destination);
        this.master = c.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(comp);
        this.sfx = c.createGain();
        this.sfx.gain.value = 0.9;
        this.sfx.connect(this.master);
        this.mus = c.createGain();
        this.mus.gain.value = 0.32;
        this.mus.connect(this.master);
        const len = c.sampleRate * 2;
        this.nbuf = c.createBuffer(1, len, c.sampleRate);
        const d = this.nbuf.getChannelData(0);
        for (let i = 0; i < len; i++)
            d[i] = Math.random() * 2 - 1;
        // fire bed (brown-ish rumble)
        const fs = c.createBufferSource();
        fs.buffer = this.nbuf;
        fs.loop = true;
        const fl = c.createBiquadFilter();
        fl.type = 'lowpass';
        fl.frequency.value = 520;
        this.fireG = c.createGain();
        this.fireG.gain.value = 0;
        fs.connect(fl);
        fl.connect(this.fireG);
        this.fireG.connect(this.sfx);
        fs.start();
        // backburner stream (hiss + roar)
        const ss = c.createBufferSource();
        ss.buffer = this.nbuf;
        ss.loop = true;
        this.streamF = c.createBiquadFilter();
        this.streamF.type = 'bandpass';
        this.streamF.frequency.value = 1300;
        this.streamF.Q.value = 0.6;
        this.streamG = c.createGain();
        this.streamG.gain.value = 0;
        ss.connect(this.streamF);
        this.streamF.connect(this.streamG);
        this.streamG.connect(this.sfx);
        ss.start(0, 0.7);
        const ro = c.createOscillator();
        ro.type = 'sawtooth';
        ro.frequency.value = 55;
        const rl = c.createBiquadFilter();
        rl.type = 'lowpass';
        rl.frequency.value = 180;
        this.roarG = c.createGain();
        this.roarG.gain.value = 0;
        ro.connect(rl);
        rl.connect(this.roarG);
        this.roarG.connect(this.sfx);
        ro.start();
    }
    get now() { return this.ctx ? this.ctx.currentTime : 0; }
    toggleMute() { this.muted = !this.muted; if (this.master)
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.now, 0.05); }
    tone(type, f0, f1, dur, vol, when = 0, dest = null) {
        const c = this.ctx;
        if (!c)
            return;
        const t = c.currentTime + when;
        this.toneAt(type, f0, f1, dur, vol, t, dest || this.sfx);
    }
    toneAt(type, f0, f1, dur, vol, t, dest) {
        const c = this.ctx;
        const o = c.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        if (f1 !== f0)
            o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(dest);
        o.start(t);
        o.stop(t + dur + 0.02);
    }
    noise(dur, vol, type, f0, f1, q = 1, when = 0, dest = null) {
        const c = this.ctx;
        if (!c)
            return;
        this.noiseAt(dur, vol, type, f0, f1, q, c.currentTime + when, dest || this.sfx);
    }
    noiseAt(dur, vol, type, f0, f1, q, t, dest) {
        const c = this.ctx;
        const s = c.createBufferSource();
        s.buffer = this.nbuf;
        const f = c.createBiquadFilter();
        f.type = type;
        f.Q.value = q;
        f.frequency.setValueAtTime(f0, t);
        if (f1 !== f0)
            f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f);
        f.connect(g);
        g.connect(dest);
        s.start(t, Math.random() * 1.5, dur + 0.05);
    }
    // ---- UI (Zelda-ish square blips) ----
    ui() { this.tone('square', 880, 880, 0.05, 0.08); }
    confirm() { this.tone('square', 660, 660, 0.06, 0.09); this.tone('square', 990, 990, 0.1, 0.09, 0.06); this.tone('square', 1320, 1320, 0.12, 0.07, 0.12); }
    type() { this.tone('square', 1250 + Math.random() * 150, 1250, 0.02, 0.035); }
    // ---- gameplay ----
    flare() { this.tone('sawtooth', 1400, 160, 0.4, 0.12); this.noise(0.18, 0.3, 'highpass', 3000, 900); this.tone('sine', 220, 90, 0.15, 0.25); }
    boom(s = 1) { this.noise(0.9 * s + 0.2, 0.75 * Math.min(1, s), 'lowpass', 2600, 90, 1); this.tone('sine', 120, 28, 0.7 * s, 0.7 * Math.min(1, s)); this.noise(0.1, 0.3, 'highpass', 5000, 2000); }
    hit() { this.tone('square', 520, 140, 0.07, 0.09); }
    sizzle() { this.noise(0.55, 0.3, 'highpass', 7000, 2600, 0.6); this.tone('triangle', 900, 220, 0.25, 0.08); }
    hurt() { this.tone('sawtooth', 300, 70, 0.32, 0.22); this.noise(0.16, 0.3, 'lowpass', 1800, 300); }
    pickup() { [660, 880, 1320].forEach((f, i) => this.tone('square', f, f, 0.08, 0.08, i * 0.055)); }
    heart() { [523, 659, 784, 1046].forEach((f, i) => this.tone('triangle', f, f, 0.14, 0.14, i * 0.07)); }
    rescue() { [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => this.tone('square', f, f, 0.09, 0.07, i * 0.07)); }
    roll() { this.noise(0.28, 0.25, 'bandpass', 500, 2400, 1.4); }
    ignite() { this.noise(0.4, 0.35, 'lowpass', 400, 2500, 0.8); }
    siren() { for (let i = 0; i < 3; i++) {
        this.tone('sine', 680, 1080, 0.42, 0.09, i * 0.86);
        this.tone('sine', 1080, 680, 0.42, 0.09, i * 0.86 + 0.43);
    } }
    collapse() { this.noise(1.6, 0.6, 'lowpass', 700, 50, 0.8); this.tone('sine', 70, 24, 1.3, 0.5); for (let i = 0; i < 6; i++)
        this.noise(0.08, 0.2, 'bandpass', 1500 + Math.random() * 2000, 600, 2, 0.1 + i * 0.12); }
    plane() { this.tone('sawtooth', 70, 95, 4.0, 0.12); this.tone('sawtooth', 72, 98, 4.0, 0.1); this.noise(4.0, 0.25, 'lowpass', 300, 900, 0.7); }
    splash() { this.noise(2.0, 0.4, 'lowpass', 3000, 400, 0.5); }
    enemyShoot() { this.tone('sawtooth', 400, 900, 0.18, 0.08); this.noise(0.15, 0.15, 'bandpass', 800, 2000, 2); }
    charge() { this.tone('sawtooth', 90, 300, 0.6, 0.14); }
    crackle(level) {
        if (!this.ctx || level <= 0)
            return;
        if (Math.random() < level * 0.6)
            this.noise(0.015 + Math.random() * 0.035, 0.1 + 0.18 * level * Math.random(), 'highpass', 1800 + Math.random() * 3500, 1500, 1);
    }
    setLoops(fire, stream) {
        if (!this.ctx)
            return;
        const t = this.now;
        this.fireG.gain.setTargetAtTime(Math.min(0.55, fire * 0.55), t, 0.25);
        this.streamG.gain.setTargetAtTime(stream * 0.32, t, 0.03);
        this.roarG.gain.setTargetAtTime(stream * 0.16, t, 0.05);
        this.streamF.frequency.setTargetAtTime(1100 + Math.random() * 500, t, 0.05);
    }
    identSeed() { this.tone('sine', 1800, 900, 0.12, 0.12); this.tone('sine', 1500, 700, 0.1, 0.08, 0.25); }
    identSprout() { [392, 523, 659, 784].forEach((f, i) => this.tone('triangle', f, f * 1.01, 0.22, 0.1, i * 0.09)); }
    identSizzle() { this.noise(1.0, 0.25, 'highpass', 6000, 3000, 0.6); [523, 659, 784, 1046].forEach(f => this.tone('square', f, f, 0.9, 0.035, 0.05)); this.tone('sine', 130, 130, 0.9, 0.12, 0.05); }
    // ---- Music: JSR-ish breakbeat funk in E minor ----
    startMusic(intensity = 1) { if (!this.ctx)
        return; this.intensity = intensity; if (!this.music) {
        this.music = true;
        this.nextT = this.ctx.currentTime + 0.1;
        this.step = 0;
    } }
    stopMusic() { this.music = false; }
    updateMusic() {
        if (!this.music || !this.ctx)
            return;
        const S16 = 60 / 118 / 4;
        while (this.nextT < this.ctx.currentTime + 0.15) {
            this.playStep(this.step, this.nextT, S16);
            this.nextT += S16;
            this.step = (this.step + 1) % 64;
        }
    }
    midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    playStep(s, t, S16) {
        const st = s % 16, bar = (s >> 4) & 3, I = this.intensity, d = this.mus;
        const KICK = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0];
        const SNR = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2];
        const HAT = [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 2, 0];
        const ROOT = [40, 40, 43, 38];
        const BASS = [0, -1, 0, 12, -1, 0, -1, 10, 0, -1, 7, -1, 12, -1, 10, 7];
        if (I >= 0.5) {
            if (KICK[st])
                this.toneAt('sine', 150, 40, 0.16, 0.55, t, d);
            if (SNR[st]) {
                this.noiseAt(SNR[st] === 2 ? 0.05 : 0.13, SNR[st] === 2 ? 0.08 : 0.28, 'bandpass', 1900, 1500, 0.8, t, d);
                this.toneAt('triangle', 230, 160, 0.07, 0.12, t, d);
            }
            if (HAT[st])
                this.noiseAt(HAT[st] === 2 ? 0.12 : 0.03, 0.06, 'highpass', 8000, 8000, 1, t, d);
        }
        const b = BASS[st];
        if (b >= 0)
            this.toneAt('sawtooth', this.midi(ROOT[bar] + b), this.midi(ROOT[bar] + b) * 0.995, S16 * 0.9, 0.12, t, d);
        if (I >= 1 && (st === 2 || st === 10 || (st === 7 && bar === 3))) {
            for (const iv of [12, 15, 19, 22])
                this.toneAt('square', this.midi(ROOT[bar] + iv), this.midi(ROOT[bar] + iv), 0.09, 0.025, t, d);
        }
        if (I >= 1.5 && st % 2 === 0) {
            const ARP = [24, 27, 31, 34, 31, 27, 24, 22];
            const m = ROOT[bar] + ARP[(st / 2 + bar) % 8];
            this.toneAt('square', this.midi(m), this.midi(m), 0.07, 0.02, t, d);
        }
    }
}
const SND = new SoundSys();

"use strict";
const MATS = [null];
function M(h, metal = 0, emit = 0) { MATS.push({ c: hex(h), metal, emit }); return MATS.length - 1; }
class VModel {
    constructor(w, d, h) {
        this.w = w;
        this.d = d;
        this.h = h;
        this.data = new Uint8Array(w * d * h);
    }
    inb(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.d && z < this.h; }
    set(x, y, z, m) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (this.inb(x, y, z))
        this.data[x + this.w * (y + this.d * z)] = m; }
    get(x, y, z) { return this.inb(x, y, z) ? this.data[x + this.w * (y + this.d * z)] : 0; }
    box(x0, y0, z0, x1, y1, z1, m) {
        for (let z = z0; z <= z1; z++)
            for (let y = y0; y <= y1; y++)
                for (let x = x0; x <= x1; x++)
                    this.set(x, y, z, m);
    }
    ell(cx, cy, cz, rx, ry, rz, m) {
        for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++)
            for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
                for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
                    const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
                    if (q <= 1) {
                        const mm = typeof m === 'function' ? m(x, y, z) : m;
                        if (mm >= 0)
                            this.set(x, y, z, mm);
                    }
                }
    }
    cyl(cx, cy, z0, z1, r, m) {
        for (let z = z0; z <= z1; z++)
            for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
                for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
                    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r)
                        this.set(x, y, z, m);
    }
    line(x0, y0, z0, x1, y1, z1, m) {
        const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0))) + 1;
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            this.set(lerp(x0, x1, t), lerp(y0, y1, t), lerp(z0, z1, t), m);
        }
    }
}
const NB = 64; // view-angle buckets for impostors
const LV = norm3(-0.55, 0.42, 0.72);
const VV = norm3(0, 0.68, 0.73);
const HV = norm3(LV[0] + VV[0], LV[1] + VV[1], LV[2] + VV[2]);
const ENV_LO = [110, 48, 20], ENV_HI = [140, 205, 220];
class Stack {
    constructor(m, sc = 1, ao = true, pitch = PITCH, zoom = ZOOM) {
        this.m = m;
        this.sc = sc;
        this.ao = ao;
        this.pitch = pitch;
        this.zoom = zoom;
        this.hasEmit = false;
        this.A = [];
        this.E = [];
        this.F = [];
        this.X = [];
        this.atX = null;
        this.D = [];
        this.atD = null;
        this.atE = null;
        this.atF = null;
        const { w, d, h } = m;
        const n = w * d * h;
        this.nrm = new Float32Array(n * 3);
        this.used = new Uint8Array(h);
        for (let z = 0; z < h; z++)
            for (let y = 0; y < d; y++)
                for (let x = 0; x < w; x++) {
                    const i = x + w * (y + d * z);
                    const mi = m.data[i];
                    if (!mi)
                        continue;
                    this.used[z] = 1;
                    if (MATS[mi].emit > 0)
                        this.hasEmit = true;
                    let nx = 0, ny = 0, nz = 0;
                    for (let dz = -1; dz <= 1; dz++)
                        for (let dy = -1; dy <= 1; dy++)
                            for (let dx = -1; dx <= 1; dx++) {
                                if (!dx && !dy && !dz)
                                    continue;
                                if (!m.get(x + dx, y + dy, z + dz)) {
                                    nx += dx;
                                    ny += dy;
                                    nz += dz;
                                }
                            }
                    const l = Math.hypot(nx, ny, nz);
                    if (l < 0.01) {
                        nz = 1;
                    }
                    else {
                        nx /= l;
                        ny /= l;
                        nz /= l;
                    }
                    this.nrm[i * 3] = nx;
                    this.nrm[i * 3 + 1] = ny;
                    this.nrm[i * 3 + 2] = nz;
                }
        this.r = Math.sqrt(w * w + d * d) / 2 * zoom * sc;
        this.IW = Math.ceil(this.r * 2) + 4;
        this.IH = Math.ceil(this.r * 2 * pitch + h * sc) + 4;
        this.ox = Math.round(this.IW / 2);
        this.oy = Math.round(this.IH - this.r * pitch - 2);
    }
    bucket(psi) { let b = Math.round(psi / TAU * NB) % NB; if (b < 0)
        b += NB; return b; }
    /** kind 0 = lit albedo, 1 = emission (non-emissive voxels black → occluder), 2 = white flash */
    get(kind, psi) {
        const b = this.bucket(psi);
        const arr = kind === 0 ? this.A : kind === 1 ? this.E : kind === 2 ? this.F : kind === 3 ? this.X : this.D;
        let c = arr[b];
        if (!c) {
            c = arr[b] = this.render(kind, b * TAU / NB);
        }
        return c;
    }
    bakeAtlas(kind, psi) {
        const { w, d, h, data } = this.m;
        const cv = mkCanvas(w, d * h);
        const x2 = ctx2d(cv);
        const img = x2.createImageData(w, d * h);
        const px = img.data;
        const cs = Math.cos(psi), sn = Math.sin(psi);
        for (let z = 0; z < h; z++)
            for (let y = 0; y < d; y++)
                for (let x = 0; x < w; x++) {
                    const vi = x + w * (y + d * z);
                    const mi = data[vi];
                    if (!mi)
                        continue;
                    const mat = MATS[mi];
                    const o = ((z * d + y) * w + x) * 4;
                    let r = 0, g = 0, b = 0;
                    if (kind === 2) {
                        r = g = b = 255;
                    }
                    else if (kind === 3) {
                        r = 40;
                        g = 230;
                        b = 255;
                    }
                    else if (kind === 4) {
                        r = 9;
                        g = 12;
                        b = 15;
                    }
                    else if (kind === 1) {
                        if (mat.emit > 0) {
                            r = mat.c[0] * mat.emit * 1.1;
                            g = mat.c[1] * mat.emit * 1.1;
                            b = mat.c[2] * mat.emit * 1.1;
                        }
                    }
                    else {
                        const n0 = this.nrm[vi * 3], n1 = this.nrm[vi * 3 + 1], vz = this.nrm[vi * 3 + 2];
                        const vx = n0 * cs - n1 * sn, vy = n0 * sn + n1 * cs;
                        const diff = Math.max(0, vx * LV[0] + vy * LV[1] + vz * LV[2]);
                        const j = 0.93 + hash3(x, y, z, mi) * 0.14;
                        const c = mat.c;
                        if (mat.emit > 0) {
                            r = c[0];
                            g = c[1];
                            b = c[2];
                        }
                        else if (mat.metal > 0) {
                            const k = mat.metal;
                            const ndv = vx * VV[0] + vy * VV[1] + vz * VV[2];
                            const rz = 2 * ndv * vz - VV[2];
                            const e = clamp(rz * 0.5 + 0.5);
                            const env = mixc(ENV_LO, ENV_HI, e * e);
                            const spec = Math.pow(Math.max(0, vx * HV[0] + vy * HV[1] + vz * HV[2]), 22) * 1.3;
                            const sh = (0.32 + 0.6 * diff) * (1 - 0.4 * k);
                            for (let ch = 0; ch < 3; ch++) {
                                const v = c[ch] * sh + env[ch] * (c[ch] / 255 * 0.65 + 0.35) * 0.6 * k + 255 * spec * k;
                                if (ch === 0)
                                    r = v;
                                else if (ch === 1)
                                    g = v;
                                else
                                    b = v;
                            }
                            r *= j;
                            g *= j;
                            b *= j;
                        }
                        else {
                            let s = 0.4 + 0.78 * diff;
                            s = Math.round(s * 6) / 6;
                            if (vz > 0.75)
                                s += 0.07;
                            r = c[0] * s * j;
                            g = c[1] * s * j;
                            b = c[2] * s * j;
                        }
                        if (this.ao && h > 10) {
                            const a = 0.7 + 0.3 * (z / (h - 1));
                            r *= a;
                            g *= a;
                            b *= a;
                        }
                    }
                    px[o] = r > 255 ? 255 : r;
                    px[o + 1] = g > 255 ? 255 : g;
                    px[o + 2] = b > 255 ? 255 : b;
                    px[o + 3] = 255;
                }
        x2.putImageData(img, 0, 0);
        return cv;
    }
    render(kind, psi) {
        let atlas;
        if (kind === 0)
            atlas = this.bakeAtlas(0, psi);
        else if (kind === 1)
            atlas = this.atE || (this.atE = this.bakeAtlas(1, 0));
        else if (kind === 2)
            atlas = this.atF || (this.atF = this.bakeAtlas(2, 0));
        else if (kind === 3)
            atlas = this.atX || (this.atX = this.bakeAtlas(3, 0));
        else
            atlas = this.atD || (this.atD = this.bakeAtlas(4, 0));
        const cv = mkCanvas(this.IW, this.IH);
        const cx = ctx2d(cv);
        const { w, d, h } = this.m;
        const k = this.zoom * this.sc;
        const c = Math.cos(psi) * k, s = Math.sin(psi) * k;
        const step = this.sc;
        const sub = Math.max(1, Math.ceil(step - 0.01));
        for (let z = 0; z < h; z++) {
            if (!this.used[z])
                continue;
            for (let j = 0; j < sub; j++) {
                cx.setTransform(c, s * this.pitch, -s, c * this.pitch, this.ox, this.oy - (z + j / sub) * step);
                cx.drawImage(atlas, 0, z * d, w, d, -w / 2, -d / 2, w, d);
            }
        }
        return cv;
    }
    /** draw at screen base point (sx,sy) */
    draw(ctx, kind, psi, sx, sy) {
        ctx.drawImage(this.get(kind, psi), Math.round(sx - this.ox), Math.round(sy - this.oy));
    }
}

"use strict";
// ============================================================
// models.ts — procedural voxel art (all built in code)
// ============================================================
const MT = {
    bark: M('#4a3020'), barkD: M('#33231a'), pine: M('#2c4a24'), pineL: M('#46703a'), pineD: M('#1d3318'),
    oak: M('#4f6b26'), oakL: M('#79963a'), oakD: M('#34481c'),
    char: M('#1a1512'), charL: M('#2c241e'), ember: M('#ff6a1a', 0, 0.9), emberY: M('#ffc040', 0, 1),
    brushY: M('#b89a50'), brushO: M('#8a6a32'), brushL: M('#d8c27a'),
    rock: M('#7a746a'), rockD: M('#57524b'), moss: M('#5a6f30'),
    sideRed: M('#9d3a2c'), sideBlu: M('#4a6b8a'), sideTan: M('#c2a878'), sideCream: M('#d9cba4'), stone: M('#8a7f6a'), brick: M('#8a4632'),
    trim: M('#ece4cc'), roofDark: M('#3a2f2a'), roofDark2: M('#4a3a30'), roofTeal: M('#2f6a6a', 0.7), roofTeal2: M('#3a7a78', 0.7),
    roofRust: M('#7a3a22', 0.35), roofRust2: M('#8a4a2a', 0.35),
    window: M('#ffcf6b', 0, 0.8), door: M('#5a3420'), chimney: M('#6a4a3a'),
    truckRed: M('#c41f18', 0.55), chrome: M('#d8dde0', 1), glass: M('#2a4a55', 0.85), tire: M('#151515'), steel: M('#3a3e44', 0.6),
    ladder: M('#c8ccd0', 0.9), stripe: M('#f2f0c0', 0, 0.45), lightR: M('#ff2a2a', 0, 1), lightB: M('#3a6aff', 0, 1), headlight: M('#fff6d8', 0, 1),
    hydrant: M('#d02a1a', 0.5), brass: M('#c9a24a', 0.9),
    lampPole: M('#3a3f44', 0.8), lampHead: M('#ffb347', 0, 1),
    coat: M('#c8a65a'), coatD: M('#9a7c40'), reflect: M('#d8ff4a', 0, 0.6), helmet: M('#c02a20', 0.4), badge: M('#e0b84a', 1), skin: M('#e0a070'),
    visor: M('#ffcc66', 0.9), boot: M('#1a1a1a'), tank: M('#c8ced2', 1), glove: M('#3a3028'), gun: M('#4a4f55', 0.9), pilot: M('#3ff2ff', 0, 1), pants: M('#a8884a'),
    cinder: M('#241612'), cinderL: M('#3a2018'), lava: M('#ff5a10', 0, 1), lavaY: M('#ffd040', 0, 1), horn: M('#120c0a'),
    wraith: M('#2a2830'), wraithL: M('#3c3a44'), voidd: M('#050405'), eye: M('#ff3a2a', 0, 1),
    basalt: M('#2a2624'), basaltL: M('#3e3834'),
    civPants: M('#3a3a4a'), civA: M('#5885a2'), civB: M('#ff3fa4'), civC: M('#b6ff3a'), hair: M('#3a2414'), hair2: M('#c9a24a'),
    plane: M('#e0dac8', 0.45), planeRed: M('#c0301a', 0.45), planeGlass: M('#2a4a55', 0.9),
    can: M('#c02a1a', 0.6), canGlow: M('#ffe23f', 0, 0.85), heart: M('#ff2a4a', 0, 0.95), heartL: M('#ffb0c0', 0, 1),
    plaza: M('#8a8478'),
};
function mPine(seed) {
    const R = new RNG(seed);
    const w = 15, H = 30 + R.int(0, 7);
    const m = new VModel(w, w, H + 1);
    const c = 7;
    m.box(6, 6, 0, 8, 8, 8, MT.bark);
    m.box(7, 7, 0, 7, 7, H - 3, MT.barkD);
    for (let z = 6; z <= H; z++) {
        const t = (z - 6) / (H - 6);
        const tierF = 1 - ((z - 6) % 6) / 6;
        const r = (1 - t) * 6.6 * (0.6 + 0.4 * tierF) + 0.8;
        for (let y = 0; y < w; y++)
            for (let x = 0; x < w; x++) {
                const dx = x - c, dy = y - c;
                const d = Math.hypot(dx, dy);
                if (d <= r + (hash3(x, y, z, seed) - 0.5) * 1.4) {
                    const hv = hash3(x + 3, y, z, seed);
                    if (hv < 0.05)
                        continue;
                    const edge = d > r - 1.3;
                    let mt = MT.pine;
                    if (edge && (dx < 0 || dy > 0) && hv > 0.45)
                        mt = MT.pineL;
                    else if (!edge || hv < 0.22)
                        mt = MT.pineD;
                    m.set(x, y, z, mt);
                }
            }
    }
    return m;
}
function mOak(seed) {
    const R = new RNG(seed);
    const w = 17, H = 27;
    const m = new VModel(w, w, H);
    m.box(7, 7, 0, 9, 9, 11, MT.bark);
    m.box(6, 8, 0, 10, 8, 1, MT.bark);
    m.line(8, 8, 9, 3, 5, 15, MT.bark);
    m.line(8, 8, 10, 13, 11, 16, MT.bark);
    m.line(8, 8, 11, 10, 3, 17, MT.bark);
    const leaf = (x, y, z) => { const h = hash3(x, y, z, seed); if (h < 0.1)
        return -1; return h > 0.68 ? MT.oakL : h < 0.25 ? MT.oakD : MT.oak; };
    m.ell(8, 8, 18, 7.5, 7.5, 6.5, leaf);
    m.ell(4 + R.range(0, 2), 10, 15, 4, 4, 3.5, leaf);
    m.ell(12, 5 + R.range(0, 2), 16, 4, 4, 3.5, leaf);
    m.ell(9, 9, 23, 4.5, 4.5, 3, leaf);
    return m;
}
function mCharred(seed) {
    const R = new RNG(seed);
    const w = 15, H = 24;
    const m = new VModel(w, w, H);
    const th = 14 + R.int(0, 8);
    for (let z = 0; z < th; z++) {
        const r = z < 3 ? 1.6 : 1.0;
        m.cyl(7, 7, z, z, r, hash3(7, 7, z, seed) > 0.85 ? MT.ember : MT.char);
    }
    for (let i = 0; i < 4; i++) {
        const a = R.range(0, TAU), z0 = R.int(6, th - 2);
        m.line(7, 7, z0, 7 + Math.cos(a) * 5, 7 + Math.sin(a) * 5, z0 + R.int(2, 5), MT.charL);
    }
    for (let i = 0; i < 6; i++)
        m.set(7 + R.int(-1, 1), 7 + R.int(-1, 1), R.int(1, th - 1), R.next() > 0.5 ? MT.ember : MT.emberY);
    return m;
}
function mBush(seed) {
    const m = new VModel(9, 9, 7);
    m.ell(4, 4, 2.6, 4, 4, 3.2, (x, y, z) => { const h = hash3(x, y, z, seed); if (h < 0.12)
        return -1; return h > 0.7 ? MT.oakL : h < 0.3 ? MT.pineD : MT.oak; });
    return m;
}
function mTuft(seed) {
    const R = new RNG(seed);
    const m = new VModel(7, 7, 8);
    for (let i = 0; i < 9; i++) {
        const x = R.int(1, 5), y = R.int(1, 5), h = R.int(3, 7), lx = R.int(-1, 1), ly = R.int(-1, 1);
        for (let z = 0; z < h; z++) {
            const t = z / h;
            m.set(x + lx * t, y + ly * t, z, z === h - 1 ? MT.brushL : R.next() > 0.5 ? MT.brushY : MT.brushO);
        }
    }
    return m;
}
function mRock(seed) {
    const R = new RNG(seed);
    const m = new VModel(12, 11, 8);
    m.ell(6, 5.5, 2, 5 + R.range(-0.5, 0.5), 4.5, 4.5, (x, y, z) => {
        const h = hash3(x, y, z, seed);
        if (z <= 0 && h < 0.3)
            return -1;
        if (z >= 4 && h > 0.55)
            return MT.moss;
        return h > 0.5 ? MT.rock : MT.rockD;
    });
    return m;
}
function mHouse(v) {
    const m = new VModel(24, 24, 27);
    const side = [MT.sideRed, MT.sideBlu, MT.sideTan, MT.sideCream][v % 4];
    const roofs = [[MT.roofDark, MT.roofDark2], [MT.roofTeal, MT.roofTeal2], [MT.roofRust, MT.roofRust2], [MT.roofTeal, MT.roofTeal2]][v % 4];
    m.box(1, 1, 0, 22, 22, 1, MT.stone);
    for (let z = 2; z <= 12; z++)
        for (let i = 2; i <= 21; i++) {
            const sm = (z % 3 === 0) ? side : side;
            m.set(i, 2, z, sm);
            m.set(i, 21, z, sm);
            m.set(2, i, z, sm);
            m.set(21, i, z, sm);
        }
    for (let z = 2; z <= 12; z++) {
        m.set(2, 2, z, MT.trim);
        m.set(21, 2, z, MT.trim);
        m.set(2, 21, z, MT.trim);
        m.set(21, 21, z, MT.trim);
    }
    for (let i = 2; i <= 21; i++) {
        m.set(i, 2, 12, MT.trim);
        m.set(i, 21, 12, MT.trim);
        m.set(2, i, 12, MT.trim);
        m.set(21, i, 12, MT.trim);
    }
    const win = (a, fixed, axis) => {
        for (let z = 4; z <= 9; z++)
            for (let i = a - 1; i <= a + 3; i++) {
                const frame = z === 4 || z === 9 || i === a - 1 || i === a + 3;
                const mt = frame ? MT.trim : MT.window;
                if (axis === 0)
                    m.set(i, fixed, z, mt);
                else
                    m.set(fixed, i, z, mt);
            }
    };
    win(5, 2, 0);
    win(15, 2, 0);
    win(5, 2, 1);
    win(15, 2, 1);
    win(5, 21, 1);
    win(15, 21, 1);
    win(15, 21, 0);
    m.box(6, 21, 2, 9, 21, 9, MT.door);
    m.box(5, 21, 10, 10, 21, 10, MT.trim);
    m.box(5, 22, 0, 10, 23, 1, MT.stone);
    m.set(8, 22, 6, MT.brass);
    for (let z = 13; z <= 24; z++) {
        const k = z - 13;
        const y0 = 1 + k, y1 = 22 - k;
        if (y0 > y1)
            break;
        for (let x = 1; x <= 22; x++)
            for (let y = y0; y <= y1; y++) {
                const edge = y === y0 || y === y1;
                if ((x === 1 || x === 22) && !edge)
                    continue;
                let mt = (z % 2) ? roofs[0] : roofs[1];
                if ((x === 2 || x === 21) && !edge)
                    mt = side;
                if (y0 === y1 || y1 - y0 <= 1)
                    mt = MT.trim;
                m.set(x, y, z, mt);
            }
    }
    m.box(16, 6, 12, 18, 8, 24, MT.chimney);
    m.box(16, 6, 25, 18, 8, 25, MT.brick);
    return m;
}
function mRuin(v) {
    const m = new VModel(24, 24, 14);
    const s = 900 + v;
    m.box(1, 1, 0, 22, 22, 1, MT.char);
    const wall = (x, y) => { const hgt = 2 + Math.floor(hash2(x >> 1, y >> 1, s) * 9); for (let z = 2; z < hgt; z++)
        m.set(x, y, z, hash3(x, y, z, s) > 0.8 ? MT.charL : MT.char); if (hash2(x, y, s + 1) > 0.75)
        m.set(x, y, hgt, MT.ember); };
    for (let i = 2; i <= 21; i++) {
        wall(i, 2);
        wall(i, 21);
        wall(2, i);
        wall(21, i);
    }
    m.box(16, 6, 2, 18, 8, 12, MT.brick);
    m.line(3, 4, 2, 19, 18, 7, MT.charL);
    m.line(5, 18, 2, 18, 5, 5, MT.char);
    for (let i = 0; i < 30; i++)
        m.set(3 + hash2(i, 1, s) * 18, 3 + hash2(i, 2, s) * 18, 2, hash2(i, 3, s) > 0.5 ? MT.ember : MT.emberY);
    return m;
}
function mTruck() {
    const m = new VModel(38, 16, 17);
    for (const wx of [7, 13, 30])
        for (const yy of [1, 2, 13, 14])
            for (let x = wx - 3; x <= wx + 3; x++)
                for (let z = 0; z <= 6; z++) {
                    const d = Math.hypot(x - wx, z - 3);
                    if (d <= 3)
                        m.set(x, yy, z, d < 1.2 && (yy === 1 || yy === 14) ? MT.chrome : MT.tire);
                }
    m.box(2, 3, 2, 35, 12, 3, MT.steel);
    m.box(2, 2, 4, 26, 13, 11, MT.truckRed);
    m.box(27, 2, 4, 35, 13, 13, MT.truckRed);
    m.box(35, 3, 8, 35, 12, 12, MT.glass);
    m.box(28, 2, 9, 33, 2, 12, MT.glass);
    m.box(28, 13, 9, 33, 13, 12, MT.glass);
    m.box(36, 1, 3, 37, 14, 5, MT.chrome);
    m.box(36, 4, 6, 36, 11, 8, MT.chrome);
    m.box(36, 2, 7, 36, 3, 8, MT.headlight);
    m.box(36, 12, 7, 36, 13, 8, MT.headlight);
    for (let x = 2; x <= 35; x++) {
        m.set(x, 2, 8, MT.stripe);
        m.set(x, 13, 8, MT.stripe);
    }
    for (let x = 4; x <= 24; x += 5) {
        m.set(x, 1, 6, MT.chrome);
        m.set(x, 14, 6, MT.chrome);
        m.box(x - 1, 2, 5, x + 2, 2, 5, MT.steel);
        m.box(x - 1, 13, 5, x + 2, 13, 5, MT.steel);
    }
    m.box(3, 5, 12, 25, 5, 12, MT.ladder);
    m.box(3, 10, 12, 25, 10, 12, MT.ladder);
    for (let x = 3; x <= 25; x += 3)
        m.box(x, 6, 12, x, 9, 12, MT.ladder);
    m.box(14, 6, 12, 17, 9, 13, MT.brass);
    m.box(29, 3, 14, 33, 12, 14, MT.chrome);
    m.box(30, 3, 15, 32, 7, 15, MT.lightR);
    m.box(30, 8, 15, 32, 12, 15, MT.lightB);
    return m;
}
function mHydrant() {
    const m = new VModel(5, 5, 9);
    m.box(1, 1, 0, 3, 3, 1, MT.hydrant);
    m.cyl(2, 2, 2, 6, 1.5, MT.hydrant);
    m.ell(2, 2, 7, 1.6, 1.6, 1.3, MT.hydrant);
    m.set(0, 2, 4, MT.chrome);
    m.set(4, 2, 4, MT.chrome);
    m.set(2, 4, 4, MT.chrome);
    m.set(2, 2, 8, MT.brass);
    return m;
}
function mLamp() {
    const m = new VModel(8, 5, 28);
    m.box(0, 1, 0, 2, 3, 1, MT.lampPole);
    m.box(1, 2, 0, 1, 2, 25, MT.lampPole);
    m.box(1, 2, 25, 6, 2, 25, MT.lampPole);
    m.box(4, 1, 23, 7, 3, 24, MT.lampPole);
    m.box(4, 1, 22, 7, 3, 22, MT.lampHead);
    return m;
}
function mPlayer() {
    const m = new VModel(11, 10, 22);
    m.box(4, 2, 0, 6, 3, 1, MT.boot);
    m.box(4, 6, 0, 6, 7, 1, MT.boot);
    m.box(7, 2, 0, 7, 3, 0, MT.boot);
    m.box(7, 6, 0, 7, 7, 0, MT.boot);
    m.box(4, 2, 2, 5, 3, 7, MT.pants);
    m.box(4, 6, 2, 5, 7, 7, MT.pants);
    m.box(4, 2, 4, 5, 3, 4, MT.reflect);
    m.box(4, 6, 4, 5, 7, 4, MT.reflect);
    m.box(3, 2, 8, 6, 7, 14, MT.coat);
    m.box(3, 2, 8, 6, 7, 8, MT.coatD);
    for (const z of [9, 13])
        for (let x = 3; x <= 6; x++)
            for (let y = 2; y <= 7; y++)
                if (x === 3 || x === 6 || y === 2 || y === 7)
                    m.set(x, y, z, MT.reflect);
    m.box(1, 3, 8, 2, 6, 15, MT.tank);
    m.box(1, 4, 16, 2, 5, 16, MT.brass);
    m.box(4, 1, 10, 5, 1, 13, MT.coat);
    m.box(6, 1, 10, 7, 1, 11, MT.coat);
    m.box(8, 2, 10, 8, 2, 11, MT.glove);
    m.box(4, 8, 10, 5, 8, 13, MT.coat);
    m.box(6, 8, 10, 7, 8, 11, MT.coat);
    m.box(8, 7, 10, 8, 7, 11, MT.glove);
    m.box(6, 4, 9, 10, 5, 10, MT.gun);
    m.box(6, 4, 8, 7, 5, 8, MT.can);
    m.set(10, 4, 11, MT.pilot);
    m.set(10, 5, 11, MT.pilot);
    m.box(9, 4, 9, 9, 5, 9, MT.brass);
    m.box(4, 3, 15, 6, 6, 17, MT.skin);
    m.box(7, 3, 16, 7, 6, 17, MT.visor);
    m.box(2, 2, 18, 7, 7, 18, MT.helmet);
    m.box(1, 3, 18, 1, 6, 18, MT.helmet);
    m.box(3, 3, 19, 6, 6, 20, MT.helmet);
    m.box(4, 4, 21, 5, 5, 21, MT.helmet);
    m.box(7, 4, 19, 7, 5, 20, MT.badge);
    return m;
}
function mCivilian(v) {
    const m = new VModel(8, 8, 17);
    const shirt = [MT.civA, MT.civB, MT.civC][v % 3];
    const hair = v % 2 ? MT.hair : MT.hair2;
    m.box(3, 2, 0, 4, 3, 5, MT.civPants);
    m.box(3, 4, 0, 4, 5, 5, MT.civPants);
    m.box(2, 2, 6, 5, 5, 10, shirt);
    m.box(3, 1, 9, 3, 1, 14, shirt);
    m.box(3, 6, 9, 3, 6, 14, shirt);
    m.set(3, 1, 15, MT.skin);
    m.set(3, 6, 15, MT.skin);
    m.box(3, 3, 11, 5, 4, 13, MT.skin);
    m.box(2, 3, 14, 5, 4, 14, hair);
    m.box(2, 3, 11, 2, 4, 13, hair);
    return m;
}
function mCinder() {
    const m = new VModel(10, 10, 13);
    m.box(4, 3, 0, 5, 3, 2, MT.cinder);
    m.box(4, 6, 0, 5, 6, 2, MT.cinder);
    m.ell(5, 4.5, 6, 3.6, 3.6, 4, (x, y, z) => { const h = hash3(x, y, z, 77); return h > 0.72 ? MT.lava : h < 0.3 ? MT.cinderL : MT.cinder; });
    m.set(8, 3, 7, MT.lavaY);
    m.set(8, 6, 7, MT.lavaY);
    m.box(8, 4, 5, 8, 5, 5, MT.lava);
    m.set(4, 2, 10, MT.horn);
    m.set(3, 1, 11, MT.horn);
    m.set(3, 1, 12, MT.horn);
    m.set(4, 7, 10, MT.horn);
    m.set(3, 8, 11, MT.horn);
    m.set(3, 8, 12, MT.horn);
    m.set(5, 4, 10, MT.lavaY);
    m.set(5, 5, 11, MT.lava);
    return m;
}
function mWraith() {
    const m = new VModel(12, 12, 18);
    for (let z = 0; z <= 15; z++) {
        const r = 2.4 + (15 - z) * 0.22;
        for (let y = 0; y < 12; y++)
            for (let x = 0; x < 12; x++) {
                const d = Math.hypot(x - 6, y - 6);
                if (d > r)
                    continue;
                if (z < 3 && hash3(x, y, z, 5) < 0.45)
                    continue;
                m.set(x, y, z, hash3(x, y, z, 9) > 0.6 ? MT.wraithL : MT.wraith);
            }
    }
    m.ell(6, 6, 14, 3, 3, 3, MT.wraith);
    m.box(9, 5, 12, 9, 7, 14, MT.voidd);
    m.set(9, 5, 13, MT.eye);
    m.set(9, 7, 13, MT.eye);
    m.set(9, 6, 8, MT.lava);
    m.set(9, 6, 7, MT.lavaY);
    m.box(8, 1, 8, 10, 1, 8, MT.wraithL);
    m.box(8, 10, 8, 10, 10, 8, MT.wraithL);
    m.set(11, 1, 8, MT.eye);
    m.set(11, 10, 8, MT.eye);
    return m;
}
function mBrute() {
    const m = new VModel(16, 16, 24);
    const vein = (x, y, z) => { const h = hash3(x >> 1, y, z >> 1, 31); return h > 0.8 ? MT.lava : h > 0.76 ? MT.lavaY : h < 0.3 ? MT.basaltL : MT.basalt; };
    m.box(5, 3, 0, 8, 6, 7, MT.basalt);
    m.box(5, 9, 0, 8, 12, 7, MT.basalt);
    m.box(5, 3, 3, 8, 6, 3, MT.lava);
    m.box(5, 9, 3, 8, 12, 3, MT.lava);
    m.ell(7, 7.5, 12, 5, 6.5, 5.5, vein);
    m.box(9, 6, 17, 12, 9, 20, MT.basalt);
    m.set(12, 6, 19, MT.lavaY);
    m.set(12, 9, 19, MT.lavaY);
    m.box(12, 7, 17, 12, 8, 17, MT.lava);
    m.ell(7, 2, 15, 3, 2.5, 3, vein);
    m.ell(7, 13, 15, 3, 2.5, 3, vein);
    m.box(6, 0, 7, 9, 2, 13, MT.basalt);
    m.box(6, 13, 7, 9, 15, 13, MT.basalt);
    m.ell(9, 1, 6, 2.5, 2, 2, MT.basaltL);
    m.ell(9, 14, 6, 2.5, 2, 2, MT.basaltL);
    m.set(7, 7, 22, MT.lavaY);
    m.set(6, 8, 23, MT.lava);
    m.set(8, 6, 21, MT.lava);
    return m;
}
function mPlane() {
    const m = new VModel(42, 46, 11);
    for (let x = 1; x <= 39; x++) {
        const r = x > 34 ? 3.6 * (1 - (x - 34) / 6) + 0.5 : x < 8 ? 1.6 + (x - 1) * 0.3 : 3.6;
        for (let y = 18; y <= 28; y++)
            for (let z = 1; z <= 10; z++)
                if ((y - 23) ** 2 + (z - 5) ** 2 <= r * r)
                    m.set(x, y, z, (x >= 12 && x <= 14) ? MT.planeRed : MT.plane);
    }
    m.box(32, 21, 7, 35, 25, 8, MT.planeGlass);
    m.box(17, 0, 5, 25, 45, 5, MT.plane);
    m.box(17, 0, 5, 25, 3, 5, MT.planeRed);
    m.box(17, 42, 5, 25, 45, 5, MT.planeRed);
    m.box(1, 15, 6, 5, 31, 6, MT.plane);
    m.box(1, 22, 7, 5, 24, 10, MT.planeRed);
    for (const ey of [11, 35])
        for (let x = 18; x <= 27; x++)
            for (let y = ey - 2; y <= ey + 2; y++)
                for (let z = 2; z <= 6; z++)
                    if ((y - ey) ** 2 + (z - 4) ** 2 <= 4)
                        m.set(x, y, z, x > 26 ? MT.chrome : MT.steel);
    m.box(14, 21, 1, 26, 25, 2, MT.planeRed);
    return m;
}
function mHeart() {
    const m = new VModel(3, 9, 8);
    const rows = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
    rows.forEach((row, r) => { for (let i = 0; i < 7; i++)
        if (row[i] === '#') {
            const z = 7 - r;
            m.box(0, i + 1, z, 2, i + 1, z, (r === 1 && i === 1) ? MT.heartL : MT.heart);
        } });
    return m;
}
function mCan() {
    const m = new VModel(7, 6, 9);
    m.box(1, 1, 0, 5, 4, 6, MT.can);
    m.box(1, 1, 3, 5, 4, 3, MT.canGlow);
    m.box(2, 2, 7, 3, 3, 7, MT.brass);
    m.box(4, 2, 7, 4, 2, 8, MT.chrome);
    return m;
}
let MOD;
const CP = 0.36; // camera pitch for chase-view impostors
function buildModels() {
    const S = (m, sc = 1, ao = true) => new Stack(m, sc, ao, CP, 1);
    MOD = {
        pines: [1, 2, 3, 4].map(s => S(mPine(s * 97))), oaks: [1, 2, 3].map(s => S(mOak(s * 131))), charred: [1, 2, 3].map(s => S(mCharred(s * 53))),
        bushes: [1, 2].map(s => S(mBush(s * 11))), tufts: [1, 2, 3].map(s => S(mTuft(s * 17), 1, false)), rocks: [1, 2, 3].map(s => S(mRock(s * 29))),
        houses: [0, 1, 2, 3].map(v => S(mHouse(v))), ruins: [0, 1].map(v => S(mRuin(v))),
        truck: S(mTruck()), hydrant: S(mHydrant(), 1, false), lamp: S(mLamp()),
        player: S(mPlayer()), playerBig: new Stack(mPlayer(), 4), civs: [0, 1, 2].map(v => S(mCivilian(v))),
        cinder: S(mCinder()), wraith: S(mWraith()), brute: S(mBrute(), 1.35), plane: S(mPlane(), 1.7), heart: S(mHeart(), 1, false), can: S(mCan(), 1, false),
    };
}

"use strict";
// ============================================================
// world.ts — procedural terrain + town, ground texture bake, fire cellular sim
// owner: 1 = wildfire (orange), 2 = counterflame / backburn (cyan-magenta)
// ============================================================
const MAP = 128, TS = 8, WS = MAP * TS, NT = MAP * MAP, CH = 8, NCH = MAP / CH;
const TG = 0, TB = 1, TF = 2, TH = 3, TR = 4, TW = 5, TK = 6, TP = 7, TL = 8;
const FUEL0 = [0.7, 1.0, 1.6, 4.0, 0, 0, 0, 0, 0.55];
const FLAM = [1.0, 1.45, 0.85, 0.32, 0, 0, 0, 0, 0.7];
const BURN = [0.3, 0.33, 0.2, 0.11, 0, 0, 0, 0, 0.32];
const N8X = [1, -1, 0, 0, 1, 1, -1, -1], N8Y = [0, 0, 1, -1, 1, -1, 1, -1];
let SPREAD = 0.55;
const OK_TREE = 0, OK_BUSH = 1, OK_TUFT = 2, OK_ROCK = 3, OK_HOUSE = 4, OK_TRUCK = 5, OK_HYD = 6, OK_LAMP = 7, OK_COL = 8;
class House {
    constructor() {
        this.tiles = [];
        this.x = 0;
        this.y = 0;
        this.hp = 1;
        this.burning = false;
        this.dead = false;
        this.obj = null;
        this.survivor = false;
        this.spawned = false;
        this.v = 0;
        this.yaw = 0;
    }
}
class World {
    constructor() {
        this.seed = 1;
        this.type = new Uint8Array(NT);
        this.fuel = new Float32Array(NT);
        this.fire = new Float32Array(NT);
        this.owner = new Uint8Array(NT);
        this.scorch = new Float32Array(NT);
        this.glow = new Float32Array(NT);
        this.burnt = new Uint8Array(NT);
        this.stamp = new Uint32Array(NT);
        this.solid = new Uint8Array(NT);
        this.hgt = new Float32Array(NT);
        this.tex = new Uint32Array(WS * WS);
        this.texTile = new Uint16Array(WS * WS);
        this.objs = [];
        this.chunks = [];
        this.chunkFire = new Uint16Array(NCH * NCH);
        this.chunkHot = new Uint8Array(NCH * NCH);
        this.houses = [];
        this.truck = null;
        this.townX = 64;
        this.townY = 64;
        this.windA = 0;
        this.windS = 0.6;
        this.windBase = 0;
        this.t = 0;
        this.tickN = 1;
        this.acc = 0;
        this.wildList = [];
        this.wildCount = 0;
        this.counterCount = 0;
        this.events = [];
    }
    idx(x, y) { return y * MAP + x; }
    tileAt(wx, wy) { const x = Math.floor(wx / TS), y = Math.floor(wy / TS); if (x < 0 || y < 0 || x >= MAP || y >= MAP)
        return -1; return y * MAP + x; }
    addObj(o) {
        this.objs.push(o);
        const cx = clamp(Math.floor(o.x / TS / CH), 0, NCH - 1), cy = clamp(Math.floor(o.y / TS / CH), 0, NCH - 1);
        this.chunks[cy * NCH + cx].push(o);
    }
    generate(seed, wave) {
        this.seed = seed;
        const R = new RNG(seed);
        this.type.fill(0);
        this.fuel.fill(0);
        this.fire.fill(0);
        this.owner.fill(0);
        this.scorch.fill(0);
        this.glow.fill(0);
        this.burnt.fill(0);
        this.stamp.fill(0);
        this.solid.fill(0);
        this.objs = [];
        this.chunks = [];
        for (let i = 0; i < NCH * NCH; i++)
            this.chunks.push([]);
        this.houses = [];
        this.events = [];
        this.tickN = 1;
        this.acc = 0;
        const tx = this.townX = 64 + R.int(-8, 8), ty = this.townY = 64 + R.int(-8, 8);
        const s = seed % 100000;
        // --- natural terrain ---
        for (let y = 0; y < MAP; y++)
            for (let x = 0; x < MAP; x++) {
                const i = y * MAP + x;
                const h = fbm(x / 26, y / 26, s, 4);
                this.hgt[i] = h;
                const dT = Math.hypot(x - tx, y - ty);
                const f = fbm(x / 15 + 3.1, y / 15 - 7.7, s + 11, 4);
                let t = f > 0.555 ? TF : f > 0.47 ? TB : TG;
                if (fbm(x / 9, y / 9, s + 23, 2) > 0.72 && h > 0.5)
                    t = TK;
                const rv = fbm(x / 55, y / 55, s + 77, 3);
                if ((Math.abs(rv - 0.5) < 0.017 || h < 0.3) && dT > 27)
                    t = TW;
                if (x < 2 || y < 2 || x >= MAP - 2 || y >= MAP - 2)
                    t = TK;
                this.type[i] = t;
            }
        // --- town: road grid, plaza, lots ---
        const RG = [-22, -11, 0, 11, 22];
        for (let y = ty - 23; y <= ty + 24; y++)
            for (let x = tx - 23; x <= tx + 24; x++) {
                if (x < 2 || y < 2 || x >= MAP - 2 || y >= MAP - 2)
                    continue;
                const i = y * MAP + x;
                const dx = x - tx, dy = y - ty;
                let road = false;
                for (const r of RG) {
                    if (dx === r || dx === r + 1 || dy === r || dy === r + 1)
                        road = true;
                }
                this.type[i] = road ? TR : TL;
                if (dx >= 2 && dx <= 10 && dy >= 2 && dy <= 10)
                    this.type[i] = TP;
            }
        // highways out of town
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const nh = 2;
        for (let k = 0; k < nh; k++) {
            const [ddx, ddy] = dirs[(R.int(0, 3) + k * 2) % 4];
            for (let d = 24; d < 90; d++)
                for (let w = 0; w < 2; w++) {
                    const x = tx + ddx * d + (ddy ? w : 0), y = ty + ddy * d + (ddx ? w : 0);
                    if (x < 2 || y < 2 || x >= MAP - 2 || y >= MAP - 2)
                        break;
                    this.type[y * MAP + x] = TR;
                }
        }
        // houses
        const lots = [];
        for (const bx of [-22, -11, 0, 11])
            for (const by of [-22, -11, 0, 11]) {
                if (bx === 0 && by === 0)
                    continue;
                for (const ox of [3, 7])
                    for (const oy of [3, 7])
                        lots.push([tx + bx + ox, ty + by + oy]);
            }
        for (let i = lots.length - 1; i > 0; i--) {
            const j = R.int(0, i);
            const t = lots[i];
            lots[i] = lots[j];
            lots[j] = t;
        }
        const nHouses = 14 + Math.min(6, wave);
        for (let k = 0; k < Math.min(nHouses, lots.length); k++) {
            const [lx, ly] = lots[k];
            if (lx < 3 || ly < 3 || lx > MAP - 6 || ly > MAP - 6)
                continue;
            const h = new House();
            h.v = R.int(0, 3);
            h.x = (lx + 1.5) * TS;
            h.y = (ly + 1.5) * TS;
            h.yaw = R.int(0, 3) * (Math.PI / 2);
            h.survivor = R.next() < 0.55;
            h.ruin = MOD.ruins[h.v % 2];
            for (let yy = 0; yy < 3; yy++)
                for (let xx = 0; xx < 3; xx++) {
                    const i = (ly + yy) * MAP + lx + xx;
                    this.type[i] = TH;
                    this.solid[i] = 1;
                    h.tiles.push(i);
                }
            h.obj = { x: h.x, y: h.y, yaw: h.yaw, st: MOD.houses[h.v], tile: h.tiles[4], col: 0, kind: OK_HOUSE, house: h };
            this.addObj(h.obj);
            this.houses.push(h);
        }
        // fuel + objects
        for (let y = 0; y < MAP; y++)
            for (let x = 0; x < MAP; x++) {
                const i = y * MAP + x;
                const t = this.type[i];
                this.fuel[i] = FUEL0[t] * (0.85 + R.next() * 0.3);
                const wx = (x + 0.5) * TS + R.range(-2.5, 2.5), wy = (y + 0.5) * TS + R.range(-2.5, 2.5), yaw = R.range(0, TAU);
                if (t === TF && R.next() < 0.5) {
                    const pine = R.next() < 0.72;
                    this.addObj({ x: wx, y: wy, yaw, st: pine ? R.pick(MOD.pines) : R.pick(MOD.oaks), burnt: R.pick(MOD.charred), tile: i, col: 2.5, kind: OK_TREE });
                }
                else if (t === TB && R.next() < 0.2)
                    this.addObj({ x: wx, y: wy, yaw, st: R.pick(MOD.tufts), tile: i, col: 0, kind: OK_TUFT });
                else if (t === TG && R.next() < 0.035)
                    this.addObj({ x: wx, y: wy, yaw, st: R.pick(MOD.bushes), tile: i, col: 0, kind: OK_BUSH });
                else if (t === TK && x > 2 && y > 2 && x < MAP - 3 && y < MAP - 3 && R.next() < 0.5) {
                    this.addObj({ x: wx, y: wy, yaw, st: R.pick(MOD.rocks), tile: i, col: 5, kind: OK_ROCK });
                }
                else if (t === TL && R.next() < 0.04) {
                    let nearH = false;
                    for (let k = 0; k < 8; k++) {
                        const j = (y + N8Y[k]) * MAP + x + N8X[k];
                        if (this.type[j] === TH)
                            nearH = true;
                    }
                    if (!nearH)
                        this.addObj({ x: wx, y: wy, yaw, st: R.pick(MOD.oaks), burnt: R.pick(MOD.charred), tile: i, col: 2.5, kind: OK_TREE });
                }
                if (t === TK && (x < 2 || y < 2 || x >= MAP - 2 || y >= MAP - 2))
                    this.solid[i] = 1;
            }
        // lamps at intersections, hydrants
        for (const rx of RG)
            for (const ry of RG) {
                if (R.next() < 0.55) {
                    const x = tx + rx + 2, y = ty + ry + 2;
                    if (x > 2 && y > 2 && x < MAP - 3 && y < MAP - 3 && this.type[y * MAP + x] === TL)
                        this.addObj({ x: x * TS + 2, y: y * TS + 2, yaw: R.int(0, 3) * Math.PI / 2, st: MOD.lamp, tile: y * MAP + x, col: 1.5, kind: OK_LAMP });
                }
                if (R.next() < 0.35) {
                    const x = tx + rx - 1, y = ty + ry - 1;
                    if (x > 2 && y > 2 && x < MAP - 3 && y < MAP - 3 && this.type[y * MAP + x] === TL)
                        this.addObj({ x: x * TS + 5, y: y * TS + 5, yaw: 0, st: MOD.hydrant, tile: y * MAP + x, col: 2, kind: OK_HYD });
                }
            }
        // fire truck parked on the plaza
        const px = (tx + 6.5) * TS, py = (ty + 6.5) * TS;
        const tyaw = R.next() < 0.5 ? 0 : Math.PI / 2;
        this.truck = { x: px, y: py, yaw: tyaw, st: MOD.truck, tile: this.tileAt(px, py), col: 0, kind: OK_TRUCK };
        this.addObj(this.truck);
        for (let k = -2; k <= 2; k++)
            this.addObj({ x: px + Math.cos(tyaw) * k * 6.5, y: py + Math.sin(tyaw) * k * 6.5, yaw: 0, st: null, tile: 0, col: 7, kind: OK_COL });
        for (const [hx, hy] of [[-1, -1], [1, 1]])
            this.addObj({ x: px + hx * 22, y: py + hy * 18, yaw: 0, st: MOD.hydrant, tile: this.tileAt(px + hx * 22, py + hy * 18), col: 2, kind: OK_HYD });
        // --- wind + ignition fronts ---
        const nIgn = Math.min(4, 1 + Math.floor(wave / 2));
        const baseA = R.range(0, TAU);
        for (let k = 0; k < nIgn; k++) {
            const a = baseA + (k - (nIgn - 1) / 2) * 0.7;
            const dist = R.range(33, 44);
            const ix = clamp(Math.round(tx + Math.cos(a) * dist), 4, MAP - 5), iy = clamp(Math.round(ty + Math.sin(a) * dist), 4, MAP - 5);
            for (let yy = -1; yy <= 1; yy++)
                for (let xx = -1; xx <= 1; xx++)
                    this.ignite((iy + yy) * MAP + ix + xx, 1);
        }
        this.windBase = this.windA = baseA + Math.PI + R.range(-0.3, 0.3);
        this.windS = Math.min(0.95, 0.52 + 0.08 * wave);
        this.bakeTexture();
    }
    bakeTexture() {
        const s = this.seed % 9973;
        const type = this.type, tex = this.tex, tt = this.texTile, hg = this.hgt;
        const C = (h) => hex(h);
        const cG0 = C('#46552a'), cG1 = C('#6a7432'), cL0 = C('#4d6a2c'), cL1 = C('#6f8c3a'), cB0 = C('#8a7438'), cB1 = C('#b0944c');
        const cF0 = C('#26341a'), cF1 = C('#3a4822'), cR0 = C('#323238'), cR1 = C('#3e3e46'), cP = C('#8c8678'), cW0 = C('#123a48'), cW1 = C('#1f5a6a');
        const cK0 = C('#625e56'), cK1 = C('#8a8475'), cHs = C('#5a4c3c'), cCurb = C('#8f8a7e'), cLine = C('#d8b84a');
        const hAt = (fx, fy) => { const x = clamp(fx, 0, MAP - 1.001), y = clamp(fy, 0, MAP - 1.001); const xi = x | 0, yi = y | 0, u = x - xi, v = y - yi; const i = yi * MAP + xi; const a = hg[i], b = hg[i + (xi < MAP - 1 ? 1 : 0)], c = hg[i + (yi < MAP - 1 ? MAP : 0)], d = hg[i + (xi < MAP - 1 ? 1 : 0) + (yi < MAP - 1 ? MAP : 0)]; return lerp(lerp(a, b, u), lerp(c, d, u), v); };
        const isMan = (t) => t === TR || t === TP || t === TH;
        for (let y = 0; y < WS; y++) {
            for (let x = 0; x < WS; x++) {
                const k = y * WS + x;
                const ti0 = (y >> 3) * MAP + (x >> 3);
                const t0 = type[ti0];
                let ti = ti0;
                if (!isMan(t0)) {
                    const jx = x + (vnoise(x * 0.17, y * 0.17, s) - 0.5) * 9, jy = y + (vnoise(x * 0.17 + 50, y * 0.17 + 50, s) - 0.5) * 9;
                    const tx = clamp(jx >> 3, 0, MAP - 1), ty2 = clamp(jy >> 3, 0, MAP - 1);
                    const tj = ty2 * MAP + tx;
                    if (!isMan(type[tj]))
                        ti = tj;
                }
                tt[k] = ti;
                const t = type[ti];
                const md = vnoise(x * 0.06, y * 0.06, s + 3) * 0.6 + vnoise(x * 0.2, y * 0.2, s + 4) * 0.4;
                const hs = hash2(x, y, s);
                let c;
                switch (t) {
                    case TG:
                        c = mixc(cG0, cG1, md);
                        if (hs > 0.82)
                            c = mixc(c, cL1, 0.4);
                        else if (hs < 0.1)
                            c = mixc(c, cF0, 0.5);
                        break;
                    case TL:
                        c = mixc(cL0, cL1, md);
                        if (((x + y) >> 4) & 1)
                            c = mixc(c, cL1, 0.12);
                        if (hs > 0.9)
                            c = mixc(c, cL1, 0.5);
                        break;
                    case TB:
                        c = mixc(cB0, cB1, md);
                        if (hs < 0.16)
                            c = mixc(c, C('#5e4a26'), 0.6);
                        else if (hs > 0.9)
                            c = mixc(c, C('#e0c880'), 0.5);
                        break;
                    case TF:
                        c = mixc(cF0, cF1, md);
                        if (hs > 0.86)
                            c = mixc(c, C('#5a4a2a'), 0.6);
                        break;
                    case TH:
                        c = cHs;
                        break;
                    case TR: {
                        c = mixc(cR0, cR1, md);
                        if (hs > 0.93)
                            c = mixc(c, cK1, 0.3);
                        const lx = x & 7, ly = y & 7;
                        const tx2 = x >> 3, ty2 = y >> 3;
                        const nl = tx2 > 0 && type[ti0 - 1] === TR, nr = tx2 < MAP - 1 && type[ti0 + 1] === TR, nu = ty2 > 0 && type[ti0 - MAP] === TR, nd = ty2 < MAP - 1 && type[ti0 + MAP] === TR;
                        if ((!nl && lx === 0) || (!nr && lx === 7) || (!nu && ly === 0) || (!nd && ly === 7))
                            c = cCurb;
                        // center dashes between the two lanes
                        if (nr && !nl && lx === 7 && nu && nd && ((y >> 2) & 1))
                            c = cLine;
                        if (nd && !nu && ly === 7 && nl && nr && ((x >> 2) & 1))
                            c = cLine;
                        break;
                    }
                    case TP:
                        c = mixc(cP, C('#a09a8a'), md * 0.5);
                        if ((x & 7) === 0 || (y & 7) === 0)
                            c = mixc(c, C('#5e5a50'), 0.6);
                        break;
                    case TW:
                        c = mixc(cW0, cW1, md);
                        break;
                    case TK:
                        c = mixc(cK0, cK1, md);
                        if (hs < 0.08)
                            c = mixc(c, C('#3a3630'), 0.7);
                        break;
                    default: c = cG0;
                }
                if (t !== TW && !isMan(t)) {
                    const fx = x / TS, fy = y / TS;
                    const sh = 1 + (hAt(fx - 0.6, fy - 0.6) - hAt(fx + 0.6, fy + 0.6)) * 5.5;
                    const m = clamp(sh, 0.78, 1.22);
                    c = [c[0] * m, c[1] * m, c[2] * m];
                }
                if (t === TW) { // foam where water meets land
                    let shore = false;
                    const tx2 = x >> 3, ty2 = y >> 3, lx = x & 7, ly = y & 7;
                    if ((lx < 1 && tx2 > 0 && type[ti0 - 1] !== TW) || (lx > 6 && tx2 < MAP - 1 && type[ti0 + 1] !== TW) || (ly < 1 && ty2 > 0 && type[ti0 - MAP] !== TW) || (ly > 6 && ty2 < MAP - 1 && type[ti0 + MAP] !== TW))
                        shore = true;
                    if (shore && hs > 0.3)
                        c = mixc(c, C('#7ab8c0'), 0.5);
                }
                tex[k] = pack(c[0], c[1], c[2]);
            }
        }
    }
    ignite(j, o, tn = this.tickN) {
        if (j < 0 || this.fuel[j] <= 0 || this.fire[j] > 0)
            return false;
        const t = this.type[j];
        if (FLAM[t] <= 0)
            return false;
        this.fire[j] = 0.15;
        this.owner[j] = o;
        this.stamp[j] = tn;
        return true;
    }
    /** counterflame touching a tile. returns 1 if it converted/quenched wildfire */
    applyCounter(j, s) {
        if (j < 0)
            return 0;
        const t = this.type[j];
        if (FLAM[t] <= 0)
            return 0;
        if (this.fire[j] > 0 && this.owner[j] === 1) {
            if (t === TH) {
                this.fire[j] -= s * 1.3;
                if (this.fire[j] <= 0.05) {
                    this.fire[j] = 0;
                    this.owner[j] = 0;
                }
                return 1;
            }
            this.owner[j] = 2;
            this.fire[j] = Math.min(this.fire[j], 0.5);
            this.fuel[j] *= 0.5;
            return 1;
        }
        if (this.fire[j] <= 0 && this.fuel[j] > 0 && !this.burnt[j] && t !== TH && Math.random() < s)
            this.ignite(j, 2);
        return 0;
    }
    douse(j) {
        if (j < 0)
            return;
        if (this.fire[j] > 0) {
            this.fire[j] = 0;
            this.owner[j] = 0;
            this.glow[j] = Math.min(this.glow[j], 0.3);
        }
        this.fuel[j] *= 0.6;
    }
    update(dt) {
        this.t += dt;
        this.windA = this.windBase + Math.sin(this.t * 0.07) * 0.35 + Math.sin(this.t * 0.023) * 0.25;
        this.acc += dt;
        let n = 0;
        while (this.acc >= 0.1 && n < 3) {
            this.acc -= 0.1;
            this.tick(0.1);
            n++;
        }
        if (this.acc > 0.3)
            this.acc = 0;
    }
    tick(dt) {
        const tn = ++this.tickN;
        const wx = Math.cos(this.windA), wy = Math.sin(this.windA), ws = this.windS;
        const fire = this.fire, fuel = this.fuel, owner = this.owner, type = this.type;
        this.wildList.length = 0;
        let cc = 0;
        this.chunkFire.fill(0);
        for (let i = 0; i < NT; i++) {
            if (this.glow[i] > 0)
                this.glow[i] = Math.max(0, this.glow[i] - dt * 0.07);
            const f = fire[i];
            if (f <= 0)
                continue;
            const o = owner[i], t = type[i];
            const x = i & 127, y = i >> 7;
            fuel[i] -= BURN[t] * (0.4 + f) * dt * (o === 2 ? 2.4 : 1);
            this.scorch[i] = Math.min(1, this.scorch[i] + dt * 0.5);
            if (fuel[i] <= 0) {
                fuel[i] = 0;
                fire[i] = 0;
                this.burnt[i] = o;
                owner[i] = 0;
                this.glow[i] = 1;
                this.scorch[i] = 1;
                continue;
            }
            fire[i] = Math.min(o === 2 ? 0.6 : 1, f + dt * 0.5);
            if (o === 1)
                this.wildList.push(i);
            else
                cc++;
            this.chunkFire[((y / CH) | 0) * NCH + ((x / CH) | 0)]++;
            if (this.stamp[i] === tn)
                continue;
            // spotting: wind-blown embers start new spot fires downwind
            if (o === 1 && f > 0.6 && Math.random() < 0.0016 * ws) {
                const a = this.windA + (Math.random() - 0.5) * 1.0, dd = 2 + Math.random() * 4;
                const sx = Math.round(x + Math.cos(a) * dd), sy = Math.round(y + Math.sin(a) * dd);
                if (sx > 1 && sy > 1 && sx < MAP - 2 && sy < MAP - 2)
                    this.ignite(sy * MAP + sx, 1, tn);
            }
            for (let k = 0; k < 8; k++) {
                const nx = x + N8X[k], ny = y + N8Y[k];
                if (nx < 0 || ny < 0 || nx >= MAP || ny >= MAP)
                    continue;
                const j = ny * MAP + nx;
                if (o === 2 && owner[j] === 1 && fire[j] > 0) {
                    fire[j] -= dt * 0.9;
                    if (fire[j] <= 0.02) {
                        fire[j] = 0;
                        owner[j] = 0;
                    }
                    else if (Math.random() < dt * 0.6 && type[j] !== TH) {
                        owner[j] = 2;
                        fire[j] = Math.min(fire[j], 0.5);
                    }
                    continue;
                }
                if (fire[j] > 0 || fuel[j] <= 0)
                    continue;
                const tj = type[j];
                const fl = FLAM[tj];
                if (fl <= 0)
                    continue;
                if (o === 2 && tj === TH)
                    continue;
                const dot = (N8X[k] * wx + N8Y[k] * wy) * (k >= 4 ? 0.7071 : 1);
                let wf = 1 + dot * ws * 1.8;
                if (wf < 0.12)
                    wf = 0.12;
                let p = SPREAD * fl * f * wf * dt * (k >= 4 ? 0.6 : 1);
                if (o === 2)
                    p *= 0.3;
                if (Math.random() < p)
                    this.ignite(j, o, tn);
            }
        }
        this.wildCount = this.wildList.length;
        this.counterCount = cc;
        for (let cy = 0; cy < NCH; cy++)
            for (let cx = 0; cx < NCH; cx++) {
                let hot = 0;
                for (let dy = -1; dy <= 1 && !hot; dy++)
                    for (let dx = -1; dx <= 1; dx++) {
                        const x = cx + dx, y = cy + dy;
                        if (x >= 0 && y >= 0 && x < NCH && y < NCH && this.chunkFire[y * NCH + x] > 0) {
                            hot = 1;
                            break;
                        }
                    }
                this.chunkHot[cy * NCH + cx] = hot;
            }
        for (const h of this.houses) {
            if (h.dead)
                continue;
            let nb = 0, fs = 0;
            for (const t of h.tiles) {
                if (fire[t] > 0 && owner[t] === 1)
                    nb++;
                fs += fuel[t];
            }
            const was = h.burning;
            h.burning = nb > 0;
            if (h.burning && !was)
                this.events.push({ type: 'houseFire', h });
            if (nb > 0)
                h.hp -= dt * nb * 0.011;
            if (h.hp <= 0 || fs < 8) {
                h.dead = true;
                h.burning = false;
                h.obj.st = h.ruin;
                for (const t of h.tiles) {
                    fire[t] = 0;
                    fuel[t] = 0;
                    this.burnt[t] = 1;
                    this.scorch[t] = 1;
                    this.glow[t] = 1;
                    owner[t] = 0;
                }
                this.events.push({ type: 'houseLost', h });
            }
        }
    }
    /** circle vs solid tiles + object colliders; mutates e */
    collide(e, r) {
        const tx0 = Math.floor((e.x - r) / TS), tx1 = Math.floor((e.x + r) / TS), ty0 = Math.floor((e.y - r) / TS), ty1 = Math.floor((e.y + r) / TS);
        for (let ty = ty0; ty <= ty1; ty++)
            for (let tx = tx0; tx <= tx1; tx++) {
                if (tx < 0 || ty < 0 || tx >= MAP || ty >= MAP)
                    continue;
                if (!this.solid[ty * MAP + tx])
                    continue;
                const cx = clamp(e.x, tx * TS, tx * TS + TS), cy = clamp(e.y, ty * TS, ty * TS + TS);
                const dx = e.x - cx, dy = e.y - cy;
                const d = Math.hypot(dx, dy);
                if (d < r) {
                    if (d < 0.001) {
                        e.y += r;
                    }
                    else {
                        e.x += dx / d * (r - d);
                        e.y += dy / d * (r - d);
                    }
                }
            }
        const ccx = Math.floor(e.x / TS / CH), ccy = Math.floor(e.y / TS / CH);
        for (let cy = ccy - 1; cy <= ccy + 1; cy++)
            for (let cx = ccx - 1; cx <= ccx + 1; cx++) {
                if (cx < 0 || cy < 0 || cx >= NCH || cy >= NCH)
                    continue;
                for (const o of this.chunks[cy * NCH + cx]) {
                    if (!o.col)
                        continue;
                    const dx = e.x - o.x, dy = e.y - o.y;
                    const rr = r + o.col;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < rr * rr) {
                        const d = Math.sqrt(d2) || 0.01;
                        e.x += dx / d * (rr - d);
                        e.y += dy / d * (rr - d);
                    }
                }
            }
        e.x = clamp(e.x, 2 * TS + r, WS - 2 * TS - r);
        e.y = clamp(e.y, 2 * TS + r, WS - 2 * TS - r);
    }
    isWater(wx, wy) { const t = this.tileAt(wx, wy); return t >= 0 && this.type[t] === TW; }
}

"use strict";
// ============================================================
// render.ts — custom software renderer
//  1. Ground: per-pixel inverse projection (rotating "mode-7" plane)
//     sampling a baked 1024² texture + live burn/ember/water state
//  2. Sprite-stack impostors composited into ALBEDO and EMISSION buffers
//  3. Post (CPU): screen-space light accumulation × albedo, emission,
//     bloom, heat haze, filmic tone curve with teal/orange split-tone,
//     vignette. Everything in software on ImageData.
// ============================================================
// Chase camera: behind-the-shoulder perspective. a = yaw + PI/2 keeps the
// sprite-stack impostor view-angle convention (psi = objectYaw - cam.a).
const FOV = 1.25, CAM_H = 30, CAM_BACK = 80, CAM_SIDE = 15, FAR = 470;
class Camera {
    constructor() {
        this.x = 512;
        this.y = 512;
        this.z = CAM_H;
        this.yaw = 0;
        this.a = Math.PI / 2;
        this.fx = 1;
        this.fy = 0;
        this.W = 480;
        this.H = 270;
        this.F = 343;
        this.hor = 98;
        this.shake = 0;
        this.sx = 0;
        this.sy = 0;
        this.setYaw(0);
    }
    setYaw(y) { this.yaw = y; this.a = y + Math.PI / 2; this.fx = Math.cos(y); this.fy = Math.sin(y); }
    setA(a) { this.setYaw(a - Math.PI / 2); }
    resize(W, H) { this.W = W; this.H = H; this.F = (W / 2) / Math.tan(FOV / 2); this.hor = Math.round(H * (W < H ? 0.42 : 0.36)); }
    proj(wx, wy, wz, o) {
        const dx = wx - this.x, dy = wy - this.y;
        const z = dx * this.fx + dy * this.fy;
        const l = -dx * this.fy + dy * this.fx;
        o.d = z;
        if (z < 6) {
            o.x = l >= 0 ? this.W + 300 : -300;
            o.y = this.H + 300;
            o.s = 0;
            return o;
        }
        const s = this.F / z;
        o.s = s;
        o.x = this.W * 0.5 + l * s + this.sx;
        o.y = this.hor + (this.z - wz) * s + this.sy;
        return o;
    }
    dirToWorld(mx, my) {
        const fx = this.fx, fy = this.fy;
        return [fx * -my + -fy * mx, fy * -my + fx * mx];
    }
}
function pnoise1(u, P, s) { const i = Math.floor(u), f = smooth01(u - i); const m = (q) => ((q % P) + P) % P; return lerp(hash2(m(i), 0, s), hash2(m(i + 1), 0, s), f); }
const FW = 10, FH = 20, FN = 8;
function buildFlames(pal) {
    const cols = pal.map(hex);
    const out = [];
    for (let f = 0; f < FN; f++) {
        const cv = mkCanvas(FW, FH);
        const x2 = ctx2d(cv);
        const img = x2.createImageData(FW, FH);
        const t = f / FN;
        const S = 14;
        for (let y = 0; y < FH; y++)
            for (let x = 0; x < FW; x++) {
                const nx = (x + 0.5) / FW - 0.5, ny = (y + 0.5) / FH;
                const n = (1 - t) * vnoise(x * 0.5, (y + t * S) * 0.33, 5) + t * vnoise(x * 0.5, (y + (t - 1) * S) * 0.33, 5);
                const hw = 0.1 + 0.4 * Math.pow(ny, 0.75);
                let heat = (1 - Math.abs(nx) / hw);
                heat = heat * Math.pow(ny, 0.55) * 1.3 - n * 0.6 + 0.12 - (1 - ny) * 0.15;
                let ci = -1;
                if (heat > 0.8)
                    ci = 0;
                else if (heat > 0.62)
                    ci = 1;
                else if (heat > 0.44)
                    ci = 2;
                else if (heat > 0.27)
                    ci = 3;
                else if (heat > 0.14)
                    ci = 4;
                if (ci >= 0) {
                    const o = (y * FW + x) * 4;
                    const c = cols[ci];
                    img.data[o] = c[0];
                    img.data[o + 1] = c[1];
                    img.data[o + 2] = c[2];
                    img.data[o + 3] = 255;
                }
            }
        x2.putImageData(img, 0, 0);
        out.push(cv);
    }
    return out;
}
class Renderer {
    constructor(c) {
        this.W = 0;
        this.H = 0;
        this.LW = 0;
        this.LH = 0;
        this.lutR = new Uint8Array(1024);
        this.lutG = new Uint8Array(1024);
        this.lutB = new Uint8Array(1024);
        this.lights = [];
        this.amb = [0.5, 0.56, 0.74];
        this.time = 0;
        this.haze = 1;
        this.exposure = 1;
        this.discs = new Map();
        this.mtn = null;
        this.glowA = null;
        this.disp = c;
        this.d = ctx2d(c);
        this.flamesW = buildFlames(['#fff6d8', '#ffd34a', '#ff7a1a', '#d0301a', '#5a1408']);
        this.flamesC = buildFlames(['#ffffff', '#b9fbff', '#3ff2ff', '#ff3fa4', '#6a1a7a']);
        this.buildLUT();
    }
    buildLUT() {
        const k = 1.35, norm = 1 - Math.exp(-k * 2.7);
        for (let v = 0; v < 1024; v++) {
            const x = v / 255 * this.exposure;
            let y = (1 - Math.exp(-x * k)) / norm;
            y = Math.min(1, y);
            y = lerp(y, smooth01(y), 0.3);
            const sh = (1 - y) * (1 - y);
            this.lutR[v] = clamp(Math.pow(y, 0.95) * 1.02, 0, 1) * 255;
            this.lutG[v] = clamp(y + 0.018 * sh, 0, 1) * 255;
            this.lutB[v] = clamp(y * 0.9 + 0.075 * sh * (1 - y) + 0.02, 0, 1) * 255;
        }
    }
    resize(W, H) {
        this.W = W;
        this.H = H;
        this.disp.width = W;
        this.disp.height = H;
        this.d = ctx2d(this.disp);
        this.alb = mkCanvas(W, H);
        this.a = ctx2d(this.alb, true);
        this.em = mkCanvas(W, H);
        this.e = ctx2d(this.em, true);
        this.gA = this.a.createImageData(W, H);
        this.gA32 = new Uint32Array(this.gA.data.buffer);
        this.gE = this.e.createImageData(W, H);
        this.gE32 = new Uint32Array(this.gE.data.buffer);
        this.out = this.d.createImageData(W, H);
        this.LW = Math.ceil(W / 4) + 2;
        this.LH = Math.ceil(H / 4) + 2;
        const n = this.LW * this.LH;
        this.Lr = new Float32Array(n);
        this.Lg = new Float32Array(n);
        this.Lb = new Float32Array(n);
        this.Br = new Float32Array(n);
        this.Bg = new Float32Array(n);
        this.Bb = new Float32Array(n);
        this.T = new Float32Array(n);
        this.RL = new Float32Array(this.LW * 3);
        this.RB = new Float32Array(this.LW * 3);
        this.xi = new Int32Array(W);
        this.xt = new Float32Array(W);
        for (let x = 0; x < W; x++) {
            const f = Math.max(0, x / 4 - 0.5);
            this.xi[x] = Math.min(this.LW - 3, f | 0);
            this.xt[x] = f - (f | 0);
        }
        this.vig = new Uint16Array(W * H);
        for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
                const dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2;
                const v = 1 - 0.32 * Math.pow(Math.min(1, (dx * dx * 0.8 + dy * dy) / 1.6), 1.4);
                this.vig[y * W + x] = (v * 256) | 0;
            }
    }
    addLight(sx, sy, r, g, b, rad) {
        if (sx < -rad || sy < -rad || sx > this.W + rad || sy > this.H + rad)
            return;
        this.lights.push(sx, sy, r, g, b, rad);
    }
    disc(r, col) {
        const key = r + col;
        let c = this.discs.get(key);
        if (!c) {
            const s = r * 2 + 1;
            c = mkCanvas(s, s);
            const x = ctx2d(c);
            x.fillStyle = col;
            for (let y = 0; y < s; y++)
                for (let xx = 0; xx < s; xx++) {
                    const dx = xx - r, dy = y - r;
                    if (dx * dx + dy * dy <= r * r + r * 0.6)
                        x.fillRect(xx, y, 1, 1);
                }
            this.discs.set(key, c);
        }
        return c;
    }
    /** sky panorama + perspective ground plane (software) */
    ground(w, cam, fireAng, heat) {
        const A = this.gA32, E = this.gE32, W = this.W, H = this.H, tex = w.tex, tt = w.texTile, type = w.type;
        const sc = w.scorch, fire = w.fire, burnt = w.burnt, glow = w.glow, own = w.owner, t = this.time;
        const hor = cam.hor + cam.sy, F = cam.F, fx = cam.fx, fy = cam.fy;
        if (!this.mtn || this.mtn.length !== W) {
            this.mtn = new Float32Array(W);
            this.glowA = new Float32Array(W);
        }
        const M = this.mtn, G = this.glowA;
        for (let x = 0; x < W; x++) {
            const ang = cam.yaw + Math.atan2(x - W / 2 - cam.sx, F);
            const u = ang / TAU;
            M[x] = 8 + pnoise1(u * 12, 12, 61) * 22 + pnoise1(u * 40, 40, 62) * 9 + pnoise1(u * 120, 120, 63) * 3;
            const c = Math.cos(ang - fireAng);
            G[x] = c > 0 ? Math.pow(c, 3) * heat : 0;
        }
        let k = 0;
        const FOGR = 14, FOGG = 16, FOGB = 24;
        for (let y = 0; y < H; y++) {
            if (y <= hor) {
                const ty = clamp(1 - (hor - y) / (hor + 1));
                for (let x = 0; x < W; x++, k++) {
                    const gl = G[x] * (0.35 + 0.65 * ty * ty);
                    let r = 6 + 30 * ty * ty + 150 * gl, g = 10 + 18 * ty * ty + 50 * gl, b = 22 + 8 * ty;
                    let er = 0, eg = 0, eb = 0;
                    const my = hor - M[x];
                    if (y > my) {
                        const dd = y - my;
                        r = 18 + 60 * G[x] * Math.exp(-dd / 8);
                        g = 20 + 18 * G[x] * Math.exp(-dd / 8);
                        b = 30;
                        if (G[x] > 0.3 && dd < 2 && hash2(x + (cam.yaw * 300 | 0), 1, 3) > 0.6) {
                            const fl = 0.5 + 0.5 * Math.sin(t * 9 + x);
                            er = 255 * fl * G[x];
                            eg = 90 * fl * G[x];
                            eb = 10 * fl;
                        }
                    }
                    else if (y < hor - 40 && hash2(x + (cam.yaw * 300 | 0), y, 9) > 0.997) {
                        r = g = b = 170;
                    }
                    A[k] = pack(r, g, b);
                    E[k] = (0xff000000 | ((eb | 0) << 16) | ((eg | 0) << 8) | (er | 0)) >>> 0;
                }
                continue;
            }
            const z = cam.z * F / (y - hor);
            if (z > FAR) {
                for (let x = 0; x < W; x++, k++) {
                    A[k] = pack(FOGR, FOGG, FOGB);
                    E[k] = 0xff000000;
                }
                continue;
            }
            const fog = clamp((z - 160) / (FAR - 160));
            const nf = 1 - fog;
            const stx = -fy * z / F, sty = fx * z / F;
            const x0 = -W / 2 - cam.sx;
            let wx = cam.x + fx * z + stx * x0, wy = cam.y + fy * z + sty * x0;
            for (let x = 0; x < W; x++, k++, wx += stx, wy += sty) {
                if (wx < 0 || wy < 0 || wx >= WS || wy >= WS) {
                    A[k] = pack(FOGR, FOGG + 4, FOGB);
                    E[k] = 0xff000000;
                    continue;
                }
                const ix = wx | 0, iy = wy | 0, ti = iy * WS + ix;
                let c = tex[ti];
                const tl = tt[ti];
                let er = 0, eg = 0, eb = 0;
                let r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
                const s = sc[tl];
                if (s > 0) {
                    const hv = (Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663)) >>> 24;
                    const lum = (r + g + b) * 0.333;
                    let tr, tg, tb;
                    if (burnt[tl] === 2) {
                        tr = lum * 0.3 + 26 + (hv & 15);
                        tg = lum * 0.32 + 30 + (hv & 15);
                        tb = lum * 0.36 + 40 + (hv & 15);
                    }
                    else {
                        tr = lum * 0.18 + 12 + (hv & 7);
                        tg = lum * 0.15 + 10 + (hv & 7);
                        tb = lum * 0.14 + 10 + (hv & 7);
                    }
                    r += (tr - r) * s;
                    g += (tg - g) * s;
                    b += (tb - b) * s;
                    const gl = glow[tl];
                    if (gl > 0 && hv > 205) {
                        const fl = gl * (0.55 + 0.45 * Math.sin(t * 5 + hv)) * (hv > 240 ? 1.4 : 0.8);
                        if (burnt[tl] === 2) {
                            er = 60 * fl;
                            eg = 170 * fl;
                            eb = 255 * fl;
                        }
                        else {
                            er = 255 * fl;
                            eg = 95 * fl;
                            eb = 22 * fl;
                        }
                    }
                }
                if (type[tl] === TW) {
                    const wv = Math.sin(ix * 0.29 + t * 1.6 + Math.sin(iy * 0.21 + t) * 2.2) + Math.sin(iy * 0.37 - t * 1.1);
                    if (wv > 1.6) {
                        r += 32;
                        g += 32;
                        b += 24;
                    }
                }
                const f = fire[tl];
                if (f > 0) {
                    const hv = (Math.imul(ix, 2654435761) ^ Math.imul(iy, 40503)) >>> 25;
                    const fl = f * (0.5 + 0.5 * Math.sin(t * 9 + hv)) * (hv > 64 ? 1 : 0.35);
                    if (own[tl] === 1) {
                        er += 200 * fl;
                        eg += 70 * fl;
                        eb += 12 * fl;
                    }
                    else {
                        er += 40 * fl;
                        eg += 150 * fl;
                        eb += 210 * fl;
                    }
                }
                if (fog > 0) {
                    r = r * nf + FOGR * fog;
                    g = g * nf + FOGG * fog;
                    b = b * nf + FOGB * fog;
                    er *= nf;
                    eg *= nf;
                    eb *= nf;
                }
                A[k] = pack(r, g, b);
                E[k] = er > 0 || eg > 0 || eb > 0 ? (0xff000000 | ((eb > 255 ? 255 : eb | 0) << 16) | ((eg > 255 ? 255 : eg | 0) << 8) | (er > 255 ? 255 : er | 0)) >>> 0 : 0xff000000;
            }
        }
        this.a.putImageData(this.gA, 0, 0);
        this.e.putImageData(this.gE, 0, 0);
        this.lights.length = 0;
    }
    post() {
        const W = this.W, H = this.H, LW = this.LW, LH = this.LH, n = LW * LH, t = this.time;
        const A = this.a.getImageData(0, 0, W, H).data, E = this.e.getImageData(0, 0, W, H).data;
        const Br = this.Br, Bg = this.Bg, Bb = this.Bb, T = this.T, Lr = this.Lr, Lg = this.Lg, Lb = this.Lb;
        Br.fill(0);
        Bg.fill(0);
        Bb.fill(0);
        Lr.fill(0);
        Lg.fill(0);
        Lb.fill(0);
        // bloom downsample (4×4 boxes)
        for (let y = 0; y < H; y++) {
            const row = ((y >> 2) + 1) * LW + 1;
            let i = y * W * 4;
            for (let x = 0; x < W; x++, i += 4) {
                const j = row + (x >> 2);
                Br[j] += E[i];
                Bg[j] += E[i + 1];
                Bb[j] += E[i + 2];
            }
        }
        for (let j = 0; j < n; j++) {
            Br[j] *= 0.0625;
            Bg[j] *= 0.0625;
            Bb[j] *= 0.0625;
        }
        for (let p = 0; p < 2; p++) {
            this.blur(Br, T);
            this.blur(Bg, T);
            this.blur(Bb, T);
        }
        // light splats (quarter-res)
        const L = this.lights;
        for (let q = 0; q < L.length; q += 6) {
            const cx = L[q] / 4 + 1, cy = L[q + 1] / 4 + 1, r = L[q + 2], g = L[q + 3], b = L[q + 4], rad = L[q + 5] / 4;
            const r2 = rad * rad;
            const x0 = Math.max(0, Math.floor(cx - rad)), x1 = Math.min(LW - 1, Math.ceil(cx + rad)), y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(LH - 1, Math.ceil(cy + rad));
            for (let y = y0; y <= y1; y++) {
                const dy = y - cy;
                const dy2 = dy * dy * 1.35;
                let j = y * LW + x0;
                for (let x = x0; x <= x1; x++, j++) {
                    const dx = x - cx;
                    const d2 = dx * dx + dy2;
                    if (d2 >= r2)
                        continue;
                    let w = 1 - d2 / r2;
                    w *= w;
                    Lr[j] += r * w;
                    Lg[j] += g * w;
                    Lb[j] += b * w;
                }
            }
        }
        // compose
        const O = this.out.data, xi = this.xi, xt = this.xt, RL = this.RL, RB = this.RB, vig = this.vig;
        const ar = this.amb[0], ag = this.amb[1], ab = this.amb[2], lR = this.lutR, lG = this.lutG, lB = this.lutB;
        const hz = this.haze;
        for (let y = 0; y < H; y++) {
            const fy = y / 4 + 0.5;
            let y0 = fy | 0;
            const ty = fy - y0;
            if (y0 > LH - 2)
                y0 = LH - 2;
            const r0 = y0 * LW, r1 = r0 + LW;
            for (let x = 0; x < LW; x++) {
                const a = r0 + x, b = r1 + x, k = x * 3;
                RL[k] = Lr[a] + (Lr[b] - Lr[a]) * ty;
                RL[k + 1] = Lg[a] + (Lg[b] - Lg[a]) * ty;
                RL[k + 2] = Lb[a] + (Lb[b] - Lb[a]) * ty;
                RB[k] = Br[a] + (Br[b] - Br[a]) * ty;
                RB[k + 1] = Bg[a] + (Bg[b] - Bg[a]) * ty;
                RB[k + 2] = Bb[a] + (Bb[b] - Bb[a]) * ty;
            }
            const hs = Math.sin(y * 0.85 + t * 11);
            let i = y * W * 4, p = y * W;
            for (let x = 0; x < W; x++, i += 4, p++) {
                const k = (xi[x] + 1) * 3, tx = xt[x];
                const lr = RL[k] + (RL[k + 3] - RL[k]) * tx, lg = RL[k + 1] + (RL[k + 4] - RL[k + 1]) * tx, lb = RL[k + 2] + (RL[k + 5] - RL[k + 2]) * tx;
                const br = RB[k] + (RB[k + 3] - RB[k]) * tx, bg = RB[k + 1] + (RB[k + 4] - RB[k + 1]) * tx, bb = RB[k + 2] + (RB[k + 5] - RB[k + 2]) * tx;
                let si = i;
                const bl = br + bg * 0.5;
                if (bl > 70 && hz > 0) {
                    const off = Math.round(hs * Math.min(1.6, (bl - 70) / 90) * hz);
                    const xx = x + off;
                    if (xx >= 0 && xx < W)
                        si = i + off * 4;
                }
                let r = A[si] * (ar + lr) + E[si] + br * 0.85;
                let g = A[si + 1] * (ag + lg) + E[si + 1] + bg * 0.85;
                let b = A[si + 2] * (ab + lb) + E[si + 2] + bb * 0.85;
                r = r > 1023 ? 1023 : r;
                g = g > 1023 ? 1023 : g;
                b = b > 1023 ? 1023 : b;
                const v = vig[p];
                O[i] = (lR[r | 0] * v) >> 8;
                O[i + 1] = (lG[g | 0] * v) >> 8;
                O[i + 2] = (lB[b | 0] * v) >> 8;
                O[i + 3] = 255;
            }
        }
        this.d.putImageData(this.out, 0, 0);
    }
    blur(a, t) {
        const LW = this.LW, LH = this.LH;
        for (let y = 0; y < LH; y++) {
            const r = y * LW;
            for (let x = 0; x < LW; x++) {
                let s = 0, c = 0;
                for (let k = -2; k <= 2; k++) {
                    const xx = x + k;
                    if (xx >= 0 && xx < LW) {
                        s += a[r + xx];
                        c++;
                    }
                }
                t[r + x] = s / c;
            }
        }
        for (let y = 0; y < LH; y++)
            for (let x = 0; x < LW; x++) {
                let s = 0, c = 0;
                for (let k = -2; k <= 2; k++) {
                    const yy = y + k;
                    if (yy >= 0 && yy < LH) {
                        s += t[yy * LW + x];
                        c++;
                    }
                }
                a[y * LW + x] = s / c * 1.15;
            }
    }
}

"use strict";
// ============================================================
// fx.ts — particle VFX (counterflame stream, smoke, embers, sparks,
// steam, retardant, debris, shockwave rings, flashes)
// ============================================================
const PK_CFLAME = 0, PK_SPARK = 1, PK_SMOKE = 2, PK_STEAM = 3, PK_ASH = 4, PK_EMBER = 5, PK_RING = 6, PK_FLASH = 7, PK_RET = 8, PK_DEBRIS = 9, PK_WFLAME = 10, PK_DUST = 11;
class Part {
    constructor() {
        this.k = 0;
        this.x = 0;
        this.y = 0;
        this.z = 0;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.life = 0;
        this.max = 1;
        this.size = 1;
        this.grow = 0;
        this.drag = 0;
        this.grav = 0;
        this.c = '#fff';
        this.hit = 0;
        this.tt = 0;
        this.col = [255, 255, 255];
        this.alive = false;
    }
}
const CFL = ['#e8ffff', '#7ff8ff', '#3ff2ff', '#3fb8ff', '#ff3fa4', '#b02a9a', '#6a1a7a'];
const WFL = ['#fff6d8', '#ffd34a', '#ff7a1a', '#d0301a', '#7a1808'];
const SMOKE = ['#3a3438', '#2a2629', '#1c1a1e', '#141215'];
class FX {
    constructor() {
        this.ps = [];
        this.max = 2400;
    }
    spawn(k, x, y, z, vx, vy, vz, life, size = 1) {
        let p;
        if (this.ps.length >= this.max) {
            p = this.ps[(Math.random() * this.ps.length) | 0];
        }
        else {
            p = new Part();
            this.ps.push(p);
        }
        p.k = k;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.life = 0;
        p.max = life;
        p.size = size;
        p.grow = 0;
        p.drag = 0;
        p.grav = 0;
        p.hit = 0;
        p.tt = 0;
        p.alive = true;
        return p;
    }
    clear() { this.ps.length = 0; }
    burst(k, x, y, z, n, sp, life, size = 1, up = 0) {
        for (let i = 0; i < n; i++) {
            const a = rand(0, TAU), s = rand(0.2, 1) * sp;
            const p = this.spawn(k, x, y, z, Math.cos(a) * s, Math.sin(a) * s, rand(0, 1) * up + up * 0.3, life * rand(0.6, 1.2), size);
            if (k === PK_SPARK || k === PK_DEBRIS)
                p.grav = 160;
            if (k === PK_SMOKE || k === PK_STEAM) {
                p.grow = size * 1.5;
                p.drag = 1.5;
            }
            if (k === PK_FLASH)
                p.drag = 8;
        }
    }
    smoke(x, y, z, size = 2, life = 2.5) {
        const p = this.spawn(PK_SMOKE, x + rand(-3, 3), y + rand(-3, 3), z, rand(-4, 4), rand(-4, 4), rand(14, 24), life * rand(0.7, 1.2), size);
        p.grow = 2.4;
        p.drag = 0.5;
        return p;
    }
    ring(x, y, r, col, life = 0.4) { const p = this.spawn(PK_RING, x, y, 1, 0, 0, 0, life, r); p.c = col; return p; }
    flash(x, y, z, r, col, life = 0.25) {
        const p = this.spawn(PK_FLASH, x, y, z, 0, 0, 0, life, r);
        p.c = col;
        const c = hex(col);
        p.col = [c[0] / 255 * 1.5, c[1] / 255 * 1.5, c[2] / 255 * 1.5];
        return p;
    }
    update(dt, w) {
        const wx = Math.cos(w.windA) * w.windS * 22, wy = Math.sin(w.windA) * w.windS * 22;
        let j = 0;
        for (let i = 0; i < this.ps.length; i++) {
            const p = this.ps[i];
            p.life += dt;
            if (p.life >= p.max)
                continue;
            if (p.drag) {
                const d = Math.max(0, 1 - p.drag * dt);
                p.vx *= d;
                p.vy *= d;
                p.vz *= d;
            }
            if (p.k === PK_SMOKE || p.k === PK_ASH || p.k === PK_EMBER || p.k === PK_STEAM) {
                p.vx += (wx - p.vx) * dt * 0.6;
                p.vy += (wy - p.vy) * dt * 0.6;
            }
            p.vz -= p.grav * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.z < 0) {
                if (p.k === PK_SPARK || p.k === PK_DEBRIS) {
                    p.z = 0;
                    p.vz *= -0.35;
                    p.vx *= 0.6;
                    p.vy *= 0.6;
                }
                else if (p.k === PK_RET) {
                    p.life = p.max;
                    continue;
                }
                else
                    p.z = 0;
            }
            p.size += p.grow * dt;
            this.ps[j++] = p;
        }
        this.ps.length = j;
    }
    draw(r, cam, lightEvery = 4) {
        const A = r.a, E = r.e, P = { x: 0, y: 0, d: 0, s: 0 };
        let li = 0;
        const W = r.W, H = r.H;
        const R = (v) => Math.min(36, Math.max(0, Math.round(v)));
        for (const p of this.ps) {
            const k = p.k;
            if (k !== PK_SMOKE && k !== PK_STEAM && k !== PK_ASH && k !== PK_RET && k !== PK_DEBRIS && k !== PK_DUST)
                continue;
            cam.proj(p.x, p.y, p.z, P);
            if (P.s <= 0 || P.x < -40 || P.y < -40 || P.x > W + 40 || P.y > H + 40)
                continue;
            const t = p.life / p.max;
            const s = P.s;
            if (k === PK_SMOKE) {
                const rad = Math.max(1, R(p.size * s * 0.7));
                const ci = Math.min(3, (t * 4) | 0);
                const a = (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85) * 0.5;
                A.globalAlpha = a;
                A.drawImage(r.disc(rad, SMOKE[ci]), Math.round(P.x - rad), Math.round(P.y - rad));
                E.globalAlpha = a * 0.7;
                E.drawImage(r.disc(rad, '#000'), Math.round(P.x - rad), Math.round(P.y - rad));
            }
            else if (k === PK_STEAM) {
                const rad = Math.max(1, R(p.size * s * 0.7));
                A.globalAlpha = (1 - t) * 0.5;
                A.drawImage(r.disc(rad, '#c8dce0'), Math.round(P.x - rad), Math.round(P.y - rad));
            }
            else if (k === PK_ASH) {
                A.globalAlpha = 1 - t;
                A.fillStyle = '#9a9690';
                const q = Math.max(1, Math.round(s * 0.5));
                A.fillRect(P.x | 0, P.y | 0, q, q);
            }
            else if (k === PK_RET) {
                A.globalAlpha = 0.9;
                A.fillStyle = (p.hit & 1) ? '#c42a4a' : '#e8506a';
                const q = Math.max(1, Math.round(s * p.size * 0.6));
                A.fillRect(P.x | 0, P.y | 0, q, q * 2);
            }
            else if (k === PK_DEBRIS) {
                A.globalAlpha = 1;
                A.fillStyle = p.c;
                const q = Math.max(1, Math.round(s * p.size * 0.5));
                A.fillRect(P.x | 0, P.y | 0, q, q);
            }
            else if (k === PK_DUST) {
                const rad = Math.max(1, R(p.size * s * 0.6));
                A.globalAlpha = (1 - t) * 0.35;
                A.drawImage(r.disc(rad, '#8a7a5a'), Math.round(P.x - rad), Math.round(P.y - rad));
            }
        }
        A.globalAlpha = 1;
        E.globalAlpha = 1;
        E.globalCompositeOperation = 'lighter';
        for (const p of this.ps) {
            const k = p.k;
            if (k === PK_SMOKE || k === PK_STEAM || k === PK_ASH || k === PK_RET || k === PK_DEBRIS || k === PK_DUST)
                continue;
            cam.proj(p.x, p.y, p.z, P);
            if (P.s <= 0 || P.x < -60 || P.y < -60 || P.x > W + 60 || P.y > H + 60)
                continue;
            const t = p.life / p.max;
            const s = P.s;
            if (k === PK_CFLAME || k === PK_WFLAME) {
                const pal = k === PK_CFLAME ? CFL : WFL;
                const ci = Math.min(pal.length - 1, (t * pal.length) | 0);
                const rad = R(p.size * (0.6 + t * 1.6) * s * 0.6);
                E.globalAlpha = 1 - t * 0.6;
                E.drawImage(r.disc(rad, pal[ci]), Math.round(P.x - rad), Math.round(P.y - rad));
                if ((li++ % lightEvery) === 0) {
                    const lr = Math.min(120, 22 * s);
                    if (k === PK_CFLAME)
                        r.addLight(P.x, P.y, 0.18 * (1 - t), 0.55 * (1 - t), 0.75 * (1 - t), lr);
                    else
                        r.addLight(P.x, P.y, 0.6 * (1 - t), 0.3 * (1 - t), 0.08, lr);
                }
            }
            else if (k === PK_SPARK || k === PK_EMBER) {
                E.globalAlpha = 1 - t;
                E.fillStyle = p.c;
                const q = Math.max(1, Math.round(p.size * s * 0.4));
                E.fillRect(P.x | 0, P.y | 0, q, q);
            }
            else if (k === PK_FLASH) {
                const rad = Math.max(1, R(p.size * (1 - t * 0.5) * s * 0.6));
                E.globalAlpha = 1 - t;
                E.drawImage(r.disc(rad, p.c), Math.round(P.x - rad), Math.round(P.y - rad));
                r.addLight(P.x, P.y, p.col[0] * (1 - t), p.col[1] * (1 - t), p.col[2] * (1 - t), Math.min(160, p.size * 3 * s));
            }
            else if (k === PK_RING) {
                const rad = p.size * (0.3 + t * 1.2) * s;
                E.globalAlpha = 1 - t;
                E.strokeStyle = p.c;
                E.lineWidth = Math.max(1, s * 0.5);
                E.beginPath();
                E.ellipse(Math.round(P.x), Math.round(P.y), rad, rad * 0.3, 0, 0, TAU);
                E.stroke();
            }
        }
        E.globalAlpha = 1;
        E.globalCompositeOperation = 'source-over';
    }
}

"use strict";
// ============================================================
// hud.ts — pixel font, sprites, HUD (Zelda / Griffey Baseball / Cool Spot)
// ============================================================
const GLYPHS = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
    E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], 'Ñ': [13, 22, 0, 25, 21, 19, 17],
    '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31], '3': [31, 2, 4, 2, 1, 17, 14],
    '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14], '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8],
    '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 2, 12],
    '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], ':': [0, 12, 12, 0, 12, 12, 0],
    '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '%': [24, 25, 2, 4, 8, 19, 3], '/': [1, 1, 2, 4, 8, 16, 16], "'": [4, 4, 8, 0, 0, 0, 0],
    '"': [10, 10, 0, 0, 0, 0, 0], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '>': [8, 4, 2, 1, 2, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2],
    '=': [0, 0, 31, 0, 31, 0, 0], '#': [10, 31, 10, 10, 31, 10, 0], '^': [4, 14, 21, 4, 4, 4, 4], '*': [0, 21, 14, 31, 14, 21, 0], '&': [12, 18, 20, 8, 21, 18, 13],
    'v': [4, 4, 4, 4, 21, 14, 4], '@': [14, 17, 23, 21, 23, 16, 14], '|': [4, 4, 4, 4, 4, 4, 4], '_': [0, 0, 0, 0, 0, 0, 31], '©': [14, 17, 23, 25, 23, 17, 14],
};
class Font {
    constructor() {
        this.map = new Map();
        this.cache = new Map();
        const keys = Object.keys(GLYPHS);
        this.atlas = mkCanvas(keys.length * 6, 7);
        const x = ctx2d(this.atlas);
        x.fillStyle = '#fff';
        keys.forEach((k, i) => { this.map.set(k, i); GLYPHS[k].forEach((row, y) => { for (let b = 0; b < 5; b++)
            if (row & (16 >> b))
                x.fillRect(i * 6 + b, y, 1, 1); }); });
    }
    col(c) {
        let a = this.cache.get(c);
        if (a)
            return a;
        a = mkCanvas(this.atlas.width, 7);
        const x = ctx2d(a);
        x.drawImage(this.atlas, 0, 0);
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = c;
        x.fillRect(0, 0, a.width, 7);
        this.cache.set(c, a);
        return a;
    }
    w(s, sc = 1) { return s.length * 6 * sc - sc; }
    glyph(ctx, ch, x, y, col, sc) {
        const i = this.map.get(ch);
        if (i === undefined)
            return;
        ctx.drawImage(this.col(col), i * 6, 0, 5, 7, x, y, 5 * sc, 7 * sc);
    }
    draw(ctx, s, x, y, col, sc = 1, align = 'l', shadow = '#000', wob = 0, t = 0) {
        s = s.toUpperCase().replace(/ñ/g, 'Ñ');
        let w = this.w(s, sc);
        if (align === 'c')
            x -= w / 2;
        else if (align === 'r')
            x -= w;
        x = Math.round(x);
        y = Math.round(y);
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (ch === ' ')
                continue;
            const oy = wob ? Math.round(Math.sin(t * 8 + i * 0.7) * wob) : 0;
            if (shadow)
                this.glyph(ctx, ch, x + i * 6 * sc + sc, y + oy + sc, shadow, sc);
            this.glyph(ctx, ch, x + i * 6 * sc, y + oy, col, sc);
        }
    }
    outline(ctx, s, x, y, col, oc, sc = 1, align = 'c', wob = 0, t = 0, ow = 1) {
        s = s.toUpperCase();
        let w = this.w(s, sc);
        if (align === 'c')
            x -= w / 2;
        else if (align === 'r')
            x -= w;
        x = Math.round(x);
        y = Math.round(y);
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (ch === ' ')
                continue;
            const oy = wob ? Math.round(Math.sin(t * 7 + i * 0.6) * wob) : 0;
            const gx = x + i * 6 * sc, gy = y + oy;
            for (let dy = -ow; dy <= ow; dy++)
                for (let dx = -ow; dx <= ow; dx++)
                    if (dx || dy)
                        this.glyph(ctx, ch, gx + dx, gy + dy, oc, sc);
            this.glyph(ctx, ch, gx, gy + ow, oc, sc);
            this.glyph(ctx, ch, gx, gy, col, sc);
        }
    }
}
function sprite(rows, pal) {
    const c = mkCanvas(rows[0].length, rows.length);
    const x = ctx2d(c);
    rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) {
        const p = pal[r[i]];
        if (p) {
            x.fillStyle = p;
            x.fillRect(i, y, 1, 1);
        }
    } });
    return c;
}
const SPR = {};
function buildSprites() {
    const H = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
    SPR.heartF = sprite(H, { r: '#ff2a4a', w: '#ffd0d8' });
    SPR.heartE = sprite(H, { r: '#3a1424', w: '#3a1424' });
    SPR.heartL = sprite(H.map(r => r.slice(0, 4) + r.slice(4).replace(/[rw]/g, '.')), { r: '#ff2a4a', w: '#ffd0d8' });
    SPR.fireface = sprite(['....o....', '...oyo...', '..oyyyo..', '.oyywyyo.', '.oybybyo.', 'oyyyyyyyo', 'oyyrrryyo', '.oyyyyyo.', '..ooooo..'], { o: '#d0301a', y: '#ffb02a', w: '#fff6d8', b: '#120c10', r: '#5a1408' });
    SPR.coolface = sprite(['....c....', '...cwc...', '..cwwwc..', '.cwwwwwc.', '.cwbwbwc.', 'cwwwwwwwc', 'cwbwwwbwc', '.cwbbbwc.', '..ccccc..'], { c: '#ff3fa4', w: '#3ff2ff', b: '#120c10' });
    SPR.burner = sprite(['........cc..', '.......cwwc.', '........cc..', '.gggggggggs.', 'ggGGGGGGGgs.', '.gg.rr......', '.gg.rr......', '.gg.........'], { c: '#3ff2ff', w: '#ffffff', g: '#6a7078', G: '#b8c0c8', s: '#ffd34a', r: '#c02a1a' });
    SPR.flaregun = sprite(['..........m.', '.ooooooo.mwm', 'oOOOOOOOo.m.', '.oo.yy......', '.oo.........', '.oo.........'], { o: '#c0301a', O: '#ff7a5a', m: '#ff3fa4', w: '#ffffff', y: '#ffd34a' });
    SPR.house = sprite(['...rr...', '..rrrr..', '.rrrrrr.', 'rrrrrrrr', '.wwwwww.', '.wyww.w.', '.wyww.w.'], { r: '#b8383b', w: '#d8c08a', y: '#ffcf6b' });
    SPR.houseX = sprite(['........', '..k..k..', '.kkkkkk.', 'kk.kk.kk', '.kkkkkk.', '.k.kk.k.', '.kkkkkk.'], { k: '#3a2a24' });
    SPR.person = sprite(['.s.', 'sss', '.b.', 'b.b'], { s: '#ffcf6b', b: '#5885a2' });
    SPR.chief = sprite([
        '.....wwwwww.....', '...wwwwwwwwww...', '..wwwwggwwwwww..', '.wwwwwwwwwwwwww.', '.kkkkkkkkkkkkkk.', '...ssssssssss...',
        '..ssbsssssbsss..', '..ssssssssssss..', '..sssssnnsssss..', '..sMMMMMMMMMMs..', '...ssssssssss...', '....ssmmmmss....',
        '.....ssssss.....', '...rrrrrrrrrr...', '..rryrrrrrryrr..', '.rrrrrrrrrrrrrr.'
    ], { w: '#f2f0e8', g: '#e0b84a', k: '#2a2a2a', s: '#e0a070', b: '#120c10', n: '#c07a50', M: '#6a6a6a', m: '#7a2a20', r: '#c8a65a', y: '#d8ff4a' });
    SPR.ball = sprite(['.www.', 'wrwrw', 'wwwww', 'wrwrw', '.www.'], { w: '#f2f0e8', r: '#d0301a' });
}
class HUD {
    constructor() {
        this.f = new Font();
        this.miniT = 0;
        buildSprites();
        this.mini = mkCanvas(64, 64);
        this.mx = ctx2d(this.mini);
    }
    box(c, x, y, w, h, fill = '#0a0c1a', edge = '#f2f0e8', edge2 = '#5885a2') {
        x = Math.round(x);
        y = Math.round(y);
        c.fillStyle = '#000';
        c.fillRect(x - 2, y - 2, w + 4, h + 4);
        c.fillStyle = edge2;
        c.fillRect(x - 1, y - 1, w + 2, h + 2);
        c.fillStyle = edge;
        c.fillRect(x, y, w, h);
        c.fillStyle = fill;
        c.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
    hearts(c, x, y, hp, max, t, low) {
        const n = Math.ceil(max / 2);
        for (let i = 0; i < n; i++) {
            const hx = x + (i % 10) * 8, hy = y + Math.floor(i / 10) * 7;
            const v = hp - i * 2;
            const beat = low && v > 0 && Math.sin(t * 10) > 0.3 ? -1 : 0;
            c.drawImage(SPR.heartE, hx + 1, hy + 1);
            c.drawImage(v >= 2 ? SPR.heartF : v === 1 ? SPR.heartL : SPR.heartE, hx, hy + beat);
        }
    }
    updateMini(w) {
        const x = this.mx;
        const img = x.createImageData(64, 64);
        const d = img.data;
        const blink = (performance.now() / 250 | 0) & 1;
        for (let y = 0; y < 64; y++)
            for (let xx = 0; xx < 64; xx++) {
                let r = 0, g = 0, b = 0, fire = 0, own = 0, sc = 0, typ = TG;
                for (let k = 0; k < 4; k++) {
                    const i = (y * 2 + (k >> 1)) * MAP + xx * 2 + (k & 1);
                    if (w.fire[i] > 0) {
                        fire = 1;
                        own = w.owner[i];
                    }
                    sc += w.scorch[i];
                    if (k === 0)
                        typ = w.type[i];
                }
                const T = typ;
                if (T === TW) {
                    r = 20;
                    g = 70;
                    b = 100;
                }
                else if (T === TR || T === TP) {
                    r = 70;
                    g = 70;
                    b = 76;
                }
                else if (T === TH) {
                    r = 200;
                    g = 170;
                    b = 110;
                }
                else if (T === TF) {
                    r = 24;
                    g = 50;
                    b = 24;
                }
                else if (T === TB) {
                    r = 110;
                    g = 96;
                    b = 50;
                }
                else if (T === TK) {
                    r = 80;
                    g = 76;
                    b = 70;
                }
                else {
                    r = 50;
                    g = 74;
                    b = 36;
                }
                if (sc > 2) {
                    r = r * 0.3 + 10;
                    g = g * 0.3 + 8;
                    b = b * 0.3 + 10;
                }
                if (fire) {
                    if (own === 1) {
                        r = 255;
                        g = blink ? 120 : 70;
                        b = 10;
                    }
                    else {
                        r = 60;
                        g = 230;
                        b = 255;
                    }
                }
                const o = (y * 64 + xx) * 4;
                d[o] = r;
                d[o + 1] = g;
                d[o + 2] = b;
                d[o + 3] = 255;
            }
        for (const h of w.houses) {
            if (!h.dead)
                continue;
            const hx = (h.x / TS / 2) | 0, hy = (h.y / TS / 2) | 0;
            for (let k = -1; k <= 0; k++)
                for (let j = -1; j <= 0; j++) {
                    const o = ((hy + k) * 64 + hx + j) * 4;
                    if (o >= 0) {
                        d[o] = 70;
                        d[o + 1] = 20;
                        d[o + 2] = 20;
                    }
                }
        }
        x.putImageData(img, 0, 0);
    }
    minimap(c, g, x, y) {
        this.box(c, x, y, 66, 66, '#000');
        c.drawImage(this.mini, x + 1, y + 1);
        const p = g.player;
        const px = x + 1 + p.x / TS / 2, py = y + 1 + p.y / TS / 2;
        // view cone
        c.strokeStyle = 'rgba(255,255,255,0.5)';
        c.beginPath();
        const a = g.cam.a - Math.PI / 2;
        c.moveTo(px, py);
        c.lineTo(px + Math.cos(a - 0.5) * 9, py + Math.sin(a - 0.5) * 9);
        c.moveTo(px, py);
        c.lineTo(px + Math.cos(a + 0.5) * 9, py + Math.sin(a + 0.5) * 9);
        c.stroke();
        const tk = g.world.truck;
        c.fillStyle = (g.time * 4 | 0) & 1 ? '#ff2a2a' : '#3a6aff';
        c.fillRect(x + tk.x / TS / 2, y + tk.y / TS / 2, 2, 2);
        for (const s of g.survivors) {
            if ((g.time * 5 | 0) & 1) {
                c.fillStyle = '#ffe23f';
                c.fillRect(x + s.x / TS / 2, y + s.y / TS / 2, 2, 2);
            }
        }
        for (const e of g.enemies) {
            c.fillStyle = '#ff3fa4';
            c.fillRect(x + 1 + e.x / TS / 2, y + 1 + e.y / TS / 2, 1, 1);
        }
        c.fillStyle = (g.time * 6 | 0) & 1 ? '#fff' : '#3ff2ff';
        c.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
    }
    play(c, g) {
        const W = g.r.W, H = g.r.H, f = this.f, p = g.player, t = g.time;
        // ---- Zelda: -LIFE- + hearts + magic(fuel) meter ----
        f.draw(c, '-LIFE-', 8 + Math.ceil(p.maxHp / 2) * 4 - 17, 5, COL.red, 1);
        this.hearts(c, 8, 15, p.hp, p.maxHp, t, p.hp <= 2);
        const fy = 16 + Math.ceil(p.maxHp / 20) * 7 + 2;
        c.fillStyle = '#000';
        c.fillRect(7, fy - 1, 52, 7);
        c.fillStyle = '#f2f0e8';
        c.fillRect(8, fy, 50, 5);
        c.fillStyle = '#0a0c1a';
        c.fillRect(9, fy + 1, 48, 3);
        const fl = p.fuel / 100;
        const low = p.fuel < 20;
        c.fillStyle = low && (t * 6 | 0) & 1 ? '#ff3fa4' : '#3ff2ff';
        c.fillRect(9, fy + 1, Math.round(48 * fl), 3);
        c.fillStyle = '#b9fbff';
        c.fillRect(9, fy + 1, Math.round(48 * fl), 1);
        f.draw(c, 'FUEL', 61, fy - 1, low ? COL.magenta : COL.cyan, 1);
        if (p.refuel > 0)
            f.draw(c, 'REFUELING', 8, fy + 8, (t * 5 | 0) & 1 ? COL.cyan : COL.white, 1);
        // ---- Cool Spot containment meter (top centre) ----
        const cx = W / 2;
        const pct = Math.round(g.containShown);
        const contained = g.world.wildCount === 0;
        const bw = Math.min(120, W - 220 > 80 ? 120 : 80);
        const bx = Math.round(cx - bw / 2), by = 18;
        const bounce = Math.max(0, g.containBump) * 3;
        c.drawImage(contained ? SPR.coolface : SPR.fireface, bx - 14, by - 7 - Math.round(Math.abs(Math.sin(t * 6)) * 2));
        f.outline(c, 'CONTAINED', cx - 8, 4, COL.gold, '#4a1408', 1, 'c', 0, t);
        f.outline(c, pct + '%', bx + bw + 4, by - (W < 420 ? 0 : 6) - bounce, pct > 70 ? COL.cyan : pct > 35 ? COL.gold : COL.orange, '#000', W < 420 ? 1 : 2, 'l', 0, t);
        c.fillStyle = '#000';
        c.fillRect(bx - 1, by - 1, bw + 2, 8);
        for (let i = 0; i < bw; i += 4) {
            const on = i / bw < pct / 100;
            c.fillStyle = on ? (pct > 70 ? '#3ff2ff' : pct > 35 ? '#ffd34a' : '#ff7a1a') : '#2a1a1a';
            c.fillRect(bx + i, by, 3, 6);
            if (on) {
                c.fillStyle = 'rgba(255,255,255,0.45)';
                c.fillRect(bx + i, by, 3, 1);
            }
        }
        // ---- minimap (Zelda dungeon map) ----
        if (g.time - this.miniT > 0.25) {
            this.miniT = g.time;
            this.updateMini(g.world);
        }
        this.minimap(c, g, W - 70, 6);
        // houses remaining
        const alive = g.world.houses.filter(h => !h.dead).length, tot = g.world.houses.length;
        c.drawImage(SPR.house, W - 70, 78);
        f.draw(c, alive + '/' + tot, W - 60, 78, alive < tot * 0.5 ? COL.orange : COL.cream, 1);
        if (g.survivors.length) {
            c.drawImage(SPR.person, W - 28, 79);
            f.draw(c, 'X' + g.survivors.length, W - 23, 78, COL.gold, 1);
        }
        // ---- Zelda B/A item boxes (bottom-left) ----
        const iy = H - 34;
        const touch = Input.touch;
        if (!touch) {
            this.box(c, 8, iy, 24, 24, '#0a0c1a', p.flareCD > 0 ? '#5a5a6a' : '#f2f0e8');
            c.drawImage(SPR.flaregun, 14, iy + 9);
            f.draw(c, 'B', 4, iy - 4, COL.gold, 1);
            this.box(c, 38, iy, 24, 24, '#0a0c1a', p.firing ? '#3ff2ff' : '#f2f0e8');
            c.drawImage(SPR.burner, 44, iy + 8);
            f.draw(c, 'A', 34, iy - 4, COL.gold, 1);
            f.draw(c, 'RMB', 9, iy + 26, '#8a8aa0', 1);
            f.draw(c, 'LMB', 39, iy + 26, '#8a8aa0', 1);
        }
        // ---- Griffey-style scoreboard (bottom-right) ----
        const sw = 112, sh = 34, sx = W - sw - 6, sy = H - sh - 6;
        c.fillStyle = '#000';
        c.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
        c.fillStyle = '#f2f0e8';
        c.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
        c.fillStyle = '#1f5a2a';
        c.fillRect(sx, sy, sw, sh);
        c.fillStyle = '#2f7a36';
        for (let i = 0; i < sw; i += 8)
            c.fillRect(sx + i, sy, 4, sh);
        c.fillStyle = '#0a1a0c';
        c.fillRect(sx + 2, sy + 2, sw - 4, 10);
        const tl = Math.max(0, g.waveLen - g.waveT);
        const mm = Math.floor(tl / 60), ss = Math.floor(tl % 60);
        f.draw(c, 'INN ' + g.wave, sx + 4, sy + 4, COL.gold, 1, 'l', null);
        f.draw(c, g.tanker ? 'TANKER!' : (mm + ':' + (ss < 10 ? '0' : '') + ss), sx + sw - 4, sy + 4, tl < 10 && !g.tanker ? COL.red : COL.white, 1, 'r', null);
        f.draw(c, ('0000000' + g.score).slice(-7), sx + 4, sy + 15, COL.white, 1, 'l', '#0a1a0c');
        if (g.combo > 1)
            f.draw(c, 'X' + g.combo, sx + sw - 4, sy + 15, COL.magenta, 1, 'r', '#000', 1, t);
        // wind sock
        const wa = g.world.windA - g.cam.a;
        const wsx = sx + 4, wsy = sy + 25;
        f.draw(c, 'WIND', wsx, wsy, COL.cream, 1, 'l', '#0a1a0c');
        const ax = wsx + 36, ay = wsy + 3;
        const dx = Math.cos(wa), dy = Math.sin(wa) * PITCH;
        c.fillStyle = '#fff';
        for (let i = -4; i <= 4; i++)
            c.fillRect(Math.round(ax + dx * i), Math.round(ay + dy * i), 1, 1);
        c.fillStyle = '#ff7a1a';
        c.fillRect(Math.round(ax + dx * 4) - 1, Math.round(ay + dy * 4) - 1, 3, 3);
        f.draw(c, Math.round(g.world.windS * 22) + ' MPH', sx + sw - 4, wsy, COL.gold, 1, 'r', '#0a1a0c');
        // offscreen survivor arrows
        for (const s of g.survivors) {
            const P = g.cam.proj(s.x, s.y, 10, { x: 0, y: 0, d: 0 });
            if (P.x > 0 && P.x < W && P.y > 0 && P.y < H) {
                if ((t * 4 | 0) & 1)
                    f.outline(c, 'HELP!', P.x, P.y - 26, COL.gold, '#000', 1, 'c');
                continue;
            }
            const ex = clamp(P.x, 14, W - 14), ey = clamp(P.y, 40, H - 44);
            if ((t * 4 | 0) & 1) {
                c.drawImage(SPR.person, ex - 1, ey - 2);
                f.outline(c, '!', ex + 5, ey - 3, COL.gold, '#000', 1, 'l');
            }
        }
        // over-the-shoulder crosshair (projected ahead of the nozzle)
        if (g.aimS && g.aimS.s > 0 && !p.dead) {
            const mx = Math.round(g.aimS.x), my = Math.round(g.aimS.y);
            const col = p.firing ? COL.cyan : COL.white;
            c.fillStyle = '#000';
            c.fillRect(mx - 7, my, 4, 1);
            c.fillRect(mx + 4, my, 4, 1);
            c.fillRect(mx, my - 6, 1, 3);
            c.fillRect(mx, my + 4, 1, 3);
            c.fillStyle = col;
            c.fillRect(mx - 6, my - 1, 3, 1);
            c.fillRect(mx + 4, my - 1, 3, 1);
            c.fillRect(mx - 1, my - 6, 1, 3);
            c.fillRect(mx - 1, my + 3, 1, 3);
            c.fillStyle = COL.magenta;
            c.fillRect(mx - 1, my - 1, 1, 1);
        }
        // popups
        for (const pp of g.popups) {
            const P = g.cam.proj(pp.x, pp.y, pp.z + pp.t * 18, { x: 0, y: 0, d: 0 });
            const a = pp.t / pp.life;
            if (a > 0.85 && (t * 20 | 0) & 1)
                continue;
            f.outline(c, pp.text, P.x, P.y, pp.col, '#000', 1, 'c');
        }
        // toasts
        let ty = H * 0.36;
        for (const ts of g.toasts) {
            const k = ts.t;
            const sc = ts.big ? (W > 420 ? 3 : 2) : (W > 420 ? 2 : 1);
            const drop = k < 0.25 ? (1 - k / 0.25) * -40 : 0;
            const sq = k < 0.35 ? Math.sin(k / 0.35 * Math.PI) * 4 : 0;
            if (k > ts.life - 0.3 && (t * 16 | 0) & 1) {
                ty += 9 * sc + 6;
                continue;
            }
            f.outline(c, ts.text, W / 2, ty + drop - sq, ts.col, '#120c10', sc, 'c', ts.big ? 2 : 0, t, sc > 1 ? 2 : 1);
            ty += 9 * sc + 6;
        }
        if (touch)
            this.touchUI(c, g);
    }
    touchUI(c, g) {
        const f = this.f;
        const L = Input.stL, R = Input.stR;
        const ring = (x, y, r, col, a = 0.4) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalAlpha = 1; };
        const dot = (x, y, r, col, a = 0.5) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; };
        if (L.id >= 0) {
            ring(L.ox, L.oy, 26, '#fff');
            dot(L.ox + L.dx * 26, L.oy + L.dy * 26, 10, '#fff', 0.45);
        }
        else {
            ring(46, g.r.H - 52, 26, '#fff', 0.18);
            f.draw(c, 'MOVE', 46, g.r.H - 56, 'rgba(255,255,255,0.4)', 1, 'c', null);
        }
        if (R.id >= 0) {
            ring(R.ox, R.oy, 26, COL.cyan);
            dot(R.ox + R.dx * 26, R.oy + R.dy * 26, 10, COL.cyan, 0.5);
        }
        for (const b of touchButtons(g.r.W, g.r.H)) {
            const pressed = Input.tb[b.id];
            dot(b.x, b.y, b.r, pressed ? '#fff' : b.col, pressed ? 0.55 : 0.28);
            ring(b.x, b.y, b.r, b.col, 0.7);
            f.draw(c, b.label, b.x, b.y - 3, '#fff', 1, 'c', '#000');
        }
    }
    dialog(c, g) {
        const W = g.r.W, H = g.r.H, f = this.f, d = g.dialog;
        if (!d)
            return;
        const bw = Math.min(W - 16, 420), bh = 58, bx = Math.round((W - bw) / 2), by = H - bh - 10;
        this.box(c, bx, by, bw, bh, '#000', '#f2f0e8', '#d0301a');
        this.box(c, bx + 6, by + 6, 36, 36, '#16203a', '#c9a24a', '#000');
        c.drawImage(SPR.chief, 0, 0, 16, 16, bx + 8, by + 8, 32, 32);
        f.draw(c, 'CHIEF', bx + 24, by + 46, COL.gold, 1, 'c');
        const txt = d.lines[d.i].slice(0, Math.floor(d.ch));
        const maxc = Math.floor((bw - 60) / 6);
        const words = txt.split(' ');
        let line = '', ly = by + 8;
        for (const w of words) {
            if ((line + w).length > maxc) {
                f.draw(c, line, bx + 50, ly, COL.white, 1);
                ly += 10;
                line = '';
            }
            line += w + ' ';
        }
        f.draw(c, line, bx + 50, ly, COL.white, 1);
        if (d.ch >= d.lines[d.i].length && (g.time * 3 | 0) & 1)
            f.draw(c, 'v', bx + bw - 12, by + bh - 11, COL.red, 1);
        f.draw(c, (d.i + 1) + '/' + d.lines.length, bx + bw - 18, by + bh - 11, '#5a5a70', 1, 'r', null);
    }
    logo(c, x, y, t, sc, s = 'BACKFIRE') {
        const w = this.f.w(s, sc);
        let lx = Math.round(x - w / 2);
        const grad = ['#fff6d8', '#ffd34a', '#ffd34a', '#ff7a1a', '#ff7a1a', '#d0301a', '#d0301a'];
        for (let i = 0; i < s.length; i++) {
            const oy = Math.round(Math.sin(t * 3 + i * 0.6) * 2);
            const gx = lx + i * 6 * sc, gy = y + oy;
            for (let dy = -2; dy <= 2; dy++)
                for (let dx = -2; dx <= 2; dx++)
                    this.f.glyph(c, s[i], gx + dx + 3, gy + dy + 3, '#3ff2ff', sc);
            for (let dy = -2; dy <= 2; dy++)
                for (let dx = -2; dx <= 2; dx++)
                    this.f.glyph(c, s[i], gx + dx, gy + dy, '#120c10', sc);
            // gradient: draw per-row slices
            const gi = this.f.map.get(s[i]);
            for (let r = 0; r < 7; r++)
                c.drawImage(this.f.col(grad[r]), gi * 6, r, 5, 1, gx, gy + r * sc, 5 * sc, sc);
        }
    }
    title(c, g) {
        const W = g.r.W, H = g.r.H, f = this.f, t = g.stT;
        const sc = W > 440 ? 5 : 4;
        c.fillStyle = 'rgba(0,0,0,0.25)';
        c.fillRect(0, 0, W, H);
        const ly = Math.round(H * 0.2);
        this.logo(c, W / 2, ly, g.time, sc);
        f.outline(c, 'FIGHT FIRE WITH FIRE', W / 2, ly + 7 * sc + 10, COL.magenta, '#120c10', W > 440 ? 2 : 1, 'c', 1, g.time);
        if ((g.time * 2.2 | 0) & 1)
            f.outline(c, Input.touch ? 'TAP TO START' : 'PRESS START', W / 2, H * 0.66, COL.white, '#000', 2, 'c');
        f.draw(c, 'HI ' + ('0000000' + g.hiscore).slice(-7), W / 2, H * 0.66 + 22, COL.gold, 1, 'c');
        const ctl = Input.touch ? 'LEFT: MOVE   RIGHT: DRAG TO TURN   BURN / FLARE / ROLL' : 'WASD MOVE  MOUSE TURN  LMB BURN  RMB FLARE  SPACE ROLL';
        f.draw(c, ctl, W / 2, H - 28, '#c8c0b0', 1, 'c');
        f.draw(c, '© JALAPEÑO SEED PRODUCTIONS', W / 2, H - 14, COL.lime, 1, 'c');
    }
    boot(c, g) {
        const W = g.r.W, H = g.r.H;
        c.fillStyle = '#000';
        c.fillRect(0, 0, W, H);
        if ((g.time * 2 | 0) & 1)
            this.f.draw(c, Input.touch ? 'TAP TO POWER ON' : 'CLICK OR PRESS ANY KEY', W / 2, H / 2 - 4, COL.white, 1, 'c');
        this.f.draw(c, 'BEST WITH SOUND ON', W / 2, H / 2 + 12, '#5a5a70', 1, 'c');
    }
    ident(c, g) {
        const W = g.r.W, H = g.r.H, t = g.stT, f = this.f;
        const cx = Math.round(W / 2), gy = Math.round(H * 0.42);
        c.fillStyle = '#050403';
        c.fillRect(0, 0, W, H);
        const fade = t > 3.7 ? clamp(1 - (t - 3.7) / 0.5) : 1;
        c.globalAlpha = fade;
        // glow
        const gl = clamp((t - 1.4) / 0.8);
        if (gl > 0) {
            for (let r = 50; r > 0; r -= 6) {
                c.globalAlpha = fade * gl * 0.05;
                c.fillStyle = r > 30 ? '#2e7d32' : '#ff7a1a';
                c.beginPath();
                c.arc(cx, gy - 30, r, 0, TAU);
                c.fill();
            }
            c.globalAlpha = fade;
        }
        // soil mound
        c.fillStyle = '#3a2416';
        for (let i = -14; i <= 14; i++) {
            const h = Math.round(3 * (1 - (i / 14) ** 2));
            c.fillRect(cx + i, gy - h, 1, h + 1);
        }
        c.fillStyle = '#5a3a20';
        c.fillRect(cx - 14, gy, 29, 1);
        // seed drop
        if (t < 0.9) {
            let sy;
            if (t < 0.45)
                sy = lerp(-10, gy - 4, (t / 0.45) ** 2);
            else {
                const k = (t - 0.45) / 0.45;
                sy = gy - 4 - Math.abs(Math.sin(k * Math.PI * 2)) * 8 * (1 - k);
            }
            c.fillStyle = '#efe3c2';
            c.fillRect(cx - 1, Math.round(sy), 3, 2);
            c.fillStyle = '#c9a24a';
            c.fillRect(cx - 1, Math.round(sy) + 2, 3, 1);
        }
        // sprout
        const sg = clamp((t - 0.8) / 0.7);
        const stemH = Math.round(sg * 30);
        if (sg > 0) {
            c.fillStyle = '#3f8a2a';
            for (let i = 0; i < stemH; i++) {
                const sx = Math.round(Math.sin(i * 0.12) * 1.5);
                c.fillRect(cx + sx, gy - 3 - i, 2, 1);
            }
            if (sg > 0.5) {
                const lk = clamp((sg - 0.5) * 2);
                c.fillStyle = '#5aa83a';
                for (let i = 0; i < Math.round(9 * lk); i++) {
                    c.fillRect(cx - 1 - i, gy - 12 - Math.round(i * 0.5), 1, 2);
                    c.fillRect(cx - 1 - i, gy - 23 - Math.round(i * 0.35), 1, 2);
                }
            }
        }
        // jalapeño hangs from a side branch (boing!)
        const pg = clamp((t - 1.45) / 0.55);
        const boing = pg < 1 ? pg * (1 + Math.sin(pg * Math.PI) * 0.35) : 1 + Math.sin((t - 2) * 12) * 0.04 * Math.max(0, 1 - (t - 2));
        let tipX = cx, tipY = gy;
        if (pg > 0) {
            const topY = gy - 3 - stemH;
            const bx = cx + 2;
            c.fillStyle = '#3f8a2a';
            for (let i = 0; i < 8; i++)
                c.fillRect(bx + i, topY + Math.round(i * 0.35), 1, 2);
            const ax = bx + 9, ay = topY + 3;
            c.fillStyle = '#6b8e23';
            c.fillRect(ax - 3, ay - 1, 7, 3);
            const L = 36 * boing;
            const pts = [];
            for (let i = 0; i <= L; i++) {
                const k = i / L;
                const px = ax + Math.sin(k * 2.0) * 7 * boing, py = ay + 2 + i * 0.95;
                const rad = (k < 0.15 ? 4.2 + k * 14 : 6.3 * (1 - (k - 0.15) * 0.82)) * boing;
                pts.push([px, py, rad]);
            }
            for (const [px, py, rad] of pts) {
                c.fillStyle = '#123a16';
                c.beginPath();
                c.arc(Math.round(px), Math.round(py), rad + 1, 0, TAU);
                c.fill();
            }
            for (const [px, py, rad] of pts) {
                c.fillStyle = '#2e8a32';
                c.beginPath();
                c.arc(Math.round(px), Math.round(py), rad, 0, TAU);
                c.fill();
            }
            for (const [px, py, rad] of pts) {
                c.fillStyle = '#4fb043';
                c.fillRect(Math.round(px - rad * 0.55), Math.round(py), 2, 1);
            }
            for (let i = 2; i < pts.length * 0.6; i++) {
                const [px, py, rad] = pts[i];
                c.fillStyle = '#b8f07a';
                c.fillRect(Math.round(px - rad * 0.45), Math.round(py), 1, 1);
            }
            const last = pts[pts.length - 1];
            tipX = last[0];
            tipY = last[1];
            if (t > 2.15) {
                const k = (t - 2.15);
                const fr = g.r.flamesW[(t * 14 | 0) % FN];
                const s = 1 + Math.min(1, k * 3) * 0.8;
                c.drawImage(fr, Math.round(tipX - FW * s / 2), Math.round(tipY - FH * s * 0.45), Math.round(FW * s), Math.round(FH * s));
                if (k < 0.25) {
                    c.globalAlpha = fade * (1 - k / 0.25);
                    c.fillStyle = '#fff6d8';
                    c.fillRect(0, 0, W, H);
                    c.globalAlpha = fade;
                }
            }
        }
        // title letters drop in
        if (t > 2.2) {
            const s = 'JALAPEÑO SEED';
            const sc = W > 440 ? 3 : 2;
            const tw = f.w(s, sc);
            const x0 = Math.round(cx - tw / 2);
            const ty = gy + 34;
            for (let i = 0; i < s.length; i++) {
                const lt = t - 2.2 - i * 0.05;
                if (lt < 0 || s[i] === ' ')
                    continue;
                const drop = lt < 0.25 ? -(1 - lt / 0.25) * 30 : -Math.abs(Math.sin((lt - 0.25) * 10)) * 4 * Math.max(0, 1 - (lt - 0.25) * 3);
                const ch = s[i] === 'Ñ' ? 'Ñ' : s[i];
                for (let dy = -1; dy <= 1; dy++)
                    for (let dx = -1; dx <= 1; dx++)
                        f.glyph(c, ch, x0 + i * 6 * sc + dx, ty + drop + dy + 1, '#1b4d1f', sc);
                f.glyph(c, ch, x0 + i * 6 * sc, ty + drop, i < 8 ? '#5ad03a' : '#ff7a1a', sc);
            }
            const pk = clamp((t - 2.9) / 0.4);
            if (pk > 0) {
                c.globalAlpha = fade * pk;
                f.draw(c, 'P R O D U C T I O N S', cx, ty + 7 * sc + 8, COL.cream, 1, 'c', null);
                c.globalAlpha = fade;
            }
            if (t > 3.25)
                f.draw(c, 'PRESENTS', cx, ty + 7 * sc + 22, '#8a8070', 1, 'c', null);
        }
        c.globalAlpha = 1;
    }
    card(c, g, x, y, w, h) {
        // Griffey-era baseball card
        c.fillStyle = '#000';
        c.fillRect(x - 2, y - 2, w + 4, h + 4);
        c.fillStyle = '#f2f0e8';
        c.fillRect(x, y, w, h);
        c.fillStyle = '#b8383b';
        c.fillRect(x + 4, y + 4, w - 8, h - 8);
        c.fillStyle = '#ffd34a';
        c.fillRect(x + 6, y + 6, w - 12, h - 12);
        const px = x + 8, py = y + 18, pw = w - 16, ph = h - 46;
        for (let i = 0; i < ph; i++) {
            c.fillStyle = i < ph * 0.6 ? (i % 4 < 2 ? '#2a6a8a' : '#2e7090') : (i % 3 ? '#2f7a36' : '#2a6a30');
            c.fillRect(px, py + i, pw, 1);
        }
        c.fillStyle = '#b8763a';
        c.fillRect(px, py + ph - 10, pw, 10);
        const st = MOD.playerBig;
        const im = st.get(0, g.time * 0.9);
        const s = Math.min(1, (pw - 4) / im.width, (ph - 2) / im.height);
        c.drawImage(im, Math.round(px + pw / 2 - im.width * s / 2), Math.round(py + ph - im.height * s), Math.round(im.width * s), Math.round(im.height * s));
        c.fillStyle = '#16203a';
        c.fillRect(x + 6, y + 6, w - 12, 11);
        this.f.draw(c, 'BACKBURN F.D.', x + w / 2, y + 8, COL.gold, 1, 'c', null);
        c.fillStyle = '#b8383b';
        c.fillRect(x + 6, y + h - 27, w - 12, 21);
        this.f.draw(c, 'CAPT. JALAPEÑO', x + w / 2, y + h - 24, COL.white, 1, 'c', '#4a1408');
        this.f.draw(c, '#86  BACKBURNER', x + w / 2, y + h - 14, COL.gold, 1, 'c', '#4a1408');
        c.drawImage(SPR.ball, x + w - 16, y + 20);
    }
    results(c, g, over) {
        const W = g.r.W, H = g.r.H, f = this.f, t = g.stT;
        c.fillStyle = 'rgba(6,8,16,0.72)';
        c.fillRect(0, 0, W, H);
        const wide = W >= 400;
        const cw = wide ? 110 : 92, chh = wide ? 150 : 124;
        const totalW = wide ? cw + 16 + 220 : 220;
        const x0 = Math.round((W - totalW) / 2);
        const y0 = Math.round(Math.max(30, (H - chh) / 2 + 8));
        const slide = Math.max(0, 1 - t * 3) * 80;
        if (wide)
            this.card(c, g, x0 - slide, y0, cw, chh);
        const sx = wide ? x0 + cw + 16 : x0, sy = wide ? y0 : 30;
        f.outline(c, over ? "YOU'RE OUT!" : 'INNING ' + g.wave + ' FINAL', W / 2, 10, over ? COL.red : COL.gold, '#120c10', 2, 'c', over ? 0 : 1, g.time, 2);
        // line score
        this.box(c, sx, sy, 220, 34, '#0a1a0c', '#f2f0e8', '#2f7a36');
        f.draw(c, 'INN', sx + 4, sy + 4, COL.cream, 1, 'l', null);
        for (let i = 0; i < 9; i++) {
            const cx2 = sx + 46 + i * 15;
            f.draw(c, String(i + 1), cx2, sy + 4, '#8fd16a', 1, 'c', null);
            const v = g.lineScore[i];
            f.draw(c, v === undefined ? '-' : String(v), cx2, sy + 18, v === undefined ? '#3a5a3a' : COL.white, 1, 'c', null);
        }
        f.draw(c, 'R', sx + 196, sy + 4, COL.gold, 1, 'c', null);
        f.draw(c, String(g.lineScore.reduce((a, b) => a + b, 0)), sx + 196, sy + 18, COL.gold, 1, 'c', null);
        f.draw(c, 'SAVED', sx + 4, sy + 18, COL.cream, 1, 'l', null);
        // stats (back of the card)
        const S = g.stats;
        const rows = [
            ['DOUSED', String(S.kills), COL.white], ['FLAMES TURNED', String(S.converted), COL.cyan], ['HOMES SAVED', S.saved + '/' + S.total, COL.gold],
            ['HOMES LOST', String(S.lost), S.lost ? COL.orange : COL.white], ['RESCUED', String(S.rescued), COL.lime], ['BEST COMBO', 'X' + S.bestCombo, COL.magenta],
        ];
        const by = sy + 42;
        this.box(c, sx, by, 220, rows.length * 11 + 24, '#f2f0e8', '#b8383b', '#000');
        c.fillStyle = '#16203a';
        c.fillRect(sx + 1, by + 1, 218, 10);
        f.draw(c, over ? 'CAREER STATS' : 'INNING STATS', sx + 110, by + 3, COL.gold, 1, 'c', null);
        rows.forEach((r, i) => {
            const ry = by + 14 + i * 11;
            if (t < 0.3 + i * 0.12)
                return;
            if (i % 2) {
                c.fillStyle = '#e2dcc8';
                c.fillRect(sx + 1, ry - 2, 218, 11);
            }
            f.draw(c, r[0], sx + 6, ry, '#16203a', 1, 'l', null);
            f.draw(c, r[1], sx + 214, ry, r[2] === COL.white ? '#16203a' : r[2] === COL.cyan ? '#1a7a8a' : r[2] === COL.gold ? '#a06a10' : r[2] === COL.orange ? '#c0301a' : r[2] === COL.lime ? '#3a8a1a' : '#b02a7a', 1, 'r', null);
        });
        const ty = by + rows.length * 11 + 16;
        if (t > 1.1)
            f.draw(c, 'SCORE ' + ('0000000' + g.score).slice(-7), sx + 110, ty, '#16203a', 1, 'c', null);
        if (over && g.score >= g.hiscore && g.score > 0 && (g.time * 3 | 0) & 1)
            f.outline(c, 'NEW HI-SCORE!', W / 2, H - 40, COL.magenta, '#000', 1, 'c');
        if (t > 1.4 && (g.time * 2 | 0) & 1)
            f.outline(c, over ? (Input.touch ? 'TAP TO CONTINUE' : 'PRESS START') : (Input.touch ? 'TAP FOR NEXT INNING' : 'PRESS START - NEXT INNING'), W / 2, H - 22, COL.white, '#000', 1, 'c');
    }
    pause(c, g) {
        const W = g.r.W, H = g.r.H, f = this.f;
        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(0, 0, W, H);
        const bw = Math.min(W - 20, 300), bh = 150, bx = Math.round((W - bw) / 2), by = Math.round((H - bh) / 2);
        this.box(c, bx, by, bw, bh, '#0a0c1a', '#f2f0e8', '#d0301a');
        f.outline(c, '- PAUSED -', W / 2, by + 8, COL.gold, '#000', 2, 'c');
        const L = Input.touch ? ['LEFT THUMB   MOVE', 'RIGHT THUMB  DRAG TO TURN', 'BURN         FLAMETHROWER', 'FLARE        MAGENTA FLARE', 'ROLL         DODGE ROLL'] :
            ['WASD         MOVE / STRAFE', 'MOUSE        TURN (CLICK TO LOCK)', 'Q/E  < >     TURN (KEYS)', 'LMB          FLAMETHROWER', 'RMB / F      FLARE GUN', 'SPACE        DODGE ROLL', 'M MUTE   P/ESC PAUSE'];
        L.forEach((l, i) => f.draw(c, l, bx + 14, by + 32 + i * 11, i % 2 ? COL.cream : COL.white, 1));
        f.draw(c, 'TURN WILDFIRE CYAN. SAVE HOMES. HOLD FOR THE TANKER.', W / 2, by + bh - 14, COL.cyan, 1, 'c');
        if (Input.touch)
            f.draw(c, 'TAP TO RESUME', W / 2, by + bh + 8, COL.white, 1, 'c');
    }
}
function touchButtons(W, H) {
    return [
        { id: 'burn', x: W - 40, y: H - 86, r: 21, label: 'BURN', col: '#3ff2ff' },
        { id: 'flare', x: W - 90, y: H - 114, r: 16, label: 'FLARE', col: '#ff3fa4' },
        { id: 'roll', x: W - 40, y: H - 140, r: 13, label: 'ROLL', col: '#ffd34a' },
        { id: 'pause', x: W - 14, y: 102, r: 10, label: 'II', col: '#f2f0e8' },
    ];
}

"use strict";
class Enemy {
    constructor(kind, x, y, wave) {
        this.z = 0;
        this.vx = 0;
        this.vy = 0;
        this.face = 0;
        this.t = rand(0, 10);
        this.hitT = 0;
        this.cd = rand(1, 2.5);
        this.state = 0;
        this.stT = 0;
        this.dead = false;
        this.spawnT = 0.8;
        this.trailT = 1;
        this.kind = kind;
        this.x = x;
        this.y = y;
        if (kind === 0) {
            this.hp = this.max = 3 + wave * 0.4;
            this.r = 5;
            this.st = MOD.cinder;
            this.pts = 100;
            this.speed = 44 + wave * 2.5;
        }
        else if (kind === 1) {
            this.hp = this.max = 6 + wave * 0.6;
            this.r = 6;
            this.st = MOD.wraith;
            this.pts = 250;
            this.speed = 36;
        }
        else {
            this.hp = this.max = 30 + wave * 4;
            this.r = 10;
            this.st = MOD.brute;
            this.pts = 1000;
            this.speed = 26;
        }
    }
}
class Proj {
    constructor() {
        this.kind = 0;
        this.x = 0;
        this.y = 0;
        this.z = 0;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.life = 0;
        this.dead = false;
        this.t = 0;
    }
}
class Pickup {
    constructor() {
        this.kind = 0;
        this.x = 0;
        this.y = 0;
        this.t = rand(0, 5);
        this.life = 16;
        this.dead = false;
    }
}
class Surv {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.state = 0;
        this.t = rand(0, 5);
        this.dead = false;
        this.face = 0;
    }
}
class Popup {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.z = 0;
        this.text = '';
        this.col = '#fff';
        this.t = 0;
        this.life = 1.1;
    }
}
class Toast {
    constructor() {
        this.text = '';
        this.col = '#fff';
        this.t = 0;
        this.life = 2;
        this.big = false;
    }
}
const BRIEFS = [
    ["CAPTAIN! THE RIDGE IS GOING UP AND THE WIND IS PUSHING IT RIGHT AT TOWN.",
        "WATER WON'T CUT IT. THE ONLY WAY TO STOP A FIRE THIS BIG... IS WITH MORE FIRE.",
        "HOSE THE BLAZE WITH YOUR BACKBURNER. ORANGE FLAMES YOU TOUCH TURN CYAN AND BURN OUT, SAFE AND FAST.",
        "TORCH A BREAK IN THE BRUSH AHEAD OF IT AND THE WILDFIRE STARVES. FLARES DO IT AT RANGE.",
        "AND WATCH FOR THE CINDER-THINGS CRAWLING OUT OF THE FLAMES. HOLD OUT TILL THE TANKER FLIES IN!"],
    ["NEW CALL! WIND'S PICKING UP AND WE'VE GOT SMOKE WRAITHS LOBBING FIREBALLS.", "REFUEL AT THE ENGINE ON THE PLAZA. FOLKS ARE TRAPPED, GRAB 'EM WHEN YOU SEE 'HELP!'"],
    ["TWO FRONTS THIS TIME. IF A HOUSE GOES DOWN, A BACKDRAFT BRUTE COMES OUT OF THE RUBBLE.", "KEEP THE HOMES STANDING, CAPTAIN. YOU'RE OUR CLEANUP HITTER."],
    ["IT'S A FIRESTORM OUT THERE. EVERYTHING WE'VE GOT, CAPTAIN. BURN IT BEFORE IT BURNS US."],
];
class Game {
    constructor(canvas) {
        this.world = new World();
        this.cam = new Camera();
        this.fx = new FX();
        this.state = 'boot';
        this.stT = 0;
        this.time = 0;
        this.enemies = [];
        this.projs = [];
        this.pickups = [];
        this.survivors = [];
        this.popups = [];
        this.toasts = [];
        this.wave = 1;
        this.waveT = 0;
        this.waveLen = 85;
        this.score = 0;
        this.hiscore = 0;
        this.combo = 0;
        this.comboT = 0;
        this.lineScore = [];
        this.tanker = null;
        this.spawnT = 3;
        this.dialog = null;
        this.containShown = 100;
        this.containBump = 0;
        this.lastPct = 100;
        this.visFire = 0;
        this.endT = -1;
        this.endReason = '';
        this.attractT = 0;
        this.yaw = 0;
        this.aimS = { x: 0, y: 0, d: 0, s: 0 };
        this.playerS = { x: 0, y: 0, d: 0, s: 0 };
        this.identFlags = 0;
        this.houseFireToasts = 0;
        this.wildPeak = 1;
        this.flareT = 16;
        this.wasContained = false;
        this.r = new Renderer(canvas);
        this.hud = new HUD();
        try {
            this.hiscore = parseInt(localStorage.getItem('backburn_hi') || '0') || 0;
        }
        catch (e) { }
        this.resetPlayer();
        this.stats = this.newStats();
        this.career = this.newStats();
    }
    newStats() { return { kills: 0, converted: 0, saved: 0, total: 0, lost: 0, rescued: 0, bestCombo: 1 }; }
    resetPlayer() {
        this.player = { x: 512, y: 512, z: 0, face: 0, hp: 10, maxHp: 10, fuel: 100, flareCD: 0, rollT: 0, rollCD: 0, rdx: 0, rdy: 0, iT: 0, firing: false, dead: false, deadT: 0, walkT: 0, refuel: 0, streamAcc: 0, burnT: 0 };
    }
    setState(s) { this.state = s; this.stT = 0; }
    toast(text, col = COL.gold, big = false, life = 2) { const t = new Toast(); t.text = text; t.col = col; t.big = big; t.life = life; this.toasts.push(t); if (this.toasts.length > 3)
        this.toasts.shift(); }
    popup(x, y, text, col = COL.white, z = 14) { const p = new Popup(); p.x = x; p.y = y; p.z = z; p.text = text; p.col = col; this.popups.push(p); }
    addScore(v, x, y, col = COL.gold) { this.score += v; if (x !== undefined)
        this.popup(x, y, '+' + v, col); }
    // ---------------- flow ----------------
    toTitle() {
        this.setState('title');
        this.world.generate((Math.random() * 1e9) | 0, 3);
        for (let k = 0; k < 6; k++) {
            const a = rand(0, TAU);
            const x = (this.world.townX + Math.cos(a) * 18) | 0, y = (this.world.townY + Math.sin(a) * 18) | 0;
            for (let j = 0; j < 4; j++)
                this.world.ignite((y + randi(-1, 1)) * MAP + x + randi(-1, 1), j % 2 ? 2 : 1);
        }
        for (let i = 0; i < 40; i++)
            this.world.tick(0.1);
        this.cam.x = this.world.townX * TS;
        this.cam.y = this.world.townY * TS;
        this.enemies = [];
        this.survivors = [];
        this.pickups = [];
        this.projs = [];
        this.fx.clear();
        this.tanker = null;
        SND.startMusic(0.6);
    }
    startGame() {
        this.score = 0;
        this.wave = 1;
        this.lineScore = [];
        this.career = this.newStats();
        this.resetPlayer();
        SND.confirm();
        this.newWave();
    }
    newWave() {
        const w = this.world;
        w.generate(((Date.now() & 0xffffff) ^ (this.wave * 7919)) >>> 0, this.wave);
        const p = this.player;
        p.x = w.truck.x + 24;
        p.y = w.truck.y + 26;
        w.collide(p, 4);
        p.fuel = 100;
        p.dead = false;
        p.iT = 1;
        p.rollT = 0;
        if (this.wave > 1)
            p.hp = Math.min(p.maxHp, p.hp + 4);
        this.yaw = Math.atan2(w.townY * TS - p.y, w.townX * TS - p.x) + Math.PI;
        p.face = this.yaw;
        this.cam.z = CAM_H;
        this.placeCam(1);
        this.enemies = [];
        this.projs = [];
        this.pickups = [];
        this.survivors = [];
        this.popups = [];
        this.toasts = [];
        this.fx.clear();
        this.waveT = 0;
        this.waveLen = 80 + this.wave * 12;
        this.tanker = null;
        this.spawnT = 4;
        this.endT = -1;
        this.combo = 0;
        this.houseFireToasts = 0;
        this.wildPeak = 1;
        this.stats = this.newStats();
        this.stats.total = w.houses.length;
        this.containShown = 100;
        this.lastPct = 100;
        for (let i = 0; i < 55; i++)
            w.tick(0.1);
        this.flareT = 18 - this.wave;
        this.wasContained = false;
        this.dialog = { lines: BRIEFS[Math.min(BRIEFS.length - 1, this.wave - 1)], i: 0, ch: 0 };
        this.setState('brief');
        SND.startMusic(0.5);
    }
    beginPlay() { this.dialog = null; this.setState('play'); SND.siren(); SND.startMusic(this.wave >= 3 ? 1.5 : 1); this.toast('INNING ' + this.wave, COL.gold, true, 2.2); this.toast('PLAY BALL!', COL.cyan, false, 2.2); }
    endWave() {
        const w = this.world;
        const saved = w.houses.filter(h => !h.dead).length;
        this.stats.saved = saved;
        this.lineScore.push(saved);
        this.addScore(saved * 1000);
        this.addScore(this.player.hp * 100);
        for (const k of ['kills', 'converted', 'saved', 'total', 'lost', 'rescued'])
            this.career[k] += this.stats[k];
        this.career.bestCombo = Math.max(this.career.bestCombo, this.stats.bestCombo);
        this.saveHi();
        this.setState('results');
        SND.confirm();
        SND.startMusic(0.5);
    }
    gameOver(reason) { this.endReason = reason; this.lineScore.push(this.world.houses.filter(h => !h.dead).length); this.stats = { ...this.career, ...this.addStats(this.career, this.stats) }; this.saveHi(); this.setState('over'); SND.stopMusic(); SND.boom(1.2); }
    addStats(a, b) { return { kills: a.kills + b.kills, converted: a.converted + b.converted, saved: a.saved + b.saved, total: a.total + b.total, lost: a.lost + b.lost, rescued: a.rescued + b.rescued, bestCombo: Math.max(a.bestCombo, b.bestCombo) }; }
    saveHi() { if (this.score > this.hiscore) {
        this.hiscore = this.score;
        try {
            localStorage.setItem('backburn_hi', String(this.hiscore));
        }
        catch (e) { }
    } }
    // ---------------- update ----------------
    update(dt) {
        this.time += dt;
        this.stT += dt;
        this.r.time = this.time;
        SND.updateMusic();
        const any = Input.any;
        switch (this.state) {
            case 'boot':
                if (any) {
                    SND.init();
                    if (globalThis.CabinetRecords?.circuit) this.startGame(); else this.setState('ident');
                    this.identFlags = 0;
                }
                break;
            case 'ident': {
                const t = this.stT;
                if (t > 0.45 && !(this.identFlags & 1)) {
                    this.identFlags |= 1;
                    SND.identSeed();
                }
                if (t > 0.85 && !(this.identFlags & 2)) {
                    this.identFlags |= 2;
                    SND.identSprout();
                }
                if (t > 2.15 && !(this.identFlags & 4)) {
                    this.identFlags |= 4;
                    SND.identSizzle();
                }
                if (t > 4.2 || (any && t > 0.6))
                    this.toTitle();
                break;
            }
            case 'title': {
                this.attractT += dt;
                const oa = this.attractT * 0.09;
                const tx = this.world.townX * TS, ty = this.world.townY * TS;
                this.cam.setYaw(oa + Math.PI);
                this.cam.x = tx + Math.cos(oa) * 150;
                this.cam.y = ty + Math.sin(oa) * 150;
                this.cam.z = 46;
                this.world.update(dt);
                this.ambientFx(dt);
                this.fx.update(dt, this.world);
                if (this.world.wildCount + this.world.counterCount < 30 && Math.random() < dt) {
                    const a = rand(0, TAU);
                    this.world.ignite(((this.world.townY + Math.sin(a) * 22) | 0) * MAP + ((this.world.townX + Math.cos(a) * 22) | 0), 1);
                }
                if (any && this.stT > 0.4)
                    this.startGame();
                break;
            }
            case 'brief': {
                const d = this.dialog;
                const line = d.lines[d.i];
                if (d.ch < line.length) {
                    const before = Math.floor(d.ch);
                    d.ch += dt * 45;
                    if (Math.floor(d.ch) > before && (Math.floor(d.ch) % 2) === 0 && line[Math.floor(d.ch)] !== ' ')
                        SND.type();
                }
                if (any && this.stT > 0.2) {
                    if (d.ch < line.length)
                        d.ch = line.length;
                    else {
                        d.i++;
                        d.ch = 0;
                        SND.ui();
                        if (d.i >= d.lines.length)
                            this.beginPlay();
                    }
                }
                if (Input.pressed['Escape'] || Input.pressed['Enter'])
                    this.beginPlay();
                this.followCam(dt);
                this.fx.update(dt, this.world);
                this.ambientFx(dt);
                break;
            }
            case 'play':
                this.playUpdate(dt);
                if (Input.pressed['KeyP'] || Input.pressed['Escape'] || Input.tbPressed['pause']) {
                    this.setState('pause');
                    SND.ui();
                }
                break;
            case 'pause':
                if ((Input.pressed['KeyP'] || Input.pressed['Escape'] || (Input.touch && Input.tap)) && this.stT > 0.15) {
                    this.setState('play');
                    SND.ui();
                }
                break;
            case 'results':
                this.fx.update(dt, this.world);
                this.ambientFx(dt);
                if (any && this.stT > 1.2) {
                    this.wave++;
                    SND.confirm();
                    this.newWave();
                }
                break;
            case 'over':
                this.fx.update(dt, this.world);
                if (any && this.stT > 1.5) {
                    SND.ui();
                    this.toTitle();
                }
                break;
        }
        if (Input.pressed['KeyM'])
            SND.toggleMute();
        for (const t of this.toasts)
            t.t += dt;
        this.toasts = this.toasts.filter(t => t.t < t.life);
        for (const p of this.popups)
            p.t += dt;
        this.popups = this.popups.filter(p => p.t < p.life);
    }
    placeCam(k) {
        const p = this.player, c = this.cam;
        const fx = Math.cos(this.yaw), fy = Math.sin(this.yaw);
        const tx = p.x - fx * CAM_BACK - fy * CAM_SIDE, ty = p.y - fy * CAM_BACK + fx * CAM_SIDE;
        c.x += (tx - c.x) * k;
        c.y += (ty - c.y) * k;
        c.setYaw(c.yaw + angDiff(c.yaw, this.yaw) * Math.min(1, k * 1.6));
        c.z = CAM_H + (p.z || 0) * 0.5;
    }
    followCam(dt) {
        const p = this.player, K = Input.keys;
        let turn = 0;
        if (K['ArrowLeft'] || K['KeyQ'])
            turn -= 1;
        if (K['ArrowRight'] || K['KeyE'])
            turn += 1;
        this.yaw += turn * 2.3 * dt + Input.lookDX * 0.0042 + Input.touchLook * 0.011 + Input.padR[0] * 2.8 * dt;
        if (!Input.touch && Input.mouseSeen && !Input.locked) {
            const off = (Input.mx - this.r.W / 2) / (this.r.W / 2);
            const dz = 0.3;
            if (Math.abs(off) > dz)
                this.yaw += Math.sign(off) * (Math.abs(off) - dz) * 2.6 * dt;
        }
        this.placeCam(Math.min(1, dt * 9));
        this.cam.shake = Math.max(0, this.cam.shake - dt * 18);
        const s = this.cam.shake;
        this.cam.sx = Math.round(rand(-s, s));
        this.cam.sy = Math.round(rand(-s, s));
    }
    playUpdate(dt) {
        const w = this.world, p = this.player;
        if (!this.tanker)
            w.update(dt);
        this.waveT += dt;
        // world events
        for (const ev of w.events) {
            if (ev.type === 'houseFire') {
                if (ev.h.survivor && !ev.h.spawned) {
                    ev.h.spawned = true;
                    const s = new Surv();
                    const a = ev.h.yaw + Math.PI / 2;
                    s.x = ev.h.x + Math.cos(a) * 17;
                    s.y = ev.h.y + Math.sin(a) * 17;
                    s.house = ev.h;
                    s.st = pick(MOD.civs);
                    this.survivors.push(s);
                    this.toast('SOMEONE\'S TRAPPED!', COL.gold);
                }
                else if (this.houseFireToasts++ < 3)
                    this.toast('HOUSE ON FIRE!', COL.orange);
            }
            else if (ev.type === 'houseLost') {
                this.stats.lost++;
                SND.collapse();
                this.cam.shake = Math.max(this.cam.shake, 4);
                this.toast('HOUSE LOST', COL.red, true);
                this.fx.flash(ev.h.x, ev.h.y, 10, 22, '#ff7a1a', 0.6);
                this.fx.ring(ev.h.x, ev.h.y, 40, '#ffd34a', 0.6);
                this.fx.burst(PK_SPARK, ev.h.x, ev.h.y, 12, 40, 90, 1.2, 1, 80);
                for (let i = 0; i < 18; i++)
                    this.fx.smoke(ev.h.x + rand(-12, 12), ev.h.y + rand(-12, 12), 10, 4, 3.5);
                for (let i = 0; i < 24; i++) {
                    const d = this.fx.spawn(PK_DEBRIS, ev.h.x, ev.h.y, 14, rand(-70, 70), rand(-70, 70), rand(30, 110), rand(1, 2), 2);
                    d.grav = 200;
                    d.c = pick(['#1a1512', '#2c241e', '#5a3420']);
                }
                for (const s of this.survivors)
                    if (s.house === ev.h && s.state === 0) {
                        s.dead = true;
                        this.toast('WE LOST THEM...', '#c8c0b0');
                    }
                if (this.wave >= 2 && Math.random() < 0.7) {
                    const e = new Enemy(2, ev.h.x, ev.h.y + 4, this.wave);
                    this.enemies.push(e);
                    this.toast('BACKDRAFT!', COL.magenta, true);
                }
            }
        }
        w.events.length = 0;
        if (!p.dead)
            this.updatePlayer(dt);
        else {
            p.deadT += dt;
            if (p.deadT > 2.4) {
                this.gameOver('down');
                return;
            }
        }
        this.updateEnemies(dt);
        this.updateProjs(dt);
        this.updateStream(dt);
        this.fx.update(dt, w);
        this.updatePickups(dt);
        this.updateSurvivors(dt);
        this.ambientFx(dt);
        this.spawner(dt);
        this.followCam(dt);
        this.updateTanker(dt);
        // containment meter (Cool Spot %)
        this.wildPeak = Math.max(this.wildPeak * 0.999, w.wildCount, 60);
        const pct = w.wildCount === 0 ? 100 : clamp(100 - (w.wildCount / Math.max(220, this.wildPeak * 1.2)) * 100, 0, 99);
        if (Math.abs(Math.round(pct) - Math.round(this.lastPct)) >= 5) {
            this.containBump = 1;
            this.lastPct = pct;
        }
        this.containShown += (pct - this.containShown) * Math.min(1, dt * 3);
        this.containBump = Math.max(0, this.containBump - dt * 4);
        if (this.comboT > 0) {
            this.comboT -= dt;
            if (this.comboT <= 0)
                this.combo = 0;
        }
        SND.setLoops(clamp(this.visFire / 60), p.firing ? 1 : 0);
        SND.crackle(clamp(this.visFire / 50));
        // win/lose
        const alive = w.houses.filter(h => !h.dead).length;
        if (alive === 0 && w.houses.length > 0 && this.endT < 0) {
            this.gameOver('town');
            return;
        }
        if (!this.tanker && w.wildCount === 0 && this.waveT > 4 && !this.wasContained) {
            this.wasContained = true;
            const b = 1000 * this.wave;
            this.addScore(b);
            this.toast('CONTAINED!', COL.cyan, true, 2.4);
            this.toast('+' + b + ' BONUS', COL.gold);
            SND.rescue();
            this.flareT = Math.min(this.flareT, 7);
        }
        if (w.wildCount > 0)
            this.wasContained = false;
        if (!this.tanker && this.endT < 0) {
            this.flareT -= dt;
            if (this.flareT <= 0 && w.wildCount < 40 + this.wave * 25 && this.waveLen - this.waveT > 12) {
                this.flareT = rand(15, 24) - this.wave * 1.5;
                this.flareUp();
            }
        }
        if (this.waveT >= this.waveLen && !this.tanker && this.endT < 0)
            this.startTanker();
        if (this.endT > 0) {
            this.endT -= dt;
            if (this.endT <= 0)
                this.endWave();
        }
    }
    updatePlayer(dt) {
        const p = this.player, w = this.world;
        let mx = 0, my = 0;
        const K = Input.keys;
        if (K['KeyW'] || K['ArrowUp'])
            my -= 1;
        if (K['KeyS'] || K['ArrowDown'])
            my += 1;
        if (K['KeyA'])
            mx -= 1;
        if (K['KeyD'])
            mx += 1;
        if (Input.stL.id >= 0) {
            mx = Input.stL.dx;
            my = Input.stL.dy;
        }
        if (Math.hypot(Input.padL[0], Input.padL[1]) > 0.2) {
            mx = Input.padL[0];
            my = Input.padL[1];
        }
        const ml = Math.hypot(mx, my);
        if (ml > 1) {
            mx /= ml;
            my /= ml;
        }
        const [wx, wy] = this.cam.dirToWorld(mx, my);
        // facing follows the camera; light aim-assist bends the stream toward a nearby target
        let face = this.yaw;
        let best = 0.2, ba = 0;
        for (const e of this.enemies) {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d > 230 || d < 4)
                continue;
            const da = angDiff(this.yaw, Math.atan2(e.y - p.y, e.x - p.x));
            if (Math.abs(da) < best) {
                best = Math.abs(da);
                ba = da;
            }
        }
        face += ba * 0.85;
        p.face += angDiff(p.face, face) * Math.min(1, dt * 14);
        // roll
        p.rollCD -= dt;
        p.iT -= dt;
        p.flareCD -= dt;
        if ((Input.pressed['Space'] || Input.tbPressed['roll'] || Input.padPressed[0]) && p.rollCD <= 0) {
            p.rollT = 0.3;
            p.rollCD = 0.75;
            const l = Math.hypot(wx, wy);
            if (l > 0.1) {
                p.rdx = wx / l;
                p.rdy = wy / l;
            }
            else {
                p.rdx = Math.cos(p.face);
                p.rdy = Math.sin(p.face);
            }
            SND.roll();
            for (let i = 0; i < 6; i++) {
                const d = this.fx.spawn(PK_DUST, p.x, p.y, 1, rand(-20, 20), rand(-20, 20), 4, 0.5, 2);
                d.grow = 3;
            }
        }
        const water = w.isWater(p.x, p.y);
        if (p.rollT > 0) {
            p.rollT -= dt;
            p.x += p.rdx * 175 * dt;
            p.y += p.rdy * 175 * dt;
            p.z = Math.sin((1 - p.rollT / 0.3) * Math.PI) * 5;
        }
        else {
            const sp = water ? 38 : 64;
            p.x += wx * sp * dt;
            p.y += wy * sp * dt;
            p.z = 0;
            if (ml > 0.1)
                p.walkT += dt * 12;
        }
        w.collide(p, 4);
        // fire stream
        p.firing = (Input.mdown || Input.tb['burn'] || Input.padFire || Input.keys['KeyJ']) && p.fuel > 0 && p.rollT <= 0;
        if (p.firing) {
            p.fuel = Math.max(0, p.fuel - 11 * dt);
            p.streamAcc += dt * 120;
            const mzx = p.x + Math.cos(p.face) * 9 - Math.sin(p.face) * 2, mzy = p.y + Math.sin(p.face) * 9 + Math.cos(p.face) * 2;
            while (p.streamAcc >= 1) {
                p.streamAcc -= 1;
                const a = p.face + rand(-0.12, 0.12), s = rand(170, 215);
                const q = this.fx.spawn(PK_CFLAME, mzx, mzy, 10.5, Math.cos(a) * s, Math.sin(a) * s, rand(-6, 10), rand(0.32, 0.48), rand(1, 2.2));
                q.drag = 1.2;
                q.tt = rand(0, 0.06);
            }
        }
        // flare
        if ((Input.rdown || Input.pressed['KeyF'] || Input.tbPressed['flare'] || Input.padFlare) && p.flareCD <= 0 && p.fuel >= 10 && p.rollT <= 0) {
            p.flareCD = 0.55;
            p.fuel -= 10;
            const pr = new Proj();
            pr.kind = 0;
            pr.x = p.x + Math.cos(p.face) * 8;
            pr.y = p.y + Math.sin(p.face) * 8;
            pr.z = 11;
            pr.vx = Math.cos(p.face) * 245;
            pr.vy = Math.sin(p.face) * 245;
            pr.vz = 55;
            pr.life = 1.1;
            this.projs.push(pr);
            SND.flare();
            this.fx.flash(pr.x, pr.y, 11, 4, '#ff3fa4', 0.12);
        }
        // standing in wildfire hurts; refuel near engine
        const ti = w.tileAt(p.x, p.y);
        p.burnT -= dt;
        if (ti >= 0 && w.fire[ti] > 0.3 && w.owner[ti] === 1 && p.rollT <= 0 && p.burnT <= 0) {
            p.burnT = 0.9;
            this.hurt(1, 'burn');
        }
        const tk = w.truck;
        p.refuel = 0;
        if (dist2(p.x, p.y, tk.x, tk.y) < 40 * 40 && p.fuel < 100) {
            p.fuel = Math.min(100, p.fuel + 42 * dt);
            p.refuel = 1;
        }
    }
    hurt(n, src = '') {
        const p = this.player;
        if (p.dead || p.iT > 0 || p.rollT > 0)
            return;
        p.hp -= n;
        p.iT = 1.1;
        this.cam.shake = 5;
        SND.hurt();
        this.combo = 0;
        this.fx.burst(PK_SPARK, p.x, p.y, 10, 12, 60, 0.5, 1, 40);
        for (const q of this.fx.ps.slice(-12))
            q.c = '#ff2a4a';
        if (p.hp <= 0) {
            p.hp = 0;
            p.dead = true;
            p.deadT = 0;
            p.firing = false;
            this.toast('FIREFIGHTER DOWN!', COL.red, true, 3);
            SND.boom(0.6);
            for (let i = 0; i < 10; i++)
                this.fx.smoke(p.x, p.y, 8, 3, 2);
        }
    }
    updateStream(dt) {
        const w = this.world;
        for (const q of this.fx.ps) {
            if (q.k !== PK_CFLAME)
                continue;
            for (const e of this.enemies) {
                if (e.dead || q.hit)
                    continue;
                const rr = e.r + 3;
                if (dist2(q.x, q.y, e.x, e.y) < rr * rr && Math.abs(q.z - (e.z + 8)) < 14) {
                    q.hit = 1;
                    q.life = Math.max(q.life, q.max * 0.7);
                    this.damage(e, 0.32, q.vx * 0.002, q.vy * 0.002);
                }
            }
            q.tt -= dt;
            if (q.tt <= 0) {
                q.tt = 0.07;
                const t = w.tileAt(q.x, q.y);
                if (t >= 0) {
                    const c = w.applyCounter(t, 0.3);
                    if (c) {
                        this.stats.converted++;
                        this.score += 5;
                        if (Math.random() < 0.15)
                            this.fx.burst(PK_SPARK, q.x, q.y, 4, 2, 30, 0.4, 1, 40);
                    }
                }
            }
        }
    }
    damage(e, d, kx = 0, ky = 0) {
        if (e.dead)
            return;
        e.hp -= d;
        e.hitT = 0.08;
        e.vx += kx * 40;
        e.vy += ky * 40;
        if (Math.random() < 0.3)
            SND.hit();
        if (e.hp <= 0)
            this.killEnemy(e);
    }
    killEnemy(e, fizzle = false) {
        if (e.dead)
            return;
        e.dead = true;
        this.stats.kills++;
        this.combo = this.comboT > 0 ? this.combo + 1 : 1;
        this.comboT = 2.2;
        this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
        const pts = e.pts * Math.max(1, this.combo);
        this.addScore(pts, e.x, e.y, this.combo > 1 ? COL.magenta : COL.gold);
        if (this.combo >= 3 && !fizzle)
            this.toast(this.combo + 'X COMBO!', COL.magenta);
        SND.sizzle();
        this.fx.burst(PK_STEAM, e.x, e.y, 8, 10, 30, 1.2, 3, 30);
        const sp = this.fx.ps.length;
        this.fx.burst(PK_SPARK, e.x, e.y, 8, 16, 90, 0.7, 1, 70);
        for (let i = sp; i < this.fx.ps.length; i++)
            this.fx.ps[i].c = pick(['#3ff2ff', '#ff3fa4', '#fff']);
        this.fx.flash(e.x, e.y, 8, e.kind === 2 ? 16 : 7, '#3ff2ff', 0.3);
        this.fx.ring(e.x, e.y, e.kind === 2 ? 50 : 18, '#3ff2ff', 0.35);
        if (e.kind === 2) {
            SND.boom(1.3);
            this.cam.shake = 7;
            this.fx.flash(e.x, e.y, 10, 26, '#ff7a1a', 0.5);
            this.fx.ring(e.x, e.y, 60, '#ff7a1a', 0.5);
            if (dist2(e.x, e.y, this.player.x, this.player.y) < 34 * 34)
                this.hurt(2, 'blast');
            this.toast('BRUTE DOUSED!', COL.cyan);
        }
        if (!fizzle) {
            const r = Math.random();
            if (r < (this.player.hp < 5 ? 0.22 : 0.1))
                this.dropPickup(0, e.x, e.y);
            else if (r < 0.32)
                this.dropPickup(1, e.x, e.y);
            if (e.kind === 2)
                this.dropPickup(0, e.x + 6, e.y);
        }
    }
    dropPickup(kind, x, y) { const p = new Pickup(); p.kind = kind; p.x = x; p.y = y; this.pickups.push(p); }
    updateEnemies(dt) {
        const p = this.player, w = this.world;
        for (const e of this.enemies) {
            if (e.dead)
                continue;
            e.t += dt;
            e.hitT -= dt;
            if (e.spawnT > 0) {
                e.spawnT -= dt;
                if (Math.random() < 0.5)
                    this.fx.spawn(PK_WFLAME, e.x + rand(-4, 4), e.y + rand(-4, 4), 2, 0, 0, rand(20, 40), 0.5, 1.5);
                continue;
            }
            const dx = p.x - e.x, dy = p.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            const tgtA = Math.atan2(dy, dx);
            e.face += angDiff(e.face, tgtA) * Math.min(1, dt * 6);
            let ax = 0, ay = 0;
            if (p.dead) {
                ax = -dx / d;
                ay = -dy / d;
            }
            else if (e.kind === 0) {
                const wob = Math.sin(e.t * 3) * 0.5;
                ax = dx / d + Math.cos(tgtA + Math.PI / 2) * wob;
                ay = dy / d + Math.sin(tgtA + Math.PI / 2) * wob;
                if (d < e.r + 5 && e.cd <= 0) {
                    this.hurt(1);
                    e.cd = 1.0;
                    e.vx -= dx / d * 80;
                    e.vy -= dy / d * 80;
                }
                e.z = Math.abs(Math.sin(e.t * 9)) * 2;
            }
            else if (e.kind === 1) {
                const want = 80;
                const k = d > want + 15 ? 1 : d < want - 15 ? -1 : 0;
                const side = Math.sin(e.t * 0.7) > 0 ? 1 : -1;
                ax = dx / d * k + (-dy / d) * side * 0.7;
                ay = dy / d * k + (dx / d) * side * 0.7;
                e.z = 6 + Math.sin(e.t * 2.5) * 2;
                if (e.cd <= 0 && d < 170) {
                    e.cd = rand(1.8, 2.8);
                    const pr = new Proj();
                    pr.kind = 1;
                    pr.x = e.x;
                    pr.y = e.y;
                    pr.z = e.z + 10;
                    const s = 105;
                    const lead = d / s;
                    const tx = p.x - e.x, ty = p.y - e.y;
                    const tl = Math.hypot(tx, ty) || 1;
                    pr.vx = tx / tl * s;
                    pr.vy = ty / tl * s;
                    pr.vz = 30;
                    pr.life = Math.min(2.2, lead + 0.3);
                    this.projs.push(pr);
                    SND.enemyShoot();
                }
                if (Math.random() < dt * 8)
                    this.fx.smoke(e.x, e.y, e.z + 4, 2, 1.2);
            }
            else {
                if (e.state === 0) {
                    ax = dx / d;
                    ay = dy / d;
                    if (d < 100 && e.cd <= 0) {
                        e.state = 1;
                        e.stT = 0;
                        SND.charge();
                    }
                }
                else if (e.state === 1) {
                    e.stT += dt;
                    if (e.stT > 0.65) {
                        e.state = 2;
                        e.stT = 0;
                        e.vx = Math.cos(e.face) * 190;
                        e.vy = Math.sin(e.face) * 190;
                        this.cam.shake = 2;
                    }
                }
                else {
                    e.stT += dt;
                    if (Math.random() < 0.6)
                        this.fx.spawn(PK_WFLAME, e.x, e.y, 4, rand(-10, 10), rand(-10, 10), 20, 0.4, 2);
                    if (d < e.r + 6)
                        this.hurt(2);
                    if (e.stT > 0.6) {
                        e.state = 0;
                        e.cd = rand(1.5, 2.5);
                    }
                }
                e.z = e.state === 1 ? Math.sin(e.stT * 40) * 1 : 0;
            }
            e.cd -= dt;
            const sp = e.speed * (w.isWater(e.x, e.y) ? 0.5 : 1);
            if (!(e.kind === 2 && e.state > 0)) {
                e.vx += (ax * sp - e.vx) * Math.min(1, dt * 4);
                e.vy += (ay * sp - e.vy) * Math.min(1, dt * 4);
            }
            else if (e.state === 1) {
                e.vx *= 0.8;
                e.vy *= 0.8;
            }
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            for (const o of this.enemies) {
                if (o === e || o.dead)
                    continue;
                const ox = e.x - o.x, oy = e.y - o.y;
                const rr = e.r + o.r;
                const d2 = ox * ox + oy * oy;
                if (d2 < rr * rr && d2 > 0.01) {
                    const dd = Math.sqrt(d2);
                    e.x += ox / dd * (rr - dd) * 0.5;
                    e.y += oy / dd * (rr - dd) * 0.5;
                }
            }
            w.collide(e, e.r * 0.7);
            // wildfire trail
            e.trailT -= dt;
            if (e.trailT <= 0) {
                e.trailT = e.kind === 2 ? 0.25 : 1.2;
                if (Math.random() < (e.kind === 2 ? 0.8 : 0.25)) {
                    const t = w.tileAt(e.x, e.y);
                    if (t >= 0 && !w.burnt[t])
                        w.ignite(t, 1);
                }
            }
            if (Math.random() < dt * 4) {
                const q = this.fx.spawn(PK_EMBER, e.x + rand(-3, 3), e.y + rand(-3, 3), e.z + 8, rand(-8, 8), rand(-8, 8), rand(15, 30), rand(0.6, 1.2), 1);
                q.c = pick(['#ff7a1a', '#ffd34a']);
            }
        }
        this.enemies = this.enemies.filter(e => !e.dead);
    }
    updateProjs(dt) {
        const w = this.world, p = this.player;
        for (const pr of this.projs) {
            pr.t += dt;
            pr.life -= dt;
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            pr.z += pr.vz * dt;
            pr.vz -= 110 * dt;
            if (pr.kind === 0) {
                if (Math.random() < 0.9) {
                    const q = this.fx.spawn(PK_SPARK, pr.x, pr.y, pr.z, rand(-15, 15), rand(-15, 15), rand(0, 20), 0.4, 1);
                    q.c = pick(['#ff3fa4', '#fff', '#ffd0ef']);
                    q.grav = 40;
                }
                if (Math.random() < 0.4)
                    this.fx.smoke(pr.x, pr.y, pr.z, 1, 0.9);
                let hit = pr.life <= 0 || pr.z <= 0;
                for (const e of this.enemies)
                    if (dist2(pr.x, pr.y, e.x, e.y) < (e.r + 4) ** 2)
                        hit = true;
                const t = w.tileAt(pr.x, pr.y);
                if (t >= 0 && w.solid[t])
                    hit = true;
                if (hit) {
                    pr.dead = true;
                    this.flareBoom(pr.x, pr.y);
                }
            }
            else {
                if (Math.random() < 0.8)
                    this.fx.spawn(PK_WFLAME, pr.x, pr.y, pr.z, rand(-10, 10), rand(-10, 10), 10, 0.3, 1.6);
                if (!p.dead && dist2(pr.x, pr.y, p.x, p.y) < 7 * 7 && pr.z < 22) {
                    pr.dead = true;
                    this.hurt(1);
                    this.fx.flash(pr.x, pr.y, pr.z, 6, '#ff7a1a');
                }
                else if (pr.life <= 0 || pr.z <= 0) {
                    pr.dead = true;
                    this.fx.flash(pr.x, pr.y, 3, 6, '#ff7a1a');
                    this.fx.burst(PK_SPARK, pr.x, pr.y, 2, 8, 50, 0.5, 1, 40);
                    const t = w.tileAt(pr.x, pr.y);
                    if (t >= 0) {
                        w.ignite(t, 1);
                        for (let k = 0; k < 4; k++)
                            if (Math.random() < 0.5)
                                w.ignite(t + N8X[k] + N8Y[k] * MAP, 1);
                    }
                }
                // counterflame can shoot fireballs down
                for (const q of this.fx.ps)
                    if (q.k === PK_CFLAME && dist2(q.x, q.y, pr.x, pr.y) < 36 && Math.abs(q.z - pr.z) < 8) {
                        pr.dead = true;
                        this.addScore(25, pr.x, pr.y, COL.cyan);
                        this.fx.flash(pr.x, pr.y, pr.z, 5, '#3ff2ff');
                        break;
                    }
            }
        }
        this.projs = this.projs.filter(p => !p.dead);
    }
    flareBoom(x, y) {
        const w = this.world;
        SND.boom(0.55);
        this.cam.shake = Math.max(this.cam.shake, 3);
        this.fx.flash(x, y, 4, 14, '#ff3fa4', 0.35);
        this.fx.flash(x, y, 4, 7, '#ffffff', 0.15);
        this.fx.ring(x, y, 34, '#ff3fa4', 0.4);
        this.fx.ring(x, y, 22, '#3ff2ff', 0.3);
        const sp = this.fx.ps.length;
        this.fx.burst(PK_SPARK, x, y, 4, 26, 120, 0.8, 1, 90);
        for (let i = sp; i < this.fx.ps.length; i++)
            this.fx.ps[i].c = pick(['#ff3fa4', '#3ff2ff', '#fff']);
        for (let i = 0; i < 14; i++) {
            const a = rand(0, TAU), s = rand(30, 90);
            const q = this.fx.spawn(PK_CFLAME, x, y, 3, Math.cos(a) * s, Math.sin(a) * s, rand(10, 40), rand(0.3, 0.5), 1.5);
            q.drag = 2;
            q.hit = 1;
        }
        for (const e of this.enemies) {
            const d = Math.hypot(e.x - x, e.y - y);
            if (d < 32)
                this.damage(e, 5 * (1 - d / 40), (e.x - x) / (d || 1), (e.y - y) / (d || 1));
        }
        const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
        let conv = 0;
        for (let yy = -3; yy <= 3; yy++)
            for (let xx = -3; xx <= 3; xx++) {
                if (xx * xx + yy * yy > 10)
                    continue;
                const X = tx + xx, Y = ty + yy;
                if (X < 0 || Y < 0 || X >= MAP || Y >= MAP)
                    continue;
                conv += w.applyCounter(Y * MAP + X, xx * xx + yy * yy <= 4 ? 0.7 : 0.35);
            }
        if (conv) {
            this.stats.converted += conv;
            this.score += conv * 5;
        }
    }
    updatePickups(dt) {
        const p = this.player;
        for (const k of this.pickups) {
            k.t += dt;
            k.life -= dt;
            if (k.life <= 0) {
                k.dead = true;
                continue;
            }
            const d2 = dist2(k.x, k.y, p.x, p.y);
            if (d2 < 30 * 30 && !p.dead) {
                const d = Math.sqrt(d2) || 1;
                k.x += (p.x - k.x) / d * 90 * dt;
                k.y += (p.y - k.y) / d * 90 * dt;
            }
            if (d2 < 8 * 8 && !p.dead) {
                k.dead = true;
                if (k.kind === 0) {
                    p.hp = Math.min(p.maxHp, p.hp + 2);
                    SND.heart();
                    this.popup(k.x, k.y, '+LIFE', COL.heart);
                }
                else {
                    p.fuel = Math.min(100, p.fuel + 35);
                    SND.pickup();
                    this.popup(k.x, k.y, '+FUEL', COL.cyan);
                }
                this.fx.ring(k.x, k.y, 14, k.kind === 0 ? '#ff2a4a' : '#ffe23f', 0.3);
            }
        }
        this.pickups = this.pickups.filter(k => !k.dead);
    }
    updateSurvivors(dt) {
        const p = this.player, tk = this.world.truck;
        for (const s of this.survivors) {
            s.t += dt;
            if (s.state === 0) {
                if (!p.dead && dist2(s.x, s.y, p.x, p.y) < 13 * 13) {
                    s.state = 1;
                    this.stats.rescued++;globalThis.CabinetRecords?.score();
                    this.addScore(500, s.x, s.y, COL.lime);
                    SND.rescue();
                    this.toast('RESCUED!', COL.lime);
                    if (p.hp < p.maxHp)
                        this.dropPickup(0, s.x, s.y);
                }
            }
            else {
                const dx = tk.x - s.x, dy = tk.y - s.y, d = Math.hypot(dx, dy) || 1;
                s.face = Math.atan2(dy, dx);
                s.x += dx / d * 70 * dt;
                s.y += dy / d * 70 * dt;
                if (d < 16)
                    s.dead = true;
            }
        }
        this.survivors = this.survivors.filter(s => !s.dead);
    }
    spawner(dt) {
        if (this.tanker || this.player.dead)
            return;
        const w = this.world, p = this.player;
        this.spawnT -= dt;
        const maxE = 4 + this.wave * 2;
        if (this.spawnT > 0 || this.enemies.length >= maxE || w.wildList.length === 0)
            return;
        this.spawnT = Math.max(1.0, 3.6 - this.wave * 0.35) * rand(0.7, 1.3);
        for (let tries = 0; tries < 25; tries++) {
            const t = w.wildList[(Math.random() * w.wildList.length) | 0];
            const x = ((t & 127) + 0.5) * TS, y = ((t >> 7) + 0.5) * TS;
            const d = Math.hypot(x - p.x, y - p.y);
            if (d < 70 || d > 300)
                continue;
            let kind = 0;
            const r = Math.random();
            if (this.wave >= 2 && r < 0.3)
                kind = 1;
            if (this.wave >= 3 && r > 0.93)
                kind = 2;
            this.enemies.push(new Enemy(kind, x, y, this.wave));
            SND.ignite();
            return;
        }
    }
    flareUp() {
        const w = this.world;
        const R = Math.random;
        for (let tries = 0; tries < 40; tries++) {
            const a = rand(0, TAU), d = rand(30, 48);
            const x = Math.round(w.townX + Math.cos(a) * d), y = Math.round(w.townY + Math.sin(a) * d);
            if (x < 4 || y < 4 || x > MAP - 5 || y > MAP - 5)
                continue;
            const i = y * MAP + x;
            if (FLAM[w.type[i]] <= 0 || w.burnt[i] || w.type[i] === TH)
                continue;
            let n = 0;
            for (let yy = -1; yy <= 1; yy++)
                for (let xx = -1; xx <= 1; xx++)
                    if (w.ignite(i + yy * MAP + xx, 1))
                        n++;
            if (n) {
                this.toast('FLARE-UP!', COL.orange, true);
                SND.ignite();
                SND.tone('square', 440, 440, 0.12, 0.08);
                SND.tone('square', 330, 330, 0.2, 0.08, 0.13);
                return;
            }
        }
    }
    startTanker() {
        const p = this.player;
        const a = this.world.windA + Math.PI / 2;
        const dx = Math.cos(a), dy = Math.sin(a);
        this.tanker = { t: 0, x: p.x - dx * 420, y: p.y - dy * 420, dx, dy, sweep: -1e9, ox: p.x - dx * 420, oy: p.y - dy * 420 };
        this.toast('TANKER INBOUND!', COL.gold, true, 2.5);
        SND.plane();
        setTimeout(() => SND.splash(), 1200);
    }
    updateTanker(dt) {
        const T = this.tanker;
        if (!T)
            return;
        const w = this.world;
        T.t += dt;
        const sp = 330;
        T.x += T.dx * sp * dt;
        T.y += T.dy * sp * dt;
        const along = (T.x - T.ox) * T.dx + (T.y - T.oy) * T.dy - 300;
        for (let i = 0; i < NT; i++) {
            if (w.fire[i] <= 0)
                continue;
            const x = ((i & 127) + 0.5) * TS, y = ((i >> 7) + 0.5) * TS;
            const a = (x - T.ox) * T.dx + (y - T.oy) * T.dy;
            if (a < along)
                w.douse(i);
        }
        for (const e of this.enemies) {
            const a = (e.x - T.ox) * T.dx + (e.y - T.oy) * T.dy;
            if (a < along) {
                this.killEnemy(e, true);
            }
        }
        // retardant curtain behind the plane
        if (T.t > 0.6 && T.t < 5)
            for (let i = 0; i < 26; i++) {
                const s = rand(-150, 150), back = rand(0, 40);
                const x = T.x - T.dx * (40 + back) + (-T.dy) * s, y = T.y - T.dy * (40 + back) + T.dx * s;
                const q = this.fx.spawn(PK_RET, x, y, rand(40, 70), T.dx * 30, T.dy * 30, -rand(40, 80), 2, randi(1, 2));
                q.hit = randi(0, 1);
                q.grav = 30;
            }
        if (T.t > 6.2 && this.endT < 0) {
            this.endT = 1.5;
            this.toast('FIRE OUT!', COL.cyan, true);
        }
    }
    ambientFx(dt) {
        const cam = this.cam;
        const w = this.world;
        if (Math.random() < dt * 30) {
            const a = rand(0, TAU), r = rand(0, 220);
            const q = this.fx.spawn(PK_ASH, cam.x + Math.cos(a) * r, cam.y + Math.sin(a) * r, rand(20, 60), 0, 0, -rand(4, 10), rand(3, 6), 1);
            q.drag = 0.2;
        }
        // flame tongues, smoke columns, embers from burning tiles near camera
        const n = Math.min(w.wildList.length, 30);
        for (let i = 0; i < n; i++) {
            if (Math.random() > dt * 10)
                continue;
            const t = w.wildList[(Math.random() * w.wildList.length) | 0];
            const x = ((t & 127) + 0.5) * TS, y = ((t >> 7) + 0.5) * TS;
            if (dist2(x, y, cam.x, cam.y) > 260 * 260)
                continue;
            const zt = w.type[t] === TF ? 14 : w.type[t] === TH ? 18 : 4;
            this.fx.smoke(x, y, zt + 6, w.type[t] === TH ? 3 : 2, 3);
            if (Math.random() < 0.5) {
                const q = this.fx.spawn(PK_EMBER, x + rand(-4, 4), y + rand(-4, 4), zt, rand(-10, 10), rand(-10, 10), rand(25, 50), rand(1, 2.2), 1);
                q.c = pick(['#ff7a1a', '#ffd34a', '#fff6d8']);
            }
        }
    }
    // ---------------- draw ----------------
    draw() {
        const r = this.r, c = r.d;
        if (this.state === 'boot') {
            this.hud.boot(c, this);
            return;
        }
        if (this.state === 'ident') {
            this.hud.ident(c, this);
            return;
        }
        this.drawWorld();
        switch (this.state) {
            case 'title':
                this.hud.title(c, this);
                break;
            case 'brief':
                this.hud.play(c, this);
                this.hud.dialog(c, this);
                break;
            case 'play':
                this.hud.play(c, this);
                break;
            case 'pause':
                this.hud.play(c, this);
                this.hud.pause(c, this);
                break;
            case 'results':
                this.hud.results(c, this, false);
                break;
            case 'over':
                this.hud.results(c, this, true);
                break;
        }
    }
    stk(ctx, st, kind, psi, P, alpha = 1) {
        const im = st.get(kind, psi);
        const s = P.s;
        const x0 = Math.round(P.x - st.ox * s), y0 = Math.round(P.y - st.oy * s);
        const x1 = Math.round(P.x + (im.width - st.ox) * s), y1 = Math.round(P.y + (im.height - st.oy) * s);
        if (x1 - x0 < 1 || y1 - y0 < 1)
            return;
        if (alpha < 1)
            ctx.globalAlpha = alpha;
        ctx.drawImage(im, x0, y0, x1 - x0, y1 - y0);
        if (alpha < 1)
            ctx.globalAlpha = 1;
    }
    drawWorld() {
        const r = this.r, cam = this.cam, w = this.world, W = r.W, H = r.H, A = r.a, E = r.e, t = this.time;
        if (cam.W !== W || cam.H !== H)
            cam.resize(W, H);
        const heat = clamp(w.wildCount / 400);
        r.amb[0] = 0.46 + heat * 0.12;
        r.amb[1] = 0.5 + heat * 0.02;
        r.amb[2] = 0.68 - heat * 0.1;
        let fcx = 0, fcy = 0, fn = 0;
        for (let i = 0; i < w.wildList.length; i += Math.max(1, (w.wildList.length / 120) | 0)) {
            const c = w.wildList[i];
            fcx += (c & 127);
            fcy += (c >> 7);
            fn++;
        }
        const fireAng = fn ? Math.atan2((fcy / fn + 0.5) * TS - cam.y, (fcx / fn + 0.5) * TS - cam.x) : 0;
        r.ground(w, cam, fireAng, clamp(0.25 + heat));
        const fx = cam.fx, fy = cam.fy;
        const inView = (x, y, pad) => { const dx = x - cam.x, dy = y - cam.y; const z = dx * fx + dy * fy; if (z < 8 || z > FAR)
            return -1; const l = -dx * fy + dy * fx; if (Math.abs(l) > z * 0.78 + pad)
            return -1; return z; };
        const items = [];
        const c0x = clamp(Math.floor((cam.x - FAR) / TS / CH), 0, NCH - 1), c1x = clamp(Math.floor((cam.x + FAR) / TS / CH), 0, NCH - 1), c0y = clamp(Math.floor((cam.y - FAR) / TS / CH), 0, NCH - 1), c1y = clamp(Math.floor((cam.y + FAR) / TS / CH), 0, NCH - 1);
        for (let cy = c0y; cy <= c1y; cy++)
            for (let cx = c0x; cx <= c1x; cx++)
                for (const o of w.chunks[cy * NCH + cx]) {
                    if (!o.st)
                        continue;
                    const d = inView(o.x, o.y, 30);
                    if (d > 0)
                        items.push({ d, k: 0, o });
                }
        const FR = 330;
        const tx0 = clamp(Math.floor((cam.x - FR) / TS), 0, MAP - 1), tx1 = clamp(Math.floor((cam.x + FR) / TS), 0, MAP - 1), ty0 = clamp(Math.floor((cam.y - FR) / TS), 0, MAP - 1), ty1 = clamp(Math.floor((cam.y + FR) / TS), 0, MAP - 1);
        let vis = 0;
        for (let ty = ty0; ty <= ty1; ty++)
            for (let tx = tx0; tx <= tx1; tx++) {
                const i = ty * MAP + tx;
                if (w.fire[i] <= 0)
                    continue;
                const d = inView((tx + 0.5) * TS, (ty + 0.5) * TS, 10);
                if (d > 0 && d < FR) {
                    items.push({ d, k: 1, o: i });
                    vis++;
                }
            }
        this.visFire = vis;
        const p = this.player;
        const pd = inView(p.x, p.y, 40);
        if (this.state !== 'title' && pd > 0)
            items.push({ d: pd, k: 2, o: p });
        for (const e of this.enemies) {
            const d = inView(e.x, e.y, 30);
            if (d > 0)
                items.push({ d, k: 3, o: e });
        }
        for (const k of this.pickups) {
            const d = inView(k.x, k.y, 10);
            if (d > 0)
                items.push({ d, k: 4, o: k });
        }
        for (const sv of this.survivors) {
            const d = inView(sv.x, sv.y, 10);
            if (d > 0)
                items.push({ d, k: 5, o: sv });
        }
        for (const pr of this.projs) {
            const d = inView(pr.x, pr.y, 10);
            if (d > 0)
                items.push({ d, k: 6, o: pr });
        }
        items.sort((a, b) => b.d - a.d);
        const P = { x: 0, y: 0, d: 0, s: 0 };
        cam.proj(p.x, p.y, 0, this.playerS);
        const PS = this.playerS;
        const fogA = (d) => d > FAR - 110 ? clamp(1 - (d - (FAR - 110)) / 110) : 1;
        // blob shadows for entities
        A.fillStyle = 'rgba(4,6,10,0.4)';
        for (const it of items) {
            if (it.k < 2 || it.k === 6 || it.k === 4)
                continue;
            const o = it.o;
            cam.proj(o.x, o.y, 0, P);
            const rw = (it.k === 3 ? o.r * 1.3 : 6) * P.s;
            A.beginPath();
            A.ellipse(Math.round(P.x), Math.round(P.y), rw, rw * 0.32, 0, 0, TAU);
            A.fill();
        }
        const ckey = (tile) => w.chunkHot[((tile >> 7) / CH | 0) * NCH + (((tile & 127) / CH) | 0)];
        for (const it of items) {
            if (it.k === 0) {
                const o = it.o;
                let st = o.st;
                if (o.burnt && w.scorch[o.tile] > 0.75)
                    st = o.burnt;
                const psi = o.yaw - cam.a;
                cam.proj(o.x, o.y, 0, P);
                if (P.x < -200 || P.x > W + 200)
                    continue;
                let al = fogA(it.d);
                if (it.d < 24)
                    continue;
                if (it.d < 46)
                    al = Math.min(al, (it.d - 24) / 22 * 0.5);
                if (it.d < pd && PS.s > 0 && Math.abs(P.x - PS.x) < st.IW * P.s * 0.5 + 20 && P.y - st.oy * P.s < PS.y)
                    al = Math.min(al, 0.3);
                this.stk(A, st, 0, psi, P, al);
                if (st.hasEmit || ckey(o.tile))
                    this.stk(E, st, 1, psi, P, al);
                if (o.kind === OK_LAMP) {
                    const Q = cam.proj(o.x + Math.cos(o.yaw) * 4, o.y + Math.sin(o.yaw) * 4, 22, { x: 0, y: 0, d: 0, s: 0 });
                    r.addLight(Q.x, Q.y, 0.95, 0.6, 0.25, Math.min(90, 26 * Q.s));
                }
                else if (o.kind === OK_HOUSE && !o.house.dead) {
                    const b = o.house.burning;
                    r.addLight(P.x, P.y - 8 * P.s, b ? 0.9 : 0.42, b ? 0.42 : 0.32, b ? 0.1 : 0.16, Math.min(90, (b ? 40 : 22) * P.s));
                }
                else if (o.kind === OK_TRUCK) {
                    const ph = (t * 3 | 0) & 1;
                    const Q = cam.proj(o.x + Math.cos(o.yaw) * 13, o.y + Math.sin(o.yaw) * 13, 16, { x: 0, y: 0, d: 0, s: 0 });
                    r.addLight(Q.x, Q.y, ph ? 1.1 : 0.1, 0.08, ph ? 0.1 : 1.2, Math.min(90, 30 * Q.s));
                    const dr = Math.max(1, Math.round(Q.s * 1.5));
                    E.globalCompositeOperation = 'lighter';
                    E.drawImage(r.disc(Math.min(30, dr), ph ? '#ff3030' : '#3050ff'), Math.round(Q.x - dr), Math.round(Q.y - dr));
                    E.globalCompositeOperation = 'source-over';
                }
            }
            else if (it.k === 1) {
                const i = it.o;
                const f = w.fire[i];
                const typ = w.type[i];
                const hv = hash2(i, 3, 1);
                const tx = i & 127, ty = i >> 7;
                const z = typ === TF ? 6 + hv * 10 : typ === TH ? 8 + hv * 12 : 0;
                cam.proj((tx + 0.5) * TS + (hv - 0.5) * 4, (ty + 0.5) * TS + (hash2(tx, ty, 8) - 0.5) * 4, z, P);
                if (P.x < -60 || P.x > W + 60)
                    continue;
                const frames = w.owner[i] === 1 ? r.flamesW : r.flamesC;
                const fr = frames[((t * 13 + hv * 8) | 0) % FN];
                const sc = (0.55 + 0.65 * f) * (typ === TH ? 1.6 : typ === TF ? 1.35 : typ === TB ? 1.1 : 0.85) * P.s * 0.75;
                const fw = Math.max(2, Math.round(FW * sc)), fh = Math.max(3, Math.round(FH * sc));
                E.drawImage(fr, Math.round(P.x - fw / 2), Math.round(P.y - fh + 2), fw, fh);
                if (typ === TF || typ === TH) {
                    const f2 = frames[((t * 11 + hv * 5 + 3) | 0) % FN];
                    const s2 = sc * 0.7;
                    E.drawImage(f2, Math.round(P.x - FW * s2 / 2 + (hv - 0.5) * 8 * P.s * 0.3), Math.round(P.y + z * 0.5 * P.s - FH * s2), Math.round(FW * s2), Math.round(FH * s2));
                }
                const fl = 0.75 + 0.25 * Math.sin(t * 13 + hv * 40) * Math.sin(t * 7.3 + hv * 17);
                const lr = Math.min(80, 22 * P.s * (typ === TH ? 1.6 : typ === TF ? 1.3 : 1));
                if (w.owner[i] === 1)
                    r.addLight(P.x, P.y - fh * 0.4, 0.62 * f * fl, 0.3 * f * fl, 0.09 * f * fl, lr);
                else
                    r.addLight(P.x, P.y - fh * 0.4, 0.18 * f * fl, 0.6 * f * fl, 0.85 * f * fl, lr);
            }
            else if (it.k === 2) {
                const pl = it.o;
                if (pl.dead && ((t * 10) | 0) & 1 && pl.deadT > 1.6)
                    continue;
                if (pl.iT > 0 && !pl.dead && ((t * 20) | 0) & 1)
                    continue;
                const psi = pl.face - cam.a + (pl.rollT > 0 ? (1 - pl.rollT / 0.3) * TAU : 0);
                const bob = Math.abs(Math.sin(pl.walkT)) * 1.2;
                cam.proj(pl.x, pl.y, pl.z + bob, P);
                if (!pl.dead) {
                    E.globalAlpha = 0.5 + 0.25 * Math.sin(t * 5);
                    E.strokeStyle = pl.hp <= 2 ? '#ff2a4a' : '#3ff2ff';
                    E.lineWidth = 1;
                    E.beginPath();
                    E.ellipse(Math.round(P.x) + 0.5, Math.round(this.playerS.y) + 0.5, 9 * P.s, 9 * P.s * 0.3, 0, 0, TAU);
                    E.stroke();
                    E.globalAlpha = 1;
                }
                this.stk(A, MOD.player, 0, psi, P);
                this.stk(E, MOD.player, 1, psi, P);
                if (pl.dead)
                    this.stk(E, MOD.player, 2, psi, P, 0.5);
                const Q = cam.proj(pl.x + Math.cos(pl.face) * 10, pl.y + Math.sin(pl.face) * 10, 11, { x: 0, y: 0, d: 0, s: 0 });
                r.addLight(Q.x, Q.y, pl.firing ? 0.25 : 0.08, pl.firing ? 0.7 : 0.25, pl.firing ? 0.95 : 0.32, Math.min(110, (pl.firing ? 34 : 10) * Q.s));
            }
            else if (it.k === 3) {
                const e = it.o;
                const psi = e.face - cam.a;
                cam.proj(e.x, e.y, e.z, P);
                const al = fogA(it.d);
                if (e.spawnT > 0) {
                    const k = 1 - e.spawnT / 0.8;
                    const top = P.y - 60 * P.s;
                    A.save();
                    A.beginPath();
                    A.rect(P.x - 40 * P.s, top, 80 * P.s, P.y - top + 1);
                    A.clip();
                    E.save();
                    E.beginPath();
                    E.rect(P.x - 40 * P.s, top, 80 * P.s, P.y - top + 1);
                    E.clip();
                    const Q = { x: P.x, y: P.y + (1 - k) * 18 * P.s, s: P.s };
                    this.stk(A, e.st, 0, psi, Q);
                    this.stk(E, e.st, 1, psi, Q);
                    A.restore();
                    E.restore();
                }
                else {
                    this.stk(A, e.st, 0, psi, P, al);
                    this.stk(E, e.st, 1, psi, P, al);
                    if (e.hitT > 0)
                        this.stk(E, e.st, 2, psi, P);
                    if (e.kind === 2 && e.state === 1 && ((t * 16) | 0) & 1)
                        this.stk(E, e.st, 2, psi, P, 0.6);
                }
                const lc = e.kind === 1 ? [0.6, 0.12, 0.08] : [0.9, 0.42, 0.1];
                r.addLight(P.x, P.y - 8 * P.s, lc[0], lc[1], lc[2], Math.min(90, (e.kind === 2 ? 30 : 16) * P.s));
                if (e.kind === 2) {
                    const bw = Math.round(26 * Math.min(2, P.s / 2));
                    const by = Math.round(P.y - 36 * P.s);
                    A.fillStyle = '#000';
                    A.fillRect(Math.round(P.x - bw / 2) - 1, by, bw + 2, 3);
                    A.fillStyle = '#ff3fa4';
                    A.fillRect(Math.round(P.x - bw / 2), by + 1, Math.round(bw * e.hp / e.max), 1);
                }
            }
            else if (it.k === 4) {
                const k = it.o;
                if (k.life < 3 && ((t * 10) | 0) & 1)
                    continue;
                const st = k.kind === 0 ? MOD.heart : MOD.can;
                cam.proj(k.x, k.y, 3 + Math.sin(k.t * 4) * 2, P);
                this.stk(A, st, 0, k.t * 2.2, P);
                this.stk(E, st, 1, k.t * 2.2, P);
                r.addLight(P.x, P.y - 4 * P.s, k.kind === 0 ? 0.8 : 0.7, k.kind === 0 ? 0.15 : 0.6, k.kind === 0 ? 0.3 : 0.1, Math.min(60, 14 * P.s));
            }
            else if (it.k === 5) {
                const sv = it.o;
                const psi = (sv.state === 0 ? Math.sin(sv.t * 3) * 0.6 + cam.yaw + Math.PI : sv.face) - cam.a;
                cam.proj(sv.x, sv.y, sv.state === 0 ? Math.abs(Math.sin(sv.t * 8)) * 2 : Math.abs(Math.sin(sv.t * 14)) * 2, P);
                this.stk(A, sv.st, 0, psi, P);
                this.stk(E, sv.st, 1, psi, P);
                if (sv.state === 0)
                    r.addLight(P.x, P.y - 10 * P.s, 0.5, 0.45, 0.15, Math.min(60, 14 * P.s));
            }
            else if (it.k === 6) {
                const pr = it.o;
                cam.proj(pr.x, pr.y, pr.z, P);
                E.globalCompositeOperation = 'lighter';
                const q = Math.max(1, Math.min(24, Math.round(P.s * 1.6)));
                if (pr.kind === 0) {
                    E.drawImage(r.disc(q, '#ff3fa4'), Math.round(P.x - q), Math.round(P.y - q));
                    E.drawImage(r.disc(Math.max(1, q >> 1), '#ffffff'), Math.round(P.x - (q >> 1)), Math.round(P.y - (q >> 1)));
                    r.addLight(P.x, P.y, 1.0, 0.25, 0.7, Math.min(110, 30 * P.s));
                }
                else {
                    const fr = r.flamesW[((t * 20) | 0) % FN];
                    const fw = Math.round(FW * P.s * 0.5), fh = Math.round(FH * P.s * 0.5);
                    E.drawImage(fr, Math.round(P.x - fw / 2), Math.round(P.y - fh * 0.8), fw, fh);
                    E.drawImage(r.disc(q, '#ffd34a'), Math.round(P.x - q), Math.round(P.y - q));
                    r.addLight(P.x, P.y, 0.9, 0.4, 0.1, Math.min(90, 20 * P.s));
                }
                E.globalCompositeOperation = 'source-over';
            }
        }
        this.fx.draw(r, cam, 4);
        if (this.tanker) {
            const T = this.tanker;
            cam.proj(T.x, T.y, 90, P);
            if (P.s > 0) {
                const psi = Math.atan2(T.dy, T.dx) - cam.a;
                this.stk(A, MOD.plane, 0, psi, P);
                this.stk(E, MOD.plane, 1, psi, P);
                r.addLight(P.x, P.y, 0.4, 0.4, 0.45, 120);
            }
        }
        // crosshair target (projected ahead of the nozzle)
        if (this.state !== 'title')
            cam.proj(p.x + Math.cos(p.face) * 95, p.y + Math.sin(p.face) * 95, 9, this.aimS);
        r.haze = 1;
        r.post();
    }
}

"use strict";
const Input = {
    keys: {}, pressed: {},
    mx: 0, my: 0, mdown: false, rdown: false, mouseSeen: false, touch: false, any: false, tap: false,
    stL: { id: -1, ox: 0, oy: 0, dx: 0, dy: 0 }, stR: { id: -1, ox: 0, oy: 0, dx: 0, dy: 0 },
    tb: {}, tbPressed: {}, tbTouch: {},
    lookDX: 0, touchLook: 0, locked: false, lastRX: 0,
    padL: [0, 0], padR: [0, 0], padFire: false, padFlare: false, padRot: 0, padPressed: {}, padPrev: {},
    endFrame() { this.lookDX = 0; this.touchLook = 0; this.pressed = {}; this.tbPressed = {}; this.any = false; this.tap = false; this.padPressed = {}; },
};
const canvas = document.getElementById('c');
let game;
function toInternal(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return [(cx - r.left) * canvas.width / r.width, (cy - r.top) * canvas.height / r.height];
}
function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const asp = vw / vh;
    let H = 270, W = Math.round(H * asp);
    if (W < 360) {
        W = 360;
        H = Math.min(560, Math.round(W / asp));
    }
    if (W > 640) {
        W = 640;
    }
    W &= ~1;
    H &= ~1;
    if (!game.r.W || game.r.W !== W || game.r.H !== H)
        game.r.resize(W, H);
    const s = Math.min(vw / W, vh / H);
    canvas.style.width = Math.floor(W * s) + 'px';
    canvas.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('keydown', e => {
    if (!Input.keys[e.code])
        Input.pressed[e.code] = true;
    Input.keys[e.code] = true;
    Input.any = true;
    SND.init();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
        e.preventDefault();
});
window.addEventListener('keyup', e => { Input.keys[e.code] = false; });
canvas.addEventListener('mousemove', e => { if (Input.locked) {
    Input.lookDX += e.movementX;
    return;
} const [x, y] = toInternal(e.clientX, e.clientY); Input.mx = x; Input.my = y; Input.mouseSeen = true; });
document.addEventListener('pointerlockchange', () => { Input.locked = document.pointerLockElement === canvas; if (!Input.locked && game && game.state === 'play')
    game.setState('pause'); });
canvas.addEventListener('mousedown', e => {
    const [x, y] = toInternal(e.clientX, e.clientY);
    Input.mx = x;
    Input.my = y;
    Input.mouseSeen = true;
    Input.touch = false;
    if (e.button === 0)
        Input.mdown = true;
    if (e.button === 2)
        Input.rdown = true;
    Input.any = true;
    SND.init();
    if (game && (game.state === 'play' || game.state === 'brief') && !Input.locked && canvas.requestPointerLock) {
        try {
            const r = canvas.requestPointerLock();
            if (r && r.catch)
                r.catch(() => { });
        }
        catch (err) { }
    }
});
window.addEventListener('mouseup', e => { if (e.button === 0)
    Input.mdown = false; if (e.button === 2)
    Input.rdown = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('blur', () => { Input.keys = {}; Input.mdown = Input.rdown = false; if (game && game.state === 'play')
    game.setState('pause'); });
function onTouch(e) {
    e.preventDefault();
    Input.touch = true;
    Input.mouseSeen = false;
    SND.init();
    const W = game.r.W, H = game.r.H;
    const btns = touchButtons(W, H);
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const [x, y] = toInternal(t.clientX, t.clientY);
        if (e.type === 'touchstart') {
            Input.any = true;
            Input.tap = true;
            if (game.state === 'play') {
                let hit = null;
                for (const b of btns)
                    if (dist2(x, y, b.x, b.y) < (b.r + 6) ** 2)
                        hit = b;
                if (hit) {
                    Input.tb[hit.id] = true;
                    Input.tbPressed[hit.id] = true;
                    Input.tbTouch[t.identifier] = hit.id;
                    continue;
                }
            }
            if (x < W * 0.45 && Input.stL.id < 0) {
                Input.stL = { id: t.identifier, ox: x, oy: y, dx: 0, dy: 0 };
            }
            else if (Input.stR.id < 0) {
                Input.stR = { id: t.identifier, ox: x, oy: y, dx: 0, dy: 0 };
                Input.lastRX = x;
            }
        }
        else if (e.type === 'touchmove') {
            if (Input.stR.id === t.identifier) {
                Input.touchLook += x - Input.lastRX;
                Input.lastRX = x;
                continue;
            }
            for (const st of [Input.stL, Input.stR])
                if (st.id === t.identifier) {
                    let dx = (x - st.ox) / 26, dy = (y - st.oy) / 26;
                    const l = Math.hypot(dx, dy);
                    if (l > 1) {
                        dx /= l;
                        dy /= l;
                    }
                    if (l > 1.6 && st === Input.stL) {
                        st.ox = x - dx * 26 * 1.0;
                        st.oy = y - dy * 26 * 1.0;
                    }
                    st.dx = dx;
                    st.dy = dy;
                }
        }
        else {
            const b = Input.tbTouch[t.identifier];
            if (b) {
                Input.tb[b] = false;
                delete Input.tbTouch[t.identifier];
            }
            if (Input.stL.id === t.identifier)
                Input.stL = { id: -1, ox: 0, oy: 0, dx: 0, dy: 0 };
            if (Input.stR.id === t.identifier)
                Input.stR = { id: -1, ox: 0, oy: 0, dx: 0, dy: 0 };
        }
    }
}
for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
    canvas.addEventListener(ev, onTouch, { passive: false });
function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && pads[0];
    if (!p)
        return;
    const dz = (v) => Math.abs(v) < 0.18 ? 0 : v;
    Input.padL = [dz(p.axes[0] || 0), dz(p.axes[1] || 0)];
    Input.padR = [dz(p.axes[2] || 0), dz(p.axes[3] || 0)];
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    Input.padFire = b(7) || b(5);
    Input.padFlare = b(6) || b(2);
    Input.padRot = 0;
    for (let i = 0; i < 16; i++) {
        const v = b(i);
        if (v && !Input.padPrev[i]) {
            Input.padPressed[i] = true;
            Input.any = true;
            if (i === 9)
                Input.pressed['KeyP'] = true;
        }
        Input.padPrev[i] = v;
    }
}
function boot() {
    buildModels();
    game = new Game(canvas);
    window.__game = game;
    window.__dbg = { Enemy, Surv, MOD };
    fit();
    window.addEventListener('resize', fit);
    let last = performance.now();
    let acc = 0, frames = 0;
    const loop = (now) => {
        let dt = (now - last) / 1000;
        last = now;
        if (dt > 0.05)
            dt = 0.05;
        pollPad();
        game.update(dt);
        game.draw();
        Input.endFrame();
        acc += dt;
        frames++;
        if (acc > 1) {
            window.__fps = frames / acc;
            acc = 0;
            frames = 0;
        }
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
}
boot();

})();