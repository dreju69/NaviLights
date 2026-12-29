/* Baza jednostek: światła i znaki wg części C COLREG (wydanie ujednolicone 2018). */
(function (root) {
  'use strict';
  const NL = root.NL = root.NL || {};
  const M = NL.models, place = NL.place, spar = NL.spar;

  NL.COLORS = { W: ['białe', '#fff6dc'], R: ['czerwone', '#ff3b30'], G: ['zielone', '#1fe07a'], Y: ['żółte', '#ffc21f'] };
  NL.SHAPES = { ball: 'kula', diamond: 'romb', cylinder: 'walec', coneUp: 'stożek wierzchołkiem w górę', coneDown: 'stożek wierzchołkiem w dół', bicone: 'dwa stożki złączone wierzchołkami', flagA: 'sztywna replika flagi „A”' };
  NL.LEVELS = { 1: 'Łatwy', 2: 'Średni', 3: 'Trudny' };
  NL.TOPICS = [
    { id: 'power', name: 'Statki o napędzie mechanicznym', rule: 'Prawidło 23' },
    { id: 'sail', name: 'Statki żaglowe i wiosłowe', rule: 'Prawidło 25' },
    { id: 'anchor', name: 'Na kotwicy i na mieliźnie', rule: 'Prawidło 30' },
    { id: 'pilot', name: 'Statki pilotowe', rule: 'Prawidło 29' },
    { id: 'restricted', name: 'Ograniczenia manewrowe i zanurzenie', rule: 'Prawidła 27 i 28' },
    { id: 'fishing', name: 'Statki zajęte połowem', rule: 'Prawidło 26, załącznik II' },
    { id: 'tow', name: 'Holowanie i pchanie', rule: 'Prawidło 24' }
  ];

  /* --- budowanie świateł i znaków --- */
  const lt = (p, color, arc, label, flash) => ({ p, color, arc, label, flash });
  const mast = (p, label = 'światło masztowe') => lt(p, 'W', 'mast', label);
  const sides = (x, y, z, who = '') => [lt([x, y, z], 'G', 'stbd', 'światło burtowe prawe' + who), lt([x, -y, z], 'R', 'port', 'światło burtowe lewe' + who)];
  const sidesAt = (dx, dy, x, y, z, who) => sides(x, y, z, who).map(l => ({ ...l, p: [l.p[0] + dx, l.p[1] + dy, l.p[2]] }));
  const stern = (p, who = '') => lt(p, 'W', 'stern', 'światło rufowe' + who);
  const all = (p, color, label, flash) => lt(p, color, 'all', label, flash);
  const stack = (x, y, zs, colors, label) => zs.map((z, i) => all([x, y, z], colors[i], label));
  const sh = (kind, p) => ({ kind, p });
  const shapes = (x, y, zs, kinds) => zs.map((z, i) => sh(kinds[i], [x, y, z]));
  const line = (a, b, w = 0.3) => spar(a, b, w);
  const post = (x, z0, z1, y = 0, w = 0.3) => spar([x, y, z0], [x, y, z1], w);

  /* --- zestawy wspólne dla modeli --- */
  const cargo = {
    way: () => [mast([48, 0, 23], 'światło masztowe przednie'), mast([-36, 0, 35], 'światło masztowe tylne (wyższe)'), ...sides(-34, 9.5, 18), stern([-60, 0, 9.5])],
    anchor: () => [all([48, 0, 23], 'W', 'światło kotwiczne przednie (wyższe)'), all([-56.4, 0, 13], 'W', 'światło kotwiczne rufowe (niższe)')]
  };
  const work = {
    way: () => [mast([24, 0, 27], 'światło masztowe przednie'), mast([4, 0, 32.5], 'światło masztowe tylne (wyższe)'), ...sides(24, 6.2, 10.5), stern([-40, 0, 7])],
    anchor: () => [all([36, 0, 14], 'W', 'światło kotwiczne przednie (wyższe)'), all([-38, 0, 9], 'W', 'światło kotwiczne rufowe (niższe)')],
    rwr: () => stack(4, 0, [24.5, 21, 17.5], 'RWR', 'światła ograniczonej zdolności manewrowej'),
    bdb: () => shapes(4, 0, [24.5, 21, 17.5], ['ball', 'diamond', 'ball']),
    side: s => [...stack(4, 8 * s, [16.5, 13], 'RR', 'strona z przeszkodą'), ...stack(4, -8 * s, [16.5, 13], 'GG', 'strona wolna do przejścia')],
    sideDay: s => [...shapes(4, 8 * s, [16.5, 13], ['ball', 'ball']), ...shapes(4, -8 * s, [16.5, 13], ['diamond', 'diamond'])],
    yard: () => [line([4, -8, 17.6], [4, 8, 17.6])],
    post: () => [post(36, 6, 14)]
  };
  const tugMast = n => [19.5, 16.5, 13.5].slice(0, n).map(z => mast([46, 0, z], 'światła masztowe w linii pionowej'));
  const tugStern = () => [stern([37, 0, 6]), lt([37, 0, 8.2], 'Y', 'stern', 'światło holowania (nad rufowym)')];
  const towed = () => [...sidesAt(-35, 0, 20, 5.4, 4.8, ' obiektu holowanego'), stern([-58, 0, 5], ' obiektu holowanego')];
  const towParts = second => [place(M.tug(), 43), place(second, -35)];
  const cable = () => [line([36, 0, 4], [-12, 0, 2.5], 0.15)];
  const yacht = { side: () => sides(6.3, 0.7, 2.1), stern: () => stern([-7, 0, 2]) };
  const fish = {
    way: u => [...sides(4.5 * u, 2.5 * u, 6.6 * u), stern([-14 * u, 0, 4 * u])],
    trawl: u => stack(3 * u, 0, [16.5 * u, 14 * u], 'GW', 'światła trałującego (zielone nad białym)'),
    other: u => stack(3 * u, 0, [16.5 * u, 14 * u], 'RW', 'światła połowu (czerwone nad białym)'),
    extra: (c, label) => stack(3, 0, [11.5, 9.3], c, label),
    day: u => [sh('bicone', [3 * u, 0, 14.5 * u])]
  };

  /* family: warianty, których nie wolno zestawiać w jednym pytaniu,
     bo przepisy pozwalają im pokazać te same światła. */
  const S = [
    /* ---- NAPĘD MECHANICZNY ---- */
    { id: 'pdv50', topic: 'power', level: 1, family: 'power', rule: '23 a)', name: 'Statek o napędzie mechanicznym w drodze, 50 m lub dłuższy', way: true, sp: 4,
      parts: () => [M.cargo()], lights: cargo.way(),
      desc: 'Dwa światła masztowe: przednie niżej, tylne wyżej, a do tego światła burtowe i rufowe. Wzajemne położenie świateł masztowych od razu zdradza kierunek ruchu.',
      tip: 'Niższe światło masztowe zawsze wskazuje, w którą stronę statek płynie. Gdy oba są w jednej linii pionowej, statek idzie prosto na Ciebie.', similar: ['pdv49', 'cbd', 'tow1'] },
    { id: 'pdv49', topic: 'power', level: 1, family: 'power', rule: '23 a)', name: 'Statek o napędzie mechanicznym w drodze, krótszy niż 50 m', way: true, sp: 2.5,
      parts: () => [M.coaster()], lights: [mast([14.5, 0, 14]), ...sides(-10, 3.7, 9), stern([-22, 0, 5])],
      desc: 'Jedno światło masztowe, światła burtowe i rufowe. Drugie światło masztowe jest dozwolone, ale nieobowiązkowe.',
      tip: 'Jedno światło masztowe nie musi oznaczać małej jednostki: może mieć nawet 49 m.', similar: ['pdv50', 'pdv12', 'sail'] },
    { id: 'pdv12', topic: 'power', level: 1, family: 'power', rule: '23 d) i)', name: 'Statek o napędzie mechanicznym krótszy niż 12 m', way: true, sp: 1,
      parts: () => [M.motorboat()], lights: [all([-0.8, 0, 4.6], 'W', 'światło białe widoczne dookoła widnokręgu'), ...sides(4.1, 0.25, 2)],
      desc: 'Może zastąpić światło masztowe i rufowe jednym białym światłem widocznym dookoła widnokręgu. Światła burtowe pozostają, zwykle w jednej latarni.',
      tip: 'Od rufy wygląda jak zwykłe światło rufowe, z przodu jak statek krótszy niż 50 m.', similar: ['pdv49', 'pdv7', 'anchor49'] },
    { id: 'pdv7', topic: 'power', level: 2, family: 'power', rule: '23 d) ii)', name: 'Łódź motorowa krótsza niż 7 m, o prędkości do 7 węzłów', sp: 1,
      parts: () => [M.dinghy()], lights: [all([-1.5, 0, 2.6], 'W', 'światło białe widoczne dookoła widnokręgu')],
      desc: 'Wystarczy jedno białe światło widoczne dookoła widnokręgu. Światła burtowe powinna pokazywać, jeżeli jest to możliwe.',
      tip: 'Samotne białe światło ma wiele znaczeń: mała łódź, statek na kotwicy, światło rufowe albo łódź wiosłowa. Obserwuj, czy zmienia się jego namiar.', similar: ['anchor49', 'oars', 'pdv12'] },
    { id: 'hover', topic: 'power', level: 2, rule: '23 b)', name: 'Poduszkowiec w stanie bezwypornościowym', way: true, sp: 2,
      parts: () => [M.hovercraft()], lights: [mast([1, 0, 11.6]), all([1, 0, 9.3], 'Y', 'żółte światło błyskowe', 'quick'), ...sides(6, 4.9, 5), stern([-11.5, 0, 5.4])],
      desc: 'Światła statku o napędzie mechanicznym i dodatkowo żółte światło błyskowe widoczne dookoła widnokręgu, co najmniej 120 błysków na minutę.',
      tip: 'Żółte szybko błyska: „uwaga, szybko i z dużym dryfem”. W stanie wypornościowym żółtego światła nie pokazuje.', similar: ['wig', 'purse', 'pdv49'] },
    { id: 'wig', topic: 'power', level: 3, rule: '23 c)', name: 'Ekranoplan podczas startu, lądowania lub lotu blisko powierzchni', way: true, sp: 2,
      parts: () => [M.wig()], lights: [mast([1, 0, 9.8]), all([1, 0, 7.5], 'R', 'czerwone światło błyskowe o dużym natężeniu', 'quick'), ...sides(0, 8.8, 2.7), stern([-12, 0, 4.8])],
      desc: 'Światła statku o napędzie mechanicznym oraz czerwone światło błyskowe o dużym natężeniu, widoczne dookoła widnokręgu.',
      tip: 'Poduszkowiec błyska na żółto, ekranoplan na czerwono.', similar: ['hover', 'nucway'] },

    /* ---- ŻAGLOWE I WIOSŁOWE ---- */
    { id: 'sail', topic: 'sail', level: 1, family: 'sail', rule: '25 a)', name: 'Statek żaglowy w drodze', way: true, sp: 1.4,
      parts: () => [M.yacht()], lights: [...yacht.side(), yacht.stern()],
      desc: 'Tylko światła burtowe i rufowe. Brak światła masztowego odróżnia go od statku o napędzie mechanicznym.',
      tip: 'Widzisz samo czerwone lub samo zielone, bez białego powyżej? To najczęściej żagle.', similar: ['sailtri', 'sailrg', 'motorsail'] },
    { id: 'sailtri', topic: 'sail', level: 2, family: 'sail', rule: '25 b)', name: 'Statek żaglowy krótszy niż 20 m z latarnią kombinowaną na topie', way: true, sp: 1.4,
      parts: () => [M.yacht()], lights: [lt([1.7, .16, 18.2], 'G', 'stbd', 'latarnia kombinowana, sektor prawy'), lt([1.7, -.16, 18.2], 'R', 'port', 'latarnia kombinowana, sektor lewy'), lt([1.4, 0, 18.2], 'W', 'stern', 'latarnia kombinowana, sektor rufowy')],
      desc: 'Światła burtowe i rufowe połączone w jednej trójkolorowej latarni na szczycie masztu lub w jego pobliżu.',
      tip: 'Latarni kombinowanej nie wolno łączyć ze światłami czerwonym nad zielonym na topie.', similar: ['sail', 'sailrg'],
      note: 'Polski tekst w wydaniu z 2001 r. podaje granicę 12 m. Aktualna granica to 20 m.' },
    { id: 'sailrg', topic: 'sail', level: 2, family: 'sail', rule: '25 c)', name: 'Statek żaglowy z dodatkowymi światłami na topie masztu', way: true, sp: 1.5,
      parts: () => [M.yacht()], lights: [...stack(1.5, 0, [18.2, 16.4], 'RG', 'dodatkowe światła żaglowca (czerwone nad zielonym)'), ...yacht.side(), yacht.stern()],
      desc: 'Oprócz świateł burtowych i rufowego może pokazywać na topie dwa światła widoczne dookoła widnokręgu: czerwone nad zielonym.',
      tip: '„Czerwone nad zielonym: żeglarz nad mórz tonią zmiennym”. To zestaw nieobowiązkowy, więc spotkasz go rzadko.', similar: ['sail', 'trawl49', 'fish'] },
    { id: 'motorsail', topic: 'sail', level: 2, family: 'power', rule: '25 e)', name: 'Statek pod żaglami, używający jednocześnie silnika', way: true, sp: 1.7,
      parts: () => [M.yacht()], lights: [mast([1.9, 0, 11]), ...yacht.side(), yacht.stern()], shapes: [sh('coneDown', [4.6, 0, 6.4])],
      desc: 'W świetle przepisów jest statkiem o napędzie mechanicznym. W nocy pokazuje więc światło masztowe, a w dzień stożek wierzchołkiem w dół.',
      tip: 'Stożek „w dół”, jak śruba pod wodą. Mimo postawionych żagli nie korzysta z pierwszeństwa żaglowca.', similar: ['sail', 'pdv49', 'gear'] },
    { id: 'oars', topic: 'sail', level: 2, rule: '25 d)', family: 'lone', name: 'Łódź wiosłowa z latarką', sp: 1,
      parts: () => [M.rowboat()], lights: [all([-0.2, 0, 1.75], 'W', 'latarka lub latarnia, pokazywana w porę')],
      desc: 'Może pokazywać światła żaglowca. Jeżeli tego nie robi, ma pod ręką białe światło i pokazuje je odpowiednio wcześnie, żeby zapobiec zderzeniu. To samo dotyczy żaglówek krótszych niż 7 m.',
      tip: 'Białe światło, które nagle pojawia się nisko nad wodą, to często mała łódź.', similar: ['pdv7', 'anchor49'] },

    /* ---- KOTWICA I MIELIZNA ---- */
    { id: 'anchor49', topic: 'anchor', level: 1, family: 'anchor', rule: '30 b)', name: 'Statek na kotwicy, krótszy niż 50 m', sp: 2.6,
      parts: () => [M.coaster()], lights: [all([14.5, 0, 14], 'W', 'światło kotwiczne')], shapes: [sh('ball', [14.5, 0, 12.5])],
      desc: 'Jedno białe światło widoczne dookoła widnokręgu, a w dzień jedna kula w przedniej części statku.',
      tip: 'Jedna kula: kotwica. Dwie: nie odpowiada za swoje ruchy. Trzy w pionie: mielizna.', similar: ['pdv7', 'anchor50', 'oars'] },
    { id: 'anchor50', topic: 'anchor', level: 1, family: 'anchor', rule: '30 a) i c)', name: 'Statek na kotwicy, 50 m lub dłuższy', sp: 4, deckLights: true,
      parts: () => [M.cargo()], lights: cargo.anchor(), shapes: [sh('ball', [48, 0, 20])],
      desc: 'Dwa białe światła widoczne dookoła widnokręgu: wyższe na dziobie, niższe na rufie. Statek o długości 100 m lub większej ma też obowiązek oświetlić pokłady.',
      tip: 'Na kotwicy wyżej jest dziób, w drodze wyżej jest światło tylne. Na kotwicy nie ma świateł burtowych.', similar: ['pdv50', 'anchor49', 'aground'] },
    { id: 'aground', topic: 'anchor', level: 2, rule: '30 d)', name: 'Statek na mieliźnie, 50 m lub dłuższy', sp: 4,
      parts: () => [M.cargo()], lights: [...cargo.anchor(), ...stack(-36, 0, [34, 30], 'RR', 'światła mielizny (dwa czerwone)')], shapes: shapes(-36, 0, [34, 30, 26], ['ball', 'ball', 'ball']),
      desc: 'Światła kotwiczne odpowiednie do długości i dodatkowo dwa czerwone w linii pionowej. W dzień trzy kule w linii pionowej.',
      tip: 'Światła kotwiczne + „nie odpowiada za swoje ruchy” = mielizna.', similar: ['nuc', 'anchor50', 'mine'] },

    /* ---- PILOTOWE ---- */
    { id: 'pilot', topic: 'pilot', level: 1, rule: '29 a) i), ii)', name: 'Statek pilotowy na służbie, w drodze', way: true, sp: 1.5,
      parts: () => [M.pilot()], lights: [...stack(-1.4, 0, [9.4, 7.7], 'WR', 'światła pilotowe (białe nad czerwonym)'), ...sides(1.5, 1.9, 4.2), stern([-8, 0, 2.8])],
      desc: 'Na topie białe nad czerwonym, oba widoczne dookoła widnokręgu, oraz światła burtowe i rufowe. Światła masztowego nie pokazuje.',
      tip: '„Białe nad czerwonym: pilot przed portem ciemnym”. Biała czapka, czerwony nos.', similar: ['fish', 'pilotanchor'] },
    { id: 'pilotanchor', topic: 'pilot', level: 2, rule: '29 a) iii)', name: 'Statek pilotowy na służbie, na kotwicy', sp: 1.5,
      parts: () => [M.pilot()], lights: [...stack(-1.4, 0, [9.4, 7.7], 'WR', 'światła pilotowe (białe nad czerwonym)'), all([5.8, 0, 5.6], 'W', 'światło kotwiczne')], shapes: [sh('ball', [5.8, 0, 4.9])],
      desc: 'Światła pilotowe i dodatkowo światło, światła lub znak statku na kotwicy. Zamiast świateł burtowych i rufowego widać światło kotwiczne.',
      tip: 'Brak świateł burtowych z przodu mówi, że statek nie jest w drodze.', similar: ['pilot', 'anchor49'] },

    /* ---- OGRANICZENIA ---- */
    { id: 'nuc', topic: 'restricted', level: 1, rule: '27 a) i), ii)', name: 'Statek nieodpowiadający za swoje ruchy, nie posuwa się po wodzie', sp: 2.6,
      parts: () => [M.coaster()], lights: stack(-12, 0, [16, 13], 'RR', 'światła „nie odpowiadam za swoje ruchy”'), shapes: shapes(-12, 0, [16, 13], ['ball', 'ball']),
      desc: 'Dwa czerwone światła w linii pionowej, widoczne dookoła widnokręgu. W dzień dwie kule. Bez świateł burtowych i rufowego, bo statek nie posuwa się po wodzie.',
      tip: '„Czerwone nad czerwonym: kapitan bezradny nad sterem”. To nie jest sygnał wzywania pomocy.', similar: ['nucway', 'aground', 'cbd'] },
    { id: 'nucway', topic: 'restricted', level: 2, rule: '27 a) iii)', name: 'Statek nieodpowiadający za swoje ruchy, posuwa się po wodzie', way: true, sp: 4,
      parts: () => [M.cargo({ color: '#4b4238' })], lights: [...stack(-36, 0, [34, 30], 'RR', 'światła „nie odpowiadam za swoje ruchy”'), ...sides(-34, 9.5, 18), stern([-60, 0, 9.5])], shapes: shapes(-36, 0, [34, 30], ['ball', 'ball']),
      desc: 'Dwa czerwone w linii pionowej oraz światła burtowe i rufowe. Świateł masztowych nie pokazuje.',
      tip: 'Brak białych świateł masztowych to różnica względem statku ograniczonego swym zanurzeniem.', similar: ['nuc', 'cbd', 'ram'] },
    { id: 'cbd', topic: 'restricted', level: 2, rule: '28', name: 'Statek ograniczony swym zanurzeniem', way: true, sp: 3.6,
      parts: () => [M.cargo({ color: '#6b2a2a' })], lights: [...cargo.way(), ...stack(-33, 2.5, [32, 28.7, 25.4], 'RRR', 'trzy czerwone w linii pionowej')], shapes: [sh('cylinder', [-36, 0, 31])],
      desc: 'Światła statku o napędzie mechanicznym i dodatkowo trzy czerwone w linii pionowej, widoczne dookoła widnokręgu. W dzień walec. Prawidło mówi, że „może” je pokazywać.',
      tip: 'Trzy czerwone jak wysoki walec. Dwa czerwone: awaria, trzy czerwone: za głęboko.', similar: ['nucway', 'pdv50', 'ram'] },
    { id: 'ram', topic: 'restricted', level: 2, rule: '27 b) i)–iii)', name: 'Statek o ograniczonej zdolności manewrowej, posuwa się po wodzie', way: true, sp: 3.5,
      parts: () => [M.workship()], lights: [...work.way(), ...work.rwr()], shapes: work.bdb(),
      desc: 'Trzy światła w linii pionowej: czerwone, białe, czerwone. Do tego światła masztowe, burtowe i rufowe. W dzień kula, romb, kula. Tak pokazuje się np. statek układający kabel albo obsługujący oznakowanie nawigacyjne.',
      tip: 'Światła i znaki mają ten sam rytm: czerwone to kule, białe to romb.', similar: ['ramanchor', 'dredge', 'cbd'] },
    { id: 'ramanchor', topic: 'restricted', level: 3, rule: '27 b) iv)', name: 'Statek o ograniczonej zdolności manewrowej, na kotwicy', sp: 3.5,
      parts: () => [M.workship()], extra: work.post(), lights: [...work.anchor(), ...work.rwr()], shapes: [...work.bdb(), sh('ball', [36, 0, 12.8])],
      desc: 'Czerwone, białe, czerwone w linii pionowej oraz światła kotwiczne. W dzień kula, romb, kula i dodatkowo kula kotwiczna na dziobie.',
      tip: 'Szukaj osobnej kuli na dziobie. Nocą brak świateł burtowych przy obecnych białych światłach kotwicznych.', similar: ['ram', 'dredgeanchor'] },
    { id: 'dive', topic: 'restricted', level: 2, rule: '27 e)', name: 'Mała jednostka zajęta pracami nurkowymi', sp: 1.4,
      parts: () => [M.diveboat()], lights: stack(.4, 0, [8, 6.5, 5], 'RWR', 'światła prac nurkowych'), shapes: [sh('flagA', [-3.4, 0, 4.3])],
      desc: 'Gdy wielkość statku nie pozwala pokazać pełnego zestawu, wystarczą trzy światła: czerwone, białe, czerwone, a w dzień sztywna replika flagi „A” o wysokości co najmniej 1 m.',
      tip: 'Zwolnienie dla jednostek krótszych niż 12 m nie dotyczy prac nurkowych.', similar: ['ram', 'dredge'] },
    { id: 'dredge', topic: 'restricted', level: 3, rule: '27 d) i), ii)', name: 'Pogłębiarka z przeszkodą po jednej stronie, posuwa się po wodzie', way: true, sp: 3.5,
      parts: () => [M.workship({ color: '#3c5a4a' })], extra: work.yard(), lights: [...work.way(), ...work.rwr(), ...work.side(1)], shapes: [...work.bdb(), ...work.sideDay(1)],
      desc: 'Zestaw ograniczonej zdolności manewrowej oraz oznaczenie burt. Dwa czerwone światła lub dwie kule wskazują stronę z przeszkodą, dwa zielone lub dwa romby stronę wolną. Tutaj przeszkoda jest po prawej burcie.',
      tip: 'Zielone i romby: przejdź. Czerwone i kule: przeszkoda. Nie myl tych świateł ze światłami burtowymi.', similar: ['dredgeanchor', 'ram'] },
    { id: 'dredgeanchor', topic: 'restricted', level: 3, rule: '27 d) iii)', name: 'Pogłębiarka z przeszkodą po jednej stronie, na kotwicy', sp: 3.5,
      parts: () => [M.workship({ color: '#3c5a4a' })], extra: work.yard(), lights: [...work.rwr(), ...work.side(-1)], shapes: [...work.bdb(), ...work.sideDay(-1)],
      desc: 'Te same światła i znaki prac pogłębiarskich, ale zamiast, a nie oprócz, świateł i kuli kotwicznej. Tutaj przeszkoda jest po lewej burcie.',
      tip: 'Wyjątek wart zapamiętania: pogłębiarka z przeszkodą na kotwicy nie pokazuje świateł kotwicznych.', similar: ['dredge', 'ramanchor'] },
    { id: 'mine', topic: 'restricted', level: 3, rule: '27 f)', name: 'Statek zajęty oczyszczaniem z min, w drodze', way: true, sp: 3,
      parts: () => [M.minehunter()], lights: [mast([6, 0, 22], 'światło masztowe przednie'), mast([-12, 0, 26], 'światło masztowe tylne (wyższe)'), ...[[6, 0, 19], [6, 5.5, 16.8], [6, -5.5, 16.8]].map(p => all(p, 'G', 'trzy zielone światła oczyszczania z min')), ...sides(8, 3.8, 10), stern([-26.5, 0, 5.5])],
      shapes: [sh('ball', [6, 0, 19.6]), sh('ball', [6, 5.5, 16.4]), sh('ball', [6, -5.5, 16.4])],
      desc: 'Światła statku o napędzie mechanicznym i trzy zielone widoczne dookoła widnokręgu: jedno przy topie przedniego masztu i po jednym na końcach rei. W dzień trzy kule w tym samym układzie.',
      tip: 'Trójkąt zieleni oznacza: nie zbliżaj się na mniej niż 1000 m. Trzy kule w trójkącie to miny, w pionie mielizna.', similar: ['aground', 'trawl49'] },

    /* ---- POŁÓW ---- */
    { id: 'trawl49', topic: 'fishing', level: 2, family: 'trawl', rule: '26 b)', name: 'Statek trałujący krótszy niż 50 m, posuwa się po wodzie', way: true, sp: 2.4,
      parts: () => [M.trawler()], lights: [...fish.trawl(1), ...fish.way(1)], shapes: fish.day(1),
      desc: 'Zielone nad białym, oba widoczne dookoła widnokręgu, oraz światła burtowe i rufowe. W dzień dwa stożki złączone wierzchołkami.',
      tip: '„Zielone nad białym: trałowiec na łowie stałym”.', similar: ['trawl50', 'fish', 'trawlstop'] },
    { id: 'trawlstop', topic: 'fishing', level: 2, family: 'trawl', rule: '26 b) i)', name: 'Statek trałujący, nie posuwa się po wodzie', sp: 2.4,
      parts: () => [M.trawler()], lights: fish.trawl(1), shapes: fish.day(1),
      desc: 'Pozostaje tylko zielone nad białym. Światła burtowe i rufowe pokazuje się wyłącznie, gdy statek posuwa się po wodzie.',
      tip: '„W drodze” i „posuwa się po wodzie” to dwa różne pojęcia. Statek dryfujący jest w drodze.', similar: ['trawl49', 'fish'] },
    { id: 'fish', topic: 'fishing', level: 2, rule: '26 c)', name: 'Statek zajęty połowem innym niż trałowanie, posuwa się po wodzie', way: true, sp: 2.4,
      parts: () => [M.trawler()], lights: [...fish.other(1), ...fish.way(1)], shapes: fish.day(1),
      desc: 'Czerwone nad białym, oba widoczne dookoła widnokręgu, oraz światła burtowe i rufowe. W dzień ten sam znak co przy trałowaniu: dwa stożki złączone wierzchołkami.',
      tip: '„Czerwone nad białym: rybak z niewodem całym”. Odwrotna kolejność, białe nad czerwonym, to pilot.', similar: ['pilot', 'trawl49', 'gear'] },
    { id: 'trawl50', topic: 'fishing', level: 3, family: 'trawl', rule: '26 b) ii)', name: 'Statek trałujący, 50 m lub dłuższy, posuwa się po wodzie', way: true, sp: 4.4,
      parts: () => [M.trawler({ L: 52 })], lights: [mast([-5.6, 0, 36.2], 'światło masztowe (za zielonym i wyżej)'), ...fish.trawl(52 / 28), ...fish.way(52 / 28)], shapes: fish.day(52 / 28),
      desc: 'Do zestawu trałującego dochodzi światło masztowe umieszczone za zielonym i wyżej od niego. Statek krótszy niż 50 m może je pokazywać, ale nie musi.',
      tip: 'Od dziobu wygląda to jak białe, zielone, białe w pionie.', similar: ['trawl49', 'ram'] },
    { id: 'gear', topic: 'fishing', level: 3, rule: '26 c) ii)', name: 'Statek zajęty połowem z narzędziem wystawionym ponad 150 m w poziomie', sp: 2.4,
      parts: () => [M.trawler()], extra: [line([3, 0, 11.4], [3, 5.6, 11.4], .2)], lights: [...fish.other(1), all([3, 5.6, 11], 'W', 'światło w kierunku narzędzia połowu')], shapes: [...fish.day(1), sh('coneUp', [3, 5.6, 10.6])],
      desc: 'Do czerwonego nad białym dochodzi białe światło widoczne dookoła widnokręgu, wysunięte w kierunku narzędzia połowu. W dzień stożek wierzchołkiem w górę po tej samej stronie. Tutaj narzędzie jest po prawej burcie.',
      tip: 'Stożek w górę: sieci. Stożek w dół: żagle z silnikiem.', similar: ['fish', 'motorsail'] },
    { id: 'shoot', topic: 'fishing', level: 3, rule: 'Załącznik II, 2 a) i)', name: 'Statek trałujący wydający sieci', way: true, sp: 2.2,
      parts: () => [M.trawler()], lights: [...fish.trawl(1), ...fish.extra('WW', 'wydaje sieci (dwa białe)'), ...fish.way(1)], shapes: fish.day(1),
      desc: 'Poniżej zielonego nad białym dwa dodatkowe białe światła w linii pionowej. Sygnał obowiązuje trałujące 20 m i dłuższe, łowiące blisko innych statków zajętych połowem.',
      tip: 'Białe i białe: sieć idzie do wody, droga jeszcze wolna.', similar: ['haul', 'fast', 'trawl49'] },
    { id: 'haul', topic: 'fishing', level: 3, rule: 'Załącznik II, 2 a) ii)', name: 'Statek trałujący wybierający sieci', way: true, sp: 2.2,
      parts: () => [M.trawler()], lights: [...fish.trawl(1), ...fish.extra('WR', 'wybiera sieci (białe nad czerwonym)'), ...fish.way(1)], shapes: fish.day(1),
      desc: 'Poniżej zielonego nad białym dodatkowe białe nad czerwonym.',
      tip: 'Białe nad czerwonym na samym topie to pilot, a pod zielonym nad białym to wybieranie sieci.', similar: ['shoot', 'fast', 'pilot'] },
    { id: 'fast', topic: 'fishing', level: 3, rule: 'Załącznik II, 2 a) iii)', name: 'Statek trałujący, którego sieć zaczepiła o przeszkodę', sp: 2.2,
      parts: () => [M.trawler()], lights: [...fish.trawl(1), ...fish.extra('RR', 'sieć zaczepiona (dwa czerwone)')], shapes: fish.day(1),
      desc: 'Poniżej zielonego nad białym dwa czerwone w linii pionowej. Na rysunku statek nie posuwa się po wodzie.',
      tip: 'Dwa czerwone znów znaczą „nie mogę się ruszyć”, tym razem z powodu sieci.', similar: ['shoot', 'haul', 'nuc'] },
    { id: 'purse', topic: 'fishing', level: 3, rule: 'Załącznik II, 3', name: 'Statek łowiący okrężnicą, skrępowany narzędziem połowu', sp: 2.2,
      parts: () => [M.trawler()], lights: [...fish.other(1), all([3, 0, 11.5], 'Y', 'żółte błyskające na przemian', 'altA'), all([3, 0, 9.3], 'Y', 'żółte błyskające na przemian', 'altB')], shapes: fish.day(1),
      desc: 'Pod czerwonym nad białym może pokazywać dwa żółte światła w linii pionowej, błyskające na przemian co sekundę. Wolno ich używać tylko, gdy narzędzie połowu krępuje ruchy statku.',
      tip: 'Dwa żółte na przemian: okrężnica. Jedno żółte szybko błyskające: poduszkowiec.', similar: ['hover', 'fish'] },

    /* ---- HOLOWANIE ---- */
    { id: 'tow1', topic: 'tow', level: 2, rule: '24 a), e)', name: 'Holownik z obiektem na holu, zespół do 200 m', way: true, sp: 2.6,
      parts: () => towParts(M.barge()), extra: cable(), lights: [...tugMast(2), ...sides(47, 2.8, 8), ...tugStern(), ...towed()],
      desc: 'Holownik krótszy niż 50 m: dwa światła masztowe w linii pionowej, światła burtowe, rufowe i nad nim żółte światło holowania. Obiekt holowany pokazuje burtowe i rufowe. W dzień przy zespole do 200 m znak nie jest wymagany.',
      tip: 'Żółte nad białym od rufy: „za mną ciągnie się hol”. Nigdy nie przechodź między holownikiem a obiektem.', similar: ['tow2', 'push', 'pdv50'] },
    { id: 'tow2', topic: 'tow', level: 2, rule: '24 a) i), v)', name: 'Holownik z obiektem na holu, zespół dłuższy niż 200 m', way: true, sp: 2.6,
      parts: () => towParts(M.barge()), extra: cable(), lights: [...tugMast(3), ...sides(47, 2.8, 8), ...tugStern(), ...towed()], shapes: [sh('diamond', [46, 0, 17.5]), sh('diamond', [-55, 0, 9.5])],
      desc: 'Trzy światła masztowe w linii pionowej zamiast dwóch. W dzień romb na holowniku i romb na obiekcie holowanym. Długość liczy się od rufy holownika do końca zespołu.',
      tip: 'Trzecie światło = ponad 200 m. Na rysunku odległość między jednostkami jest skrócona.', similar: ['tow1', 'towram'] },
    { id: 'push', topic: 'tow', level: 3, family: 'pushside', rule: '24 c), f) i)', name: 'Statek pchający inny statek przed sobą', way: true, sp: 2.6,
      parts: () => [place(M.tug(), -28), place(M.barge(), 10)], lights: [...[19.5, 16.5].map(z => mast([-25, 0, z], 'światła masztowe w linii pionowej')), ...sides(-24, 2.8, 8), stern([-42.5, 0, 4.5]), ...sidesAt(10, 0, 21, 5, 5, ' statku pchanego')],
      desc: 'Dwa światła masztowe w linii pionowej, burtowe i rufowe, bez żółtego światła holowania. Statek pchany pokazuje światła burtowe w swej przedniej części.',
      tip: 'Dwa białe w pionie i brak żółtego od rufy: pcha albo holuje przy burcie.', similar: ['tow1', 'alongside', 'composite'] },
    { id: 'alongside', topic: 'tow', level: 3, family: 'pushside', rule: '24 c), f) ii)', name: 'Statek holujący przy burcie', way: true, sp: 2.6,
      parts: () => [place(M.tug(), -4), place(M.barge(), 4, 11.4)], lights: [...[19.5, 16.5].map(z => mast([-1, 0, z], 'światła masztowe w linii pionowej')), ...sides(0, 2.8, 8), stern([-18.5, 0, 4.5]), ...sidesAt(4, 11.4, 21, 5, 5, ' statku holowanego'), stern([-19, 11.4, 5], ' statku holowanego')],
      desc: 'Holownik pokazuje dwa światła masztowe w linii pionowej, burtowe i rufowe. Statek przy burcie pokazuje światła burtowe w przedniej części i własne światło rufowe.',
      tip: 'Od rufy dwa białe światła obok siebie i żadnego żółtego.', similar: ['push', 'tow1'] },
    { id: 'composite', topic: 'tow', level: 3, family: 'power', rule: '24 b)', name: 'Sztywno połączona jednostka zespolona (pchacz i barka)', way: true, sp: 2.6,
      parts: () => [place(M.tug(), -28), place(M.barge(), 10)], extra: [post(26, 3.4, 13)], lights: [mast([26, 0, 13], 'światło masztowe przednie'), mast([-25, 0, 19.5], 'światło masztowe tylne (wyższe)'), ...sides(-24, 3.4, 8.5), stern([-42.5, 0, 4.5])],
      desc: 'Zespół połączony na sztywno uważa się za jeden statek o napędzie mechanicznym. Pokazuje więc zwykłe światła z prawidła 23, tutaj dla długości ponad 50 m.',
      tip: 'Nocą nie odróżnisz jej od zwykłego statku i nie musisz: manewruje jak jeden statek.', similar: ['push', 'pdv50'] },
    { id: 'submerged', topic: 'tow', level: 3, rule: '24 g)', name: 'Holownik z trudno zauważalnym, częściowo zanurzonym obiektem', way: true, sp: 2.4,
      parts: () => towParts(M.submerged()), extra: cable(), lights: [...tugMast(2), ...sides(47, 2.8, 8), ...tugStern(), all([-14, 0, 3.6], 'W', 'światło na przednim krańcu obiektu'), all([-56, 0, 3.6], 'W', 'światło na tylnym krańcu obiektu')], shapes: [sh('diamond', [-54, 0, 6.4])],
      desc: 'Obiekt węższy niż 25 m pokazuje białe światło widoczne dookoła widnokręgu na przednim i na tylnym krańcu. Szerszy ma dwa dodatkowe na bokach, a dłuższy niż 100 m także światła pośrednie. W dzień romb przy tylnym krańcu, niezależnie od długości holu.',
      tip: 'Zamiast świateł burtowych na końcu holu widać tylko niskie białe światła.', similar: ['tow1', 'tow2'],
      note: 'Zespół na rysunku ma do 200 m. Powyżej 200 m dochodzi drugi romb możliwie najbardziej z przodu.' },
    { id: 'towram', topic: 'tow', level: 3, rule: '27 c)', name: 'Holownik o poważnie ograniczonej zdolności zmiany kursu, zespół ponad 200 m', way: true, sp: 2.5,
      parts: () => towParts(M.barge()), extra: [...cable(), post(46, 19, 26.5)], lights: [...[26.5, 23.7, 20.9].map(z => mast([46, 0, z], 'światła masztowe w linii pionowej')), ...stack(46, 0, [17.2, 14.4, 11.6], 'RWR', 'światła ograniczonej zdolności manewrowej'), ...sides(47, 2.8, 8), ...tugStern(), ...towed()],
      shapes: [sh('diamond', [46, 0, 22.5]), ...shapes(46, 0, [17.2, 14.4, 11.6], ['ball', 'diamond', 'ball']), sh('diamond', [-55, 0, 9.5])],
      desc: 'Komplet świateł holowniczych, a do tego czerwone, białe, czerwone. W dzień romb długiego holu oraz kula, romb, kula.',
      tip: 'Rozbij obraz na znane grupy: trzy białe to długi hol, czerwone-białe-czerwone to ograniczona zdolność manewrowa.', similar: ['tow2', 'ram'] }
  ];

  S.forEach(s => {
    const parts = s.parts();
    // part: numer jednostki w zespole, center: jej środek (kolejność rysowania)
    s.faces = parts.flatMap((p, i) => p.faces.map(f => ({ ...f, part: i })));
    s.lines = parts.flatMap((p, i) => p.lines.map(l => ({ ...l, part: i }))).concat((s.extra || []).map(l => ({ ...l, part: 0 })));
    s.centers = parts.map((_, i) => { const f = s.faces.filter(q => q.part === i).flatMap(q => q.pts); return [0, 1].map(k => (Math.min(...f.map(p => p[k])) + Math.max(...f.map(p => p[k]))) / 2).concat(0); });
    s.shapes = s.shapes || [];
    s.way = !!s.way;
    let e = 0;
    s.faces.forEach(f => f.pts.forEach(p => { e = Math.max(e, Math.abs(p[0]), Math.abs(p[1])); }));
    s.lights.concat(s.shapes).forEach(l => { e = Math.max(e, l.p[2] * 0.9); });
    s.ext = e;
  });
  NL.scenarios = [];
  NL.TOPICS.forEach(t => NL.scenarios.push(...S.filter(s => s.topic === t.id).sort((a, b) => a.level - b.level)));
  NL.byId = Object.fromEntries(S.map(s => [s.id, s]));
})(typeof globalThis !== 'undefined' ? globalThis : this);
