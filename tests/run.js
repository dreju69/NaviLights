'use strict';
const assert = require('assert');
['geometry', 'models', 'data', 'quiz'].forEach(f => require('../js/' + f + '.js'));
const { geo: G, scenarios: S, byId, quiz: Q, TOPICS } = globalThis.NL;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok   ' + name); };
const cols = (id, b) => G.visible(byId[id], b, 'night').map(l => l.color).sort().join('');

test('sektory świateł wg prawidła 21', () => {
  assert.deepStrictEqual([0, 45, 112, 113, 180, -45, -113].map(b => cols('pdv49', b)), ['GRW', 'GW', 'GW', 'W', 'W', 'RW', 'W']);
  assert.strictEqual(cols('tow1', 180), 'WWY');
});
test('strony: czerwone po prawej, gdy statek idzie na obserwatora; dziób w prawo, gdy widać prawą burtę', () => {
  const a = G.camera(0, 50, 1, 0, 0), b = G.camera(90, 50, 1, 0, 0);
  assert(a.project([0, -5, 0])[0] > a.project([0, 5, 0])[0]);
  assert(b.project([20, 0, 0])[0] > b.project([-20, 0, 0])[0]);
});
test('spójność bazy', () => {
  const ids = new Set(S.map(s => s.id));
  assert.strictEqual(ids.size, S.length);
  S.forEach(s => {
    assert(s.lights.length && s.desc && s.tip && s.rule && TOPICS.some(t => t.id === s.topic), s.id);
    s.similar.forEach(x => assert(ids.has(x) && x !== s.id, s.id + ' -> ' + x));
    const has = a => s.lights.some(l => l.arc === a);
    assert.strictEqual(s.way, has('port') && has('stbd'), s.id + ': światła burtowe tylko, gdy posuwa się po wodzie');
  });
});
test('światła masztowe są najwyżej (zał. I 2 f), z wyjątkiem ii)', () => {
  S.forEach(s => {
    const m = s.lights.filter(l => l.arc === 'mast').map(l => l.p[2]);
    if (!m.length) return;
    const low = Math.min(...m), high = Math.max(...m);
    s.lights.filter(l => l.arc === 'all').forEach(l => assert(l.p[2] < low || (l.p[2] < high && Math.abs(l.p[1]) >= 2), s.id));
    s.lights.filter(l => l.arc === 'port' || l.arc === 'stbd').forEach(l => assert(l.p[2] < low, s.id));
  });
});
test('każda jednostka daje pytania; 3000 zestawów bez niejednoznacznych odpowiedzi', () => {
  const seen = {}, pairs = new Map();
  for (let i = 0; i < 3000; i++) {
    const cfg = { seed: i, count: 20, topics: TOPICS.map(t => t.id), maxLevel: 3, view: ['night', 'day', 'mixed'][i % 3], types: [['name', 'pick', 'aspect'], ['name'], ['pick']][i % 3 === 1 ? 1 + i % 2 : i % 3] };
    const qs = Q.generate(cfg);
    assert.strictEqual(qs.length, 20, JSON.stringify(cfg));
    qs.forEach(q => {
      (seen[q.scenario] = seen[q.scenario] || {})[q.type + '-' + q.mode] = 1;
      assert.strictEqual(new Set(q.options).size, 4);
      if (q.type === 'aspect') return;
      assert.strictEqual(q.options[q.answer], q.scenario);
      const sig = q.options.map(o => G.signature(byId[o], q.beta, q.mode));
      assert.strictEqual(new Set(sig).size, 4);
      q.options.forEach((o, j) => {
        const norm = x => x.split(/[/+]/).sort().join('');
        if (j !== q.answer && norm(sig[j]) === norm(sig[q.answer])) pairs.set([q.mode, sig[q.answer], sig[j]].join('  '), [q.scenario, o, q.beta]);
      });
    });
  }
  S.forEach(s => assert(seen[s.id], 'brak pytań: ' + s.id));
  if (process.argv.includes('-v')) { console.log(seen); pairs.forEach((v, k) => console.log(k, v)); }
});
test('ten sam kod daje ten sam zestaw', () => {
  const c = { seed: 'ABC', count: 15, topics: ['power', 'fishing'], maxLevel: 3, view: 'mixed', types: ['name', 'pick', 'aspect'] };
  assert.deepStrictEqual(Q.generate(c), Q.generate(c));
  assert.notDeepStrictEqual(Q.generate(c), Q.generate({ ...c, seed: 'ABD' }));
});
test('małe zakresy tematyczne', () => {
  TOPICS.forEach(t => [1, 2, 3].forEach(l => ['night', 'day'].forEach(view => {
    const c = { seed: 1, count: 10, topics: [t.id], maxLevel: l, view, types: ['name', 'pick'] };
    const k = Q.generate(c).length, p = Q.pool(c).length;
    assert(p === 0 || k === 10, [t.id, l, view, p, k].join(' '));
  })));
});
console.log(n + ' testów zaliczonych, jednostek w bazie: ' + S.length);
