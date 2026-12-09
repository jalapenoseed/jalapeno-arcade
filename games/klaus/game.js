"use strict";
var Ink;
(function (Ink) {
    Ink.alphabet = {
        A: "0e11111f111111", B: "1e11111e11111e", C: "0f10101010100f", D: "1e11111111111e", E: "1f10101e10101f", F: "1f10101e101010", G: "0f10101311110f", H: "1111111f111111", I: "1f04040404041f", J: "0702020212120c", K: "11121418141211", L: "1010101010101f", M: "111b1515111111", N: "11191915131311", O: "0e11111111110e", P: "1e11111e101010", Q: "0e11111115120d", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404", U: "1111111111110e", V: "11111111110a04", W: "1111111515150a", X: "11110a040a1111", Y: "11110a04040404", Z: "1f01020408101f",
        "0": "0e11131519110e", "1": "040c040404040e", "2": "0e11010204081f", "3": "1e01010e01011e", "4": "02060a121f0202", "5": "1f10101e01011e", "6": "0e10101e11110e", "7": "1f010204080808", "8": "0e11110e11110e", "9": "0e11110f01010e", "/": "01020204080810", "-": "0000001f000000", "!": "04040404040004", ".": "00000000000004", "'": "04040800000000", " ": "00000000000000"
    };
    function print(c, str, x, y, color, scale = 1, heavy = false) {
        c.fillStyle = color;
        for (const ch of str.toUpperCase()) {
            const matrix = Ink.alphabet[ch] || Ink.alphabet[" "];
            for (let row = 0; row < 7; row++) {
                const bits = parseInt(matrix.substring(row * 2, row * 2 + 2), 16);
                for (let col = 0; col < 5; col++)
                    if (bits & (16 >> col))
                        c.fillRect(x + col * scale, y + row * scale, scale + (heavy ? 1 : 0), scale);
            }
            x += 6 * scale + (heavy ? 1 : 0);
        }
    }
    Ink.print = print;
    function lettering(canvas, str, scale = 2) {
        const extra = scale >= 4;
        canvas.width = str.length * (scale * 6 + (extra ? 1 : 0));
        canvas.height = scale * 7 + (extra ? 3 : 1);
        const c = canvas.getContext('2d');
        if (extra)
            print(c, str, 0, 3, '#ab755f', scale, true);
        print(c, str, 0, 0, '#fbefcf', scale, extra);
    }
    Ink.lettering = lettering;
    function canvas(w, h) { const a = document.createElement('canvas'); a.width = w; a.height = h; return a; }
    Ink.canvas = canvas;
    function random(seed) { let a = seed | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    Ink.random = random;
    function poly(c, p, color) { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y))); c.closePath(); c.fill(); }
    Ink.poly = poly;
    function line(c, x, y, ex, ey, col, size = 1) { c.fillStyle = col; const n = Math.max(1, Math.ceil(Math.max(Math.abs(ex - x), Math.abs(ey - y)))); for (let i = 0; i <= n; i++)
        c.fillRect(Math.round(x + (ex - x) * i / n), Math.round(y + (ey - y) * i / n), size, size); }
    Ink.line = line;
    Ink.clamp = (x, l, h) => Math.max(l, Math.min(h, x));
})(Ink || (Ink = {}));
/** Low-resolution, tileable paintings for the polar night over Smeerensburg. */
var WinterSky;
(function (WinterSky) {
    const period = 1280;
    const height = 342;
    const tau = Math.PI * 2;
    const wrap = (x) => ((x % period) + period) % period;
    const clamp = (x) => Math.min(1, Math.max(0, x));
    let plates;
    function random(seed) {
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }
    function surface(paint) {
        const canvas = document.createElement("canvas");
        canvas.width = period;
        canvas.height = height;
        paint(canvas.getContext("2d"));
        return canvas;
    }
    /** Scanline edges keep the silhouette on the same pixel grid as the sprites. */
    function shape(c, ink, p) {
        const top = Math.max(0, Math.floor(Math.min(...p.map(v => v[1]))));
        const bottom = Math.min(height, Math.ceil(Math.max(...p.map(v => v[1]))));
        c.fillStyle = ink;
        for (let y = top; y < bottom; y++) {
            const hits = [];
            for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
                const a = p[i], b = p[j], py = y + 0.5;
                if ((a[1] > py) !== (b[1] > py)) {
                    hits.push(a[0] + (py - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
                }
            }
            hits.sort((a, b) => a - b);
            for (let k = 0; k + 1 < hits.length; k += 2) {
                const left = Math.round(hits[k]);
                c.fillRect(left, y, Math.round(hits[k + 1]) - left, 1);
            }
        }
    }
    function mix(a, b, t) {
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    function sky(c) {
        const img = c.createImageData(period, height);
        const stops = [
            [0, [15, 16, 46]], [28, [23, 24, 65]], [88, [43, 43, 91]],
            [142, [78, 67, 115]], [181, [137, 108, 143]], [204, [171, 146, 158]],
            [217, [95, 113, 146]], [263, [41, 63, 100]], [342, [24, 36, 68]]
        ];
        const gradient = [];
        let band = 0;
        for (let y = 0; y < height; y++) {
            while (stops[band + 1][0] < y)
                band++;
            const a = stops[band], b = stops[band + 1];
            gradient[y] = mix(a[1], b[1], (y - a[0]) / (b[0] - a[0]));
        }
        for (let x = 0; x < period; x++) {
            const t = tau * x / period;
            const curl = 73 + 21 * Math.sin(t * 3 - 0.36) + 11 * Math.sin(t * 5 + 1.1) + 5 * Math.sin(t * 11);
            const ruffle = Math.sin(t * 53 + Math.sin(t * 11) * 3);
            const curtain = 0.77 + 0.16 * Math.sin(t * 37 + Math.sin(t * 13) * 1.7) + 0.09 * ruffle;
            const span = 58 + 22 * Math.sin(t * 3 + 1) + 7 * Math.sin(t * 17) + ruffle * 3;
            const emphasis = 0.74 + 0.23 * Math.sin(t * 2 + 1.2) + 0.11 * Math.cos(t * 5);
            const violetEdge = 54 + 18 * Math.sin(t * 2 + 1.8) + 8 * Math.sin(t * 6 - 0.5);
            const violetGain = 0.32 + 0.28 * Math.sin(t * 3 + 2.4);
            const ink = mix([83, 245, 189], [91, 215, 233], 0.5 + 0.5 * Math.sin(t * 4 - 1.6));
            const moonDx = Math.min(Math.abs(x - 484), period - Math.abs(x - 484));
            for (let y = 0; y < height; y++) {
                const gy = gradient[y];
                const d = curl - y;
                let green = 0;
                if (d > -5 && d < span) {
                    const v = d >= 0 ? (1 - d / span) : (1 + d / 5);
                    green = v * v * curtain * emphasis * (d > 3 ? 0.90 : 1.00);
                }
                const vd = violetEdge - y;
                const purple = vd < -3 || vd > 36 ? 0 : Math.pow(vd < 0 ? 1 + vd / 3 : 1 - vd / 36, 2) * violetGain;
                const dx = moonDx / 54, dy = (y - 50) / 43;
                const glow = Math.max(0, 1 - dx * dx - dy * dy);
                const i = (period * y + x) * 4;
                for (let ch = 0; ch < 3; ch++) {
                    const base = gy[ch] * (1 - purple) + [164, 102, 193][ch] * purple;
                    img.data[i + ch] = base + (ink[ch] - base) * green + glow * glow * [24, 22, 19][ch];
                }
                img.data[i + 3] = 255;
            }
        }
        c.putImageData(img, 0, 0);
        const rng = random(18803);
        for (let i = 0; i < 450; i++) {
            const x = Math.floor(rng() * period), y = Math.floor(4 + rng() * 139);
            if (Math.hypot(x - 484, y - 50) < 21 || (y > 98 && rng() > 0.32))
                continue;
            const big = i % 51 === 0;
            c.fillStyle = big ? "#dce9e2" : ["#9694b0", "#8795b5", "#adb7c9", "#767297"][i % 4];
            c.fillRect(x, y, big ? 2 : 1, 1);
            if (big) {
                c.fillStyle = "#859bb6";
                c.fillRect(x, y - 2, 1, 2);
                c.fillRect(x, y + 1, 1, 2);
                c.fillRect(x - 2, y, 2, 1);
                c.fillRect(x + 2, y, 1, 1);
            }
        }
        // A hammered silver crescent, cut away on the side facing the aurora.
        for (let yy = -16; yy <= 16; yy++) {
            for (let xx = -16; xx <= 16; xx++) {
                if (xx * xx + yy * yy > 254 || (xx - 6) ** 2 + (yy + 6) ** 2 < 232)
                    continue;
                c.fillStyle = xx * xx + yy * yy > 236 ? "#b5c6cb" : (xx - 6) ** 2 + (yy + 6) ** 2 < 268 ? "#bdb8c8" : "#f1e8cb";
                c.fillRect(484 + xx, 50 + yy, 1, 1);
            }
        }
        // Wind tears the high cirrus into flat, staggered streaks.
        for (let i = 0; i < 31; i++) {
            const x = Math.floor(rng() * period), y = Math.floor(85 + rng() * 56);
            const n = Math.floor(3 + rng() * 6);
            for (let j = 0; j < n; j++) {
                c.fillStyle = j % 3 ? "rgba(149,141,178,.24)" : "rgba(193,168,181,.24)";
                const xx = wrap(x + Math.floor(rng() * 62)), len = Math.ceil(5 + rng() * 31);
                c.fillRect(xx, y + (j >> 1), len, 1);
                if (xx + len > period)
                    c.fillRect(xx - period, y + (j >> 1), len, 1);
            }
        }
    }
    function distantRange(c) {
        const points = [[0, 175]];
        for (let x = 0; x <= period; x += 4) {
            const a = tau * x / period;
            const zig = Math.abs(Math.sin(a * 9.0 + 0.2 * Math.sin(a * 15)));
            const top = 127 + 12 * Math.sin(a * 2.0 + 0.8) + 13 * zig + 4 * Math.sin(a * 19) + 2 * Math.sin(a * 45);
            points.push([x, top]);
        }
        points.push([period, 220], [0, 220]);
        shape(c, "#78769c", points);
        const rng = random(5061);
        for (let i = 2; i < points.length - 3; i += 2) {
            const [x, y] = points[i];
            if (points[i - 1][1] > y && rng() < 0.46) {
                shape(c, "#a09bb5", [[x - 9, y + 14], [x + 2, y], [x + 4, y + 2], [x + 1, y + 1], [x - 3, y + 9]]);
            }
        }
    }
    function mountains(c) {
        // Overlapping massifs, each with its own bent spine, snowfield and cliff faces.
        const rng = random(62101);
        const peaks = [];
        for (let x = 28; x < period; x += 81 + Math.floor(rng() * 47)) {
            peaks.push({ x, y: 104 + rng() * 58, l: 86 + rng() * 52, r: 73 + rng() * 72, seed: rng() * 0xffffffff });
        }
        peaks.sort((a, b) => a.y - b.y);
        for (const peak of peaks) {
            for (const shift of [-period, 0, period]) {
                const x = peak.x + shift, y = peak.y, l = peak.l, r = peak.r, base = 197;
                if (x + r < 0 || x - l > period)
                    continue;
                const relief = base - y;
                const rr = random(peak.seed);
                const levels = ["#626e99", "#566a91", "#5c638c"];
                const tone = levels[Math.floor(rr() * levels.length)];
                const summit = [
                    [x - l, base], [x - l * 0.68, y + relief * 0.58], [x - l * 0.56, y + relief * 0.53],
                    [x - l * 0.44, y + relief * 0.31], [x - l * 0.32, y + relief * 0.34],
                    [x - l * 0.14, y + relief * 0.11], [x - l * 0.09, y + relief * 0.12],
                    [x, y], [x + r * 0.12, y + relief * 0.15], [x + r * 0.17, y + relief * 0.12],
                    [x + r * 0.37, y + relief * 0.39], [x + r * 0.48, y + relief * 0.36], [x + r, base]
                ];
                shape(c, tone, summit);
                shape(c, "#484e76", [[x, y + 1], ...summit.slice(8), [x + r * 0.32, base - 5],
                    [x + r * 0.29, y + relief * 0.63], [x + r * 0.18, y + relief * 0.54],
                    [x + r * 0.14, y + relief * 0.27], [x + 3, y + relief * 0.18]]);
                shape(c, "#979cb5", [...summit.slice(2, 8), [x - 2, y + relief * 0.12],
                    [x - 10, y + relief * 0.26], [x - 8, y + relief * 0.18], [x - l * 0.3, y + relief * 0.43],
                    [x - l * 0.26, y + relief * 0.33], [x - l * 0.45, y + relief * 0.46], [x - l * 0.43, y + relief * 0.39]]);
                shape(c, "#747d9c", [[x + r * 0.17, y + relief * 0.12], [x + r * 0.26, y + relief * 0.29],
                    [x + r * 0.2, y + relief * 0.25], [x + r * 0.16, y + relief * 0.35], [x + r * 0.17, y + relief * 0.24], [x + r * 0.12, y + relief * 0.25]]);
                for (let i = 0; i < 15; i++) {
                    const d = rr() * 0.93;
                    const xx = x - l * (0.05 + 0.57 * d), yy = y + relief * (0.24 + d * 0.57 + rr() * 0.15);
                    shape(c, i % 3 === 0 ? "#898ba6" : "#727998", [[xx, yy], [xx + 5 + rr() * 8, yy - 3 - rr() * 7], [xx + 2, yy + 1]]);
                }
            }
        }
    }
    function pine(c, x, y, h, ink) {
        const w = h * 0.23;
        shape(c, ink, [[x + 1, y - h], [x + w * .58, y - h * .55], [x + w * .34, y - h * .59],
            [x + w, y - h * .16], [x + w * .58, y - h * .23], [x + w * .78, y], [x - w * .78, y],
            [x - w * .53, y - h * .23], [x - w, y - h * .18], [x - w * .35, y - h * .58], [x - w * .61, y - h * .52]]);
    }
    function village(c) {
        const rng = random(90123);
        // A shoulder of open spruce interrupts the sheer mountains along the water.
        const shoulder = (x) => 177 + 5 * Math.sin(tau * x / period * 3 + .2) - 7 * Math.cos(tau * x / period * 5) + 3 * Math.sin(tau * x / period * 9);
        const hill = [];
        for (let x = 0; x <= period; x += 3)
            hill.push([x, shoulder(x)]);
        shape(c, "#555d81", [...hill, [period, 205], [0, 205]]);
        for (let i = 0; i < 740; i++) {
            const x = Math.floor(rng() * period);
            if (Math.cos(tau * x / period * 5) < .16)
                continue;
            const h = 3 + Math.floor(rng() * 6), y = Math.floor(shoulder(x) + 1);
            pine(c, x, y, h, "#555d81");
        }
        const bank = (x) => 190 + 6 * Math.sin(tau * x / period * 3 + 0.5) + 4 * Math.sin(tau * x / period * 8);
        const ridge = [];
        for (let x = 0; x <= period; x += 2)
            ridge.push([x, bank(x) - 4]);
        shape(c, "#474b70", [...ridge, [period, 207], [0, 207]]);
        for (let i = 0; i < 308; i++) {
            const x = Math.floor(rng() * period), y = Math.floor(bank(x)) + 1;
            if (Math.sin(x * 0.026) < 0.2)
                continue;
            pine(c, x, y - 3, 6 + rng() * 14, "#45486a");
        }
        const villages = [80, 238, 381, 603, 802, 910, 1110, 1220];
        for (const center of villages) {
            const range = 6 + Math.floor(rng() * 7);
            for (let j = 0; j < range; j++) {
                const x = Math.floor(center + (j - range * 0.5) * 6.5 + rng() * 4), y = Math.floor(bank(x) + 6);
                const w = 6 + Math.floor(rng() * 8), wall = 5 + Math.floor(rng() * 8), roof = 3 + Math.floor(rng() * 6);
                const top = y - wall, peak = x + Math.floor(w * (0.32 + rng() * 0.4));
                c.fillStyle = j % 2 ? "#4d4968" : "#484761";
                c.fillRect(x, top, w, wall);
                shape(c, j % 2 ? "#5a5470" : "#585c79", [[x - 1, top], [peak, top - roof], [x + w + 1, top]]);
                shape(c, "#85839b", [[x - 1, top], [peak, top - roof], [peak + 1, top - roof + 1], [x + 2, top]]);
                if (rng() > 0.4) {
                    c.fillStyle = "#57536e";
                    c.fillRect(x + w - 3, top - roof + 1, 2, roof - 1);
                }
                for (let k = 1; k < w - 1; k += 4) {
                    c.fillStyle = rng() > 0.4 ? ["#c29486", "#d2aa8d", "#a97c81"][j % 3] : "#666176";
                    c.fillRect(x + k, top + 2, rng() < 0.55 ? 1 : 2, 2);
                }
            }
        }
        for (const x of [205, 582, 883, 1195]) {
            const base = Math.floor(bank(x) + 4), tall = x === 205 || x === 883 ? 39 : 29;
            const top = base - tall;
            shape(c, "#3e425f", [[x - 8, base], [x - 7, base - 11], [x - 4, base - 15], [x - 4, top + 11],
                [x - 6, top + 12], [x - 2, top + 5], [x + 1, top - 6], [x + 2, top + 5], [x + 6, top + 12],
                [x + 4, top + 12], [x + 5, base - 8], [x + 12, base - 10], [x + 16, base]]);
            shape(c, "#8a89a3", [[x - 6, top + 12], [x - 2, top + 5], [x + 1, top - 6], [x, top + 5], [x - 3, top + 12]]);
            c.fillStyle = "#c2a18e";
            c.fillRect(x - 1, top + 14, 2, 3);
            c.fillStyle = "#454562";
            c.fillRect(x + 1, top - 10, 1, 7);
            c.fillRect(x - 1, top - 8, 5, 1);
        }
        const quay = [];
        for (let x = 0; x <= period; x += 3)
            quay.push([x, 197 + 2 * Math.sin(x * tau * 7 / period) + 1 * Math.sin(x * tau * 23 / period)]);
        shape(c, "#444967", [...quay, [period, 210], [0, 210]]);
    }
    function harbor(c) {
        const rng = random(76311);
        const gradient = c.createLinearGradient(0, 201, 0, 342);
        gradient.addColorStop(0, "#838599");
        gradient.addColorStop(.12, "#657893");
        gradient.addColorStop(.45, "#455f80");
        gradient.addColorStop(1, "#253a60");
        c.fillStyle = gradient;
        c.fillRect(0, 202, period, 140);
        for (let i = 0; i < 2000; i++) {
            const x = Math.floor(rng() * period), y = 202 + Math.floor(rng() ** 1.55 * 138);
            const width = Math.floor(1 + rng() * (4 + (y - 202) * .12));
            c.fillStyle = i % 3 === 0 ? "rgba(169,171,181,.35)" : "rgba(66,79,116,.23)";
            c.fillRect(x, y, width, 1);
            if (x + width > period)
                c.fillRect(x - period, y, width, 1);
        }
        for (const x of [84, 199, 237, 365, 597, 807, 890, 1111, 1226]) {
            for (let j = 0; j < 16; j++) {
                const z = rng(), y = 203 + Math.floor(z * 26), shift = (rng() - .5) * (5 + z * 12);
                c.fillStyle = "rgba(224,174,148," + (0.38 * (1 - z)) + ")";
                c.fillRect(Math.floor(x + shift), y, 1 + Math.floor(rng() * 5), 1);
            }
        }
        // Tiny fishing craft and rigging mark the scale between quay and street.
        for (const x of [135, 419, 704, 1025]) {
            const y = 210 + Math.floor(rng() * 7);
            shape(c, "#4b526c", [[x - 9, y - 2], [x + 9, y - 2], [x + 5, y + 1], [x - 5, y + 1]]);
            c.fillStyle = "#5c5e7c";
            c.fillRect(x - 1, y - 15, 1, 13);
            shape(c, "#9e98a7", [[x - 2, y - 14], [x - 2, y - 4], [x - 8, y - 4]]);
            shape(c, "#75768c", [[x, y - 12], [x + 5, y - 4], [x, y - 4]]);
            c.fillStyle = "#7e859d";
            c.fillRect(x - 6, y + 3, 12, 1);
        }
    }
    function tiled(c, source, offset, width) {
        for (let x = -Math.floor(wrap(offset)); x < width; x += period)
            c.drawImage(source, x, 0);
    }
    function draw(c, w, h, travel, time, overhead) {
        if (!plates)
            plates = [surface(sky), surface(distantRange), surface(mountains), surface(village), surface(harbor)];
        const scale = h / height, width = Math.ceil(w / scale), tilt = clamp(overhead);
        const drift = Math.round(tilt * 65);
        c.save();
        c.scale(scale, scale);
        c.imageSmoothingEnabled = false;
        c.fillStyle = "#293c59";
        c.fillRect(0, 0, width, height);
        c.translate(0, -drift);
        tiled(c, plates[0], travel * .022, width);
        // Subdued star scintillation is separate from the cached sky painting.
        for (let i = 0; i < 19; i++) {
            const x = wrap(i * 137 + 23 - travel * .022), y = 11 + (i * 37) % 69;
            if (x > width || Math.sin(time * .8 + i * 6.86) < .65)
                continue;
            c.fillStyle = "#c6d5de";
            c.fillRect(Math.round(x), y, 1, 1);
        }
        tiled(c, plates[1], travel * .071, width);
        tiled(c, plates[2], travel * .12, width);
        tiled(c, plates[3], travel * .19, width);
        tiled(c, plates[4], travel * .19, width);
        for (let i = 0; i < 24; i++) {
            const x = wrap(i * 89 + Math.floor(Math.sin(time * .65 + i) * 2) - travel * .19), y = 204 + (i * 17) % 55;
            if (x > width || Math.sin(time * 1.3 + i * 8.12) < .5)
                continue;
            c.fillStyle = "rgba(194,183,181,.42)";
            c.fillRect(Math.round(x), y, 2 + i % 5, 1);
        }
        c.restore();
    }
    WinterSky.draw = draw;
})(WinterSky || (WinterSky = {}));
/** Original, pixel-grid elevation sprites for the Smeerensburg waterfront. */
var WinterTown;
(function (WinterTown) {
    const ink = "#201b35", deep = "#332841", trim = "#674551";
    const snowShade = "#6592a4", snow = "#b8d2cb", snowLight = "#edf0cf";
    const houseCache = new Map();
    const pineCache = new Map();
    let lightSprite;
    const paints = [
        ["#495976", "#35435d", "#728397", "#38445c", "#2c354d", "#c79172"],
        ["#875365", "#654455", "#ab7180", "#593d51", "#46364a", "#d29b71"],
        ["#447477", "#345861", "#65918c", "#344d5b", "#29394b", "#d1a37c"],
        ["#a16d58", "#765044", "#bd8569", "#614747", "#42353e", "#e4ae79"],
        ["#656587", "#484965", "#8785a1", "#413d58", "#302e46", "#cf9e86"]
    ];
    function random(seed) {
        let n = seed >>> 0;
        return () => {
            n += 0x6d2b79f5;
            let m = Math.imul(n ^ (n >>> 15), n | 1);
            m ^= m + Math.imul(m ^ (m >>> 7), m | 61);
            return ((m ^ (m >>> 14)) >>> 0) / 4294967296;
        };
    }
    function surface(w, h) {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        return canvas;
    }
    function box(c, color, x, y, w, h) {
        c.fillStyle = color;
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    // Scanline fills and stepped lines keep diagonal silhouettes on whole pixels.
    function shape(c, color, pts) {
        c.fillStyle = color;
        const min = Math.floor(Math.min(...pts.map(p => p[1])));
        const max = Math.ceil(Math.max(...pts.map(p => p[1])));
        for (let y = min; y < max; y++) {
            const scan = y + 0.5, cuts = [];
            for (let i = 0; i < pts.length; i++) {
                const a = pts[i], b = pts[(i + 1) % pts.length];
                if ((a[1] <= scan && b[1] > scan) || (b[1] <= scan && a[1] > scan)) {
                    cuts.push(a[0] + (scan - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
                }
            }
            cuts.sort((a, b) => a - b);
            for (let j = 0; j + 1 < cuts.length; j += 2) {
                const x = Math.ceil(cuts[j] - 0.5);
                c.fillRect(x, y, Math.ceil(cuts[j + 1] - 0.5) - x, 1);
            }
        }
    }
    function line(c, color, ax, ay, bx, by, width = 1) {
        let x = Math.round(ax), y = Math.round(ay);
        bx = Math.round(bx);
        by = Math.round(by);
        const dx = Math.abs(bx - x), dy = -Math.abs(by - y);
        const sx = x < bx ? 1 : -1, sy = y < by ? 1 : -1;
        let err = dx + dy;
        c.fillStyle = color;
        for (;;) {
            c.fillRect(x, y, width, width);
            if (x === bx && y === by)
                break;
            const e = 2 * err;
            if (e >= dy) {
                err += dy;
                x += sx;
            }
            if (e <= dx) {
                err += dx;
                y += sy;
            }
        }
    }
    function plan(seed, style) {
        const s = Math.abs(style | 0) % 5;
        const rng = random(seed * 91 + s * 391 + 2321);
        const h = [104, 121, 101, 109, 125][s] + Math.floor(rng() * 5);
        const w = [102, 92, 107, 99, 95][s];
        const floor = h - 5, left = 9, right = w - 31;
        const eave = [51, 60, 47, 53, 62][s];
        const peak = left + [23, 31, 20, 37, 22][s] + Math.floor(rng() * 4);
        const top = [14, 13, 20, 18, 11][s];
        return { s, h, w, floor, left, right, eave, peak, top, depth: 21,
            wx: left + 20 + (s === 3 ? 1 : 0), wy: eave + 20 };
    }
    function windowPoint(seed, style) {
        const p = plan(seed, style);
        return { x: p.wx, y: p.wy };
    }
    WinterTown.windowPoint = windowPoint;
    /** Endpoints of the street-facing gable in the sprite's pixel coordinates. */
    function roofProfile(seed, style) {
        const p = plan(seed, style);
        return { eave: p.eave + 3, ridge: p.top - 2, peakX: p.peak, left: p.left - 6, right: p.right + 5 };
    }
    WinterTown.roofProfile = roofProfile;
    function chimney(c, x, y, h, palette) {
        shape(c, ink, [[x, y + 2], [x + 6, y], [x + 12, y + 2], [x + 12, y + h], [x + 1, y + h + 2]]);
        box(c, palette[1], x + 2, y + 4, 6, h - 3);
        box(c, "#855c66", x + 2, y + 6, 4, 3);
        box(c, "#795365", x + 5, y + 13, 3, 2);
        box(c, "#afb9bb", x, y + 1, 9, 3);
        box(c, snowLight, x + 2, y, 6, 2);
        box(c, "#657c91", x + 9, y + 2, 3, 2);
    }
    function glowingWindow(c, cx, cy, occupied, accent) {
        const x = cx - 11, y = cy - 9;
        box(c, deep, x - 3, y - 3, 28, 24);
        box(c, ink, x - 2, y - 2, 26, 23);
        box(c, accent, x - 1, y - 1, 24, 21);
        box(c, "#4b3543", x, y, 22, 19);
        box(c, occupied ? "#ec9b51" : "#b47b66", x + 1, y + 1, 20, 16);
        box(c, occupied ? "#ffc36b" : "#d3976f", x + 2, y + 3, 18, 13);
        box(c, occupied ? "#ffe397" : "#dbad82", x + 3, y + 6, 15, 9);
        shape(c, occupied ? "#be6c53" : "#8f5960", [[x + 1, y + 1], [x + 7, y + 1], [x + 5, y + 6], [x + 2, y + 8], [x + 2, y + 16], [x + 1, y + 16]]);
        shape(c, occupied ? "#bd7250" : "#925d60", [[x + 16, y + 1], [x + 21, y + 1], [x + 21, y + 15], [x + 19, y + 15], [x + 19, y + 7]]);
        if (occupied) {
            // Child on the right, raising a mitten in front of the candlelight.
            box(c, "#59404b", x + 11, y + 6, 6, 5);
            box(c, "#593947", x + 12, y + 5, 4, 2);
            box(c, "#996451", x + 11, y + 8, 3, 3);
            box(c, "#4c3546", x + 11, y + 11, 6, 5);
            line(c, "#4c3546", x + 15, y + 12, x + 18, y + 9, 2);
            box(c, "#5d3b48", x + 18, y + 7, 2, 3);
            box(c, "#d98b5c", x + 11, y + 8, 1, 2);
        }
        else {
            box(c, "#81545b", x + 15, y + 13, 3, 3);
            box(c, "#ac8b6a", x + 16, y + 10, 1, 3);
            box(c, "#f2c787", x + 16, y + 10, 1, 2);
        }
        box(c, "#6e4a4c", x + 8, y + 1, 2, 16);
        box(c, "#b17b59", x + 8, y + 1, 1, 16);
        box(c, "#976950", x + 1, y + 5, 20, 1);
        box(c, trim, x - 4, y + 17, 30, 4);
        box(c, snowShade, x - 4, y + 17, 29, 2);
        box(c, snowLight, x - 3, y + 17, 17, 1);
        for (const dx of [-5, 24]) {
            box(c, "#534554", x + dx, y, 3, 15);
            for (let i = 1; i < 15; i += 4)
                box(c, accent, x + dx, y + i, 2, 1);
        }
    }
    function house(seed, style, lit) {
        const key = seed + "/" + style + "/" + lit;
        const cached = houseCache.get(key);
        if (cached)
            return cached;
        const { s, h, w, floor, left: l, right: r, eave: e, peak: p, top: t, depth: d, wx, wy } = plan(seed, style);
        const canvas = surface(w, h), c = canvas.getContext("2d");
        const color = paints[s], rng = random(seed * 317 + s + 658);
        // Stone footings and an angled return wall.
        shape(c, ink, [[l - 1, e], [l + 1, floor + 2], [r + 1, floor + 3], [r + d + 1, floor - 6], [r + d, e - 7], [p + d, t - 4], [p, t]]);
        shape(c, color[3], [[r, e], [r + d, e - 7], [r + d, floor - 8], [r, floor + 1]]);
        shape(c, color[0], [[l, e], [p, t], [r, e], [r, floor - 3], [l + 2, floor - 4]]);
        for (let y = t + 7; y < floor - 4; y += 4) {
            const ratio = Math.max(0, (e - y) / (e - t));
            const a = Math.ceil(l + (p - l) * ratio) + 1, b = Math.floor(r - (r - p) * ratio);
            if (b <= a)
                continue;
            box(c, color[1], a, y, b - a, 1);
            const gap = Math.max(1, Math.floor((b - a) * (.19 + rng() * .55)));
            box(c, color[2], a + 1, y + 1, Math.min(gap, b - a - 1), 1);
            if (b - a > 14 && rng() > .35) {
                const knot = a + 4 + Math.floor(rng() * (b - a - 10));
                box(c, color[1], knot, y + 2, Math.floor(2 + rng() * 5), 1);
            }
            if (y > e + 1) {
                line(c, color[4], r + 1, y, r + d - 1, y - 7);
                line(c, color[1], r + 2, y + 1, r + 7, y - 1);
            }
        }
        box(c, color[1], l + 1, e, 4, floor - e - 3);
        box(c, color[2], l + 2, e + 5, 1, floor - e - 11);
        box(c, color[1], r - 3, e, 3, floor - e - 3);
        box(c, color[4], r, e, 2, floor - e);
        for (let i = l + 2; i < r - 1; i += 9) {
            box(c, "#596574", i, floor - 5, 8, 4);
            box(c, "#818b8e", i + 1, floor - 5, 6, 1);
        }
        // The side window sits in the return wall under an angled lintel.
        const sy = e + 16;
        shape(c, ink, [[r + 5, sy], [r + 16, sy - 4], [r + 16, sy + 9], [r + 5, sy + 13]]);
        shape(c, lit ? "#e5a462" : "#aa786a", [[r + 7, sy + 1], [r + 14, sy - 1], [r + 14, sy + 8], [r + 7, sy + 11]]);
        line(c, "#6b5056", r + 7, sy + 5, r + 14, sy + 3);
        box(c, "#71515a", r + 10, sy + 1, 1, 9);
        line(c, snowShade, r + 4, sy + 13, r + 17, sy + 8);
        // A recessed front door with a frosted fanlight, brass handle and stone steps.
        const door = r - 19;
        box(c, deep, door - 3, floor - 33, 18, 31);
        box(c, color[5], door - 2, floor - 32, 16, 28);
        box(c, ink, door, floor - 30, 12, 26);
        box(c, color[3], door + 1, floor - 28, 10, 23);
        box(c, "#b87964", door + 2, floor - 27, 8, 6);
        box(c, "#f0bd79", door + 3, floor - 26, 6, 4);
        box(c, trim, door + 5, floor - 27, 1, 6);
        box(c, color[1], door + 2, floor - 17, 3, 9);
        box(c, color[1], door + 6, floor - 17, 3, 9);
        box(c, "#e8ae68", door + 9, floor - 17, 2, 1);
        // Each household puts its trade above the door: fish, loaf, spool, star or key.
        const signX = door + 5, signY = floor - 39;
        box(c, ink, signX - 7, signY - 3, 15, 7);
        box(c, "#755862", signX - 6, signY - 2, 13, 5);
        const brass = "#e4b485";
        if (s === 0) {
            shape(c, brass, [[signX - 5, signY - 1], [signX - 2, signY], [signX, signY - 2], [signX + 5, signY], [signX + 2, signY + 2], [signX - 2, signY + 1], [signX - 5, signY + 2]]);
        }
        else if (s === 1) {
            box(c, brass, signX - 4, signY - 1, 8, 3);
            box(c, "#bd8976", signX - 2, signY - 1, 1, 1);
            box(c, "#bd8976", signX + 1, signY - 1, 1, 1);
        }
        else if (s === 2) {
            box(c, brass, signX - 3, signY - 2, 7, 1);
            box(c, brass, signX - 2, signY - 1, 5, 3);
            box(c, brass, signX - 3, signY + 2, 7, 1);
        }
        else if (s === 3) {
            box(c, brass, signX - 3, signY, 7, 1);
            box(c, brass, signX - 1, signY - 1, 3, 3);
            box(c, brass, signX, signY - 2, 1, 5);
        }
        else {
            box(c, brass, signX - 4, signY - 1, 3, 3);
            box(c, brass, signX - 1, signY, 6, 1);
            box(c, brass, signX + 3, signY + 1, 1, 1);
        }
        box(c, snowShade, door - 4, floor - 4, 20, 3);
        box(c, snowLight, door - 3, floor - 4, 15, 1);
        box(c, ink, door - 6, floor, 24, 2);
        box(c, "#8aabb1", door - 6, floor - 1, 23, 2);
        box(c, "#d4dfd1", door - 5, floor - 1, 14, 1);
        glowingWindow(c, wx, wy, lit, color[5]);
        // Loft, carved braces, and pattern in the gable.
        const midY = e - 9;
        line(c, color[1], l + 4, e + 1, p, t + 6, 2);
        line(c, color[1], p, t + 6, r - 2, e + 1, 2);
        line(c, color[5], l + 5, e + 1, l + 12, e - 5);
        box(c, color[1], l + 5, e + 1, r - l - 8, 3);
        box(c, color[5], l + 6, e + 2, r - l - 11, 1);
        shape(c, ink, [[p - 5, midY - 4], [p, midY - 10], [p + 6, midY - 4], [p + 6, midY + 4], [p - 5, midY + 4]]);
        shape(c, "#ad7568", [[p - 3, midY - 3], [p, midY - 7], [p + 4, midY - 3], [p + 4, midY + 2], [p - 3, midY + 2]]);
        box(c, "#f2b677", p - 2, midY - 2, 5, 4);
        box(c, trim, p, midY - 5, 1, 7);
        box(c, trim, p - 3, midY - 1, 7, 1);
        box(c, snow, p - 6, midY + 3, 13, 2);
        if (s === 4) {
            shape(c, deep, [[p - 6, midY - 5], [p - 3, midY - 8], [p + 3, midY - 8], [p + 6, midY - 5], [p + 6, midY + 1], [p + 3, midY + 4], [p - 3, midY + 4], [p - 6, midY + 1]]);
            shape(c, "#debb89", [[p - 5, midY - 4], [p - 2, midY - 7], [p + 2, midY - 7], [p + 5, midY - 4], [p + 5, midY], [p + 2, midY + 3], [p - 2, midY + 3], [p - 5, midY]]);
            line(c, "#594958", p, midY - 2, p, midY - 5);
            line(c, "#594958", p, midY - 2, p + 3, midY - 1);
        }
        for (let x = l + 13; x < r - 5; x += 6) {
            box(c, color[1], x, e + 4, 3, 2);
            box(c, color[2], x + 1, e + 4, 1, 1);
        }
        // Steep slate roof. The upper edges only carry snow where it can settle.
        const tipY = t - 2, rightX = r + 5, rightY = e + 3, leftX = l - 6;
        chimney(c, p + d + 3, Math.max(2, t - 9), 25, color);
        shape(c, ink, [[p - 1, tipY], [p + d, tipY - 5], [rightX + d, rightY - 8], [rightX, rightY + 2]]);
        shape(c, color[4], [[p, tipY + 1], [p + d, tipY - 4], [rightX + d - 1, rightY - 8], [rightX, rightY]]);
        const slopeX = rightX - p, slopeY = rightY - tipY;
        for (let row = 1; row < 10; row++) {
            const u = row / 10;
            const tx = p + u * slopeX, ty = tipY + u * slopeY;
            line(c, row % 2 ? "#5a5365" : "#685e6c", tx + 2, ty, tx + d - 1, ty - 6);
            const off = row % 2 ? 5 : 10;
            for (let j = off; j < d - 2; j += 9)
                line(c, ink, tx + j - 2, ty - Math.round(j * .29) - 2, tx + j, ty - Math.round(j * .29));
        }
        shape(c, snowShade, [[p - 3, tipY + 1], [p + d, tipY - 6], [p + d + 8, tipY + 4], [p + d + 1, tipY + 7], [p + 12, tipY + 9], [p + 11, tipY + 13], [p + 6, tipY + 10]]);
        shape(c, snow, [[p - 2, tipY], [p + d, tipY - 6], [p + d + 6, tipY + 1], [p + 10, tipY + 6], [p + 8, tipY + 9], [p + 3, tipY + 5]]);
        line(c, snowLight, p, tipY, p + d - 1, tipY - 5, 2);
        const stripY = tipY + slopeY * .57, stripX = p + slopeX * .57;
        line(c, snowShade, stripX + 4, stripY + 2, stripX + d - 2, stripY - 4, 2);
        line(c, snow, stripX + 5, stripY + 1, stripX + d - 2, stripY - 5, 2);
        // Snow lip, icicles, ornaments and eave brackets.
        line(c, ink, leftX, e + 5, p - 1, tipY + 1, 4);
        line(c, ink, p - 1, tipY + 1, rightX, rightY + 1, 3);
        line(c, snowShade, leftX, e + 2, p - 1, tipY, 4);
        line(c, snow, leftX, e, p - 1, tipY - 2, 4);
        line(c, snowLight, leftX, e, p - 1, tipY - 2, 2);
        line(c, snowShade, p + 1, tipY + 2, rightX, rightY - 1, 2);
        line(c, snow, p, tipY, rightX, rightY - 2, 2);
        line(c, snowShade, rightX, rightY - 1, rightX + d - 1, rightY - 8, 3);
        line(c, snow, rightX, rightY - 2, rightX + d - 1, rightY - 9, 2);
        for (let j = 3; j < d; j += 4) {
            const iy = rightY - Math.round(j * .34);
            const drop = 2 + Math.floor(rng() * 5);
            box(c, "#82afb8", rightX + j, iy, 1, drop);
            box(c, "#beded2", rightX + j, iy, 1, Math.max(1, drop - 2));
        }
        box(c, snowShade, leftX + 1, e + 4, 2, 4);
        box(c, snowLight, leftX + 1, e + 4, 1, 3);
        // Winter clutter along the sill gives every doorway a different silhouette.
        const propX = l + 6, ground = floor - 1;
        if (s === 0 || s === 3) {
            box(c, ink, propX, ground - 6, 16, 7);
            box(c, "#816064", propX + 1, ground - 5, 14, 4);
            line(c, "#af8877", propX + 2, ground - 5, propX + 7, ground - 2);
            line(c, "#af8877", propX + 13, ground - 5, propX + 8, ground - 2);
            box(c, snowShade, propX - 1, ground - 7, 17, 2);
            box(c, snow, propX, ground - 7, 10, 1);
            if (s === 3) {
                box(c, ink, propX + 4, ground - 13, 9, 6);
                box(c, "#ac745e", propX + 5, ground - 12, 7, 4);
                box(c, "#ebbe7c", propX + 8, ground - 13, 2, 5);
            }
        }
        else if (s === 1 || s === 4) {
            for (let i = 0; i < 2; i++) {
                const sx = propX + 2 + i * 4, reach = 12 + i * 3;
                line(c, ink, sx, ground, sx + 4, ground - reach, 3);
                line(c, i ? "#bd7968" : "#8ea5a0", sx + 1, ground - 1, sx + 5, ground - reach, 1);
                box(c, "#e4b485", sx + 3, ground - 7, 2, 2);
            }
        }
        else {
            box(c, ink, propX, ground - 7, 10, 8);
            box(c, "#82635f", propX + 1, ground - 6, 8, 6);
            box(c, "#4c4e5d", propX + 1, ground - 4, 8, 1);
            box(c, snow, propX + 1, ground - 8, 8, 2);
        }
        for (let k = 0; k < 3; k++) {
            const x = l + 3 + Math.floor(rng() * (r - l - 4)), n = 4 + Math.floor(rng() * 6);
            box(c, snowShade, x, floor - 3, n, 2);
            box(c, snow, x + 1, floor - 4, n - 2, 2);
        }
        houseCache.set(key, canvas);
        return canvas;
    }
    WinterTown.house = house;
    function pine(seed) {
        const cached = pineCache.get(seed);
        if (cached)
            return cached;
        const rng = random(seed + 491), h = 62 + Math.floor(rng() * 8), w = 39;
        const canvas = surface(w, h), c = canvas.getContext("2d");
        const mid = 18 + Math.floor(rng() * 4);
        box(c, ink, mid - 2, h - 18, 5, 17);
        box(c, "#755c61", mid, h - 12, 2, 10);
        box(c, "#c3bdad", mid + 1, h - 7, 1, 5);
        for (let i = 4; i >= 0; i--) {
            const y = 2 + i * 9, x = mid + (i % 2 ? 1 : 0), len = Math.round(5 + i * 3.3), low = y + 13 + i;
            const silhouette = [[x, y], [x + 2, y + 6], [x + len - 2, low - 4], [x + len, low - 2],
                [x + len - 4, low - 2], [x + len - 2, low + 1], [x + 3, low - 1], [x + 2, low + 3], [x - 2, low],
                [x - len + 1, low + 3], [x - len + 4, low - 1], [x - len, low]];
            shape(c, "#253345", silhouette);
            shape(c, "#35606a", [[x, y + 1], [x + 1, y + 7], [x + len - 3, low - 4], [x + 5, low - 4],
                [x + 1, low], [x - 2, low - 2], [x - len + 3, low + 1], [x - len + 5, low - 3], [x - len + 1, low - 2]]);
            shape(c, "#729fa5", [[x, y], [x + 2, y + 7], [x + len - 3, low - 5], [x + 5, low - 6], [x + 2, low - 4],
                [x + 1, low - 7], [x - 3, low - 4], [x - len + 4, low - 1], [x - len + 5, low - 4]]);
            shape(c, i % 2 ? snow : "#a1c5c0", [[x, y], [x + 1, y + 6], [x + 5, low - 7], [x + 1, low - 8],
                [x - 2, low - 6], [x - 3, low - 6], [x - len + 3, low - 2], [x - 3, y + 7]]);
            if (i > 1)
                line(c, "#d6e1cd", x - 5, low - 6, x - len + 4, low - 2);
        }
        pineCache.set(seed, canvas);
        return canvas;
    }
    WinterTown.pine = pine;
    function lamp() {
        if (lightSprite)
            return lightSprite;
        const canvas = surface(26, 54), c = canvas.getContext("2d");
        box(c, ink, 6, 5, 4, 46);
        box(c, "#536473", 6, 6, 2, 44);
        box(c, "#95a8a5", 6, 7, 1, 41);
        box(c, deep, 4, 48, 8, 4);
        box(c, "#8ca8ac", 4, 48, 7, 1);
        box(c, ink, 3, 52, 10, 2);
        box(c, snow, 3, 51, 8, 1);
        line(c, ink, 7, 5, 13, 2, 3);
        line(c, ink, 13, 2, 20, 4, 3);
        line(c, "#92a2a5", 7, 5, 14, 2, 1);
        line(c, "#92a2a5", 14, 2, 21, 4, 1);
        line(c, trim, 9, 13, 15, 6, 2);
        box(c, ink, 19, 6, 2, 6);
        const glow = c.createRadialGradient(19, 19, 1, 19, 19, 9);
        glow.addColorStop(0, "rgba(255,178,91,.58)");
        glow.addColorStop(1, "rgba(255,169,74,0)");
        c.fillStyle = glow;
        c.fillRect(10, 10, 16, 19);
        shape(c, ink, [[19, 10], [25, 14], [24, 23], [20, 27], [15, 23], [14, 14]]);
        shape(c, "#bb785a", [[15, 15], [24, 15], [22, 22], [20, 24], [17, 22]]);
        shape(c, "#ffd07a", [[16, 15], [23, 15], [22, 21], [20, 23], [17, 21]]);
        box(c, "#ffecaa", 17, 16, 2, 5);
        box(c, "#956656", 20, 16, 1, 6);
        box(c, snow, 16, 13, 7, 1);
        box(c, ink, 17, 24, 6, 2);
        lightSprite = canvas;
        return canvas;
    }
    WinterTown.lamp = lamp;
})(WinterTown || (WinterTown = {}));
/** Hand-pixelled cast and postal props. All dimensions below are logical art pixels. */
var WinterCast;
(function (WinterCast) {
    const ink = '#15172c', shadow = '#292640', navy = '#243958', blue = '#315c81';
    const lightBlue = '#5790a2', ice = '#a1dacb', soot = '#3b2e3b';
    const hair = '#955440', hairLight = '#d28b4c', skinShade = '#b86f56';
    const skin = '#e6a274', skinLight = '#ffce94', red = '#b43f4e';
    const coral = '#fa705a', leather = '#a16241', ochre = '#df9e59', brass = '#f5d18b';
    const cache = new Map();
    function art(key, w, h, paint) {
        const existing = cache.get(key);
        if (existing)
            return existing;
        const image = document.createElement('canvas');
        image.width = w;
        image.height = h;
        const c = image.getContext('2d');
        c.imageSmoothingEnabled = false;
        paint(c);
        cache.set(key, image);
        return image;
    }
    function rect(c, color, x, y, w = 1, h = 1) {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
    }
    // Scanline rasterisation preserves stepped curves at all device pixel ratios.
    function shape(c, color, ...p) {
        let lo = p[1], hi = p[1];
        for (let i = 3; i < p.length; i += 2) {
            lo = Math.min(lo, p[i]);
            hi = Math.max(hi, p[i]);
        }
        c.fillStyle = color;
        for (let y = lo; y < hi; y++) {
            const xs = [], mid = y + .5;
            for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
                const a = p[i + 1], b = p[j + 1];
                if ((a > mid) !== (b > mid))
                    xs.push(p[i] + (mid - a) * (p[j] - p[i]) / (b - a));
            }
            xs.sort((a, b) => a - b);
            for (let i = 0; i + 1 < xs.length; i += 2) {
                const left = Math.ceil(xs[i] - .5), right = Math.ceil(xs[i + 1] - .5);
                if (right > left)
                    c.fillRect(left, y, right - left, 1);
            }
        }
    }
    function line(c, color, x, y, xx, yy, width = 1) {
        const dx = Math.abs(xx - x), dy = -Math.abs(yy - y);
        const sx = x < xx ? 1 : -1, sy = y < yy ? 1 : -1;
        let error = dx + dy;
        c.fillStyle = color;
        for (;;) {
            c.fillRect(x - (width >> 1), y - (width >> 1), width, width);
            if (x === xx && y === yy)
                break;
            const twice = 2 * error;
            if (twice >= dy) {
                error += dy;
                x += sx;
            }
            if (twice <= dx) {
                error += dx;
                y += sy;
            }
        }
    }
    function limb(c, x, y, kneeX, kneeY, endX, endY, far) {
        line(c, ink, x, y, kneeX, kneeY, 5);
        line(c, ink, kneeX, kneeY, endX, endY, 4);
        line(c, far ? shadow : blue, x, y, kneeX, kneeY, 3);
        line(c, far ? navy : lightBlue, kneeX, kneeY, endX, endY - 2, 2);
        shape(c, ink, endX - 2, endY - 2, endX + 1, endY - 2, endX + 3, endY, endX + 6, endY + 1, endX + 5, endY + 3, endX - 3, endY + 3);
        rect(c, far ? soot : '#785046', endX - 2, endY - 1, 4, 2);
        rect(c, far ? hair : ochre, endX + 2, endY + 1, 2);
    }
    function arm(c, sx, sy, ex, ey, hx, hy, far) {
        line(c, ink, sx, sy, ex, ey, 6);
        line(c, ink, ex, ey, hx, hy, 5);
        line(c, far ? navy : blue, sx, sy, ex, ey, 4);
        line(c, far ? navy : lightBlue, ex, ey, hx, hy, 3);
        rect(c, brass, hx - 1, hy - 1, 3);
        rect(c, far ? skinShade : skin, hx - 1, hy - 2, 3, 2);
    }
    function side(c, motion, frame) {
        const run = motion === 'run', jump = motion === 'jump', toss = motion === 'throw';
        const beats = [0, .71, 1, .71, 0, -.71, -1, -.71], wave = beats[frame % 8];
        const high = run ? -(frame % 4 === 1 || frame % 4 === 2 ? 1 : 0) : 0;
        const lean = run ? 2 : jump ? 1 : 0;
        const foot = (front) => {
            const stride = (front ? 1 : -1) * wave;
            if (run) {
                const rise = Math.round(5 * Math.max(-stride, 0));
                return [22 + Math.round(6 * stride), 44 - rise, 21 + Math.round(10 * stride), 51 - rise];
            }
            if (jump)
                return front ? [30, 39, 29, 44] : [16, 41, 10, 43];
            return front ? [24, 44, 25, 51] : [20, 45, 17, 51];
        };
        let leg = foot(false);
        limb(c, 22, 35 + high, leg[0], leg[1], leg[2], leg[3], true);
        leg = foot(true);
        limb(c, 22, 35 + high, leg[0], leg[1], leg[2], leg[3], false);
        c.save();
        c.translate(0, high);
        arm(c, 23 + lean, 24, 27 + Math.round(3 * wave), 27, toss ? 39 : 27 + Math.round(7 * wave), toss ? 22 : 30, true);
        // Split tail of the postal greatcoat; the crimson scarf trails independently.
        shape(c, ink, 20 + lean, 19, 27 + lean, 22, 26, 31, 30, 39, 20, 38, 16, 40, 10, 39, 15, 30, 15, 24);
        shape(c, navy, 20 + lean, 21, 26 + lean, 23, 24, 31, 28, 37, 21, 35, 17, 37, 13, 38, 17, 29);
        shape(c, blue, 17 + lean, 24, 22 + lean, 21, 24, 26, 20, 34, 14, 37, 17, 31);
        shape(c, lightBlue, 17 + lean, 24, 20 + lean, 22, 18, 29, 15, 32);
        rect(c, brass, 24, 29, 1, 2);
        rect(c, ochre, 25, 33);
        shape(c, ink, 19 + lean, 20, 22 + lean, 22, 15, 25, 12, 23, 7, 24, 9, 21, 4, 19, 10, 20, 13, 19);
        shape(c, red, 19 + lean, 21, 18, 23, 13, 24, 11, 22, 7, 22, 9, 21, 8, 20, 13, 21);
        rect(c, coral, 11, 20, 4);
        // Ear, cheek, pointed nose and upturned black visor.
        c.save();
        c.translate(lean, toss ? -1 : motion === 'idle' && frame === 3 ? 1 : 0);
        shape(c, ink, 17, 8, 27, 7, 30, 10, 30, 13, 33, 15, 34, 16, 30, 17, 29, 21, 25, 23, 21, 22, 20, 19, 16, 17, 15, 13);
        shape(c, skinShade, 18, 11, 27, 10, 29, 12, 29, 14, 32, 16, 28, 17, 28, 20, 25, 21, 22, 20, 21, 17, 18, 16);
        shape(c, skin, 22, 11, 28, 10, 28, 13, 30, 15, 32, 16, 28, 16, 27, 19, 25, 20, 23, 19);
        rect(c, skinLight, 26, 13, 2, 2);
        rect(c, skinLight, 29, 15, 2);
        rect(c, ink, 26, 12, 2);
        rect(c, '#fff2cb', 26, 13);
        rect(c, ink, 27, 13);
        rect(c, '#8a4b48', 26, 18, 3);
        rect(c, skinLight, 24, 19, 2);
        shape(c, hair, 17, 10, 24, 10, 23, 12, 20, 12, 21, 15, 19, 16, 17, 14, 16, 12);
        rect(c, skin, 19, 14, 2, 2);
        rect(c, hairLight, 17, 11, 3);
        shape(c, ink, 13, 8, 15, 5, 18, 5, 19, 3, 26, 2, 30, 3, 32, 6, 30, 9, 34, 9, 34, 10, 27, 12, 22, 11, 16, 12);
        shape(c, blue, 15, 8, 17, 6, 20, 6, 20, 4, 26, 3, 30, 4, 30, 7, 25, 8, 18, 10);
        shape(c, lightBlue, 18, 6, 21, 4, 26, 3, 29, 4, 24, 5, 21, 7);
        rect(c, ice, 22, 4, 3);
        rect(c, brass, 27, 6, 2, 3);
        rect(c, ochre, 26, 8);
        line(c, '#baa17a', 18, 10, 25, 9);
        rect(c, '#617383', 29, 9, 4);
        shape(c, red, 20, 19, 23, 20, 28, 20, 27, 23, 22, 24, 19, 22);
        rect(c, coral, 22, 21, 4);
        c.restore();
        // Diagonal strap and a leather flap secured with a two-tone brass clasp.
        line(c, ink, 23 + lean, 23, 15, 32, 3);
        line(c, ochre, 23 + lean, 23, 15, 32, 1);
        shape(c, ink, 10, 29, 17, 28, 19, 30, 18, 37, 11, 38, 8, 36, 8, 31);
        shape(c, leather, 10, 30, 16, 29, 18, 30, 17, 36, 11, 37, 10, 35);
        shape(c, ochre, 9, 31, 17, 29, 17, 32, 13, 34, 10, 33);
        rect(c, brass, 13, 32, 2, 2);
        rect(c, hair, 13, 34, 2);
        if (toss)
            arm(c, 23 + lean, 25, 30, 22, 37, 18, false);
        else if (jump)
            arm(c, 22 + lean, 25, 19, 22, 16, 19, false);
        else if (run)
            arm(c, 22 + lean, 25, 22 - Math.round(wave * 4), 30, 23 - Math.round(wave * 8), 28 - Math.round(wave * 2), false);
        else
            arm(c, 22 + lean, 25, 25, 30, 23, 33, false);
        c.restore();
    }
    function back(c, motion, frame, top) {
        const wave = motion === 'run' ? [0, 1, 2, 1, 0, -1, -2, -1][frame % 8] : 0;
        const jump = motion === 'jump';
        c.save();
        // Foreshorten the upper body but retain a fixed foot anchor from every camera.
        if (top) {
            c.translate(0, 18);
            c.scale(1, .66);
        }
        limb(c, 19, 35, 17, 43 - wave, 17, jump ? 46 : 50 - Math.max(0, wave), true);
        limb(c, 25, 35, 27, 43 + wave, 26, jump ? 45 : 50 + Math.min(0, wave), false);
        arm(c, 17, 24, 14, 29 - wave, 12, motion === 'throw' ? 20 : 31 - wave, true);
        arm(c, 26, 24, 31, 27 + wave, 32, motion === 'throw' ? 17 : 30 + wave, false);
        shape(c, ink, 17, 19, 24, 18, 29, 22, 27, 29, 31, 39, 23, 38, 20, 40, 13, 38, 16, 29, 14, 24);
        shape(c, blue, 18, 21, 24, 20, 27, 23, 25, 29, 29, 37, 23, 36, 21, 38, 15, 37, 18, 28);
        shape(c, navy, 21, 22, 25, 21, 26, 24, 24, 29, 27, 36, 22, 35, 20, 37, 18, 36, 21, 29);
        line(c, lightBlue, 16, 25, 20, 22);
        line(c, ink, 24, 22, 14, 32, 3);
        line(c, ochre, 24, 22, 14, 32);
        shape(c, ink, 9, 29, 17, 28, 19, 30, 17, 37, 9, 36);
        shape(c, leather, 10, 30, 16, 29, 18, 30, 16, 35, 10, 35);
        shape(c, ochre, 10, 30, 17, 29, 16, 32, 11, 33);
        rect(c, brass, 13, 32, 2, 2);
        shape(c, red, 17, 18, 25, 18, 27, 21, 24, 23, 20, 22, 18, 26, 15, 25, 17, 21);
        rect(c, coral, 19, 20, 6);
        shape(c, ink, 14, 9, 18, 6, 26, 7, 29, 11, 28, 17, 25, 20, 19, 20, 15, 17);
        shape(c, hair, 15, 12, 27, 11, 28, 15, 25, 18, 21, 19, 17, 17);
        rect(c, hairLight, 16, 15, 3);
        rect(c, skin, 27, 14, 2, 3);
        const crown = top ? -1 : 0;
        c.translate(0, crown);
        shape(c, ink, 12, 9, 14, 5, 20, 2, 26, 2, 30, 5, 30, 10, 33, 12, 28, 13, 24, 14, 18, 14, 14, 12);
        shape(c, navy, 14, 9, 15, 6, 20, 3, 26, 3, 29, 6, 29, 10, 25, 12, 18, 12);
        shape(c, blue, 15, 7, 20, 4, 26, 4, 28, 6, 27, 9, 22, 11, 16, 10);
        shape(c, lightBlue, 16, 7, 20, 4, 25, 4, 22, 6, 19, 6, 18, 8);
        rect(c, brass, 15, 10, 2);
        rect(c, ice, 21, 4, 3);
        rect(c, ochre, 26, 11, 3);
        c.restore();
    }
    function jesper(t, motion, facing, view) {
        const frame = Math.floor(Math.max(0, t) * (motion === 'idle' ? 2 : 12)) % (motion === 'idle' ? 4 : 8);
        const angle = Math.min(2, Math.max(0, Math.round(view)));
        return art('j' + motion + frame + '/' + (facing < 0 ? '-' : '+') + angle, 44, 54, c => {
            if (facing < 0) {
                c.translate(44, 0);
                c.scale(-1, 1);
            }
            if (angle === 0)
                side(c, motion, frame);
            else
                back(c, motion, frame, angle === 1);
        });
    }
    WinterCast.jesper = jesper;
    /** Larger, separately drawn portrait so the face reads at HUD scale. */
    function portrait() {
        return art('portrait', 64, 64, c => {
            shape(c, ink, 1, 64, 2, 57, 9, 51, 20, 47, 24, 41, 22, 35, 17, 30, 16, 20, 22, 12, 35, 10, 45, 13, 49, 22, 49, 28, 57, 34, 57, 36, 51, 37, 50, 43, 44, 49, 39, 51, 45, 54, 54, 57, 60, 64);
            shape(c, navy, 3, 64, 5, 57, 13, 52, 23, 48, 36, 49, 44, 55, 55, 59, 59, 64);
            shape(c, blue, 6, 64, 8, 57, 21, 50, 25, 53, 20, 63);
            shape(c, lightBlue, 6, 60, 10, 55, 20, 51, 18, 54, 12, 57, 10, 60);
            shape(c, leather, 11, 64, 16, 61, 24, 56, 25, 59, 19, 64);
            line(c, ochre, 13, 63, 24, 56);
            shape(c, blue, 33, 54, 38, 52, 47, 57, 42, 58, 45, 61, 42, 64);
            rect(c, brass, 39, 60, 2, 2);
            rect(c, ice, 43, 55, 3);
            shape(c, skinShade, 24, 36, 33, 36, 40, 48, 36, 54, 29, 54, 23, 48, 26, 44);
            shape(c, skin, 28, 40, 38, 42, 39, 48, 36, 51, 32, 50);
            shape(c, skinShade, 21, 20, 36, 15, 46, 20, 48, 27, 47, 30, 55, 34, 55, 35, 49, 36, 48, 42, 44, 47, 38, 48, 32, 44, 27, 37, 24, 36, 21, 38, 17, 35, 17, 30, 19, 28, 21, 28);
            shape(c, skin, 26, 21, 38, 17, 44, 21, 47, 26, 45, 29, 47, 32, 53, 34, 49, 35, 47, 35, 46, 41, 43, 44, 38, 45, 32, 40, 28, 34);
            shape(c, skinLight, 34, 22, 42, 21, 45, 23, 46, 26, 43, 27, 40, 26, 39, 23);
            shape(c, skinLight, 39, 30, 44, 29, 48, 33, 53, 34, 48, 35, 43, 33, 40, 33);
            shape(c, skinLight, 36, 38, 40, 37, 46, 36, 45, 39, 42, 41, 38, 41);
            shape(c, hair, 17, 23, 31, 18, 35, 18, 32, 22, 28, 24, 29, 27, 26, 30, 25, 35, 22, 32, 22, 29, 19, 28, 20, 33, 18, 32, 16, 29);
            shape(c, hairLight, 18, 24, 29, 20, 26, 24, 21, 25, 20, 27);
            shape(c, skin, 19, 30, 21, 30, 24, 33, 23, 36, 21, 36, 18, 34);
            rect(c, skinLight, 19, 31, 2);
            rect(c, '#a15d4e', 21, 33, 2);
            // One raised eyebrow and a long crooked grin give him his postman's swagger.
            shape(c, soot, 30, 27, 33, 24, 39, 23, 40, 25, 36, 25, 32, 27);
            shape(c, soot, 42, 22, 45, 22, 47, 24, 44, 24);
            shape(c, '#fff0c5', 32, 28, 36, 26, 39, 26, 40, 28, 37, 30, 33, 30);
            rect(c, '#344859', 36, 26, 3, 3);
            rect(c, ink, 37, 27, 2, 2);
            rect(c, '#fff6d7', 37, 26);
            rect(c, skinLight, 31, 30, 4);
            rect(c, ink, 45, 26, 2, 2);
            rect(c, '#fff0c5', 44, 26);
            rect(c, '#8d534d', 45, 34, 2);
            rect(c, skinLight, 49, 33, 3);
            shape(c, '#704246', 35, 37, 39, 38, 46, 36, 48, 36, 46, 39, 41, 41, 38, 40);
            shape(c, '#ffdfac', 38, 38, 42, 38, 46, 37, 45, 38, 41, 39);
            rect(c, skinLight, 40, 43, 3);
            shape(c, ink, 11, 22, 12, 17, 15, 15, 17, 11, 23, 10, 27, 6, 37, 4, 44, 6, 47, 9, 48, 13, 54, 14, 55, 16, 48, 19, 41, 21, 32, 21, 25, 23, 19, 25, 14, 25);
            shape(c, navy, 13, 21, 15, 17, 17, 16, 19, 12, 25, 12, 28, 8, 36, 6, 42, 7, 45, 9, 46, 13, 40, 16, 31, 17, 20, 23, 15, 23);
            shape(c, blue, 15, 20, 17, 17, 20, 13, 26, 13, 29, 9, 37, 7, 42, 8, 44, 10, 39, 13, 29, 15, 21, 19);
            shape(c, lightBlue, 20, 13, 26, 12, 29, 9, 36, 7, 40, 8, 35, 9, 32, 11, 28, 12, 25, 14, 20, 15);
            rect(c, ice, 33, 8, 4);
            rect(c, lightBlue, 15, 20, 4);
            shape(c, '#354253', 27, 18, 39, 14, 48, 13, 53, 15, 47, 17, 38, 18, 33, 20, 27, 21);
            line(c, ochre, 18, 22, 28, 18);
            line(c, brass, 22, 20, 27, 18);
            rect(c, lightBlue, 47, 14, 4);
            shape(c, ochre, 37, 11, 39, 9, 42, 10, 43, 12, 41, 15, 37, 15);
            rect(c, brass, 39, 10, 2, 3);
            rect(c, skinLight, 38, 12, 2);
            rect(c, navy, 40, 13);
            shape(c, ink, 21, 45, 25, 46, 32, 49, 38, 48, 40, 51, 37, 56, 29, 57, 22, 54, 17, 58, 13, 55, 18, 50);
            shape(c, red, 20, 48, 25, 47, 33, 50, 38, 49, 37, 53, 31, 56, 24, 53, 21, 52, 16, 56, 16, 53);
            shape(c, coral, 22, 48, 25, 48, 32, 51, 36, 50, 34, 53, 28, 53);
            rect(c, '#ffad76', 24, 49, 4);
        });
    }
    WinterCast.portrait = portrait;
    function postage(kind, t) {
        const phase = Math.floor(Math.max(0, t) * 6) % 8;
        return art(kind + phase, 20, 20, c => {
            if (kind === 'letter') {
                shape(c, ink, 2, 6, 15, 3, 18, 4, 19, 13, 17, 15, 4, 17, 2, 15);
                shape(c, '#e8b282', 3, 7, 16, 4, 17, 5, 18, 13, 5, 16, 3, 15);
                shape(c, '#ffe8ae', 3, 7, 16, 4, 13, 9, 10, 11, 7, 10);
                line(c, '#b57666', 4, 14, 7, 10);
                line(c, '#c08365', 12, 9, 17, 12);
                rect(c, coral, 9, 10, 3, 2);
                rect(c, '#fff4cc', 5, 7, 3);
            }
            else if (kind === 'gift') {
                shape(c, ink, 2, 7, 7, 6, 5, 3, 6, 2, 9, 3, 11, 5, 13, 2, 16, 2, 17, 4, 14, 6, 18, 7, 18, 16, 11, 18, 3, 16);
                shape(c, '#ad3a50', 4, 8, 11, 7, 17, 8, 16, 15, 11, 17, 4, 15);
                shape(c, coral, 3, 7, 11, 5, 17, 7, 11, 10, 3, 9);
                shape(c, '#ed6660', 4, 10, 10, 11, 10, 16, 4, 14);
                shape(c, brass, 7, 7, 12, 6, 14, 7, 10, 8, 10, 16, 8, 15);
                shape(c, ochre, 11, 9, 15, 8, 15, 14, 13, 15, 13, 9);
                line(c, brass, 10, 6, 7, 3);
                line(c, brass, 11, 6, 14, 3);
                rect(c, '#fff4be', 7, 3, 2);
                rect(c, skinLight, 14, 3, 2);
            }
            else {
                // Perforated aqua stamp with a golden North Star at its center.
                rect(c, ink, 3, 3, 14, 14);
                rect(c, ice, 4, 4, 12, 12);
                for (let i = 4; i < 16; i += 3) {
                    rect(c, ice, i, 2, 2, 2);
                    rect(c, ice, i, 16, 2, 2);
                    rect(c, ice, 2, i, 2, 2);
                    rect(c, ice, 16, i, 2, 2);
                }
                rect(c, '#326a78', 5, 5, 10, 10);
                rect(c, '#4d9b96', 6, 6, 8, 8);
                shape(c, brass, 10, 5, 11, 8, 14, 9, 11, 10, 10, 14, 9, 11, 6, 10, 9, 8);
                rect(c, '#fff7c9', 9, 9, 2, 2);
            }
            if (phase < 3) {
                const x = phase === 0 ? 16 : 17, y = phase === 2 ? 3 : 2;
                rect(c, '#fff7cf', x, y, 1, 3);
                rect(c, '#fff7cf', x - 1, y + 1, 3);
            }
        });
    }
    WinterCast.postage = postage;
})(WinterCast || (WinterCast = {}));
/** Original score and Foley for the Midnight Post. All sounds are synthesized. */
var WinterAudio;
(function (WinterAudio) {
    let context;
    let master;
    let music;
    let effects;
    let snow;
    let silent = false;
    let playing = false;
    let position = 0;
    let nextNote = 0;
    const eighth = 0.325;
    // Eight bars in D Dorian. Empty spaces leave room for travel sounds.
    const chords = [[50, 57, 64], [48, 55, 64], [53, 60, 67], [43, 55, 62],
        [50, 57, 65], [48, 55, 62], [55, 62, 69], [45, 57, 64]];
    const melody = [[74, 0, 0, 76, 0, 81, 0, 0], [79, 0, 76, 0, 0, 0, 72, 0],
        [77, 0, 0, 81, 0, 84, 81, 0], [79, 0, 0, 0, 74, 0, 0, 0],
        [0, 74, 0, 77, 0, 81, 0, 86], [84, 0, 79, 0, 76, 0, 0, 0],
        [83, 0, 81, 79, 0, 74, 0, 0], [76, 0, 0, 0, 73, 0, 0, 0]];
    function ramp(gain, value, fade) {
        if (!context)
            return;
        const now = context.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(value, now, fade);
    }
    function unlock() {
        try {
            if (!context) {
                const Audio = window.AudioContext || window.webkitAudioContext;
                if (!Audio)
                    return;
                context = new Audio();
                master = context.createGain();
                music = context.createGain();
                effects = context.createGain();
                music.gain.value = 0;
                effects.gain.value = 0.75;
                master.gain.value = silent ? 0 : 0.52;
                music.connect(master);
                effects.connect(master);
                master.connect(context.destination);
                snow = context.createBuffer(1, Math.ceil(context.sampleRate * 0.36), context.sampleRate);
                const data = snow.getChannelData(0);
                let state = 765823;
                for (let i = 0; i < data.length; i++) {
                    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
                    data[i] = state / 2147483648 - 1;
                }
            }
            if (context.state !== 'running')
                void context.resume().catch(() => { });
        }
        catch { /* A browser without audio can still run the route. */ }
    }
    WinterAudio.unlock = unlock;
    function mute(value) {
        silent = value;
        if (context)
            ramp(master, silent ? 0 : 0.52, 0.012);
    }
    WinterAudio.mute = mute;
    function hz(note) { return 440 * Math.pow(2, (note - 69) / 12); }
    function tone(bus, when, pitch, duration, volume, type = 'sine', attack = 0.007, endPitch = pitch) {
        if (!context)
            return;
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(pitch, when);
        if (pitch !== endPitch)
            oscillator.frequency.exponentialRampToValueAtTime(endPitch, when + duration);
        envelope.gain.setValueAtTime(0.00001, when);
        envelope.gain.exponentialRampToValueAtTime(volume, when + attack);
        envelope.gain.exponentialRampToValueAtTime(0.00001, when + duration);
        oscillator.connect(envelope);
        envelope.connect(bus);
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
        oscillator.start(when);
        oscillator.stop(when + duration + 0.01);
    }
    function brush(bus, when, duration, centre, volume, end = centre) {
        if (!context)
            return;
        const source = context.createBufferSource();
        source.buffer = snow;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.72;
        filter.frequency.setValueAtTime(centre, when);
        filter.frequency.exponentialRampToValueAtTime(end, when + duration);
        const envelope = context.createGain();
        envelope.gain.setValueAtTime(0.00001, when);
        envelope.gain.exponentialRampToValueAtTime(volume, when + 0.012);
        envelope.gain.exponentialRampToValueAtTime(0.00001, when + duration);
        source.connect(filter);
        filter.connect(envelope);
        envelope.connect(bus);
        source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
        source.start(when, Math.random() * 0.035, duration);
    }
    function bell(bus, when, note, volume, length) {
        const pitch = hz(note);
        tone(bus, when, pitch, length, volume);
        tone(bus, when, pitch * 2.01, length * 0.52, volume * 0.30);
        tone(bus, when + 0.003, pitch * 3.96, length * 0.24, volume * 0.12);
    }
    function playStep(step, when) {
        const bar = Math.floor(step / 8) % chords.length;
        const beat = step % 8;
        const chord = chords[bar];
        if (beat === 0) {
            chord.forEach((note, i) => tone(music, when + 0.025 * i, hz(note), 2.32, 0.064 - i * 0.011, 'sine', 0.3));
        }
        const note = melody[bar][beat];
        if (note)
            bell(music, when, note, beat % 2 ? 0.065 : 0.09, 0.83);
        if (beat === 4 || (beat === 6 && bar % 2)) {
            tone(music, when, hz(chord[beat === 4 ? 0 : 1]), 0.25, 0.068, 'triangle');
        }
        if (bar % 2 && (beat === 2 || beat === 6)) {
            brush(music, when, 0.10, 5800, 0.024, 3800);
            tone(music, when, 2520, 0.08, 0.009);
        }
    }
    function tick(_dt, active) {
        if (!context)
            return;
        const shouldPlay = active && !silent && context.state === 'running';
        if (shouldPlay !== playing) {
            playing = shouldPlay;
            ramp(music, playing ? 0.57 : 0, 0.035);
            nextNote = context.currentTime + 0.03;
        }
        if (!playing)
            return;
        const now = context.currentTime;
        if (nextNote < now - 0.12)
            nextNote = now + 0.025;
        while (nextNote < now + 0.085) {
            playStep(position, nextNote);
            position = (position + 1) % 64;
            nextNote += eighth;
        }
    }
    WinterAudio.tick = tick;
    function play(kind) {
        if (!context || silent || context.state !== 'running')
            return;
        const now = context.currentTime + 0.006;
        switch (kind) {
            case 'jump':
                brush(effects, now, 0.12, 470, 0.28, 1700);
                tone(effects, now + 0.015, 162, 0.14, 0.10, 'triangle', 0.012, 292);
                break;
            case 'land':
                tone(effects, now, 104, 0.14, 0.21, 'sine', 0.008, 47);
                brush(effects, now + 0.003, 0.14, 2600, 0.27, 650);
                break;
            case 'throw':
                brush(effects, now, 0.17, 680, 0.45, 3600);
                brush(effects, now + 0.026, 0.10, 1900, 0.15, 630);
                break;
            case 'stamp':
                tone(effects, now, 280, 0.045, 0.12, 'triangle', 0.003, 105);
                bell(effects, now + 0.018, 83, 0.18, 0.33);
                break;
            case 'deliver':
                brush(effects, now, 0.10, 540, 0.24, 210);
                [74, 81, 86].forEach((note, i) => bell(effects, now + 0.04 + 0.105 * i, note, 0.18 - i * 0.025, 0.65));
                break;
            case 'fall':
                brush(effects, now, 0.30, 2400, 0.40, 290);
                tone(effects, now + 0.025, 263, 0.35, 0.13, 'triangle', 0.018, 95);
                break;
            case 'finish':
                [74, 78, 81, 86].forEach((note, i) => bell(effects, now + 0.13 * i, note, 0.18, i === 3 ? 1.12 : 0.49));
                tone(effects, now + 0.39, hz(50), 0.97, 0.12, 'triangle', 0.04);
                break;
            case 'click':
                tone(effects, now, 680, 0.055, 0.095, 'triangle', 0.003, 520);
                break;
        }
    }
    WinterAudio.play = play;
})(WinterAudio || (WinterAudio = {}));
var Post;
(function (Post) {
    Post.names = ['Frostwharf', 'Tinsmith Steps', 'Northlight Ridge'];
    Post.residents = [
        ['Astrid', 'A letter from the mainland', 'She kept the envelope too.'],
        ['Finn', 'A small wooden fox', 'He sets it on the windowsill.'],
        ['Márgu', 'A note wrapped in blue thread', 'She waves with both mittens.'],
        ['Oskar', 'A red toy sailboat', 'He names it the Midnight Post.'],
        ['Liv', 'A letter sealed with a star', 'The last light stays on.'],
        ['Nils', 'A wooden spinning top', 'It spins across the table.'],
        ['Ingrid', 'A letter for the twins', 'Two faces appear in the glass.'],
        ['Edda', 'A little tin songbird', 'She whistles back at the bell.'],
        ['Lars', 'A letter from his sister', 'He reads it twice.'],
        ['Freja', 'A hand-carved reindeer', 'She holds it up to the moon.'],
        ['Aila', 'A bright green scarf', 'She wraps it around her chin.'],
        ['Birger', 'A letter with a pressed leaf', 'He opens it by candlelight.'],
        ['Elsa', 'A tiny paint box', 'She paints the snow purple.'],
        ['Otto', 'A letter folded like a boat', 'He lets it sail across the sill.'],
        ['Signe', 'A pair of wooden skates', 'She tries them on at once.']
    ];
    function surfaceAt(level, x) { return level.ground.find(g => x >= g.left && x <= g.right); }
    Post.surfaceAt = surfaceAt;
    function target(s) {
        const img = WinterTown.house(s.seed, s.style, s.done), w = WinterTown.windowPoint(s.seed, s.style);
        if (s.high) {
            const roof = WinterTown.roofProfile(s.seed, s.style);
            return { x: s.x + roof.peakX - img.width / 2, y: s.base + (img.height - (roof.eave - 5)), z: 24 };
        }
        return { x: s.x + w.x - img.width / 2, y: s.base + img.height - 2 - w.y, z: 24 };
    }
    Post.target = target;
    Post.samplePeriod = .18;
    Post.finishX = (level) => level.length - 51;
    class Run {
        constructor(n, hard = false) {
            this.hard = hard;
            this.x = 8;
            this.y = 0;
            this.speed = 0;
            this.vy = 0;
            this.facing = 1;
            this.onGround = true;
            this.coyote = .1;
            this.buffer = 0;
            this.jumpHeld = false;
            this.throwPose = 0;
            this.lives = 3;
            this.elapsed = 0;
            this.falls = 0;
            this.active = false;
            this.checkpoint = 8;
            this.flight = null;
            this.particles = [];
            this.finished = false;
            this.age = 0;
            this.boost = 0;
            this.stun = 0;
            this.invincible = 0;
            this.bonus = 0;
            this.tossBuffer = 0;
            this.splits = [];
            this.path = [];
            this.rival = [];
            this.hits = 0;
            this.onDelivery = () => { };
            this.onFinish = () => { };
            this.onFall = () => { };
            this.onHit = () => { };
            this.onBlock = () => { };
            this.level = Post.buildCourse(n, hard);
            this.y = this.level.ground[0].level;
            this.sample();
        }
        get delivered() { return this.level.stops.filter(s => s.done).length; }
        get stampCount() { return this.bonus + this.level.stamps.filter(s => s.taken).length; }
        get next() { return this.level.stops.find(s => !s.done); }
        nearest() {
            let closest, reachable;
            for (const stop of this.level.stops) {
                if (stop.done) continue;
                const distance = Math.abs(stop.x - this.x);
                if (!closest || distance < Math.abs(closest.x - this.x)) closest = stop;
                if (this.canSend(stop) && (!reachable || distance < Math.abs(reachable.x - this.x))) reachable = stop;
            }
            return reachable || closest;
        }
        canSend(s = this.nearest()) {
            if (!s || s.done || this.flight || this.finished)
                return false;
            const p = target(s);
            return Math.abs(this.x - p.x) < 76 && Math.abs(this.y + 26 - p.y) < (s.high ? 43 : 58);
        }
        jump() { this.buffer = .145; this.jumpHeld = true; this.active = true; }
        releaseJump() { this.jumpHeld = false; if (this.vy > 143)
            this.vy = 143; }
        sample() { while (this.path.length < 1800 && this.path.length * Post.samplePeriod <= this.elapsed + 0.000001)
            this.path.push(packPoint(this.x, this.y)); }
        wait(seconds) { if (this.active && !this.finished) {
            this.elapsed += seconds;
            this.sample();
        } }
        send() {
            if (this.finished)
                return false;
            this.tossBuffer = .32;
            return this.tryToss();
        }
        tryToss() {
            const s = this.nearest();
            if (!s || !this.canSend(s))
                return false;
            const p = target(s);
            this.tossBuffer = 0;
            this.facing = p.x >= this.x ? 1 : -1;
            this.throwPose = .23;
            this.flight = { x: this.x + this.facing * 8, y: this.y + 27, z: 0, tx: p.x, ty: p.y, tz: p.z, t: 0, duration: .31, stop: s };
            WinterAudio.play('throw');
            return true;
        }
        burst(x, y, z, colors, amount, force) {
            for (let i = 0; i < amount; i++) {
                const life = .35 + Math.random() * .48;
                this.particles.push({ x, y, z, vx: (Math.random() - .5) * force, vy: 12 + Math.random() * force, vz: (Math.random() - .5) * 25, life, full: life, color: colors[i % colors.length], size: i % 4 === 0 ? 2 : 1 });
            }
        }
        breakIce(b) { b.broken = true; this.burst(b.x, b.y + 12, 0, ['#b8eced', '#89bbdf', '#f4f2cb'], 14, 58); WinterAudio.play('land'); }
        step(dt, dir) {
            var _a, _b;
            if (this.finished)
                return;
            if (dir)
                this.active = true;
            if (this.active) {
                this.elapsed += dt;
                this.age += dt;
            }
            this.boost = Math.max(0, this.boost - dt);
            this.stun = Math.max(0, this.stun - dt);
            this.invincible = Math.max(0, this.invincible - dt);
            this.throwPose = Math.max(0, this.throwPose - dt);
            this.coyote = this.onGround ? .10 : Math.max(0, this.coyote - dt);
            this.buffer = Math.max(0, this.buffer - dt);
            const pad = this.level.pads.find(p => Math.abs(p.x - this.x) < 21 && Math.abs(p.y - this.y) < 3 && this.onGround);
            if ((pad === null || pad === void 0 ? void 0 : pad.kind) === 'boost' && dir > 0) {
                if (this.boost < .1) {
                    this.burst(this.x, this.y + 4, 0, ['#ffa85d', '#fff095'], 9, 40);
                    WinterAudio.play('stamp');
                }
                this.boost = 1.35;
            }
            if (this.buffer > 0 && this.coyote > 0 && this.stun <= 0) {
                const sprung = (pad === null || pad === void 0 ? void 0 : pad.kind) === 'spring';
                this.vy = sprung ? 420 : (this.jumpHeld ? 312 : 160);
                this.onGround = false;
                this.coyote = 0;
                this.buffer = 0;
                this.burst(this.x, this.y, 0, sprung ? ['#72f1ce', '#ffdfa4'] : ['#99b8ce', '#e8ecdf'], sprung ? 15 : 5, sprung ? 62 : 22);
                WinterAudio.play('jump');
            }
            const oldY = this.y, oldX = this.x, grounded = this.onGround;
            if (this.stun <= 0) {
                const targetSpeed = dir * (this.boost > 0 && dir > 0 ? 305 : 204);
                const accel = this.onGround ? (dir ? 830 : 1330) : (dir ? 620 : 220);
                this.speed += Ink.clamp(targetSpeed - this.speed, -accel * dt, accel * dt);
                if (dir)
                    this.facing = dir > 0 ? 1 : -1;
            }
            this.x = Ink.clamp(this.x + this.speed * dt, -40, this.level.length - 6);
            const head = 27, half = 5;
            for (const b of this.level.blocks) {
                b.bump = Math.max(0, b.bump - dt);
                if (b.broken || this.y >= b.y + 21.6 || this.y + head <= b.y + .4)
                    continue;
                if (this.x + half > b.x - 11 && this.x - half < b.x + 11) {
                    if (b.kind === 'ice' && this.boost > 0 && Math.abs(this.speed) > 205) {
                        this.breakIce(b);
                        continue;
                    }
                    if (oldX + half <= b.x - 11 + .1) {
                        this.x = b.x - 11 - half;
                        this.speed = 0;
                    }
                    else if (oldX - half >= b.x + 11 - .1) {
                        this.x = b.x + 11 + half;
                        this.speed = 0;
                    }
                }
            }
            this.vy -= 705 * dt;
            this.y += this.vy * dt;
            this.onGround = false;
            for (const b of this.level.blocks) {
                if (b.broken || this.x + half <= b.x - 11 + .05 || this.x - half >= b.x + 11 - .05)
                    continue;
                if (this.vy > 0 && oldY + head <= b.y + .5 && this.y + head >= b.y) {
                    if (b.kind === 'ice') {
                        this.breakIce(b);
                        continue;
                    }
                    if (b.kind === 'stamp' && !b.spent) {
                        b.spent = true;
                        b.bump = .22;
                        this.bonus++;
                        this.burst(b.x, b.y + 25, 0, ['#ffe28b', '#fb9571'], 15, 70);
                        WinterAudio.play('stamp');
                        this.onBlock();
                    }
                    this.y = b.y - head;
                    this.vy = 0;
                }
            }
            if (this.vy <= 0) {
                let floor = -Infinity;
                for (const s of this.level.ground)
                    if (this.x + 3 >= s.left && this.x - 3 <= s.right && oldY >= s.level - 1.5 && this.y <= s.level)
                        floor = Math.max(floor, s.level);
                for (const s of this.level.perches)
                    if (this.x + 3 >= s.left && this.x - 3 <= s.right && oldY >= s.level - 1.5 && this.y <= s.level)
                        floor = Math.max(floor, s.level);
                for (const b of this.level.blocks)
                    if (!b.broken && Math.abs(this.x - b.x) < 15.95 && oldY >= b.y + 21.5 && this.y <= b.y + 22)
                        floor = Math.max(floor, b.y + 22);
                if (floor > -Infinity) {
                    this.y = floor;
                    this.vy = 0;
                    this.onGround = true;
                    if (!grounded && oldY - floor > .45) {
                        this.burst(this.x, floor, 0, ['#bbdadb', '#f5eada'], 5, 22);
                        WinterAudio.play('land');
                    }
                }
            }
            for (const e of this.level.enemies) {
                if (e.down)
                    continue;
                const phase = this.age * e.rate + e.phase;
                e.x = e.home + Math.sin(phase) * e.range;
                e.facing = Math.cos(phase) >= 0 ? 1 : -1;
                if (!this.active || this.invincible > 0 || Math.abs(this.x - e.x) > 13 || this.y > e.y + 17 || this.y + head < e.y)
                    continue;
                if (oldY >= e.y + 14 && this.vy <= 0) {
                    e.down = true;
                    this.y = e.y + 17;
                    this.vy = this.jumpHeld ? 260 : 178;
                    this.onGround = false;
                    this.coyote = 0;
                    this.burst(e.x, e.y + 9, 0, ['#f2b876', '#e9ddca'], 12, 47);
                    WinterAudio.play('jump');
                }
                else {
                    this.hits++;
                    this.invincible = 1.4;
                    this.stun = .23;
                    this.boost = 0;
                    this.speed = this.x < e.x ? -96 : 96;
                    this.vy = 127;
                    this.onGround = false;
                    this.wait(1);
                    this.burst(this.x, this.y + 14, 0, ['#fd9387', '#ffe3a5'], 12, 42);
                    WinterAudio.play('fall');
                    this.onHit();
                }
            }
            for (const stamp of this.level.stamps)
                if (!stamp.taken && Math.abs(stamp.x - this.x) < 13 && Math.abs(stamp.y - this.y - 21) < 23) {
                    stamp.taken = true;
                    this.burst(stamp.x, stamp.y, 0, ['#ffe298', '#ffa959', '#fff4c5'], 10, 40);
                    WinterAudio.play('stamp');
                }
            if (this.y < -85) {
                this.lives = this.lives <= 1 ? 3 : this.lives - 1;
                this.falls++;
                this.wait(2);
                this.x = this.checkpoint;
                this.y = (_b = (_a = surfaceAt(this.level, this.x)) === null || _a === void 0 ? void 0 : _a.level) !== null && _b !== void 0 ? _b : 0;
                this.speed = this.vy = this.boost = this.stun = this.buffer = 0;
                this.invincible = 1.35;
                this.onGround = true;
                this.onFall(false);
                WinterAudio.play('fall');
            }
            if (this.tossBuffer > 0) {
                this.tossBuffer -= dt;
                this.tryToss();
            }
            if (this.flight) {
                const f = this.flight;
                f.t += dt;
                if (f.t >= f.duration) {
                    this.flight = null;
                    f.stop.done = true;globalThis.CabinetRecords?.score();
                    this.checkpoint = Math.max(this.checkpoint, f.stop.x);
                    this.splits[this.level.stops.indexOf(f.stop)] = Math.round(this.elapsed * 1000);
                    this.burst(f.tx, f.ty, f.tz, ['#fff0b8', '#fcad70', '#79f4d5'], 22, 62);
                    WinterAudio.play('deliver');
                    this.onDelivery(f.stop);
                }
            }
            this.sample();
            if (this.delivered === this.level.stops.length && this.x >= Post.finishX(this.level)) {
                this.finished = true;
                this.onFinish();
            }
            this.particles = this.particles.filter(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 100 * dt; return p.life > 0; });
        }
    }
    Post.Run = Run;
    function packPoint(x, y) { return ((Math.round(x) + 64) << 8) | Ink.clamp(Math.round((y + 96) / 2), 0, 255); }
    Post.packPoint = packPoint;
    function unpackPoint(v) { return { x: (v >>> 8) - 64, y: (v & 255) * 2 - 96 }; }
    Post.unpackPoint = unpackPoint;
})(Post || (Post = {}));
var Post;
(function (Post) {
    Post.courses = [
        {
            brief: 'Harbor sprint · Chain the gold belts across the docks.',
            ground: [[-240, 350, 0], [410, 680, 4], [736, 1018, 0], [1083, 1360, 8], [1428, 1668, 1], [1740, 2004, 4], [2084, 2330, 0], [2398, 2640, 7], [2714, 3040, 0]],
            decks: [[521, 564, 24, 'crate'], [590, 658, 48, 'awning'], [706, 820, 58, 'roof'], [851, 951, 49, 'roof'], [1260, 1330, 26, 'awning'], [1391, 1465, 31, 'awning'], [1905, 1984, 24, 'awning'], [2018, 2130, 45, 'roof'], [2162, 2240, 56, 'roof'], [2483, 2530, 24, 'crate'], [2570, 2690, 44, 'roof']],
            windows: [206, 895, 1515, 2188, 2810], attics: [1, 3],
            boost: [[104, 0], [615, 48], [1286, 26], [2058, 45], [2603, 44]], spring: [[1935, 4]],
            walls: [475, 1188, 1808, 2460], bonus: [290, 970, 1575, 2275], ice: [653, 1300, 2501],
            patrols: [537, 1168, 1849, 2555], expert: [852, 1568, 2146, 2900], scenery: [-94, 1000, 2060], par: [12.5, 17, 23]
        }, {
            brief: 'Roof relay · Spring from the foundry to the high catwalks.',
            ground: [[-240, 387, 0], [437, 695, 12], [753, 981, 23], [1048, 1294, 6], [1360, 1578, 0], [1637, 1868, 16], [1935, 2149, 30], [2212, 2450, 18], [2522, 2742, 4], [2815, 3024, 16], [3090, 3378, 5]],
            decks: [[155, 221, 22, 'crate'], [255, 346, 47, 'roof'], [402, 508, 74, 'roof'], [540, 645, 86, 'roof'], [700, 837, 80, 'roof'], [876, 956, 55, 'awning'], [1068, 1130, 34, 'awning'], [1161, 1268, 62, 'roof'], [1312, 1470, 68, 'roof'], [1534, 1620, 43, 'awning'], [1810, 1870, 43, 'awning'], [1910, 2020, 75, 'roof'], [2070, 2170, 88, 'roof'], [2211, 2301, 71, 'roof'], [2590, 2670, 35, 'awning'], [2721, 2850, 62, 'roof'], [2915, 2996, 79, 'roof'], [3045, 3175, 63, 'roof']],
            windows: [313, 846, 1480, 2240, 3141], attics: [0, 1, 3, 4],
            boost: [[277, 47], [566, 86], [1195, 62], [2110, 88], [2946, 79]], spring: [[209, 0], [101, 0], [1110, 6], [1832, 16], [2621, 4]],
            walls: [551, 1107, 1755, 2384, 2851], bonus: [326, 891, 1511, 2348, 3220], ice: [633, 1437, 2123, 2891],
            patrols: [475, 924, 1427, 2061, 2648], expert: [600, 1157, 1752, 2302, 3225], scenery: [-102, 1300, 2454], par: [14.5, 19, 27]
        }, {
            brief: 'Ridge traverse · Spring over the ravines or land on the ice shelves.',
            ground: [[-240, 321, 2], [415, 638, 16], [728, 946, 32], [1065, 1270, 14], [1375, 1585, 0], [1676, 1843, 22], [1960, 2212, 39], [2316, 2508, 19], [2625, 2823, 3], [2923, 3122, 18], [3222, 3437, 33], [3544, 3847, 9]],
            decks: [[197, 267, 26, 'awning'], [295, 367, 53, 'roof'], [375, 404, 2, 'bridge'], [560, 620, 43, 'roof'], [662, 702, 5, 'bridge'], [836, 920, 63, 'roof'], [980, 1029, 13, 'bridge'], [1210, 1286, 48, 'roof'], [1303, 1348, -3, 'bridge'], [1500, 1590, 33, 'roof'], [1620, 1650, -4, 'bridge'], [1730, 1802, 57, 'roof'], [1874, 1926, 10, 'bridge'], [2075, 2164, 75, 'roof'], [2240, 2285, 15, 'bridge'], [2460, 2543, 48, 'roof'], [2550, 2588, 1, 'bridge'], [2742, 2818, 35, 'roof'], [2850, 2896, -5, 'bridge'], [3100, 3182, 56, 'roof'], [3364, 3438, 66, 'roof'], [3470, 3510, 8, 'bridge']],
            windows: [230, 861, 1535, 2390, 3620], attics: [0, 1, 2, 4],
            boost: [[224, 26], [866, 63], [1749, 57], [2491, 48], [3380, 66]], spring: [[282, 2], [590, 16], [904, 32], [1239, 14], [1552, 0], [1809, 22], [2180, 39], [2475, 19], [2791, 3], [3085, 18], [3406, 33]],
            walls: [490, 1120, 1708, 2370, 3016], bonus: [181, 796, 1472, 2672, 3340], ice: [578, 1187, 1990, 2948, 3675],
            patrols: [521, 1112, 1483, 2093, 2744, 3302], expert: [835, 1739, 2394, 3008, 3682], scenery: [-110, 1550, 3000], par: [18, 25, 34]
        }
    ];
    function buildCourse(n, hard) {
        const spec = Post.courses[n], ground = spec.ground.map(([left, right, level], i) => ({ left, right, level, kind: i % 4 === 2 ? 'bridge' : 'quay', seed: 910 + n * 380 + i * 37 }));
        const perches = spec.decks.map(([left, right, level, kind], i) => ({ left, right, level, kind, seed: 609 + i * 79 + n }));
        const baseAt = (x) => { var _a, _b; return (_b = (_a = ground.find(g => g.left <= x && g.right >= x)) === null || _a === void 0 ? void 0 : _a.level) !== null && _b !== void 0 ? _b : -22; };
        const stops = spec.windows.map((x, i) => {
            const [kid, note, thanks] = Post.residents[n * 5 + i];
            return { x, base: baseAt(x), kid, note, thanks, kind: /letter|note/i.test(note) ? 'letter' : 'gift', seed: 333 + 26 * i + 88 * n, style: (i + n * 2) % 5, high: spec.attics.includes(i), done: false };
        });
        const pads = [...spec.boost.map(([x, y]) => ({ x, y, kind: 'boost' })), ...spec.spring.map(([x, y]) => ({ x, y, kind: 'spring' }))];
        const stamps = [];
        ground.slice(0, -1).forEach((g, i) => { const next = ground[i + 1]; for (let k = 1; k <= 3; k++) {
            const f = k / 4;
            stamps.push({ x: g.right + (next.left - g.right) * f, y: g.level + (next.level - g.level) * f + 21 + Math.sin(Math.PI * f) * 34, taken: false });
        } });
        perches.filter((p, i) => i % 3 === 0 && p.kind !== 'bridge').forEach(p => stamps.push({ x: (p.left + p.right) / 2, y: p.level + 20, taken: false }));
        const blocks = [];
        function block(x, y, kind) { blocks.push({ x, y, kind, spent: false, broken: false, bump: 0 }); }
        spec.walls.forEach((x, i) => { const base = baseAt(x); block(x, base, 'crate'); if (hard && i % 2 === 0)
            block(x, base + 22, 'crate'); });
        spec.bonus.forEach(x => block(x, baseAt(x) + 49, 'stamp'));
        spec.ice.forEach(x => block(x, baseAt(x), 'ice'));
        if (hard)
            spec.expert.filter((_, i) => i % 2 === 1).forEach(x => block(x + 17, baseAt(x + 17) + 48, 'ice'));
        const enemies = [...spec.patrols, ...(hard ? spec.expert : [])].map((x, i) => {
            const g = ground.find(p => x >= p.left && x <= p.right);
            const range = Math.min(34, g.right - x - 10, x - g.left - 10);
            return { home: x, x, y: g.level, range: Math.max(6, range), rate: (1.6 + n * .16) * (hard ? 1.4 : 1), phase: i * 1.9, kind: ['goose', 'toy', 'snowball'][n], facing: 1, down: false };
        });
        return { n, name: Post.names[n], ground, perches, stops, stamps, pads, blocks, enemies, length: ground[ground.length - 1].right };
    }
    Post.buildCourse = buildCourse;
})(Post || (Post = {}));
/** Postal time-trial scenery. Draw every sprite at its bottom-center ground anchor. */
var RaceArt;
(function (RaceArt) {
    const cache = new Map();
    const ink = '#23233b', plum = '#483447', shadow = '#514553';
    const timber = '#84605e', copper = '#b97760', brass = '#d59560', gold = '#f7c77c';
    const iron = '#46586a', steel = '#718390', ice = '#95bac1', snow = '#d8e3d2';
    const mint = '#8cf2ce', bright = '#e5ffe4', brick = '#985f60', red = '#df7774';
    class Plate {
        constructor(w, h) {
            this.image = document.createElement('canvas');
            this.image.width = w;
            this.image.height = h;
            this.c = this.image.getContext('2d');
        }
        rect(x, y, w, h, fill) {
            this.c.fillStyle = fill;
            this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        }
        line(x, y, ex, ey, color, thick = 1) {
            const n = Math.max(1, Math.ceil(Math.max(Math.abs(ex - x), Math.abs(ey - y))));
            for (let i = 0; i <= n; i++)
                this.rect(x + (ex - x) * i / n, y + (ey - y) * i / n, thick, thick, color);
        }
        poly(p, color) {
            const top = Math.min(...p.map(a => a[1])), bottom = Math.max(...p.map(a => a[1]));
            for (let y = top; y < bottom; y++) {
                const cuts = [], scan = y + .5;
                p.forEach((a, i) => {
                    const b = p[(i + 1) % p.length];
                    if ((a[1] <= scan && b[1] > scan) || (b[1] <= scan && a[1] > scan))
                        cuts.push(a[0] + (scan - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
                });
                cuts.sort((a, b) => a - b);
                for (let i = 0; i < cuts.length; i += 2) {
                    const x = Math.ceil(cuts[i] - .5);
                    this.rect(x, y, Math.ceil(cuts[i + 1] - .5) - x, 1, color);
                }
            }
        }
        oval(x, y, rx, ry, color) {
            for (let j = -ry; j <= ry; j++) {
                const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))));
                this.rect(x - half, y + j, 2 * half + 1, 1, color);
            }
        }
        outlined(x, y, w, h, body) {
            this.rect(x, y, w, h, ink);
            this.rect(x + 1, y + 1, w - 2, h - 2, body);
        }
        brace(x, y, ex, ey) {
            this.line(x, y, ex, ey, ink, 4);
            this.line(x + 1, y + 1, ex + 1, ey + 1, timber, 2);
            this.line(x + 1, y, ex + 1, ey, copper);
        }
    }
    function bake(key, w, h, paint) {
        let image = cache.get(key);
        if (!image) {
            const plate = new Plate(w, h);
            paint(plate);
            image = plate.image;
            cache.set(key, image);
        }
        return image;
    }
    function gate(n, finish, open) {
        const district = Math.abs(Math.trunc(n)) % 3;
        return bake('gate' + district + finish + open, 48, 65, p => {
            const cloth = [red, '#e0a969', '#a99cdb'][district];
            p.oval(23, 63, 10, 1, ink);
            p.outlined(19, 58, 9, 6, iron);
            p.outlined(21, 7, 5, 52, brass);
            p.rect(22, 9, 1, 49, gold);
            for (let y = 26; y <= 54; y += 9) {
                p.rect(21, y, 5, 2, plum);
                p.rect(22, y, 3, 1, copper);
            }
            p.poly([[17, 5], [21, 2], [23, 0], [26, 4], [30, 5], [25, 8], [23, 11], [20, 7]], ink);
            p.poly([[19, 5], [23, 2], [27, 5], [23, 8]], open ? mint : gold);
            p.rect(22, 3, 2, 2, bright);
            const flag = [[24, 9], [32, 7], [39, 8], [47, 6], [46, 24], [38, 26], [32, 24], [25, 26]];
            p.poly(flag, ink);
            for (let x = 26; x <= 44; x++) {
                const top = x < 31 ? 10 : x < 36 ? 9 : x < 40 ? 10 : 9;
                const bottom = top + 13;
                p.rect(x, top, 1, 13, finish ? '#dfdbbc' : cloth);
                if (finish)
                    for (let y = top; y < bottom; y++) {
                        if ((Math.floor((x - 26) / 4) + Math.floor((y - top) / 4)) % 2 === 0)
                            p.rect(x, y, 1, 1, plum);
                    }
                p.rect(x, bottom, 1, 1, finish ? steel : copper);
            }
            if (!finish) {
                p.poly([[28, 12], [36, 12], [36, 10], [43, 15], [36, 21], [36, 18], [28, 18]], ink);
                p.poly([[29, 13], [37, 13], [37, 12], [41, 15], [37, 18], [37, 17], [29, 17]], snow);
            }
            p.outlined(14, 32, 15, 11, plum);
            p.rect(16, 34, 10, 5, finish && !open ? '#995b62' : '#407d77');
            if (open || !finish) {
                p.line(18, 36, 20, 38, mint);
                p.line(20, 38, 24, 34, mint);
            }
            else {
                p.rect(19, 34, 4, 1, gold);
                p.rect(18, 35, 1, 2, gold);
                p.rect(23, 35, 1, 2, gold);
                p.rect(18, 37, 6, 3, brass);
            }
            p.rect(18, 58, 10, 1, snow);
            p.rect(20, 62, 6, 1, steel);
        });
    }
    RaceArt.gate = gate;
    function pad(kind, active, t) {
        const phase = Math.floor(Math.max(0, t) * 7) % 4;
        return bake('pad' + kind + active + phase, 38, 12, p => {
            if (kind === 'boost') {
                p.poly([[0, 8], [5, 3], [32, 3], [38, 7], [36, 11], [3, 12]], ink);
                p.poly([[2, 8], [6, 4], [31, 4], [36, 7], [32, 9], [5, 10]], active ? brass : timber);
                for (let k = 0; k < 4; k++) {
                    const x = 6 + k * 7;
                    p.poly([[x, 5], [x + 3, 5], [x + 6, 7], [x + 3, 9], [x, 9], [x + 3, 7]], k === phase ? bright : gold);
                }
                p.rect(6, 10, 25, 1, iron);
                for (let x = 8; x <= 29; x += 7)
                    p.rect(x, 10, 2, 1, copper);
            }
            else {
                const top = active ? 1 + phase % 2 : 3;
                p.outlined(4, 9, 30, 3, steel);
                for (const x of [9, 21]) {
                    p.line(x, top + 3, x + 6, 7, ink, 2);
                    p.line(x + 6, 7, x + 1, 9, ink, 2);
                    p.line(x, top + 3, x + 6, 7, copper);
                    p.line(x + 6, 7, x + 1, 9, gold);
                }
                p.poly([[2, top + 2], [5, top], [32, top], [36, top + 2], [33, top + 4], [4, top + 4]], ink);
                p.rect(5, top + 1, 27, 2, active ? mint : '#69c5af');
                p.rect(8, top, 21, 1, bright);
                for (const x of [8, 17, 26])
                    p.rect(x, top + 2, 3, 1, '#388d89');
            }
        });
    }
    RaceArt.pad = pad;
    function crane(p) {
        // The return legs and the diagonal truss enclose open night sky.
        p.brace(25, 67, 20, 131);
        p.brace(54, 67, 64, 130);
        p.brace(27, 77, 58, 121);
        p.brace(54, 78, 24, 121);
        p.brace(25, 96, 58, 96);
        p.outlined(15, 128, 18, 6, iron);
        p.outlined(56, 127, 17, 7, iron);
        p.rect(17, 127, 13, 2, snow);
        p.rect(58, 126, 11, 2, ice);
        p.poly([[9, 56], [32, 48], [53, 49], [66, 64], [62, 72], [10, 73]], ink);
        p.poly([[13, 56], [33, 51], [52, 51], [61, 61], [13, 65]], '#797380');
        p.outlined(14, 57, 36, 12, iron);
        for (let x = 16; x < 46; x += 6) {
            p.rect(x, 60, 4, 4, '#6c959c');
            p.rect(x, 60, 2, 2, ice);
        }
        p.rect(13, 68, 47, 2, brass);
        p.rect(13, 71, 48, 1, steel);
        p.brace(43, 56, 77, 11);
        p.brace(43, 55, 112, 29);
        p.brace(75, 11, 115, 28);
        p.line(77, 11, 115, 28, ice);
        p.line(44, 55, 76, 12, snow);
        for (let j = 0; j < 4; j++) {
            const x = 54 + j * 11, y = 51 - j * 4;
            p.line(x, y, x + 3, y - 9, iron, 2);
            p.line(x + 3, y - 9, x + 10, y - 4, steel);
        }
        p.line(79, 12, 36, 49, iron);
        p.line(77, 13, 30, 48, steel);
        p.oval(114, 30, 5, 5, ink);
        p.oval(114, 30, 3, 3, brass);
        p.rect(113, 29, 2, 2, plum);
        p.line(112, 33, 111, 75, iron);
        p.line(116, 33, 115, 75, steel);
        p.outlined(108, 74, 10, 5, copper);
        p.line(111, 79, 111, 82, brass, 2);
        p.line(112, 83, 116, 81, brass);
        p.line(112, 83, 98, 94, steel);
        p.line(113, 83, 125, 93, steel);
        p.outlined(96, 93, 33, 21, timber);
        p.rect(98, 95, 28, 2, brass);
        p.line(98, 110, 124, 96, copper, 2);
        p.line(99, 98, 124, 110, copper, 2);
        p.rect(100, 94, 3, 18, iron);
        p.rect(121, 94, 3, 18, iron);
        p.rect(98, 92, 27, 2, snow);
        for (const x of [27, 50]) {
            p.rect(x, 74, 2, 3, gold);
            p.rect(x, 97, 2, 2, brass);
        }
        p.rect(73, 10, 7, 2, mint);
    }
    function gear(p, x, y, r) {
        for (let k = 0; k < 10; k++) {
            const a = k * Math.PI / 5, xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r;
            p.rect(xx - 2, yy - 2, 5, 5, ink);
            p.rect(xx - 1, yy - 1, 3, 3, brass);
        }
        p.oval(x, y, r, r, ink);
        p.oval(x, y, r - 2, r - 2, copper);
        p.oval(x, y, r - 4, r - 4, plum);
        for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            p.line(x, y, x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), brass, 2);
        }
        p.oval(x, y, 3, 3, iron);
        p.rect(x - 1, y - 1, 2, 2, gold);
    }
    function forge(p) {
        p.poly([[14, 133], [16, 69], [39, 62], [82, 65], [98, 76], [105, 133]], ink);
        p.poly([[17, 130], [18, 71], [37, 66], [78, 68], [81, 130]], '#815762');
        p.poly([[80, 69], [95, 78], [101, 131], [82, 131]], shadow);
        for (let y = 74; y < 130; y += 7) {
            p.rect(19, y, 59, 1, '#694d58');
            for (let x = 21 + (y % 2) * 6; x < 76; x += 12)
                p.rect(x, y + 1, 1, 5, '#a16d68');
        }
        // Tapered, banded brick stack with an ember-lit lip.
        p.poly([[56, 68], [61, 14], [82, 14], [89, 68]], ink);
        p.poly([[60, 65], [64, 16], [77, 16], [80, 65]], brick);
        p.poly([[77, 16], [81, 16], [85, 65], [80, 65]], '#704e59');
        for (let y = 20; y < 64; y += 5) {
            p.rect(63, y, 16, 1, '#774e55');
            p.rect(64 + (y % 3) * 4, y + 1, 1, 3, copper);
        }
        for (const y of [20, 41, 60]) {
            p.rect(60 - (y > 40 ? 2 : 0), y, 25 + (y > 40 ? 2 : 0), 3, iron);
            p.rect(62, y, 19, 1, steel);
        }
        p.outlined(58, 10, 27, 8, '#7d5f65');
        p.rect(60, 11, 23, 2, brass);
        p.rect(62, 10, 18, 1, gold);
        p.poly([[12, 68], [35, 56], [80, 61], [98, 74], [97, 79], [15, 75]], ink);
        p.poly([[14, 68], [36, 58], [80, 63], [92, 72], [72, 70], [50, 66], [32, 69], [18, 71]], ice);
        p.poly([[15, 67], [36, 57], [80, 62], [88, 68], [64, 65], [47, 63], [33, 66]], snow);
        p.outlined(21, 87, 20, 33, plum);
        p.outlined(24, 90, 14, 23, copper);
        p.rect(25, 92, 11, 15, gold);
        p.rect(28, 91, 2, 21, timber);
        p.rect(24, 101, 13, 2, timber);
        p.outlined(58, 107, 19, 25, iron);
        p.rect(63, 112, 10, 13, '#4f6873');
        gear(p, 57, 88, 14);
        gear(p, 77, 102, 9);
        p.oval(89, 89, 4, 4, ink);
        p.oval(89, 89, 2, 2, mint);
        p.outlined(9, 129, 97, 6, iron);
        p.rect(12, 128, 85, 2, snow);
    }
    function observatory(p) {
        p.poly([[18, 134], [30, 108], [85, 102], [112, 132], [110, 136], [16, 136]], ink);
        p.poly([[20, 131], [31, 111], [83, 106], [106, 130], [94, 129], [81, 124], [65, 130], [53, 122], [38, 128]], steel);
        p.poly([[23, 122], [33, 108], [84, 103], [98, 119], [83, 117], [75, 121], [64, 117], [56, 123], [47, 118], [37, 123]], snow);
        p.poly([[32, 107], [35, 73], [78, 65], [92, 75], [94, 107], [65, 115]], ink);
        p.poly([[36, 105], [38, 76], [71, 73], [70, 110]], '#76738a');
        p.poly([[73, 72], [88, 76], [90, 104], [73, 110]], '#4f516b');
        for (const x of [41, 53, 65, 78]) {
            const y = x === 78 ? 81 : 79;
            p.outlined(x, y, 7, 15, plum);
            p.rect(x + 1, y + 1, 5, 10, '#75c5be');
            p.rect(x + 1, y + 2, 2, 6, bright);
            p.rect(x, y + 8, 7, 1, steel);
        }
        p.outlined(48, 97, 11, 11, iron);
        p.rect(51, 98, 5, 2, brass);
        p.poly([[26, 71], [29, 57], [36, 45], [47, 36], [61, 32], [73, 34], [84, 42], [91, 53], [96, 68], [88, 76], [63, 80], [38, 78]], ink);
        p.poly([[29, 68], [32, 57], [39, 46], [49, 38], [61, 35], [72, 37], [83, 45], [89, 56], [92, 68], [79, 72], [57, 73], [38, 72]], '#518d98');
        p.poly([[32, 62], [38, 48], [50, 39], [60, 37], [51, 49], [45, 65]], '#7ec9bd');
        p.poly([[58, 69], [62, 51], [66, 37], [73, 40], [73, 53], [75, 69]], '#76bab5');
        p.poly([[81, 68], [79, 48], [86, 52], [89, 59], [91, 66]], '#6d9caa');
        for (const rib of [[[59, 36], [48, 49], [42, 70]], [[66, 36], [61, 52], [59, 72]], [[72, 38], [76, 53], [78, 70]]]) {
            for (let i = 1; i < rib.length; i++) {
                const a = rib[i - 1], b = rib[i];
                p.line(a[0], a[1], b[0], b[1], iron, 2);
                p.line(a[0], a[1], b[0], b[1], ice);
            }
        }
        p.line(30, 60, 89, 57, iron, 2);
        p.poly([[27, 69], [57, 73], [92, 68], [94, 71], [76, 75], [55, 76], [29, 73]], brass);
        p.rect(60, 28, 8, 7, iron);
        p.rect(62, 19, 3, 14, copper);
        p.line(63, 23, 80, 18, brass);
        p.poly([[78, 17], [89, 12], [86, 19], [91, 21], [79, 21]], mint);
        p.rect(62, 16, 2, 3, gold);
        // Slender instrument tube and brass collar project against the night sky.
        p.line(79, 48, 100, 29, ink, 7);
        p.line(80, 48, 102, 30, iron, 4);
        p.line(81, 46, 101, 28, ice, 2);
        p.line(98, 28, 105, 34, brass, 3);
        p.line(101, 25, 108, 32, ink, 3);
        p.line(102, 26, 107, 31, mint, 2);
    }
    function landmark(n) {
        const district = Math.abs(Math.trunc(n)) % 3;
        return bake('landmark' + district, 136, 136, [crane, forge, observatory][district]);
    }
    RaceArt.landmark = landmark;
    function enemy(kind, t, facing) {
        const phase = Math.floor(Math.max(0, t) * (kind === 'snowball' ? 12 : 8)) % 6, flipped = facing < 0;
        return bake('enemy' + kind + phase + flipped, 26, 23, p => {
            if (flipped) {
                p.c.translate(26, 0);
                p.c.scale(-1, 1);
            }
            const step = [-2, 0, 2, 2, 0, -2][phase], bob = phase === 0 || phase === 3 ? 0 : 1;
            if (kind === 'goose') {
                for (const [hip, dx] of [[10, step], [14, -step]]) {
                    p.line(hip, 16, hip + dx, 20, ink, 2);
                    p.line(hip + dx, 20, hip + dx + 3, 20, brass, 2);
                    p.rect(hip + dx, 21, 5, 1, ink);
                }
                p.poly([[0, 9 + bob], [6, 11 + bob], [13, 10 + bob], [16, 8 + bob], [16, 3 + bob], [19, 0 + bob], [23, 2 + bob], [22, 9 + bob], [19, 11 + bob], [18, 16 + bob], [13, 19 + bob], [6, 18 + bob], [3, 15 + bob]], ink);
                p.poly([[2, 11 + bob], [7, 13 + bob], [13, 11 + bob], [17, 9 + bob], [18, 4 + bob], [19, 2 + bob], [22, 3 + bob], [21, 8 + bob], [18, 11 + bob], [17, 15 + bob], [12, 17 + bob], [7, 17 + bob], [4, 14 + bob]], snow);
                p.poly([[4, 12 + bob], [9, 11 + bob], [14, 12 + bob], [12, 14 + bob], [7, 16 + bob]], ice);
                p.line(6, 12 + bob, 10, 13 + bob, bright);
                p.rect(19, 4 + bob, 3, 1, ink);
                p.rect(21, 5 + bob, 1, 1, red);
                p.poly([[22, 5 + bob], [25, 6 + bob], [26, 8 + bob], [21, 8 + bob]], brass);
                p.line(16, 9 + bob, 20, 10 + bob, red, 2);
                p.line(15, 10 + bob, 13, 13 + bob, red, 2);
            }
            else if (kind === 'toy') {
                p.oval(8 - step, 19, 4, 3, ink);
                p.oval(17 + step, 19, 4, 3, ink);
                p.rect(7 - step, 18, 2, 2, copper);
                p.rect(16 + step, 18, 2, 2, brass);
                p.line(2, 8 + bob, 8, 12 + bob, brass, 2);
                p.oval(3, 6 + bob, 2, 2, brass);
                p.oval(2, 10 + bob, 2, 2, copper);
                p.rect(3, 6 + bob, 1, 1, ink);
                p.rect(2, 10 + bob, 1, 1, ink);
                p.outlined(7, 9 + bob, 13, 8, '#a85055');
                p.rect(8, 10 + bob, 4, 4, red);
                p.rect(14, 11 + bob, 2, 2, gold);
                p.rect(10, 16 + bob, 9, 2, iron);
                p.outlined(10, 3 + bob, 11, 7, '#697d89');
                p.rect(12, 5 + bob, 8, 3, gold);
                p.line(15, 5 + bob, 18, 6 + bob, ink);
                p.rect(18, 6 + bob, 1, 1, '#ff9b72');
                p.rect(9, 3 + bob, 15, 2, ink);
                p.rect(11, 1 + bob, 8, 2, plum);
                p.rect(12, 1 + bob, 5, 1, red);
                p.line(18, 11 + bob, 22, 12 + step + bob, ink, 2);
                p.rect(21, 11 + step + bob, 3, 3, brass);
            }
            else {
                p.oval(13, 12, 10, 10, ink);
                p.oval(13, 12, 9, 9, ice);
                p.oval(12, 10, 7, 7, snow);
                p.poly([[5, 10], [7, 5], [12, 3], [16, 4], [12, 6], [10, 9]], bright);
                // The spiral and embedded flakes rotate while the upper-left light stays fixed.
                for (let i = 0; i < 5; i++) {
                    const a = phase * Math.PI / 3 + i * 1.25, r = i < 2 ? 4 : 7;
                    const x = 13 + Math.cos(a) * r, y = 12 + Math.sin(a) * r;
                    p.rect(x, y, i % 2 ? 2 : 3, 1, i % 2 ? steel : '#80a6b3');
                    p.rect(x + 1, y + 1, 1, 1, ice);
                }
                p.rect(2, 13, 2, 1, snow);
                p.rect(1, 18, 2, 1, ice);
                p.rect(3, 20, 2, 1, bright);
            }
        });
    }
    RaceArt.enemy = enemy;
    function block(kind, spent) {
        return bake('block' + kind + spent, 22, 22, p => {
            p.outlined(0, 0, 22, 22, spent ? shadow : kind === 'ice' ? '#52899d' : timber);
            if (kind === 'ice') {
                p.poly([[1, 1], [20, 1], [20, 5], [14, 4], [10, 6], [6, 4], [1, 5]], spent ? steel : snow);
                p.poly([[2, 14], [12, 4], [17, 4], [3, 19]], spent ? '#586775' : '#91cbd1');
                p.poly([[11, 19], [19, 11], [20, 14], [16, 19]], spent ? iron : '#76b1c2');
                p.line(2, 19, 18, 19, spent ? iron : steel);
                p.line(10, 6, 12, 9, iron);
                p.line(12, 9, 10, 12, iron);
                p.line(12, 9, 15, 9, iron);
                return;
            }
            p.outlined(3, 3, 16, 16, spent ? shadow : kind === 'crate' ? copper : brass);
            if (kind === 'crate') {
                for (const x of [7, 12, 16])
                    p.rect(x, 4, 1, 14, spent ? plum : timber);
                p.line(4, 15, 15, 4, plum, 3);
                p.line(4, 15, 16, 3, spent ? timber : brass, 2);
                p.line(4, 4, 15, 15, spent ? iron : timber, 3);
                p.line(5, 4, 16, 15, spent ? timber : brass);
            }
            else if (!spent) {
                p.rect(4, 4, 13, 13, '#dba45f');
                p.outlined(5, 6, 12, 10, plum);
                p.rect(6, 7, 10, 8, snow);
                p.line(6, 7, 11, 11, copper);
                p.line(11, 11, 15, 7, copper);
                p.rect(10, 10, 3, 3, red);
                p.rect(11, 10, 1, 1, gold);
            }
            else {
                p.rect(6, 9, 9, 4, plum);
                p.rect(7, 12, 7, 1, steel);
            }
            for (const [x, y] of [[2, 2], [18, 2], [2, 18], [18, 18]]) {
                p.rect(x, y, 2, 2, plum);
                p.rect(x, y, 1, 1, spent ? steel : gold);
            }
            p.rect(2, 1, 17, 1, spent ? steel : kind === 'crate' ? snow : gold);
            p.rect(2, 20, 17, 1, plum);
        });
    }
    RaceArt.block = block;
})(RaceArt || (RaceArt = {}));
var Race;
(function (Race) {
    const key = 'midnight-post-raceboards-v2';
    const slot = (n, hard) => n + (hard ? 3 : 0);
    const validTime = (v) => Number.isInteger(v) && Number(v) > 0 && Number(v) <= 604800000;
    function clock(ms) {
        const ticks = Math.floor(Math.max(0, ms) / 10);
        return Math.floor(ticks / 6000) + ':' + String(Math.floor(ticks / 100) % 60).padStart(2, '0') + '.' + String(ticks % 100).padStart(2, '0');
    }
    Race.clock = clock;
    function delta(ms) { return (ms < 0 ? '−' : '+') + (Math.abs(ms) / 1000).toFixed(2); }
    Race.delta = delta;
    function encode(points) { let raw = ''; for (const p of points)
        raw += String.fromCharCode(p >>> 16, (p >>> 8) & 255, p & 255); return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    Race.encode = encode;
    function decode(str) {
        if (!str || str.length > 7200 || str.length % 4 !== 0 || !/^[A-Za-z0-9_-]+$/.test(str))
            return [];
        try {
            const raw = atob(str.replace(/-/g, '+').replace(/_/g, '/')), out = [];
            for (let i = 0; i < raw.length; i += 3) {
                const p = (raw.charCodeAt(i) << 16) | (raw.charCodeAt(i + 1) << 8) | raw.charCodeAt(i + 2);
                if ((p >>> 8) > 4050)
                    return [];
                out.push(p);
            }
            return out;
        }
        catch {
            return [];
        }
    }
    Race.decode = decode;
    function valid(v) {
        if (!v || typeof v !== 'object')
            return false;
        const e = v;
        return validTime(e.ms) && Array.isArray(e.splits) && e.splits.length === 5 && e.splits.every(s => validTime(s) && s <= e.ms) && Number.isInteger(e.falls) && e.falls >= 0 && Number.isInteger(e.knocks) && e.knocks >= 0 && typeof e.ghost === 'string' && e.ghost.length <= 7200;
    }
    // Reference ghosts recorded by completing each course with ordinary movement and throws.
    Race.staff = [
        { "ms": 11100, "splits": [917, 3333, 5633, 8417, 10517], "knocks": 0, "falls": 0, "ghost": "AEgwAFcwAHswAJ8wANYwAQswAUMwAXswAbA9AehDAh09AlVNAoRPAqhIAtxIAxFBA0kwA4EwA7YwA-4wBCQwBFw-BIhDBKw8BNE_BPVGBRpDBUI9BXY9Ba5MBeNPBhtHBlMzBogxBsAxBvY_ByRDB0k9B21OB5JPB7ZEB9tDCAFOCCRMCE5HCINHCLtUCPNZCShUCWBdCZVuCc10CgVvCi1eClNGCoFGCrlGCvBCCyYzC14wC5MwC8sw" },
        { "ms": 13317, "splits": [1450, 3667, 5967, 9167, 12767], "knocks": 0, "falls": 0, "ghost": "AEgwAFcwAHswAJ4wAMQwAOcwAQ0wATJFAVhIAXZYAYRjAadhAdxVAhFmAklnAn5cArZbAu5YAyNLA1s8A5E8A8lGBAFLBDVPBF9HBINNBKhUBM5PBPlPBTFeBWZhBZ5ZBdZSBgtWBkNkBnljBq9WBtc-Bvs5ByBJB0RJB2lGB49GB7JOB9hWB_xYCCFnCEZmCGpcCJxcCNJbCQpUCUFYCXdsCa91CeRyChxkCk9KCnRCCplCCr1BCuJPCwhSCytPC1FcC3RiC5pcC8JYC_dXDC9RDGRQDJxQDNRhDQpu" },
        { "ms": 16492, "splits": [1100, 4167, 6833, 10183, 15583], "knocks": 0, "falls": 0, "ghost": "AEgxAFcxAHsxAJ4xAMQxAOcxAQ0xATIxAVYxAXsxAZ83AcRKAepRAg1NAjNDAldSAnxeAqFcAsVQAuo3Aw4_AzRFA1lAA31PA6JSA8lQBABdBDhtBG5xBKZqBNtYBRNIBUtLBXhfBZ1pBcFoBeZbBgxUBjBPBlVBBnlQBp5fBsNiBudaBw5NB0FNB3lIB7E4B-Y9CB5QCFRWCIxWCMRjCPBoCRViCTlQCV46CYRPCahVCc1QCfJICihICmBDCpU0Cs0_CwJECzpCC3JKC6hbC9diC_pdDCBNDEU5DGk5DI5DDLJUDNdaDP1VDSBEDUZBDWlBDY9BDbRADdg5Df00DiFFDkZSDmxUDpBLDrU_Dtk2Dv41" },
        { "ms": 11925, "splits": [917, 3633, 6617, 9233, 11350], "knocks": 0, "falls": 0, "ghost": "AEgwAFcwAHswAJ8wANYwAQswAUMwAXswAbA0AehIAh1RAlVPAoRBAqgzAs1JAvFTAxZSAzxNA19NA4VMA6lJA85YA_NnBBdqBDxiBGBPBIY3BKtMBM9VBPRTBRhHBT89BXVTBapeBeJdBhdRBk85BocxBr0xBvI_BxhLBz1KB2JSB4ZaB6tXB89JB_VBCBpOCD5MCGZHCJpGCNJXCQpYCUBTCXdlCa1xCeVzChhpCjxVCmNGCpZGCs5GCwY9CzwwC3QwC6lAC-FO" },
        { "ms": 13592, "splits": [1450, 3700, 6300, 9433, 13050], "knocks": 0, "falls": 0, "ghost": "AEgwAFcwAHswAJ4wAMQwAOcwAQ0wATJFAVhIAXZYAYRjAadhAdxVAhFmAklnAn5cArZiAu5tAyNrA1tdA5FaA8lpBAFpBDVdBF9FBIMzBIhTBKFiBMViBOpWBRNPBUtfBYNhBbhXBfBSBiZhBl5kBpZcBsNJBug8BwxQBzFZB1dXB3pKB6BGB8NWB-lWCA5kCDJoCFdgCH5cCLZcCO5XCSNUCVtmCZBzCch1CgBrCjVWCmE1CoU8CqpZCs9iCvNeCxlPCzxUC2JhC4dfC6tYC9tYDBFWDElQDIBQDLZYDO5rDSNx" },
        { "ms": 17175, "splits": [1100, 4167, 6833, 10867, 16267], "knocks": 0, "falls": 0, "ghost": "AEgxAFcxAHsxAJ4xAMQxAOcxAQ0xATIxAVYxAXs3AZ9DAcRBAeo4Ag1OAjNZAldYAnxMAqFGAsVQAupYAw5UAzREA1lKA31PA6JSA8lQBABdBDhtBG5xBKZqBNtYBRNIBUtIBXhCBZ0wBcEwBeYwBgw7BjA1BlVFBnldBp5rBsNtBudkBwxPBwxaBxNnBy9nB11bB5VDB8s1CANBCDpRCGVWCIpWCK5WCNRmCPlnCR1eCUJICWZBCYtSCbFVCdRMCf1ICjNICmtBCqIyCtgyCxBHC0VSC31SC7VGC95WDANkDCdlDExbDHJMDJVMDLtLDN5eDQRrDSlsDU1kDXJhDZZVDbtbDeFjDgVgDipRDk43DnM1DphIDrxUDuJWDwVM" }
    ];
    function read() {
        let data;
        try {
            data = JSON.parse(localStorage.getItem(key) || '[]');
        }
        catch { }
        return Array.from({ length: 6 }, (_, i) => { const row = Array.isArray(data) ? data[i] : null; return Array.isArray(row) ? row.filter(valid).sort((a, b) => a.ms - b.ms).slice(0, 5) : []; });
    }
    function board(n, hard) { return read()[slot(n, hard)]; }
    Race.board = board;
    function record(run) {
        const entry = { ms: Math.round(run.elapsed * 1000), splits: run.splits.slice(), knocks: run.hits, falls: run.falls, ghost: encode(run.path) };
        const data = read(), i = slot(run.level.n, run.hard);
        data[i].push(entry);
        data[i].sort((a, b) => a.ms - b.ms);
        data[i] = data[i].slice(0, 5);
        try {
            localStorage.setItem(key, JSON.stringify(data));
        }
        catch { }
        return entry;
    }
    Race.record = record;
    function link(n, hard, e) {
        const base = location.href.split('#')[0];
        return base + '#race2=' + [n, hard ? 1 : 0, e.ms, e.splits.join('.'), e.ghost].join('~');
    }
    Race.link = link;
    function parse(hash) {
        if (!hash.startsWith('#race2=') || hash.length > 7400)
            return null;
        const parts = hash.slice(7).split('~');
        if (parts.length !== 5 || !/^([012])$/.test(parts[0]) || !/^([01])$/.test(parts[1]))
            return null;
        const e = { ms: Number(parts[2]), splits: parts[3].split('.').map(Number), ghost: parts[4], knocks: 0, falls: 0 };
        if (!valid(e))
            return null;
        const points = decode(e.ghost), expected = Math.min(1800, 1 + Math.floor(e.ms / (1000 * Post.samplePeriod)));
        if (!points.length || Math.abs(points.length - expected) > 1)
            return null;
        return { course: Number(parts[0]), hard: parts[1] === '1', entry: e };
    }
    Race.parse = parse;
})(Race || (Race = {}));
var Post;
(function (Post) {
    const rigs = [[0, .19, .34, .76, .10], [.57, .69, .36, .70, .46]];
    const tileCache = new Map();
    const variants = ['#614756', '#785762', '#886674', '#49394a', '#9a7983'];
    function texture(seed, kind) {
        const key = kind + (seed % 11);
        if (tileCache.has(key))
            return tileCache.get(key);
        const a = Ink.canvas(40, kind === 'side' ? 50 : 64), c = a.getContext('2d'), r = Ink.random(seed % 11 + 203);
        if (kind === 'side') {
            c.fillStyle = '#3e344b';
            c.fillRect(0, 0, 40, 50);
            let row = 0;
            for (let y = 2; y < 50; y += 8) {
                for (let x = -(row % 2) * 7; x < 40;) {
                    const wide = 9 + Math.floor(r() * 8);
                    const col = variants[Math.floor(r() * variants.length)];
                    Ink.poly(c, [[x + 1, y + 1], [x + wide - 3, y], [x + wide - 1, y + 2], [x + wide - 2, y + 6], [x + 2, y + 7], [x, y + 4]], col);
                    c.fillStyle = '#a08390';
                    c.fillRect(x + 3, y + 1, Math.max(1, wide - 8), 1);
                    x += wide;
                }
                row++;
            }
            c.fillStyle = '#354254';
            c.fillRect(0, 0, 40, 5);
            for (let x = 0; x < 40; x += 2) {
                const n = 1 + Math.floor(r() * 5);
                c.fillStyle = '#73a2ae';
                c.fillRect(x, 1, 2, n + 2);
                c.fillStyle = '#c0ddda';
                c.fillRect(x, 0, 2, n);
            }
            c.fillStyle = '#d4e7d8';
            c.fillRect(0, 0, 40, 2);
        }
        else if (kind === 'wood') {
            c.fillStyle = '#826d76';
            c.fillRect(0, 0, 40, 64);
            for (let x = 0; x < 40; x += 8) {
                c.fillStyle = '#453f53';
                c.fillRect(x, 0, 1, 64);
                c.fillStyle = '#bfa69e';
                c.fillRect(x + 1, 0, 1, 64);
                for (let n = 0; n < 9; n++) {
                    c.fillStyle = r() > .5 ? '#625769' : '#a78a8e';
                    c.fillRect(x + 2 + r() * 4, r() * 61, 1, r() * 7 + 1);
                }
            }
            for (let n = 0; n < 17; n++) {
                const x = r() * 44 - 4, y = r() * 62;
                Ink.poly(c, [[x, y], [x + 7, y - 2], [x + 13, y], [x + 9, y + 3], [x + 2, y + 4]], r() > .5 ? '#b4cbd1' : '#d4ddd5');
            }
            c.fillStyle = '#e3e7d7';
            c.fillRect(0, 60, 40, 4);
        }
        else {
            c.fillStyle = '#b6cfd0';
            c.fillRect(0, 0, 40, 64);
            for (let i = 0; i < 54; i++) {
                const x = Math.floor(r() * 40), y = Math.floor(r() * 64), l = 1 + Math.floor(r() * 8);
                c.fillStyle = ['#bdcfd1', '#d1ded5', '#92b4c0', '#e2e6d7', '#a6c1c7'][i % 5];
                c.fillRect(x, y, l, 1);
                if (i % 5 === 0)
                    c.fillRect(x + 2, y - 1, l / 2, 1);
            }
            for (let i = 0; i < 3; i++) {
                let x = r() * 35, y = r() * 60;
                Ink.line(c, x, y, x + 3, y - 2, '#769ba8');
            }
            c.fillStyle = '#e0e5d6';
            c.fillRect(0, 60, 40, 4);
        }
        tileCache.set(key, a);
        return a;
    }
    const stacks = new Map();
    function cargo(type, seed) {
        const key = type + (seed % 3);
        if (stacks.has(key))
            return stacks.get(key);
        const slices = [], height = type === 'barrel' ? 16 : 14;
        for (let y = 0; y < height; y++) {
            const w = type === 'barrel' ? 16 : 20, d = 14, a = Ink.canvas(w, d), c = a.getContext('2d');
            if (type === 'barrel') {
                const rad = y === 0 || y === height - 1 ? 5.8 : 7;
                for (let j = 0; j < d; j++)
                    for (let i = 0; i < w; i++)
                        if (((i - 7.5) / rad) ** 2 + ((j - 6.5) / (rad * .88)) ** 2 <= 1) {
                            c.fillStyle = y === height - 1 ? ['#c4c7ba', '#ccd8c9', '#e0e5d3'][(i + j * 3) % 3] : [3, 4, 11, 12].includes(y) ? ['#42495c', '#8995a0'][i % 7 === 0 ? 1 : 0] : ['#503e46', '#85615f', '#aa7970', '#644c54'][(Math.floor(i / 3) + seed) % 4];
                            c.fillRect(i, j, 1, 1);
                        }
            }
            else {
                c.fillStyle = y === height - 1 ? '#d3dcca' : '#483b4c';
                c.fillRect(0, 0, w, d);
                c.fillStyle = y === height - 1 ? '#e7e8d8' : '#886659';
                c.fillRect(1, 1, w - 2, d - 2);
                if (y < height - 1) {
                    for (let i = 2; i < w; i += 4) {
                        c.fillStyle = '#b3876c';
                        c.fillRect(i, 0, 1, d);
                    }
                    c.fillStyle = '#cc9a75';
                    c.fillRect(y + 2, 0, 2, d);
                }
                else {
                    c.fillStyle = '#b7c6c1';
                    c.fillRect(2, 2, 3, 8);
                    c.fillRect(3, 4, 12, 1);
                }
            }
            slices.push({ image: a, offset: y });
        }
        stacks.set(key, slices);
        return slices;
    }
    class Painter {
        constructor(canvas) {
            this.canvas = canvas;
            this.w = 600;
            this.h = 320;
            this.view = 0;
            this.rig = [...rigs[0]];
            this.tracking = 8;
            this.time = 0;
            this.cy = 1;
            this.sy = 0;
            this.cp = 1;
            this.sp = 0;
            this.c = canvas.getContext('2d', { alpha: false });
        }
        size() {
            const r = this.canvas.getBoundingClientRect();
            const portraitHeight = r.width > 0 && r.width < r.height * .94 ? Math.min(620, r.height * 305 / r.width) : 0;
            const h = Math.round(Math.max(portraitHeight, Ink.clamp(r.height * .67, 268, 356))), w = Math.max(150, Math.round(h * r.width / Math.max(1, r.height)));
            if (this.canvas.width !== w || this.canvas.height !== h) {
                this.canvas.width = this.w = w;
                this.canvas.height = this.h = h;
                this.c.imageSmoothingEnabled = false;
            }
        }
        point(x, y, z) {
            const dx = x - this.tracking, depth = dx * this.sy + z * this.cy;
            const d = depth * this.cp - y * this.sp, scale = 335 / Math.max(112, 335 + d * this.rig[4]);
            return { x: this.w * this.rig[2] + (dx * this.cy - z * this.sy) * scale, y: this.h * this.rig[3] - (depth * this.sp + y * this.cp) * scale, s: scale, d };
        }
        poly(vertices, color) { Ink.poly(this.c, vertices.map(v => { const p = this.point(...v); return [p.x, p.y]; }), color); }
        line(a, b, col, sz = 1) { const p = this.point(...a), q = this.point(...b); Ink.line(this.c, p.x, p.y, q.x, q.y, col, sz); }
        face(img, a, b, d, alpha = 1) {
            const p = this.point(...a), q = this.point(...b), r = this.point(...d), c = this.c;
            if (Math.max(p.x, q.x, r.x) < -55 || Math.min(p.x, q.x, r.x) > this.w + 55)
                return;
            const last = this.point(b[0] + d[0] - a[0], b[1] + d[1] - a[1], b[2] + d[2] - a[2]);
            const warped = Math.abs(last.x - q.x - r.x + p.x) + Math.abs(last.y - q.y - r.y + p.y) > 1.25;
            const drawTriangle = (a, b, d, opposite) => {
                c.save();
                c.globalAlpha *= alpha;
                if (warped) {
                    c.beginPath();
                    c.moveTo(a.x, a.y);
                    c.lineTo(b.x, b.y);
                    c.lineTo(d.x, d.y);
                    c.closePath();
                    c.clip();
                }
                c.transform((b.x - a.x) / img.width, (b.y - a.y) / img.width, (d.x - a.x) / img.height, (d.y - a.y) / img.height, a.x, a.y);
                if (opposite) {
                    c.translate(img.width, img.height);
                    c.scale(-1, -1);
                }
                c.drawImage(img, 0, 0);
                c.restore();
            };
            drawTriangle(p, q, r, false);
            if (warped)
                drawTriangle(last, r, q, true);
        }
        halo(x, y, r, color) {
            const key = 'halo' + color;
            let img = tileCache.get(key);
            if (!img) {
                img = Ink.canvas(64, 64);
                const k = img.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
                g.addColorStop(0, color);
                g.addColorStop(1, color.slice(0, 7) + '00');
                k.fillStyle = g;
                k.fillRect(0, 0, 64, 64);
                tileCache.set(key, img);
            }
            this.c.drawImage(img, Math.round(x - r), Math.round(y - r), r * 2, r * 2);
        }
        sprite(img, x, y, z, size = 1, flatten = 1) {
            const p = this.point(x, y, z), w = img.width * p.s * size, h = img.height * p.s * size * flatten;
            this.c.drawImage(img, Math.round(p.x - w / 2), Math.round(p.y - h), Math.round(w), Math.round(h));
        }
        strip(x, end, y, far, near, seed, bridge) {
            this.poly([[x, y, far], [end, y, far], [end, y, near], [x, y, near]], bridge ? '#89757b' : '#c2d7d3');
            this.face(texture(seed, bridge ? 'wood' : 'snow'), [x, y, far], [end + .5, y, far], [x, y, near]);
            if (bridge) {
                this.poly([[x, y, near], [end, y, near], [end, y - 7, near], [x, y - 7, near]], '#5f4c58');
                this.line([x, y - 2, near], [end, y - 2, near], '#bb9b90', 1);
                const px = x + 4;
                this.poly([[px, y - 6, near], [px + 5, y - 6, near], [px + 3, y - 49, near], [px - 1, y - 49, near]], '#4a4151');
                this.line([px + 1, y - 8, near], [px, y - 43, near], '#927a7f', 1);
                this.line([x + 2, y - 31, near], [end - 2, y - 8, near], '#675562', 3);
            }
            else {
                this.poly([[x, y, near], [end, y, near], [end, y - 48, near], [x, y - 48, near]], '#584957');
                this.face(texture(seed, 'side'), [x, y, near], [end + .5, y, near], [x, y - 48, near]);
            }
        }
        terrain(g) {
            const bounds = [g.left, g.right], start = Math.max(bounds[0], Math.floor((this.tracking - 780) / 40) * 40), end = Math.min(bounds[1], this.tracking + 1550);
            for (let x = end; x > start;) {
                const a = Math.max(start, Math.floor((x - .02) / 40) * 40);
                this.strip(a, x, g.level, 74, -25, g.seed + Math.abs(Math.floor(x / 40)), g.kind === 'bridge');
                x = a;
            }
            const x = g.left;
            if (this.sy > .15)
                this.poly([[x, g.level, 74], [x, g.level, -25], [x, g.level - 47, -25], [x, g.level - 47, 74]], g.kind === 'bridge' ? '#5f5666' : '#75606c');
        }
        tree(x, y, z, seed, sz) {
            const p = this.point(x, y, z);
            if (p.x < -50 || p.x > this.w + 50)
                return;
            const top = Ink.clamp((this.rig[1] - .7) / .8, 0, 1);
            this.sprite(WinterTown.pine(seed), x, y, z, sz, 1 - top * .56);
        }
        house(x, base, z, seed, style, lit, stop, scale = 1) {
            const img = WinterTown.house(seed, style, lit), roof = WinterTown.roofProfile(seed, style);
            const l = x - img.width / 2 * scale, h = (img.height - 2) * scale, end = l + img.width * scale;
            const left = l + roof.left * scale, right = l + roof.right * scale, peak = l + roof.peakX * scale;
            const e = base + h - roof.eave * scale, r = base + h - roof.ridge * scale, back = z + 39 * scale;
            const pt = this.point(x, base, z);
            if (pt.x < -160 || pt.x > this.w + 160)
                return;
            const c = this.c;
            if (this.sy > .06 || this.sp > .27) {
                this.poly([[left, base, z], [left, base, back], [left, e, back], [left, e, z]], '#53485d');
                for (let j = 3; j < e - base; j += 6)
                    this.line([left, base + j, z], [left, base + j, back], '#736276');
                for (const depth of [z + 8 * scale, z + 23 * scale]) {
                    const wy = base + 23 * scale, ww = 8 * scale, wh = 13 * scale;
                    this.poly([[left, wy, depth], [left, wy, depth + ww], [left, wy + wh, depth + ww], [left, wy + wh, depth]], '#eab377');
                    this.line([left, wy - 1, depth - 1], [left, wy - 1, depth + ww + 1], '#d6d7c5', 2);
                    this.line([left, wy, depth + ww / 2], [left, wy + wh, depth + ww / 2], '#62495a');
                }
            }
            this.face(img, [l, base + h, z], [end, base + h, z], [l, base - 2 * scale, z]);
            if (this.rig[1] > .22 || this.sy > .06) {
                const alpha = Ink.clamp((this.rig[1] - .19) * 5 + this.sy, 0, 1);
                c.save();
                c.globalAlpha = alpha;
                this.poly([[right, e, z], [right, e, back], [peak, r, back], [peak, r, z]], '#8da6b7');
                this.poly([[left, e, z], [peak, r, z], [peak, r, back], [left, e, back]], '#c9d8d3');
                for (let j = 1; j < 9; j++) {
                    const f = j / 10;
                    this.line([left + (peak - left) * f, e + (r - e) * f, z + 2], [left + (peak - left) * f, e + (r - e) * f, back - 3], j % 3 === 0 ? '#a6bdc2' : '#c2d0cf');
                }
                for (let row = 0; row < 4; row++)
                    for (let j = 0; j < 4; j++) {
                        const f = .12 + row * .22, xx = left + (peak - left) * f, yy = e + (r - e) * f, zz = z + 4 + j * 8 + (row % 2) * 3;
                        this.line([xx, yy + .5, zz], [xx + (peak - left) * .06, yy + (r - e) * .06, zz + 2], row % 2 ? '#94acba' : '#a6bbc5');
                    }
                this.line([peak, r, z], [peak, r, back], '#f0ead7', 2);
                const cx = left + (peak - left) * .63, cz = back - 14, cy = e + (r - e) * .63;
                this.poly([[cx, cy, cz], [cx + 6, cy + 5, cz], [cx + 6, cy + 15, cz], [cx, cy + 15, cz]], '#77555a');
                this.poly([[cx, cy, cz], [cx, cy, cz + 6], [cx, cy + 15, cz + 6], [cx, cy + 15, cz]], '#594858');
                this.poly([[cx - 1, cy + 15, cz - 1], [cx + 7, cy + 15, cz - 1], [cx + 7, cy + 15, cz + 7], [cx - 1, cy + 15, cz + 7]], '#e3d9c4');
                this.poly([[cx + 1, cy + 15.3, cz + 1], [cx + 5, cy + 15.3, cz + 1], [cx + 5, cy + 15.3, cz + 5], [cx + 1, cy + 15.3, cz + 5]], '#504454');
                c.restore();
            }
            if (stop) {
                const q = Post.target(stop), p = this.point(q.x, q.y, q.z), farTop = Ink.clamp((this.rig[1] - .95) * 2, 0, 1);
                if (stop.high && farTop < .8) {
                    c.fillStyle = '#433647';
                    c.fillRect(Math.round(p.x) - 5, Math.round(p.y) - 6, 11, 11);
                    c.fillStyle = lit ? '#ffd794' : '#c08e67';
                    c.fillRect(Math.round(p.x) - 3, Math.round(p.y) - 5, 7, 8);
                    c.fillStyle = '#6c5157';
                    c.fillRect(Math.round(p.x), Math.round(p.y) - 5, 1, 8);
                }
                if (!stop.done) {
                    const k = Math.sin(this.time * 2.9) * 1.6;
                    this.halo(p.x, p.y, 17 * p.s, '#ffbc6142');
                    // A small floating dispatch marker stays visible above the projected roof.
                    const mark = this.point(q.x, q.y + 19 + farTop * 42, q.z - 1);
                    const mx = Math.round(mark.x), my = Math.round(mark.y + k);
                    this.halo(mx, my, 16, '#4ae8d54a');
                    Ink.poly(c, [[mx - 9, my - 6], [mx + 9, my - 6], [mx + 9, my + 4], [mx + 2, my + 4], [mx, my + 7], [mx - 2, my + 4], [mx - 9, my + 4]], '#172f43');
                    c.fillStyle = '#83f3d5';
                    c.fillRect(mx - 6, my - 4, 12, 6);
                    Ink.line(c, mx - 6, my - 4, mx, my, '#387a80');
                    Ink.line(c, mx, my, mx + 5, my - 4, '#387a80');
                }
                else
                    this.halo(p.x, p.y, 23 * p.s, '#ffc66d55');
                if (this.rig[1] < 1.15) {
                    const chimney = this.point(x + img.width * .23, base + img.height * .86, z + 5);
                    for (let i = 0; i < 4; i++) {
                        const f = (this.time * .23 + i * .25) % 1;
                        c.fillStyle = 'rgba(202,190,202,' + ((1 - f) * .23) + ')';
                        c.fillRect(Math.round(chimney.x - f * 10 + Math.sin(f * 6) * 2), Math.round(chimney.y - f * 20), 2 + f * 5, 1 + f * 2);
                    }
                }
            }
        }
        pile(x, y, z, kind, seed) {
            const layers = cargo(kind, seed), w = layers[0].image.width, l = layers[0].image.height;
            for (const s of layers) {
                const h = y + s.offset;
                this.face(s.image, [x - w / 2, h, z - l / 2], [x + w / 2, h, z - l / 2], [x - w / 2, h, z + l / 2]);
            }
        }
        skiff(x, z, seed) {
            const t = this.time, b = -42 + Math.sin(t + seed) * .55;
            const rim = [[x - 29, b + 5, z], [x - 18, b, z - 7], [x + 12, b, z - 7], [x + 28, b + 6, z], [x + 17, b, z + 6], [x - 16, b, z + 7]];
            this.poly(rim, '#b08b81');
            this.poly([[x - 25, b + 4, z], [x - 16, b + 1, z - 5], [x + 12, b + 1, z - 5], [x + 23, b + 4, z], [x + 13, b + 1, z + 4], [x - 14, b + 1, z + 5]], '#4a4658');
            this.poly([[x - 29, b + 5, z], [x - 18, b, z - 7], [x + 12, b, z - 7], [x + 28, b + 6, z], [x + 16, b - 6, z - 4], [x - 17, b - 6, z - 4]], '#6c4857');
            this.line([x - 17, b - 2, z - 7], [x + 13, b - 2, z - 7], '#d7a478');
            for (const xx of [x - 9, x + 5])
                this.line([xx, b + 1, z - 5], [xx, b + 1, z + 4], '#c4a288', 2);
            this.line([x - 12, b + 2, z - 5], [x + 7, b + 2, z + 7], '#dcbc90');
        }
        waterfront(g) {
            const b = g.level;
            for (let x = g.left + 18, i = 0; x < g.right - 8; x += 78, i++) {
                const z = -27;
                this.line([x, b - 4, z], [x + 1, -43, z], '#453b4c', 4);
                this.line([x + 1, b - 5, z], [x + 2, -40, z], '#927475');
                for (const y of [b - 10, b - 19])
                    this.line([x - 1, y, z], [x + 4, y, z], '#b4a499');
                if (i % 3 === 0) {
                    const m = this.point(x + 10, b - 14, z - 1), r = 4 * m.s, c = this.c;
                    c.strokeStyle = '#573d53';
                    c.lineWidth = 3 * m.s;
                    c.beginPath();
                    c.arc(m.x, m.y, r, 0, Math.PI * 2);
                    c.stroke();
                    c.strokeStyle = '#e47f74';
                    c.lineWidth = 2 * m.s;
                    c.stroke();
                    c.fillStyle = '#ffe2b4';
                    c.fillRect(m.x - r - 1, m.y - 1, 2 * m.s, 2 * m.s);
                    c.fillRect(m.x + r - 1, m.y - 1, 2 * m.s, 2 * m.s);
                }
                if (i % 3 === 1 && x + 48 < g.right) {
                    let last = [x, b - 8, z - 1];
                    for (let j = 1; j <= 8; j++) {
                        const u = j / 8, next = [x + u * 48, b - 8 - Math.sin(u * Math.PI) * 8, z - 1];
                        this.line(last, next, '#bc9c83');
                        last = next;
                    }
                }
            }
        }
        coast(run, visibility) {
            if (visibility <= .002)
                return;
            const c = this.c, first = Math.floor((this.tracking - 750) / 90) * 90;
            c.save();
            c.globalAlpha = visibility;
            for (let x = first + 2160; x >= first; x -= 90) {
                const height = -14, edge = (t) => 152 + Math.sin(t * .016 + run.level.n) * 19 + Math.sin(t * .04) * 7;
                const left = edge(x), right = edge(x + 90);
                this.poly([[x, height, left], [x + 90, height, right], [x + 90, height, 750], [x, height, 750]], '#8ba8b1');
                this.poly([[x, height, left], [x + 90, height, right], [x + 90, height - 19, right], [x, height - 19, left]], '#667a8e');
                this.line([x, height, left], [x + 90, height, right], '#c0d2ce', 2);
                const rand = Ink.random(x + 9000);
                for (let k = 0; k < 7; k++) {
                    const xx = x + rand() * 85, z = edge(xx) + 10 + rand() * 120;
                    this.tree(xx, height, z, Math.floor(rand() * 12), .72 + rand() * .68);
                }
            }
            c.restore();
        }
        raceBlock(b) {
            const l = b.x - 11, r = b.x + 11, h = b.y + Math.sin(b.bump / .22 * Math.PI) * 3, near = -7, far = 8, top = h + 22;
            const colors = b.kind === 'ice' ? ['#c8f5ee', '#6aaabf', '#91cfdb'] : b.kind === 'stamp' && !b.spent ? ['#ffe4a3', '#ad765c', '#d8ae72'] : ['#b09079', '#69505a', '#917164'];
            this.poly([[l, h, near], [l, h, far], [l, top, far], [l, top, near]], colors[1]);
            this.poly([[l, top, near], [r, top, near], [r, top, far], [l, top, far]], colors[0]);
            for (const xx of [l + 4, l + 17])
                this.line([xx, top, near], [xx, top, far], colors[2]);
            this.face(RaceArt.block(b.kind, b.spent), [l, top, near], [r, top, near], [l, h, near]);
        }
        ghost(run, time) {
            const u = run.elapsed / Post.samplePeriod, i = Math.floor(u);
            if (i >= run.rival.length)
                return;
            const a = Post.unpackPoint(run.rival[i]), b = Post.unpackPoint(run.rival[Math.min(i + 1, run.rival.length - 1)]), f = Math.abs(a.x - b.x) > 120 ? 0 : u - i;
            const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, p = this.point(x, y + 19, 3);
            const c = this.c, charView = this.rig[1] > 1.1 ? 1 : this.rig[0] > .96 ? 2 : 0;
            c.save();
            c.globalAlpha = .45;
            this.sprite(WinterCast.jesper(time, Math.abs(b.y - a.y) > 3 ? 'jump' : 'run', b.x < a.x ? -1 : 1, charView), x, y, 3, .99, charView === 1 ? .73 : 1);
            c.restore();
            this.halo(p.x, p.y, 11, '#76e7f052');
        }
        perch(s, base) {
            if (s.kind === 'crate') {
                this.pile(s.left + 8, base, 0, 'box', s.seed);
                this.pile(s.right - 8, base, 0, 'box', s.seed + 1);
            }
            const far = 11, near = -4, l = s.left, r = s.right, h = s.level;
            for (const x of [l + 2, r - 4]) {
                this.line([x, base, near + 2], [x, h, near + 2], '#4a3a4a', 3);
                this.line([x + 1, base + 2, near + 2], [x + 1, h, near + 2], '#9b756a');
            }
            this.line([l + 2, base + 1, near + 2], [r - 3, h - 3, near + 2], '#765c5f', 2);
            this.poly([[l, h, far], [r, h, far], [r, h, near], [l, h, near]], '#d7e4d8');
            this.poly([[l, h, near], [r, h, near], [r, h - 5, near], [l, h - 5, near]], s.kind === 'roof' ? '#7d5163' : '#8b6c67');
            this.line([l, h, near], [r, h, near], '#f0ead9', 2);
        }
        sign(x, base, z, name) {
            const a = this.point(x, base, z), c = this.c;
            const tall = (1 - this.sp * .46) * a.s;
            const w = name.length * 4 + 13, h = 14;
            const X = Math.round(a.x), Y = Math.round(a.y - 27 * tall);
            c.fillStyle = '#463746';
            c.fillRect(X - 1, Y + 4, 4, Math.round(25 * tall));
            c.fillStyle = '#987771';
            c.fillRect(X, Y + 5, 1, Math.round(21 * tall));
            c.fillStyle = '#372e43';
            c.fillRect(X - w / 2 - 1, Y - 1, w + 2, h + 2);
            c.fillStyle = '#72515b';
            c.fillRect(X - w / 2, Y, w, h);
            c.fillStyle = '#d8dad0';
            c.fillRect(X - w / 2, Y, w, 2);
            c.save();
            c.translate(Math.round(X - w / 2 + 3), Y + 5);
            c.scale(.7, .85);
            Ink.print(c, name, 0, 0, '#ffdf9e');
            c.restore();
        }
        draw(run, dt, time) {
            this.size();
            this.time = time;
            const c = this.c, w = this.w, h = this.h;
            const targetRig = rigs[this.view];
            for (let i = 0; i < 5; i++)
                this.rig[i] += (targetRig[i] - this.rig[i]) * (1 - Math.exp(-dt * 4.4));
            const lookAhead = Ink.clamp(run.speed * .20, -33, 59) * (1 - this.rig[0] * .47);
            this.tracking += (run.x + lookAhead - this.tracking) * (1 - Math.exp(-dt * 8.5));
            this.cy = Math.cos(this.rig[0]);
            this.sy = Math.sin(this.rig[0]);
            this.cp = Math.cos(this.rig[1]);
            this.sp = Math.sin(this.rig[1]);
            c.imageSmoothingEnabled = false;
            WinterSky.draw(c, w, h, this.tracking, time, Ink.clamp((this.rig[1] - .18) / 1.3, 0, 1));
            const overhead = Ink.clamp((this.rig[1] - .46) / .8, 0, 1);
            const seaBlend = Ink.clamp((this.rig[1] - .2) / .45 + this.sy * .35, 0, 1);
            if (seaBlend > 0) {
                const horizon = Math.max(0, Math.floor(this.h * this.rig[3] - 335 * Math.tan(this.rig[1]) / Math.max(.1, this.rig[4])));
                const g = c.createLinearGradient(0, horizon, 0, Math.max(horizon + 1, h));
                g.addColorStop(0, '#48667f');
                g.addColorStop(.52, '#385d77');
                g.addColorStop(1, '#304e66');
                c.save();
                c.globalAlpha = seaBlend;
                c.fillStyle = g;
                c.fillRect(0, horizon, w, h - horizon);
                c.restore();
            }
            this.coast(run, Ink.clamp((this.rig[1] - .22) / .45 + this.sy * .36, 0, 1));
            // Reflected ice floes shift through actual world coordinates in every camera rig.
            for (let i = -12; i < 44; i++) {
                const X = Math.floor(this.tracking / 37) * 37 + i * 37;
                for (const Z of [-108, 113, 185]) {
                    const p = this.point(X + Math.sin(X) * 21, -43, Z + Math.sin(X * 3.4 + Z) * 27);
                    if (p.x < 0 || p.x > w || p.y < 0 || p.y > h)
                        continue;
                    c.fillStyle = overhead > .5 ? '#53788c' : '#7890a5';
                    c.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.s * 8), 1);
                }
            }
            const L = run.level;
            const nearGround = L.ground.filter(g => g.right >= this.tracking - 750 && g.left <= this.tracking + 1500);
            for (const g of [...nearGround].reverse())
                this.terrain(g);
            for (const g of nearGround)
                if (g.kind === 'quay')
                    this.waterfront(g);
            const queue = [];
            const add = (x, z, fn) => { if (x < this.tracking - 760 || x > this.tracking + 1500)
                return; const screen = this.point(x, 0, z); if (screen.x < -180 || screen.x > w + 180)
                return; queue.push({ d: (x - this.tracking) * this.sy + z * this.cy, fn }); };
            for (const g of nearGround) {
                for (let x = Math.ceil(g.left / 69) * 69; x < g.right; x += 69) {
                    const k = x / 69 + 31 + L.n * 5;
                    if (k % 3 !== 1)
                        add(x, 62, () => this.tree(x, g.level, 62, k % 23, .65 + (k % 6) * .12));
                    if (k % 4 === 2 && Math.abs(x) > 60)
                        add(x, 52, () => this.house(x, g.level, 52, 122 + k, k % 5, false, undefined, .72 + (k % 3) * .06));
                    if (k % 3 === 0)
                        add(x + 20, 12, () => { const lamp = WinterTown.lamp(); this.sprite(lamp, x + 20, g.level, 12, .9, 1 - overhead * .37); const p = this.point(x + 25, g.level + 32, 12); this.halo(p.x, p.y, 16, '#ffb36635'); });
                }
                for (let x = g.left + 24, i = 0; x < g.right; x += 78, i++) {
                    if (i % 3 === 1)
                        add(x, 18, () => { this.pile(x, g.level, 18, 'barrel', g.seed); this.pile(x + 11, g.level, 22, 'box', g.seed + 1); });
                    if (i % 3 === 0)
                        add(x, -20, () => { this.line([x, g.level, -19], [x, g.level + 8, -19], '#594751', 3); this.line([x, g.level + 8, -19], [x + 1, g.level + 8, -19], '#d8ded1', 3); });
                }
            }
            for (let i = 0; i < L.ground.length; i++) {
                const g = L.ground[i];
                const sx = i === 0 ? -128 : g.left + 48;
                add(sx, -51, () => this.skiff(sx, -51, g.seed));
            }
            for (const x of Post.courses[L.n].scenery)
                add(x, 65, () => { var _a, _b; return this.sprite(RaceArt.landmark(L.n), x, ((_b = (_a = Post.surfaceAt(L, x)) === null || _a === void 0 ? void 0 : _a.level) !== null && _b !== void 0 ? _b : -7), 65, .89, 1 - overhead * .41); });
            L.stops.forEach(s => add(s.x, 24, () => this.house(s.x, s.base, 24, s.seed, s.style, s.done, s)));
            for (const s of L.perches)
                add((s.left + s.right) / 2, 3, () => { var _a, _b; return this.perch(s, (_b = (_a = Post.surfaceAt(L, (s.left + s.right) / 2)) === null || _a === void 0 ? void 0 : _a.level) !== null && _b !== void 0 ? _b : 0); });
            for (const [x, end] of [[4, false], [Post.finishX(L), true]])
                add(x, 8, () => {
                    var _a, _b;
                    const floor = (_b = (_a = Post.surfaceAt(L, x)) === null || _a === void 0 ? void 0 : _a.level) !== null && _b !== void 0 ? _b : 0;
                    this.sprite(RaceArt.gate(L.n, end, !end || run.delivered === 5), x, floor, 8, 1, 1 - overhead * .38);
                    this.line([x, floor, -15], [x, floor, 11], end && run.delivered === 5 ? '#96f5d7' : '#f6d59e', 2);
                });
            for (const b of L.blocks)
                if (!b.broken)
                    add(b.x, -3, () => this.raceBlock(b));
            for (const p of L.pads)
                add(p.x, 1, () => {
                    const glow = p.kind === 'spring' ? '#68e8d04d' : '#ffbc6852', q = this.point(p.x, p.y + 2, 0);
                    this.halo(q.x, q.y, 13, glow);
                    this.poly([[p.x - 18, p.y + .4, -6], [p.x + 18, p.y + .4, -6], [p.x + 18, p.y + .4, 7], [p.x - 18, p.y + .4, 7]], p.kind === 'spring' ? '#7ad9c3' : '#db9d59');
                    this.sprite(RaceArt.pad(p.kind, Math.abs(run.x - p.x) < 22 && Math.abs(run.y - p.y) < 6, time), p.x, p.y, 0, 1, 1 - overhead * .45);
                });
            for (const e of L.enemies)
                if (!e.down)
                    add(e.x, -1, () => { this.sprite(RaceArt.enemy(e.kind, run.age, e.facing), e.x, e.y, -1, .96, 1 - overhead * .32); });
            if (run.active && run.rival.length)
                add(run.x, 4, () => this.ghost(run, time));
            L.stamps.forEach((st, i) => { if (!st.taken)
                add(st.x, -1, () => { const y = st.y + Math.sin(time * 2.3 + i) * 2, p = this.point(st.x, y, -1); this.halo(p.x, p.y, 11, '#8af5de44'); this.sprite(WinterCast.postage('stamp', time + i), st.x, y - 5, -1, .62); }); });
            add(run.x, 0, () => {
                var _a, _b;
                let ground = (_b = (_a = Post.surfaceAt(L, run.x)) === null || _a === void 0 ? void 0 : _a.level) !== null && _b !== void 0 ? _b : -48;
                for (const s of L.perches)
                    if (run.x >= s.left && run.x <= s.right && s.level <= run.y + 1)
                        ground = Math.max(ground, s.level);
                const p = this.point(run.x, ground, 0);
                c.fillStyle = '#322f4d55';
                c.beginPath();
                c.ellipse(p.x, p.y + 1, Math.max(3, 10 - (run.y - ground) * .07) * p.s, (2 + this.sp * 2) * p.s, 0, 0, Math.PI * 2);
                c.fill();
                const pose = run.throwPose > 0 ? 'throw' : !run.onGround ? 'jump' : Math.abs(run.speed) > 9 ? 'run' : 'idle';
                const charView = this.rig[1] > 1.10 ? 1 : this.rig[0] > .96 ? 2 : 0;
                if (run.boost > .1 && Math.abs(run.speed) > 205) {
                    for (let i = 0; i < 3; i++)
                        this.line([run.x - 10 - i * 4, run.y + 8 + i * 4, 0], [run.x - 19 - i * 5, run.y + 8 + i * 4, 0], i % 2 ? '#ffb864' : '#ffe69c');
                }
                c.save();
                if (run.invincible > 0 && Math.floor(run.age * 12) % 2 === 0)
                    c.globalAlpha = .58;
                this.sprite(WinterCast.jesper(time, pose, run.facing, charView), run.x, run.y, 0, .99, charView === 1 ? .73 : 1);
                c.restore();
            });
            queue.sort((a, b) => b.d - a.d).forEach(q => q.fn());
            const f = run.flight;
            if (f) {
                const u = f.t / f.duration, v = Math.sin(u * Math.PI);
                const x = f.x + (f.tx - f.x) * u, y = f.y + (f.ty - f.y) * u + v * 32, z = f.z + (f.tz - f.z) * u, p = this.point(x, y, z);
                this.halo(p.x, p.y, 13, '#ffc35e65');
                this.sprite(WinterCast.postage(f.stop.kind, time), x, y - 6, z, .9);
            }
            for (const q of run.particles) {
                const p = this.point(q.x, q.y, q.z);
                c.fillStyle = q.color;
                c.fillRect(Math.round(p.x), Math.round(p.y), q.size, q.size);
            }
            for (let i = 0; i < 52 + run.level.n * 18; i++) {
                const speed = 3 + (i % 8) * 2.1, px = ((i * 79.7 - time * (4 + i % 6) - this.tracking * (.09 + (i % 7) * .045) + Math.sin(i + time * .6) * 5) % (w + 8) + w + 8) % (w + 8);
                const py = (i * 53.2 + time * speed) % (h + 8);
                c.fillStyle = i % 4 === 0 ? '#d7e7dfb5' : '#b7d5e178';
                c.fillRect(Math.floor(px), Math.floor(py), i % 13 === 0 ? 2 : 1, 1);
            }
        }
    }
    Post.Painter = Painter;
})(Post || (Post = {}));
var Controls;
(function (Controls) {
    Controls.bindings = {
        keyboard: [['← / → or A / D', 'Move'], ['Space', 'Jump'], ['E', 'Deliver'], ['R', 'Retry']],
        mouse: [['Point left / right', 'Move'], ['Left click', 'Jump'], ['Right click', 'Deliver']],
        controller: [['D-pad / stick', 'Move'], ['A / ×', 'Jump'], ['RT / R2', 'Deliver'], ['Y / △', 'Retry']],
        touch: [['◀ / ▶', 'Move'], ['Jump', 'Tap or hold'], ['Deliver', 'Toss mail']]
    };
    function initial(value) {
        if (value === 'mouse' || value === 'keyboard' || value === 'controller' || value === 'touch')
            return value;
        return matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer:fine)').matches ? 'touch' : 'keyboard';
    }
    Controls.initial = initial;
    const special = { ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', Enter: 'Enter', NumpadEnter: 'Num Enter', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\\\', Minus: '−', Equal: '=' };
    function bindingName(code) {
        if (typeof code !== 'string' || ['KeyA', 'KeyD', 'KeyH', 'KeyL', 'KeyM', 'KeyP', 'KeyR', 'KeyW', 'KeyZ'].includes(code))
            return '';
        if (/^Key[A-Z]$/.test(code))
            return code.slice(3);
        if (/^Digit[0-9]$/.test(code))
            return code.slice(5);
        if (/^Numpad[0-9]$/.test(code))
            return 'Num ' + code.slice(6);
        return Object.prototype.hasOwnProperty.call(special, code) ? special[code] : '';
    }
    Controls.bindingName = bindingName;
    class Pad {
        constructor() {
            this.index = -1;
            this.status = 'Connect a controller and press a button';
            this.prior = [];
            this.neutral = false;
            this.lastNav = 0;
            this.direction = 0;
        }
        reset() { this.neutral = false; this.direction = 0; this.lastNav = 0; }
        poll(now, menu, handle) {
            var _a;
            let pads = [];
            let unavailable = 'Connect a controller and press a button';
            try {
                if (typeof navigator.getGamepads === 'function')
                    pads = Array.from(navigator.getGamepads());
                else
                    unavailable = 'Controller input unavailable here';
            }
            catch {
                unavailable = 'Allow controller access or open in your browser';
            }
            const supported = (p) => !!p && p.connected && p.mapping === 'standard';
            const pad = (_a = pads.find(p => supported(p) && p.index === this.index)) !== null && _a !== void 0 ? _a : pads.find(supported);
            if (!pad) {
                const lost = this.index !== -1;
                this.index = -1;
                this.prior = [];
                this.reset();
                this.status = pads.some(p => p === null || p === void 0 ? void 0 : p.connected) ? 'Use a standard-mapped controller' : unavailable;
                if (lost)
                    handle('disconnect');
                return;
            }
            this.status = 'Controller connected';
            const down = pad.buttons.map(b => b.pressed || b.value > .52);
            const horizontal = (Number(!!down[15]) - Number(!!down[14])) || (Math.abs(pad.axes[0] || 0) > .28 ? Math.sign(pad.axes[0]) : 0);
            const vertical = (Number(!!down[13]) - Number(!!down[12])) || (Math.abs(pad.axes[1] || 0) > .5 ? Math.sign(pad.axes[1]) : 0);
            if (pad.index !== this.index) {
                this.index = pad.index;
                this.reset();
            }
            const previous = this.prior;
            this.prior = down;
            if (!this.neutral) {
                if (!down.some(Boolean) && horizontal === 0 && (!menu || vertical === 0))
                    this.neutral = true;
                this.direction = 0;
                return;
            }
            const press = (i) => !!down[i] && !previous[i];
            this.direction = menu ? 0 : horizontal;
            if (menu) {
                if (press(1) || press(9)) {
                    handle('back');
                    return;
                }
                if (press(0)) {
                    handle('confirm');
                    return;
                }
                const nav = vertical || horizontal;
                if (nav && now >= this.lastNav) {
                    handle(nav > 0 ? 'next' : 'previous');
                    this.lastNav = now + .23;
                }
                if (!nav)
                    this.lastNav = 0;
                return;
            }
            if (press(9)) {
                handle('pause');
                return;
            }
            if (press(3)) {
                handle('retry');
                return;
            }
            if (press(0))
                handle('jump');
            if (!down[0] && previous[0])
                handle('release');
            if (press(7))
                handle('deliver');
        }
    }
    Controls.Pad = Pad;
})(Controls || (Controls = {}));
var MidnightPost;
(function (MidnightPost) {
    var _a, _b;
    const byId = (id) => document.getElementById(id);
    const canvas = byId('field'), painter = new Post.Painter(canvas);
    const modal = byId('modal'), content = byId('modalMain');
    const keySet = new Set(), touch = new Map();
    const symbols = {
        sound: ['......w....', '.ww.ww..w.', '.wwwww...w', '.wwwww.w.w', '.wwwww.w.w', '.wwwww...w', '.ww.ww..w.', '......w....'],
        muted: ['......w....', '.ww.ww.....', '.wwwww..r.r', '.wwwww...r.', '.wwwww..r.r', '.wwwww.....', '.ww.ww.....', '......w....'],
        pause: ['.www..www.', '.www..www.', '.www..www.', '.www..www.', '.www..www.', '.www..www.', '.www..www.', '.www..www.'],
        help: ['...www....', '..w...w...', '......w...', '.....w....', '....w.....', '....w.....', '..........', '....w.....'],
        pin: ['...yyyy...', '..ywwwwy..', '.ywwyywwy.', '.ywy..ywy.', '.ywwyywwy.', '..ywwwwy..', '...yyyy...', '....yy....', '....yy....'],
        camera: ['...www....', '..w...w...', 'wwwwwwwwww', 'w...ww...w', 'w..w..w..w', 'w...ww...w', 'wwwwwwwwww'],
        heart: ['.rr.rr.', 'rwwrrrr', 'rwrcccr', 'rrccccc', '.rcccc.', '..rcc..', '...r...'],
        cold: ['.bb.bb.', 'b..b..b', 'b.....b', 'b.....b', '.b...b.', '..b.b..', '...b...']
    };
    function icon(name) {
        const rows = symbols[name], a = Ink.canvas(name === 'heart' || name === 'cold' ? 7 : 11, name === 'heart' || name === 'cold' ? 7 : 11), c = a.getContext('2d');
        const colors = { w: '#e6e3cd', y: '#e7bd79', r: '#f8a18d', c: '#df686f', b: '#6d7788' };
        rows.forEach((row, y) => Array.from(row).forEach((p, x) => { if (colors[p]) {
            c.fillStyle = colors[p];
            c.fillRect(x, y + (!['heart', 'cold'].includes(name) ? 1 : 0), 1, 1);
        } }));
        return a;
    }
    function bootArt() {
        document.querySelectorAll('[data-icon]').forEach(i => i.replaceChildren(icon(i.dataset.icon)));
        Ink.lettering(byId('titleArt'), 'MIDNIGHT POST', 4);
        const c = byId('crest').getContext('2d');
        Ink.poly(c, [[1, 7], [19, 9], [24, 13], [20, 16], [7, 13]], '#e7b871');
        Ink.poly(c, [[4, 15], [20, 17], [20, 21], [11, 20]], '#cb855e');
        Ink.poly(c, [[11, 22], [21, 22], [24, 26], [16, 26]], '#c2705e');
        Ink.poly(c, [[17, 9], [43, 4], [47, 7], [45, 25], [19, 30], [14, 27]], '#0e172a');
        Ink.poly(c, [[18, 10], [43, 6], [44, 8], [42, 24], [18, 28], [16, 26]], '#dfac70');
        Ink.poly(c, [[19, 10], [42, 7], [32, 19], [28, 20]], '#ffdf99');
        Ink.poly(c, [[17, 25], [26, 16], [29, 20], [33, 20], [42, 10], [42, 23]], '#efc488');
        Ink.line(c, 17, 25, 26, 17, '#ad725c');
        Ink.line(c, 34, 17, 41, 22, '#b47d62');
        c.fillStyle = '#dc7067';
        c.fillRect(28, 17, 5, 4);
        c.fillStyle = '#ffad84';
        c.fillRect(29, 17, 2, 1);
        byId('portrait').getContext('2d').drawImage(WinterCast.portrait(), 0, 0);
        byId('envelopeIcon').getContext('2d').drawImage(WinterCast.postage('letter', .7), 0, 0);
        byId('stampIcon').getContext('2d').drawImage(WinterCast.postage('stamp', .7), 0, 0);
    }
    const prefKey = 'smeerensburg-racing-prefs-v2';
    let prefs = {};
    try {
        prefs = JSON.parse(localStorage.getItem(prefKey) || 'null') || {};
        if (!Object.keys(prefs).length) {
            const old = JSON.parse(localStorage.getItem('smeerensburg-midnight-post-v1') || '{}') || {};
            prefs = { level: old.level, camera: old.camera, muted: old.muted };
        }
    }
    catch { }
    const idx = (v, max) => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= max ? Number(v) : 0;
    let challenge = Race.parse(location.hash), run = new Post.Run((_a = challenge === null || challenge === void 0 ? void 0 : challenge.course) !== null && _a !== void 0 ? _a : idx(prefs.level, 2), (_b = challenge === null || challenge === void 0 ? void 0 : challenge.hard) !== null && _b !== void 0 ? _b : prefs.hard === true);
    let muted = prefs.muted === true, selectedHard = run.hard, pendingWin = 0, noticeUntil = 0, modalKind = '', prevHint = '', clock = 0, realTime = 0, acc = 0, splitUntil = 0, splitLabel = '';
    let rival, personal, ownResult, isChallenge = false, staffOnly = false;
    let mode = Controls.initial(prefs.mode), mouseArmed = false, mouseX = null, mouseJump = false, suspended = false;
    let deliverCode = Controls.bindingName(prefs.deliver) ? prefs.deliver : 'KeyE';
    const pad = new Controls.Pad();
    painter.view = idx(prefs.camera, 1);
    const setText = (id, value) => { const a = byId(id); if (a.textContent !== value)
        a.textContent = value; };
    function save() { try {
        localStorage.setItem(prefKey, JSON.stringify({ level: run.level.n, hard: run.hard, camera: painter.view, mode, deliver: deliverCode, muted }));
    }
    catch { } }
    function notice(msg, duration = 1.4) { setText('notice', msg); byId('notice').classList.add('show'); noticeUntil = realTime + duration; setText('sr', msg); }
    function connect() {
        const L = run.level;
        personal = Race.board(L.n, run.hard)[0];
        isChallenge = !!challenge && challenge.course === L.n && challenge.hard === run.hard;
        rival = isChallenge ? challenge.entry : !staffOnly && personal ? personal : Race.staff[L.n + (run.hard ? 3 : 0)];
        run.rival = Race.decode((rival === null || rival === void 0 ? void 0 : rival.ghost) || '');
        ownResult = undefined;
        run.onHit = () => notice('Clipped! +1.00 s');
        run.onFall = () => notice('Back to checkpoint · +2.00 s', 2);
        run.onBlock = () => notice('Bonus stamp!', .75);
        run.onDelivery = s => {
            const i = L.stops.indexOf(s), ms = run.splits[i];
            splitLabel = rival ? 'Split ' + Race.delta(ms - rival.splits[i]) : 'Split ' + Race.clock(ms);
            splitUntil = realTime + 2.8;
            notice(s.kid + ' · ' + splitLabel, 1.45);
        };
        run.onFinish = () => { ownResult = Race.record(run); pendingWin = .36; };
        byId('progress').replaceChildren(...L.stops.map(() => document.createElement('i')));
        byId('hearts').replaceChildren(...[0, 1, 2, 3].map(() => document.createElement('i')));
        setText('routeNo', 'COURSE 0' + (L.n + 1) + ' / 03');
        setText('routeName', L.name);
        setText('raceClass', run.hard ? 'EXPERT' : 'STANDARD');
        prevHint = '';
        splitUntil = 0;
        splitLabel = '';
        painter.tracking = run.x;
        updateDash();
    }
    function updateDash() {
        var _a;
        const L = run.level, s = run.nearest(), ready = run.canSend(s);
        setText('raceTime', Race.clock(Math.round(run.elapsed * 1000)));
        setText('pace', realTime < splitUntil ? splitLabel : rival ? (isChallenge ? 'Ghost ' : rival === personal ? 'PB ' : 'Pace ') + Race.clock(rival.ms) : 'Set a time');
        setText('stampCount', String(run.stampCount).padStart(2, '0'));
        setText('deliveryCount', run.delivered + ' / 5');
        setText('nextTitle', run.next ? run.next.kid + '’s ' + (run.next.high ? 'attic' : 'window') : 'Finish gate');
        setText('nextNote', ((_a = run.next) === null || _a === void 0 ? void 0 : _a.note) || 'Cross the checkered line.');
        Array.from(byId('hearts').children).forEach((b, i) => b.className = Math.abs(run.speed) > (i === 3 ? 218 : 22 + i * 60) ? (i === 3 ? 'hot' : 'lit') : '');
        Array.from(byId('progress').children).forEach((d, i) => d.className = L.stops[i].done ? 'done' : L.stops[i] === run.next ? 'next' : '');
        byId('railProgress').style.width = Ink.clamp(run.x / Post.finishX(L) * 100, 0, 100).toFixed(1) + '%';
        let key = '', label = '';
        if (mode === 'controller' && pad.index < 0) {
            key = 'Pad';
            label = pad.status;
        }
        else if (mode === 'mouse' && !mouseArmed && !run.finished) {
            key = 'Click';
            label = 'Click the course, then point where to run';
        }
        else if (!run.active) {
            key = { keyboard: '→', mouse: 'Mouse', controller: 'Stick', touch: '▶' }[mode];
            label = 'Move to start the clock';
        }
        else if (!run.finished && !run.flight) {
            if (ready && s) {
                key = { keyboard: Controls.bindingName(deliverCode), mouse: 'Right click', controller: 'RT / R2', touch: 'Deliver' }[mode];
                label = 'Deliver to ' + s.kid;
            }
            else if (s && run.x > s.x + 77) {
                key = '◀';
                label = 'Missed ' + s.kid + '’s window';
            }
            else if ((s === null || s === void 0 ? void 0 : s.high) && Math.abs(run.x - s.x) < 85) {
                key = { keyboard: 'Space', mouse: 'Left click', controller: 'A / ×', touch: 'Jump' }[mode];
                label = 'Jump to the attic';
            }
            else if (!s) {
                key = '⚑';
                label = 'Sprint to the finish';
            }
        }
        if (key + label !== prevHint) {
            prevHint = key + label;
            setText('hintKey', key);
            setText('hintText', label);
            byId('actionHint').classList.toggle('show', !!label);
        }
    }
    function wake() { WinterAudio.unlock(); }
    function setMuted(value) { muted = value; WinterAudio.mute(value); const b = byId('audio'); b.querySelector('i').replaceChildren(icon(value ? 'muted' : 'sound')); b.querySelector('span').textContent = value ? 'Sound off' : 'Sound on'; b.setAttribute('aria-label', value ? 'Enable sound' : 'Mute sound'); b.setAttribute('aria-pressed', String(!value)); }
    function view(n, sound = true) { painter.view = n === 1 ? 1 : 0; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.view) === n))); if (sound) {
        wake();
        WinterAudio.play('click');
        save();
        canvas.focus({ preventScroll: true });
    } }
    function clearInputs() {
        keySet.clear();
        touch.clear();
        mouseX = null;
        mouseArmed = false;
        mouseJump = false;
        pad.reset();
        if (run.jumpHeld)
            run.releaseJump();
        run.buffer = run.tossBuffer = 0;
        document.querySelectorAll('.down').forEach(e => e.classList.remove('down'));
    }
    function currentBindings() {
        return Controls.bindings[mode].map(([key, act]) => [mode === 'keyboard' && act === 'Deliver' ? Controls.bindingName(deliverCode) : key, act]);
    }
    function selectMode(next, persist = true) {
        clearInputs();
        mode = next;
        prevHint = '';
        byId('cabinet').dataset.mode = mode;
        byId('controlMode').value = mode;
        const bindings = currentBindings();
        byId('bindingLegend').replaceChildren(...bindings.map(([input, action]) => {
            const rebind = mode === 'keyboard' && action === 'Deliver', item = document.createElement(rebind ? 'button' : 'span'), key = document.createElement('kbd');
            key.textContent = input;
            item.append(key, document.createTextNode(' ' + action));
            if (rebind) {
                item.className = 'binding-remap';
                item.title = 'Change delivery key';
                item.setAttribute('aria-label', 'Change delivery key, currently ' + input);
                item.onclick = () => page('bind');
            }
            return item;
        }));
        canvas.setAttribute('aria-label', 'Smeerensburg delivery game. ' + bindings.map(([input, action]) => action + ' with ' + input).join('. '));
        if (persist) {
            wake();
            save();
            canvas.focus({ preventScroll: true });
        }
        updateDash();
    }
    function direction() {
        if (mode === 'controller')
            return pad.direction;
        if (mode === 'touch')
            return Ink.clamp(Array.from(touch.values()).reduce((a, b) => a + b, 0), -1, 1);
        if (mode === 'keyboard')
            return Number(keySet.has('ArrowRight') || keySet.has('KeyD')) - Number(keySet.has('ArrowLeft') || keySet.has('KeyA'));
        if (!mouseArmed || mouseX === null)
            return 0;
        const rect = canvas.getBoundingClientRect(), hero = painter.point(run.x, run.y, 0);
        const offset = mouseX - (rect.left + hero.x * rect.width / canvas.width);
        return Math.abs(offset) > Math.max(14, rect.width * .025) ? Math.sign(offset) : 0;
    }
    function closeDialog() { if (modal.open)
        modal.close(); modalKind = ''; clearInputs(); canvas.focus({ preventScroll: true }); }
    function action(id, fn) { byId(id).addEventListener('click', () => { wake(); WinterAudio.play('click'); fn(); }); }
    function button(id, title, primary = false) { return '<button id="' + id + '" class="' + (primary ? 'primary' : '') + '">' + title + '</button>'; }
    function newRoute(n, hard = run.hard, pace = false) {
        staffOnly = pace;
        closeDialog();
        if (challenge && (challenge.course !== n || challenge.hard !== hard)) {
            challenge = null;
            try {
                history.replaceState(null, '', location.href.split('#')[0]);
            }
            catch { }
        }
        run = new Post.Run(n, hard);
        acc = 0;
        clock = 0;
        pendingWin = 0;
        noticeUntil = 0;
        byId('notice').classList.remove('show');
        connect();
        save();
    }
    const row = (label, value) => '<div class="row"><span>' + label + '</span><strong>' + value + '</strong></div>';
    const klass = (hard) => hard ? 'Expert' : 'Standard';
    function page(kind) {
        var _a;
        clearInputs();
        modalKind = kind;
        const L = run.level, spec = Post.courses[L.n];
        let title = '', desc = '', body = '', buttons = '';
        if (kind === 'courses') {
            title = 'Choose a course';
            desc = 'Five deliveries, then the checkered gate. Picking a course starts a fresh attempt.';
            body = '<div class="mode-tabs">' + [false, true].map((h, i) => '<button id="class' + i + '" aria-pressed="' + (selectedHard === h) + '">' + klass(h) + '</button>').join('') + '</div><p>' + (selectedHard ? 'Extra patrols, quicker enemies, and stacked crates.' : 'Full course, regular patrols, and room to learn the jumps.') + '</p>';
            body += Post.names.map((name, i) => { const best = Race.board(i, selectedHard)[0]; return '<button class="course-pick" id="course' + i + '"><b>0' + (i + 1) + ' · ' + name + '</b><strong>' + (best ? Race.clock(best.ms) : 'Race') + '</strong><small>' + Post.courses[i].brief + '</small></button>'; }).join('');
            buttons = button('go', run.finished ? 'Results' : 'Back to route');
        }
        else if (kind === 'bind') {
            title = 'Choose your delivery key';
            desc = 'Press a letter, number, Shift, Enter, or punctuation key. Movement and menu shortcuts are reserved.';
            body = row('Current key', Controls.bindingName(deliverCode)) + '<p id="bindMessage" tabindex="-1" aria-live="polite"></p>';
            buttons = button('bindBack', 'Cancel') + button('bindReset', 'Use E');
        }
        else if (kind === 'help') {
            title = 'Race the midnight post';
            desc = 'Momentum builds while you run. Tap Jump for a low hop, hold for a full arc. Toss the post as you pass each window.';
            body = currentBindings().map(([input, action]) => row(action, input)).join('') + (mode === 'mouse' ? row('Stop', 'Point at Jesper or leave the course') : mode === 'controller' ? row('Pause / options', 'Start') : '') + row('Gold chevrons', 'Speed boost') + row('Jump on a mint spring', 'High vault') + row('Enemies', 'Bounce on top') + row('Ice / stamp blocks', 'Smash / bump below');
            buttons = button('go', 'Back to route', true) + (mode === 'keyboard' ? button('rebind', 'Change delivery key') : '');
        }
        else if (kind === 'ledger') {
            title = L.name;
            desc = klass(run.hard) + ' · ' + spec.brief;
            body = L.stops.map((s, i) => row(s.kid + ' · ' + (s.high ? 'attic' : 'window'), s.done ? Race.clock(run.splits[i]) : '—')).join('');
            body += '<div class="modal-sub">FASTEST ON THIS DEVICE</div>';
            const local = Race.board(L.n, run.hard);
            body += local.length ? local.map((e, i) => row('#' + (i + 1), Race.clock(e.ms))).join('') : '<p>Finish this course to set the first time.</p>';
            buttons = button('go', 'Back to route', true) + button('choose', 'Courses') + (!isChallenge ? button('staff', 'Race pace ghost') : '');
        }
        else if (kind === 'finish' && ownResult) {
            const e = ownResult, par = spec.par.map(x => x * (run.hard ? 1.09 : 1) * 1000), rank = e.ms <= par[0] ? 'Gold' : e.ms <= par[1] ? 'Silver' : e.ms <= par[2] ? 'Bronze' : 'Finisher';
            title = L.name;
            desc = klass(run.hard) + ' · All five delivered';
            const newBest = !personal || e.ms < personal.ms;
            body = '<div class="big-time">' + Race.clock(e.ms) + '</div><div class="race-result">' + rank + ' postmark' + (newBest ? ' · Personal best' : '') + '</div>';
            body += rival ? row(isChallenge ? 'Versus challenge' : rival === personal ? 'Versus previous best' : 'Versus pace ghost', Race.delta(e.ms - rival.ms) + ' s') : '';
            body += row('Gold target', Race.clock(par[0])) + row('Penalties', e.knocks + ' hits · ' + e.falls + ' falls') + '<div class="modal-sub">DELIVERY SPLITS</div>';
            body += L.stops.map((s, i) => row(s.kid, Race.clock(e.splits[i]))).join('');
            buttons = button('again', 'Race again', true) + button('advance', L.n === 2 ? 'First course' : 'Next course') + button('share', 'Share ghost') + button('choose', 'Courses');
        }
        else {
            title = 'Race paused';
            desc = run.active ? 'The race clock keeps running until the finish.' : 'The clock starts on your first move.';
            body = row(L.name, klass(run.hard)) + row('Course time', Race.clock(run.elapsed * 1000));
            buttons = button('go', 'Resume', true) + button('again', 'Retry') + button('choose', 'Courses') + button('how', 'How to play') + button('switchView', painter.view === 0 ? 'Use Iso view' : 'Use Side view');
        }
        content.innerHTML = '<h2 id="dialogTitle">' + title + '</h2><p>' + desc + '</p><div class="sheet-list">' + body + '</div><div class="sheet-actions">' + buttons + '</div><div id="shareStatus" role="status"></div>';
        byId('close').style.visibility = kind === 'finish' ? 'hidden' : 'visible';
        if (!modal.open)
            modal.showModal();
        if (kind === 'finish')
            WinterAudio.play('finish');
        const bind = (id, f) => { if (document.getElementById(id))
            action(id, f); };
        bind('go', () => run.finished ? page('finish') : closeDialog());
        bind('how', () => page('help'));
        bind('choose', () => { selectedHard = run.hard; page('courses'); });
        bind('rebind', () => page('bind'));
        bind('bindBack', () => page('help'));
        bind('bindReset', () => setDelivery('KeyE'));
        bind('switchView', () => { view(1 - painter.view, false); save(); closeDialog(); });
        bind('again', () => newRoute(L.n));
        bind('staff', () => newRoute(L.n, run.hard, true));
        bind('advance', () => newRoute((L.n + 1) % 3));
        bind('share', share);
        for (let i = 0; i < 2; i++)
            bind('class' + i, () => { selectedHard = !!i; page('courses'); });
        for (let i = 0; i < 3; i++)
            bind('course' + i, () => newRoute(i, selectedHard));
        if (kind === 'bind')
            byId('bindMessage').focus();
        else
            (_a = content.querySelector('.primary')) === null || _a === void 0 ? void 0 : _a.focus();
    }
    function setDelivery(code) {
        deliverCode = code;
        selectMode('keyboard', false);
        save();
        closeDialog();
        notice('Deliver with ' + Controls.bindingName(code), 1.5);
    }
    async function share() {
        if (!ownResult)
            return;
        const url = Race.link(run.level.n, run.hard, ownResult), msg = run.level.name + ' · ' + klass(run.hard) + ' · ' + Race.clock(ownResult.ms);
        if (navigator.share)
            try {
                await navigator.share({ title: 'Midnight Post ghost race', text: msg, url });
                return;
            }
            catch (e) {
                if (e instanceof Error && e.name === 'AbortError')
                    return;
            }
        try {
            await navigator.clipboard.writeText(url);
            setText('shareStatus', 'Ghost challenge link copied.');
        }
        catch {
            const target = byId('shareStatus');
            target.textContent = 'Copy this ghost challenge link';
            const field = document.createElement('textarea');
            field.readOnly = true;
            field.value = url;
            field.setAttribute('aria-label', 'Ghost challenge link');
            target.appendChild(field);
            field.focus();
            field.select();
        }
    }
    function inputs() {
        action('audio', () => { setMuted(!muted); save(); canvas.focus({ preventScroll: true }); });
        action('retry', () => newRoute(run.level.n));
        action('courses', () => { selectedHard = run.hard; page('courses'); });
        action('pause', () => page(run.finished ? 'finish' : 'pause'));
        action('help', () => page(run.finished ? 'finish' : 'help'));
        action('ledger', () => page(run.finished ? 'finish' : 'ledger'));
        action('close', () => run.finished ? page('finish') : closeDialog());
        document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => view(+b.dataset.view));
        modal.addEventListener('cancel', e => { e.preventDefault(); if (run.finished)
            page('finish');
        else
            closeDialog(); });
        modal.addEventListener('click', e => { if (e.target === modal) {
            if (run.finished)
                page('finish');
            else
                closeDialog();
        } });
        const picker = byId('controlMode');
        picker.onchange = () => selectMode(Controls.initial(picker.value));
        const jumps = ['ArrowUp', 'Space', 'KeyW', 'KeyZ'];
        window.addEventListener('keydown', e => {
            if (mode !== 'keyboard' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)
                return;
            const k = e.code;
            if (modal.open && modalKind === 'bind') {
                if (k === 'Tab' || (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(k)))
                    return;
                e.preventDefault();
                if (e.repeat)
                    return;
                if (k === 'Escape') {
                    page('help');
                    return;
                }
                if (Controls.bindingName(k)) {
                    setDelivery(k);
                    return;
                }
                setText('bindMessage', 'That key is reserved. Try another key.');
                return;
            }
            if (k === 'KeyR' && !e.repeat) {
                e.preventDefault();
                wake();
                newRoute(run.level.n);
                return;
            }
            if (modal.open) {
                if (k === 'KeyL' && modalKind === 'ledger') {
                    e.preventDefault();
                    closeDialog();
                }
                return;
            }
            if (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(k))
                return;
            if (!['ArrowLeft', 'ArrowRight', ...jumps, 'KeyD', 'KeyA', deliverCode, 'KeyL', 'Escape', 'KeyP', 'KeyH', 'KeyM'].includes(k))
                return;
            e.preventDefault();
            if (e.repeat)
                return;
            wake();
            keySet.add(k);
            if (jumps.includes(k))
                run.jump();
            if (k === deliverCode)
                run.send();
            if (k === 'KeyM') {
                setMuted(!muted);
                save();
            }
            if (k === 'KeyP' || k === 'Escape')
                page(run.finished ? 'finish' : 'pause');
            if (k === 'KeyH')
                page('help');
            if (k === 'KeyL')
                page('ledger');
        });
        window.addEventListener('keyup', e => { if (mode !== 'keyboard' || !keySet.delete(e.code))
            return; if (jumps.includes(e.code) && !jumps.some(j => keySet.has(j)))
            run.releaseJump(); });
        document.querySelectorAll('.touchbar button').forEach(b => {
            b.onpointerdown = e => { if (mode !== 'touch' || modal.open || !['touch', 'pen'].includes(e.pointerType))
                return; e.preventDefault(); wake(); b.setPointerCapture(e.pointerId); b.classList.add('down'); if (b.dataset.hold)
                touch.set(e.pointerId, +b.dataset.hold);
            else if (b.id === 'touchJump')
                run.jump();
            else
                run.send(); };
            const release = (e) => { if (b.classList.contains('down') && b.id === 'touchJump')
                run.releaseJump(); touch.delete(e.pointerId); b.classList.remove('down'); };
            b.onpointerup = release;
            b.onpointercancel = release;
            b.onlostpointercapture = release;
        });
        let pointerKind = 'mouse';
        canvas.addEventListener('pointerdown', e => {
            pointerKind = e.pointerType;
            if (e.pointerType !== 'mouse' && mode === 'mouse')
                e.preventDefault();
            wake();
            canvas.focus({ preventScroll: true });
        });
        canvas.onpointermove = e => { pointerKind = e.pointerType; if (mode === 'mouse' && e.pointerType === 'mouse' && mouseArmed && !modal.open)
            mouseX = e.clientX; };
        canvas.onpointerleave = () => { mouseX = null; };
        canvas.onmousedown = e => {
            if (mode !== 'mouse' || pointerKind !== 'mouse' || modal.open || run.finished || e.button > 2 || e.button === 1)
                return;
            e.preventDefault();
            wake();
            canvas.focus({ preventScroll: true });
            mouseX = e.clientX;
            if (!mouseArmed) {
                mouseArmed = true;
                return;
            }
            if (e.button === 0 && !mouseJump) {
                mouseJump = true;
                run.jump();
            }
            if (e.button === 2)
                run.send();
        };
        window.addEventListener('mouseup', e => { if (mode === 'mouse' && e.button === 0 && mouseJump) {
            mouseJump = false;
            run.releaseJump();
        } });
        canvas.oncontextmenu = e => { if (mode === 'mouse')
            e.preventDefault(); };
        canvas.ondblclick = e => { if (mode === 'mouse')
            e.preventDefault(); };
        window.addEventListener('blur', () => { suspended = true; clearInputs(); });
        window.addEventListener('focus', () => { suspended = false; });
        document.addEventListener('visibilitychange', () => { if (document.hidden) {
            clearInputs();
            if (run.active && !modal.open && !run.finished)
                page('pause');
            WinterAudio.tick(0, false);
        } });
        window.addEventListener('hashchange', () => { const c = Race.parse(location.hash); if (c) {
            challenge = c;
            newRoute(c.course, c.hard);
        } });
    }
    function gamepadAction(action) {
        if (action === 'disconnect') {
            clearInputs();
            if (run.active && !modal.open && !run.finished) {
                page('pause');
                notice('Controller disconnected');
            }
            return;
        }
        if (modal.open) {
            if (action === 'back') {
                if (!run.finished)
                    closeDialog();
                else if (modalKind !== 'finish')
                    page('finish');
                return;
            }
            const options = Array.from(content.querySelectorAll('button:not(:disabled)'));
            if (!options.length)
                return;
            const at = options.indexOf(document.activeElement);
            if (action === 'confirm') {
                (options[at] || options[0]).click();
                return;
            }
            if (action === 'next' || action === 'previous') {
                const index = at < 0 ? (action === 'next' ? 0 : options.length - 1) : (at + (action === 'next' ? 1 : -1) + options.length) % options.length;
                options[index].focus();
            }
            return;
        }
        switch (action) {
            case 'jump':
                wake();
                run.jump();
                break;
            case 'release':
                run.releaseJump();
                break;
            case 'deliver':
                wake();
                run.send();
                break;
            case 'retry':
                newRoute(run.level.n);
                break;
            case 'pause':
                page(run.finished ? 'finish' : 'pause');
                break;
        }
    }
    bootArt();
    connect();
    selectMode(mode, false);
    view(painter.view, false);
    setMuted(muted);
    inputs();
    let last = performance.now();
    function frame(now) {
        const wall = Math.max(0, (now - last) / 1000), dt = Math.min(.075, wall);
        last = now;
        realTime += wall;
        if (mode === 'controller' && !suspended && !document.hidden)
            pad.poll(realTime, modal.open, gamepadAction);
        if (!modal.open) {
            clock += dt;
            run.wait(wall - dt);
            acc += dt;
            const dir = suspended ? 0 : direction();
            while (acc >= 1 / 120) {
                run.step(1 / 120, dir);
                acc -= 1 / 120;
            }
            if (pendingWin > 0) {
                pendingWin -= dt;
                if (pendingWin <= 0) {
                    pendingWin = 0;
                    page('finish');
                }
            }
        }
        else {
            run.wait(wall);
            acc = 0;
        }
        painter.draw(run, dt, clock);
        updateDash();
        if (realTime >= noticeUntil)
            byId('notice').classList.remove('show');
        WinterAudio.tick(dt, !modal.open && run.active && !document.hidden);
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})(MidnightPost || (MidnightPost = {}));
