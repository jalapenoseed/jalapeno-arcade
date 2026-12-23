/* Pepper Pinball, level 1: MEGA COOK. The hottest kitchen alive.
 *
 *   build   the layout            rules   what you are cooking
 *   paint   the playfield         dress   pots, pans, peppers and fire
 *
 * The whole table in one line: drop the four ingredients, turn up the heat, shoot the pot.
 */
(function () {
'use strict';
const PP = globalThis.PP, DEG = Math.PI / 180, TAU = Math.PI * 2;

/* numbers the layout, the painting and the 3D share */
const POT = { x: 236, y: 346, r: 49, rad: 6 }, BANK = 81, HATCH = { x: 156, y: 402, r: 22 }, AVO = { x: 405, y: 458, r: 15, ax: .1, ay: -.995 };
const PANS = { pot: [190, 188], pan: [286, 188], kettle: [237, 264] }, PAN_R = 24;
const ING = ['tomato', 'onion', 'garlic', 'lime'], ING_COL = ['#e2301e', '#a03a78', '#f4ead6', '#6cbf2c'];
const RECIPE = [
  { name: 'JALAPEÑO', color: '#38ff18', pts: 25000, need: .75 },
  { name: 'HABANERO', color: '#ff8c00', pts: 35000, need: .95 },
  { name: 'GHOST', color: '#fff0dc', pts: 50000, need: 1.15 },
  { name: 'REAPER', color: '#ff1408', pts: 75000, need: 1.4 },
];
const pol = (r, a) => [260 + r * Math.cos(a * DEG), 260 + r * Math.sin(a * DEG)]; // a point on the round top
const PUFF = [[164, 521, 24], [200, 511, 26], [236, 506, 28], [272, 511, 26], [308, 521, 24]]; // the five puffs of the chef's hat. Each carries a letter of H-A-T-C-H
/* where each ingredient stands: a gentle arc in front of the pot, so hits glance off to the sides */
const bank = i => { const p = a => [POT.x + Math.cos(a * DEG) * BANK, POT.y + Math.sin(a * DEG) * BANK], a = p(133 - i * 21.5), b = p(111.5 - i * 21.5), k = .04; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]; };

/* every light on the table. The layout lights them, the painting puts a dark plate behind each so they show on a bright field */
const RED = '#ff1c08', AMBER = '#ffa800', LIME = '#38ff18', LAMPS = [];
{
  const lamp = (id, x, y, o) => LAMPS.push(Object.assign({ id, x, y, plate: 4.4 }, o)), arrow = (id, x, y, rot, s, color) => lamp('a-' + id, x, y, { shape: 'arrow', rot, s, color });
  arrow('loop', 23, 512, -92, 10.5, AMBER); arrow('left', 129, 489, -107, 11.5, RED); arrow('hatch', 164, 463, -98, 9.5, LIME); arrow('pot', 236, 459, -90, 12.5, '#ffd000'); arrow('right', 350, 491, -79, 11.5, RED); arrow('avo', 390, 489, -62, 7.5, LIME); arrow('lane', 456, 512, -88, 10.5, AMBER);
  for (let i = 0; i < 3; i++) { lamp('hot' + i, 220 + i * 42, 117, { s: 12, color: RED, text: 'HOT'[i], textSize: 19 }); lamp('swarm' + i, 86, 571 + i * 34, { s: 12, color: RED, text: '' + (i + 1), textSize: 19 }); lamp('loop' + i, 386, 571 + i * 34, { s: 12, color: AMBER, text: (i + 2) + 'X', textSize: 15 }); }
  for (let i = 0; i < 5; i++) { lamp('heat' + i, 316.5, 435 - i * 19.5, { shape: 'rect', s: 9, color: ['#ffb400', '#ff8400', '#ff5a00', '#ff3000', '#ff0c00'][i], text: '!TAEH'[i], textSize: 15, plate: 0 }); // fills from the bottom and spells HEAT!
    lamp('hatch' + i, PUFF[i][0], PUFF[i][1], { s: 12, color: LIME, text: 'HATCH'[i], textSize: 20 }); }
  RECIPE.forEach((r, i) => lamp('rec' + i, 160 + i * 48, 750 + [0, 6, 6, 0][i], { shape: 'pepper', s: 13, rot: [8, 3, -3, -8][i], color: r.color, plate: 2 }));
  lamp('blitz', 238, 205, { shape: 'star', s: 14, color: '#ffd000', text: '2X', textSize: 14 }); lamp('mega', 236, 653, { shape: 'none', s: 15, color: RED }); // the chef's nose: it glows when the finale is ready
  lamp('go', 239, 936, { s: 14, color: LIME, text: 'GO', textSize: 16 }); lamp('inL', 59, 779, { s: 8.5, color: LIME }); lamp('inR', 419, 779, { s: 8.5, color: LIME });
}

/* ================================================================== *
 *  THE LAYOUT
 *  A fan of seven shots, left to right:
 *    LOOP   left ramp   HATCH   THE POT   right ramp   AVOCADO   H-O-T lane
 * ================================================================== */
function build(t) {
  t.shell(); t.lower({ gap: 32, out: 31, nose: 13 });
  t.lane({ top: 214, gateY: null }); t.gate('lane', 481, 214, 481, 112, { from: 180, mat: 'dead' }); // upright, so a ball coming round the top runs straight down the right side

  /* the LOOP: up the left wall, through the grinder, round the top, down the right */
  t.wall([[54, 467], [47, 440], [47, 260]], { rad: 3 }); t.arc(260, 260, 213, -180, -112, { rad: 3 });
  t.spin('grind', ...pol(217, -150), ...pol(259, -150));
  { const [x, y] = pol(238, -136); t.roll('loop', x, y, { w: 44, angle: -136 }); }
  t.gate('top', ...pol(215, -112), ...pol(261, -112), { from: 0 }).cols[0].mat = { e: .25, mu: .05 }; // a plunged ball stops here and drops into H-O-T: the harder the pull, the further right it lands

  /* H-O-T, and the roof that carries a missed plunge to the right lane */
  t.wall([[180, 62], [199, 74], [199, 112]], { rad: 4, id: 'd0' });
  t.wall([[241, 72], [241, 112]], { rad: 4, id: 'd1' }); t.wall([[283, 72], [283, 112]], { rad: 4, id: 'd2' });
  t.wall([[325, 112], [325, 88], [336, 74], [428, 190], [428, 440], [421, 466]], { rad: 3, id: 'd3' });
  ['h', 'o', 't'].forEach((n, i) => { t.roll(n, 220 + i * 42, 86, { w: 36 }); });

  /* the stove */
  for (const [n, p] of Object.entries(PANS)) t.bump(n, p[0], p[1], PAN_R);
  t.wall([[199, 112], [150, 138], [131, 175], [127, 300], [124, 378], [143, 438]], { rad: 3 });
  t.wall([[325, 112], [340, 140], [347, 175], [347, 300], [349, 380], [333, 443]], { rad: 3 });

  /* left ramp: the sauce chute. right ramp: the chile line */
  t.wall([[84, 459], [71, 392], [70, 300]], { rad: 3 });
  t.ramp('left', { in: [83, 443, 138, 427], path: [[111, 432, 0], [100, 392, 9], [96, 350, 20], [92, 300, 40], [80, 255, 58], [52, 232, 64], [27, 255, 62], [20, 310, 57], [21, 430, 46], [32, 600, 31], [58, 712, 22]], look: 'clear', color: '#d8241c' });
  t.wall([[387, 456], [391, 392], [391, 300]], { rad: 3 });
  t.ramp('right', { in: [335, 428, 389, 440], path: [[363, 433, 0], [371, 392, 9], [374, 350, 20], [379, 300, 40], [391, 256, 58], [420, 234, 64], [448, 256, 62], [457, 310, 57], [456, 430, 46], [446, 600, 31], [420, 712, 22]], look: 'wire', posts: false });

  /* the pot, with the four ingredients standing in front of it */
  { const rim = t.arc(POT.x, POT.y, POT.r, 137, 403, { rad: POT.rad, h: 34, id: 'rim' }), soft = { e: .08, mu: .1 }; rim.cols[1].mat = rim.cols[2].mat = soft; } t.hole('pot', POT.x, POT.y, { r: 30, hold: .9, eject: { a: 83, v: 760, j: 40, ja: 3 } });
  t.zone('sauce', { x: POT.x, y: POT.y, r: 45, force(b, dt, w) { if (b.skip && w.t < b.skipT) return; const k = 1 - 45 * dt; b.vx = b.vx * k + (POT.x - b.x) * 340 * dt; b.vy = b.vy * k + (POT.y - b.y) * 340 * dt; } }); // thick sauce: what goes in the pot stays in the pot
  for (const s of [-1, 1]) { t.wall([[POT.x + s * 52, POT.y], [POT.x + s * 52, POT.y + 59]], { rad: 3, id: s < 0 ? 'cheekL' : 'cheekR' }); t.wall([[POT.x + s * 52, POT.y + 59], [POT.x + s * 36, POT.y + 34]], { rad: 3, mat: 'dead', id: s < 0 ? 'lipL' : 'lipR' }); } // the lips are cloth: a ball that touches one slides in
  ING.forEach((n, i) => t.target(n, ...bank(i), { drop: true, color: ING_COL[i] }));

  /* the way down */
  t.hole('hatch', HATCH.x, HATCH.y, { r: HATCH.r, cap: 4600, on: false, hold: 1, eject: { a: -80, v: 930, j: 60, ja: 4 } });

  /* the salt, and an avocado on a spring */
  t.target('salt', 57, 473, 80, 466, { color: '#f4ead6' });
  t.mover('avo', { x: AVO.x, y: AVO.y, r: AVO.r, mat: 'wood', color: '#7ccf2a', s: 0, w: 0, was: -9, update(m, dt) { // on a spring: a hit drives it up its slot, then it pops back
    if (m.hitT !== m.was) { m.was = m.hitT; m.w = 620; } if (!m.w && !m.s) return; m.w -= (m.s * 900 + m.w * 9) * dt; m.s += m.w * dt; if (m.s > 26) { m.s = 26; m.w *= -.3; } if (m.s <= 0) { m.s = 0; m.w = m.w < -90 ? -m.w * .35 : 0; } m.x = m.x0 + m.s * AVO.ax; m.y = m.y0 + m.s * AVO.ay; } });
  t.roll('right', 454, 400, { w: 46 });
  t.zone('mat', { poly: [[431, 190], [482, 190], [482, 470], [431, 470]], force(b, dt) { if (b.vy > 620) { b.vy -= (b.vy - 620) * 9 * dt; b.vx *= 1 - 5 * dt; } } }); // a rubber mat: takes the sting out of a ball coming down, so a good LOOP is handed to the right flipper

  for (const l of LAMPS) t.lamp(l.id, l.x, l.y, l);

  /* the islands behind the ramp mouths are solid: plug them so nothing can ever be inside */
  for (const [x, y, r] of [[61, 440, 8], [60, 412, 8], [60, 384, 8], [60, 356, 8], [60, 328, 8], [62, 300, 10], [100, 385, 10], [98, 355, 14], [98, 320, 16], [96, 285, 18], [66, 268, 14], [68, 235, 16], [100, 246, 18], [82, 200, 18], [112, 208, 14], [106, 172, 18], [106, 146, 14], [134, 140, 14], [152, 108, 14], [178, 90, 12], [184, 112, 8],
    [409, 428, 9], [409, 400, 8], [370, 385, 10], [370, 355, 14], [370, 320, 16], [370, 285, 18], [370, 245, 18], [370, 205, 18], [366, 165, 16], [350, 130, 10], [340, 105, 8], [410, 350, 14], [410, 315, 14], [410, 280, 14], [408, 245, 16], [404, 210, 16], [390, 180, 12]]) t.post(x, y, r, { hidden: true });
}

/* ================================================================== *
 *  THE RULES
 *  S (g.state) is everything the table remembers. dress() reads it to move the kitchen.
 * ================================================================== */
const SAUCE = 430, LOOP_T = 5.5, BLITZ_T = 25; // how fast a ball slides down a ramp; seconds to chain the next LOOP shot; seconds of BLITZ
const X4 = [0, 0, 2500, 5000, 10000]; // what LOOP x2, x3, x4 pay
const nice = n => Math.round(n).toLocaleString('en-US');

function rules(g) {
  const G = g.game, S = g.state; let dirty = true;
  Object.assign(S, {
    ing: [0, 0, 0, 0], heat: 0, cook: 0, round: 1, cooked: 0, show: '',            // the recipe on the go. show: 'cook' or 'mega' while the pot performs
    ramps: 0, need: 3, swarm: 0, jackpot: 0, lit2: [0, 0], super: 0, sum: 0,           // SWARM. lit2: which ramps still hold a jackpot
    hot: [0, 0, 0], skill: -1, skillT: 0, blitz: 0,                                    // H-O-T and BLITZ
    loopN: 0, loopT: 0, hatch: 0, open: 0, side: 0, pop: -9, lit: 0, mega: 0,          // LOOP, HATCH, MEGA COOK (0 no, 1 waiting in the pot, 2 running)
    gaveExtra: 0, saving: false,
  });
  const n = { ramps: 0, loops: 0, avos: 0, recipes: 0, bumps: 0 }; // this ball, for the bonus

  /* small helpers. A tilted ball scores nothing. */
  const on = (ev, fn) => g.on(ev, e => { if (!G.tilted) fn(e); });
  const say = (text, sub, anim, ms = 1400, pri = 4) => g.dmd({ text, sub, anim, ms, pri });
  const big = (v, x, y, label) => { const got = g.score(v); g.score(0, { x, y, big: true, label: label || nice(got) }); return got; };
  const many = () => S.swarm || S.mega === 2, ready = () => S.ing.every(Boolean) && S.heat >= 1, left = () => 4 - S.ing.reduce((a, b) => a + b, 0);
  const song = () => g.music(S.mega === 2 ? 'l1-mega' : S.swarm ? 'l1-swarm' : S.blitz > 0 ? 'l1-blitz' : 'l1');
  const look = () => { dirty = true; };
  /* ingredients still wanted stand up; during SWARM and MEGA COOK the pot stays open */
  const bankUp = () => { if (!many() && S.mega !== 1 && !S.show) g.raise(ING.filter((_, i) => !S.ing[i])); look(); };
  const bankDown = () => { g.drop(ING); look(); };
  /* the trapdoor waits while there is more than one ball */
  const lid = () => { S.lit = S.open && !many() ? 1 : 0; g.enable('hole:hatch', !!S.lit); look(); };

  /* ---- the next thing to do: words for the display, arrows for the table ---- */
  const goal = () => {
    if (S.mega === 2) return ['MEGA COOK! HIT IT ALL', []];
    if (S.swarm) return S.super ? ['SUPER: SHOOT THE POT', ['pot']] : S.lit2[0] && S.lit2[1] ? ['SWARM! SHOOT A RAMP', ['left', 'right']] : ['NOW THE OTHER RAMP', [S.lit2[0] ? 'left' : 'right']];
    if (S.skill >= 0) return ['SKILL SHOT: LANE ' + 'HOT'[S.skill], []];
    if (S.lit) return ['SHOOT THE HATCH', ['hatch']];
    if (S.mega === 1) return ['POT: START MEGA COOK', ['pot']];
    const k = left(); if (k > 1) return ['HIT ' + k + ' INGREDIENTS', ['pot']];
    if (k === 1) return ['HIT THE ' + ING[S.ing.indexOf(0)].toUpperCase(), ['pot']];
    if (S.heat < 1) return ['TURN UP THE HEAT ' + Math.floor(S.heat * 100) + '%', ['loop', 'lane']];
    return ['SHOOT THE POT', ['pot']];
  };
  const status = () => S.blitz > 0 && !many() && G.t % 4 < 1.6 ? 'BLITZ! 2X FOR ' + Math.ceil(S.blitz) : goal()[0];

  /* ---- every light on the table follows from S. Called only when something changed. ---- */
  const ARROWS = ['loop', 'left', 'hatch', 'pot', 'right', 'avo', 'lane'];
  const lamps = () => {
    const [, at] = goal(), M = S.mega === 2, combo = S.loopN > 0 && S.loopT > 0 && !many();
    for (const a of ARROWS) {
      let m = 'off', c = null; if (M) { m = a === 'pot' ? 'fast' : 'blink'; c = a === 'pot' ? '#ffffff' : null; } else if (at.includes(a)) { m = 'fast'; if (S.swarm) c = S.super ? '#ffffff' : '#ff3018'; }
      else if (combo && (a === 'left' || a === 'right' || a === 'loop' || a === 'lane')) { m = 'blink'; c = '#ff9a1a'; }
      else if ((a === 'left' || a === 'right') && !S.swarm && S.need - S.ramps === 1) m = 'pulse'; g.lamp('a-' + a, m, c);
    }
    for (let i = 0; i < 3; i++) { g.lamp('hot' + i, M ? 'pulse' : S.skill === i ? 'fast' : S.blitz > 0 ? 'blink' : S.hot[i] ? 'on' : 'off', S.skill === i ? '#fff2a0' : null); g.lamp('swarm' + i, M ? 'on' : S.swarm ? 'blink' : S.need - S.ramps <= 2 - i ? 'on' : S.need - S.ramps === 3 - i ? 'pulse' : 'off'); g.lamp('loop' + i, M ? 'on' : combo && S.loopN >= i + 2 ? 'on' : combo && S.loopN === i + 1 ? 'blink' : 'off'); }
    for (let i = 0; i < 5; i++) { g.lamp('heat' + i, M ? 'pulse' : S.heat >= (i + 1) / 5 - .001 ? (S.heat >= 1 ? 'pulse' : 'on') : 'off'); g.lamp('hatch' + i, M ? 'on' : S.lit ? 'blink' : S.open ? 'dim' : i < S.hatch ? 'on' : 'off'); }
    for (let i = 0; i < 4; i++) g.lamp('rec' + i, M ? 'blink' : i < S.cook ? 'on' : i === S.cook && S.mega === 0 ? (ready() ? 'fast' : 'pulse') : 'off');
    g.lamp('blitz', M ? 'on' : S.blitz > 0 ? 'blink' : 'off'); g.lamp('mega', M ? 'pulse' : S.mega === 1 ? 'blink' : 'off'); g.lamp('go', S.saving ? 'blink' : 'off');
    g.lamp('inL', M || !S.open && !many() && S.side === 0 ? 'on' : 'off'); g.lamp('inR', M || !S.open && !many() && S.side === 1 ? 'on' : 'off');
  };

  /* ================= COOKING ================= */
  const warm = (k, hush) => { if (many() || S.mega || S.show || S.heat >= 1) return; const was = S.heat; S.heat = Math.min(1, S.heat + k / RECIPE[S.cook].need); if (Math.floor(was * 5) !== Math.floor(S.heat * 5)) look(); if (S.heat >= 1 && !hush) { g.sfx('sizzle'); say('IT IS HOT', left() ? 'NOW THE INGREDIENTS' : 'SHOOT THE POT', 'flames', 1400, 5); g.lights('up', 700, '#ff5a16'); if (!left()) g.sfx('lock'); } };
  const add = (i, e) => { // an ingredient goes in the pot
    if (S.ing[i]) return; S.ing[i] = 1; const k = left(); warm(.05); look(); g.sfx('chop'); g.burst('splash', e.x, e.y, { color: ING_COL[i], n: 16, speed: 1.1 }); g.score(1000, { x: e.x, y: e.y - 14 });
    if (k) say(ING[i].toUpperCase(), k === 1 ? 'ONE MORE' : k + ' TO GO', 'l1-chop', 1100, 4); else { say('ALL IN', S.heat >= 1 ? 'SHOOT THE POT' : 'NOW TURN UP THE HEAT', 'l1-chop', 1500, 5); g.sfx('lock'); g.lights('up', 600, '#ffd21f'); }
  };
  ING.forEach((k, i) => on('target:' + k, e => { if (many() || S.mega) { g.score(1000, e); return; } add(i, e); }));

  const hide = b => { if (b) b.hidden = true; };
  const cook = e => {
    const r = RECIPE[S.cook], quick = many(), v = r.pts * S.round; S.show = 'cook'; S.cook++; S.cooked++; n.recipes++; S.ing = [0, 0, 0, 0]; S.heat = 0; look();
    g.hold('pot', quick ? 1.2 : 3); g.sfx('boil'); g.burst('bubbles', POT.x, POT.y, { n: 20, color: '#ff6a3a' }); say(r.name, 'COOKING', 'l1-cook', 1500, 7); hide(e.ball); const got = g.score(v);
    const boom = () => {
      g.score(0, { x: POT.x, y: POT.y - 20, big: true, label: nice(got) }); say(r.name + ' SAUCE', nice(got), 'explode', 1900, 7); g.sfx('award'); g.shake(1.1); g.flash(POT.x, POT.y, r.color, 330, 500); g.lights('out', 900, r.color);
      g.burst('fire', POT.x, POT.y - 8, { n: 34, h: 30 }); g.burst('splash', POT.x, POT.y, { n: 34, color: r.color, speed: 1.5, h: 30 }); g.burst('seeds', POT.x, POT.y, { n: 18, speed: 1.4 });
      if (S.cook === 3 && !S.gaveExtra) { S.gaveExtra = 1; g.after(.9, () => g.extraBall()); }
      if (S.cook === 4) { S.mega = 1; g.after(quick ? .3 : 1.2, () => { say('MEGA COOK', 'READY. SHOOT THE POT', 'l1-mega', 3400, 7); g.sfx('fanfare'); }); }
      look();
    };
    g.after(quick ? .5 : 1.5, boom);
  };
  const taste = e => { // the pot, before the recipe is ready
    g.score(2500, { x: e.x, y: e.y - 10 }); g.sfx('bubble'); g.burst('splash', e.x, e.y, { n: 14, color: '#e0281a' }); const i = S.ing.indexOf(0);
    if (i >= 0) { S.ing[i] = 1; g.drop(ING[i]); look(); say('GOOD SOUP', ING[i].toUpperCase() + ' ADDED', 'chef', 1500, 4); } else { warm(.25, true); if (ready()) cook(e); else say('NEEDS HEAT', 'HIT THE BURNERS', 'flames', 1500, 4); } // a taste warms it too, and may be all it needed
  };
  on('hole:pot', e => {
    if (S.mega === 2) { jackpot(100000, e, 'pot'); g.hold('pot', .7); return; }
    if (S.mega === 1 && !S.swarm) { startMega(e); return; }
    if (S.swarm && S.super) { superJackpot(e); return; }
    if (S.mega === 0 && ready()) { cook(e); return; }
    if (S.swarm) { g.score(5000, { x: e.x, y: e.y - 10 }); g.sfx('bubble'); g.hold('pot', .5); return; }
    taste(e);
  });
  g.on('hole:pot:out', e => { if (e.ball) e.ball.hidden = false; if (S.show) { S.show = ''; look(); } g.burst('splash', POT.x, POT.y + 20, { n: 12, color: '#e0281a' }); g.after(1.1, bankUp); });

  /* the burners and the grinder make heat */
  on(['bump:pot', 'bump:pan', 'bump:kettle'], e => { n.bumps++; if (S.mega === 2) { S.sum += g.score(1500 * S.round, { x: e.x, y: e.y - 20 }); return; } g.score(S.heat >= 1 ? 400 : 250, { x: e.x, y: e.y - 20 }); warm(.055); });
  on('spin:grind', () => { if (S.mega === 2) S.sum += g.score(500 * S.round); else { g.score(100); warm(.022); } });
  on(['sling:L', 'sling:R'], () => g.score(110));
  on('target:salt', e => { if (S.mega === 2) { jackpot(15000, e, 'salt'); return; } g.score(750, { x: e.x, y: e.y - 12 }); g.burst('seeds', e.x, e.y, { n: 8, color: '#ffffff', speed: .6 }); if (S.heat < 1 && !S.mega && !S.swarm) { warm(.1); if (S.heat < 1) say('SALT', 'HEAT ' + Math.floor(S.heat * 100) + '%', 'l1-heat', 900, 3); } });

  /* ================= THE AVOCADO ================= */
  on('mover:avo', e => {
    if (e.v < 120) return; n.avos++; g.sfx('squish'); g.burst('splash', e.x, e.y - 14, { n: 18, color: '#a8d84a', speed: 1.2 });
    if (S.mega === 2) { jackpot(25000, e, 'avo'); return; } g.score(2500, { x: e.x, y: e.y - 16 }); if (many()) return; say('GUACAMOLE', 'HATCH LETTER', 'l1-guac', 1200, 4); letter();
  });

  /* ================= LOOP: chain ramps and orbits ================= */
  const coolLoop = () => { if (S.loopN || S.loopT > 0) { S.loopN = 0; S.loopT = 0; g.heat(0); look(); } };
  const loop = e => {
    if (many()) return; S.loopN = S.loopT > 0 ? Math.min(4, S.loopN + 1) : 1; S.loopT = LOOP_T; g.heat((S.loopN - 1) / 3); look(); if (S.loopN < 2) return;
    g.score(X4[S.loopN], { x: e.x, y: e.y - 34, big: true, label: 'LOOP x' + S.loopN }); const i = S.mega || S.show ? -1 : S.ing.indexOf(0); if (i >= 0) { S.ing[i] = 1; g.drop(ING[i]); g.sfx('chop'); } // a combo tosses an ingredient in the pot
    say('LOOP ×' + S.loopN, i >= 0 ? ING[i].toUpperCase() + ' TOSSED IN' : nice(X4[S.loopN] * g.mult), 'loop', 1500, 5); g.sfx('bonus', { n: S.loopN }); g.burst('fire', e.x, e.y, { n: 6 + S.loopN * 5, h: 30 }); g.lights('spin', 700, '#ff7a1a');
  };
  on('roll:loop', e => { if (e.ball && e.ball.vx <= 0) return; n.loops++; if (S.mega === 2) { jackpot(50000, e, 'loop'); return; } g.score(2500, { x: 60, y: 200 }); loop({ x: 80, y: 190 }); });
  on('roll:right', e => { if (!e.up) return; if (S.mega === 2) { jackpot(25000, e, 'lane'); return; } g.score(1500, { x: e.x - 10, y: e.y }); loop(e); });

  /* ================= RAMPS, SWARM ================= */
  g.on(['ramp:left:in', 'ramp:right:in'], e => { const b = e.ball, v = Math.hypot(b.vx, b.vy); if (v > 900 && b.vs < v * .85) b.vs = v * .85; }); // the side walls turn a crooked ball up the ramp instead of eating its speed
  on(['ramp:left', 'ramp:right'], e => {
    n.ramps++; const l = e.part.id === 'left', x = l ? 70 : 415; if (S.mega === 2) { jackpot(50000, { x, y: 250 }, e.part.id); return; }
    if (S.swarm) { // each ramp holds one jackpot. Take both and the pot holds the super
      const k = l ? 0 : 1; if (!S.lit2[k]) { g.score(5000, { x, y: 250 }); return; } S.lit2[k] = 0; const v = S.jackpot; S.jackpot += 5000; S.sum += big(v, x, 250); say('JACKPOT', nice(v * g.mult), 'jackpot', 1600, 7); g.sfx('jackpot'); g.shake(.8); g.lights('up', 700, '#ff3018'); g.burst('stars', x, 250, { n: 24, h: 60 });
      if (!S.lit2[0] && !S.lit2[1]) { S.super = 1; g.after(1.2, () => { if (S.super) say('SUPER IS LIT', 'SHOOT THE POT', 'arrow', 1500, 6); }); } look(); return;
    }
    g.score(3000, { x, y: 250 }); S.ramps++; const k = S.need - S.ramps; look(); loop({ x, y: 250 });
    if (k <= 0) startSwarm(); else if (S.loopN < 2) say('SWARM', k === 1 ? 'ONE MORE RAMP' : k + ' MORE RAMPS', 'seeds', 1200, 4);
  });
  const startSwarm = () => {
    S.swarm = 1; S.ramps = 0; S.need = Math.min(7, S.need + 2); S.lit2 = [1, 1]; S.super = 0; S.sum = 0; S.jackpot = 50000; coolLoop(); bankDown(); lid(); g.serve(2, { wait: .5 }); g.save(10); song();
    say('SWARM', 'THREE BALLS', 'swarm', 2400, 7); g.sfx('modeStart'); g.shake(1); g.lights('random', 1600, '#ff3018'); g.burst('seeds', 239, 480, { n: 60, speed: 2, color: '#ffd27a' });
  };
  const superJackpot = e => { const v = 100000 * S.round; g.hold('pot', 1.6); S.super = 0; S.lit2 = [1, 1]; S.sum += big(v, e.x, e.y - 20); hide(e.ball); say('SUPER JACKPOT', nice(v * g.mult), 'super', 2200, 8); g.sfx('super'); g.shake(1.4); g.lights('out', 1200, '#ffffff'); g.flash(e.x, e.y, '#fff2c0', 360, 600); g.burst('fire', e.x, e.y, { n: 40, h: 30 }); g.burst('stars', e.x, e.y, { n: 40, speed: 1.5, h: 40 }); look(); };
  const endSwarm = () => { S.swarm = 0; S.super = 0; lid(); song(); say('SWARM TOTAL', nice(S.sum), 'seeds', 1800, 6); g.sfx('modeEnd'); g.after(.6, bankUp); look(); };

  /* ================= H-O-T, the skill shot, BLITZ ================= */
  ['h', 'o', 't'].forEach((k, i) => on('roll:' + k, e => {
    if (S.skill >= 0) { const hit = S.skill === i; S.skill = -1; look(); if (hit) { const v = 10000; big(v, e.x, e.y + 20); say('SKILL SHOT', nice(v), 'arrow', 1700, 6); g.sfx('award'); g.lights('down', 800, '#fff2a0'); g.burst('stars', e.x, e.y, { n: 20 }); warm(.3); } }
    if (S.mega === 2) { S.sum += g.score(5000 * S.round, { x: e.x, y: e.y + 14 }); return; } g.score(500); if (S.hot[i] || S.blitz > 0 || many()) return; S.hot[i] = 1; look(); g.sfx('bonus', { n: i + 1 });
    if (S.hot.every(Boolean)) { S.hot = [0, 0, 0]; blitz(); } else say(['H', 'O', 'T'].map((c, j) => S.hot[j] ? c : '-').join(' '), 'FINISH H-O-T', 'pepper', 1000, 3);
  }));
  g.any(ev => { if (S.skill >= 0 && !G.fresh && /^(zone:mat:in|bump|target|sling|mover|roll:(in|out|right))/.test(ev)) { S.skill = -1; look(); } }); // missed: the skill shot is over as soon as the ball touches anything else
  const blitz = () => { S.blitz = BLITZ_T; g.mult = 2; g.score(2500, { x: 262, y: 140, big: true }); song(); look(); say('BLITZ', '25 SECONDS OF 2X', 'blitz', 2000, 7); g.sfx('modeStart'); g.lights('down', 700, '#ffe23a'); };
  const endBlitz = () => { S.blitz = 0; g.mult = 1; song(); look(); };

  /* ================= HATCH ================= */
  const letter = () => { // the next letter of H-A-T-C-H
    if (S.open || many()) return; S.hatch++; look(); g.score(500); if (S.hatch < 5) { say('HATCH'.slice(0, S.hatch).split('').join(' ') + ' -'.repeat(5 - S.hatch), 5 - S.hatch + ' MORE TO OPEN', 'arrow', 1000, 3); g.sfx('bonus', { n: S.hatch }); return; }
    S.open = 1; lid(); say('HATCH', 'IS OPEN. SHOOT IT', 'hatch', 2400, 6); g.sfx('hatchOpen'); g.lights('down', 900, '#7dff4a'); g.burst('smoke', HATCH.x, HATCH.y, { n: 16, color: '#9adf6a' }); g.shake(.6);
  };
  const shut = () => { S.open = 0; S.hatch = 0; lid(); };
  const inlane = (e, k) => { g.score(300); if (S.side !== k) return; S.side = 1 - k; letter(); look(); };
  on('roll:inL', e => inlane(e, 0)); on('roll:inR', e => inlane(e, 1)); on(['roll:outL', 'roll:outR'], () => g.score(1000));
  on('hole:hatch', e => {
    g.hold('hatch', 3); g.sfx('gulp'); g.shake(.8); g.burst('smoke', e.x, e.y, { n: 14, color: '#d86a7a' }); big(10000, e.x, e.y - 14); coolLoop();
    g.after(.75, () => { if (g.canTravel('l2')) { g.travel('l2'); return; } const v = 40000 * S.round; big(v, HATCH.x + 20, HATCH.y - 20); say('TOO SPICY', nice(v * g.mult), 'burp', 1800, 6); g.sfx('burp'); shut(); burp(); g.kick('hatch'); });
  });
  const burp = () => { S.pop = g.world.t; g.burst('splash', HATCH.x, HATCH.y, { n: 34, color: '#8fdc4a', speed: 1.5, h: 10 }); g.burst('bubbles', HATCH.x, HATCH.y, { n: 22 }); g.shake(1); g.flash(HATCH.x, HATCH.y, '#a8ff6a', 200, 420); };

  /* the flippers move the lights: the skill shot lane, H-O-T, and which inlane is lit */
  const turn = d => { S.side = 1 - S.side; if (S.skill >= 0) S.skill = (S.skill + d + 3) % 3; else { const h = S.hot; S.hot = [h[(3 - d) % 3], h[(4 - d) % 3], h[(5 - d) % 3]]; } look(); };
  g.on('flip:L', () => turn(-1)); g.on('flip:R', () => turn(1));

  /* ================= MEGA COOK ================= */
  const startMega = e => {
    S.mega = 2; S.show = 'mega'; S.sum = 0; coolLoop(); bankDown(); lid(); hide(e.ball); g.hold('pot', 3.6); g.serve(3, { wait: 2.4 }); S.blitz = 0; g.mult = 1; g.save(16); song(); g.heat(.55); look();
    say('MEGA COOK', 'FOUR BALLS', 'l1-mega', 3200, 8); g.sfx('fanfare'); g.lights('random', 3400, '#ffd21f'); g.shake(1); let k = 0; const puff = () => { if (S.mega !== 2) return; g.burst('fire', POT.x, POT.y, { n: 20, h: 30 }); g.shake(.5 + k * .15); g.flash(POT.x, POT.y, '#ff7a1a', 200 + k * 40, 300); if (++k < 6) g.after(.55, puff); }; g.after(.3, puff);
  };
  const NAMES = { pot: 'THE POT', left: 'THE CHUTE', right: 'THE CHILE LINE', loop: 'THE LOOP', lane: 'HOT LANE', avo: 'GUACAMOLE', salt: 'THE SALT' };
  const jackpot = (v, e, k) => { v *= S.round; S.sum += big(v, e.x, e.y - 14); say(nice(v * g.mult), NAMES[k], k === 'pot' ? 'super' : 'jackpot', 1200, 7); g.sfx(k === 'pot' ? 'super' : 'jackpot'); g.shake(k === 'pot' ? 1.2 : .7); g.burst('fire', e.x, e.y, { n: 18, h: 30 }); g.burst('stars', e.x, e.y, { n: 14, h: 30 }); g.lights('out', 500, '#ffd21f'); };
  const FINISH = 500000;
  const endMega = () => { const v = g.score(FINISH * S.round); S.sum += v; say('MEGA COOK TOTAL', nice(S.sum), 'l1-mega', 4200, 8); g.score(0, { x: 239, y: 520, big: true, label: nice(S.sum) }); g.sfx('fanfare'); g.lights('spin', 2500, '#ffd21f'); g.shake(1.2); newBook(); song(); lid(); g.after(1.2, bankUp); };
  const newBook = () => { S.mega = 0; S.cook = 0; S.round++; S.ing = [0, 0, 0, 0]; S.heat = 0; S.show = ''; g.heat(0); look(); }; // start the four recipes again, worth more

  /* ================= life of a ball ================= */
  /* everything that must not outlive a ball or a trip downstairs */
  const calm = () => { S.swarm = 0; S.super = 0; S.blitz = 0; S.loopN = 0; S.loopT = 0; S.show = ''; S.skill = -1; g.mult = 1; g.heat(0); for (const b of g.world.balls) b.hidden = false; };
  g.on('gate:lane', () => { if (S.skill >= 0 && !S.skillT) S.skillT = g.t + 4; });
  return {
    enter(from) {
      calm(); lid(); const gift = from && !S.mega; if (gift) { S.ing = [1, 1, 1, 1]; S.heat = 1; bankDown(); } else bankUp(); // what you bring back up from the stomach is the secret ingredient: the recipe is done
      song(); look(); if (!from) return; burp(); g.sfx('burp'); say(gift ? 'SECRET INGREDIENT' : 'FRESH AIR', gift ? 'NOW SHOOT THE POT' : 'BACK IN THE KITCHEN', 'chef', 2300, 6); for (const b of g.world.balls) if (!b.captive) b.vh = 1250;
    },
    leave() { calm(); shut(); },
    ballStart() { calm(); for (const k of Object.keys(n)) n[k] = 0; S.skill = Math.floor(g.rnd() * 3); S.skillT = 0; lid(); bankUp(); song(); look(); },
    ballEnd() {
      const L = []; if (n.ramps) L.push(['Ramps x' + n.ramps, n.ramps * 1000]); if (n.loops) L.push(['Loops x' + n.loops, n.loops * 1000]); if (n.bumps) L.push(['Burners x' + n.bumps, n.bumps * 100]); if (n.avos) L.push(['Avocados x' + n.avos, n.avos * 2000]); if (n.recipes) L.push(['Recipes x' + n.recipes, n.recipes * 5000]);
      if (S.mega === 2) { if (!G.tilted) L.push(['Mega Cook', FINISH * S.round]); newBook(); } calm(); look(); return L;
    },
    tick(dt) {
      const B = g.world.balls; for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.st === 1 && b.done && b.vs > SAUCE) b.vs -= (b.vs - SAUCE) * 8 * dt; } // sauce is thick: a ball on a ramp slides at a speed you can watch
      if (S.loopT > 0 && (S.loopT -= dt) <= 0) coolLoop();
      if (S.blitz > 0) { const s = Math.ceil(S.blitz); S.blitz -= dt; if (S.blitz <= 0) endBlitz(); else if (s <= 6 && Math.ceil(S.blitz) !== s) g.sfx('hurry'); }
      if (S.swarm && g.balls() <= 1) endSwarm(); else if (S.mega === 2 && g.balls() <= 1) endMega();
      if (S.skillT && S.skill >= 0 && g.t > S.skillT) { S.skill = -1; look(); }
      const sv = G.saveT > g.t; if (sv !== S.saving) { S.saving = sv; look(); }
      if (dirty) { dirty = false; lamps(); }
    },
    status,
  };
}

