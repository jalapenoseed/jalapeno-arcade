/* Pepper Pinball, level 2: DOWN THE HATCH.
 * You swallowed the sauce. The ball is loose inside your stomach: soft, wet, bouncy, glowing.
 *
 *   build   the shape: a lopsided stomach bag. Lane over the top, down the throat past the uvula, into the acid.
 *   rules   BURP (go back up to level 1), SWARM (3 balls), BLITZ (acid rises), BOSS (the Ghost Pepper), MILK, LOOP, and the finale HEARTBURN
 *   paint   the stomach lining, shaded from a height map, with everything the owner ate
 *   dress   wet flesh walls that breathe, polyps with faces, the acid, the Ghost Pepper, the milk
 */
(function () {
'use strict';
const PP = globalThis.PP, { clamp, DEG } = PP, TAU = Math.PI * 2;
const POOL = { x: 254, y: 468, r: 72 };                         // the acid
const POLYPS = [['b', 288, 132, 25, 'BIFF', 'IS GASSY'], ['u', 370, 158, 24, 'UNA', 'IS BLOATED'], ['r', 304, 212, 24, 'RALPH', 'FEELS SICK'], ['p', 384, 238, 23, 'PUDGE', 'LET ONE GO']];
const TABS = [[314, 291, 342, 304], [348, 307, 376, 320], [382, 323, 410, 336]];
const RING = [124, 56, 26, -4, -34, -64];                        // the six lights round the acid, degrees

/* every light in the floor: [id, x, y, look]. The painter puts a rim round each one. */
const LAMPS = (() => {
  const o = [], A = (id, x, y, rot, color, s = 14) => o.push([id, x, y, { shape: 'arrow', rot, color, s }]);
  A('loop', 90, 532, -115, '#ff9a3c'); A('milk', 155, 528, -104, '#ffffff'); A('burp', 258, 346, -122, '#ff5ab0', 12); A('acid', 254, 586, -90, '#c8ff3a'); A('tab', 344, 355, -65, '#ffe08a', 13); A('flip3', 368, 489, -126, '#ff5ab0', 10);
  RING.forEach((a, i) => o.push(['r' + i, POOL.x + 93 * Math.cos(a * DEG), POOL.y + 93 * Math.sin(a * DEG), { color: '#6e6058', s: 10 }]));
  ['b', 'u', 'r', 'p'].forEach((c, i) => o.push(['l' + c, 324 + i * 33, 254.5 + i * 15.4, { color: ['#ff6a9c', '#c88aff', '#b6ea3c', '#ffa04a'][i], s: 13.5, text: c.toUpperCase(), textSize: 21, textColor: '#1c0410' }]));
  [['boss', 172, '#ff4a2e', 'pepper'], ['swarm', 239, '#ffb21e', 'star'], ['milk', 306, '#ffffff', 'drop']].forEach(([k, x, color, shape]) => { o.push(['g' + k, x, 720, { color, s: 16, shape, rot: k === 'boss' ? -75 : -90 }]); for (let i = 0; i < 3; i++) o.push(['g' + k + i, x - 16 + i * 16, 771, { color, s: 5.5 }]); });
  o.push(['heart', 239, 812, { shape: 'drop', rot: -90, color: '#ff3b1e', s: 18 }], ['save', 239, 908, { shape: 'rect', rot: 0, color: '#8dff5a', s: 12, text: 'GO', textSize: 20 }], ['iL', 55, 724, { color: '#ff9a3c', s: 8 }], ['iR', 423, 724, { color: '#ff9a3c', s: 8 }]);
  return o;
})();

/* the whirlpool: pulls in, drags the ball round (top goes left, right side goes up), and throws it out again. It never holds one for long. */
function whirl(b, dt, w, z) {
  const dx = b.x - z.x, dy = b.y - z.y, r = Math.hypot(dx, dy) || 1, ux = dx / r, uy = dy / r, T = w.t, k = z.power || 1;
  if (b.acT0 == null || T - b.acLast > .25) b.acT0 = T; b.acLast = T;
  const edge = Math.min(1, (z.r - r) / 22), vt = b.vx * uy - b.vy * ux, at = 7000 * k * clamp((1100 - vt) / 1100, -.3, 1) * edge, ar = (T - b.acT0 > .9 || (b.acFree || 0) > T ? 8000 : -20000 * k) * edge;
  b.vx += (uy * at + ux * ar) * dt; b.vy += (uy * ar - ux * at) * dt;
}

/* the Ghost Pepper drifts over the top of the stomach. Faster in every phase; a hit knocks it back a little. */
function haunt(m, dt, T) {
  if (!m.on) return; const p = m.phase || 1; m.k = (m.k || 0) + dt * [0, 1.15, 1.9, 2.7][p]; m.rise = Math.min(1, (m.rise || 0) + dt * 1.6);
  m.kvx = (m.kvx || 0) + (-(m.kx || 0) * 160 - (m.kvx || 0) * 9) * dt; m.kvy = (m.kvy || 0) + (-(m.ky || 0) * 160 - (m.kvy || 0) * 9) * dt; m.kx = clamp((m.kx || 0) + m.kvx * dt, -12, 12); m.ky = clamp((m.ky || 0) + m.kvy * dt, -12, 12);
  const k = m.k, a = p === 3 ? .75 * Math.sin(k) + .25 * Math.sin(k * 2.3 + 1) : Math.sin(k), tx = 346 + 55 * a, ty = 203 + (p === 1 ? 6 : p === 2 ? 18 : 22) * Math.sin(k * (p === 3 ? 1.7 : 2)), f = dt ? Math.min(1, dt * 9) : 1;
  m.gx = (m.gx || tx) + (tx - (m.gx || tx)) * f; m.gy = (m.gy || ty) + (ty - (m.gy || ty)) * f; m.x = m.gx + m.kx; m.y = m.gy + m.ky;
}

PP.table({
  id: 'l2', name: 'Down the Hatch', tagline: 'You swallowed it. Now survive it.',
  save: 9,
  arrive: { x: 168, y: 44, vx: 10, vy: 90, h: 72 },
  palette: { dmd: '#c8ff3a', accent: '#ff4f9a', bg: '#1c0714' },
  help: [
    'Tap the plunger to reach the side flipper. Hold it to go down the throat.',
    'Hit the four polyps to spell BURP, then shoot the red lips. You get burped back up to level 1.',
    'Feed the acid three times for SWARM. It needs a while to digest. Keep two balls alive.',
    'Knock down the three tablets to wake the BOSS. Hit the Ghost Pepper six times.',
    'Tickle the uvula and the acid rises: BLITZ. Everything counts double, and milk pays best.',
    'Beat the boss, survive a SWARM and finish the milk. Then the acid gives you HEARTBURN.',
  ],
  theme: {
    bg: '#12030d', floor: '#4a0c30', rail: '#b81f58', corner: '#7a1240', rubber: '#ff9cc4', post: '#ffcf5a', metal: '#dfe3ea', flipper: '#55d020', stem: '#2f7a1c', plunger: '#c8ff3a', apron: '#3a0a26',
    key: '#fff0f2', keyI: 1.9, keyDir: [-.45, 1, -.35], sky: '#ffb4d2', ground: '#3c0622', hemi: .5, gi: '#ff7ab4', giA: .36, exposure: .98, envI: .9, field: .36, trail: '#d8ff6a', dome: '#b89aa8', domeI: .62, envBg: '#3a0a24',
    env: [{ p: [-260, 900, 330], w: 620, d: 230, c: '#fff6f2', i: 9 }, { p: [420, 860, 260], w: 260, d: 180, c: '#ffd0e4', i: 5 }, { p: [-950, 420, -100], w: 180, d: 1100, c: '#ffb0d0', i: 3.4, side: 1 }, { p: [950, 380, -100], w: 150, d: 1100, c: '#ff9ac8', i: 2, side: -1 }, { p: [0, 240, -1000], w: 1100, d: 110, c: '#ffc0dc', i: 2.4 }], // nothing bright straight above and behind: flat parts would only show a white veil
  },

  build(t) {
    t.g = 920;
    t.shell(); t.lane({ gateY: 170 });
    const F = (id, o) => Object.assign({ id, rad: 6, h: 30, mat: 'flesh', look: 'gut' }, o);
    /* over the top: the ball runs between the outer wall and these two arcs. The gap between them is the throat. */
    t.arc(260, 260, 216, -42, -104, F('dome'));
    t.arc(260, 260, 216, 180, 231, F('hip'));
    t.gate('throat', 119, 40, 122, 88, { from: 0 });                                                            // balls from the left loop pass, plunged balls stop here and drop
    t.curve([[124, 92], [127, 120], [141, 158], [172, 198], [218, 226], [254, 277]], F('gulletL'));
    t.curve([[208, 50], [217, 78], [216, 106]], F('gulletR'));
    t.spin('uvula', 132, 126, 211, 106);
    /* left side: the loop lane, and a big fold of stomach */
    t.curve([[111, 484], [115, 440], [111, 392], [92, 334], [62, 288], [45, 262]], F('laneR'));
    t.curve([[-2, 340], [4, 400], [24, 462], [44, 512], [47, 552], [30, 592], [6, 624], [-4, 650]], F('fold'));
    t.roll('loop', 260 + 241 * Math.cos(200 * DEG), 260 + 241 * Math.sin(200 * DEG), { w: 38, angle: 20 });
    /* the milk slide */
    t.ramp('milk', { in: [120, 430, 173, 430], path: [[148, 430, 0], [145, 345, 18], [130, 278, 50], [96, 238, 68], [54, 244, 70], [26, 292, 66], [20, 400, 56], [22, 520, 45], [38, 640, 32], [58, 712, 22]], look: 'milk', color: '#ffffff', w: 46 });
    t.curve([[185, 482], [178, 440], [174, 380], [167, 310], [161, 250]], F('milkR'));
    /* the burp tube: from the third flipper, round the edge of the acid, and back up the throat */
    t.ramp('burp', { in: [203.1, 308.3, 248.9, 279.7], path: [[226, 294, 0], [196, 248, 12], [157, 212, 34], [120, 170, 56], [106, 112, 72], [114, 50, 78]], look: 'burp', color: '#ff9ad0', w: 50, exit: .3, made: .85 });
    t.wall([[161, 250], [199, 313]], F('burpL'));
    /* antacid tablets, and the four polyps behind them */
    TABS.forEach((q, i) => t.target('t' + i, q[0], q[1], q[2], q[3], { drop: true, color: '#fff3d6' }));
    for (const [id, x, y, r] of POLYPS) t.bump(id, x, y, r);
    /* right side: the big curve, the third flipper, the hip below it */
    t.curve([[480, 236], [477, 300], [480, 370], [479, 440]], F('belly', { rad: 5 }));
    t.arc(414, 440, 65, 0, 52, F('chute', { rad: 5, mat: 'dead' }));                                              // soft: catches a falling ball and rolls it onto the third flipper
    t.curve([[457.6, 507.5], [461, 549], [466, 595], [482, 629]], F('hipR', { rad: 5 }));
    t.lower();
    t.flip('X', { side: 'R', x: 451.6, y: 499.5, len: 68, r0: 10, r1: 6, rest: 38, up: -20 });                   // same button as the lower right flipper; its shot is the burp tube
    /* the acid, with a plughole in the middle */
    t.zone('acid', { x: POOL.x, y: POOL.y, r: POOL.r, force: whirl });
    t.hole('plug', POOL.x, POOL.y, { r: 24, color: '#eef2f6', cap: 3600, hold: .8, eject: { a: 128, v: 560, j: 20, ja: 2 } });
    t.mover('ghost', { x: 346, y: 203, r: 31, on: false, phase: 1, update: haunt });
    for (const [x, y, r] of [[6, 478, 20], [18, 534, 28], [6, 590, 20], [30, 30, 64], [490, 30, 64], [8, 100, 31], [512, 100, 31], [100, 0, 37], [420, 0, 37]]) t.post(x, y, r, { hidden: true }); // solid behind the skin

    for (const [id, x, y, o] of LAMPS) t.lamp(id, x, y, o);
  },

  rules(g) {
    const G = g.game, S = g.state, L = ['b', 'u', 'r', 'p'], TAB = ['t0', 't1', 't2'], SHOTS = ['loop', 'milk', 'burp', 'acid', 'tab'];
    /* what the player has done. It stays when a ball ends and when the ball is up in level 1. */
    const has = { b: 0, u: 0, r: 0, p: 0 }, done = { boss: false, swarm: false, milk: false };
    let burpLit = false, burps = 0, seeds = 0, chew = 0, milk = 0, tickle = 0, tickleNeed = 25, blitzes = 0, banks = 0, wins = 0, gaveExtra = false;
    /* what is going on right now */
    let mode = null, M = {}, loopN = 0, loopT = 0, skill = -1, skillT = 0, gulp = 0, tap = false, lanes = 0, tabsT = 0, polypT = 0, slow = 0, saving = false, told = false, live = 1;
    let cnt = {}; const add = (k, n = 1) => { cnt[k] = (cnt[k] || 0) + n; };
    const say = (text, sub, anim, ms = 1500, pri = 4, more) => g.dmd(Object.assign({ text, sub, anim, ms, pri }, more));
    const num = v => Math.round(v).toLocaleString('en-US'), down = () => TAB.filter(k => g.part('target:' + k).down).length, ready = () => done.boss && done.swarm && done.milk;
    S.mode = null; S.boss = null; S.has = has; S.done = done; S.burp = false;

    /* ---- the one next thing to do: [arrow, words on the dot display] ---- */
    function goal() {
      if (mode === 'boss') return ['tab', 'HIT THE GHOST ' + Math.ceil(M.t)];
      if (mode === 'blitz') return ['milk', 'DRINK THE MILK ' + Math.ceil(M.t)];
      if (mode === 'swarm') return M.sup ? ['acid', 'SUPER: SHOOT THE ACID'] : [null, M.hold > 0 ? 'KEEP 2 BALLS ALIVE ' + Math.ceil(M.hold) : 'HIT THE LIT ARROWS'];
      if (mode === 'heart') return [null, 'HIT EVERYTHING! ' + Math.ceil(M.t)];
      if (ready()) return ['acid', 'SHOOT THE ACID NOW'];
      if (burpLit && live <= 1) return ['burp', 'SHOOT THE BURP TUBE'];
      if (!done.boss) { const n = 3 - down(); return n ? ['tab', 'KNOCK DOWN ' + n + (n > 1 ? ' TABLETS' : ' TABLET')] : ['tab', 'THE GHOST IS STIRRING']; }
      if (!done.swarm && (chew <= 0 || done.milk)) return chew > 0 ? [null, 'DIGESTING ' + Math.ceil(chew)] : ['acid', 'FEED THE ACID ' + seeds + '/3'];
      return ['milk', 'DRINK THE MILK ' + milk + '/3'];
    }
    /* every light on the table comes from here, so none can be left hanging */
    function lights() {
      const [to] = goal();
      for (const k of SHOTS) {
        let m = 'off', c;
        if (mode === 'heart') { m = 'fast'; c = '#ff5a1e'; } else if (mode === 'swarm') { m = M.sup ? (k === 'acid' ? 'fast' : 'off') : M.lit[k] ? 'fast' : 'off'; c = '#ffb21e'; } else if (mode === 'boss') { m = k === 'tab' ? 'fast' : 'off'; c = '#ff3b2e'; } else if (mode === 'blitz') m = k === 'milk' ? 'fast' : 'dim';
        else m = k === to ? 'blink' : loopT > 0 && k !== 'tab' ? 'pulse' : (k === 'tab' && !done.boss) || (k === 'milk' && !done.milk) || (k === 'acid' && chew <= 0) ? 'dim' : 'off';
        g.lamp(k, m, c);
      }
      const tube = to === 'burp'; S.burp = tube; g.lamp('flip3', tube ? 'blink' : 'off');
      S.skill = skill; L.forEach((k, i) => g.lamp('l' + k, burpLit ? 'blink' : skill === i ? 'fast' : has[k] ? 'on' : 'off', skill === i ? '#c0b0a0' : ['#b04a72', '#8450c0', '#6f9414', '#b8621c'][i]));
      RING.forEach((_, i) => { let m = 'off', c = '#b8ff2a'; if (mode === 'boss') { const n = M.hp / M.max * 6; m = i < n - .01 ? (n - i < 1 ? 'pulse' : 'on') : 'off'; c = '#ff2e1e'; } else if (mode === 'blitz') m = i < Math.ceil(M.t / M.max * 6) ? 'on' : 'off'; else if (mode === 'swarm' || mode === 'heart') { m = 'pulse'; c = mode === 'heart' ? '#ff5a1e' : '#ffb21e'; } else m = i < Math.floor(tickle / tickleNeed * 6) ? 'on' : 'off'; g.lamp('r' + i, m, c); });
      const n3 = { boss: done.boss ? 3 : down(), swarm: done.swarm ? 3 : seeds, milk: done.milk ? 3 : milk }, all = ready();
      for (const k of ['boss', 'swarm', 'milk']) { g.lamp('g' + k, mode === 'heart' || all ? 'fast' : done[k] ? 'on' : mode === k ? 'blink' : 'off'); for (let i = 0; i < 3; i++) g.lamp('g' + k + i, i < n3[k] ? 'on' : 'off'); }
      g.lamp('heart', mode === 'heart' ? 'fast' : all ? 'blink' : 'off'); g.lamp('iL', lanes & 1 ? 'on' : 'off'); g.lamp('iR', lanes & 2 ? 'on' : 'off'); g.lamp('save', saving ? 'fast' : 'off');
    }
    const music = () => g.music(mode === 'boss' ? 'l2-boss' : mode === 'swarm' ? 'l2-swarm' : mode === 'heart' ? 'l2-mega' : mode === 'blitz' ? 'l1-blitz' : 'l2');
    const polypsUp = on => { polypT = 0; if (!on) for (const k of L) g.enable('bump:' + k, false); else for (const k of L) { const p = g.part('bump:' + k); if (!p.off) continue; if (g.world.balls.some(b => Math.hypot(b.x - p.x, b.y - p.y) < p.r + PP.R + 3)) polypT = .2; else g.enable('bump:' + k, true); } };

    /* ---- modes. Only one runs at a time. ---- */
    function begin(k, o) { mode = S.mode = k; M = o; loopN = 0; loopT = 0; music(); lights(); }
    /* stop whatever is running and put the table back. Safe to call at any time. */
    function stop() {
      if (mode === 'blitz' || mode === 'heart') g.mult = 1; if (mode === 'heart') g.heat(0);
      const z = g.part('zone:acid'); z.r = POOL.r; z.power = 1; const m = g.part('mover:ghost'); m.on = false; m.phase = 1; m.rise = 0; m.kx = m.ky = m.kvx = m.kvy = 0; S.boss = null; if (mode === 'boss') tabsT = 1.2;
      mode = S.mode = null; M = {}; polypsUp(true); music(); lights();
    }

    function blitz() {
      blitzes++; tickle = 0; tickleNeed = Math.min(60, tickleNeed + 10); begin('blitz', { t: 25, max: 25, v: 30000 + 10000 * Math.min(4, blitzes), n: 0 }); g.mult = 2; const z = g.part('zone:acid'); z.r = 100; z.power = 1.1;
      say('BLITZ!', 'THE ACID IS RISING', 'l2-acid', 2400, 7); g.sfx('modeStart'); g.sfx('boil'); g.lights('up', 1200, '#b8ff2a'); g.burst('bubbles', POOL.x, POOL.y, { n: 24, speed: 2, color: '#d6ff6a' }); g.shake(.7);
    }
    function boss() {
      const hp = Math.min(12, 6 + 2 * wins); begin('boss', { t: 45, max: hp, hp, phase: 1 }); S.boss = M; polypsUp(false); g.save(8); const m = g.part('mover:ghost'); m.phase = 1; m.rise = 0; m.k = -1.57; m.gx = m.gy = 0; m.on = true; m.update(m, 0, 0);
      say('BOSS!', 'THE GHOST PEPPER', 'l2-ghost', 2600, 7, { hp: 1, phase: 1 }); g.sfx('modeStart'); g.lights('strobe', 900, '#ff2e1e'); g.shake(1.1); g.burst('smoke', 346, 203, { n: 18, h: 20 });
    }
    function swarm() {
      seeds = 0; begin('swarm', { hold: 25, lit: { loop: 1, milk: 1, burp: 1 }, jack: 40000, n: 0, sup: false, won: false }); g.hold('plug', 2.4); g.serve(2, { wait: 1.2 }); g.save(14);
      say('SWARM!', '3 BALLS LOOSE', 'swarm', 2600, 7); g.sfx('modeStart'); g.lights('spin', 1800, '#ffb21e'); g.burst('seeds', POOL.x, POOL.y, { n: 30, speed: 1.4 }); g.shake(1);
    }
    function heartburn() {
      done.boss = done.swarm = done.milk = false; milk = 0; seeds = 0; begin('heart', { t: 40, v: 0, n: 0 }); g.mult = 2; g.hold('plug', 3); g.serve(2, { wait: 1.6 }); g.save(38); g.heat(1); const z = g.part('zone:acid'); z.r = 100; z.power = 1.1;
      say('HEARTBURN', 'EVERYTHING IS LIT', 'l2-heartburn', 3000, 8); g.sfx('fanfare'); g.lights('strobe', 2600, '#ff5a1e'); g.shake(1.5); g.burst('fire', POOL.x, POOL.y, { n: 40, speed: 2 });
    }
    function goalDone(k) { done[k] = true; if (ready()) { g.after(1.8, () => { if (!mode) { say('HEARTBURN READY', 'SHOOT THE ACID', 'arrow', 2200, 6); g.sfx('hatchOpen'); } }); } lights(); }

    /* ---- shots: loop, milk, burp, acid. Chain them for a LOOP. ---- */
    function shot(k, base, e, label) {
      add(k); loopN = loopT > 0 ? Math.min(9, loopN + 1) : 1; loopT = 6; const x = Math.min(6, loopN); let v = base * x;
      if (mode === 'swarm' && !M.sup && M.lit[k]) { v = M.jack; M.jack += 5000; M.n++; delete M.lit[k]; g.score(v, { x: e.x, y: e.y, big: true }); say('JACKPOT', num(v), 'jackpot', 2000, 6); g.sfx('jackpot'); g.lights('out', 800, '#ffb21e'); g.shake(.8); g.burst('seeds', e.x, e.y, { n: 24 }); if (!Object.keys(M.lit).length) { M.sup = true; g.after(1.6, () => { if (mode === 'swarm' && M.sup) say('SUPER LIT', 'SHOOT THE ACID', 'arrow', 1800, 6); }); } lights(); return; }
      if (mode === 'heart') { v = 40000 + 5000 * Math.min(12, M.n); M.n++; M.v += v * g.mult; g.score(v, { x: e.x, y: e.y, big: true }); g.sfx('jackpot'); g.lights('random', 500, '#ff7a1e'); g.burst('fire', e.x, e.y, { n: 16 }); say('SIZZLE ' + M.n, null, 'l2-heartburn', 900, 5); return; }
      g.score(v, { x: e.x, y: e.y, label: x > 1 ? 'LOOP X' + x : label, big: x > 1 }); if (x > 1) { say('LOOP X' + x, num(v), 'loop', 1100, 4); g.sfx('award'); } lights();
    }

    g.on('roll:loop', e => { if (!e.up) return; shot('loop', 3000, e); });
    g.on('ramp:milk', e => {
      const b = mode === 'blitz'; if (b) { const v = Math.round(M.v / 1000) * 1000; g.score(v, { x: e.x, y: e.y, big: true }); M.n++; M.v = 40000 + 15000 * Math.min(5, M.n) + 10000 * Math.min(4, blitzes); say(num(v * g.mult), 'COLD MILK', 'milk', 1800, 6); g.sfx('jackpot'); g.lights('down', 900, '#ffffff'); g.burst('splash', 60, 260, { n: 20, color: '#ffffff', h: 60 }); }
      shot('milk', 4000, e); if (done.milk || mode === 'heart') { if (!b && !mode) say('MILK', 'COOL AND CREAMY', 'milk', 1100, 3); return; }
      milk++; if (milk < 3) { if (!b) say('MILK ' + milk + ' OF 3', 'COOL IT DOWN', 'milk', 1500, 4); lights(); } else { g.score(25000, { x: e.x, y: e.y, big: true }); say('AHHHH', 'MILK FINISHED', 'milk', 2200, 6); g.sfx('fanfare'); g.lights('down', 1200, '#ffffff'); goalDone('milk'); }
    });
    g.on('ramp:burp', e => {
      if (tap && skillT > 0) { tap = false; g.score(20000, { x: e.x, y: e.y, big: true, label: 'BACK TALK' }); say('BACK TALK', 'SKILL SHOT 20,000', 'super', 2100, 5); g.sfx('award'); }
      if (burpLit && !mode && g.balls() <= 1) { burps++; const v = 25000 + 15000 * Math.min(5, burps - 1); burpLit = false; for (const k of L) has[k] = 0; g.score(v, { x: 160, y: 120, big: true }); g.sfx('burp'); g.shake(1.5); g.lights('up', 1400, '#c8ff3a'); g.burst('bubbles', 150, 60, { n: 40, speed: 2.4, h: 60, color: '#d6ff6a' }); add('burps');
        if (g.canTravel('l1')) { say('BUUURP', num(v), 'burp', 2200, 8); g.travel('l1'); return; }
        g.score(25000, { x: 160, y: 80, big: true, label: 'WHAT A BURP' }); say('BUUURP', 'SWALLOWED IT BACK', 'burp', 2600, 7); shot('burp', 5000, e); return; }
      shot('burp', 5000, e, 'HIC!'); g.sfx('l2/hic'); if (mode) return; const k = L.find(q => !has[q]); if (k && !burpLit) { say('HIC!', 'FREE LETTER', 'burp', 1200, 4); letter(k); }
    });
    g.on('hole:plug', e => {
      skill = -1; skillT = 0; add('acid');
      if (mode === 'swarm' && M.sup) { const v = 90000 + 5000 * M.n; M.sup = false; M.won = true; M.lit = { loop: 1, milk: 1, burp: 1 }; g.score(v, { x: e.x, y: e.y, big: true }); say('SUPER', num(v), 'super', 2400, 7); g.sfx('super'); g.lights('strobe', 1400, '#ffb21e'); g.shake(1.2); g.burst('fire', e.x, e.y, { n: 30 }); lights(); return; }
      if (mode) { g.score(mode === 'heart' ? 10000 : 1000, e); return; }
      if (ready()) { heartburn(); return; }
      shot('acid', 1500, e); if (chew > 0) { g.hold('plug', .45); if (!told) { told = true; say('STILL CHEWING', null, 'l2-acid', 900, 3); } return; }
      seeds++; if (seeds >= 3) { swarm(); return; } chew = 20; told = false;
      say('SEED ' + seeds + ' OF 3', seeds === 2 ? 'ONE MORE = SWARM' : 'DIGESTING', 'l2-seed', 1500, 4, { n: seeds, of: 3 }); g.burst('seeds', e.x, e.y, { n: 8 }); lights();
    });
    /* the acid spits the ball to the flipper that has the next shot */
    g.on('hole:plug:out', e => { const b = e.ball, to = goal()[0], k = to === 'burp' ? [-27, 660] : to === 'milk' ? [105, 600] : to === 'tab' || to === 'acid' || g.rnd() < .5 ? [128, 560] : [105, 600], a = (k[0] + (g.rnd() - .5) * 3) * DEG, v = k[1] + (g.rnd() - .5) * 40; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.acFree = g.world.t + .7; b.vh = 700; g.burst('splash', e.x, e.y, { n: 14, color: '#b8ff2a' }); });

    /* polyps: spell BURP */
    function letter(k) { if (has[k] || burpLit) return; has[k] = 1; if (L.every(q => has[q])) { burpLit = true; say('BURP!', 'THE TUBE IS OPEN', 'l2-letters', 2200, 6, { got: 15, lit: true }); g.sfx('hatchOpen'); g.score(5000); g.lights('up', 1000, '#ff5ab0'); } lights(); }
    POLYPS.forEach(([k, , , , name, does], i) => g.on('bump:' + k, e => {
      add('polyp'); g.score(mode === 'heart' ? 2500 : 300, e);
      if (skillT > 0 && skill >= 0) { const hit = skill === i; skill = -1; if (hit) { g.score(7500, { x: e.x, y: e.y, big: true, label: 'SKILL SHOT' }); say('SKILL SHOT', '7,500', 'super', 2000, 5); g.sfx('award'); has[k] = 0; } lights(); } gulp = 0;
      if (!has[k] && !burpLit && !mode) { letter(k); if (!burpLit) say(name, does, 'l2-letters', 1200, 4, { got: L.reduce((a, q, j) => a | (has[q] ? 1 << j : 0), 0), now: i }); }
    }));
    /* skill shots. A soft plunge just makes it over the top and slips past the uvula without banging the back of the throat. A tap drops the ball on the side flipper: burp it straight away. */
    g.on('hit', e => { if (gulp && e.part === g.part('gate:throat')) gulp = Math.max(gulp, e.v); });
    g.on('plunge', e => { tap = e.p < .17; });
    /* the uvula: tickle it until the acid comes up */
    g.on('spin:uvula', e => { g.score(150); add('tickle'); if (gulp && skillT > 0) { const soft = gulp < 420; gulp = 0; if (soft) { g.score(10000, { x: e.x, y: e.y, big: true, label: 'SOFT SWALLOW' }); say('SOFT SWALLOW', 'SKILL SHOT 10,000', 'super', 2100, 5); g.sfx('award'); g.lights('down', 700, '#c8ff3a'); } } if (mode) return; tickle++; if (tickle >= tickleNeed) { if (!ready()) blitz(); } else if (tickle % 5 === 0) { lights(); if (tickle >= tickleNeed - 10) say('GAG REFLEX', (tickleNeed - tickle) + ' MORE', 'l2-acid', 900, 3); } });
    /* tablets: they only drop when hit from the front */
    TAB.forEach((k, i) => g.on('target:' + k, e => {
      const p = e.part, b = e.ball; gulp = 0; if ((b.x - p.x1) * .425 - (b.y - p.y1) * .905 > 0) { p.down = false; p.cols[0].on = true; g.score(100); return; }
      add('tablet'); g.score(mode === 'heart' ? 10000 : 750, e); if (down() < 3) { if (!mode && !done.boss) { const n = 3 - down(); say(n === 2 ? 'SHHH' : 'HE IS STIRRING', n + (n > 1 ? ' TABLETS LEFT' : ' TABLET LEFT'), 'l2-ghost', 1200, 3, { nap: n }); } lights(); return; }
      g.score(5000, { x: 362, y: 300, big: true }); if (!mode && !ready() && (!done.boss || ++banks % 2 === 0)) boss(); else { tabsT = 1.5; if (!mode) say('TABLETS', '5,000', null, 1000, 3); }
    }));
    /* the Ghost Pepper */
    g.on('mover:ghost', e => {
      if (mode !== 'boss') return; const m = e.part; m.kvx = -e.nx * 260; m.kvy = -e.ny * 260; M.hp--; M.hitT = g.world.t; const ph = M.hp > M.max * .67 ? 1 : M.hp > M.max * .34 ? 2 : 3;
      g.score(5000 * M.phase, { x: e.x, y: e.y - 20, big: true }); g.flash(e.x, e.y, '#ff6a3a', 160, 260); g.burst('seeds', e.x, e.y, { n: 16, speed: 1.3, h: 30 }); g.shake(.8);
      if (M.hp <= 0) { const v = 75000 + 15000 * Math.min(5, wins) + Math.ceil(M.t) * 1000; wins++; g.score(v, { x: 346, y: 170, big: true }); g.burst('smoke', e.x, e.y, { n: 24, h: 30 }); g.burst('fire', e.x, e.y, { n: 30, speed: 2, h: 30 }); g.burst('stars', e.x, e.y, { n: 30, speed: 1.5, h: 30 }); g.lights('strobe', 1800, '#ffd23c'); g.shake(1.5); stop(); say('GHOST TOASTED', num(v), 'l2-ghost', 3000, 7, { hp: 0, phase: 4 }); g.sfx('fanfare'); if (!gaveExtra) { gaveExtra = true; g.extraBall(); } goalDone('boss'); return; }
      if (ph > M.phase) { M.phase = m.phase = ph; M.t = Math.min(45, M.t + 10); say(ph === 2 ? 'HE IS MAD' : 'HE IS FURIOUS', '+10 SECONDS', 'l2-ghost', 1500, 6, { hp: M.hp / M.max, phase: ph, hit: true }); g.sfx('boil'); g.lights('random', 700, '#ff2e1e'); } else say('OUCH!', M.hp + ' TO GO', 'l2-ghost', 1100, 5, { hp: M.hp / M.max, phase: M.phase, hit: true });
      lights();
    });
    g.on(['sling:L', 'sling:R'], () => g.score(60));
    [['inL', 1], ['inR', 2]].forEach(([k, bit]) => g.on('roll:' + k, () => { g.score(500); lanes |= bit; if (lanes === 3) { lanes = 0; if (g.bonusX < 4) { g.bonusX++; say('BONUS X' + g.bonusX, null, null, 1000, 3); g.sfx('award'); } } lights(); }));
    g.on(['roll:outL', 'roll:outR'], () => { g.score(2500); });
    g.on('flip:L', () => { if (skill >= 0) { skill = (skill + 3) % 4; lights(); } }); g.on('flip:R', () => { if (skill >= 0) { skill = (skill + 1) % 4; lights(); } });

    /* put everything in its place for a new ball, or for one that just arrived */
    function reset() { stop(); loopN = loopT = 0; lanes = 0; tabsT = polypT = 0; skill = -1; skillT = 0; gulp = 0; tap = false; cnt = {}; g.raise(TAB); for (const k of L) g.enable('bump:' + k, true); saving = false; live = 1; lights(); }
    return {
      enter(from) { reset(); music(); if (from) { say('DOWN THE HATCH', 'GULP', 'travel', 1800, 6); g.sfx('gulp'); g.score(5000, { x: 168, y: 120, big: true }); g.burst('bubbles', 170, 110, { n: 20, h: 40 }); } },
      leave() { stop(); g.heat(0); },
      ballStart() { reset(); const open = L.map((k, i) => i).filter(i => !has[L[i]]); skill = open.length ? open[Math.floor(g.rnd() * open.length)] : 0; skillT = 60; gulp = 1; tap = false; lights(); },
      ballEnd() {
        const o = []; const row = (k, name, v) => { if (cnt[k]) o.push([name + ' x' + cnt[k], cnt[k] * v]); }; row('polyp', 'POLYPS', 60); row('acid', 'ACID', 250); row('milk', 'MILK', 750); row('loop', 'LOOPS', 750); row('tablet', 'TABLETS', 150); row('burps', 'BURPS', 5000); if (mode) stop(); return o;
      },
      tick(dt) {
        if (loopT > 0 && (loopT -= dt) <= 0) { loopN = 0; lights(); } if (chew > 0 && !mode && (chew -= dt) <= 0) { lights(); if (g.balls() === 1) say('HUNGRY AGAIN', 'FEED THE ACID', 'l2-acid', 1000, 3); }
        if (tabsT > 0 && (tabsT -= dt) <= 0) { g.raise(TAB); lights(); } if (polypT > 0 && (polypT -= dt) <= 0 && mode !== 'boss') polypsUp(true);
        if (skillT > 0 && !G.fresh && (skillT = Math.min(skillT, 9) - dt) <= 0) { skill = -1; gulp = 0; tap = false; lights(); }
        if ((slow += dt) < .05) return; const q = slow; slow = 0; const sv = G.saveT > G.t, nb = g.balls(); if (sv !== saving || nb !== live) { saving = sv; live = nb; lights(); }
        if (!mode) return;
        if (mode === 'swarm') { if (M.hold > 0 && (M.hold -= q) <= 0) { M.won = true; g.score(20000, { x: 240, y: 500, big: true, label: 'SURVIVED' }); say('SURVIVED!', 'SWARM TAMED', 'swarm', 1600, 6); g.sfx('award'); } if (g.balls() <= 1 && !G.serveQ.length) { const won = M.won; stop(); if (won) { if (!done.swarm) goalDone('swarm'); } else say('SWARM OVER', 'FEED IT AGAIN', null, 1400, 4); g.sfx('modeEnd'); } return; }
        const was = Math.ceil(M.t); M.t -= q; const now = Math.ceil(M.t); if (now !== was) { if (now <= 5 && now > 0) g.sfx('hurry'); lights(); }
        if (mode === 'blitz') M.v = Math.max(15000, M.v - q * 1500);
        if (M.t > 0) return;
        if (mode === 'boss') { stop(); say('HE GOT AWAY', 'TRY THE TABLETS', 'l2-ghost', 2000, 6, { hp: 1, phase: 5 }); g.sfx('fail'); } else if (mode === 'blitz') { const n = M.n; stop(); say('ACID IS DOWN', n ? n + ' COLD MILKS' : 'NEXT TIME: MILK', 'l2-acid', 1600, 5, { ebb: true }); g.sfx('modeEnd'); } else if (mode === 'heart') { const v = M.v; stop(); say('HEARTBURN', num(v), 'super', 3400, 7); g.sfx('fanfare'); g.lights('down', 1600, '#ffffff'); g.save(6); }
      },
      status() { return goal()[1]; },
    };
  },

  paint(c, W, H) { lining(c, W, H); stuff(c); title(c); marks(c); },
  before(k) { k.skip('gut', 'rail', 'milk', 'burp', 'prop:corners', 'spin:uvula', 'bump', 'target', 'mover:ghost'); }, // parts this level draws itself (the kit builds the rest first)
  sling(c, side, P, m) { snack(c, side, P, m); },
  apron(c, W, y) { bib(c, W, y); },
  dress(k) { dress(k); },
  /* splashes that belong to what was hit */
  onPart(v, e) {
    const b = (what, n, color, o) => v.burst(Object.assign({ what, x: e.x, y: e.y, n, color }, o));
    if (e.ev === 'zone:acid:in') b('splash', 7, '#c8ff3a', { speed: .7, h: 4 }); else if (e.ev === 'hole:plug') { b('splash', 18, '#c8ff3a', { h: 4 }); b('bubbles', 12, '#e4ff9a'); } else if (e.kind === 'bump') b('bubbles', 5, '#ffd0e4', { h: 40 }); else if (e.ev === 'ramp:milk:in') b('splash', 8, '#ffffff', { h: 8, speed: .7 }); else if (e.kind === 'target') b('bubbles', 9, '#ffffff', { h: 26 }); else if (e.ev === 'ramp:burp:in') b('bubbles', 8, '#ffb0d0', { h: 20 }); else if (e.ev === 'ramp:burp:fail') b('splash', 8, '#ff8fb8', { h: 14 });
  },
});

/* ================================================================== *
 *  THE PAINTING
 * ================================================================== */
const mix = (a, b, k) => a + (b - a) * k, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* smooth noise, -1..1 */
const PERM = (() => { const r = PP.rng(4242), p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } const o = new Uint8Array(512); for (let i = 0; i < 512; i++) o[i] = p[i & 255]; return o; })();
const GR = [[1, 0], [.707, .707], [0, 1], [-.707, .707], [-1, 0], [-.707, -.707], [0, -1], [.707, -.707]], GX = Float32Array.from(GR, g => g[0]), GY = Float32Array.from(GR, g => g[1]);
function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = PERM[X & 255] + Y, b = PERM[X + 1 & 255] + Y, h0 = PERM[a & 255] & 7, h1 = PERM[b & 255] & 7, h2 = PERM[a + 1 & 255] & 7, h3 = PERM[b + 1 & 255] & 7, s = u * u * u * (u * (u * 6 - 15) + 10), t = v * v * v * (v * (v * 6 - 15) + 10);
  const p = GX[h0] * u + GY[h0] * v, q = GX[h1] * (u - 1) + GY[h1] * v, r = GX[h2] * u + GY[h2] * (v - 1), w = GX[h3] * (u - 1) + GY[h3] * (v - 1); return 1.42 * mix(mix(p, q, s), mix(r, w, s), t);
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

let HMAP = null; // the height map, kept so the real lights can use it too
/* where the ball needs a calm floor: 0 = busy folds, 1 = nearly smooth */
function calm(x, y) {
  const q = (cx, cy, rx, ry) => { const a = (x - cx) / rx, b = (y - cy) / ry; return Math.exp(-(a * a + b * b)); };
  return Math.min(1, q(240, 650, 190, 110) + q(240, 800, 170, 130) + q(400, 430, 90, 150) * .9 + q(250, 230, 80, 90) * .9 + q(345, 200, 120, 120) * .7 + q(80, 470, 60, 130) * .9 + q(18, 200, 30, 170) + q(260, 22, 260, 26) + q(502, 600, 20, 600) + q(30, 760, 50, 120) * .8 + q(448, 760, 50, 120) * .8);
}
/* the stomach wall: a height map of thick wet folds that run down from the throat and get sucked into the acid, lit from the top left and by the acid itself */
function lining(c, W, H) {
  const w = Math.round(W), h = Math.round(H), N = w * h, Z = new Float32Array(N), px = POOL.x, py = POOL.y, soft = (v, e) => Math.sqrt(v * v + e * e) - e;
  const Q = 10, gw = Math.ceil(w / Q) + 2, K = new Float32Array(gw * (Math.ceil(h / Q) + 2)); for (let i = 0; i < K.length; i++) K[i] = calm(i % gw * Q, Math.floor(i / gw) * Q); // the calm map changes slowly, so a coarse grid will do
  const quiet = (x, y) => { const i = Math.floor(x / Q), j = Math.floor(y / Q), u = x / Q - i, v = y / Q - j, o = j * gw + i; return mix(mix(K[o], K[o + 1], u), mix(K[o + gw], K[o + gw + 1], u), v); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - px, dy = y - py, r = Math.sqrt(dx * dx + dy * dy), tw = 3.4 * Math.exp(-r / 105), ca = Math.cos(tw), sa = Math.sin(tw), ux = dx * ca - dy * sa, uy = dx * sa + dy * ca;
    const wx = ux + 34 * noise(ux / 150 + 3, uy / 190), wy = uy + 40 * noise(ux / 170, uy / 160 + 9);
    const a = soft(noise(wx / 62, wy / 230), .035), b = soft(noise(wx / 82 + 31, wy / 170 + 17), .035), e = .12, d = (a + b - Math.sqrt((a - b) * (a - b) + e * e)) * .5 + e * .5; // smooth minimum: soft creases
    const fold = 1 - Math.exp(-d * 6.5), k = 1 - .72 * quiet(x, y);
    Z[y * w + x] = (fold * 17 + noise(wx / 24, wy / 40) * .8) * k + noise(x / 190 + 5, y / 220 + 2) * 9;
  }
  const im = new ImageData(w, h), D = im.data, ramp = [[0, '#2a0319'], [.28, '#6a0f3c'], [.55, '#b3245f'], [.8, '#e8447f'], [1, '#ff7fb0']].map(q => [q[0], ...hex(q[1])]);
  const lut = new Float32Array(256 * 3); for (let i = 0; i < 256; i++) { const v = i / 255; let j = 0; while (j < ramp.length - 2 && v > ramp[j + 1][0]) j++; const p = ramp[j], q = ramp[j + 1], t = sat((v - p[0]) / (q[0] - p[0])); for (let n = 0; n < 3; n++) lut[i * 3 + n] = mix(p[n + 1], q[n + 1], t); }
  const L = [-.5, -.62, .6], hl = Math.hypot(L[0], L[1] + .3, L[2] + 1), hx = L[0] / hl, hy = (L[1] + .3) / hl, hz = (L[2] + 1) / hl;
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - 1) * w, y1 = Math.min(h - 1, y + 1) * w; for (let x = 0; x < w; x++) {
    const i = y * w + x, x0 = Math.max(0, x - 1), x1 = Math.min(w - 1, x + 1), gx = (Z[y * w + x1] - Z[y * w + x0]) * .5, gy = (Z[y1 + x] - Z[y0 + x]) * .5, nl = 1 / Math.sqrt(gx * gx + gy * gy + 1), nx = -gx * nl, ny = -gy * nl, nz = nl;
    const dx = px - x, dy = py - y, r = Math.sqrt(dx * dx + dy * dy) + 1, room = .62 + .5 * Math.exp(-(r * r) / 90000), df = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), sp = Math.max(0, nx * hx + ny * hy + nz * hz), rim = Math.max(0, nx * .8 + ny * .35 + nz * -.1);
    const v = sat((.13 + df * .78 + (Z[i] - 8) * .014) * room), j = (v * 255 | 0) * 3, wet = Math.pow(sp, 70) * 120 * room + Math.pow(sp, 9) * 10, gl = Math.max(0, (nx * dx + ny * dy) / r * .9 + nz * .3) * 1.7 / (1 + (r / 82) * (r / 82)), dim = 1 - Math.min(.55, gl * .55);
    const warm = sat(.5 + (x / w - y / h) * .5 + .5 * noise(x / 160 + 40, y / 160)), o = i * 4; let R = lut[j] * dim * (1 + warm * .07) + wet + rim * 22 + gl * 74, G = lut[j + 1] * dim * (.86 + warm * .5) + wet * .72 + rim * 6 + gl * 178, B = lut[j + 2] * dim * (1.12 - warm * .3) + wet * .86 + rim * 46 + gl * 4;
    /* the acid fills the pool and creeps out along the creases between the folds */
    const q = (POOL.r + 5 - r) / 10 + (7.5 - Z[i]) * .13; if (q > 0 && r < 175) { const deep = sat((POOL.r - r) / 58), foam = Math.exp(-Math.pow((q - .16) / .16, 2)), a = step(0, .12, q), ed = sat(q * 1.6), rr = mix(178, 34, deep), gg = mix(232, 92, deep), bb = mix(22, 6, deep), up = Math.pow(Math.max(0, .5 + .5 * Math.sin(r * .34 - Math.atan2(dy, dx) * 3 + noise(x / 14, y / 14) * 2)), 3) * 34 * (1 - deep * .5); R = mix(R, mix(120, rr, ed) + foam * 95 + up, a); G = mix(G, mix(176, gg, ed) + foam * 70 + up * 1.2, a); B = mix(B, bb + foam * 110, a); }
    D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = 255;
  } }
  HMAP = { w, h, Z };
  const q = document.createElement('canvas'); q.width = w; q.height = h; q.getContext('2d').putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(q, 0, 0, W, H);
}
/* distance to the edge of a shape, in pixels (exact, two passes) */
function inside(A, w, h) {
  const INF = 1e9, D = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  const pass = (len, get, put) => { for (let i = 0; i < len; i++) f[i] = get(i); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; } for (let i = 0; i < len; i++) put(i, d[i]); };
  for (let i = 0; i < w * h; i++) { const a = A[i] / 255; D[i] = a >= 1 ? INF : a <= 0 ? 0 : a * a; }
  for (let x = 0; x < w; x++) pass(h, i => D[i * w + x], (i, q) => { D[i * w + x] = q; }); for (let y = 0; y < h; y++) pass(w, i => D[y * w + i], (i, q) => { D[y * w + i] = q; });
  for (let i = 0; i < w * h; i++) D[i] = Math.sqrt(D[i]); return D;
}
/* paints flat shapes as if they were soft solid things: each part is blown up like a balloon and lit from the top left.
   at: {x, y, w, h, rot, s}. parts: [{draw(ctx), r: how round the edge is in mm, up: how much it bulges, gloss}] drawn one over the other */
