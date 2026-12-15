/* =====================================================================
   HERDFALL · 03 · GAME STATE
   One object, G, holds everything that is saved. Helpers read it.
   ===================================================================== */
let G = null;

function newGame(heroId) {
  const r = rng(Date.now() & 0xffff);
  const people = {};
  const jobs = { kele: 'wood', anouk: 'kennel', tomas: 'repair', siv: 'racks', yara: 'tannery', bjorn: 'wood', mireille: 'rest',
    oskar: 'racks', sana: 'radio', ioan: 'wood', tala: 'kennel', henrik: 'racks', amaru: 'hearth', lidia: 'racks', koji: 'repair',
    nessa: 'rest', davit: 'repair', runa: 'wood', emeka: 'racks', paulo: 'tannery' };
  const posts = ['north', 'east', 'south', 'west'];
  PEOPLE.forEach((p, i) => {
    people[p.id] = {
      alive: true, health: 100, job: jobs[p.id] || 'rest', post: i % 2 ? posts[(i >> 1) % 4] : 'sleep',
      clothes: { coat: 1 + (r() < .5 ? 1 : 0), mitts: 1 + (r() < .5 ? 1 : 0), boots: 1 + (r() < .5 ? 1 : 0) },
      diedOf: null
    };
  });
  G = {
    v: 1, seed: (Date.now() % 100000) | 0, hero: heroId, year: 1, day: 1, min: 6 * 60 + 30,
    place: 'fort', phase: 'day', gameOver: false,
    people,
    dogs: { n: 8, hungry: 0 },
    s: { // stores
      dry: 70, green: [{ n: 30, d: .5 }], kindling: 10,
      fresh: [], racks: [], dried: 140, flour: 40,
      hides: [], leather: 4, fat: [], tallow: 10, bone: 6, scraps: [],
      cartridges: 36, brass: 0, batteries: 2, charge: 1, matches: 30, gear: 80
    },
    wall: null,          // filled by Fort.initWall()
    builds: [],          // player-placed walls, fire lines, pits outside the main wall
    land: { felled: {}, herd: 420, pressure: 0, predator: 0, killsNear: 0 },
    animals: [],         // one record per kill: the promise ledger
    score: { clean: 0, wounded: 0, lost: 0, calves: 0, drivenOff: 0, killed: 0, waste: 0, kept: 0, broken: 0 },
    markers: [],         // the dead, remembered by the gate
    log: [],
    party: null,
    caches: [],          // things left out in the valley
    standing: 1,         // how the collective regards the outpost (affects the freight)
    sledYear: 0,         // year of the last freight sled
    weather: null,
    forecastFor: 0,
    stats: { kills: 0, years: 0 }
  };
  Weather.roll();
  return G;
}

/* ---------- People ---------- */
const P = id => G.people[id];
const alive = () => PEOPLE.filter(p => G.people[p.id].alive);
const aliveCount = () => alive().length;
const inParty = id => !!(G.party && G.party.members.includes(id));
const isOut = id => G.place === 'wild' && (id === G.hero || inParty(id));
const atHome = () => alive().filter(p => !isOut(p.id));
const homeWith = skill => atHome().some(p => p.skill === skill && p.id !== G.hero && G.people[p.id].health > 25);
const heroIs = id => G.hero === id;
const partyHas = skill => !!(G.party && G.party.members.some(id => PERSON[id].skill === skill && P(id).alive));
const fieldHas = skill => partyHas(skill) || PERSON[G.hero].skill === skill;
const name = id => PERSON[id].name;
const warmth = id => { const c = G.people[id].clothes; return c.coat + c.mitts + c.boots };

/* Rifles: strong 2, weak 1, the great rifle 3. The great rifle is wherever the player is. */
function riflePower(id) {
  const p = PERSON[id];
  let v = RIFLE_POWER[p.rifle];
  if (p.skill === 'marksman') v += 1;
  if (id === G.hero) v = RIFLE_POWER.great;
  return v;
}
function fortRifles() { // rifles left on the wall while the party is away (or at night: all who are posted)
  let n = 0;
  for (const p of atHome()) if (G.people[p.id].health > 25) n += riflePower(p.id);
  return n;
}
function totalRifles() { let n = 0; for (const p of alive()) n += riflePower(p.id); return n }

/* ---------- Batches: perishable goods remember which animal they came from ---------- */
const sum = arr => arr.reduce((a, b) => a + b.n, 0);
function addBatch(list, n, src) { if (n > 0) list.push({ n, age: 0, src: src || 0 }) }
function takeBatch(list, n) { // oldest first; returns how many taken
  let got = 0;
  list.sort((a, b) => b.age - a.age);
  while (n > 0 && list.length) {
    const b = list[0], k = Math.min(b.n, n);
    b.n -= k; n -= k; got += k;
    if (b.n <= 0) list.shift();
  }
  return got;
}
const dryWood = () => G.s.dry;
const greenWood = () => sum(G.s.green);
const food = () => sum(G.s.fresh) + G.s.dried + G.s.flour;

function logEvent(text) { G.log.unshift('Y' + G.year + ' D' + G.day + ' · ' + text); G.log.length = Math.min(G.log.length, 60) }

/* ---------- The promise ledger ---------- */
function recordKill(kind, speaker, x, z) {
  const id = (G.animals.length ? G.animals[G.animals.length - 1].id : 0) + 1;
  const a = { id, kind, speaker, year: G.year, day: G.day, waste: 0, used: 0, near: Math.hypot(x, z) < 300, status: 'open' };
  G.animals.push(a);
  if (G.animals.length > 80) G.animals.shift();
  return a;
}
function wasteFrom(src, n, what) {
  if (n <= 0) return;
  G.score.waste += n;
  const a = G.animals.find(a => a.id === src);
  if (a) { a.waste += n; a.wasteNote = what }
}

/* ---------- Saving ---------- */
function saveGame() { if (G && !G.gameOver) Store.save(G) }
function loadGame() {
  const d = Store.load();
  if (!d || d.v !== 1 || !d.people) return null;
  G = d; return G;
}