/* ================================================================== *
 *  THE PAINTING
 *  One picture: the chef, his giant pot, the fire under it, and a road of painted tiles round the outside.
 *  Everything is lit from the top left. All sizes are table millimetres.
 * ================================================================== */
const INK = '#2a0d07', FAR = 4000; let Z = 2; // Z: canvas pixels per millimetre. Canvas shadows ignore the scale, so they need it

/* ---- brushes ---- */
const lin = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => Array.isArray(q) ? g.addColorStop(q[0], q[1]) : g.addColorStop(i / (s.length - 1), q)); return g; };
const radial = (c, x, y, r0, r1, ...s) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); s.forEach((q, i) => Array.isArray(q) ? g.addColorStop(q[0], q[1]) : g.addColorStop(i / (s.length - 1), q)); return g; };
const curve = (c, P, open) => { const n = P.length, at = i => open ? P[Math.max(0, Math.min(n - 1, i))] : P[(i + n) % n], k = .17; c.moveTo(P[0][0], P[0][1]); for (let i = 0; i < (open ? n - 1 : n); i++) { const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); } if (!open) c.closePath(); };
const poly = (c, P) => { P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); };
const oval = (c, x, y, rx, ry, rot = 0) => { c.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const away = c => { const m = c.getTransform(); c.setTransform(m.a, m.b, m.c, m.d, m.e - FAR * Z, m.f); };
/* an airbrushed shape: only its blur is seen. line: stroke this wide instead of filling */
const soft = (c, path, color, blur, line) => { c.save(); c.shadowColor = color; c.shadowBlur = blur * Z; c.shadowOffsetX = FAR * Z; away(c); c.beginPath(); path(c); if (line) { c.lineWidth = line; c.lineCap = c.lineJoin = 'round'; c.stroke(); } else c.fill(); c.restore(); };
/* shade creeping in from the edges of a shape. dx, dy push it: negative = from the lower right */
/* (the frame has five corners on purpose: a plain rectangle sends some browsers down a very slow road) */
const inner = (c, path, color, blur, dx, dy) => { c.save(); c.beginPath(); path(c); c.clip(); c.shadowColor = color; c.shadowBlur = blur * Z; c.shadowOffsetX = (FAR + dx) * Z; c.shadowOffsetY = dy * Z; away(c); c.beginPath(); poly(c, [[-900, -900], [1500, -900], [1500, 2000], [-900, 2000], [-901, 500]]); path(c); c.fill('evenodd'); c.restore(); };
/* a solid, shaded, outlined form */
const form = (c, path, o) => {
  if (o.drop) { c.save(); c.shadowColor = o.drop[0]; c.shadowBlur = o.drop[1] * Z; c.shadowOffsetX = o.drop[2] * Z; c.shadowOffsetY = o.drop[3] * Z; c.beginPath(); path(c); c.fillStyle = '#000'; c.fill(); c.restore(); }
  if (o.line) { c.beginPath(); path(c); c.lineWidth = o.line * 2; c.lineJoin = 'round'; c.strokeStyle = o.ink || INK; c.stroke(); }
  c.beginPath(); path(c); c.fillStyle = o.fill; c.fill(); if (o.dark) inner(c, path, ...o.dark); if (o.light) inner(c, path, ...o.light); if (o.over) { c.save(); c.beginPath(); path(c); c.clip(); o.over(c); c.restore(); }
};
const words = (c, s, x, y, size, o = {}) => { // sign lettering: ink, colour, face, shine
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot * DEG); c.font = o.sans ? `700 ${size}px ${PP.SANS}` : `${size}px ${PP.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const k = size / 40; if (o.shadow !== false) { c.save(); c.shadowColor = 'rgba(30,8,0,.55)'; c.shadowBlur = 5 * k * Z; c.shadowOffsetX = 3 * k * Z; c.shadowOffsetY = 4 * k * Z; c.lineWidth = (o.w || 9) * k; c.strokeStyle = o.ink || INK; c.strokeText(s, 0, 0); c.restore(); } else { c.lineWidth = (o.w || 9) * k; c.strokeStyle = o.ink || INK; c.strokeText(s, 0, 0); }
  if (o.rim) { c.lineWidth = (o.w || 9) * k * .5; c.strokeStyle = o.rim; c.strokeText(s, 0, 0); } c.fillStyle = o.fill || lin(c, 0, -size * .4, 0, size * .4, '#fff6cf', '#ffd23e', '#ff9a1c'); c.fillText(s, 0, 0); c.restore();
};

/* ---- ingredients of the picture ---- */
/* a glossy chile lying along +x from its cap */
const chile = (c, x, y, len, r, rot, bend, hue = ['#ff8a5a', '#e8281a', '#9c0f0f', '#5a0708'], o = {}) => {
  c.save(); c.translate(x, y); c.rotate(rot * DEG); const mid = k => [k * len, bend * len * k * k], T = [], B = [], n = 9; for (let i = 0; i <= n; i++) { const k = i / n, w = r * (k < .12 ? .78 + k * 1.8 : Math.pow(1 - (k - .12) / .88, .62)) * (k > .99 ? 0 : 1), m = mid(k), a = Math.atan2(2 * bend * k, 1); T.push([m[0] + Math.sin(a) * w, m[1] - Math.cos(a) * w]); B.unshift([m[0] - Math.sin(a) * w, m[1] + Math.cos(a) * w]); }
  const body = q => curve(q, T.concat(B.slice(1))), flip = Math.cos(rot * DEG) < 0; // light always from the top left of the table
  form(c, body, { line: o.line == null ? 1.7 : o.line, fill: lin(c, 0, flip ? r : -r, 0, flip ? -r : r, hue[0], [.3, hue[1]], [.75, hue[2]], hue[3]), drop: ['rgba(40,10,0,.45)', 6, 4, 6] });
  soft(c, q => curve(q, [.12, .3, .5, .7, .86].map(k => { const m = mid(k); return [m[0], m[1] + (flip ? 1 : -1) * r * .42 * (1 - k * .75)]; }), true), 'rgba(255,255,255,.95)', 1.6, r * .16);
  form(c, q => { const P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, w = r * (i % 2 ? .62 : 1.05); P.push([-r * .1 + Math.cos(a) * w * .55, Math.sin(a) * w]); } curve(q, P); }, { line: 1.4, fill: lin(c, -r, -r, r, r, '#a6e04a', '#3f8f22', '#1c5514') });
  c.beginPath(); curve(c, [[-r * .3, 0], [-r * .9, -r * .1], [-r * 1.5, -r * .55]], true); c.lineCap = 'round'; c.lineWidth = r * .5 + 2.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * .5; c.strokeStyle = '#5aa82c'; c.stroke(); c.restore();
};
const GREEN = ['#c6f06a', '#5cb82a', '#237a1c', '#0f4413'];

/* one tongue of fire standing on (x, y). lean: how far the tip drifts sideways */
const tongue = (x, y, w, h, lean = 0, k = 1) => q => { const a = w * k, b = h * (.35 + .65 * k), s = lean * k; q.moveTo(x - a / 2, y); q.bezierCurveTo(x - a * .75, y - b * .38, x - a * .1 + s * .2, y - b * .5, x + s, y - b); q.bezierCurveTo(x + a * .16 + s * .7, y - b * .62, x + a * .78, y - b * .42, x + a / 2, y); q.bezierCurveTo(x + a * .3, y + a * .22, x - a * .3, y + a * .22, x - a / 2, y); };
/* a row of them, painted together so they join up. L: [x, y, width, height, lean] */
const fire = (c, L, o = {}) => {
  if (o.glow !== false) for (const f of L) soft(c, tongue(...f), 'rgba(255,120,20,.55)', 16); if (o.line !== 0) for (const f of L) { c.beginPath(); tongue(...f)(c); c.lineWidth = (o.line || 1.6) * 2; c.lineJoin = 'round'; c.strokeStyle = '#7a1206'; c.stroke(); }
  for (const [k, top, low] of [[1, '#ff6a1a', '#d8200e'], [.72, '#ffb01e', '#ff6a14'], [.45, '#ffe872', '#ffbe28'], [.22, '#fffbe0', '#ffef9a']]) for (const f of L) { c.beginPath(); tongue(...f, k)(c); c.fillStyle = lin(c, 0, f[1] - f[3] * k, 0, f[1], top, low); c.fill(); }
};
/* a puff of steam: soft white lobes with a warm underside. L: [x, y, r] */
const steam = (c, L, a = 1) => { c.save(); c.globalAlpha = a; for (const [x, y, r] of L) { c.beginPath(); oval(c, x, y, r + 1.6, r + 1.6); c.fillStyle = 'rgba(190,96,30,.55)'; c.fill(); } for (const [x, y, r] of L) { c.beginPath(); oval(c, x, y, r, r); c.fillStyle = '#ffeccb'; c.fill(); } for (const [x, y, r] of L) { c.beginPath(); oval(c, x, y, r, r); c.fillStyle = radial(c, x - r * .3, y - r * .35, r * .1, r * 1.15, 'rgba(255,255,255,1)', [.45, 'rgba(255,250,238,.9)'], [.8, 'rgba(252,222,178,.55)'], 'rgba(240,180,120,0)'); c.fill(); } c.restore(); };

/* the dark plate, with a thin cream edge, that every light sits in */
const plates = c => { for (const l of LAMPS) { if (!l.plate || l.shape === 'none') continue; c.save(); c.translate(l.x, l.y); c.rotate((l.rot == null ? -90 : l.rot) * DEG); const path = q => PP.SHAPES[l.shape || 'circle'](q, l.s), edge = (w, col) => { c.beginPath(); path(c); c.lineJoin = 'round'; c.lineWidth = w * 2; c.strokeStyle = col; c.stroke(); }; if (l.plate > 3) { soft(c, path, 'rgba(60,10,0,.6)', 5, l.plate * 2 + 3); edge(l.plate + 1.7, '#fff0cf'); } edge(l.plate, '#3a0a06'); c.restore(); } };

/* ---- painted tiles ---- */
const tile = (c, kind, h = 22) => { // drawn round (0, 0), h = half its width
  c.fillStyle = kind ? lin(c, -h, -h, h, h, '#fffaf0', '#f3e6cc') : lin(c, -h, -h, h, h, '#3f7cea', '#1f4fb8', '#173c94'); c.fillRect(-h - 3, -h - 1, h * 2 + 6, h * 2 + 2); const a = kind ? '#2457c4' : '#fff6e2', b = kind ? '#d8301e' : '#ffc22e';
  for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.beginPath(); c.moveTo(h, h); c.arc(h, h, h * .46, Math.PI, Math.PI * 1.5); c.closePath(); c.fillStyle = a; c.fill(); c.beginPath(); c.moveTo(h, h); c.arc(h, h, h * .25, Math.PI, Math.PI * 1.5); c.closePath(); c.fillStyle = b; c.fill(); c.beginPath(); c.moveTo(0, -h * .12); c.bezierCurveTo(h * .42, -h * .32, h * .34, -h * .74, 0, -h * .86); c.bezierCurveTo(-h * .34, -h * .74, -h * .42, -h * .32, 0, -h * .12); c.fillStyle = a; c.fill(); c.beginPath(); c.ellipse(0, -h * .5, h * .09, h * .2, 0, 0, TAU); c.fillStyle = kind ? '#8fb6ff' : '#5f97f5'; c.fill(); c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, -h * .46, h * .1, h * .22, 0, 0, TAU); c.fillStyle = kind ? '#3f9a34' : '#7ed04a'; c.fill(); c.restore(); }
  c.beginPath(); c.arc(0, 0, h * .24, 0, TAU); c.fillStyle = b; c.fill(); c.beginPath(); c.arc(0, 0, h * .11, 0, TAU); c.fillStyle = kind ? '#ffd23e' : '#d8301e'; c.fill();
};
const glaze = (c, h) => { c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(-h + 1.6, h - 2); c.lineTo(-h + 1.6, -h + 1.6); c.lineTo(h - 2, -h + 1.6); c.stroke(); c.strokeStyle = 'rgba(10,16,60,.4)'; c.beginPath(); c.moveTo(-h + 2, h - 1.4); c.lineTo(h - 1.4, h - 1.4); c.lineTo(h - 1.4, -h + 2); c.stroke(); };
const road = c => { // the LOOP: up the left, over the top, down the right, all in tiles
  const h = 22; c.fillStyle = '#e6d2a6'; c.fillRect(0, 0, 520, 1040); const put = (x, y, k) => { c.save(); c.translate(x, y); c.beginPath(); c.rect(-h + .8, -h + .8, h * 2 - 1.6, h * 2 - 1.6); c.clip(); tile(c, k); glaze(c, h); c.restore(); };
  for (let i = 0; i < 18; i++) put(22, 282 + i * 44, i % 2); for (let i = 0; i < 21; i++) put(456, 150 + i * 44, i % 2);
  const n = 14, st = 145 / n; c.save(); c.beginPath(); c.moveTo(260, 260); c.arc(260, 260, 420, Math.PI, Math.PI + 146 * DEG); c.closePath(); c.clip(); for (let i = 0; i < n; i++) { const a = -180 + (i + .5) * st; c.save(); c.translate(...pol(238, a)); c.rotate((a + 90) * DEG); const w0 = (214 * st * DEG) / 2 - .8, w1 = (262 * st * DEG) / 2 - .8; c.beginPath(); poly(c, [[-w1, -23], [w1, -23], [w0, 23], [-w0, 23]]); c.clip(); tile(c, (i + 1) % 2, 22.5); glaze(c, 22); c.restore(); } c.restore();
  form(c, q => poly(q, [[435.5, 128], [435.5, 131], [478, 127.4], [478, 118], [471, 109]]), { fill: '#1f4fb8' }); // the wedge where the bend meets the straight
};

/* ---- the kitchen behind the chef ---- */
const wall = c => {
  c.fillStyle = radial(c, 236, 660, 30, 640, '#ffe05a', [.22, '#ffc92e'], [.5, '#fba51c'], [.78, '#ee7a18'], '#c94a16'); c.fillRect(0, 0, 520, 1040);
  c.save(); c.translate(236, 650); for (let i = 0; i < 26; i++) { c.rotate(TAU / 26); c.beginPath(); c.moveTo(0, 0); c.lineTo(-46, -760); c.lineTo(46, -760); c.closePath(); c.fillStyle = radial(c, 0, 0, 60, 560, 'rgba(255,246,170,.7)', [.5, 'rgba(255,226,110,.42)'], 'rgba(255,190,70,0)'); c.fill(); } c.restore();
};

/* ---- Chef Bigotes: a jalapeño with a hat for five and a moustache for six ---- */
const CX = 236, mir = P => P.map(p => [2 * CX - p[0], p[1]]);
const chef = c => {
  /* the hat. Ink silhouette first, then every puff shaded on its own */
  const under = [[158, 538, 21], [314, 538, 21], [189, 550, 29], [236, 554, 35], [283, 550, 29]], base = q => curve(q, [[154, 538], [173, 566], [178, 596], [236, 606], [294, 596], [299, 566], [318, 538], [236, 520]]);
  for (const [x, y, r] of PUFF.concat(under)) soft(c, q => oval(q, x + 7, y + 11, r, r), 'rgba(110,40,0,.5)', 11);
  c.fillStyle = INK; for (const [x, y, r] of PUFF.concat(under)) { c.beginPath(); oval(c, x, y, r + 2.6, r + 2.6); c.fill(); } c.beginPath(); base(c); c.lineWidth = 5.2; c.strokeStyle = INK; c.stroke();
  c.fillStyle = '#fff3da'; for (const [x, y, r] of under) { c.beginPath(); oval(c, x, y, r, r); c.fill(); } c.beginPath(); base(c); c.fill();
  const lobe = (x, y, r, a = 1) => { c.save(); c.globalAlpha = a; c.beginPath(); oval(c, x, y, r, r); c.fillStyle = radial(c, x - r * .34, y - r * .4, r * .08, r * 1.42, '#ffffff', [.42, '#fff7e6'], [.72, '#f0d9b4'], '#c79a6c'); c.fill(); c.restore(); };
  for (const [x, y, r] of under) lobe(x, y, r, .8); c.save(); c.beginPath(); base(c); c.clip(); c.fillStyle = lin(c, 170, 540, 300, 600, 'rgba(255,255,255,.5)', 'rgba(255,240,214,.2)', 'rgba(190,130,80,.55)'); c.fillRect(140, 530, 200, 80);
  for (const x of [198, 217, 236, 255, 274]) { const s = (x - CX) * .28; soft(c, q => curve(q, [[x + s, 552], [x + s * .4, 574], [x, 600]], true), 'rgba(150,88,44,.75)', 2.4, 2.6); soft(c, q => curve(q, [[x + s - 5, 552], [x + s * .4 - 5, 574], [x - 5, 600]], true), 'rgba(255,255,255,.9)', 2.4, 2.4); } c.restore();
  for (const [x, y, r] of PUFF) { lobe(x, y, r); soft(c, q => q.arc(x, y, r - 2.5, .15 * Math.PI, .8 * Math.PI), 'rgba(168,102,52,.55)', 4, 3); }
  /* face: a fat glossy jalapeño */
  const head = q => curve(q, [[179, 602], [167, 622], [163, 652], [167, 690], [180, 724], [206, 752], [236, 762], [266, 752], [292, 724], [305, 690], [309, 652], [305, 622], [293, 602], [236, 612]]);
  form(c, head, { line: 2.8, fill: lin(c, 160, 600, 312, 690, '#b9ec55', [.2, '#6cc42e'], [.55, '#36991f'], [.85, '#17661a'], '#0d4715'), dark: ['rgba(4,40,10,.85)', 22, -10, -8], light: ['rgba(214,255,130,.75)', 9, 5, 4] });
  soft(c, q => curve(q, [[178, 618], [174, 646], [177, 676]], true), 'rgba(255,255,255,.95)', 3.5, 5.5); soft(c, q => oval(q, 183, 604, 5, 3), 'rgba(255,255,255,.9)', 3); soft(c, q => curve(q, [[299, 628], [302, 654], [299, 682]], true), 'rgba(255,190,90,.6)', 4, 3.5);
  soft(c, q => oval(q, 188, 664, 13, 9), 'rgba(255,70,30,.55)', 9); soft(c, q => oval(q, 284, 664, 13, 9), 'rgba(255,70,30,.5)', 9);
  /* hat band, in a woven pattern */
  const band = q => { q.moveTo(171, 587); q.quadraticCurveTo(236, 602, 301, 587); q.lineTo(303, 606); q.quadraticCurveTo(236, 623, 169, 606); q.closePath(); };
  form(c, band, { line: 2.4, fill: lin(c, 168, 0, 304, 0, '#ff6a3c', [.25, '#e8301c'], [.7, '#c01812'], '#7e0c0e'), drop: ['rgba(0,30,0,.6)', 7, 1, 6], over: q => { for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, x = 171 + u * 130, y = 596.5 + Math.sin(u * Math.PI) * 7.8; q.save(); q.translate(x, y); q.rotate((.5 - u) * -.45); q.beginPath(); poly(q, [[-6.6, 0], [0, -7], [6.6, 0], [0, 7]]); q.fillStyle = i % 2 ? '#ffc52e' : '#fff3d8'; q.fill(); q.beginPath(); poly(q, [[-3, 0], [0, -3.4], [3, 0], [0, 3.4]]); q.fillStyle = i % 2 ? '#2457c4' : '#d8301e'; q.fill(); q.restore(); } } });
  inner(c, band, 'rgba(60,0,0,.6)', 7, -5, -3);
  /* eyes: one wide, one wider */
  for (const [x, y, rx, ry, px, py, pr] of [[209, 634, 16.5, 18.5, 4.5, 4, 5.6], [261, 632, 14, 15.5, -3, 4.5, 4.6]]) {
    soft(c, q => oval(q, x + 2, y + 4, rx + 1, ry + 1), 'rgba(0,40,0,.7)', 6); form(c, q => oval(q, x, y, rx, ry), { line: 2.2, fill: radial(c, x - 4, y - 5, 2, rx * 1.5, '#ffffff', [.6, '#fffaf0'], '#d9c4a8'), dark: ['rgba(90,60,40,.55)', 5, -1, 5] });
    c.beginPath(); oval(c, x + px, y + py, pr + 3.4, pr + 3.4); c.fillStyle = radial(c, x + px - 2, y + py - 2, 1, pr + 4, '#ffb347', '#b8480e'); c.fill(); c.lineWidth = 1.1; c.strokeStyle = INK; c.stroke(); c.beginPath(); oval(c, x + px, y + py, pr, pr); c.fillStyle = '#160706'; c.fill(); c.beginPath(); oval(c, x + px - pr * .5, y + py - pr * .6, pr * .5, pr * .5); c.fillStyle = '#fff'; c.fill(); c.beginPath(); oval(c, x + px + pr * .5, y + py + pr * .5, pr * .24, pr * .24); c.fill();
  }
  /* brows: one says "trust me", the other says "run" */
  form(c, q => curve(q, [[186, 616], [200, 609], [216, 611], [231, 621], [229, 627], [214, 620], [200, 618], [189, 623]]), { line: 1.3, fill: lin(c, 186, 608, 230, 626, '#4a3440', '#140a0e') }); form(c, q => curve(q, [[244, 609], [256, 596], [272, 594], [286, 606], [285, 613], [271, 603], [258, 605], [248, 615]]), { line: 1.3, fill: lin(c, 244, 594, 286, 612, '#4a3440', '#140a0e') });
  /* the grin, half hidden */
  form(c, q => { q.moveTo(200, 684); q.quadraticCurveTo(236, 694, 272, 684); q.quadraticCurveTo(268, 727, 236, 732); q.quadraticCurveTo(204, 727, 200, 684); q.closePath(); }, { line: 2.2, fill: lin(c, 0, 684, 0, 732, '#4a0a0c', '#8e1512'), over: q => { q.fillStyle = '#e8483c'; q.beginPath(); oval(q, 238, 735, 24, 16); q.fill(); soft(q, z => oval(z, 232, 727, 9, 3), 'rgba(255,180,170,.9)', 3); q.beginPath(); q.moveTo(202, 682); q.lineTo(270, 682); q.lineTo(267, 702); q.quadraticCurveTo(236, 709, 205, 702); q.closePath(); q.fillStyle = lin(q, 0, 690, 0, 706, '#fffdf4', '#e6d3b4'); q.fill(); q.lineWidth = 1.1; q.strokeStyle = 'rgba(120,70,40,.55)'; for (const x of [213, 224.5, 236, 247.5, 259]) { q.beginPath(); q.moveTo(x, 684); q.lineTo(x - (x - CX) * .03, 706); q.stroke(); } } });
  /* the moustache */
  const half = [[237, 658], [250, 651], [272, 655], [296, 664], [320, 667], [339, 659], [348, 644], [343, 630], [331, 627], [327, 635], [321, 628], [329, 616], [346, 613], [361, 625], [367, 648], [359, 674], [337, 693], [308, 702], [280, 702], [256, 696], [237, 684]];
  for (const P of [mir(half), half]) { const s = P === half ? 1 : -1, hair = q => curve(q, P); soft(c, q => curve(q, P.map(p => [p[0] + 4, p[1] + 9])), 'rgba(20,20,0,.6)', 8);
    form(c, hair, { line: 2.4, ink: '#0b0507', fill: lin(c, CX, 650, CX, 704, '#5c4356', [.3, '#33222e'], [.7, '#170c12'], '#080305'), over: q => { q.lineCap = 'round'; for (let i = 0; i < 7; i++) { const u = i / 6, m = [[CX + s * 6, 660 + u * 20], [CX + s * 38, 657 + u * 38], [CX + s * 76, 668 + u * 28], [CX + s * 106, 662 + u * 20], [CX + s * 121, 642 + u * 8]]; q.beginPath(); curve(q, m, true); q.lineWidth = i % 2 ? 1.1 : 1.7; q.strokeStyle = i % 2 ? 'rgba(150,126,160,.5)' : 'rgba(0,0,0,.6)'; q.stroke(); } } });
    soft(c, q => curve(q, [[CX + s * 14, 657], [CX + s * 40, 660], [CX + s * 70, 671], [CX + s * 92, 671]], true), 'rgba(214,222,255,.85)', 2.6, 2.6); soft(c, q => curve(q, [[CX + s * 121, 624], [CX + s * 126, 640], [CX + s * 121, 660]], true), 'rgba(214,222,255,.7)', 2, 2); }
  /* the nose */
  soft(c, q => oval(q, 239, 660, 17, 13), 'rgba(0,20,0,.65)', 7); form(c, q => oval(q, 236, 653, 18, 14.5), { line: 2.2, fill: radial(c, 229, 646, 2, 26, '#ffb08a', [.3, '#f2402a'], [.7, '#c01a12'], '#6e0a0a'), dark: ['rgba(80,0,0,.6)', 7, -4, -4] }); soft(c, q => oval(q, 229.5, 646.5, 5, 3, -.4), 'rgba(255,255,255,1)', 2);
};

/* ---- the giant pot: blue enamel, white specks, red sauce ---- */
const RIM = { x: CX, y: 752, rx: 123, ry: 37 };
const bigPot = c => {
  const { x, y, rx, ry } = RIM, body = q => { q.moveTo(x - rx + 3, y + 4); q.bezierCurveTo(x - rx + 2, y + 70, x - 100, y + 128, x - 78, y + 152); q.quadraticCurveTo(x - 60, y + 172, x, y + 174); q.quadraticCurveTo(x + 60, y + 172, x + 78, y + 152); q.bezierCurveTo(x + 100, y + 128, x + rx - 2, y + 70, x + rx - 3, y + 4); q.closePath(); };
  for (const s of [-1, 1]) { const loop = q => curve(q, [[x + s * (rx - 10), y + 22], [x + s * (rx + 16), y + 20], [x + s * (rx + 24), y + 38], [x + s * (rx + 14), y + 54], [x + s * (rx - 14), y + 56]], true); c.beginPath(); loop(c); c.lineWidth = 17; c.strokeStyle = INK; c.stroke(); c.lineWidth = 12; c.strokeStyle = lin(c, x + s * rx, y + 14, x + s * rx, y + 60, '#5d92f2', '#1c469f', '#0e2766'); c.stroke(); }
  form(c, body, { line: 3, fill: lin(c, x - rx, 0, x + rx, 0, '#2a5cc8', [.14, '#5e97f7'], [.3, '#2f68d8'], [.6, '#1a45a4'], [.88, '#0f2c74'], '#2b55b4'), drop: ['rgba(60,16,0,.6)', 18, 8, 12], dark: ['rgba(3,8,50,.8)', 26, -12, -16], over: q => { const r = PP.rng(5); for (let i = 0; i < 230; i++) { const a = x - rx + r() * rx * 2, b = y + 26 + r() * 150, s = .5 + r() ** 3 * 2.1; q.beginPath(); oval(q, a, b, s, s * .9); q.fillStyle = `rgba(255,255,255,${.35 + r() * .5})`; q.fill(); } } });
  soft(c, q => curve(q, [[x - 104, y + 40], [x - 98, y + 82], [x - 84, y + 122]], true), 'rgba(226,238,255,.9)', 6, 8); soft(c, q => curve(q, [[x + 108, y + 42], [x + 102, y + 78], [x + 90, y + 112]], true), 'rgba(255,150,70,.5)', 7, 5); // a window on the left, the fire on the right
  soft(c, q => { q.ellipse(x, y + 12, rx - 4, ry, 0, .06 * Math.PI, .94 * Math.PI); }, 'rgba(2,8,40,.75)', 9, 13);
  /* rim */
  form(c, q => oval(q, x, y, rx, ry), { line: 2.6, fill: lin(c, x - rx, y - ry, x + rx, y + ry, '#ffffff', [.35, '#fff6e2'], [.7, '#e3cda6'], '#fff0d2') });
  const IN = q => oval(q, x, y - .5, rx - 11, ry - 8); c.beginPath(); IN(c); c.lineWidth = 4.4; c.strokeStyle = '#1a3f96'; c.stroke();
  /* sauce */
  form(c, IN, { fill: radial(c, x - 10, y - 6, 6, rx, '#ff7433', [.22, '#f43c1a'], [.55, '#d81a10'], [.85, '#9c0c0c'], '#6a0507'), dark: ['rgba(60,0,0,.75)', 10, 0, 7] }); c.save(); c.beginPath(); IN(c); c.clip(); c.translate(x, y); c.scale(1, .3);
  for (const [r, a0, a1, w, col] of [[96, 3.35, 5.1, 7, 'rgba(255,190,140,.85)'], [84, .3, 2.6, 8, 'rgba(110,0,4,.55)'], [66, 3.0, 5.6, 6, 'rgba(255,150,100,.7)'], [50, .1, 2.9, 7, 'rgba(120,0,4,.5)'], [34, 3.2, 6.0, 5, 'rgba(255,190,140,.75)'], [94, 5.5, 6.7, 7, 'rgba(255,120,70,.55)']]) { c.beginPath(); c.arc(0, 0, r, a0, a1); c.lineWidth = w * 1.6; c.lineCap = 'round'; c.strokeStyle = col; c.stroke(); } c.restore();
  for (const [a, b, r] of [[-96, -3, 6], [-80, 13, 4.5], [-60, -19, 4], [94, 4, 6.5], [76, -14, 5], [58, 17, 4.2], [-28, 22, 4], [22, 23, 5.5], [2, -22, 4.5], [-104, 7, 3.4]]) { const X = x + a, Y = y + b; c.beginPath(); oval(c, X, Y, r, r * .8); c.fillStyle = radial(c, X - r * .3, Y - r * .4, r * .1, r * 1.1, '#ffd9b8', [.35, '#ff7a48'], '#c01a10'); c.fill(); c.lineWidth = .9; c.strokeStyle = 'rgba(90,0,0,.7)'; c.stroke(); c.beginPath(); oval(c, X - r * .34, Y - r * .36, r * .26, r * .2); c.fillStyle = '#fff'; c.fill(); }
  for (let i = 0; i < 4; i++) { c.save(); c.translate(LAMPS.find(l => l.id === 'rec' + i).x, LAMPS.find(l => l.id === 'rec' + i).y); c.rotate(LAMPS.find(l => l.id === 'rec' + i).rot * DEG); c.beginPath(); curve(c, [[-16, 0], [-22, -2], [-25, -8]], true); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#6cc42e'; c.stroke(); form(c, q => curve(q, [[-11, -9], [-17, -7], [-20, 0], [-17, 7], [-11, 9], [-13, 3], [-9, 0], [-13, -3]]), { line: 1.5, fill: lin(c, -20, -8, -10, 8, '#b6ec5a', '#3f9a22') }); c.restore(); } // the recipe lights are chiles floating in the sauce: these are their caps
  soft(c, q => q.ellipse(x, y - .5, rx - 5.5, ry - 4.5, 0, 1.05 * Math.PI, 1.6 * Math.PI), 'rgba(255,255,255,1)', 1.6, 2.6); // shine on the rim
};
/* hands come last: they hold the rim and the spoon in front of everything */
const hands = c => {
  const glove = ['#ffffff', '#f6ead6', '#c9a884'], finger = (x, y, w, l, a) => { c.save(); c.translate(x, y); c.rotate(a * DEG); form(c, q => q.roundRect ? q.roundRect(-w / 2, -l / 2, w, l, w / 2) : q.rect(-w / 2, -l / 2, w, l), { line: 1.9, fill: lin(c, -w / 2, 0, w / 2, 0, ...glove) }); c.restore(); };
  /* spoon */
  c.save(); c.beginPath(); c.rect(0, 0, 520, 762); c.clip(); const shaft = q => { q.moveTo(301, 762); q.lineTo(331, 690); q.quadraticCurveTo(337, 679, 344, 685); q.quadraticCurveTo(347, 690, 343, 697); q.lineTo(314, 764); q.closePath(); }; form(c, shaft, { line: 2.2, fill: lin(c, 300, 700, 336, 716, '#f7cf86', [.4, '#d99a48'], '#8a5218'), drop: ['rgba(60,0,0,.5)', 6, 5, 6] }); c.restore(); soft(c, q => oval(q, 307, 761, 15, 4.5), 'rgba(255,170,120,.95)', 2.4, 2.2); soft(c, q => oval(q, 307, 762, 22, 7), 'rgba(110,0,0,.6)', 2.4, 2);
  /* right fist on the spoon */
  form(c, q => curve(q, [[312, 706], [326, 699], [343, 705], [349, 720], [341, 736], [324, 739], [310, 730], [307, 716]]), { line: 2.2, fill: radial(c, 320, 710, 3, 36, ...glove), drop: ['rgba(40,0,0,.5)', 7, 3, 6] }); for (let i = 0; i < 4; i++) finger(316 + i * 2.6, 710 + i * 7.4, 8.6, 17, 100 + i * 5); finger(332, 706, 9, 18, 62);
  /* left hand over the rim */
  form(c, q => curve(q, [[112, 728], [126, 715], [146, 716], [158, 728], [152, 742], [130, 748], [114, 744]]), { line: 2.2, fill: radial(c, 124, 722, 3, 36, ...glove), drop: ['rgba(40,0,0,.5)', 7, 3, 6] }); for (let i = 0; i < 4; i++) finger(121 + i * 10.4, 742 + i * 2.2, 9.6, 23, 12 - i * 5);
};
/* the name of the game, bent round the belly of the pot */
const title = c => {
  const s = 'MEGA COOK', size = 38.5; c.save(); c.font = `${size}px ${PP.FONT}`; const w = [...s].map(k => c.measureText(k).width * (k === ' ' ? .7 : .97)), T = w.reduce((a, b) => a + b, 0); let x = CX - T / 2; c.restore(); const at = []; for (let i = 0; i < s.length; i++) { const m = x + w[i] / 2, u = (m - CX) / 124; at.push([s[i], m, 827 + 24 * Math.sqrt(1 - u * u * .72) - 24, Math.atan(-24 * .72 * u / Math.sqrt(1 - u * u * .72) / 124) / DEG]); x += w[i]; }
  const pass = (lw, col, dx = 0, dy = 0) => { for (const [k, X, Y, r] of at) { if (k === ' ') continue; c.save(); c.translate(X + dx, Y + dy); c.rotate(r * DEG); c.font = `${size}px ${PP.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (lw) { c.lineWidth = lw; c.strokeStyle = col; c.strokeText(k, 0, 0); } else { c.fillStyle = typeof col === 'function' ? col() : col; c.fillText(k, 0, 0); } c.restore(); } };
  c.save(); c.shadowColor = 'rgba(0,0,20,.7)'; c.shadowBlur = 8 * Z; c.shadowOffsetX = 4 * Z; c.shadowOffsetY = 6 * Z; pass(14, INK, 1.5, 2.5); c.restore(); pass(14, INK); pass(14, INK, 1.6, 3); pass(9, '#e02a18'); pass(9, '#8e0d0e', .8, 2.2); pass(8, '#f0381e'); pass(3.4, '#5a0a08', 1, 1.6); pass(0, () => lin(c, 0, -size * .42, 0, size * .4, '#fffbe2', [.42, '#ffe05a'], [.52, '#ffb51e'], '#ff8412')); 
};