function puff(c, at, parts, o = {}) {
  o = Object.assign({ line: 1.7, ink: '#2a0319', drop: 5 }, o); const S = 2, w = Math.ceil(at.w * S), h = Math.ceil(at.h * S), all = mkc(w, h), X = all.getContext('2d'), sc = at.s || 1, rot = (at.rot || 0) * DEG;
  for (const p of parts) {
    const k = mkc(w, h), x = k.getContext('2d', { willReadFrequently: true }); x.scale(S, S); x.translate(at.w / 2, at.h / 2); x.rotate(rot); x.scale(sc, sc); p.draw(x); const im = x.getImageData(0, 0, w, h), D = im.data, A = new Uint8ClampedArray(w * h); for (let i = 0; i < w * h; i++) A[i] = D[i * 4 + 3];
    const E = inside(A, w, h), R = (p.r || 8) * S * sc, Z = new Float32Array(w * h), up = (p.up || 1) * R * .62; for (let i = 0; i < w * h; i++) { const q = Math.min(1, E[i] / R); Z[i] = Math.sqrt(1 - (1 - q) * (1 - q)) * up; }
    // soften the ridge lines a little
    for (let n = 0; n < 2; n++) for (let y = 1; y < h - 1; y++) for (let q = 1; q < w - 1; q++) { const i = y * w + q; if (A[i]) Z[i] = (Z[i] * 2 + Z[i - 1] + Z[i + 1] + Z[i - w] + Z[i + w]) / 6; }
    const g = p.gloss == null ? 1 : p.gloss, lx = -.5, ly = -.62, lz = .6, hl = Math.hypot(lx, ly + .3, lz + 1), hx = lx / hl, hy = (ly + .3) / hl, hz = (lz + 1) / hl;
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = y * w + q; if (!A[i]) continue; const gx = (Z[y * w + Math.min(w - 1, q + 1)] - Z[y * w + Math.max(0, q - 1)]) * .5, gy = (Z[Math.min(h - 1, y + 1) * w + q] - Z[Math.max(0, y - 1) * w + q]) * .5, l = 1 / Math.sqrt(gx * gx + gy * gy + 1), nx = -gx * l, ny = -gy * l, df = nx * lx + ny * ly + l * lz, sp = Math.max(0, nx * hx + ny * hy + l * hz), v = .5 + .82 * Math.max(0, df) + .16 * Math.min(0, df), wet = (Math.pow(sp, 60) * 170 + Math.pow(sp, 12) * 16) * g, back = Math.max(0, nx * .7 + ny * .5) * 26, j = i * 4; D[j] = D[j] * v + wet + back * .9; D[j + 1] = D[j + 1] * v + wet * .96 + back * .5; D[j + 2] = D[j + 2] * (v * .94 + .06) + wet * .9 + back; }
    x.putImageData(im, 0, 0); X.drawImage(k, 0, 0);
  }
  c.save(); c.translate(at.x - at.w / 2, at.y - at.h / 2);
  const flat = mkc(w, h), f = flat.getContext('2d'); f.drawImage(all, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = o.ink; f.fillRect(0, 0, w, h);
  if (o.drop) { const z = c.getTransform ? c.getTransform().a : 2; c.save(); c.shadowColor = 'rgba(24,0,14,.75)'; c.shadowBlur = 5.5 * z; c.shadowOffsetX = o.drop * .8 * z; c.shadowOffsetY = o.drop * z; c.drawImage(flat, 0, 0, at.w, at.h); c.restore(); }
  if (o.line) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.drawImage(flat, Math.cos(a) * o.line, Math.sin(a) * o.line, at.w, at.h); }
  c.drawImage(all, 0, 0, at.w, at.h); c.restore();
}
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const blob = (x, color, f) => { x.fillStyle = color; x.beginPath(); f(x); x.fill(); };
const oval = (x, color, cx, cy, rx, ry, a = 0) => blob(x, color, q => q.ellipse(cx, cy, rx, ry, a, 0, TAU));

