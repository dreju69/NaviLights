/* Rysowanie sceny nocnej i dziennej, przekroju sektorów oraz ikon znaków. */
(function (root) {
  'use strict';
  const NL = root.NL;
  const G = NL.geo;

  function fit(canvas) {
    const dpr = Math.min(root.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c, w, h };
  }
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (hex, to, t) => { const a = rgb(hex); return 'rgb(' + a.map((v, i) => Math.round(v + (to[i] - v) * t)).join() + ')'; };
  const rgba = (hex, a) => 'rgba(' + rgb(hex).join() + ',' + a + ')';

  function flashOn(kind, t) {
    if (!kind) return true;
    if (kind === 'quick') return (t % 500) < 250;            // 120 błysków/min
    const a = Math.floor(t / 1000) % 2 === 0;                 // na przemian co sekundę
    return kind === 'altA' ? a : !a;
  }

  function sky(c, w, h, hy, night) {
    let g = c.createLinearGradient(0, 0, 0, hy);
    if (night) { g.addColorStop(0, '#04080d'); g.addColorStop(1, '#101f2b'); } else { g.addColorStop(0, '#9fbfd0'); g.addColorStop(1, '#e3ebea'); }
    c.fillStyle = g; c.fillRect(0, 0, w, hy);
    g = c.createLinearGradient(0, hy, 0, h);
    if (night) { g.addColorStop(0, '#0b1721'); g.addColorStop(1, '#03070b'); } else { g.addColorStop(0, '#8fb0b8'); g.addColorStop(1, '#45707f'); }
    c.fillStyle = g; c.fillRect(0, hy, w, h - hy);
    if (night) {
      let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(200,215,230,' + (0.08 + r() * .22).toFixed(2) + ')'; c.fillRect(r() * w, r() * hy * .8, 1, 1); }
    } else {
      let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1;
      for (let i = 0; i < 70; i++) { const y = hy + 6 + Math.pow(r(), 1.5) * (h - hy), l = 6 + (y - hy) * .3 * r(), x = r() * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); }
    }
  }

  const SUN = (v => { const l = Math.hypot(...v); return v.map(x => x / l); })([0.35, 0.55, 0.75]);
  function drawVessel(c, s, cam, night, k) {
    const items = [], order = s.centers.map((p, i) => i).sort((a, b) => cam.depth(s.centers[b]) - cam.depth(s.centers[a])), rank = i => -order.indexOf(i) * 1e6;
    s.faces.forEach(f => {
      const n = f.pts.length, m = [0, 1, 2].map(i => f.pts.reduce((a, p) => a + p[i], 0) / n);
      if (f.out && f.out[0] * (cam.pos[0] - m[0]) + f.out[1] * (cam.pos[1] - m[1]) + f.out[2] * (cam.pos[2] - m[2]) <= 0) return;
      items.push({ d: cam.depth(m) + (f.under ? 1e4 : f.shell ? -1e4 : 0) + (f.bias || 0) + rank(f.part), f });
    });
    s.lines.forEach(l => items.push({ d: (cam.depth(l.a) + cam.depth(l.b)) / 2 + rank(l.part), l }));
    items.sort((a, b) => b.d - a.d);
    items.forEach(({ f, l }) => {
      if (f) {
        const q = f.pts.map(cam.project);
        c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
        const shade = f.out ? Math.max(0, f.out[0] * SUN[0] + f.out[1] * SUN[1] + f.out[2] * SUN[2]) : .7;
        c.fillStyle = night ? (s.deckLights ? mix(f.color, [12, 16, 20], .8 - shade * .12) : mix(f.color, [9, 17, 25], .9)) : mix(f.color, [24, 38, 48], .42 - shade * .42);
        c.strokeStyle = c.fillStyle; c.lineWidth = .7; c.fill(); c.stroke();
      } else {
        const a = cam.project(l.a), b = cam.project(l.b);
        c.strokeStyle = night ? '#1b2934' : l.color; c.lineWidth = Math.max(1, l.w * k); c.lineCap = 'round';
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
    });
  }

  function shapePath(c, kind, x, y, r) {
    c.beginPath();
    const poly = (...p) => { p.forEach((q, i) => i ? c.lineTo(x + q[0] * r, y + q[1] * r) : c.moveTo(x + q[0] * r, y + q[1] * r)); c.closePath(); };
    if (kind === 'ball') c.arc(x, y, r, 0, 7);
    else if (kind === 'diamond') poly([0, -1.35], [1, 0], [0, 1.35], [-1, 0]);
    else if (kind === 'cylinder') poly([-.8, -1.6], [.8, -1.6], [.8, 1.6], [-.8, 1.6]);
    else if (kind === 'coneUp') poly([0, -1.1], [1, .9], [-1, .9]);
    else if (kind === 'coneDown') poly([0, 1.1], [1, -.9], [-1, -.9]);
    else if (kind === 'bicone') poly([-1, -1.9], [1, -1.9], [0, 0], [1, 1.9], [-1, 1.9], [0, 0]);
  }
  function drawShape(c, kind, x, y, r) {
    if (kind === 'flagA') {
      const w = r * 1.5, h = r * 1.3;
      c.fillStyle = '#f7f7f2'; c.fillRect(x - w, y - h, w, 2 * h);
      c.fillStyle = '#1c4fa0'; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w, y - h); c.lineTo(x + w * .5, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.strokeRect(x - w, y - h, w, 2 * h);
      return;
    }
    shapePath(c, kind, x, y, r);
    c.lineJoin = 'round'; c.strokeStyle = 'rgba(240,244,244,.75)'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#0d1113'; c.fill();
  }

  /* o: { beta, mode, zoom, autofit, silhouette, labels, time } */
  function scene(canvas, s, o) {
    const { c, w, h } = fit(canvas);
    if (!w) return;
    const night = o.mode !== 'day', hy = h * .74;
    let k, cx = w / 2;
    if (o.autofit) {
      const b = G.bounds(s, o.beta);
      k = Math.min(w * .8 / (b.x1 - b.x0), h * .56 / -b.y0, h * .2 / Math.max(b.y1, .1));
      cx = w / 2 - (b.x0 + b.x1) / 2 * k;
    } else {
      const top = Math.max(...s.lights.map(l => l.p[2]), ...s.lines.map(l => l.b[2]));
      k = Math.min(w * .44 / s.ext, h * .6 / top) * (o.zoom || 1);
    }
    const cam = G.camera(o.beta, s.ext, k, cx, hy);
    sky(c, w, h, hy, night);
    if (!night || o.silhouette) drawVessel(c, s, cam, night, k);

    const marks = [];
    if (night) {
      const vis = G.visible(s, o.beta, 'night').filter(l => flashOn(l.flash, o.time || 0));
      const r = Math.max(2.1, Math.min(4, s.sp * k * .16));
      c.globalCompositeOperation = 'lighter';
      vis.forEach(l => {
        const hex = NL.COLORS[l.color][1], [x, y] = cam.project(l.p), wy = Math.max(hy + 2, cam.project([l.p[0], l.p[1], 0])[1]);
        const len = Math.min(h - wy, 24 + (wy - y) * .45), g = c.createLinearGradient(0, wy, 0, wy + len);
        g.addColorStop(0, rgba(hex, .3)); g.addColorStop(1, rgba(hex, 0));
        c.fillStyle = g;
        for (let i = 0; i < len; i += 4) { const j = Math.sin(i * 1.7 + (o.time || 0) / 500) * (1 + i * .03); c.fillRect(x - r * .8 + j, wy + i, r * 1.6, 2.4); }
      });
      vis.forEach(l => {
        const hex = NL.COLORS[l.color][1], [x, y] = cam.project(l.p), R = r * (l.flash === 'quick' ? 5 : 3.6), g = c.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, rgba(hex, .55)); g.addColorStop(.4, rgba(hex, .16)); g.addColorStop(1, rgba(hex, 0));
        c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
      vis.forEach(l => {
        const hex = NL.COLORS[l.color][1], [x, y] = cam.project(l.p);
        c.fillStyle = hex; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x, y, r * .4, 0, 7); c.fill();
      });
      G.visible(s, o.beta, 'night').forEach(l => { const q = cam.project(l.p); marks.push({ x: q[0], y: q[1], text: l.label, color: NL.COLORS[l.color][1] }); });
    } else {
      const r = Math.max(4, Math.min(18, s.sp * k * .36));
      s.shapes.slice().sort((a, b) => cam.depth(b.p) - cam.depth(a.p)).forEach(q => {
        const [x, y] = cam.project(q.p);
        drawShape(c, q.kind, x, y, r);
        marks.push({ x, y, text: NL.SHAPES[q.kind], color: '#0d1113' });
      });
    }
    if (o.labels) labels(c, w, h, marks, night);
  }

  function labels(c, w, h, marks, night) {
    c.font = '12px system-ui, sans-serif'; c.textBaseline = 'middle';
    const rows = [];
    marks.sort((a, b) => a.y - b.y).forEach(m => {
      const last = rows.find(r => r.text === m.text && Math.abs(r.pts[0].y - m.y) < 60);
      last ? last.pts.push(m) : rows.push({ text: m.text, pts: [m] });
    });
    const sides = [[], []];
    rows.forEach(r => { r.x = r.pts.reduce((a, p) => a + p.x, 0) / r.pts.length; r.y = r.pts.reduce((a, p) => a + p.y, 0) / r.pts.length; });
    rows.forEach(r => sides[Math.abs(r.x - w / 2) < 30 ? (sides[0].length > sides[1].length ? 1 : 0) : r.x < w / 2 ? 0 : 1].push(r));
    sides.forEach((list, right) => {
      let y = 14;
      list.forEach(r => {
        const max = w * .4;
        let t = r.text; while (c.measureText(t).width > max && t.length > 6) t = t.slice(0, -2).trimEnd() + (t.length > 8 ? '…' : '');
        t = t.replace(/…+/g, '…');
        y = Math.max(y, Math.min(r.y, h - 14));
        const tw = c.measureText(t).width, x = right ? w - 12 - tw : 12, ex = right ? x - 5 : x + tw + 5;
        c.strokeStyle = night ? 'rgba(190,208,216,.4)' : 'rgba(13,17,19,.5)'; c.lineWidth = 1;
        r.pts.forEach(p => { const d = Math.hypot(ex - p.x, y - p.y) || 1, q = Math.min(8, d); c.beginPath(); c.moveTo(ex, y); c.lineTo(p.x + (ex - p.x) / d * q, p.y + (y - p.y) / d * q); c.stroke(); });
        c.fillStyle = night ? 'rgba(6,12,17,.8)' : 'rgba(244,247,246,.85)'; c.fillRect(x - 5, y - 9, tw + 10, 18);
        c.fillStyle = night ? '#d9e4e6' : '#0d1113'; c.fillText(t, x, y);
        y += 21;
      });
    });
  }

  /* Widok z góry: sektory świateł i położenie obserwatora. Dziób u góry. */
  const ARC = { mast: [-112.5, 112.5], stbd: [0, 112.5], port: [-112.5, 0], stern: [112.5, 247.5], all: [0, 360] };
  function sectors(canvas, s, beta) {
    const { c, w, h } = fit(canvas);
    if (!w) return;
    const x = w / 2, y = h / 2, R = Math.min(w, h) / 2 - 14, a = d => (d - 90) * G.RAD;
    const rings = [], seen = new Set();
    s.lights.forEach(l => { const key = l.arc + l.color; if (!seen.has(key)) { seen.add(key); rings.push(l); } });
    const order = ['all', 'mast', 'stbd', 'port', 'stern'];
    rings.sort((p, q) => order.indexOf(p.arc) - order.indexOf(q.arc) || (q.color === 'Y') - (p.color === 'Y'));
    // sektory, które się nie pokrywają, dzielą jeden pierścień
    const slots = [];
    rings.forEach(l => {
      const grp = l.arc === 'all' ? 'all' + l.color : l.arc === 'mast' ? 'm' : l.color === 'Y' ? 'y' : 's';
      let i = slots.indexOf(grp); if (i < 0) i = slots.push(grp) - 1; l._i = i;
    });
    const lone = beta === null, step = Math.min(lone ? 14 : 9, (R - (lone ? 22 : 34)) / slots.length);
    rings.forEach(l => {
      const r = R - (lone ? 0 : 10) - l._i * step, [p, q] = ARC[l.arc], on = lone || G.lit(l.arc, beta);
      c.beginPath(); c.arc(x, y, r, a(p), a(q)); c.lineWidth = step - 2.5; c.strokeStyle = rgba(NL.COLORS[l.color][1], on ? .95 : .25); c.stroke();
    });
    c.save(); c.translate(x, y); c.fillStyle = '#7f949c'; c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(8, -6, 6, 15); c.lineTo(-6, 15); c.quadraticCurveTo(-8, -6, 0, -17); c.fill(); c.restore();
    if (lone) return;
    const ox = x + Math.cos(a(beta)) * (R + 2), oy = y + Math.sin(a(beta)) * (R + 2);
    c.setLineDash([3, 4]); c.strokeStyle = 'rgba(232,121,176,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(ox, oy); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#e879b0'; c.beginPath(); c.arc(ox, oy, 7, 0, 7); c.fill();
  }

  function icon(canvas, kinds) {
    const { c, w, h } = fit(canvas);
    const n = kinds.length;
    kinds.forEach((k, i) => drawShape(c, k, w / 2, h * (i + .5) / n, Math.min(h / n * .3, k === 'cylinder' || k === 'bicone' ? h / n * .22 : 99, w * .3)));
  }
  const animated = s => s.lights.some(l => l.flash);
  NL.render = { scene, sectors, icon, animated };
})(globalThis);