/* ---- the stove the pans stand on, with the trapdoor on the left and the heat gauge on the right ---- */
const ring = (c, x, y, r, n, w, h, a0 = 0, a1 = 360, blue) => { // fire licking out all round a pan
  for (const [k, col] of [[1, ['#ff5a14', '#d8200e']], [.7, ['#ffb01e', '#ff7a14']], [.42, ['#fff0a0', '#ffc832']]]) for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n, q = i % 2 ? 1 : .74; c.save(); c.translate(x, y); c.rotate((a + 90) * DEG); c.beginPath(); tongue(0, -r + 2, w, h * q, (i % 3 - 1) * w * .4, k)(c); if (k === 1) { c.lineWidth = 2.4; c.strokeStyle = '#4a0a04'; c.stroke(); } c.fillStyle = lin(c, 0, -r - h * k * q, 0, -r + 2, ...col); c.fill(); c.restore(); }
  if (blue) { c.beginPath(); c.arc(x, y, r - 1, a0 * DEG, a1 * DEG); c.lineWidth = 3.5; c.strokeStyle = 'rgba(80,150,255,.85)'; c.stroke(); }
};
const stove = c => {
  const top = q => poly(q, [[184, 60], [199, 74], [199, 110], [150, 136], [130, 174], [126, 300], [123, 378], [144, 452], [330, 452], [350, 380], [348, 300], [348, 174], [340, 139], [326, 110], [326, 80], [336, 70]]);
  form(c, top, { fill: lin(c, 140, 70, 340, 440, '#ff6238', [.18, '#ea3420'], [.55, '#c41c14'], '#8a0e10'), dark: ['rgba(60,0,0,.7)', 18, -6, -8], light: ['rgba(255,190,130,.5)', 8, 4, 5] });
  // the three H-O-T lanes, each hotter than the last
  [['#ffe867', '#ffc02a'], ['#ffc53a', '#ff8c1a'], ['#ff9438', '#f2461a']].forEach((q, i) => { const x = 199 + i * 42; form(c, p => p.rect(x, 62, 42, 74), { fill: lin(c, 0, 62, 0, 136, ...q), dark: ['rgba(110,20,0,.5)', 7, -2, -4] }); }); soft(c, q => { q.moveTo(196, 137); q.lineTo(330, 137); }, 'rgba(70,0,0,.8)', 5, 5);
  // burners: a black well, an iron grate, a ring of fire
  for (const [n, [x, y]] of Object.entries(PANS)) { const r = 39; form(c, q => oval(q, x, y, r, r), { line: 1.6, ink: '#4a0a06', fill: radial(c, x - 6, y - 8, 4, r, '#4a2a1c', [.55, '#1f100b'], '#0c0504'), dark: ['rgba(0,0,0,.8)', 6, 3, 4] }); c.beginPath(); oval(c, x, y, r + 1.5, r + 1.5); c.lineWidth = 2.4; c.strokeStyle = lin(c, x - r, y - r, x + r, y + r, '#ffe6c0', '#c98a5a', '#5a1c10'); c.stroke(); ring(c, x, y, 24, 15, 11, 13, n === 'pan' ? 10 : 0, n === 'pan' ? 370 : 360, true); }
  // the big burner under the pot
  { const { x, y } = POT, r = 68; soft(c, q => oval(q, x, y, r + 3, r + 3), 'rgba(255,140,30,.7)', 14); form(c, q => oval(q, x, y, r, r), { line: 1.6, ink: '#4a0a06', fill: radial(c, x, y, 30, r, '#1a0c08', [.7, '#2a140c'], '#0d0504') }); ring(c, x, y, 54, 26, 13, 17, 118, 422, true); }
  // a chopping board for the four ingredients
  { const w = q => { q.arc(POT.x, POT.y, 97, 37 * DEG, 143 * DEG); q.arc(POT.x, POT.y, 58, 140 * DEG, 40 * DEG, true); q.closePath(); }; form(c, w, { line: 2.4, fill: lin(c, 160, 380, 320, 450, '#ffdc9a', [.3, '#eab663'], [.7, '#c98338'], '#8f501c'), drop: ['rgba(40,0,0,.6)', 7, 4, 6], dark: ['rgba(90,40,0,.55)', 7, -3, -4], over: q => { for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(POT.x + 6, POT.y - 30 + i * 3, 92 + i * 7.5, 45 * DEG, 135 * DEG); q.lineWidth = i % 2 ? .9 : 1.7; q.strokeStyle = 'rgba(120,64,16,.45)'; q.stroke(); } } }); }
  // iron frame round the trapdoor
  { const { x, y, r } = HATCH; form(c, q => oval(q, x, y, r + 5.5, r + 5.5), { line: 1.8, fill: lin(c, x - 24, y - 24, x + 24, y + 24, '#c9d0de', [.4, '#6d7588'], '#2c303c'), drop: ['rgba(30,0,0,.6)', 6, 3, 4] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; c.beginPath(); oval(c, x + Math.cos(a) * (r + 2.9), y + Math.sin(a) * (r + 2.9), 1.7, 1.7); c.fillStyle = '#f0f3f8'; c.fill(); } }
  // the heat gauge
  { form(c, q => q.roundRect ? q.roundRect(299, 343, 35, 105, 13) : q.rect(299, 343, 35, 105), { line: 1.8, fill: lin(c, 299, 0, 334, 0, '#fff6df', [.5, '#f0d9ae'], '#c49a62'), drop: ['rgba(40,0,0,.55)', 6, 3, 5] }); form(c, q => q.roundRect ? q.roundRect(302.5, 346.5, 28, 98, 10) : q.rect(302.5, 346.5, 28, 98), { fill: lin(c, 0, 346, 0, 446, '#3a0808', '#1c0606') }); }
};