/* things the owner has swallowed */
function stuff(c) {
  /* rubber duck */
  puff(c, { x: 411, y: 430, w: 132, h: 122, rot: -10, s: 1.06 }, [
    { r: 22, draw: x => blob(x, '#ffd21f', q => { q.moveTo(-34, 6); q.bezierCurveTo(-36, 40, 0, 46, 14, 44); q.bezierCurveTo(40, 42, 52, 18, 50, -12); q.bezierCurveTo(40, -2, 26, 0, 8, -4); q.bezierCurveTo(-10, -8, -30, -10, -34, 6); }) },
    { r: 10, up: .9, draw: x => blob(x, '#ff7a12', q => { q.moveTo(-34, -24); q.bezierCurveTo(-48, -28, -58, -20, -57, -14); q.bezierCurveTo(-56, -7, -44, -4, -30, -8); q.closePath(); }) },
    { r: 22, draw: x => oval(x, '#ffd82e', -16, -22, 24, 23) },
    { r: 9, up: .8, draw: x => blob(x, '#ffc400', q => { q.moveTo(0, 14); q.bezierCurveTo(8, 2, 28, 0, 40, 8); q.bezierCurveTo(36, 26, 14, 34, 2, 26); q.bezierCurveTo(-4, 22, -4, 18, 0, 14); }) },
    { r: 5, up: .7, draw: x => oval(x, '#ffffff', -23, -27, 6.6, 7.6) }, { r: 3, gloss: 2, draw: x => oval(x, '#1a0a12', -25, -26, 3.7, 4.6) },
  ]);
  /* boot, with a bite out of it */
  puff(c, { x: 412, y: 630, w: 126, h: 126, rot: 9, s: .98 }, [
    { r: 6, draw: x => blob(x, '#3a2016', q => { q.moveTo(-52, 34); q.lineTo(-10, 34); q.lineTo(-6, 40); q.lineTo(28, 40); q.quadraticCurveTo(32, 50, 26, 51); q.lineTo(-2, 51); q.lineTo(-8, 45); q.lineTo(-48, 45); q.quadraticCurveTo(-56, 42, -52, 34); }) },
    { r: 17, draw: x => { blob(x, '#b9652a', q => { q.moveTo(-14, -46); q.lineTo(27, -46); q.bezierCurveTo(25, -20, 30, 14, 28, 40); q.lineTo(-6, 40); q.lineTo(-12, 35); q.lineTo(-50, 35); q.bezierCurveTo(-56, 16, -44, 6, -28, 4); q.bezierCurveTo(-12, 2, -10, -18, -14, -46); }); x.globalCompositeOperation = 'destination-out'; oval(x, '#000', 31, -44, 12, 11); oval(x, '#000', 18, -53, 11, 10); } },
    { r: 7, up: .8, draw: x => blob(x, '#8a4518', q => { q.moveTo(-50, 35); q.bezierCurveTo(-55, 20, -46, 9, -33, 7); q.bezierCurveTo(-24, 14, -22, 26, -24, 35); q.closePath(); }) },
    { r: 3, up: 1.1, draw: x => { x.strokeStyle = '#ffe9b8'; x.lineWidth = 4.6; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-15 + i * 1.5, -30 + i * 11); x.lineTo(5 + i * .6, -34 + i * 11); x.stroke(); } } },
  ]);
  /* tiny taco */
  puff(c, { x: 92, y: 634, w: 116, h: 92, rot: -16, s: 1.04 }, [
    { r: 12, draw: x => blob(x, '#c98316', q => { q.moveTo(-42, -10); q.bezierCurveTo(-40, -34, 38, -36, 42, -10); q.closePath(); }) },
    { r: 7, draw: x => { for (let i = 0; i < 9; i++) oval(x, i % 2 ? '#6fd01e' : '#4fae12', -36 + i * 9, -14 - Math.sin(i / 8 * Math.PI) * 10, 8, 8); } },
    { r: 5, draw: x => { for (const [a, b] of [[-24, -20], [2, -27], [24, -19]]) oval(x, '#ff3a22', a, b, 7, 6); } }, { r: 3, draw: x => { x.strokeStyle = '#ffe04a'; x.lineWidth = 4; x.lineCap = 'round'; for (const [a, b, d, e] of [[-12, -18, -8, -28], [12, -20, 16, -29], [-32, -10, -30, -20], [33, -10, 34, -20]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); } } },
    { r: 14, draw: x => { blob(x, '#ffb92e', q => { q.moveTo(-44, -10); q.bezierCurveTo(-20, -2, 20, -2, 44, -10); q.bezierCurveTo(44, 36, -44, 36, -44, -10); }); x.globalCompositeOperation = 'source-atop'; for (const [a, b, r] of [[-22, 6, 4], [4, 14, 5], [24, 4, 3.6], [-6, 2, 3], [14, 20, 3.4], [-28, 14, 3]]) oval(x, 'rgba(190,100,10,.55)', a, b, r, r * .8); } },
  ]);
  /* lost sock */
  puff(c, { x: 433, y: 178, w: 96, h: 116, rot: 16, s: .86 }, [
    { r: 13, draw: x => { blob(x, '#fff3da', q => { q.moveTo(-14, -46); q.lineTo(18, -46); q.bezierCurveTo(16, -20, 22, 4, 22, 20); q.bezierCurveTo(22, 40, 0, 44, -16, 46); q.bezierCurveTo(-46, 50, -48, 24, -26, 20); q.bezierCurveTo(-12, 16, -12, -14, -14, -46); }); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#20b6c9'; for (const y of [-34, -18, -2]) { x.fillRect(-30, y, 70, 8); } oval(x, '#20b6c9', 24, 26, 14, 15); oval(x, '#20b6c9', -44, 36, 17, 18); } },
    { r: 6, up: .9, draw: x => { x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect ? x.roundRect(-18, -52, 40, 12, 5) : x.rect(-18, -52, 40, 12); x.fill(); } },
  ]);
}

/* the name, in fat wet letters that are sliding down */
function title(c) {
  const word = (t, x, y, size, rot, w, h, hot) => puff(c, { x, y, w, h, rot }, [{ r: size * .12, up: 1.25, gloss: 1.2, draw: q => { q.font = `${size}px ${PP.FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; const g = q.createLinearGradient(0, -size * .4, 0, size * .4); g.addColorStop(0, hot[0]); g.addColorStop(.55, hot[1]); g.addColorStop(1, hot[2]); q.fillStyle = g; q.fillText(t, 0, size * .03); } }], { line: size * .055 + 1, drop: 6 });
  word('DOWN THE', 226, 632, 37, -4, 260, 64, ['#fff6c8', '#ffe45c', '#ffb21e']); word('HATCH', 236, 673, 70, -4, 300, 104, ['#f4ffb0', '#c8ff3a', '#5fc40a']);
}
/* the slingshots are leftovers: a slice of pizza on the left, a loaded nacho on the right */
function snack(c, side, P, m) {
  const [A, B, D] = P.map(q => [q[0] - m[0], q[1] - m[1]]), tri = (x, g) => { x.beginPath(); [A, B, D].forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0] * g, q[1] * g)); x.closePath(); }, ring = (x, a, b, r) => { oval(x, '#3f9a16', a, b, r, r * .94); oval(x, '#b9e86a', a, b, r * .74, r * .68); oval(x, '#7cc02c', a, b, r * .34, r * .3); for (let i = 0; i < 5; i++) oval(x, '#fff3c4', a + Math.cos(i * 1.26) * r * .53, b + Math.sin(i * 1.26) * r * .5, r * .12, r * .1); };
  const L = side === 'L', at = { x: m[0], y: m[1], w: 110, h: 140 }, o = { line: 0, drop: 0 }; c.fillStyle = L ? '#e8901c' : '#d98a14'; c.fillRect(m[0] - 80, m[1] - 90, 160, 180);
  if (L) puff(c, at, [
    { r: 6, up: .6, draw: x => { x.fillStyle = '#ffc83a'; tri(x, 1.06); x.fill(); x.globalCompositeOperation = 'source-atop'; for (const [a, b, r] of [[-6, -20, 6], [4, 6, 7], [-12, 14, 6], [12, 26, 5]]) oval(x, 'rgba(255,240,150,.7)', a, b, r, r * .8); } },
    { r: 5, up: 1.1, draw: x => { x.strokeStyle = '#c4681a'; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(B[0] - 1, B[1]); x.lineTo(D[0] + 1, D[1] + 1); x.stroke(); } },
    { r: 3.4, draw: x => { for (const [a, b, r] of [[-11, -9, 7.6], [2, 13, 8.6], [-12, 14, 6.4], [15, 28, 6.4]]) { oval(x, '#d2210f', a, b, r, r * .92); oval(x, '#ef4a24', a - 1, b - 1, r * .7, r * .62); } } }, { r: 2, draw: x => { ring(x, -4, 3, 5.4); ring(x, -11.5, -26, 4.6); } },
  ], o); else puff(c, at, [
    { r: 7, up: .7, draw: x => { x.fillStyle = '#f6b02a'; tri(x, 1.06); x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 16; i++) oval(x, i % 3 ? 'rgba(176,92,8,.5)' : 'rgba(255,240,190,.8)', (i * 37 % 50) - 25, (i * 53 % 96) - 48, 1.6 + i % 3, 1.4 + i % 2); } },
    { r: 6, up: .9, draw: x => { x.fillStyle = '#ffe13a'; x.beginPath(); x.moveTo(14, -28); x.bezierCurveTo(4, -14, 6, -2, -4, 8); x.bezierCurveTo(-16, 18, -16, 30, -7, 31); x.bezierCurveTo(2, 32, 2, 24, 8, 26); x.bezierCurveTo(16, 30, 22, 14, 18, -4); x.closePath(); x.fill(); } },
    { r: 2.6, draw: x => { ring(x, 9, -8, 7); ring(x, -2, 14, 7.6); ring(x, 11, 13, 6); ring(x, -13, 28, 4.6); } }, { r: 2.4, draw: x => { oval(x, '#e8301a', 4, 3, 4, 3.6); oval(x, '#e8301a', -9, 22, 3.6, 3.2); } },
  ], o);
}
/* the panel under the flippers */
function bib(c, W, y) {
  const g = c.createLinearGradient(0, y - 22, 0, y + 90); g.addColorStop(0, '#7a1546'); g.addColorStop(.5, '#4a0a2c'); g.addColorStop(1, '#22041a'); c.fillStyle = g; c.fillRect(-10, y - 40, W + 20, 200);
  for (let i = 0; i < 26; i++) { const x = i * 20 - 8, k = noise(i * .7, 3); c.strokeStyle = i % 2 ? 'rgba(255,120,170,.14)' : 'rgba(20,0,12,.35)'; c.lineWidth = 7 + 4 * k; c.beginPath(); c.moveTo(x, y - 40); c.bezierCurveTo(x + 14 * k, y, x - 16 * k, y + 40, x + 8, y + 120); c.stroke(); }
  const edge = d => { c.beginPath(); c.moveTo(-6, y - 22 + d); c.lineTo(165, y + 44 + d); c.lineTo(W - 165, y + 44 + d); c.lineTo(W + 6, y - 22 + d); }; c.lineJoin = 'round'; edge(4); c.strokeStyle = '#2a0319'; c.lineWidth = 13; c.stroke(); edge(4); c.strokeStyle = '#c8ff3a'; c.lineWidth = 6; c.stroke(); edge(2.6); c.strokeStyle = '#f4ffc0'; c.lineWidth = 1.6; c.stroke();
  const say = (t, x, yy, r, s, col) => { c.save(); c.translate(x, yy); c.rotate(r * DEG); c.font = `${s}px ${PP.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * .3; c.strokeStyle = '#1c0212'; c.strokeText(t, 0, 0); c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); }; say('CHEW FIRST', 76, y + 34, 21, 23, '#ffd0e2'); say('NO REFUNDS', W - 78, y + 34, -21, 23, '#ffd0e2');
}

/* rims round the lights and the few words on the floor */
function marks(c) {
  for (const [, x, y, o] of LAMPS) {
    const draw = (e, fill) => { c.beginPath(); PP.SHAPES[o.shape || 'circle'](c, o.s + e); c.fillStyle = fill; c.fill(); }; c.save(); c.translate(x, y); c.rotate((o.rot == null || !o.shape ? 0 : o.rot) * DEG); c.lineJoin = 'round';
    c.save(); c.shadowColor = 'rgba(20,0,10,.85)'; c.shadowBlur = 14; draw(4.4, '#2a0319'); c.restore(); const g = c.createLinearGradient(-o.s, -o.s, o.s, o.s); g.addColorStop(0, '#fff3dc'); g.addColorStop(.5, '#ffb9cf'); g.addColorStop(1, '#c04a78'); draw(o.s < 7 ? 2.8 : 4.2, g); c.restore();
  }
  const word = (t, x, y, size, rot, col = '#fff0d8', font = `700 ${size}px ${PP.SANS}`) => { c.save(); c.translate(x, y); c.rotate(rot * DEG); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#2a0319'; c.lineWidth = size * .34; c.strokeText(t, 0, size * .05); c.fillStyle = col; c.fillText(t, 0, size * .05); c.restore(); };
  const big = s => `${s}px ${PP.FONT}`;
  word('LOOP', 76, 446, 21, -80, '#ffc27a', big(21)); word('MILK', 148, 480, 22, 0, '#ffffff', big(20)); word('BURP', 298, 335, 22, -26, '#ff9ad0', big(20)); word('BOSS', 392, 366, 22, 25, '#ffe08a', big(21)); word('FEED ME', 312, 590, 20, -4, '#dcff7a', big(18));
  word('BOSS', 172, 749, 19, 0, '#ff9a7a'); word('SWARM', 239, 749, 19, 0, '#ffd070'); word('MILK', 306, 749, 19, 0, '#ffffff'); word('OPEN WIDE', 502, 620, 26, -90, '#ffc0d8', big(24)); word('HEART', 187, 814, 21, 0, '#ff8a5a', big(18)); word('BURN', 290, 814, 21, 0, '#ff8a5a', big(18));
}

/* ================================================================== *
 *  THE 3D PARTS
 * ================================================================== */
/* collects soft shapes into one mesh, with a shade value per corner so creases are dark and tops are bright */
class Skin {
  constructor() { this.P = []; this.C = []; this.I = []; this.U = []; }
  /* rows of points [x, h, y, shade], all the same length, joined into a sheet */
  sheet(rows, flip) { const b = this.P.length / 3, n = rows[0].length; for (const r of rows) for (const q of r) { this.P.push(q[0], q[1], q[2]); this.C.push(q[3], q[3], q[3]); this.U.push(0, 0); } for (let i = 1; i < rows.length; i++) for (let j = 1; j < n; j++) { const a = b + i * n + j, d = a - n; flip ? this.I.push(a, d - 1, a - 1, a, d, d - 1) : this.I.push(a, a - 1, d - 1, a, d - 1, d); } }
  /* a fat rounded wall along points, squeezed into bulges like a sausage. o.l / o.r: how far it reaches to its left and right, o.h: height, o.seg: length of a bulge. Ends are round. The sides stay exactly where the ball hits them. */
  wall(pts, o) {
    pts = PP.spline(pts, 4); const n = pts.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const len = S[n - 1], F = v => typeof v === 'function' ? v : () => v, l = F(o.l), r = F(o.r), H = F(o.h), seg = len / Math.max(1, Math.round(len / (o.seg || 25))), rows = [], M = [[1, 0, .22], [1, .3, .5], [1.05, .52, .72], [1.16, .72, .9], [1.04, .9, 1], [.72, 1.02, 1.05], [.36, 1.08, 1.08], [0, 1.1, 1.08]];
    const ring = (x, y, tx, ty, k, sc, d) => { const row = [], b = Math.pow(Math.abs(Math.sin(d / seg * Math.PI)), .55), fat = .86 + .16 * b + .05 * noise(d / 17, (o.seed || 0) + .5), h = H(k) * (.88 + .13 * b + .04 * noise(d / 31, (o.seed || 0) + 9.5)); for (let j = -7; j <= 7; j++) { const [q, u, sh] = M[7 - Math.abs(j)], side = (j < 0 ? l : r)(k) * sc, off = Math.sign(j) * side * (q > 1 ? 1 + (q - 1) * (.3 + b) : u > .4 ? q * fat : q); row.push([x - ty * off, u * h, y + tx * off, sh * (u > .4 ? .7 + .3 * b : 1)]); } return row; };
    const T = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / q, (b[1] - a[1]) / q]; }, cap = (i, s, k, d) => { const [tx, ty] = T(i), e = Math.min(l(k), r(k)); for (let j = 1; j <= 4; j++) { const a = j / 4 * Math.PI / 2; rows[s < 0 ? 'unshift' : 'push'](ring(pts[i][0] + s * tx * e * Math.sin(a), pts[i][1] + s * ty * e * Math.sin(a), tx, ty, k, Math.cos(a), d)); } };
    for (let i = 0; i < n; i++) { const [tx, ty] = T(i); rows.push(ring(pts[i][0], pts[i][1], tx, ty, S[i] / len, 1, S[i])); } if (o.end !== false) { cap(0, -1, 0, seg * .5); cap(n - 1, 1, 1, len - seg * .5); }
    this.sheet(rows, false);
  }
  /* put in any finished geometry */
  put(g, m, shade = 1) { const b = this.P.length / 3, a = g.attributes.position, v = new globalThis.THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (m) v.applyMatrix4(m); this.P.push(v.x, v.y, v.z); const q = typeof shade === 'function' ? shade(v, i) : shade; this.C.push(q, q, q); this.U.push(0, 0); } const x = g.index; for (let i = 0; i < x.count; i++) this.I.push(b + x.getX(i)); }
  build() { const T = globalThis.THREE, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); g.computeVertexNormals(); return g; }
}

/* the way round the outer wall, from the bottom left over the top to the bottom right: [x, y, outward x, outward y] */
function rim(step) { const o = []; for (let y = 1046; y > 260; y -= step) o.push([0, y, -1, 0]); const n = Math.round(260 * Math.PI / step); for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; o.push([260 + 260 * Math.cos(a), 260 + 260 * Math.sin(a), Math.cos(a), Math.sin(a)]); } for (let y = 260 + step; y < 1050; y += step) o.push([520, y, 1, 0]); return o; }
/* how thick the bag is at each place on the way round: thin low down, fat at the top right, so the whole machine is shaped like a stomach */
const GIRTH = [[0, 30], [.12, 34], [.24, 30], [.335, 44], [.40, 56], [.45, 60], [.5, 54], [.55, 74], [.60, 88], [.66, 62], [.76, 42], [.88, 36], [1, 30]];
const girth = k => { let i = 0; while (i < GIRTH.length - 2 && k > GIRTH[i + 1][0]) i++; const a = GIRTH[i], b = GIRTH[i + 1]; return mix(a[1], b[1], step(a[0], b[0], k)); };

