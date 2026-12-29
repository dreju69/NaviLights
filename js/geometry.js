/* Geometria: układ statku x = ku dziobowi, y = ku prawej burcie, z = w górę (metry).
   Kąt beta = namiar na obserwatora względem dziobu statku: + prawa burta, - lewa burta. */
(function (root) {
  'use strict';
  const NL = root.NL = root.NL || {};
  const RAD = Math.PI / 180;

  const norm = b => { b = ((b + 180) % 360 + 360) % 360 - 180; return b === -180 ? 180 : b; };

  // Sektory wg prawidła 21; światła burtowe mają ok. 1° przejścia za linią dziobu (zał. I, ust. 9).
  function lit(arc, beta) {
    const b = norm(beta);
    switch (arc) {
      case 'mast': return Math.abs(b) <= 112.5;
      case 'stbd': return b >= -1 && b <= 112.5;
      case 'port': return b <= 1 && b >= -112.5;
      case 'stern': return Math.abs(b) >= 112.5;
      default: return true;
    }
  }

  // Kamera krążąca wokół statku. k = piksele na metr w punkcie środkowym.
  function camera(beta, ext, k, cx, horizonY) {
    const c = Math.cos(beta * RAD), s = Math.sin(beta * RAD);
    const D = ext * 5, h = ext * 0.1;
    const cam = {
      beta, k, D, h,
      depth: p => -(p[0] * c + p[1] * s),
      project(p) {
        const f = D / (D + cam.depth(p));
        return [cx + (p[0] * s - p[1] * c) * f * k, horizonY + (h - p[2]) * f * k, f];
      },
      pos: [D * c, D * s, h]
    };
    return cam;
  }

  // Światła lub znaki widoczne z danego kierunku.
  function visible(scenario, beta, mode) {
    if (mode === 'day') return scenario.shapes.slice();
    return scenario.lights.filter(l => lit(l.arc, beta));
  }

  // Zapis układu od góry do dołu; elementy na tej samej wysokości łączone "+".
  function signature(scenario, beta, mode) {
    const rows = new Map();
    visible(scenario, beta, mode).forEach(o => {
      const z = o.p[2].toFixed(1);
      if (!rows.has(z)) rows.set(z, []);
      rows.get(z).push(mode === 'day' ? o.kind : o.color + (o.flash ? '*' : ''));
    });
    return [...rows.keys()].sort((a, b) => b - a).map(z => rows.get(z).sort().join('+')).join('/');
  }

  const cache = new Map(); // obrys bryły liczony raz dla danego kąta
  function bounds(scenario, beta) {
    const key = scenario.id + '|' + norm(beta);
    if (!cache.has(key)) {
      if (cache.size > 20000) cache.clear();
      cache.set(key, computeBounds(scenario, beta));
    }
    return cache.get(key);
  }
  function computeBounds(scenario, beta) {
    const cam = camera(beta, scenario.ext, 1, 0, 0);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = p => {
      const q = cam.project(p);
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]);
      y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    };
    scenario.lights.forEach(l => add(l.p));
    scenario.shapes.forEach(l => add(l.p));
    scenario.faces.forEach(f => f.pts.forEach(add));
    scenario.lines.forEach(l => { add(l.a); add(l.b); });
    return { x0, x1, y0, y1 };
  }

  // Najmniejszy odstęp elementów na ekranie względem wysokości całego statku.
  function minGap(scenario, beta, mode) {
    const cam = camera(beta, scenario.ext, 1, 0, 0);
    const b = bounds(scenario, beta);
    const size = Math.max((b.x1 - b.x0) / 2, b.y1 - b.y0);
    const pts = visible(scenario, beta, mode).map(o => cam.project(o.p));
    let m = Infinity;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++)
        m = Math.min(m, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
    return m / size;
  }

  NL.geo = { norm, lit, camera, visible, signature, bounds, minGap, RAD };
})(typeof globalThis !== 'undefined' ? globalThis : this);