/* ---- the sides, the fire, the lettering ---- */
const under = c => { // what lies behind the chef: fire climbing out of the bottom of the picture
  const L = []; for (const s of [-1, 1]) for (const [dx, y, w, h, l] of [[182, 990, 70, 250, 10], [158, 985, 64, 190, -14], [134, 1000, 70, 235, -8], [112, 990, 60, 170, 8], [92, 1000, 64, 150, -6]]) L.push([CX + s * dx, y, w, h, s * l]); L.push([CX, 1010, 90, 110, 4]); fire(c, L, { line: 1.8 });
};
const front = c => { const L = []; for (const [dx, y, w, h, l] of [[-196, 1030, 74, 150, 10], [-150, 1040, 84, 118, -12], [-104, 1046, 78, 150, 12], [-62, 1050, 88, 104, -8], [-20, 1054, 76, 138, 14], [26, 1054, 90, 100, -10], [66, 1050, 78, 142, -14], [110, 1046, 86, 112, 10], [152, 1040, 76, 150, -8], [198, 1030, 80, 126, 6]]) L.push([CX + dx, y, w, h, l]); fire(c, L, { line: 1.6 }); };
const sides = c => { // steam from the pot carries the two scores you build up: SWARM on the left, LOOP on the right
  const L = [[86, 706, 12], [78, 690, 15], [90, 668, 17], [78, 650, 18], [92, 630, 21], [78, 610, 21], [94, 590, 21], [78, 572, 21], [92, 552, 22], [66, 540, 20], [112, 536, 17], [90, 526, 21], [68, 522, 14], [110, 520, 12]]; steam(c, L); steam(c, L.map(([x, y, r]) => [2 * CX - x, y, r]));
};
const chiles = c => { chile(c, 72, 742, 48, 8, 78, -.3); chile(c, 402, 742, 48, 8, 100, .3, GREEN); };
const signs = c => {
  words(c, 'SWARM', 91, 537, 22.5, { fill: lin(c, 0, -10, 0, 10, '#ff7a3a', '#d8160c'), ink: '#5a0a06', rim: '#fff6e0', w: 15, shadow: false }); words(c, 'LOOP', 383, 537, 25, { fill: lin(c, 0, -10, 0, 10, '#ffb02a', '#e85a0a'), ink: '#5a1a06', rim: '#fff6e0', w: 15, shadow: false });
  // enamel name plates on the tile road
  for (const [s, x, y] of [['LOOP', 22, 584], ['HOT', 456, 584]]) { form(c, q => q.roundRect ? q.roundRect(x - 15, y - 45, 30, 90, 9) : q.rect(x - 15, y - 45, 30, 90), { line: 2, fill: lin(c, x - 15, y - 40, x + 15, y + 40, '#ffe27a', '#ffc02a', '#e88a14'), drop: ['rgba(0,10,50,.6)', 6, 3, 5], light: ['rgba(255,255,230,.8)', 4, 2, 2] }); words(c, s, x, y, 28, { rot: -90, fill: '#d8200e', ink: '#5a0a06', w: 0.1, shadow: false }); }
};
const oops = c => { // where a plunge that missed all three lanes slides down to the right
  fire(c, [[352, 112, 20, 34, 10], [372, 133, 22, 40, 14], [394, 160, 22, 38, 12], [413, 184, 20, 32, 8]].map(([x, y, w, h, l]) => [x + 6, y - 4, w, h, l]), { line: 1.3, glow: false }); words(c, 'OOPS!', 397, 116, 20, { rot: 47, fill: '#fff3d8', ink: '#5a0a06', w: 13, shadow: false });
};
const laneStrip = c => { // the shooter lane: a green board with arrows that get hotter toward the top
  c.save(); c.beginPath(); c.moveTo(481, 1040); c.lineTo(481, 118); c.lineTo(520, 180); c.lineTo(520, 1040); c.closePath(); c.clip(); c.fillStyle = lin(c, 481, 0, 520, 0, '#2f8a2e', [.4, '#1f6a22'], '#0f4214'); c.fillRect(480, 100, 41, 940);
  for (let i = 0; i < 17; i++) { const y = 985 - i * 46, k = i / 16, col = `rgb(255,${Math.round(214 - k * 150)},${Math.round(60 - k * 34)})`; c.beginPath(); poly(c, [[501, y - 18], [515, y], [515, y + 13], [501, y - 5], [487, y + 13], [487, y]]); c.lineWidth = 3; c.strokeStyle = 'rgba(10,30,8,.8)'; c.stroke(); c.fillStyle = col; c.fill(); } inner(c, q => q.rect(481, 100, 39, 940), 'rgba(0,20,0,.7)', 7, 2, 0); c.restore();
};
const islands = c => { // the crates behind the ramp mouths
  for (const P of [[[50, 262], [54, 206], [76, 152], [120, 98], [180, 64], [199, 76], [199, 110], [149, 136], [130, 174], [126, 300], [123, 378], [140, 436], [84, 458], [54, 464], [49, 440]], [[326, 90], [336, 74], [428, 190], [428, 440], [421, 464], [387, 455], [333, 443], [350, 380], [348, 300], [348, 174], [340, 139], [326, 110]]]) form(c, q => poly(q, P), { fill: lin(c, P[0][0], 100, P[0][0] + 90, 440, '#3f9a38', [.4, '#23742a'], '#0e3f18'), dark: ['rgba(0,20,4,.8)', 16, -6, -8], light: ['rgba(190,255,150,.45)', 6, 3, 4] });
};