function dress(k) {
  const T = k.THREE, Geo = k.geo, L = k.run.L, U = { t: { value: 0 }, beat: { value: 0 }, amp: { value: 1.3 }, acid: { value: 0 }, heat: { value: 0 } };
  /* wet flesh: glossy, mottled, red light inside it, and a slow squeeze that travels along the walls */
  const flesh = k.mat('flesh', () => { const m = new T.MeshStandardMaterial({ color: '#e23a78', roughness: .3, metalness: 0, vertexColors: true, envMapIntensity: 1.15 }); m.onBeforeCompile = q => { Object.assign(q.uniforms, { uT: U.t, uBeat: U.beat, uAmp: U.amp, uHeat: U.heat });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uBeat,uAmp;varying vec3 vPos;varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos=position;vShade=color.r;{float w=smoothstep(12.,38.,position.y);transformed+=objectNormal*w*(uAmp*(sin(position.z*.026-uT*1.9+position.x*.012)*.8)+uBeat*1.5);}');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
uniform float uBeat,uHeat,uT;varying vec3 vPos;varying float vShade;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `{float s=vShade;vec2 p=vPos.xz+vPos.y*.6;float n=vn(p*.045)*.6+vn(p*.13)*.4;vec3 deep=vec3(.20,.012,.075),mid=vec3(.74,.055,.20),top=vec3(1.,.20,.40);vec3 c=mix(deep,mid,smoothstep(.3,.72,s));c=mix(c,top,smoothstep(.7,1.02,s)*.75);c*=.78+.44*n;diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec2 p=vPos.xz*.16+vPos.y*.11;float e=.35;float a=vn(p),b=vn(p+vec2(e,0.)),d=vn(p+vec2(0.,e));normal=normalize(normal+(viewMatrix*vec4(a-b,0.,a-d,0.)).xyz*.42);}`)
      .replace('#include <emissivemap_fragment>', `{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);totalEmissiveRadiance+=vec3(.95,.06,.20)*f*(.20+uBeat*.35)+vec3(.30,.0,.05)*uBeat*.25;if(uHeat>.01){float w=.5+.5*sin(vPos.z*.03+uT*7.+vn(vPos.xz*.04)*5.);totalEmissiveRadiance+=uHeat*(vec3(1.,.16,.0)*w*w*(.35+f)+vec3(.25,.02,0.));}}`); }; return m; });
  const skin = new Skin(), part = id => L.map['wall:' + id] || L.map['arc:' + id], line = id => { const p = part(id); return p.kind === 'arc' ? Geo.arcPts(p.cx, p.cy, p.r, p.a0, p.a1, 3) : p.pts; };
  /* inner walls: exactly as wide as what the ball hits, plump on top */
  const W1 = (id, o) => skin.wall(line(id), Object.assign({ l: 6, r: 6, h: 31, seed: id.length * 7 }, o));
  W1('dome'); W1('hip', { r: q => 6 + 24 * Math.pow(Math.sin(Math.PI * clamp(q, 0, 1)), .7), seg: 30 }); W1('gulletL'); W1('gulletR'); W1('laneR'); W1('fold'); W1('milkR'); W1('burpL'); W1('belly', { l: 5, r: 5 }); W1('chute', { l: 5, r: 5 }); W1('hipR', { l: 5, r: 5 });
  /* the outer wall: the bag itself */
  { const R = rim(5), n = R.length, rows = R.map(([x, y, ox, oy], i) => { const q = i / (n - 1), g = girth(q), d = i * 5, b = Math.pow(Math.abs(Math.sin(d / 47 * Math.PI + noise(d / 90, 3.3) * 1.2)), .6), lump = noise(d / 38, 7.7), f = [[0, 0, .15], [0, 20, .34], [.02, 34, .55], [.06, 45, .8], [.16, 53 + b * 5, .8 + .25 * b], [.32, 57 + b * 9 + lump * 4, .8 + .3 * b], [.52, 54 + b * 9 + lump * 5, .78 + .28 * b], [.72, 42 + b * 7, .66 + .2 * b], [.88, 22, .5], [1, -10, .3], [1.02, -70, .1]]; return f.map(([u, h, s]) => [x + ox * u * g * (u > .5 ? .92 + .1 * b : 1), h, y + oy * u * g * (u > .5 ? .92 + .1 * b : 1), s]); }); skin.sheet(rows, true); }
  const body = new T.Mesh(skin.build(), flesh); body.castShadow = body.receiveShadow = true; k.add(body);
  /* the floor: cut to the shape of the bag, with the folds as real relief so the wet spots catch the light */
  { const F = k.field, o = rim(12).map(q => [clamp(q[0], 0, 520), Math.min(1040, q[1])]), g = Geo.flat([...o, [520, 1040], [0, 1040]]), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 520, 1 - u.getY(i) / 1040); F.geometry.dispose(); F.geometry = g; F.position.set(0, 0, 0);
    if (HMAP && k.view.gl.capabilities.isWebGL2) { const { w, h, Z } = HMAP, D = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, gx = (Z[y * w + Math.min(w - 1, x + 1)] - Z[y * w + Math.max(0, x - 1)]) * .32, gy = (Z[Math.min(h - 1, y + 1) * w + x] - Z[Math.max(0, y - 1) * w + x]) * .32, q = 1 / Math.sqrt(gx * gx + gy * gy + 1), j = ((h - 1 - y) * w + x) * 4; D[j] = 127.5 - gx * q * 127; D[j + 1] = 127.5 + gy * q * 127; D[j + 2] = 127.5 + q * 127; D[j + 3] = 255; } const t = new T.DataTexture(D, w, h); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; F.material.normalMap = t; F.material.normalScale.set(.5, .5); } HMAP = null;
    F.material.envMapIntensity = .1; F.material.roughness = .4; F.material.needsUpdate = true; }
  const S = () => k.run.state, C = c => new T.Color(c), M4 = at => k._m(at), live = key => k.run.L.map[key], eye = { x: 240, y: 500 };
  const toon = k.mat('toon', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, envMapIntensity: 1.1 }));
  const join = list => Geo.merge(list.map(q => ({ g: q[0], m: q[1] && M4(q[1]), c: C(q[2] || '#fff') }))), ball = (r, n = 14) => Geo.ball(r, n), shadow = (r, a = .5) => { const m = new T.Mesh(Geo.quad(r * 2.6, r * 2.6), new T.MeshBasicMaterial({ map: k.view.shadowDot, transparent: true, depthWrite: false, color: 0, opacity: a })); m.renderOrder = 1; return m; };
  /* where is the ball? things with eyes follow it */
  k.each(() => { let b = null; for (const q of k.run.world.balls) if (!q.captive && (!b || q.y > b.y)) b = q; if (b) { eye.x += (b.x - eye.x) * .2; eye.y += (b.y - eye.y) * .2; } });

  /* ---- the acid ---- */
  const glowL = k.lamp3(POOL.x, POOL.y, 74, '#b4ff1e', 60000, 460), aU = { uT: U.t, uR: { value: 74 }, uHot: { value: 0 }, uUp: U.acid };
  { const m = new T.Mesh(Geo.quad(260, 260), k.own('acid', { uniforms: aU, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uT,uR,uHot,uUp;varying vec2 vP;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
void main(){float r=length(vP),a=atan(vP.y,vP.x),w=uT*(1.5+uUp*.9);float edge=uR*(1.+.045*sin(a*5.+uT*1.3)+.035*sin(a*8.-uT*2.1)),s=r/edge;if(s>1.)discard;
float ph=a-1.15*log(s+.06)+w;vec2 q=vec2(cos(ph),sin(ph))*s;float n=vn(q*5.+3.)*.6+vn(q*11.+uT*.2)*.4;float arm=.5+.5*sin(ph*3.+n*3.2);arm=smoothstep(.45,1.,arm);float arm2=smoothstep(.72,1.,.5+.5*sin(ph*5.-1.+n*5.));
vec3 dark=mix(vec3(.05,.17,.01),vec3(.30,.03,.0),uHot),mid=mix(vec3(.36,.66,.03),vec3(.92,.26,.02),uHot),lite=mix(vec3(.80,1.,.18),vec3(1.,.74,.16),uHot);
vec3 c=mix(dark,mid,smoothstep(.10,.62,s));c=mix(c,lite,smoothstep(.55,1.,s)*.62);c+=(lite-c)*arm*(.20+.35*s);c+=lite*arm2*.16;float foam=smoothstep(.90,.975,s)*(1.-smoothstep(.985,1.,s));c=mix(c,vec3(.97,1.,.80),foam*.9);
float gl=smoothstep(.80,.93,vn(vP*.11+vec2(uT*.5,-uT*.35)))*(1.-s*.4);c+=vec3(1.,1.,.8)*gl*.42;c*=smoothstep(9.,26.,r);float al=mix(.97,.80,uUp*smoothstep(.45,1.,s));gl_FragColor=vec4(c,al*(1.-smoothstep(.985,1.,s)));}` }, T.ShaderMaterial)); m.renderOrder = 1; k.add(m, { x: POOL.x, y: POOL.y, h: .62 }); }
  k.each((dt, t) => { const up = S().mode === 'blitz' ? 1 : S().mode === 'heart' ? .8 : 0, hot = S().mode === 'heart' ? 1 : 0, f = Math.min(1, dt * 1.6); U.acid.value += (up - U.acid.value) * f; aU.uHot.value += (hot - aU.uHot.value) * f; aU.uR.value = 74 + 38 * U.acid.value; glowL.intensity = (60000 + 90000 * U.acid.value) * (.9 + .1 * Math.sin(t * 5.3) * Math.sin(t * 3.1)); glowL.color.setRGB(.46 + .54 * aU.uHot.value, 1 - .72 * aU.uHot.value, .02);
    U.heat.value += (hot - U.heat.value) * f; const m = MOOD[S().mode] || MOOD.none; k.light.color.lerp(m[0], f); k.light.intensity += (m[1] - k.light.intensity) * f; k.giMat.color.lerp(m[2], f);
    if (Math.random() < dt * (7 + 16 * U.acid.value)) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * aU.uR.value * .9; k.view.puff(POOL.x + Math.cos(a) * r, POOL.y + Math.sin(a) * r, 3, 0, 0, 22 + Math.random() * 30, 2, 7 + Math.random() * 11, .8 + Math.random() * .7, acidC[aU.uHot.value > .5 ? 1 : 0], .85, 0, .5); } });
  { const slice = (r, a, rad, skin, flesh2) => { const at = { x: Math.cos(a) * r, y: Math.sin(a) * r, h: 1.1, s: [1, .32, 1] }; return [[new T.TorusGeometry(rad, rad * .34, 8, 22).rotateX(Math.PI / 2), at, skin], [Geo.cyl(rad * .8, rad * .8, 2, 18), Object.assign({}, at, { h: .5 }), flesh2], ...[0, 1, 2].map(i => [ball(rad * .2, 8), { x: at.x + Math.cos(a + i * 2.1) * rad * .42, y: at.y + Math.sin(a + i * 2.1) * rad * .42, h: 1.6, s: [1, .5, 1] }, '#fff1c0'])]; };
    const m = new T.Mesh(join([...slice(54, .3, 7.6, '#2f9a16', '#b8e070'), ...slice(47, 2.5, 6.4, '#e0220e', '#ff8a5a'), ...slice(58, 3.9, 7, '#2f9a16', '#b8e070'), ...slice(43, 5.2, 5.6, '#e0220e', '#ff8a5a'), [Geo.pepper({ len: 27, r: 4.6, bend: .5, seg: 14, sides: 10 }), { x: 50, y: -34, h: 1, ry: 100, s: [1, .5, 1] }, '#e0220e'], [Geo.stem({ r: 4, len: 7 }), { x: 50, y: -34, h: 1, ry: 100, s: [1, .5, 1] }, '#3f8f1e']]), toon); k.add(m, { x: POOL.x, y: POOL.y, h: .5 }); k.each((dt, t) => { m.rotation.y = t * 1.15 + U.acid.value * Math.sin(t * .7) * .2; const q = 1 + .42 * U.acid.value; m.scale.set(q, 1, q); }); }
  k.each((dt, t) => { if (S().mode === 'swarm' && Math.random() < dt * 9) { const a = Math.random() * TAU; k.view.puff(POOL.x + Math.cos(a) * 26, POOL.y + Math.sin(a) * 26, 6, Math.cos(a) * 130, Math.sin(a) * 130, 260 + Math.random() * 160, 1, 10 + Math.random() * 5, 1.1, seedC, 1, -800); } });
  const seedC = C('#fff0b8'), acidC = [C('#e2ff7a'), C('#ffb04a')], MOOD = { none: [C('#fff0f2'), 1.9, C('#ffffff')], boss: [C('#ff8a7a'), 1.35, C('#ff5a4a')], blitz: [C('#eaffb8'), 1.7, C('#c8ff8a')], swarm: [C('#ffe2a8'), 2, C('#ffd27a')], heart: [C('#ffa06a'), 1.7, C('#ff8a3a')] };

  /* ---- polyps: fat rubber heads. They squash when hit, watch the ball, and hide when the boss is out ---- */
  { const looks = { b: ['#ff4f86', 1], u: ['#b45cf0', 2], r: ['#9fcf2e', 3], p: ['#ff7a2e', 4] }, letters = k.tex(256, 64, x => { x.font = `56px ${PP.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; 'BURP'.split('').forEach((c, i) => { x.lineWidth = 12; x.strokeStyle = '#3a0520'; x.strokeText(c, 32 + i * 64, 35); x.fillStyle = '#fff'; x.fillText(c, 32 + i * 64, 35); }); });
    POLYPS.forEach(([id, x, y, r], n) => {
      const [col, kind] = looks[id], g = new T.Group(), tilt = new T.Group(), c0 = r * .78, on = (fx, fy, d) => { const a = fx / r, b = fy / r, q = Math.sqrt(Math.max(.05, 1 - a * a - b * b)); return { x: a * d, h: q * d, y: -b * d }; }, dark = C(col).multiplyScalar(.45).getStyle(), lite = C(col).lerp(C('#ffffff'), .35).getStyle();
      g.position.set(x, 0, y); tilt.position.y = c0; tilt.rotation.x = 27 * DEG; g.add(tilt); k.add(g);
      const base = new T.Mesh(join([[Geo.lathe([[r * 1.13, 0], [r * 1.05, 2.4], [r * 1.0, 7], [r * .98, 12], [r * .97, c0 - 2]], 26), null, C(col).multiplyScalar(.62).getStyle()]]), toon); g.add(base);
      const parts = [[ball(r, 26), { s: [1, .98, 1] }, col]]; for (const [a, b, q] of [[-15, 12, 2.6], [16, 9, 2], [12, 17, 2.4], [-18, -4, 2]]) parts.push([ball(q, 8), on(a, b, r * .985), lite]);
      if (kind === 1) parts.push([ball(1, 14), Object.assign(on(0, -13, r * .93), { s: [9, 3.4, 5.4], rx: 30 }), '#4a0418'], [ball(1, 10), Object.assign(on(3, -10.6, r * .985), { s: [3, 2.2, 2], rx: 30 }), '#fff8e8']); // grin with one tooth
      if (kind === 2) parts.push([ball(r * .36, 14), on(-15, -8.5, r * .84), lite], [ball(r * .36, 14), on(15, -8.5, r * .84), lite], [ball(1, 10), Object.assign(on(0, -11.5, r * .97), { s: [2.6, 2, 2.6] }), '#4a0418']); // puffed cheeks
      if (kind === 3) parts.push([ball(1, 14), Object.assign(on(0, -13, r * .94), { s: [8.6, 2.6, 2.6], rx: 30 }), '#2c3a04'], [ball(1, 12), Object.assign(on(4.5, -17, r * .95), { s: [3.6, 2.4, 4.6], rx: 40 }), '#ff6f9c']); // tongue out
      if (kind === 4) parts.push([ball(1, 14), Object.assign(on(0, -12.5, r * .94), { s: [6.4, 3, 6.4], rx: 30 }), '#4a0418'], [ball(1, 12), Object.assign(on(0, -15.4, r * .965), { s: [4, 2, 3], rx: 34 }), '#ff5c86']); // singing
      const head = new T.Mesh(join(parts), toon), er = kind === 4 ? 6.6 : 7.8, ex = kind === 4 ? 8 : 9, eyes = new T.Mesh(join([[ball(er, 16), Object.assign(on(-ex, 1.5, r * .86)), '#ffffff'], [ball(er * (kind === 3 ? .8 : 1), 16), Object.assign(on(ex, 1.5, r * .86)), '#ffffff']]), toon), pup = new T.Mesh(join([[ball(er * .52, 12), Object.assign(on(-ex, 1.5, r * .86 + er * .62)), '#12040c'], [ball(er * .52, 12), Object.assign(on(ex, 1.5, r * .86 + er * .62)), '#12040c']]), toon), lid = new T.Mesh(join([[ball(er * 1.12, 14), Object.assign(on(-ex, 2.4, r * .855)), dark], [ball(er * 1.12, 14), Object.assign(on(ex, 2.4, r * .855)), dark]]), toon);
      tilt.add(head, eyes, pup, lid);
      const lg = Geo.quad(17, 17), uv = lg.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) + n) / 4); const lm = new T.Mesh(lg, new T.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false, toneMapped: false })); lm.position.set(0, r * .93, -r * .56); lm.rotation.x = -30 * DEG; lm.renderOrder = 3; tilt.add(lm);
      const sh = shadow(r * 1.25, .55); sh.position.set(x + 5, .5, y + 6); k.add(sh); let sink = 0, blink = 2 + n; const gold = C('#ffe45c'), ghost = C('#ffffff');
      k.each((dt, t) => {
        const q = live('bump:' + id), since = k.run.world.t - q.hitT, w = since < 1.2 && since >= 0 ? Math.cos(since * 34) * Math.exp(-since * 6) : 0; sink += ((q.off ? 1 : 0) - sink) * Math.min(1, dt * 7); if ((blink -= dt) < 0) blink = 2 + Math.random() * 4; const sq = 1 + .2 * w, br = 1 + .018 * Math.sin(t * 2.1 + n * 1.7) + U.beat.value * .03;
        g.scale.set(br * sq, br * (1 - .3 * w) * (1 - sink * .62), br * sq); g.position.y = -sink * r * .5; const wide = since < .5 ? 1.22 : sink > .3 ? 1.12 : 1; eyes.scale.setScalar(wide); const dx = clamp((eye.x - x) / 160, -1, 1) * 2.3, dy = clamp((eye.y - y) / 160, -1, 1) * 2; pup.position.set(dx, (wide - 1) * 31, dy); const shut = blink < .11 && since > .5 || (id === 'r' && since > .5 && sink < .3); lid.visible = shut; if (shut) lid.position.set(0, blink < .11 ? 1.2 : -.6, blink < .11 ? 1.5 : -3.4);
        const pick = S().skill === n, scared = U.acid.value; if (pick) g.position.y += Math.abs(Math.sin(t * 7)) * 7; g.position.x = x + Math.sin(t * 47 + n) * .7 * scared; if (scared > .3 && since > .5) { eyes.scale.setScalar(1.13); pup.position.y = .13 * 31; }
        const has = S().has && S().has[id], lit = has ? 1 : 0; lm.material.color.copy(ghost).lerp(gold, lit).multiplyScalar(has ? 1.3 : .92); lm.material.opacity = 1 - sink; });
    }); }

  /* ---- antacid tablets ---- */
  { const g = join([[Geo.lathe([[0, 0], [13.4, 0], [15.6, 1.1], [16.6, 3], [16.6, 6], [15.6, 7.9], [13.4, 9], [0, 9]], 26), null, '#fff6e2'], [Geo.box(24, 1.2, 2.6), { h: 8.4 }, '#e2c9a6'], [Geo.box(24, 1.2, 2.6), { h: -.6 }, '#e2c9a6'], [Geo.lathe([[11.6, 8.8], [12.4, 9.5], [13.2, 8.8]], 26), null, '#f3dfc0'], [Geo.lathe([[13.2, .2], [12.4, -.5], [11.6, .2]], 26), null, '#f3dfc0']]);
    TABS.forEach((q, i) => { const key = 'target:t' + i, a = Math.atan2(q[3] - q[1], q[2] - q[0]), mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, envMapIntensity: .8, emissive: '#fff0c8', emissiveIntensity: 0 }), m = new T.Mesh(g, mt), o = new T.Group(); m.rotation.x = 90 * DEG; m.rotation.y = 30 * DEG + i * 50 * DEG; m.position.set(0, 15.6, -8); o.add(m); k.add(o, { x: (q[0] + q[2]) / 2, y: (q[1] + q[3]) / 2, ry: a / DEG }); let d = 0;
      k.each((dt, t) => { const p = live(key), h = k.hit(key, .2); d += ((p.down ? 1 : 0) - d) * Math.min(1, dt * 18); o.position.y = -d * 36; o.visible = d < .97; m.rotation.x = 62 * DEG + Math.sin(h * 14) * h * .16; mt.emissiveIntensity = h * .8 + (S().mode == null && S().done && !S().done.boss ? .1 + .1 * Math.sin(t * 5 - i) : 0); }); }); }

  /* ---- the throat: teeth along the top, a soft arch, and the uvula you tickle ---- */
  const rbox = (w, h, d, n = 5) => { const g = new T.SphereGeometry(1, 14, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), q = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n); a.setXYZ(i, x * q * w / 2, y * q * h / 2, z * q * d / 2); } g.computeVertexNormals(); return g; };
  { const parts = [], n = 9, a0 = 233, a1 = 288; for (let i = 0; i < n; i++) { if (i === 6) continue; const a = mix(a0, a1, (i + .5) / n), w = 25.5 + (i * 37 % 5) * .5, h = 25 + (i * 53 % 7) - 2, r = 252; parts.push([rbox(w, h, 17, 4), { x: 260 + r * Math.cos(a * DEG), y: 260 + r * Math.sin(a * DEG), h: 29 + h / 2, ry: a + 90 + (i * 29 % 7) - 3, rz: (i * 31 % 9) - 4 }, i === 3 ? '#ffc83a' : i % 3 ? '#fff4dc' : '#ffe9c0']); } const m = new T.Mesh(join(parts), k.mat('teeth', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .16, envMapIntensity: 1.2 }))); m.castShadow = true; k.add(m);
    const gum = new Skin(), G = Geo.arcPts(260, 260, 265, a0 - 3, a1 + 3, 3); gum.put(Geo.tube(G.map((q, i) => [q[0], q[1], 51 + 1.5 * Math.sin(i * 1.7)]), q => 7.5 * Math.min(1, Math.sin(Math.PI * clamp(q, .002, .998)) * 6), 10), null, (v, i) => .82 + .1 * Math.sin(i)); const arch = []; for (let i = 0; i <= 14; i++) { const q = i / 14; arch.push([mix(124, 208, q), mix(90, 51, q) + 8 * Math.sin(Math.PI * q), 29 + 21 * Math.pow(Math.sin(Math.PI * q), .6)]); } gum.put(Geo.tube(PP.spline(arch, 4), q => 6.2 + 1.4 * Math.sin(Math.PI * q) + .5 * Math.sin(q * 40), 12), null, .95);
    k.add(new T.Mesh(gum.build(), flesh)); }
  { const u = new Skin(), pts = []; for (let i = 0; i <= 22; i++) { const q = i / 22; pts.push([0, q * 60, -9 * q]); } u.put(Geo.tube(pts, q => q < .62 ? mix(6.4, 4.6, step(0, .55, q)) : q < .97 ? 4.6 + 6.4 * Math.pow(Math.sin(Math.PI * clamp((q - .58) / .42, 0, 1)), .75) : 3.4 * (1 - (q - .97) / .03) + .3, 14), null, (v) => .86 + .16 * step(10, 50, v.z));
    const m = new T.Mesh(u.build(), k.mat('uvula', () => new T.MeshStandardMaterial({ color: '#ff5f8f', roughness: .14, envMapIntensity: 1.5, emissive: '#5a0418', emissiveIntensity: .5 }))), g = new T.Group(); g.add(m); k.add(g, { x: 167, y: 68, h: 47 }); let a = 0, v = 0, b = 0, w = 0, seen = -9;
    k.each(dt => { const q = live('spin:uvula'); dt = Math.min(dt, .03); if (q.hitT > seen) { v += clamp(q.w, -30, 30) * .22 * (Math.random() < .5 ? 1 : -1) + (Math.random() - .5) * 3; w += 4; } seen = q.hitT; v += (-a * 70 - v * 1.9) * dt; a = clamp(a + v * dt, -.75, .75); w += (-b * 90 - w * 3) * dt; b = clamp(b + w * dt, -.3, .3); m.rotation.y = a + .05 * Math.sin(k.t * 1.7); m.rotation.x = b * .5 + U.beat.value * .04; }); }

  /* ---- ramps ---- */
  const gutter = (p, prof, mat, o = {}) => { const P = [], UV = [], I = [], n = p.pts.length, m = prof.length; for (let i = 0; i < n; i++) { const a = p.pts[Math.max(0, i - 1)], b = p.pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = p.pts[i], nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, up = Math.min(1, .45 + q[2] / 22); prof.forEach(([u, h], j) => { P.push(q[0] + nx * u, q[2] + .5 + h * up, q[1] + ny * u); UV.push(j / (m - 1), p.s[i]); if (i && j) { const c = i * m + j, d = c - m; I.push(c, c - 1, d - 1, c, d - 1, d); } }); } const g = Geo.raw(P, null, UV, I), M = new T.Mesh(g, mat); if (o.tint) { const c = new Float32Array(n * m * 4).fill(1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) c[(i * m + j) * 4 + 3] = o.tint(p.pts[i]) * (j === 0 || j === m - 1 ? 1.5 : 1); g.setAttribute('color', new T.BufferAttribute(c, 4)); } M.renderOrder = o.order || 4; return k.add(M); };
  const edge = (p, u, h, r, color, stripe) => { const n = p.pts.length, pts = p.pts.map((q, i) => { const a = p.pts[Math.max(0, i - 1)], b = p.pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, up = Math.min(1, .45 + q[2] / 22); return [q[0] - (b[1] - a[1]) / l * u, q[1] + (b[0] - a[0]) / l * u, q[2] + .5 + h * up]; }), g = Geo.tube(pts, r, 8), c = g.attributes.uv, col = new Float32Array(c.count * 3), A = C(color), B = C(stripe || color); for (let i = 0; i < c.count; i++) { const q = Math.sin(c.getX(i) * TAU + c.getY(i) * .34) > 0 ? A : B; col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; } g.setAttribute('color', new T.BufferAttribute(col, 3)); return g; };
  /* the burp tube: a see-through gullet with rings that light up when it is open. Its door is a mouth. */
  { const p = L.map['ramp:burp'], n = p.pts.length, w = 23; gutter(p, [[-w, 27], [-w - .5, 14], [-w + 4, 4], [-8, .4], [8, .4], [w - 4, 4], [w + .5, 14], [w, 27]], k.own('gullet', { color: '#ff86b4', roughness: .1, transparent: true, opacity: .36, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }));
    const at = []; for (let d = 6; d < p.len - 4; d += 27) at.push(d); const im = new T.InstancedMesh(new T.TorusGeometry(24.5, 2.7, 10, 34), k.own('rings', { color: '#ffffff', roughness: .2, envMapIntensity: 1.1 }), at.length), o = new T.Object3D(), up = new T.Vector3(), cA = C('#ff4d86'), cB = C('#d8ff4a'), c = new T.Color(); at.forEach((d, i) => { let j = 1; while (j < n - 1 && p.s[j] < d) j++; const a = p.pts[j - 1], b = p.pts[j]; o.position.set(b[0], b[2] + 9, b[1]); up.set(b[0] - a[0], b[2] - a[2], b[1] - a[1]).add(o.position); o.lookAt(up); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cA); }); im.frustumCulled = false; k.add(im);
    k.each((dt, t) => { const lit = S().burp, mode = S().mode; for (let i = 0; i < at.length; i++) { const q = lit ? Math.pow(.5 + .5 * Math.sin(t * 9 - i * .9), 3) : 0; c.copy(cA).lerp(cB, lit ? .35 + .65 * q : 0).multiplyScalar(1 + q * 2.6 + (mode ? 0 : U.beat.value * .15)); im.setColorAt(i, c); } im.instanceColor.needsUpdate = true; });
    // lips and tongue
    const lip = new T.Group(), A = Math.atan2(p.ty, p.tx) / DEG, lips = [], T0 = []; for (let i = 0; i <= 26; i++) { const q = i / 26 * Math.PI; T0.push([0, -Math.cos(q) * 27, Math.sin(q) * 27 + 1]); } lips.push([Geo.tube(T0, q => 5.2 + 2.6 * Math.sin(Math.PI * q) - 1.2 * Math.exp(-(((q - .5) / .05) ** 2)), 12), null, '#ff1f4e']); const lm = new T.Mesh(join(lips), k.mat('lips', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .1, envMapIntensity: 1.5, emissive: '#60000e', emissiveIntensity: .4 }))); lip.add(lm); k.add(lip, { x: p.pts[0][0] - p.tx * 3, y: p.pts[0][1] - p.ty * 3, ry: A });
    const P = [], I = [], nn = 12, mm = 8; for (let i = 0; i <= nn; i++) for (let j = 0; j <= mm; j++) { const q = i / nn, v = j / mm * 2 - 1, ww = 17 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, q - .45) / .56, 2))) * (1 - .1 * q); P.push(14 - q * 46, 2.6 * (1 - q * q) + .7 - 1.0 * Math.exp(-v * v * 30) - (Math.abs(v) > .9 ? .6 : 0), v * ww); if (i && j) { const c = i * (mm + 1) + j, d = c - mm - 1; I.push(c, d - 1, c - 1, c, d, d - 1); } } const tm = new T.Mesh(Geo.raw(P, null, null, I), k.own('tongue', { color: '#ff5c7e', roughness: .22, side: T.DoubleSide, envMapIntensity: 1.1 })); tm.receiveShadow = true; k.add(tm, { x: p.pts[0][0], y: p.pts[0][1], ry: A });
    k.each((dt, t) => { const lit = S().burp ? 1 : 0, h = k.hit('ramp:burp', .5), q = 1 + lit * (.07 + .06 * Math.sin(t * 9)) + h * .25; lm.scale.set(1 + h * .4, q, q); lm.material.emissiveIntensity = .4 + lit * (.8 + .6 * Math.sin(t * 9)); }); }
  /* the milk slide: a cold white chute on striped straws, with milk running down it from the carton */
  { const p = L.map['ramp:milk'], w = 22; gutter(p, [[-w, 21], [-w + .6, 9], [-w + 6, 1.4], [-7, .2], [7, .2], [w - 6, 1.4], [w - .6, 9], [w, 21]], k.own('chute', { color: '#f4f8ff', roughness: .1, transparent: true, opacity: 1, vertexColors: true, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.5 }), { tint: q => q[0] < 70 && q[1] > 270 && q[1] < 500 ? .2 : .46 });
    const M = k.mat('straw', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, envMapIntensity: 1 })), straws = [edge(p, -w, 21.5, 2.5, '#ffffff', '#ff3b66'), edge(p, w, 21.5, 2.5, '#ffffff', '#ff3b66')], g = Geo.merge(straws); { const col = new Float32Array(g.attributes.position.count * 3); let o = 0; for (const q of straws) { col.set(q.attributes.color.array, o); o += q.attributes.color.array.length; } g.setAttribute('color', new T.BufferAttribute(col, 3)); } const rails = new T.Mesh(g, M); rails.castShadow = true; k.add(rails);
    // the milk itself runs from the top of the bend down to the end
    const q = { pts: p.pts.slice(), s: p.s }, n = p.pts.length; let i0 = 0; p.pts.forEach((v, i) => { if (v[2] > p.pts[i0][2]) i0 = i; }); q.pts = p.pts.slice(i0 - 4); q.s = p.s.slice(i0 - 4).map(v => v - p.s[i0 - 4]); const mU = { uT: U.t, uL: { value: q.s[q.s.length - 1] } }; gutter(q, [[-15, 2.6], [-9, 1.5], [0, 1.2], [9, 1.5], [15, 2.6]], k.own('milk', { uniforms: mU, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uT,uL;varying vec2 vU;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
void main(){float x=vU.x*2.-1.,y=vU.y;float n=vn(vec2(x*2.2+7.,y*.018-uT*2.4))*.6+vn(vec2(x*5.,y*.05-uT*4.2))*.4;float e=1.-smoothstep(.45,.95,abs(x)+(n-.5)*.7);float a=e*(.78+.22*n)*smoothstep(0.,10.,y)*(1.-.48*smoothstep(50.,90.,y)*(1.-smoothstep(250.,310.,y)));vec3 c=mix(vec3(.80,.86,1.),vec3(1.),smoothstep(.35,.62,n));gl_FragColor=vec4(c,a);}` }, T.ShaderMaterial), { order: 5 }); }

  /* ---- things on and around the bag ---- */
  // milk carton, standing where the slide begins its way down
  { const art = k.tex(256, 160, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let f = 0; f < 4; f++) { x.save(); x.translate(f * 64, 0); x.beginPath(); x.rect(0, 0, 64, h); x.clip(); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2aa7ff'); g.addColorStop(.42, '#1c6fe0'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 0); x.lineTo(64, 54); x.quadraticCurveTo(48, 78, 32, 60); x.quadraticCurveTo(16, 44, 0, 66); x.fill(); x.fillStyle = '#1a1420'; for (const [a, b, c, d] of [[10, 104, 11, 8], [50, 122, 13, 9], [30, 146, 10, 7], [60, 92, 7, 6], [2, 138, 7, 9]]) { x.beginPath(); x.ellipse(a, b, c, d, f + a, 0, TAU); x.fill(); } x.font = `25px ${PP.FONT}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 6; x.strokeStyle = '#0b2f7a'; x.strokeText('MILK', 32, 38); x.fillStyle = '#fff'; x.fillText('MILK', 32, 38); x.restore(); } });
    const P = [], V = [], I = [], hw = 19, H0 = 46, top = 66, q4 = [[-hw, hw], [hw, hw], [hw, -hw], [-hw, -hw]]; for (let f = 0; f < 4; f++) { const a = q4[f], b = q4[(f + 1) % 4], c = P.length / 3; P.push(a[0], 0, a[1], b[0], 0, b[1], b[0], H0, b[1], a[0], H0, a[1]); V.push(f / 4, 0, (f + 1) / 4, 0, (f + 1) / 4, .62, f / 4, .62); I.push(c, c + 1, c + 2, c, c + 2, c + 3); const d = P.length / 3; P.push(a[0], H0, a[1], b[0], H0, b[1], b[0], top, 0, a[0], top, 0); V.push(f / 4, .62, (f + 1) / 4, .62, (f + 1) / 4, 1, f / 4, 1); I.push(d, d + 1, d + 2, d, d + 2, d + 3); } P.push(-hw, top, -1.2, hw, top, -1.2, hw, top + 9, -1.2, -hw, top + 9, -1.2, -hw, top, 1.2, hw, top, 1.2, hw, top + 9, 1.2, -hw, top + 9, 1.2); V.push(...new Array(8).fill(0).flatMap(() => [.02, .98])); { const c = P.length / 3 - 8; I.push(c + 4, c + 5, c + 6, c + 4, c + 6, c + 7, c, c + 2, c + 1, c, c + 3, c + 2, c + 3, c + 7, c + 6, c + 3, c + 6, c + 2); }
    const box = Geo.raw(P, null, V, I).toNonIndexed(); box.computeVertexNormals(); const g = new T.Group(), m = new T.Mesh(box, k.own('carton', { map: art, roughness: .32, envMapIntensity: .9 })); m.castShadow = true; g.add(m); k.add(g, { x: 97, y: 208, h: 60, rx: -36, ry: 4, rz: 14 }); k.each((dt, t) => { m.rotation.z = Math.sin(t * 1.3) * .03 + k.hit('ramp:milk', .6) * Math.sin(t * 40) * .08; }); }
  // small lights in the dark corners
  for (const [x, y, r, a, c] of [[24, 190, 80, .8], [26, 320, 90, .7], [70, 100, 90, .7], [260, 26, 150, .7], [430, 60, 110, .7], [502, 320, 80, .7], [502, 640, 90, .6], [22, 700, 80, .8], [456, 700, 80, .8], [240, 760, 150, .5], [330, 200, 130, .5], [90, 420, 100, .5]]) k.bulb(x, y, { r, a, show: false, color: c || '#ff86b8' });
  // peppers that never went down properly
  k.stillPepper({ len: 66, r: 10, bend: .5, color: '#e02414', seed: 4 }, { x: 484, y: -4, h: 66, ry: 140, rz: 8 }); k.stillPepper({ len: 54, r: 11, bend: .3, color: '#3fae1e', seed: 9 }, { x: 546, y: 214, h: 58, ry: 236, rz: 12 }); k.stillPepper({ len: 58, r: 9.5, bend: -.4, color: '#e02414', seed: 6 }, { x: -22, y: 214, h: 56, ry: 74, rz: 6 });
  // the way out
  { const s2 = k.tex(192, 72, (x, w, h) => { x.fillStyle = '#063a1c'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8ffd8'; x.font = `700 62px ${PP.SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 74, 40); x.beginPath(); x.moveTo(160, 8); x.lineTo(184, 36); x.lineTo(168, 36); x.lineTo(168, 64); x.lineTo(152, 64); x.lineTo(152, 36); x.lineTo(136, 36); x.fill(); }), M = new T.MeshStandardMaterial({ map: s2, roughness: .3, emissive: '#ffffff', emissiveMap: s2, emissiveIntensity: .3 }), fr = k.gloss('#e8ecef', .3), b = new T.Mesh(new T.BoxGeometry(62, 24, 7), [fr, fr, fr, fr, M, fr]); b.castShadow = true; k.add(b, { x: 34, y: 84, h: 76, ry: -36, rx: -46 }); for (const u of [-18, 18]) k.still(Geo.cyl(2, 2, 26), k.metal(), { x: 34 + u * .81, y: 84 - u * .59, h: 48 }); k.each((dt, t) => { const lit = S().burp; M.emissiveIntensity = lit ? 1.5 + .9 * Math.sin(t * 9) : Math.sin(t * 31) > .97 ? .1 : .34; }); }
  // somebody swallowed a fork
  { const tin = [], M = k.metal('#eef1f5', .14); for (const u of [-7.5, -2.5, 2.5, 7.5]) tin.push(Geo.tube([[0, u, 0], [16, u, 1.5], [32, u * .96, 0], [40, u * .9, -2]], q => 1.9 - q * .5, 8)); tin.push(Geo.tube([[-3, 0, -1], [2, 0, 0]], 9.4, 4)); const palm = new T.SphereGeometry(1, 18, 10); palm.scale(13, 2.6, 10); palm.translate(-6, 0, 0); tin.push(palm); const hd = []; for (let i = 0; i <= 16; i++) { const q = i / 16; hd.push([-14 - q * 86, 0, 4 * Math.sin(q * 3)]); } const hg = Geo.tube(hd, q => 2.6 + 3.8 * step(.35, 1, q) - (q > .97 ? 2.4 : 0), 12); hg.scale(1, .55, 1); tin.push(hg); k.still(Geo.merge(tin), M, { x: 470, y: 58, h: 71, ry: 60, rz: -15 }); }

  /* ---- the boss: a Ghost Pepper. Red hot, see-through at the edges, with a tail instead of legs. ---- */
  { const g = new T.Group(), inn = new T.Group(), gU = { uT: U.t, uHit: { value: 0 }, uMad: { value: 0 } }; g.visible = false; k.add(g); g.add(inn);
    const skinM = k.mat('ghost', () => { const m = new T.MeshStandardMaterial({ color: '#ff3a14', roughness: .2, envMapIntensity: 1.2, transparent: true }); m.onBeforeCompile = q => { Object.assign(q.uniforms, gU); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uHit;varying float vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat kk=uv.x;vK=kk;transformed.z+=sin(kk*7.-uT*5.)*kk*kk*13.;transformed.y+=cos(kk*5.-uT*3.7)*kk*kk*6.;transformed.yz*=1.+uHit*.16*(1.-kk);'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT,uHit,uMad;varying float vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(vec3(.86,.03,.006),vec3(1.,.22,.01),smoothstep(.2,1.,vK));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.8),uHit*.75);').replace('#include <emissivemap_fragment>', '{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.8);totalEmissiveRadiance+=vec3(1.,.30,.04)*f*(.7+uMad*.9+.2*sin(uT*7.))+vec3(.5,.01,0.)*(.10+uMad*.3);diffuseColor.a*=mix(1.,.30,smoothstep(.45,1.,vK));}'); }; return m; });
    const body = new T.Mesh(Geo.pepper({ len: 104, r: 31, bend: .16, lobes: 3, lobe: .09, wrinkle: .035, tip: .07, shoulder: .30, fat: .82, seg: 44, sides: 30, seed: 8 }), skinM); body.rotation.y = -90 * DEG; body.position.z = -32; body.renderOrder = 4; const squat = new T.Group(); squat.scale.y = .74; squat.add(body); inn.add(squat);
    const stem = new T.Mesh(Geo.stem({ r: 25, len: 30, rise: .9, side: .5, thick: 1.1 }), k.gloss('#3f8f1e', .35)); stem.rotation.y = -90 * DEG; stem.position.z = -29; squat.add(stem);
    const face = new T.Group(); face.position.set(0, 13, -1); face.rotation.x = 24 * DEG; inn.add(face); const wh = new T.Mesh(join([[ball(1, 18), { x: -11, h: 10, y: -4, s: [9.6, 5.4, 11] }, '#fffbe8'], [ball(1, 18), { x: 11, h: 10, y: -4, s: [9.6, 5.4, 11] }, '#fffbe8']]), toon), pu = new T.Mesh(join([[ball(1, 12), { x: -9.5, h: 14.4, y: -2, s: [4, 2.2, 4.8] }, '#1a0408'], [ball(1, 12), { x: 9.5, h: 14.4, y: -2, s: [4, 2.2, 4.8] }, '#1a0408'], [ball(1, 8), { x: -10.8, h: 16, y: -4.2, s: 1.3 }, '#ffffff'], [ball(1, 8), { x: 8.2, h: 16, y: -4.2, s: 1.3 }, '#ffffff']]), toon), brow = [-1, 1].map(q => { const m = new T.Mesh(join([[rbox(19, 4.5, 6, 3), null, '#5a0a04']]), toon); m.position.set(q * 11, 14.5, -14); face.add(m); return m; });
    const teeth = [[rbox(27, 4, 13, 3), { h: 0 }, '#3a0206']]; for (let i = 0; i < 5; i++) { teeth.push([Geo.lathe([[0, -3.4], [2.9, 2.8], [0, 3.2]], 4), { x: -10 + i * 5, h: 2.2, y: -4.2, rx: 90, s: [1, 1, .5] }, '#fff6d8']); if (i < 4) teeth.push([Geo.lathe([[0, -3.2], [2.6, 2.6], [0, 3]], 4), { x: -7.5 + i * 5, h: 2.2, y: 4.2, rx: -90, s: [1, 1, .5] }, '#fff6d8']); } const mouth = new T.Mesh(join(teeth), toon); mouth.position.set(0, 12.6, 13); mouth.rotation.x = 14 * DEG; face.add(wh, pu, mouth);
    const hands = [-1, 1].map(q => { const m = new T.Mesh(join([[ball(8, 14), { s: [1, .8, 1.15] }, '#ff4a18'], [ball(3.6, 10), { x: -5, y: 7 }, '#ff6a24'], [ball(3.6, 10), { x: 1, y: 8.6 }, '#ff6a24'], [ball(3.4, 10), { x: 6, y: 6 }, '#ff6a24']]), toon); inn.add(m); return m; }), sh = shadow(40, .6); sh.position.y = .8; g.add(sh);
    const ring = new T.Mesh(Geo.quad(96, 96), new T.MeshBasicMaterial({ map: k.view.shadowDot, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#ff3a10', toneMapped: false })); ring.position.y = .9; ring.renderOrder = 1; g.add(ring); let seen = 0, die = 0;
    k.each((dt, t) => { const q = live('mover:ghost'), on = q.on; if (on) { seen = 1; die = 0; } else if (seen) { die += dt; if (die > .9) seen = 0; } g.visible = on || !!seen; if (!g.visible) return; const ph = q.phase || 1, hit = clamp(1 - (k.run.world.t - q.hitT) / .5, 0, 1), rise = on ? Math.min(1, q.rise) : 1, e = 1 - Math.pow(1 - rise, 3), gone = on ? 0 : Math.min(1, die / .9);
      g.position.set(q.x, 0, q.y - gone * 40); const z = (e + .25 * Math.sin(Math.PI * rise)) * (1 - gone * gone) * (1 + .03 * Math.sin(t * 6)); inn.scale.setScalar(Math.max(.01, z)); inn.position.y = 14 + 3 * Math.sin(t * 3.1) + gone * 60; inn.rotation.y = clamp(-(q.vx || 0) / 500, -.4, .4) + gone * 9 + hit * Math.sin(t * 46) * .16; gU.uHit.value = hit * hit; gU.uMad.value += ((ph - 1) * .5 - gU.uMad.value) * Math.min(1, dt * 3);
      const dx = clamp((eye.x - q.x) / 150, -1, 1) * 3.4, dy = clamp((eye.y - q.y) / 150, -1, 1) * 3.4; pu.position.set(dx, hit * 2, dy); wh.scale.setScalar(1 + hit * .22); mouth.scale.set(1 - hit * .35 + ph * .05, 1, (.62 + ph * .16 + hit * .9) * (1 + .08 * Math.sin(t * 9))); for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, b = brow[i], m = hands[i]; b.rotation.y = s * (.12 + ph * .16) * (hit > .2 ? -1.2 : 1); b.position.y = 14.5 + hit * 3; b.position.z = -14 - hit * 5 + ph; m.position.set(s * (40 + 3 * Math.sin(t * 4 + i)), 6 + 5 * Math.sin(t * 5 + i * 2), 6 + 7 * Math.cos(t * (3 + ph) + i * 2.4) - hit * 16); m.rotation.y = s * (.5 + .4 * Math.sin(t * 6 + i)); }
      ring.material.opacity = (.35 + .2 * ph + .15 * Math.sin(t * 8)) * (1 - gone); ring.scale.setScalar(1 + .12 * Math.sin(t * 5)); if (on && ph > 1 && Math.random() < dt * (ph === 3 ? 42 : 16)) k.view.puff(q.x + (Math.random() - .5) * 44, q.y - 26 + (Math.random() - .5) * 14, 34, (Math.random() - .5) * 20, -20, 70 + Math.random() * 60, 0, 26 + Math.random() * 20, .4 + Math.random() * .3, fireC[Math.random() * 2 | 0], .8, 40, -.6); }); }
  const fireC = [C('#ff5a14'), C('#ffc23a')];

  k.each((dt, t) => { U.t.value = t; const h = t * 1.15 % 1, b = Math.exp(-Math.pow((h - .08) / .05, 2)) + .7 * Math.exp(-Math.pow((h - .27) / .06, 2)); U.beat.value = b; k.giMat.opacity *= 1 + .35 * b; });
}

/* ================================================================== *
 *  THE DOT DISPLAY AND THE NOISES
 * ================================================================== */
const words = (d, e, y = 2, size = 'l') => { if (e && e.text) d.text(String(e.text), 64, y, { size: size === 'l' && String(e.text).length > 10 ? 'm' : size, align: 'c', v: 1, cut: true }); if (e && e.sub) d.text(String(e.sub), 64, 25, { size: 's', align: 'c', v: 1, cut: true }); };
/* the Ghost Pepper with a health bar. e.hp 0..1, e.phase 1..3, 4 = beaten, 5 = got away, e.hit = just hit, e.nap = asleep, that many tablets left */
PP.anim('l2-ghost', { ms: 1600, draw(d, t, k, e) {
  d.clear(); const ph = e.phase || 1, hp = e.hp == null ? 1 : e.hp, dead = ph === 4, away = ph === 5, nap = e.nap, hit = e.hit && t < .35, cx = 17 + (hit ? Math.sin(t * 70) * 3 : Math.sin(t * 5) * 1.5) + (away ? k * k * 120 : 0), cy = 13 + Math.sin(t * 4) + (dead ? k * -26 : 0);
  for (let y = -11; y <= 15; y++) { const w = y < 0 ? Math.sqrt(Math.max(0, 1 - (y / 11) ** 2)) * 11 : 11 * Math.pow(1 - y / 16, .8), x0 = Math.sin(y * .5 - t * 8) * Math.max(0, y) * .22; for (let x = -Math.round(w); x <= w; x++) if (!dead || Math.sin(x * 12.9 + y * 78.2) * .5 + .5 > k * 1.3) d.px(cx + x + x0, cy + y, Math.abs(x) > w - 1.6 ? .95 : .38 + (hit ? .4 : 0)); }
  d.rect(cx - 1, cy - 15, 2, 5, .7); for (const s of [-1, 1]) { if (dead) { d.line(cx + s * 5 - 2, cy - 4, cx + s * 5 + 2, cy, 1); d.line(cx + s * 5 + 2, cy - 4, cx + s * 5 - 2, cy, 1); } else if (nap) { const o = nap === 1 && s > 0 && t > .5; if (o) { d.circle(cx + 5, cy - 2, 2, 1, true); d.px(cx + 5, cy - 2, 0); } else for (let i = -2; i < 3; i++) d.px(cx + s * 5 + i, cy - 2 + (Math.abs(i) < 2 ? 1 : 0), 1); } else { d.circle(cx + s * 5, cy - 2, 3, 1, true); d.circle(cx + s * 4 + Math.sin(t * 3), cy - 2, 1, 0, true); d.line(cx + s * 9, cy - 8 + (hit ? -1 : 0), cx + s * 2, cy - 5 + (ph > 1 ? 1 : 0), 0); } }
  if (nap) { d.circle(cx, cy + 5, 1 + Math.sin(t * 5), 0, true); for (let i = 0; i < 3; i++) { const q = (t * .7 + i / 3) % 1; d.text('Z', cx + 10 + q * 9 + i, cy - 6 - q * 9, { size: 's', v: 1 - q }); } } else for (let i = -5; i <= 5; i++) d.px(cx + i, cy + 5 + (i & 1), 0); if (hit) for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 12 + t * 90; d.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .6, 1); }
  const x = 38, w = 86; if (e.text) d.text(String(e.text), x + w / 2, 3, { size: 'm', align: 'c', v: 1 }); if (nap) { for (let i = 0; i < 3; i++) d.circle(x + w / 2 - 16 + i * 16, 16, 4, i < nap ? .9 : .2, i < nap); } else if (!dead && !away) { d.rect(x, 14, w, 7, .5); d.rect(x + 1, 15, w - 2, 5, 0); const n = Math.round((w - 4) * hp); if (n > 0) d.rect(x + 2, 16, n, 3, hit && Math.floor(t * 20) & 1 ? 1 : .85); for (const q of [1 / 3, 2 / 3]) d.rect(x + 1 + Math.round((w - 2) * q), 15, 1, 5, .25); } if (e.sub) d.text(String(e.sub), x + w / 2, dead || away ? 17 : 25, { size: 's', align: 'c', v: .85 });
} });
/* the acid: rises (or drains away with e.ebb), with waves and bubbles */
PP.anim('l2-acid', { ms: 1800, draw(d, t, k, e) {
  d.clear(); const lv = e.ebb ? 14 + k * 22 : 34 - Math.min(1, k * 1.7) * 22; for (let x = 0; x < 128; x++) { const y0 = lv + Math.sin(x * .13 + t * 4) * 1.8 + Math.sin(x * .31 - t * 6) * 1.1; for (let y = Math.max(0, Math.ceil(y0)); y < 32; y++) d.px(x, y, y - y0 < 1.4 ? .95 : .16 + .12 * Math.sin(x * .2 + y * .7 - t * 5)); } for (let i = 0; i < 12; i++) { const x = i * 41 % 126, y = 32 - ((t * (14 + i % 5 * 5) + i * 9) % 34); if (y > lv + 2) d.circle(x + Math.sin(t * 5 + i) * 1.5, y, 1 + i % 3 * .6, .8, false); }
  words(d, e, 5);
} });
/* B U R P in balloons. e.got: which letters are lit, e.now: the one just won, e.lit: all four */
PP.anim('l2-letters', { ms: 1400, draw(d, t, k, e) {
  d.clear(); const all = e.lit, big = all && t > .5; if (big) { const s = Math.floor(t * 9) & 1; for (let i = 0; i < 26; i++) { const x = 6 + i * 5, y = (i * 17 + t * -40) % 32; d.circle(x, y < 0 ? y + 32 : y, 1 + i % 3, .22, false); } words(d, e, 5 + (s ? 0 : 1)); return; }
  'BURP'.split('').forEach((c, i) => { const on = (e.got || 0) >> i & 1, now = e.now === i, x = 22 + i * 28, hop = now ? Math.abs(Math.sin(t * 9)) * 4 * (1 - k) : 0, y = 11 - hop; d.circle(x, y, 10, on ? (now && Math.floor(t * 12) & 1 ? 1 : .55) : .2, on); if (on) d.circle(x, y, 10, 1, false); d.text(c, x, y - 6, { size: 'l', align: 'c', v: on ? 1 : .35, cut: on }); }); d.text((e.text || '') + ' ' + (e.sub || ''), 64, 26, { size: 's', align: 'c', v: .85 });
} });
/* seeds going down the plughole. e.n of e.of */
PP.anim('l2-seed', { ms: 1500, draw(d, t, k, e) {
  d.clear(); const cx = 24, cy = 15; for (let i = 0; i < 150; i++) { const q = i / 150, a = q * 16 - t * 7, r = 2 + q * 21; d.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .62, .15 + .4 * q * (Math.sin(i * .7) > 0 ? 1 : .4)); } const q = Math.min(1, t * 1.5), a = q * 11, r = 23 * (1 - q); if (q < 1) { d.circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .62, 2.6 - q, 1, true); } else if (t < .95) d.circle(cx, cy, (t - .66) * 60, .9, false);
  if (e.text) d.text(String(e.text), 88, 4, { size: String(e.text).length > 13 ? 's' : 'm', align: 'c', v: 1 }); if (e.sub) d.text(String(e.sub), 88, 24, { size: 's', align: 'c', v: .8 }); for (let i = 0; i < (e.of || 0); i++) { const on = i < e.n, y = on && i === e.n - 1 ? 16 - Math.abs(Math.sin(t * 8)) * 3 * (1 - k) : 16; d.circle(76 + i * 12, y, 3, on ? 1 : .3, on); }
} });
/* the finale: the whole screen burns */
PP.anim('l2-heartburn', { ms: 2400, draw(d, t, k, e) {
  d.clear(); for (let x = 0; x < 128; x++) { const h = 13 + 7 * Math.sin(x * .19 + t * 9) + 5 * Math.sin(x * .43 - t * 13) + 4 * Math.sin(x * 1.1 + t * 17); for (let y = 0; y < h; y++) d.px(x, 31 - y, Math.max(.08, .75 * (1 - y / h))); } const b = 1 + .16 * Math.max(0, Math.sin(t * 7)); for (const s of [0, 1]) { const cx = s ? 116 : 12; for (let y = -7; y < 8; y++) for (let x = -8; x < 9; x++) { const u = x / 7 / b, v = -y / 7 / b, q = u * u + v * v - .55; if (q * q * q - u * u * v * v * v < 0) d.px(cx + x, 11 + y, .95); } } words(d, e, 6);
} });

