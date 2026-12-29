/* Uproszczone bryły jednostek. Każdy model zwraca { L, faces, lines } w metrach. */
(function (root) {
  'use strict';
  const NL = root.NL = root.NL || {};

  function hull(o) {
    const { L, B, deck, color, sheer = 0.35, bow = 0.35, stern = 0.85, boot = '#7c2f2b', deckColor = '#8a8f8c' } = o;
    const N = 14, faces = [], st = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = -L / 2 + L * t;
      const taper = t > 1 - bow ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 1 + bow) / bow, 2))) : 1;
      const aft = t < 0.15 ? stern + (1 - stern) * (t / 0.15) : 1;
      const w = B / 2 * taper * aft;
      const z = deck * (1 + sheer * Math.pow(Math.max(0, (t - 0.55) / 0.45), 2));
      const xb = x - (t > 0.8 ? (t - 0.8) / 0.2 * L * 0.05 : 0);
      st.push({ x, xb, w, wb: w * (t > 0.6 ? 0.9 - (t - 0.6) * 0.5 : 0.92), z });
    }
    for (let i = 0; i < N; i++) {
      const a = st[i], b = st[i + 1], bz = deck * 0.18;
      for (const s of [1, -1]) {
        const q = (c, h) => h === 2 ? [c.x, s * c.w, c.z] : h === 1 ? [c.xb, s * (c.wb + (c.w - c.wb) * 0.18), bz] : [c.xb, s * c.wb, 0];
        const out = [0, s, 0];
        faces.push({ pts: [q(a, 1), q(b, 1), q(b, 2), q(a, 2)], color, out, shell: true });
        faces.push({ pts: [q(a, 0), q(b, 0), q(b, 1), q(a, 1)], color: boot, out, shell: true });
      }
      faces.push({ pts: [[a.x, a.w, a.z], [b.x, b.w, b.z], [b.x, -b.w, b.z], [a.x, -a.w, a.z]], color: deckColor, out: [0, 0, 1], under: true });
    }
    const s = st[0];
    faces.push({ pts: [[s.x, s.w, s.z], [s.x, -s.w, s.z], [s.xb, -s.wb, 0], [s.xb, s.wb, 0]], color, out: [-1, 0, 0], shell: true });
    return faces;
  }

  function box(x0, x1, w, z0, z1, color, y = 0, windows) {
    const a = y - w / 2, b = y + w / 2, f = [];
    const add = (pts, out, c = color) => f.push({ pts, out, color: c });
    add([[x0, b, z0], [x1, b, z0], [x1, b, z1], [x0, b, z1]], [0, 1, 0]);
    add([[x0, a, z0], [x1, a, z0], [x1, a, z1], [x0, a, z1]], [0, -1, 0]);
    add([[x1, a, z0], [x1, b, z0], [x1, b, z1], [x1, a, z1]], [1, 0, 0]);
    add([[x0, a, z0], [x0, b, z0], [x0, b, z1], [x0, a, z1]], [-1, 0, 0]);
    add([[x0, a, z1], [x1, a, z1], [x1, b, z1], [x0, b, z1]], [0, 0, 1]);
    if (windows) {
      const h = z1 - z0, u = z0 + h * 0.5, v = z0 + h * 0.85, e = 0.02 * (x1 - x0), g = '#26363f';
      add([[x0 + e, b + .02, u], [x1 - e, b + .02, u], [x1 - e, b + .02, v], [x0 + e, b + .02, v]], [0, 1, 0], g);
      add([[x0 + e, a - .02, u], [x1 - e, a - .02, u], [x1 - e, a - .02, v], [x0 + e, a - .02, v]], [0, -1, 0], g);
      add([[x1 + .02, a + w * .04, u], [x1 + .02, b - w * .04, u], [x1 + .02, b - w * .04, v], [x1 + .02, a + w * .04, v]], [1, 0, 0], g);
      f.slice(-3).forEach(q => { q.bias = -0.4; });
    }
    return f;
  }
  const panel = (pts, color) => ({ pts, color, out: null });
  const pole = (x, z0, z1, y = 0, w = 0.35, color = '#5b6468') => ({ a: [x, y, z0], b: [x, y, z1], w, color });
  const spar = (a, b, w = 0.3, color = '#5b6468') => ({ a, b, w, color });

  const M = {
    cargo({ L = 120, color = '#2d4a63' } = {}) {
      const B = L * 0.16, d = 8, f = hull({ L, B, deck: d, color });
      const n = 4, x0 = -L * 0.22, step = L * 0.135;
      for (let i = 0; i < n; i++) f.push(...box(x0 + i * step, x0 + (i + .86) * step, B * .74, d, d + 2.4, '#a8683c'));
      f.push(...box(-L * .42, -L * .27, B * .82, d, 18, '#e4e3dc'), ...box(-L * .37, -L * .27, B * .98, 18, 21.5, '#efeee8', 0, true),
        ...box(-L * .41, -L * .375, B * .3, 18, 25, '#c2572f'));
      return { L, faces: f, lines: [pole(L * .4, d, 23), pole(-L * .3, 21, 35), pole(-L * .47, d, 13)] };
    },
    coaster({ L = 44 } = {}) {
      const B = 8.5, d = 3.4, f = hull({ L, B, deck: d, color: '#35604f' });
      f.push(...box(-7, 13, 6.4, d, 5, '#9c7b4c'), ...box(-18, -9, 7, d, 7.6, '#e4e3dc'), ...box(-15, -9, 6.6, 7.6, 10, '#efeee8', 0, true));
      return { L, faces: f, lines: [pole(14.5, d, 14), pole(-12, 10, 16), pole(-20.5, d, 6)] };
    },
    motorboat({ L = 10 } = {}) {
      const f = hull({ L, B: 3.2, deck: 1.3, color: '#e8e8e4', boot: '#24465f', bow: .5 });
      f.push(...box(-2.6, 1.6, 2.3, 1.3, 2.9, '#f3f2ee', 0, true));
      return { L, faces: f, lines: [pole(-.8, 2.9, 4.6, 0, .1)] };
    },
    dinghy({ L = 5.5 } = {}) {
      const f = hull({ L, B: 2, deck: .75, color: '#c9502f', boot: '#e8e8e4', bow: .5 });
      f.push(...box(-2.6, -2.1, .5, .75, 1.35, '#2a3338'), ...box(-.6, .3, .9, .75, 1.4, '#e8e8e4'));
      return { L, faces: f, lines: [pole(-1.5, .7, 2.6, 0, .07)] };
    },
    rowboat({ L = 4.5 } = {}) {
      const f = hull({ L, B: 1.6, deck: .55, color: '#8c5a33', boot: '#6b4426', bow: .5 }).map(q => ({ ...q, shell: false }));
      f.push(...box(-.5, 0, .5, .5, 1.35, '#37506a'));
      return { L, faces: f, lines: [spar([-.2, .5, .75], [.5, 2.6, .05], .07, '#c9a878'), spar([-.2, -.5, .75], [.5, -2.6, .05], .07, '#c9a878')] };
    },
    yacht({ L = 14, sails = true } = {}) {
      const u = L / 14, f = hull({ L, B: 4 * u, deck: 1.3 * u, color: '#eceae3', boot: '#27455c', bow: .6, stern: .7, sheer: .2 });
      f.push(...box(-2.6 * u, 2.2 * u, 2.2 * u, 1.3 * u, 2 * u, '#dcd9cf'));
      const m = 1.5 * u, H = 18 * u;
      if (sails) f.push(
        panel([[m - .1, 0, 2.6 * u], [-4.6 * u, 1.1 * u, 2.6 * u], [m - .1, 0, H - .7 * u]], '#f4f1e6'),
        panel([[6.6 * u, 0, 1.9 * u], [.6 * u, 1.3 * u, 2.2 * u], [m + .1, 0, H - 2.5 * u]], '#e9e4d4'));
      return { L, faces: f, lines: [pole(m, 1.3 * u, H, 0, .16 * u), spar([m, 0, 2.5 * u], [-4.7 * u, 1.1 * u, 2.5 * u], .14 * u), spar([6.8 * u, 0, 1.7 * u], [m, 0, H - 2 * u], .04 * u)] };
    },
    hovercraft() {
      const f = [];
      f.push(...box(-12, 12, 11, 0, 2.2, '#2b3033'), ...box(-11, 10.5, 9.6, 2.2, 5, '#d7dadb', 0, true), ...box(3, 9, 4, 5, 6.8, '#e8e8e4', 0, true),
        ...box(-11, -9, 3, 5, 8.2, '#8f3b32', 2.6), ...box(-11, -9, 3, 5, 8.2, '#8f3b32', -2.6));
      return { L: 24, faces: f, lines: [pole(1, 5, 11.6, 0, .2)] };
    },
    wig() {
      const f = hull({ L: 24, B: 3.4, deck: 3, color: '#e4e6e6', boot: '#35617e', bow: .4, stern: .35, sheer: .1 }).map(q => ({ ...q, shell: false, pts: q.pts.map(p => [p[0], p[1], p[2] + 1.4]) }));
      f.push(...box(3, 7, 2.2, 4.3, 5.6, '#e4e6e6', 0, true));
      for (const s of [1, -1]) f.push(panel([[5, s * 1.5, 3.2], [4, s * 9, 2.4], [-4, s * 9, 2.2], [-6, s * 1.5, 2.8]], '#b9c2c5'));
      f.push(panel([[-9, 0, 4.4], [-12, 0, 4.4], [-13, 0, 9], [-11, 0, 9]], '#35617e'), panel([[-11, 5, 8.9], [-11, -5, 8.9], [-13, -5, 8.9], [-13, 5, 8.9]], '#b9c2c5'));
      return { L: 24, faces: f, lines: [pole(1, 4.3, 9.8, 0, .15)] };
    },
    trawler({ L = 28 } = {}) {
      const u = L / 28, B = 7.6 * u, d = 2.8 * u, f = hull({ L, B, deck: d, color: '#1f6a8a', sheer: .8 });
      f.push(...box(1 * u, 7 * u, 5.4 * u, d, 5.4 * u, '#e4e3dc'), ...box(2 * u, 6.6 * u, 4.6 * u, 5.4 * u, 7.6 * u, '#efeee8', 0, true));
      return { L, faces: f, lines: [pole(3 * u, 7.6 * u, 16.5 * u, 0, .3 * u), pole(-12.4 * u, d, 8.5 * u, 2.6 * u, .3 * u), pole(-12.4 * u, d, 8.5 * u, -2.6 * u, .3 * u), spar([-12.4 * u, 2.6 * u, 8.5 * u], [-12.4 * u, -2.6 * u, 8.5 * u], .3 * u), pole(-3 * u, d, 19.5 * u, 0, .3 * u)] };
    },
    tug({ L = 30 } = {}) {
      const f = hull({ L, B: 9.5, deck: 2.8, color: '#22292d', sheer: .7, bow: .4 });
      f.push(...box(-3, 9, 6.6, 2.8, 5.6, '#d8a13a'), ...box(1.5, 7, 5.2, 5.6, 8.4, '#efeee8', 0, true), ...box(-2.4, -.4, 1.4, 5.6, 8.6, '#22292d', 2), ...box(-2.4, -.4, 1.4, 5.6, 8.6, '#22292d', -2));
      return { L, faces: f, lines: [pole(3, 8.4, 19.5, 0, .3), pole(-6, 2.8, 8.2, 0, .35)] };
    },
    barge({ L = 46 } = {}) {
      const f = hull({ L, B: 12, deck: 3.4, color: '#6a4a3a', bow: .15, stern: .95, sheer: .15 });
      f.push(...box(-15, 14, 9, 3.4, 5.4, '#8b8f86'));
      return { L, faces: f, lines: [pole(-20, 3.4, 9, 0, .25)] };
    },
    submerged({ L = 44 } = {}) {
      return { L, faces: box(-L / 2, L / 2, 9, 0, .7, '#51463c'), lines: [pole(L / 2 - 1, .7, 3.4, 0, .2), pole(-L / 2 + 1, .7, 3.4, 0, .2), pole(-L / 2 + 3, .7, 6.4, 0, .2)] };
    },
    workship({ L = 80, color = '#b5452f' } = {}) {
      const f = hull({ L, B: 16, deck: 5.5, color });
      f.push(...box(14, 30, 13, 5.5, 13, '#e4e3dc'), ...box(17, 28, 12, 13, 16.4, '#efeee8', 0, true), ...box(-20, -14, 5, 5.5, 11, '#d8a13a', -3));
      return { L, faces: f, lines: [pole(24, 16.4, 27, 0, .4), pole(4, 5.5, 32.5, 0, .5), spar([-17, -3, 11], [-33, -3, 19], .7, '#d8a13a'), pole(-38, 5.5, 9, 0, .3)] };
    },
    pilot() {
      const f = hull({ L: 16, B: 5, deck: 1.9, color: '#d9772b', bow: .5 });
      f.push(...box(-3.6, 3.2, 3.6, 1.9, 4.6, '#efeee8', 0, true));
      return { L: 16, faces: f, lines: [pole(-1.4, 4.6, 9.4, 0, .16), pole(5.8, 2.1, 5.6, 0, .1)] };
    },
    diveboat() {
      const f = hull({ L: 11, B: 3.6, deck: 1.4, color: '#e8e8e4', boot: '#2d5f86', bow: .5 });
      f.push(...box(-.4, 2.8, 2.6, 1.4, 3.4, '#f3f2ee', 0, true));
      return { L: 11, faces: f, lines: [pole(.4, 3.4, 8, 0, .12), pole(-3.4, 1.4, 4.7, 0, .1)] };
    },
    minehunter() {
      const f = hull({ L: 54, B: 10, deck: 4, color: '#8d979b', boot: '#3a4145', sheer: .5 });
      f.push(...box(-6, 13, 8, 4, 8, '#99a3a7'), ...box(3, 12, 7, 8, 11, '#99a3a7', 0, true), ...box(-5, -1, 3, 8, 11.5, '#7f898d'));
      return { L: 54, faces: f, lines: [pole(6, 11, 22, 0, .35), spar([6, -5.5, 17.5], [6, 5.5, 17.5], .3), pole(-12, 4, 26, 0, .35), pole(-25, 4, 7, 0, .25)] };
    }
  };

  // Przesunięcie modelu wzdłuż (dx) i w poprzek (dy) osi zespołu.
  function place(m, dx = 0, dy = 0) {
    const t = p => [p[0] + dx, p[1] + dy, p[2]];
    return { L: m.L, faces: m.faces.map(f => ({ ...f, pts: f.pts.map(t) })), lines: m.lines.map(l => ({ ...l, a: t(l.a), b: t(l.b) })) };
  }
  NL.models = M;
  NL.place = place;
  NL.spar = spar;
})(typeof globalThis !== 'undefined' ? globalThis : this);
