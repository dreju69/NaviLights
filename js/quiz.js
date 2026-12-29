/* Generator pytań. Ten sam kod zestawu i te same ustawienia dają te same pytania. */
(function (root) {
  'use strict';
  const NL = root.NL = root.NL || {};
  const G = NL.geo;

  function rng(seed) {
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return function () {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const ASPECTS = { bow: 'Dziób: statek idzie prosto na Ciebie', stbd: 'Prawą burtę', port: 'Lewą burtę', stern: 'Rufę' };
  const ASPECT_IDS = ['bow', 'stbd', 'port', 'stern'];
  function aspectBeta(a, r) {
    if (a === 'bow') return 0;
    if (a === 'stbd') return Math.round(20 + r() * 80);
    if (a === 'port') return -Math.round(20 + r() * 80);
    return (r() < .5 ? -1 : 1) * Math.round(130 + r() * 40);
  }

  const MIN_GAP = 0.045;
  const readable = (s, b, mode) => G.visible(s, b, mode).length > 0 && G.minGap(s, b, mode) >= (mode === 'day' ? 0.07 : MIN_GAP);
  const hasSpecial = (s, b) => G.visible(s, b, 'night').some(l => (l.arc === 'all' && !(s.id === 'pdv12')) || l.color === 'Y');

  // Czy "other" może być błędną odpowiedzią, gdy pokazujemy "s" pod kątem b?
  function distinct(s, other, b, mode) {
    if (other.id === s.id) return false;
    if (s.family && s.family === other.family) return false;
    if (!G.visible(other, b, mode).length) return false;
    if (Math.abs(b) >= 112.5 && mode === 'night' && s.topic === other.topic) return false;
    return G.signature(s, b, mode) !== G.signature(other, b, mode);
  }
  function closeness(s, other, b, mode) {
    const key = o => mode === 'day' ? o.kind : o.color;
    const a = G.visible(s, b, mode).map(key), c = G.visible(other, b, mode).map(key), n = a.length + c.length;
    let common = 0;
    a.forEach(k => { const i = c.indexOf(k); if (i >= 0) { c.splice(i, 1); common++; } });
    return 2 * common / n + (s.similar.includes(other.id) ? .35 : 0) + (s.topic === other.topic ? .1 : 0);
  }
  function distractors(s, b, mode, r, ok = () => true) {
    const c = NL.scenarios.filter(o => distinct(s, o, b, mode) && ok(o))
      .map(o => ({ o, v: closeness(s, o, b, mode) + r() * .25 })).sort((x, y) => y.v - x.v);
    const out = [];
    for (const { o } of c) {
      // także błędne odpowiedzi muszą różnić się między sobą
      if (out.every(p => G.signature(p, b, mode) !== G.signature(o, b, mode) && !(p.family && p.family === o.family))) out.push(o);
      if (out.length === 3) break;
    }
    return out;
  }

  function pickBeta(s, mode, r, test) {
    for (let i = 0; i < 60; i++) {
      let b;
      if (mode === 'day') b = Math.round(r() * 359 - 179);
      else {
        b = Math.round((s.way && r() < .75 ? r() * 200 - 100 : r() * 359 - 179));
        if (Math.abs(Math.abs(b) - 112.5) < 8 || (Math.abs(b) < 4 && b !== 0)) continue;
        if (Math.abs(b) >= 112.5 && !hasSpecial(s, b)) continue;
      }
      if (test(b)) return b;
    }
    return null;
  }

  function make(s, type, mode, r) {
    if (type === 'aspect') {
      const answer = ASPECT_IDS[Math.floor(r() * 4)];
      const beta = aspectBeta(answer, r);
      return { type, mode: 'night', scenario: s.id, beta, options: ASPECT_IDS.slice(), answer: ASPECT_IDS.indexOf(answer) };
    }
    const ok = type === 'pick' ? b => o => readable(o, b, mode) : () => () => true;
    let wrong = [];
    const beta = pickBeta(s, mode, r, b => {
      if (!readable(s, b, mode)) return false;
      wrong = distractors(s, b, mode, r, ok(b));
      return wrong.length === 3;
    });
    if (beta === null) return null;
    const options = shuffle([s.id, ...wrong.map(w => w.id)], r);
    return { type, mode, scenario: s.id, beta, options, answer: options.indexOf(s.id) };
  }

  /* cfg: { seed, count, topics[], maxLevel, view: 'night'|'day'|'mixed', types: ['name','pick','aspect'] } */
  // W dzień ich znak nie różni się od zwykłego znaku połowu.
  const NIGHT_ONLY = ['shoot', 'haul', 'fast', 'purse'];
  function pool(cfg) {
    const jobs = [];
    NL.scenarios.filter(s => cfg.topics.includes(s.topic) && s.level <= cfg.maxLevel).forEach(s => {
      cfg.types.forEach(t => {
        if (t === 'aspect') { if (cfg.view !== 'day' && s.way && s.id !== 'pdv12') jobs.push([s, t, 'night']); return; }
        if (cfg.view !== 'day') jobs.push([s, t, 'night']);
        if (cfg.view !== 'night' && s.shapes.length && !NIGHT_ONLY.includes(s.id)) jobs.push([s, t, 'day']);
      });
    });
    return jobs;
  }
  function generate(cfg) {
    const r = rng([cfg.seed, cfg.count, cfg.topics.join(), cfg.maxLevel, cfg.view, cfg.types.join()].join('|'));
    const jobs = pool(cfg), out = [];
    // Najpierw każda jednostka raz, dopiero potem powtórki w innym rodzaju pytania.
    const used = new Map();
    let left = shuffle(jobs, r), guard = 0;
    while (out.length < cfg.count && jobs.length && guard++ < 2000) {
      if (!left.length) left = shuffle(jobs, r);
      const types = {}; out.forEach(q => { types[q.type] = (types[q.type] || 0) + 1; });
      let best = 0, score = Infinity;
      left.forEach(([s, t, m], i) => {
        const v = (used.get(s.id) || 0) * 10 + (types[t] || 0) + (out.length && out[out.length - 1].mode === m ? .5 : 0);
        if (v < score) { score = v; best = i; }
      });
      const [job] = left.splice(best, 1);
      const q = make(...job, r);
      if (q) { out.push(q); used.set(q.scenario, (used.get(q.scenario) || 0) + 1); }
    }
    return out;
  }

  NL.quiz = { generate, pool, rng, ASPECTS, distinct, readable };
})(typeof globalThis !== 'undefined' ? globalThis : this);