/* ---- printed plastic on the slingshots ---- */
function sling(c, side, pts, m) {
  Z = c.getTransform ? c.getTransform().a : 3; const L = side === 'L', big = pts.map(p => [m[0] + (p[0] - m[0]) * 1.02, m[1] + (p[1] - m[1]) * 1.02]); c.lineJoin = 'round';
  c.beginPath(); poly(c, big); c.fillStyle = lin(c, m[0] - 26, m[1] - 50, m[0] + 26, m[1] + 50, '#3f7cea', '#1c49b0', '#0f2c74'); c.fill();
  c.save(); c.translate(L ? 90 : 382, 752); for (let i = 0; i < 7; i++) { const a = (L ? -86 : -94) + (L ? 1 : -1) * i * 21; c.save(); c.rotate(a * DEG); c.beginPath(); poly(c, [[8, 0], [78, -5], [78, 5]]); c.fillStyle = 'rgba(255,210,70,.32)'; c.fill(); c.restore(); } c.restore();
  chile(c, L ? 90.5 : 387.5, 714, 58, 9.4, L ? 66 : 114, L ? .16 : -.16, undefined, { line: 2 });
  c.beginPath(); poly(c, big); c.lineWidth = 7; c.strokeStyle = '#ffc52e'; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#7a1206'; const s = pts.map(p => [m[0] + (p[0] - m[0]) * .84, m[1] + (p[1] - m[1]) * .84]); c.beginPath(); poly(c, s); c.stroke();
}
/* ---- the counter below the flippers: more tiles, a red edge ---- */
function apron(c, W, y) {
  Z = 2; const cx = 236, edge = [[0, y - 22], [cx - 71, y + 44], [cx + 77, y + 44], [W, y - 22]];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) { c.save(); c.translate(20 + i * 40, y + j * 40 - 2); c.beginPath(); c.rect(-19.4, -19.4, 38.8, 38.8); c.clip(); tile(c, (i + j) % 2, 20); glaze(c, 20); c.restore(); }
  c.lineJoin = 'round'; for (const [w, col, d] of [[30, INK, 0], [25, '#e2261a', 0], [9, '#ff6a3a', -4], [5, '#ffc52e', 9]]) { c.beginPath(); edge.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1] + d)); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
}

function paint(c, W, H) {
  Z = c.getTransform ? c.getTransform().a : 2; c.lineJoin = c.lineCap = 'round';
  road(c);
  // the marigold wall fills everything inside the road
  c.save(); c.beginPath(); c.moveTo(46, 1040); c.lineTo(46, 260); c.arc(260, 260, 214, Math.PI, Math.PI + 144.3 * DEG); c.lineTo(433, 1040); c.closePath(); c.clip(); wall(c); under(c); c.restore();
  oops(c); islands(c); stove(c); sides(c); chiles(c); signs(c);
  chef(c); bigPot(c); front(c); title(c); hands(c); laneStrip(c); plates(c);
}

/* ================================================================== *
 *  THE 3D KITCHEN
 *  Fixed things go in one bag per finish and become one mesh each, coloured point by point, so all of it costs three draws.
 * ================================================================== */
function before(k) { k.skip('hole:pot', 'arc:rim', 'wall:cheekL', 'wall:cheekR', 'wall:lipL', 'wall:lipR', 'bump', 'wall:d1', 'wall:d2', 'target', 'mover:avo', 'hole:hatch', 'spin:grind', 'ramp:left'); }