/* Wet, rubbery and rude. Some borrow a knock from the machine itself (a.hit), if it is there. */
const own = (a, n, o) => { if (a.hit) a.hit(n, o); };
PP.sound('l2/bump', (a, o) => { const p = 1 + Math.random() * .35, v = Math.min(1, .6 + (o.v || 0) / 3500); a.tone({ f: 215 * p, f2: 76 * p, dur: .18, type: 'sine', v: .55 * v }); a.tone({ f: 118 * p, f2: 430 * p, dur: .13, type: 'triangle', v: .3 * v, delay: .05, vib: { f: 19, d: .1 } }); a.noise({ dur: .07, f: 720 * p, f2: 260, q: 3, type: 'bandpass', v: .35 * v }); own(a, 'squish', { v: .5 * v, rate: p }); });
PP.sound('l2/sling', (a, o) => { a.noise({ dur: .08, f: 1500, f2: 400, q: 1.4, type: 'bandpass', v: .8 }); a.tone({ f: 380, f2: 130, dur: .11, type: 'square', v: .2 }); a.tone({ f: 150, f2: 84, dur: .09, type: 'sine', v: .4 }); own(a, 'flesh', { v: .6, rate: 1.2 }); });
PP.sound('l2/spin', (a, o) => { const p = .88 + Math.random() * .34; a.tone({ f: 236 * p, f2: 345 * p, dur: .075, type: 'sine', v: .4, vib: { f: 34, d: .12 } }); a.noise({ dur: .035, f: 950 * p, q: 6, type: 'bandpass', v: .3 }); });
PP.sound('l2/target', (a, o) => { a.tone({ f: 620, f2: 180, dur: .08, type: 'triangle', v: .6 }); a.noise({ dur: .05, f: 2600, q: 1, type: 'bandpass', v: .42 }); a.noise({ dur: .6, f: 5200, f2: 7600, q: .8, type: 'highpass', v: .09, attack: .04, delay: .05 }); });
PP.sound('l2/hole', (a, o) => { for (let i = 0; i < 6; i++) a.tone({ f: 340 - i * 38, f2: 590 - i * 58, dur: .09, type: 'sine', v: .56 - i * .06, delay: i * .105 }); a.noise({ dur: .65, f: 480, f2: 170, q: 2, type: 'bandpass', v: .36 }); });
PP.sound('l2/mover', (a, o) => { a.tone({ f: 780, f2: 290, dur: .32, type: 'sawtooth', v: .3, vib: { f: 24, d: .07 } }); a.tone({ f: 392, f2: 146, dur: .34, type: 'square', v: .17, vib: { f: 21, d: .06 } }); a.noise({ dur: .08, f: 1100, q: 1, type: 'bandpass', v: .45 }); a.tone({ f: 140, f2: 70, dur: .15, type: 'sine', v: .4 }); });
PP.sound('l2/ramp:milk', (a, o) => { for (let i = 0; i < 8; i++) a.tone({ f: 290 + i * 58, f2: 410 + i * 76, dur: .075, type: 'sine', v: .4, delay: i * .072 }); a.noise({ dur: .6, f: 900, f2: 1900, q: 1.5, type: 'bandpass', v: .16 }); });
PP.sound('l2/hic', (a, o) => { a.tone({ f: 250, f2: 900, dur: .08, type: 'square', v: .28 }); a.tone({ f: 520, f2: 1120, dur: .065, type: 'sine', v: .56, delay: .02 }); a.noise({ dur: .03, f: 2200, q: 2, type: 'bandpass', v: .26, delay: .08 }); a.tone({ f: 175, f2: 108, dur: .13, type: 'sine', v: .34, delay: .14 }); });
})();
