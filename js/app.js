(function () {
  'use strict';
  const NL = globalThis.NL, { geo: G, render: R, quiz: Q, scenarios: S, byId, TOPICS, LEVELS, COLORS, SHAPES } = NL;
  const app = document.getElementById('app');

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v;
      else if (k in n && typeof v !== 'string') n[k] = v;
      else n.setAttribute(k, v);
    }
    n.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
    return n;
  }
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('navilights.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('navilights.' + k, JSON.stringify(v)); } catch { /* tryb prywatny */ } }
  };
  const topicOf = s => TOPICS.find(t => t.id === s.topic);
  const plural = (n, a, b, c) => n + ' ' + (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);

  let cleanup = [];
  const onLeave = f => cleanup.push(f);
  function mount(tab, ...nodes) {
    cleanup.forEach(f => f()); cleanup = [];
    app.replaceChildren(...nodes);
    document.querySelectorAll('[data-tab]').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  // Rysuje od razu, przy zmianie rozmiaru i, gdy trzeba, w pętli animacji.
  function live(draw, moving) {
    let raf = 0, stop = false;
    const tick = t => { raf = 0; if (stop) return; draw(t); if (moving()) ask(); };
    const ask = () => { if (!raf && !stop) raf = requestAnimationFrame(tick); };
    addEventListener('resize', ask); ask();
    onLeave(() => { stop = true; cancelAnimationFrame(raf); removeEventListener('resize', ask); });
    return ask;
  }
  const deg = b => { b = Math.round(G.norm(b)); const a = Math.abs(b); return a === 0 ? '0°, wprost od dziobu' : a === 180 ? '180°, wprost od rufy' : a + '° z ' + (b > 0 ? 'prawej' : 'lewej') + ' burty'; };
  const dot = c => el('span', { class: 'dot', style: 'background:' + COLORS[c][1] });
  const ARCS = { mast: '225°', stbd: '112,5°', port: '112,5°', stern: '135°', all: '360°' };

  /* ================= PODSTAWY ================= */
  function basics() {
    const L = (color, arc) => ({ lights: [{ p: [0, 0, 1], color, arc }], shapes: [] });
    const arcs = [
      [L('W', 'mast'), 'Światło masztowe', 'Białe, 225°. Od kierunku prosto w przód do 22,5° poza trawers każdej burty.'],
      [{ lights: [L('G', 'stbd').lights[0], L('R', 'port').lights[0]] }, 'Światła burtowe', 'Zielone na prawej, czerwone na lewej burcie. Każde 112,5°, od dziobu do 22,5° poza trawers.'],
      [L('W', 'stern'), 'Światło rufowe', 'Białe, 135°. Po 67,5° od kierunku prosto w tył na każdą burtę.'],
      [L('Y', 'stern'), 'Światło holowania', 'Żółte, o tym samym sektorze co światło rufowe. Umieszczone nad nim.'],
      [L('R', 'all'), 'Światło widoczne dookoła widnokręgu', 'Pełne 360°. Białe, czerwone, zielone lub żółte, zależnie od znaczenia.']
    ];
    const signs = [
      [['ball'], 'Kula', 'Statek na kotwicy'], [['ball', 'ball'], 'Dwie kule w pionie', 'Nie odpowiada za swoje ruchy'],
      [['ball', 'ball', 'ball'], 'Trzy kule w pionie', 'Na mieliźnie'], [['ball', 'diamond', 'ball'], 'Kula, romb, kula', 'Ograniczona zdolność manewrowa'],
      [['cylinder'], 'Walec', 'Ograniczony swym zanurzeniem'], [['diamond'], 'Romb', 'Zespół holowniczy dłuższy niż 200 m'],
      [['bicone'], 'Dwa stożki złączone wierzchołkami', 'Zajęty połowem'], [['coneDown'], 'Stożek wierzchołkiem w dół', 'Pod żaglami z pracującym silnikiem'],
      [['coneUp'], 'Stożek wierzchołkiem w górę', 'Kierunek narzędzia połowu wystawionego ponad 150 m'], [['flagA'], 'Replika flagi „A”', 'Prace nurkowe z małej jednostki']
    ];
    const vis = [['Masztowe', 6, '5 (3 poniżej 20 m)', 2], ['Burtowe', 3, 2, 1], ['Rufowe', 3, 2, 2], ['Holowania', 3, 2, 2], ['Dookoła widnokręgu', 3, 2, 2]];
    const draws = [];
    const cv = (cls, f) => { const c = el('canvas', { 'aria-hidden': 'true', class: cls }); draws.push(() => f(c)); return c; };
    mount('podstawy', el('div', { class: 'page' },
      el('h1', {}, 'Podstawy świateł i znaków'),
      el('p', {}, 'Każde światło świeci tylko w swoim sektorze. To, co widzisz, zależy więc od tego, z której strony patrzysz. Dziób na schematach jest u góry.'),
      el('h2', {}, 'Sektory świateł'),
      el('div', { class: 'arcs' }, arcs.map(([s, n, d]) => el('div', {}, cv('', c => R.sectors(c, s, null)), el('div', {}, el('h3', {}, n), el('p', {}, d))))),
      el('h2', {}, 'Trzy zasady odczytu'),
      el('ul', { class: 'plain' },
        el('li', {}, 'Widzisz zielone: patrzysz na prawą burtę, dziób masz po prawej. Widzisz czerwone: patrzysz na lewą burtę, dziób masz po lewej. Widzisz oba: statek idzie na Ciebie.'),
        el('li', {}, '„W drodze” znaczy: nie stoi na kotwicy, nie jest przycumowany do lądu ani nie stoi na mieliźnie. Statek w drodze może się jednak nie posuwać po wodzie i część jednostek nie pokazuje wtedy świateł burtowych i rufowego.'),
        el('li', {}, 'Światła pokazuje się od zachodu do wschodu słońca oraz w dzień przy ograniczonej widzialności. Znaki pokazuje się w dzień.')),
      el('h2', {}, 'Znaki dzienne'),
      el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Znak'), el('th', {}, 'Opis'), el('th', {}, 'Znaczenie'))),
        el('tbody', {}, signs.map(([k, n, m]) => el('tr', {}, el('td', {}, cv('', c => R.icon(c, k))), el('td', {}, n), el('td', {}, m)))))),
      el('h2', {}, 'Najmniejsza widzialność świateł w milach morskich (prawidło 22)'),
      el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Światło'), el('th', { class: 'num' }, '50 m i więcej'), el('th', { class: 'num' }, 'od 12 do 50 m'), el('th', { class: 'num' }, 'poniżej 12 m'))),
        el('tbody', {}, vis.map(r => el('tr', {}, r.map((v, i) => el('td', { class: i ? 'num' : '' }, String(v)))))))),
      el('p', { style: 'margin-top:28px' }, el('a', { href: '#/nauka/' + S[0].id }, 'Przejdź do nauki: ' + S[0].name))));
    live(() => draws.forEach(f => f()), () => false);
  }

  /* ================= NAUKA ================= */
  const view = { beta: 35, mode: 'night', zoom: 1, silhouette: true, labels: innerWidth > 620, spin: false };
  let maxLevel = 3, listScroll = 0;

  function learn(id) {
    const s = byId[id] || byId[store.get('last', S[0].id)] || S[0];
    store.set('last', s.id);
    const done = new Set(store.get('done', []));
    const shown = S.filter(x => x.level <= maxLevel || x.id === s.id);
    const pos = shown.indexOf(s);
    view.spin = false;

    const levelSel = el('select', { 'aria-label': 'Poziom trudności', onchange: e => { maxLevel = +e.target.value; learn(s.id); } },
      [[1, 'Tylko łatwe'], [2, 'Łatwe i średnie'], [3, 'Wszystkie poziomy']].map(([v, t]) => el('option', { value: String(v), selected: v === maxLevel }, t)));
    const list = el('aside', { class: 'list' }, el('div', { class: 'filter' }, levelSel, el('p', { class: 'small muted' }, 'Opanowane: ' + S.filter(x => done.has(x.id)).length + ' z ' + S.length)),
      TOPICS.map(t => { const xs = shown.filter(x => x.topic === t.id); return xs.length ? [el('h2', {}, t.name), el('nav', { 'aria-label': t.name }, xs.map(x => el('a', { href: '#/nauka/' + x.id, class: done.has(x.id) ? 'done' : '', 'aria-current': x === s ? 'true' : null }, el('span', {}, x.name), el('span', { class: 'lvl' }, LEVELS[x.level]))))] : []; }));
    const pick = el('select', { 'aria-label': 'Wybierz jednostkę', onchange: e => { location.hash = '#/nauka/' + e.target.value; } },
      TOPICS.map(t => el('optgroup', { label: t.name }, S.filter(x => x.topic === t.id).map(x => el('option', { value: x.id, selected: x === s }, x.name + ' (' + LEVELS[x.level].toLowerCase() + ')')))));

    const cv = el('canvas', { class: 'scene drag', role: 'img' }), sec = el('canvas', { class: 'sectors', 'aria-hidden': 'true' });
    const slider = el('input', { type: 'range', min: '-180', max: '180', step: '1', id: 'kat', oninput: e => set({ beta: +e.target.value, spin: false }) });
    const zoom = el('input', { type: 'range', min: '0.4', max: '2.4', step: '0.1', id: 'zoom', oninput: e => set({ zoom: +e.target.value }) });
    const bearing = el('strong');
    const toggles = {};
    const toggle = (key, text, f) => (toggles[key] = el('button', { type: 'button', onclick: f }, text));
    const lights = el('ul', { class: 'lights' });

    const quick = [['Dziób', 0], ['Prawa burta', 90], ['Rufa', 180], ['Lewa burta', -90]].map(([t, b]) => el('button', { type: 'button', onclick: () => set({ beta: b, spin: false }) }, t));
    const isDone = done.has(s.id);
    const shapeText = () => { const m = new Map(); s.shapes.forEach(q => m.set(q.kind, (m.get(q.kind) || 0) + 1)); return [...m].map(([k, n]) => SHAPES[k] + (n > 1 ? ' × ' + n : '')).join(', '); };
    const vertical = s.shapes.filter(q => Math.abs(q.p[0] - s.shapes[0].p[0]) < 1 && Math.abs(q.p[1]) < 1).map(q => q.kind);
    const icon = s.shapes.length && s.shapes.every(q => Math.abs(q.p[0] - s.shapes[0].p[0]) < 1 && Math.abs(q.p[1]) < 1) ? el('canvas', { 'aria-hidden': 'true', style: 'height:' + (26 + 34 * vertical.length) + 'px' }) : null;

    mount('nauka', el('div', { class: 'learn' }, list, el('div', { class: 'work' },
      el('div', { class: 'mobile-pick' }, pick),
      el('div', { class: 'head' }, el('div', {}, el('h1', {}, s.name), el('p', { class: 'muted' }, topicOf(s).name + ' · ' + (/^Z/.test(s.rule) ? s.rule : 'Prawidło ' + s.rule) + ' · ' + LEVELS[s.level])),
        el('div', { class: 'row' }, el('button', { type: 'button', disabled: pos === 0, onclick: () => { location.hash = '#/nauka/' + shown[pos - 1].id; } }, 'Poprzedni'), el('button', { type: 'button', disabled: pos === shown.length - 1, onclick: () => { location.hash = '#/nauka/' + shown[pos + 1].id; } }, 'Następny'))),
      el('div', { class: 'stage' }, cv),
      el('div', { class: 'controls' }, sec, el('div', { class: 'stack' },
        el('div', {}, el('div', { class: 'bearing' }, el('label', { for: 'kat' }, 'Skąd patrzysz (kąt od dziobu statku)'), bearing), slider),
        el('div', { class: 'row' }, quick, toggle('spin', 'Obracaj', () => set({ spin: !view.spin }))),
        el('div', { class: 'row' }, toggle('night', 'Noc', () => set({ mode: 'night' })), toggle('day', 'Dzień', () => set({ mode: 'day' })), toggle('labels', 'Podpisy', () => set({ labels: !view.labels })), toggle('silhouette', 'Sylwetka nocą', () => set({ silhouette: !view.silhouette }))),
        el('div', { class: 'row', style: 'flex-wrap:nowrap' }, el('label', { for: 'zoom' }, 'Zbliżenie'), zoom))),
      el('div', { class: 'info' },
        el('div', {}, el('section', {}, el('h2', {}, 'Jak rozpoznać'), el('p', {}, s.desc), s.note && el('p', { class: 'muted small' }, s.note), el('p', { class: 'tip' }, s.tip)),
          el('section', {}, el('h2', {}, 'Łatwo pomylić z'), el('div', { class: 'similar' }, s.similar.map(x => el('a', { href: '#/nauka/' + x }, byId[x].name)))),
          el('section', {}, el('button', { type: 'button', 'aria-pressed': String(isDone), onclick: () => { isDone ? done.delete(s.id) : done.add(s.id); store.set('done', [...done]); learn(s.id); } }, isDone ? 'Opanowane ✓' : 'Oznacz jako opanowane'))),
        el('div', {}, el('section', {}, el('h2', {}, 'Światła'), lights),
          el('section', {}, el('h2', {}, 'Znak dzienny'), s.shapes.length ? el('div', { class: 'shapes' }, icon, el('p', {}, shapeText())) : el('p', { class: 'muted' }, s.id.startsWith('tow') ? 'Przy zespole do 200 m nie jest wymagany.' : 'Przepisy nie przewidują znaku dziennego.')))))));
    list.scrollTop = listScroll;
    list.addEventListener('scroll', () => { listScroll = list.scrollTop; });
    list.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    listScroll = list.scrollTop;

    let prev = 0, listed = '';
    function sync() {
      slider.value = view.beta; zoom.value = view.zoom; bearing.textContent = deg(view.beta);
      slider.setAttribute('aria-valuetext', deg(view.beta));
      const on = { spin: view.spin, night: view.mode === 'night', day: view.mode === 'day', labels: view.labels, silhouette: view.silhouette };
      Object.entries(on).forEach(([k, v]) => toggles[k].setAttribute('aria-pressed', String(v)));
      toggles.silhouette.disabled = view.mode === 'day';
      const key = s.lights.map(l => G.lit(l.arc, view.beta) ? 1 : 0).join('');
      if (key !== listed) {
        listed = key;
        const rows = [];
        s.lights.forEach(l => { const last = rows.find(r => r.l.label === l.label && r.l.color === l.color); last ? last.n++ : rows.push({ l, n: 1 }); });
        lights.replaceChildren(...rows.map(({ l, n }) => { const v = G.lit(l.arc, view.beta); return el('li', { class: v ? '' : 'off' }, dot(l.color), el('span', {}, l.label[0].toUpperCase() + l.label.slice(1) + (n > 1 ? ' × ' + n : '') + ', ' + COLORS[l.color][0] + ', ' + ARCS[l.arc]), el('span', { class: 'state' }, v ? 'widoczne' : 'poza sektorem')); }));
        const seen = G.visible(s, view.beta, 'night').map(l => COLORS[l.color][0]).join(', ');
        cv.setAttribute('aria-label', 'Symulacja: ' + s.name + '. Widoczne światła: ' + (seen || 'brak'));
      }
    }
    const redraw = live(t => {
      if (view.spin && prev) { view.beta = G.norm(view.beta + Math.min(t - prev, 60) * .025); sync(); }
      prev = view.spin ? t : 0;
      R.scene(cv, s, { ...view, time: t }); R.sectors(sec, s, view.beta);
      if (icon) R.icon(icon, vertical);
    }, () => view.spin || (view.mode === 'night' && R.animated(s)));
    function set(p) { Object.assign(view, p); view.beta = G.norm(view.beta); sync(); redraw(); }

    let from = null;
    cv.addEventListener('pointerdown', e => { from = [e.clientX, view.beta]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (from) set({ beta: from[1] + (e.clientX - from[0]) * .4, spin: false }); });
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { from = null; }));
    const aim = e => { const b = sec.getBoundingClientRect(); set({ beta: Math.round(Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) / G.RAD), spin: false }); };
    sec.addEventListener('pointerdown', e => { sec.setPointerCapture(e.pointerId); aim(e); });
    sec.addEventListener('pointermove', e => { if (e.buttons) aim(e); });
    sync();
  }

  /* ================= SPRAWDZIAN ================= */
  const TYPES = { name: 'Rozpoznaj statek po światłach lub znaku', pick: 'Wskaż obraz pasujący do nazwy', aspect: 'Określ, którą stronę statku widzisz' };
  const VIEWS = { night: 'Światła (noc)', day: 'Znaki (dzień)', mixed: 'Światła i znaki' };
  const newSeed = () => Math.random().toString(36).slice(2, 7).toUpperCase();
  let running = false;

  function setup() {
    running = false;
    const d = { name: '', seed: newSeed(), count: 15, topics: TOPICS.map(t => t.id), maxLevel: 2, view: 'mixed', types: Object.keys(TYPES), style: 'practice', limit: 0, pass: 75, ...store.get('cfg', {}), seed: newSeed() };
    const err = el('p', { class: 'err', role: 'alert' });
    const boxes = (name, items, sel) => items.map(([v, t]) => el('label', { class: 'opt' }, el('input', { type: 'checkbox', name, value: v, checked: sel.includes(v) }), t));
    const radios = (name, items, sel) => items.map(([v, t]) => el('label', { class: 'opt' }, el('input', { type: 'radio', name, value: v, checked: v === sel }), t));
    const select = (name, items, sel) => el('select', { name, id: name }, items.map(([v, t]) => el('option', { value: String(v), selected: v === sel }, t)));
    const field = (id, text, node) => el('div', {}, el('label', { class: 'lab', for: id }, text), node);
    const hist = store.get('history', []);

    const form = el('form', { class: 'cfg', onsubmit: e => {
      e.preventDefault();
      const f = new FormData(form);
      const cfg = { name: f.get('name').trim(), seed: (f.get('seed').trim() || newSeed()).toUpperCase(), count: +f.get('count'), topics: TOPICS.map(t => t.id).filter(t => f.getAll('topics').includes(t)), maxLevel: +f.get('maxLevel'), view: f.get('view'), types: Object.keys(TYPES).filter(t => f.getAll('types').includes(t)), style: f.get('style'), limit: +f.get('limit'), pass: +f.get('pass') };
      if (!cfg.topics.length) { err.textContent = 'Zaznacz co najmniej jeden temat.'; return; }
      if (!cfg.types.length) { err.textContent = 'Zaznacz co najmniej jeden rodzaj pytań.'; return; }
      const qs = Q.generate(cfg);
      if (qs.length < cfg.count) { err.textContent = 'Dla tych ustawień nie da się ułożyć pytań. Zaznacz więcej tematów, wyższy poziom albo inny rodzaj pytań.'; return; }
      store.set('cfg', { ...cfg, seed: undefined });
      run(cfg, qs);
    } },
      el('fieldset', {}, el('legend', {}, 'Tematy, od najłatwiejszych'), boxes('topics', TOPICS.map(t => [t.id, t.name]), d.topics)),
      el('div', {}, el('fieldset', {}, el('legend', {}, 'Tryb'), radios('style', [['practice', 'Ćwiczenie: omówienie po każdej odpowiedzi'], ['exam', 'Egzamin: wynik dopiero na końcu']], d.style)),
        el('fieldset', { style: 'margin-top:22px' }, el('legend', {}, 'Zakres'), radios('view', Object.entries(VIEWS), d.view))),
      el('fieldset', { class: 'wide' }, el('legend', {}, 'Rodzaje pytań'), boxes('types', Object.entries(TYPES), d.types)),
      el('div', { class: 'pair' }, field('maxLevel', 'Poziom', select('maxLevel', [[1, 'Łatwy'], [2, 'Do średniego'], [3, 'Do trudnego']], d.maxLevel)), field('count', 'Liczba pytań', select('count', [10, 15, 20, 30, 40].map(n => [n, String(n)]), d.count))),
      el('div', { class: 'pair' }, field('limit', 'Czas na pytanie', select('limit', [[0, 'Bez limitu'], [20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']], d.limit)), field('pass', 'Próg zaliczenia', select('pass', [50, 60, 75, 80, 90].map(n => [n, n + '%']), d.pass))),
      field('name', 'Imię i nazwisko lub numer albumu (nieobowiązkowe)', el('input', { type: 'text', name: 'name', id: 'name', value: d.name, autocomplete: 'off', maxlength: '80' })),
      el('div', {}, field('seed', 'Kod zestawu', el('input', { type: 'text', name: 'seed', id: 'seed', value: d.seed, autocomplete: 'off', maxlength: '20' })), el('p', { class: 'small muted', style: 'margin-top:6px' }, 'Podaj grupie ten sam kod i te same ustawienia, a wszyscy dostaną identyczne pytania.')),
      el('div', { class: 'wide row' }, el('button', { class: 'main', type: 'submit' }, 'Rozpocznij sprawdzian'), err));

    mount('sprawdzian', el('div', { class: 'page' }, el('h1', {}, 'Sprawdzian'), el('p', { class: 'muted' }, 'Ułóż zestaw pytań i sprawdź, czy rozpoznajesz statki po światłach i znakach.'), form,
      hist.length ? [el('h2', {}, 'Ostatnie wyniki na tym urządzeniu'), el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, ['Data', 'Student', 'Kod', 'Tryb'].map(t => el('th', {}, t)), el('th', { class: 'num' }, 'Wynik'))),
        el('tbody', {}, hist.map(x => el('tr', {}, el('td', {}, new Date(x.t).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })), el('td', {}, x.name || 'bez podpisu'), el('td', {}, x.seed), el('td', {}, x.style === 'exam' ? 'Egzamin' : 'Ćwiczenie'), el('td', { class: 'num' }, x.ok + '/' + x.n + ' (' + Math.round(100 * x.ok / x.n) + '%)')))))),
        el('p', { style: 'margin-top:12px' }, el('button', { type: 'button', onclick: () => { store.set('history', []); setup(); } }, 'Wyczyść wyniki'))] : null));
  }

  const question = q => q.type === 'aspect' ? 'Nocą obserwujesz statek posuwający się po wodzie. Którą jego stronę widzisz?'
    : q.type === 'pick' ? (q.mode === 'day' ? 'Który obraz przedstawia: ' : 'Które światła pokazuje: ') + lower(byId[q.scenario].name) + '?'
      : q.mode === 'day' ? 'Jaki to statek? Rozpoznaj go po znaku dziennym.' : 'Jaki to statek? Rozpoznaj go po światłach.';
  const lower = t => t[0].toLowerCase() + t.slice(1);
  const optText = (q, i) => q.type === 'aspect' ? Q.ASPECTS[q.options[i]] : byId[q.options[i]].name;
  const sceneOpt = q => ({ beta: q.beta, mode: q.mode, autofit: true, silhouette: false, labels: false });
  const altText = (s, b, mode) => (mode === 'day' ? 'Znaki: ' + s.shapes.map(x => SHAPES[x.kind]) : 'Światła od góry: ' + G.visible(s, b, 'night').sort((x, y) => y.p[2] - x.p[2]).map(l => COLORS[l.color][0] + (l.flash ? ' błyskowe' : ''))).replace(/,/g, ', ');

  function run(cfg, qs) {
    running = true;
    const given = [], started = Date.now();
    let i = 0;
    function show() {
      const q = qs[i], s = byId[q.scenario], draws = [], anim = [];
      const canvas = (sc, cls) => { const c = el('canvas', { class: cls, role: 'img', 'aria-label': altText(sc, q.beta, q.mode) }); draws.push([c, sc]); if (q.mode === 'night' && R.animated(sc)) anim.push(sc); return c; };
      const clock = el('span'), after = el('div', { 'aria-live': 'polite' });
      let redraw = () => {}, locked = false, deadline = cfg.limit ? Date.now() + cfg.limit * 1000 : 0, timer = 0;
      const buttons = q.options.map((o, k) => {
        const b = el('button', { type: 'button', class: q.type === 'pick' ? 'pic' : '', onclick: () => answer(k) });
        if (q.type === 'pick') b.append(canvas(byId[o], ''), el('b', {}, String(k + 1))); else b.append(el('b', {}, String(k + 1)), el('span', {}, optText(q, k)));
        return b;
      });
      const nextBtn = () => el('button', { class: 'main', type: 'button', onclick: next }, i + 1 < qs.length ? 'Następne pytanie' : 'Pokaż wynik');
      function next() { i++; i < qs.length ? show() : finish(); }
      function answer(k) {
        if (locked) return;
        locked = true; clearInterval(timer); given[i] = k;
        if (cfg.style === 'exam') { next(); return; }
        const mark = (n, cls, t) => { buttons[n].classList.add(cls); buttons[n].append(el('span', { class: 'mark' }, t)); };
        buttons.forEach(b => { b.disabled = true; });
        mark(q.answer, 'right', 'Poprawna');
        if (k !== q.answer && k >= 0) mark(k, 'wrong', 'Twoja odpowiedź');
        redraw();
        const nb = nextBtn();
        after.replaceChildren(el('div', { class: 'fb' }, el('strong', {}, k === q.answer ? 'Dobrze.' : k < 0 ? 'Czas minął.' : 'Niepoprawnie.'), explain(q)), el('div', { class: 'next' }, nb));
        nb.focus({ preventScroll: true });
        after.scrollIntoView({ block: 'nearest' });
      }
      mount('sprawdzian', el('div', { class: 'quiz' },
        el('div', { class: 'qbar' }, el('span', {}, 'Pytanie ' + (i + 1) + ' z ' + qs.length), clock, el('button', { type: 'button', onclick: () => { if (qs.length) { setup(); } } }, 'Przerwij')),
        el('div', { class: 'prog' }, el('i', { style: 'width:' + 100 * i / qs.length + '%' })),
        el('h1', { tabindex: '-1' }, question(q)),
        q.type !== 'pick' && canvas(s, 'scene'),
        el('div', { class: 'answers' + (q.type === 'pick' ? ' pics' : '') }, buttons), after));
      scrollTo(0, 0);
      redraw = live(t => draws.forEach(([c, sc]) => R.scene(c, sc, { ...sceneOpt(q), silhouette: locked, labels: locked && q.type !== 'pick' && innerWidth > 620, time: t })), () => anim.length > 0);
      if (deadline) {
        const tick = () => { const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); clock.textContent = 'Zostało ' + left + ' s'; if (!left) answer(-1); };
        timer = setInterval(tick, 250); tick();
      }
      const keys = e => { if (e.key >= '1' && e.key <= '4' && !e.ctrlKey && !e.metaKey && !e.altKey) answer(+e.key - 1); };
      addEventListener('keydown', keys);
      onLeave(() => { clearInterval(timer); removeEventListener('keydown', keys); });
    }
    function finish() {
      running = false;
      const ok = qs.filter((q, k) => given[k] === q.answer).length;
      store.set('history', [{ t: Date.now(), name: cfg.name, seed: cfg.seed, style: cfg.style, ok, n: qs.length }, ...store.get('history', [])].slice(0, 30));
      results(cfg, qs, given, ok, Math.round((Date.now() - started) / 1000));
    }
    show();
  }

  function explain(q) {
    const s = byId[q.scenario];
    if (q.type === 'aspect') return el('p', {}, { bow: 'Widać oba światła burtowe naraz, więc statek idzie wprost na Ciebie.', stbd: 'Zielone światło burtowe oznacza prawą burtę. Dziób statku jest po Twojej prawej stronie.', port: 'Czerwone światło burtowe oznacza lewą burtę. Dziób statku jest po Twojej lewej stronie.', stern: 'Nie widać świateł burtowych ani masztowych, a świeci światło rufowe, więc patrzysz na rufę.' }[q.options[q.answer]] + ' Na obrazie: ' + lower(s.name) + '.');
    return el('div', {}, el('p', {}, el('strong', {}, s.name + '. '), s.desc), el('p', { class: 'muted small' }, (/^Z/.test(s.rule) ? s.rule : 'Prawidło ' + s.rule) + ' · obserwacja: ' + deg(q.beta) + '. ', el('a', { href: '#/nauka/' + s.id, target: '_blank', rel: 'noopener', class: 'noprint' }, 'Zobacz w module nauki')));
  }

  function results(cfg, qs, given, ok, secs) {
    const pct = Math.round(100 * ok / qs.length), passed = 100 * ok / qs.length >= cfg.pass, draws = [];
    const by = TOPICS.map(t => { const k = qs.map((q, n) => n).filter(n => byId[qs[n].scenario].topic === t.id); return [t.name, k.filter(n => given[n] === qs[n].answer).length, k.length]; }).filter(x => x[2]);
    const bad = qs.map((q, n) => n).filter(n => given[n] !== qs[n].answer);
    const time = Math.floor(secs / 60) + ' min ' + secs % 60 + ' s';
    const csv = () => {
      const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      const rows = [['Student', 'Kod zestawu', 'Data', 'Wynik', 'Procent', 'Czas'], [cfg.name, cfg.seed, new Date().toLocaleString('pl-PL'), ok + ' z ' + qs.length, pct + '%', time], [], ['Nr', 'Pytanie', 'Statek', 'Odpowiedź', 'Poprawna odpowiedź', 'Ocena'],
        ...qs.map((q, n) => [n + 1, question(q), byId[q.scenario].name, given[n] >= 0 ? optText(q, given[n]) : 'brak', optText(q, q.answer), given[n] === q.answer ? 'dobrze' : 'źle'])];
      const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      const a = el('a', { href: url, download: 'navilights-' + cfg.seed.replace(/[^\w-]/g, '_') + '.csv' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    mount('sprawdzian', el('div', { class: 'page' },
      el('h1', {}, passed ? 'Zaliczone' : 'Niezaliczone'),
      el('p', { class: 'score' }, pct + '%'),
      el('p', {}, plural(ok, 'poprawna odpowiedź', 'poprawne odpowiedzi', 'poprawnych odpowiedzi') + ' na ' + qs.length + '. Próg zaliczenia: ' + cfg.pass + '%. Czas: ' + time + '.'),
      el('p', { class: 'muted' }, (cfg.name ? cfg.name + ' · ' : '') + 'kod zestawu ' + cfg.seed + ' · ' + new Date().toLocaleDateString('pl-PL')),
      el('div', { class: 'row noprint', style: 'margin-top:18px' }, el('button', { class: 'main', type: 'button', onclick: setup }, 'Nowy sprawdzian'), el('button', { type: 'button', onclick: () => run(cfg, qs) }, 'Powtórz ten zestaw'), el('button', { type: 'button', onclick: csv }, 'Pobierz wynik (CSV)'), el('button', { type: 'button', onclick: () => print() }, 'Drukuj')),
      el('h2', {}, 'Wynik według tematów'),
      el('table', {}, el('tbody', {}, by.map(([n, a, b]) => el('tr', {}, el('td', {}, n), el('td', { class: 'num' }, a + ' z ' + b))))),
      el('h2', {}, bad.length ? 'Do powtórzenia' : 'Wszystkie odpowiedzi poprawne'),
      bad.map(n => { const q = qs[n], c = el('canvas', { role: 'img', 'aria-label': altText(byId[q.scenario], q.beta, q.mode) }); draws.push([c, q]);
        return el('div', { class: 'review' }, c, el('div', {}, el('p', { class: 'muted small' }, 'Pytanie ' + (n + 1)), el('p', {}, question(q)), el('p', {}, 'Twoja odpowiedź: ' + (given[n] >= 0 ? optText(q, given[n]) : 'brak')), q.type === 'aspect' && el('p', {}, 'Poprawna: ' + optText(q, q.answer)), explain(q))); })));
    scrollTo(0, 0);
    live(t => draws.forEach(([c, q]) => R.scene(c, byId[q.scenario], { ...sceneOpt(q), silhouette: true, time: t })), () => draws.some(([, q]) => q.mode === 'night' && R.animated(byId[q.scenario])));
  }

  addEventListener('beforeunload', e => { if (running) e.preventDefault(); });
  function route() {
    const [, tab, id] = location.hash.split('/');
    running = false;
    if (tab === 'podstawy') basics(); else if (tab === 'sprawdzian') setup(); else learn(id);
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
})();