function dress(k) {
  const T = k.THREE, geo = k.geo, S = () => k.run.state, C = c => new T.Color(c), sin = Math.sin, cos = Math.cos, clamp = PP.clamp, mix = (a, b, u) => a + (b - a) * u;
  /* the painting is already lit the way it should look: keep it out of the camera's tone curve so its colours stay hot */
  { const f = k.field.material; f.toneMapped = false; f.color.setScalar(1.06); f.envMapIntensity = .15; f.roughness = .24; f.needsUpdate = true; }

  const bags = { gloss: [], satin: [], metal: [] };
  const put = (bag, g, c, at) => bags[bag].push({ g, m: at ? k._m(at) : null, c: C(c) });
  const vc = (name, o) => k.own(name, Object.assign({ vertexColors: true, roughness: .16, metalness: 0, envMapIntensity: 1.2 }, o));
  const GLOSS = () => vc('gloss', {}), SATIN = () => vc('satin', { roughness: .55, envMapIntensity: .7 }), METAL = () => vc('metal', { metalness: 1, roughness: .22, envMapIntensity: 1.35 });
  /* several coloured shapes joined into one moving thing. parts: [geometry, colour, at] */
  const thing = (parts, mat, at, o) => k.mesh(geo.merge(parts.map(([g, c, a]) => ({ g, m: a ? k._m(a) : null, c: C(c) }))), mat, at, Object.assign({ cast: true }, o));
  const { lathe, tube, ball, cyl, box, prism } = geo;
  /* bend a finished shape: fn(x, h, y) returns the new point */
  const warp = (g, fn) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, q[0], q[1], q[2]); } g.computeVertexNormals(); return g; };
  /* a spun shape with soft lobes, like a tomato or a head of garlic */
  const lobed = (P, seg, n, depth, turn = 0) => warp(lathe(P, seg), (x, h, y) => { const a = Math.atan2(y, x), r = Math.hypot(x, y), q = 1 - depth * (.5 + .5 * cos(a * n + turn)) * Math.min(1, r / 6); return [x * q, h, y * q]; });

  /* ---- fire: one little strip of painted flames, bent round every pan ---- */
  const flame = k.tex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); for (const [s, col] of [[1, ['rgba(255,90,10,0)', 'rgba(255,90,10,.95)', 'rgba(70,110,255,.9)']], [.66, ['rgba(255,200,60,0)', 'rgba(255,190,50,1)', 'rgba(160,190,255,.9)']], [.36, ['rgba(255,255,220,.2)', 'rgba(255,250,200,1)', 'rgba(220,235,255,1)']]]) for (let i = 0; i < 8; i++) { const X = i * 32 + 16, H = (i % 2 ? 60 : 46) * s, W = 30 * s, g = x.createLinearGradient(0, h - H, 0, h); g.addColorStop(0, col[0]); g.addColorStop(.35, col[1]); g.addColorStop(.86, col[1]); g.addColorStop(1, col[2]); x.fillStyle = g; x.beginPath(); tongue(X, h, W, H, (i % 3 - 1) * 5)(x); x.fill(); } }, { repeat: [2, 1] }); flame.wrapT = T.ClampToEdgeWrapping;
  const FIRE = () => new T.MeshBasicMaterial({ map: flame, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false });
  const blaze = (x, y, r0, r1, h, a0 = 0, a1 = 360) => { // flames leaning outward all round, from angle a0 to a1
    const n = 40, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n) * DEG; P.push(cos(a) * r0, 0, sin(a) * r0, cos(a) * r1, h, sin(a) * r1); U.push(i / n, 0, i / n, 1); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
    const m = k.mesh(geo.raw(P, null, U, I), FIRE(), { x, y, h: 1.5 }); m.renderOrder = 3; m.receiveShadow = false; return m;
  };

  /* ================= THE POT =================
   * It leans toward the player and is sunk in the table, so its mouth faces you and its front lip is level with the playfield. */
  {
    const { x, y } = POT, rimH = a => 17 - 21 * sin(a), a0 = 137 * DEG, a1 = 403 * DEG, N = 56, at = i => a0 + (a1 - a0) * i / N, tone = { x, y };
    const line = []; for (let i = 0; i <= N; i++) { const a = at(i); line.push([cos(a) * 49, sin(a) * 49, rimH(a)]); }
    put('gloss', tube(line, u => 5.6 * Math.min(1, .55 + 6 * Math.min(u, 1 - u)), 12), '#fff4de', tone); // white enamel rim
    { const L = line.map((p, i) => { const a = at(i); return [cos(a) * 45.3, sin(a) * 45.3, p[2] + 2.6]; }); put('gloss', tube(L, 1.25, 6), '#1c49b0', tone); }
    const skin = (r0, r1, top, low, out) => { const P = [], I = []; for (let i = 0; i <= N; i++) { const a = at(i); P.push(cos(a) * r1, Math.max(.4, rimH(a) + top), sin(a) * r1, cos(a) * r0, low, sin(a) * r0); if (i) { const q = i * 2; out ? I.push(q - 2, q, q - 1, q, q + 1, q - 1) : I.push(q - 2, q - 1, q, q, q - 1, q + 1); } } return geo.raw(P, null, null, I); };
    put('gloss', skin(51.5, 54.2, -1, 0, true), '#2358cc', tone); put('gloss', skin(43, 44.5, -1, 0, false), '#8e120c', tone);
    for (const s of [-1, 1]) { const b = (270 + s * 47) * DEG, H = 32; put('gloss', tube([[cos(b - s * .26) * 53, sin(b - s * .26) * 53, H], [cos(b - s * .2) * 65, sin(b - s * .2) * 65, H + 5], [cos(b) * 70, sin(b) * 70, H + 6.5], [cos(b + s * .2) * 65, sin(b + s * .2) * 65, H + 5], [cos(b + s * .26) * 53, sin(b + s * .26) * 53, H]], 3.5, 10), '#1f50c0', tone); }
    // cheeks: a wooden counter on each side that leads to the chopping board
    for (const s of [-1, 1]) put('satin', prism([[x + s * 55, y - 6], [x + s * 55, y + 61], [x + s * 51, y + 62.5], [x + s * 33.5, y + 34], [x + s * 41, y + 26], [x + s * 50, y + 8]], 0, 20, 1.6), '#e2a552');
    /* the sauce: a pool that tilts with the pot and comes forward to the lip */
    const sauceTex = k.tex(256, 256, (c, w) => { c.fillStyle = radial(c, 128, 128, 8, 132, '#ff5a26', [.3, '#ee2f14'], [.75, '#c9150d'], '#8c0a08'); c.fillRect(0, 0, w, w); c.translate(128, 128); const r = PP.rng(4); for (let i = 0; i < 26; i++) { const R = 14 + r() * 104, a = r() * TAU, l = .6 + r() * 1.7; c.beginPath(); c.arc(0, 0, R, a, a + l); c.lineWidth = 3 + r() * 7; c.lineCap = 'round'; c.strokeStyle = i % 2 ? 'rgba(120,4,4,.42)' : 'rgba(255,150,84,.5)'; c.stroke(); } for (let i = 0; i < 26; i++) { const R = 20 + r() * 96, a = r() * TAU; c.save(); c.translate(cos(a) * R, sin(a) * R); c.rotate(r() * 6); c.fillStyle = i % 3 ? '#ffe9b0' : '#4fae2a'; c.beginPath(); if (i % 3) c.ellipse(0, 0, 3.6, 2.3, 0, 0, TAU); else { c.lineWidth = 3.4; c.strokeStyle = '#5cc02e'; c.arc(0, 0, 5, 0, TAU); c.stroke(); } if (i % 3) c.fill(); c.restore(); } });
    sauceTex.center.set(.5, .5); const P = [], U = [], I = [], nr = 14, na = 52; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = i / na * TAU, f = sin(a) > .66 ? 1 + .16 * Math.min(1, (sin(a) - .66) * 5) : 1, r = 44.6 * f * j / nr, X = cos(a) * r, Y = sin(a) * r, e = Math.min(1, (1 - j / nr) * 44 / 12), lip = .3 + 5.2 * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), q = clamp((Y - 6) / 26, 0, 1), H = mix(14.5 - .43 * Y + (j < nr ? 1.2 : 0), lip, q * q * (3 - 2 * q)); P.push(X, H, Y); U.push(.5 + X / 98, .5 - Y / 98); if (i && j) { const q = j * (na + 1) + i, m = q - na - 1; I.push(m - 1, q, q - 1, m - 1, m, q); } }
    const sauceM = new T.MeshStandardMaterial({ map: sauceTex, roughness: .1, metalness: 0, envMapIntensity: .95, emissive: '#c81400', emissiveIntensity: .1 }), pool = k.mesh(geo.raw(P, null, U, I), sauceM, { x, y }); pool.receiveShadow = true;
    /* bubbles: each swells, shines and pops */
    const nb = 13, bub = new T.InstancedMesh(ball(1, 12), new T.MeshStandardMaterial({ color: '#ff4a20', roughness: .05, envMapIntensity: 2, emissive: '#c01808', emissiveIntensity: .5 }), nb), B = Array.from({ length: nb }, (_, i) => ({ t: -i * .17, x: 0, y: 0, r: 0, d: 1 })), M = new T.Matrix4(); bub.frustumCulled = false; k.add(bub, { x, y });
    const fire1 = blaze(x, y, 55, 68, 17, 122, 418); const white = C('#fff6e8'); const plain = C('#ffffff').multiplyScalar(.74), glow = C('#c81400'), froth = C('#ff4a20').multiplyScalar(.74), hues = RECIPE.map(r => C(r.color)), dyes = hues.map(q => q.clone().multiplyScalar(.5).addScalar(.06)); let boil = 0, puff = 0, heatUp = .1;
    k.each((dt, t) => {
      const s = S(), hot = s.show ? 1.6 : s.mega ? 1.25 : s.heat; boil += (hot - boil) * Math.min(1, dt * 3); sauceTex.rotation = -t * (.12 + boil * .55); const cooking = s.show === 'cook' && s.cook > 0, ease = Math.min(1, dt * 4); sauceM.emissive.lerp(cooking ? hues[s.cook - 1] : glow, ease); sauceM.color.lerp(cooking ? dyes[s.cook - 1] : plain, ease); bub.material.color.lerp(cooking ? hues[s.cook - 1] : froth, ease); bub.material.emissive.lerp(cooking ? dyes[s.cook - 1] : glow, ease); heatUp += ((cooking ? .62 : .07 + boil * .13) - heatUp) * ease; sauceM.emissiveIntensity = heatUp * (boil > .95 ? 1 + .22 * sin(t * 9) : 1); // each sauce takes its own colour while it cooks
      const hit = k.run.L.map['hole:pot'].hitT, since = hit == null ? 9 : k.run.world.t - hit, w = since >= 0 && since < .5 ? 1 - since * 2 : 0; pool.position.y = sin(w * 14) * w * 2.2;
      for (let i = 0; i < nb; i++) { const b = B[i]; b.t += dt * (.75 + boil * 1.5) / b.d; if (b.t >= 1 || b.r === 0) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * 37; b.x = cos(a) * q; b.y = sin(a) * q * .9 - 3; b.r = 2.4 + Math.random() * (2.6 + boil * 3.4); b.d = .7 + Math.random() * .9; if (b.t >= 1) b.t = 0; } const u = Math.max(0, b.t), z = b.r * (u < .85 ? Math.sin(u / .85 * 1.571) : 1 + (u - .85) * 2) * (u > .96 ? 0 : 1); M.makeScale(z, z * .75, z); M.setPosition(b.x, Math.max(4.6, 15 - .43 * b.y) + z * .1, b.y); bub.setMatrixAt(i, M); } bub.instanceMatrix.needsUpdate = true;
      if ((puff -= dt) < 0 && !k.view.calm) { puff = .34 - boil * .13; k.view.puff(x + (Math.random() - .5) * 56, y - 12 + (Math.random() - .5) * 30, 24, (Math.random() - .5) * 14, -16, 36 + boil * 20, 3, 24, 1.5, white, .09 + boil * .07, 0, 1.7); } // steam
      const f = .55 + boil * .75 + (s.show ? .5 : 0); fire1.scale.y = f * (1 + .16 * sin(t * 23) + .1 * sin(t * 37)); fire1.scale.x = fire1.scale.z = 1 + .012 * sin(t * 17); fire1.material.map === flame && (fire1.material.opacity = Math.min(1, .55 + boil * .5));
    });
  }
  k.each((dt, t) => { flame.offset.x = Math.floor(t * 14) * .31 % 1; }); // the fire flickers by stepping along its strip

  /* ================= THE FOUR INGREDIENTS ================= */
  {
    const star = (r, r2, n, h) => { const P = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = i % 2 ? r2 : r; P.push([cos(a) * q, sin(a) * q]); } return prism(P, h, h + 1.3, .5); };
    const VEG = {
      tomato: [[lobed([[0, 1], [7, 1.4], [12, 6], [13.2, 13], [11.2, 20], [6, 24], [2.5, 23.4], [0, 22.6]], 30, 5, .1), '#e8200f', { h: 3 }], [warp(star(9.5, 2.6, 5, 26.4), (x, h, y) => [x, h - (x * x + y * y) * .035, y]), '#3f9a22'], [tube([[0, 0, 26], [.6, -.4, 29], [2, -1.4, 31.5]], 1.3, 6), '#4fae2a']],
      onion: [[lobed([[0, 1], [5, 1.4], [11.6, 7], [13.2, 13], [10.8, 19.5], [5.4, 24], [2.4, 28], [1.2, 33], [0, 33.4]], 32, 9, .055), '#a22a78', { h: 2 }], ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + .35; return [tube([[cos(a) * 12.5, sin(a) * 12.5, 9], [cos(a) * 12.4, sin(a) * 12.4, 16], [cos(a) * 9.1, sin(a) * 9.1, 22.8], [cos(a) * 3.6, sin(a) * 3.6, 28]], .5, 5), '#d678b4']; }), [tube([[0, 0, 31], [.8, -.8, 36], [2.6, -1.6, 39]], u => 1.8 - u * 1.2, 6), '#d9c27a']],
      garlic: [[lobed([[0, 1], [6, 1.2], [12.2, 5.5], [13, 11], [10, 17], [5, 22], [2.8, 27], [2.1, 33], [1.7, 36], [0, 36.2]], 36, 7, .2), '#fff6e6', { h: 2 }], [lobed([[0, 1], [6.1, 1.1], [12.4, 5.2], [12.7, 7.4]], 36, 7, .2), '#e9c9d8', { h: 2 }]],
      lime: [[warp(ball(13.2, 26), (x, h, y) => [x, Math.min(h, 7.5), y]), '#5cb818', { h: 14 }], [cyl(10.9, 10.9, .7, 30), '#f3ffcf', { h: 21.4 }], ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 360, b = [[1.6, 0], [9.2, -3], [9.7, 0], [9.2, 3]]; return [prism(b, 0, .9, .25), '#a5e23a', { h: 21.9, ry: a }]; })],
    };
    ING.forEach((n, i) => {
      const key = 'target:' + n, a = (122.25 - i * 21.5) * DEG, R = 70.5, m = vc('veg' + i, { emissive: ING_COL[i], emissiveIntensity: 0 }), g = thing(VEG[n], m, { x: POT.x + cos(a) * R, y: POT.y + sin(a) * R, ry: 0 }), plate = k.mesh(box(27.5, 11, 4.4), k.gloss('#fff3da', .3), { x: POT.x + cos(a) * (BANK - .4), y: POT.y + sin(a) * (BANK - .4), ry: a / DEG - 90 }, { cast: true }); let d = 0;
      if (n === 'lime') g.rotation.x = .5; k.each((dt, t) => { const q = k.run.L.map[key], s = S(); d += ((q.down ? 1 : 0) - d) * Math.min(1, dt * (q.down ? 20 : 9)); g.visible = plate.visible = d < .985; g.position.y = -d * 40 + (1 - d) * Math.abs(sin(t * 5.2 + i)) * (s.ing && !s.ing[i] && !s.mega && !s.swarm ? 1.6 : 0); plate.position.y = 5.5 - d * 16; m.emissiveIntensity = k.hit(key, .14) * 1.6; g.rotation.y = -(a / DEG - 90) * DEG * .4 + sin(t * 1.7 + i * 2) * .06; });
    });
  }

  /* ================= THREE PANS ON THE FIRE ================= */
  {
    const [[ax, ay], [bx, by], [cx, cy]] = [PANS.pot, PANS.pan, PANS.kettle], lit = []; for (const [n, [x, y]] of Object.entries(PANS)) { lit.push(['bump:' + n, blaze(x, y, 24, 34, 15)]); k.bulb(x, y, { show: false, r: 96, a: .75, color: '#ff9a3a' }); }
    // copper stock pot: the lid jumps
    put('metal', lathe([[0, 2], [22, 2], [23.6, 4], [23.8, 24], [24.6, 26], [23, 26.4]], 36), '#e07a3e', { x: ax, y: ay }); for (const s of [-1, 1]) put('metal', tube([[s * 22, -6, 23], [s * 28.5, -5, 28.5], [s * 30, 0, 29.4], [s * 28.5, 5, 28.5], [s * 22, 6, 23]], 1.9, 8), '#ffd27a', { x: ax, y: ay, ry: 35 });
    const lid = thing([[lathe([[0, 0], [23.4, 0], [24.4, 1.4], [23, 3], [15, 6.4], [6, 8.2], [0, 8.6]], 36), '#f0905a'], [lathe([[24.6, .4], [25.2, 1.6], [24.2, 2.6]], 36), '#ffd9a0'], [lathe([[0, 8], [2.4, 8.4], [2.2, 10.6], [4.8, 12.6], [4.6, 15], [0, 16.4]], 16), '#2a1812']], METAL(), { x: ax, y: ay, h: 26 });
    // iron skillet with a fried egg: the egg jumps
    put('satin', lathe([[0, 3], [19, 3], [22.5, 5], [24.4, 15], [25, 17], [23.4, 17.4], [21.4, 7.4], [18, 6.4], [0, 6.4]], 36), '#2b2a30', { x: bx, y: by }); put('satin', prism([[22, -4.6], [42, -3.4], [55, -4.6], [58, 0], [55, 4.6], [42, 3.4], [22, 4.6]], 30, 34, 1.4), '#26252b', { x: bx, y: by, ry: -28 }); put('satin', tube([[21, 0, 14], [26, 0, 26], [30, 0, 32]], 3, 8), '#26252b', { x: bx, y: by, ry: -28 }); put('metal', lathe([[2.4, 0], [3.6, .8], [2.4, 1.6]], 14), '#c8ccd6', { x: bx + cos(-28 * DEG) * 52, y: by + sin(-28 * DEG) * 52, h: 33.4 });
    const white = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 16.4 + 2.2 * sin(a * 3 + 1) + 1.5 * sin(a * 5); white.push([cos(a) * r, sin(a) * r]); } const egg = thing([[prism(white, 0, 3.2, 1.5), '#ffffff'], [warp(ball(7.6, 22), (x, h, y) => [x, Math.max(0, h) * .82, y]), '#ffb30f', { h: 2.6, x: -1.5, y: 1 }], [ball(1.5, 8), '#fff6c8', { x: -4.4, y: -1.4, h: 7.6 }]], GLOSS(), { x: bx, y: by, h: 7 });
    // enamel kettle: it whistles
    put('gloss', lathe([[0, 2], [21, 2], [24, 7], [23.4, 15], [17, 23], [11, 26.4], [0, 27]], 36), '#fff1d6', { x: cx, y: cy }); put('gloss', lathe([[23.7, 6], [24.5, 8.4], [24.2, 10.8]], 36), '#1f55c8', { x: cx, y: cy }); put('gloss', tube([[-16, 6, 14], [-22.5, 9.2, 24], [-27.5, 11.6, 32]], u => 5 - u * 2.2, 10), '#fff1d6', { x: cx, y: cy }); for (let i = 0; i < 6; i++) { const a = (i * 60 + 20) * DEG; put('gloss', ball(2.6, 10), i % 2 ? '#e2261a' : '#1f55c8', { x: cx + cos(a) * 19, y: cy + sin(a) * 19, h: 19, s: [1, .5, 1] }); }
    const cap = thing([[lathe([[0, 0], [11.4, 0], [11.8, 1.4], [6, 4], [0, 4.6]], 26), '#1f55c8'], [ball(3.6, 14), '#e2261a', { h: 7 }], [tube([[-15, -3.4, 0], [-10, -2.3, 13], [0, 0, 17], [10, 2.3, 13], [15, 3.4, 0]], 2, 8), '#26252b', { h: -3 }]], GLOSS(), { x: cx, y: cy, h: 26 });
    k.each((dt, t) => { const s = S(), heat = s.show ? 1 : s.heat || 0; const a = k.hit('bump:pot', .32), b = k.hit('bump:pan', .42), c = k.hit('bump:kettle', .34);
      lid.position.y = 26 + sin(a * 3.14) * 9 + heat * Math.abs(sin(t * 31)) * .8; lid.rotation.z = sin(a * 9) * a * .3 + heat * sin(t * 27) * .02; lid.rotation.x = cos(a * 11) * a * .2; egg.position.y = 7 + sin(b * 3.14) * 17; egg.rotation.y = -b * 6.28; egg.rotation.z = sin(b * 6.28) * .3; cap.position.y = 26 + sin(c * 3.14) * 6; cap.rotation.y = sin(c * 20) * c * .2;
      for (let i = 0; i < 3; i++) { const h = k.hit(lit[i][0], .3), f = lit[i][1]; f.scale.y = (.5 + heat * .55) * (1 + .18 * sin(t * 21 + i * 2)) + h * 1.5; f.scale.x = f.scale.z = 1 + h * .28; } });
  }

  /* ================= THE TRAPDOOR ================= */
  {
    const { x, y, r } = HATCH, R = r + 1.5, disc = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; disc.push([R + cos(a) * R, sin(a) * R]); } const parts = [[prism(disc, .3, 2, .6), '#a5662c']]; for (let i = -2; i <= 2; i++) { const w = Math.sqrt(R * R - (i * 9) ** 2) - 1.5; parts.push([box(w * 2, .5, 8.2), i % 2 ? '#c98440' : '#dba058', { x: R, y: i * 9, h: 2.1 }]); }
    for (const s of [-1, 1]) parts.push([box(R * 1.72, .9, 4), '#3a3f4c', { x: R * .95, y: s * 11.5, h: 2.7 }]); parts.push([new T.TorusGeometry(5.4, 1.25, 8, 22).rotateX(Math.PI / 2), '#e8ebf2', { x: R * 1.45, h: 3.6 }], [ball(1.9, 10), '#e8ebf2', { x: R * 1.45 - 5.4, h: 3.2 }]);
    // hinged on the left, so balls can fall in from above and from below
    const door = thing(parts, SATIN(), { x: x - R, y }), throat = k.decal(x, y, r * 2.1, r * 2.1, (c, w) => { c.beginPath(); c.arc(w / 2, w / 2, w / 2 - .6, 0, TAU); c.fillStyle = radial(c, w / 2, w / 2 + 2, 2, w / 2, '#1a0004', [.35, '#4a0610'], [.7, '#b81f2c'], [.9, '#ff6a5a'], '#7a1018'); c.fill(); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w / 2, w / 2 + 1.5, w * (.17 + i * .1), 0, TAU); c.lineWidth = 1.4; c.strokeStyle = 'rgba(255,170,150,.35)'; c.stroke(); } }, { h: .45, res: 4, glow: true }); throat.renderOrder = 1; const green = C('#b8ff8a'); let d = 0, v = 0, breath = 0;
    k.each((dt, t) => { const s = S(), since = k.run.world.t - s.pop, goal = s.lit || since < .9 && since >= 0 && s.pop > 0 ? 1 : 0; v += ((goal - d) * 160 - v * 13) * dt; d = clamp(d + v * dt, 0, 1.12); if (d === 0 && v < 0) v = 0; door.rotation.z = d * 1.8 + (d > .9 ? sin(t * 6) * .03 : 0) + (goal || !s.hatch ? 0 : Math.max(0, sin(t * 2.2 + 1) - .9) * s.hatch * .16); throat.material.opacity = d > .02 ? .8 + .2 * sin(t * 6) : 0; throat.visible = d > .02; if (d > .5 && (breath -= dt) < 0 && !k.view.calm) { breath = .3; k.view.puff(x + (Math.random() - .5) * 20, y + (Math.random() - .5) * 20, 3, 0, 0, 46, 2, 9 + Math.random() * 8, 1, green, .9, 12, .4); } });
  }
  dress2(k, { put, bags, vc, thing, warp, lobed, GLOSS, SATIN, METAL, blaze, C, S, mix });
  for (const [n, L] of Object.entries(bags)) if (L.length) k.mesh(geo.merge(L), { gloss: GLOSS, satin: SATIN, metal: METAL }[n](), null, { cast: true });
  // paint and plastic keep out of the tone curve too, or every red turns to salmon
  k.root.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && m.metalness < .5 && (!m.transparent || m.map && m.opacity > .9) && m.toneMapped && m !== k.field.material) { m.toneMapped = false; m.color.multiplyScalar(.74); if (m.map && m.map.image && m.map.image.width === 960) m.envMapIntensity = .12; m.needsUpdate = true; } }); // (the 960 wide picture is the counter below the flippers)
  for (const [c, r] of [[k.theme.rail, .38], [k.theme.corner, .4]]) k.gloss(c, r).envMapIntensity = .3;
}

/* the second half of the kitchen: ramps, grinder, avocado, salt, and everything hanging round the walls */
function dress2(k, u) {
  const { put, vc, thing, warp, GLOSS, SATIN, METAL, C, S, mix } = u, T = k.THREE, geo = k.geo, { lathe, tube, ball, cyl, box, prism } = geo, { sin, cos } = Math, clamp = PP.clamp;
  /* a small chile for heaps and garlands, cheap to draw. hue: body colour */
  const chil = (hue, at, o = {}) => { const r = o.r || 6, len = o.len || 40, g = geo.pepper(Object.assign({ len, r, bend: .3, seg: 11, sides: 10, seed: 3 }, o)), st = geo.stem({ r: r * .86, len: r * 2, side: .3, rise: o.rise == null ? .5 : o.rise }), m = k._m(at); u.bags.gloss.push({ g, m, c: C(hue) }, { g: st, m, c: C('#4fae2a') }); };
  const HOT = ['#e2200f', '#ff7a12', '#ffc21c', '#3fa524', '#c4120c'];

  /* ---- H-O-T: the lanes run between two fat chiles ---- */
  chil('#3fa524', { x: 241, y: 69, h: 13, ry: 90 }, { len: 46, r: 7.4, bend: .1, seg: 20, sides: 16 }); chil('#ff8a12', { x: 283, y: 69, h: 13, ry: 90 }, { len: 46, r: 7.4, bend: -.1, seg: 20, sides: 16 });

  /* ---- left ramp: a clear chute with sauce running down it ---- */
  {
    const p = k.run.L.map['ramp:left'], n = p.pts.length, side = (i, o, dh) => { const a = p.pts[Math.max(0, i - 1)], b = p.pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = p.pts[i]; return [q[0] - (b[1] - a[1]) / l * o, q[1] + (b[0] - a[0]) / l * o, q[2] + dh]; }, wide = i => mix(26, 17.5, Math.min(1, p.s[i] / 120)), idx = []; for (let i = 0; i < n; i += 3) idx.push(i); idx.push(n - 1);
    const over = i => clamp((p.s[i] - 235) / 110, 0, 1), strip = (prof, lift, slim, fade) => { const P = [], U = [], I = [], K = [], m = prof.length; idx.forEach((i, a) => { prof.forEach(([o, h], b) => { const q = side(i, o * wide(i) * mix(1, slim, over(i)), .5 + lift + h * Math.min(1, .35 + p.s[i] / 90)); P.push(q[0], q[2], q[1]); K.push(1, 1, 1, mix(1, fade, over(i))); U.push((o + 1) / 2, p.s[i] / 90); if (a && b) { const z = a * m + b, y = z - m; I.push(z, y, z - 1, y, y - 1, z - 1); } }); }); const g = geo.raw(P, null, U, I); g.setAttribute('color', new T.Float32BufferAttribute(K, 4)); return g; };
    const glass = new T.MeshStandardMaterial({ color: '#ff2010', vertexColors: true, roughness: .06, transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide, envMapIntensity: .9, emissive: '#c01404', emissiveIntensity: .25, toneMapped: false }), wall = k.mesh(strip([[-1, 17], [-.98, 6], [-.86, 1], [-.6, 0], [.6, 0], [.86, 1], [.98, 6], [1, 17]], 0, 1, .42), glass); wall.renderOrder = 4;
    const flow = k.tex(64, 256, (c, w, h) => { c.fillStyle = lin(c, 0, 0, w, 0, '#b8100a', [.3, '#e8260e'], [.7, '#e8260e'], '#b8100a'); c.fillRect(0, 0, w, h); const r = PP.rng(8); for (let i = 0; i < 26; i++) { const X = r() * w, Y = r() * h, L = 40 + r() * 90; for (const o of [-h, 0, h]) { c.beginPath(); c.moveTo(X, Y + o); c.bezierCurveTo(X + 8, Y + o + L * .3, X - 8, Y + o + L * .6, X + 2, Y + o + L); c.lineWidth = 2 + r() * 5; c.lineCap = 'round'; c.strokeStyle = i % 3 ? 'rgba(255,130,70,.5)' : 'rgba(120,4,2,.5)'; c.stroke(); } } for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(r() * w, r() * h, 2 + r() * 2, 0, TAU); c.fillStyle = 'rgba(255,220,170,.9)'; c.fill(); } }, { repeat: [1, 1] });
    const run = k.mesh(strip([[-.62, .3], [-.4, 1.2], [0, 1.7], [.4, 1.2], [.62, .3]], .5, .42, .8), new T.MeshStandardMaterial({ map: flow, vertexColors: true, roughness: .1, color: '#d8d8d8', transparent: true, opacity: .86, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1, emissive: '#ff2a08', emissiveMap: flow, emissiveIntensity: .12, toneMapped: false })); run.renderOrder = 4; run.receiveShadow = false;
    for (const s of [-1, 1]) put('gloss', tube(idx.map(i => side(i, s * wide(i), .5 + 17 * Math.min(1, .35 + p.s[i] / 90))), 1.7, 7), '#ff3a1e');
    // supports stand on the rail or in the crate behind the mouth, never where a ball can roll
    for (const [y, x0, h0] of [[300, -4, 44], [430, -4, 44], [560, -4, 44]]) { let i = Math.floor(n * .45); while (i < n - 1 && p.pts[i][1] < y) i++; const e = side(i, wide(i), 14); put('metal', tube([[x0, y, h0], [x0 + 1, y, e[2] - 2], [e[0], e[1], e[2]]], 1.6, 7), '#c4cbd6'); } for (const [x, y, h] of [[70, 345, 21], [68, 300, 48]]) put('metal', cyl(1.9, 1.9, h + 14), '#c4cbd6', { x, y });
    put('metal', geo.raw([-18, .4, -24, 9, 2.2, -24, 9, 2.2, 24, -18, .4, 24], null, null, [0, 2, 1, 0, 3, 2]), '#c8ced8', { x: p.pts[0][0], y: p.pts[0][1], ry: Math.atan2(p.ty, p.tx) / DEG });
    k.each((dt, t) => { flow.offset.y = -t * .85 % 1; });
  }

  /* ---- right ramp: chrome wire, strung with chiles ---- */
  {
    const p = k.run.L.map['ramp:right'], n = p.pts.length; let next = 150, j = 0; for (let i = 4; i < n - 6; i++) if (p.s[i] > next) { next = p.s[i] + 27; const a = p.pts[i - 1], b = p.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = j % 2 ? 1 : -1, q = p.pts[i], x = q[0] - (b[1] - a[1]) / l * 18.5 * s, y = q[1] + (b[0] - a[0]) / l * 18.5 * s; if (x < 474 && (y < 520 || y > 648)) chil(HOT[j % 5], { x, y, h: q[2] + 13, ry: 90 + (j * 37 % 40) - 20, rz: -24 }, { len: 21 + j % 3 * 3, r: 4.2, seed: j }); j++; }
    for (const y of [300, 420, 540]) { let i = Math.floor(n * .5); while (i < n - 1 && p.pts[i][1] < y) i++; const q = p.pts[i]; put('metal', tube([[481, y, 29], [481, y, q[2] + 13], [q[0] + 16.5, q[1], q[2] + 15]], 1.5, 7), '#c4cbd6'); } put('metal', cyl(1.7, 1.7, 58), '#c4cbd6', { x: 391, y: 262 }); // these stand on the lane wall
  }

  /* ---- the grinder: a paddle with a crank in the lane, and the big wooden mill it turns in the corner ---- */
  {
    const p = k.run.L.map['spin:grind'], w = Math.hypot(p.x2 - p.x1, p.y2 - p.y1), a = Math.atan2(p.y2 - p.y1, p.x2 - p.x1) / DEG, H = 23, blade = k.tex(128, 96, (x, W, h) => { x.fillStyle = lin(x, 0, 0, 0, h, '#ffd45a', '#f09a1c'); x.fillRect(0, 0, W, h); x.lineWidth = 7; x.strokeStyle = '#7a1206'; x.strokeRect(3, 3, W - 6, h - 6); chile(x, 26, 50, 84, 17, -8, .16, undefined, { line: 3 }); });
    const face = new T.MeshStandardMaterial({ map: blade, roughness: .3, metalness: .1 }), g = new T.Group(), pad = new T.Mesh(box(w * .76, 25, 2), face), rod = new T.Mesh(geo.merge([{ g: tube([[-w / 2 - 9, 0, 0], [0, 0, 0], [w / 2 - 1, 0, 0]], 1.5, 8), c: C('#dfe4ea') }, { g: tube([[-w / 2 - 8, 0, 0], [-w / 2 - 8.5, 12, 0]], 1.7, 8), c: C('#dfe4ea') }, { g: ball(3.6, 14), m: k._m({ x: -w / 2 - 8.5, y: 13 }), c: C('#ffb01e') }]), METAL()); g.add(pad, rod); g.position.y = H; const hold = new T.Group(); hold.add(g); k.add(hold, { x: (p.x1 + p.x2) / 2, y: (p.y1 + p.y2) / 2, ry: a }); put('metal', cyl(2.6, 2.2, H + 3), '#e8ebf2', { x: p.x1, y: p.y1 }); put('metal', cyl(2.6, 2.2, H + 3), '#e8ebf2', { x: p.x2, y: p.y2 });
    // the mill lies on the corner plate, head turning with the paddle
    const wood = '#a4521e', body = [[lathe([[0, 0], [17, 0], [17.6, 3], [15, 8], [11.5, 22], [12.6, 34], [16.4, 44], [16.8, 48], [0, 48]], 30), wood], [lathe([[17.2, 3], [18, 5], [17, 7]], 30), '#ffcf5a'], [lathe([[16.6, 44], [17.6, 46.4], [16.6, 48.4]], 30), '#ffcf5a']];
    const rest = { x: 27, y: 72, h: 60, ry: -45, s: 1.16 }, tip = (parts, off) => parts.map(([q, c]) => [q.rotateZ(-Math.PI / 2).translate(off, 0, 0), c]); thing(tip(body, 0), GLOSS(), rest); const head = thing(tip([[u.lobed([[0, 0], [15.6, 0], [16.6, 3], [14, 7], [16.4, 13], [13.6, 21], [5, 25], [0, 25.6]], 48, 8, .13), wood], [lathe([[4, 24], [6, 26], [6.6, 30], [4, 33.6], [0, 34.4]], 20), '#ffcf5a']], 0), GLOSS(), Object.assign({}, rest, { x: rest.x + cos(-45 * DEG) * 49 * 1.16, y: rest.y + sin(-45 * DEG) * 49 * 1.16 })); const base = head.rotation.clone(); let turn = 0, was = 0;
    k.each(dt => { const q = k.run.L.map['spin:grind']; g.rotation.x = q.a - .8; turn += (q.a - was) * .16; was = q.a; head.rotation.copy(base); head.rotateX(turn); });
  }

  /* ---- the avocado: on a spring, and not happy about it ---- */
  {
    const skin = warp(lathe([[0, -15], [6, -14], [12, -9.6], [15.3, -1], [14, 7], [10, 16], [7.4, 24], [4.6, 29], [0, 31]], 30), (x, h, y) => { const q = 1 + .018 * sin(h * 1.7 + Math.atan2(y, x) * 5) + .014 * sin(h * 2.9 - Math.atan2(y, x) * 7); return [x * q, h, y * q]; }).rotateX(-Math.PI / 2);
    const g = thing([[skin, '#4c8a1c'], [tube([[0, -30, 0], [1, -34, 2]], 1.8, 7), '#7a4a1c'], ...[-1, 1].flatMap(s => [[ball(5.6, 16), '#ffffff', { x: s * 5.6, y: -3, h: 12.4 }], [ball(2.5, 12), '#140808', { x: s * 5, y: .4, h: 16.4 }], [tube([[s * 2, -7, 17.6], [s * 6, -8.6, 19.2], [s * 10, -7, 17.4]], 1.3, 6), '#1c3a08']]), [tube([[-5, 8.6, 11.4], [0, 10.4, 10.4], [5, 8.6, 11.4]], 1.2, 6), '#1c3a08']], GLOSS(), { x: AVO.x, y: AVO.y, h: 15 }), coil = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 5; coil.push([cos(a) * 6, -i * .62, 13 + sin(a) * 6]); } const spring = k.mesh(tube(coil, 1, 5), k.metal('#e6eaf0', .2), { x: AVO.x + 2, y: AVO.y - 24 });
    k.each((dt, t) => { const m = k.run.L.map['mover:avo'], h = k.hit('mover:avo', .5); g.position.set(m.x, 15 + sin(h * 14) * h * 2, m.y); g.scale.set(1 + h * .16 * sin(h * 16), 1, 1 - h * .2 * sin(h * 16)); g.rotation.y = sin(t * 2.3) * .05 + sin(h * 20) * h * .25; spring.scale.z = 1 - m.s / 34; });
  }

  /* ---- a salt shaker, hopping when hit ---- */
  { const g = thing([[lathe([[0, 0], [10.6, 0], [11.4, 2], [10.4, 22], [9.4, 24]], 26), '#fff6e4'], [lathe([[10, 23], [10.6, 24], [10.6, 28], [8.6, 32.4], [4, 34.4], [0, 34.8]], 26), '#c9d2e2'], ...[0, 1, 2, 3, 4, 5].map(i => [ball(1.25, 7), '#2a2430', { x: cos(i * TAU / 6) * 5, y: sin(i * TAU / 6) * 5, h: 33.6 }]), [ball(1.25, 7), '#2a2430', { h: 34.6 }], [prism([[-6, 0], [-3, -2.4], [3, -2.4], [6, 0], [3, 2.4], [-3, 2.4]], 0, .8, .2), '#2358cc', { y: 10.9, h: 13, rx: 88 }]], GLOSS(), { x: 68.5, y: 456 }); const face = k.mesh(box(23, 15, 4.6), k.gloss('#2358cc', .25), { x: 68.5, y: 469.5, h: 7.5, ry: Math.atan2(466 - 473, 80 - 57) / DEG }, { cast: true }); k.each(() => { const h = k.hit('target:salt', .3); g.position.y = sin(h * 3.14) * 9; g.rotation.x = -sin(h * 6.28) * .22; face.rotation.x = sin(h * 9) * h * .2; }); }

  /* ---- heaps in the crates behind the ramps. Every chile is tried until it lies wholly inside its crate ---- */
  { const r = PP.rng(21), heap = (P, n, hues, lift) => { const xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); let done = 0; for (let i = 0; i < 700 && done < n; i++) { const x = mix(x0, x1, r()), y = mix(y0, y1, r()), a = r() * 360, len = 27 + r() * 19, w = 5.4 + r() * 2; let ok = true; for (const f of [-.24, .15, .5, .8, 1.06]) for (const e of [-1, 0, 1]) if (!PP.inPoly(P, x + cos(a * DEG) * len * f - sin(a * DEG) * w * e, y + sin(a * DEG) * len * f + cos(a * DEG) * w * e)) ok = false; if (!ok) continue; chil(hues[Math.floor(r() * hues.length)], { x, y, h: lift + done / n * 11, ry: a, rz: (r() - .5) * 14 }, { len, r: w, bend: (r() - .5) * .3, seed: i + 5 }); done++; } };
    heap([[334, 88], [424, 193], [424, 385], [396, 385], [394, 296], [386, 262], [356, 262], [352, 172], [330, 108]], 34, HOT, 7); heap([[52, 300], [52, 262], [57, 212], [76, 160], [118, 106], [176, 70], [194, 80], [194, 106], [146, 132], [126, 172], [122, 262], [74, 262], [66, 300]], 24, ['#3fa524', '#6cc42e', '#2c8420', '#ffc21c'], 7);
  }

  /* ---- corners: a garland of dried chiles, marigolds and garlic ---- */
  { const r = PP.rng(33); for (let i = 0; i < 15; i++) { const row = Math.floor(i / 5), a = 97 + (i % 5) * 18.5 + row * 6 + (r() - .5) * 6; chil(['#e2200f', '#c4120c', '#f0301a', '#ff7a12', '#d81a10'][(i * 2 + row) % 5], { x: 511 - row * 4 + cos(a * DEG) * 7, y: 1 + row * 5 + sin(a * DEG) * 7, h: 49 + row * 7, ry: a, rz: -3 }, { len: 66 - row * 11 + r() * 8, r: 7.4 + r() * 1.2, bend: (r() - .5) * .35, seed: i, seg: 14, sides: 12 }); } put('gloss', tube([[498, -6, 62], [510, 2, 70], [520, 12, 62]], 3, 8), '#2358cc');
    const bloom = (x, y, h, s, c) => { for (let q = 0; q < 3; q++) { const n = [11, 8, 5][q], R = [12, 8, 4][q]; for (let i = 0; i < n; i++) { const a = i / n * 360 + q * 17; put('satin', warp(ball(4.4 - q * .5, 7), (X, H, Y) => [X * 1.3, H * .55, Y]), c[(i + q) % 2], { x: x + cos(a * DEG) * R * s, y: y + sin(a * DEG) * R * s, h: h + q * 3.4 * s, ry: a, rz: 24 + q * 12, s }); } } put('satin', ball(3.4 * s, 9), c[1], { x, y, h: h + 10 * s }); }; bloom(516, -1, 66, 1.05, ['#ff9a12', '#ffb92a']); bloom(503, 107, 46, 1.05, ['#ffb92a', '#ff8a0a']); bloom(8, 10, 46, 1.25, ['#ff9a12', '#ffb92a']); bloom(16, 118, 46, 1.05, ['#ffb92a', '#ff8a0a']); bloom(104, 4, 46, 1.05, ['#ff8a0a', '#ffa81c']); bloom(424, 2, 46, 1.05, ['#ff9a12', '#ffb92a']); }

  /* ---- letters over the lamps, so a word can still be read when its light is on ---- */
  { const L = k.run.L.lamps.filter(p => p.text), cell = 96, cols = 6, rows = Math.ceil(L.length / cols), t = k.tex(cell * cols, cell * rows, c => { L.forEach((p, i) => { const f = cell / (p.s * 2); c.save(); c.beginPath(); c.rect(i % cols * cell + 3, Math.floor(i / cols) * cell + 3, cell - 6, cell - 6); c.clip(); c.translate((i % cols + .5) * cell, (Math.floor(i / cols) + .5) * cell); c.scale(f, f); c.font = `${p.textSize || p.s * 1.25}px ${PP.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a0a04'; c.fillText(p.text, 0, p.s * .06); c.restore(); }); }), P = [], U = [], I = []; L.forEach((p, i) => { const s = p.s, u0 = i % cols / cols, v0 = 1 - Math.floor(i / cols) / rows, b = i * 4; P.push(p.x - s, .95, p.y - s, p.x + s, .95, p.y - s, p.x + s, .95, p.y + s, p.x - s, .95, p.y + s); U.push(u0, v0, u0 + 1 / cols, v0, u0 + 1 / cols, v0 - 1 / rows, u0, v0 - 1 / rows); I.push(b, b + 2, b + 1, b, b + 3, b + 2); }); const m = k.mesh(geo.raw(P, null, U, I), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 3; m.receiveShadow = false; }

  /* warm bulbs */
  for (const [x, y, r] of [[220, 60, 70], [304, 60, 70], [118, 470, 80], [354, 470, 80], [58, 700, 80], [420, 700, 80]]) k.bulb(x, y, { show: false, r, a: .5 });
}

/* small effects when a part is hit, on top of the machine's own */
function onPart(v, e) {
  switch (e.ev) {
    case 'spin:grind': v.burst({ what: 'seeds', x: e.x, y: e.y, n: 2, color: '#2a1810', color2: '#8a6440', speed: .42, h: 28 }); break; // peppercorns
    case 'bump:pot': v.burst({ what: 'smoke', x: e.x, y: e.y, n: 5, h: 34, color: '#fff3df' }); break;
    case 'bump:pan': v.burst({ what: 'sparks', x: e.x, y: e.y, n: 7, h: 22, color: '#ffe07a', speed: .5 }); break; // spitting fat
    case 'bump:kettle': v.burst({ what: 'smoke', x: e.x - 30, y: e.y + 12, n: 7, h: 32, color: '#ffffff' }); break;
    case 'zone:sauce:in': v.burst({ what: 'splash', x: e.x, y: Math.min(e.y, POT.y + 34), n: 16, color: '#e0281a', color2: '#ff6a3a', h: 16, speed: .9 }); break;
    case 'ramp:left:out': v.burst({ what: 'splash', x: e.x, y: e.y, n: 9, color: '#ff3a1e', h: 24, speed: .5 }); break;
    case 'target:tomato': case 'target:onion': case 'target:garlic': case 'target:lime': v.burst({ what: 'seeds', x: e.x, y: e.y, n: 6, h: 18, speed: .8 }); break;
  }
}

/* ================================================================== *
 *  THE DOT DISPLAY: five small shows of its own (128 x 32 dots)
 * ================================================================== */
{
  const D = () => PP.dots || {}, put = (d, q, x0, x1, o) => { if (D().say) D().say(d, q, Object.assign({ x0, x1 }, o)); else { d.text(q.text || '', (x0 + x1) / 2, 6, { size: 'm', align: 'c' }); d.text(q.sub || '', (x0 + x1) / 2, 20, { size: 's', align: 'c' }); } }, rampK = (t, a, b) => PP.clamp((t - a) / (b - a), 0, 1);
  /* one ingredient, whole or half. side: 0 whole, -1 left half, 1 right half */
  const food = (d, name, x, y, side = 0) => { const R = 8, cut = (X, v, Y) => { if (side && (X - x) * side < 0) return; d.px(X, Y, v); }; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const r = Math.hypot(i, j * (name === 'ONION' || name === 'GARLIC' ? .92 : 1.12)); if (r > R) continue; let v = name === 'GARLIC' ? .95 : name === 'LIME' ? .62 : name === 'ONION' ? .5 : .72; if (i < -1 && j < -1 && r > 3 && r < 6) v = 1; if ((name === 'ONION' || name === 'GARLIC') && Math.abs(i) % 4 === (Math.abs(j) > 5 ? 1 : 2)) v *= .55; if (name === 'LIME' && r < 6.4) v = (i === 0 || j === 0 || Math.abs(i) === Math.abs(j)) ? .3 : 1; if (r > R - 1.1) v *= .7; cut(x + i, v, y + j); } if (name === 'ONION' || name === 'GARLIC') for (let k = 0; k < 4; k++) { cut(x, .9, y - R - k); cut(x + 1, .6, y - R - k); } else if (name === 'TOMATO') for (let k = -3; k <= 3; k++) cut(x + k, k % 2 ? .3 : 1, y - 6 + (k % 2 ? 1 : 0)); };
  /* the knife comes down and the thing falls in two */
  PP.anim('l1-chop', { ms: 1100, draw(d, t, k, q) {
    const c = k < .22 ? 0 : rampK(k, .22, .6), one = q.text in { TOMATO: 1, ONION: 1, GARLIC: 1, LIME: 1 } ? q.text : 'TOMATO', y = 17; d.rect(3, 27, 42, 3, .45); d.rect(3, 27, 42, 1, .8);
    if (!c) food(d, one, 24, y); else { const s = Math.sin(c * 1.57) * 6; food(d, one, 24 - s, y + c * 2, -1); food(d, one, 24 + s, y + c * 2, 1); if (c < .7) for (let i = 0; i < 9; i++) d.px(24 + (i - 4) * 5 * c, 14 - Math.sin(c * 3.1) * (4 + i % 3 * 4) + c * 10, 1 - c); }
    const dn = k < .22 ? rampK(k, .04, .22) ** 3 : 1 - rampK(k, .4, .62), Y = Math.round(-15 + dn * 27); d.rect(16, Y - 1, 20, 14, 0); d.rect(17, Y, 18, 11, .85); d.rect(17, Y + 10, 18, 2, 1); d.rect(32, Y + 2, 2, 2, 0); d.rect(35, Y + 1, 12, 4, 0); d.rect(35, Y + 1, 11, 3, .55); put(d, q, 50, 127);
  } });
  /* the pot on the fire: things tumble in, it boils, the name of the sauce comes up with the steam */
  PP.anim('l1-cook', { ms: 1500, draw(d, t, k, q) {
    if (D().fire) D().fire(d, t, 7, { x0: 4, x1: 50, v: .9 }); for (let i = 0; i < 4; i++) { const u = rampK(k, i * .09, .22 + i * .09); if (u > 0 && u < 1) d.circle(12 + i * 10 + (24 - 12 - i * 10) * u, -4 + u * 17, 3, .9, true); } const w = Math.sin(t * 34) * .8; for (let y = 13; y < 28; y++) { const r = y < 25 ? 17 : 17 - (y - 24) * 1.6; d.rect(27 - r + w, y, r * 2, 1, y === 13 ? 1 : .42 + (y % 5 ? 0 : .1)); } for (const s of [-1, 1]) { d.rect(27 + s * 20 - 2 + w, 16, 4, 6, .8); d.rect(27 + s * 20 - 1 + w - s, 18, 2, 2, 0); } d.rect(12 + w, 14, 30, 2, .85); d.rect(14 + w, 16, 3, 9, .75);
    for (let i = 0; i < 10; i++) { const u = (t * (.9 + i * .07) + i * .37) % 1, x = 14 + (i * 7.3 % 26) + Math.sin(t * 5 + i) * 1.5; if (k > .2) d.circle(x, 12 - u * 14, 1 + u * 1.6, .9 * (1 - u), false); } put(d, q, 53, 127, { sx: 0 });
  } });
  /* the avocado takes one for the team */
  PP.anim('l1-guac', { ms: 1200, draw(d, t, k, q) {
    const s = k < .16 ? 0 : Math.exp(-(k - .16) * 7) * Math.cos((k - .16) * 40), rx = 11 + s * 6, ry = 13 - s * 7, cx = 24, cy = 17 + s * 4; for (let y = -16; y <= 14; y++) for (let x = -20; x <= 20; x++) { const n = y < 0 ? 1 + y / ry * -.34 : 1, r = Math.hypot(x / (rx / Math.max(.6, n)), y / (y < 0 ? ry * 1.12 : ry)); if (r < 1) d.px(cx + x, cy + y, r > .86 ? .4 : x < -rx * .3 && y < 0 ? .95 : .62); }
    const shut = k > .16 && k < .5; for (const e of [-1, 1]) { if (shut) { d.line(cx + e * 4 - 2, cy - 4, cx + e * 4 + 2, cy - 1, 0); d.line(cx + e * 4 - 2, cy - 1, cx + e * 4 + 2, cy - 4, 0); } else { d.circle(cx + e * 4, cy - 3, 3, 1, true); d.rect(cx + e * 4 - .5, cy - 3, 2, 2, 0); } } d.rect(cx - 3, cy + 5, 7, shut ? 3 : 1, 0);
    if (k > .14 && k < .75) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = 12 + rampK(k, .14, .6) * 24; d.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .8, 1 - rampK(k, .3, .75)); d.px(cx + Math.cos(a) * r + 1, cy + Math.sin(a) * r * .8, .7 - rampK(k, .3, .75)); } put(d, q, 47, 127);
  } });
  /* a thermometer lying down. The number comes from the words */
  PP.anim('l1-heat', { ms: 900, draw(d, t, k, q) {
    const m = /(\d+)%/.exec(q.sub || ''), p = m ? +m[1] / 100 : .5, now = p * Math.min(1, .7 + k * 1.2); d.text(q.text || '', 3, 3, { size: 'm', v: 1 }); d.text(q.sub || '', 125, 3, { size: 'm', align: 'r', v: 1 }); d.circle(9, 23, 8, 1, false); d.circle(9, 23, 6, .9, true); d.rect(15, 18, 108, 1, 1); d.rect(15, 28, 108, 1, 1); d.rect(123, 19, 1, 9, 1); d.rect(15, 20, 1, 7, .9); for (let x = 0; x < 106; x++) if (x / 106 < now) d.rect(16 + x, 20, 1, 7, .5 + .4 * x / 106 + (Math.sin(x * .5 - t * 22) > .6 ? .2 : 0)); for (let x = 36; x < 122; x += 21) d.rect(x, 28, 1, 3, .7);
  } });
  /* the finale: the chef himself, and very big letters */
  PP.anim('l1-mega', { ms: 3200, draw(d, t, k, q) {
    const X = D(), sum = /TOTAL/.test(q.text || ''); if (X.rays) X.rays(d, 64, 18, t * .7, 16, sum ? .3 : .22); if (t < .12) { d.rect(0, 0, 128, 32, 1); return; }
    if (sum) { if (X.fire) X.fire(d, t, 11, { v: .75 }); d.text(q.text, 64, 1, { size: 'm', align: 'c', v: 1, cut: true }); const s = q.sub || ''; d.text(s, 64, 12, { size: d.fit ? d.fit(s, 124, 17) : 'l', align: 'c', v: Math.floor(t * 8) % 2 ? 1 : .8, cut: true }); return; }
    const beat = Math.abs(Math.sin(t * 6.5)); if (t < 1.7) { const w = t < .95 ? 'MEGA' : 'COOK', u = rampK(t, w === 'MEGA' ? .12 : .95, w === 'MEGA' ? .3 : 1.13), dy = Math.round((1 - u) * -26); d.text(w, 64, 4 + dy, { size: 'xl', align: 'c', v: 1, cut: true }); } else { if (X.guy) X.guy(d, 17, 34, { s: 1.12, hat: 'chef', stache: 1.6, t, face: 'grin', arms: [2.6 + beat * .7, .5 - beat * .7], sq: beat * .08 }); put(d, q, 34, 127); }
  } });
}

/* ================================================================== *
 *  SOUNDS OF ITS OWN: eight kitchen noises
 * ================================================================== */
{
  const r = Math.random;
  PP.sound('l1/bump:pot', a => { a.hit('bump', { v: .62, rate: .9, pri: 4 }); a.tone({ f: 196, dur: .5, v: .36 }); a.tone({ f: 541, dur: .34, v: .17 }); a.tone({ f: 1058, dur: .15, v: .07 }); a.hit('steel', { v: .24, rate: .72, delay: .11 }); }); // copper: a low bong, then the lid lands
  PP.sound('l1/bump:pan', a => { a.hit('bump', { v: .62, rate: 1.05, pri: 4 }); a.hit('steel', { v: .4, rate: .6 }); a.tone({ f: 392, dur: .14, v: .22 }); a.noise({ f: 5200, type: 'highpass', dur: .36, v: .12, attack: .02, delay: .03 }); }); // iron, and a hiss of fat
  PP.sound('l1/bump:kettle', a => { a.hit('bump', { v: .58, rate: 1.18, pri: 4 }); a.tone({ f: 880, dur: .24, v: .15 }); a.tone({ f: 1480, f2: 1960, dur: .34, v: .13, delay: .05, attack: .07, vib: { f: 24, d: .02 } }); a.noise({ f: 6200, type: 'highpass', dur: .28, v: .07, delay: .05, attack: .06 }); }); // it whistles
  PP.sound('l1/spin', a => { a.noise({ f: 1300 + r() * 1500, q: 1.8, dur: .05, v: .34 }); a.hit('tick', { v: .3, rate: .5 + r() * .25, pri: 1 }); }); // peppercorns giving up
  PP.sound('l1/mover:avo', a => { a.hit('flesh', { v: .5 }); a.tone({ f: 130, f2: 430, dur: .32, type: 'triangle', v: .4, vib: { f: 18, d: .13 } }); }); // boing
  PP.sound('l1/hole:pot', a => { a.noise({ f: 900, f2: 220, q: .8, dur: .3, v: .4 }); a.tone({ f: 310, f2: 66, dur: .24, v: .62 }); [.12, .22, .34, .47].forEach((d, i) => a.hit('bub', { v: .5 - i * .09, rate: .55 + i * .16, delay: d })); }); // plop
  PP.sound('l1/target:salt', a => { a.hit('plastic', { v: .5 }); for (let i = 0; i < 6; i++) a.hit('tick', { v: .1 + r() * .12, rate: 1.6 + r() * .8, delay: .02 + i * .027, pri: 1 }); }); // shake shake
  PP.sound('l1/ramp:left', a => { a.noise({ f: 420, f2: 1500, q: 1.1, dur: .5, v: .24, attack: .12 }); for (let i = 0; i < 7; i++) a.hit('bub', { v: .16 + r() * .14, rate: .7 + r() * .7, delay: .08 + i * .075, pri: 1 }); a.pluck({ f: a.n ? a.n(7, 1) : 660, dur: .3, v: .28 }); a.pluck({ f: a.n ? a.n(12, 1) : 880, dur: .5, v: .32, delay: .07 }); }); // down the sauce slide
}

PP.table({
  id: 'l1', name: 'Mega Cook', tagline: 'Cook the hottest sauce alive', save: 9,
  arrive: { x: HATCH.x, y: HATCH.y, vx: 40, vy: -880, h: 0 },
  palette: { dmd: '#ff8a1f', accent: '#ffc52e', bg: '#2b1408' },
  help: [
    'Knock down the four ingredients.',
    'Bumpers and the grinder make heat.',
    'Then shoot the pot to cook a sauce. Four sauces start MEGA COOK.',
    'Three ramps start SWARM: three balls.',
    'Light H-O-T for BLITZ: double points.',
    'Chain ramps and loops for LOOP. Each one tosses in an ingredient.',
    'Spell HATCH and drop through the trapdoor. Come back up with the secret ingredient.',
  ],
  theme: {
    bg: '#2b1408', floor: '#5a2c12', rail: '#2f8f2c', railTop: '#d99a2a', corner: '#1f6a24', metal: '#dfe4ea', rubber: '#fff3dc', post: '#ffc52e', flipper: '#e2261a', stem: '#3f9a2c', key: '#fff0d2', keyI: 3.1, keyDir: [-.5, 1, -.38], sky: '#fff2d8', ground: '#8a4a1c', hemi: .6, gi: '#ffc46a', giA: .3, exposure: .76, apron: '#8e1a10', plunger: '#e2261a', trail: '#ffd070', field: .36,
  },
  build, rules, paint, sling, apron, before, dress, onPart,
});
})();
