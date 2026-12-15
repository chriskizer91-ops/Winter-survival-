/* =====================================================================
   HERDFALL · 05 · WEATHER, THE CLOCK AND THE DAILY ROUND
   Everything that happens to the outpost at dawn, whatever the player
   is doing: fires burn wood, people eat, meat dries, hides spoil.
   ===================================================================== */
const Weather = (() => {
  function make(year, day) {
    const r = rng(G.seed * 7 + year * 977 + day * 131), s = seasonOf(day);
    return { base: s.temp + (r() - .5) * 2 * s.spread, wind: s.wind * (.6 + .8 * r()), dir: r() * TAU, storm: s.id === 'storm', snow: r() < (s.id === 'storm' ? 1 : .3) };
  }
  function roll() {
    G.weather = make(G.year, G.day);
    const nd = G.day >= YEAR_DAYS ? 1 : G.day + 1;
    G.tomorrow = make(nd === 1 ? G.year + 1 : G.year, nd);
  }
  /* Outside temperature. Coldest before dawn, warmest mid-afternoon. */
  function temp(min = G.min) {
    const w = G.weather; if (!w) return -30;
    return w.base + 5.5 * Math.sin(((min - 9 * 60) / 1440) * TAU) + 1.2 * Math.sin(min / 37);
  }
  /* Wind blows TOWARD angle dir in the x-z plane: vector (sin dir, -cos dir); dir 0 blows north. */
  function wind(min = G.min) {
    const w = G.weather; if (!w) return { dir: 0, speed: 0 };
    const t = min / 60;
    return { dir: w.dir + .35 * Math.sin(t * .7) + .12 * Math.sin(t * 2.9), speed: Math.max(0, w.wind * (.8 + .25 * Math.sin(t * 1.3) + .15 * Math.sin(t * 5.1))) };
  }
  const compass = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (TAU / 8)) % 8) + 8) % 8];
  /* Where the wind comes FROM, in words. */
  const fromWord = dir => compass(dir + Math.PI);
  const strength = s => s < 6 ? 'calm' : s < 16 ? 'light' : s < 30 ? 'steady' : s < 45 ? 'strong' : 'gale';
  /* Feels-like temperature on bare skin. */
  const chill = (t, s) => t - Math.max(0, s - 5) * .32;
  return { roll, temp, wind, compass, fromWord, strength, chill, make };
})();

const Sim = (() => {
  const W = () => { // workers by job: alive, at home, well enough, not the player
    const w = {}; for (const j of JOB_ORDER) w[j] = [];
    for (const p of atHome()) { const q = G.people[p.id]; if (p.id !== G.hero && q.health > 25) w[q.job].push(p.id) }
    return w;
  };
  const worksAt = (w, job, skill) => w[job].some(id => PERSON[id].skill === skill);
  const radioOn = () => { const w = W(); return w.radio.length > 0 && (G.s.charge > 0 || G.s.batteries > 0) };

  function dayAvgTemp() { let t = 0; for (let m = 0; m < 1440; m += 120) t += Weather.temp(m); return t / 12 }
  function woodNeed(w = W()) {
    const T = dayAvgTemp(), wind = G.weather.wind;
    let need = (5 + Math.max(0, 12 - T) * .22) * (1 + wind / 150);
    let mod = 1 - .08 * Math.min(2, w.hearth.length);
    if (homeWith('firekeeper')) mod -= .12;
    need *= mod;
    need += sum(G.s.racks) / 45;                   // the smokehouse fire
    return Math.max(3, Math.round(need));
  }
  function burn(n) { // dry first, then green at half value; returns what was supplied
    let got = Math.min(G.s.dry, n); G.s.dry -= got; let rest = n - got;
    if (rest > 0) {
      G.s.green.sort((a, b) => b.d - a.d);
      while (rest > 0 && G.s.green.length) {
        const b = G.s.green[0], k = Math.min(b.n, Math.ceil(rest * 2));
        b.n -= k; rest -= k / 2; got += k / 2; if (b.n <= 0) G.s.green.shift();
      }
    }
    return got;
  }
  /* Use wood for a job right now (building, fires). Dry only. */
  function spend(n) { if (G.s.dry < n) return false; G.s.dry -= n; return true }

  function die(id, cause) {
    const q = G.people[id]; if (!q.alive) return;
    q.alive = false; q.health = 0; q.diedOf = cause;
    G.markers.push({ id, name: name(id), cause, year: G.year, day: G.day });
    logEvent(name(id) + ' died: ' + cause + '.');
    if (G.party) G.party.members = G.party.members.filter(m => m !== id);
  }

  /* ---------------- The dawn round ---------------- */
  function dawn() {
    const rep = [];
    const prevYear = G.year;
    G.day++;
    if (G.day > YEAR_DAYS) { yearEnd(rep); }
    G.min = 6 * 60;
    Weather.roll();
    const season = seasonOf(G.day), w = W();
    rep.push('<b>' + season.name[0].toUpperCase() + season.name.slice(1) + '</b> · ' + (G.weather.storm ? 'A storm is on the outpost. Nobody leaves the wall today.' : 'Outside: ' + fmtTemp(Weather.temp(14 * 60)) + ' by afternoon, ' + Weather.strength(G.weather.wind) + ' wind from the ' + Weather.fromWord(G.weather.dir) + '.'));

    // --- Heat ---
    const need = woodNeed(w), got = burn(need), frac = clamp(got / need);
    G.indoor = Math.round(lerp(dayAvgTemp() + 6, 16, Math.pow(frac, .7)));
    G.woodNeed = need;
    if (frac < 1) rep.push('The fires ran short: <b>' + Math.round(got) + ' of ' + need + '</b> logs burned. Indoors it is ' + fmtTemp(G.indoor) + '.');
    else rep.push('The fires burned <b>' + need + '</b> logs. Indoors: ' + fmtTemp(G.indoor) + '.');

    // --- People eat ---
    const mouths = alive().length * (homeWith('cook') ? .85 : 1);
    let eat = Math.ceil(mouths), short = 0;
    // flour stretches the meat: bread is part of every meal while it lasts
    const bread = Math.min(G.s.flour, Math.round(mouths * .15)); G.s.flour -= bread; eat -= bread;
    eat -= takeBatch(G.s.fresh, eat);
    const fromDried = Math.min(G.s.dried, eat); G.s.dried -= fromDried; eat -= fromDried;
    const fromFlour = Math.min(G.s.flour, eat); G.s.flour -= fromFlour; eat -= fromFlour;
    short = clamp(eat / Math.max(1, mouths));
    if (short > 0) rep.push('<b>Not enough food.</b> People went hungry.');

    // --- Dogs eat: scraps first, then fat, then meat ---
    if (G.dogs.n > 0) {
      let dn = Math.ceil(G.dogs.n * (homeWith('dogs') ? .8 : 1) * (w.kennel.length ? 1 : 1.3));
      const scr = takeBatch(G.s.scraps, dn); dn -= scr;
      if (dn > 0) { const f = takeBatch(G.s.fat, Math.ceil(dn / 2)); dn -= f * 2 }
      if (dn > 0) dn -= takeBatch(G.s.fresh, dn);
      if (dn > 0) { const d = Math.min(G.s.dried, dn); G.s.dried -= d; dn -= d }
      if (dn > 0) {
        G.dogs.hungry++;
        if (G.dogs.hungry >= 3) { G.dogs.n--; G.dogs.hungry = 1; rep.push('<b>A dog died.</b> The team went hungry too long.'); logEvent('A dog starved.') }
        else rep.push('The dogs went hungry.');
      } else G.dogs.hungry = 0;
      if (scr) rep.push('The dogs ate ' + scr + ' scraps.');
    }

    // --- Racks: hang fresh meat, render fat, burn scraps ---
    const hangers = w.racks.length, butcher = worksAt(w, 'racks', 'butcher');
    let hang = hangers * 20 + (butcher ? 12 : 0), room = 170 - sum(G.s.racks);
    hang = Math.min(hang, room);
    G.s.fresh.sort((a, b) => b.age - a.age);
    while (hang > 0 && G.s.fresh.length) { const b = G.s.fresh[0], k = Math.min(b.n, hang); b.n -= k; hang -= k; addBatch(G.s.racks, k, b.src); if (b.n <= 0) G.s.fresh.shift() }
    const render = takeBatch(G.s.fat, hangers * 4); G.s.tallow += render;
    let burnScraps = Math.min(sum(G.s.scraps), hangers * 6);
    if (burnScraps > 0 && G.s.dry >= Math.ceil(burnScraps / 6)) { G.s.dry -= Math.ceil(burnScraps / 6); takeBatch(G.s.scraps, burnScraps) } else burnScraps = 0;

    // --- Drying on the racks ---
    let rate = .5 * (homeWith('smoker') ? 1.5 : 1) * (season.id === 'soft' ? .75 : 1);
    let dried = 0;
    for (const b of G.s.racks) b.age += rate;
    G.s.racks = G.s.racks.filter(b => { if (b.age >= 1) { G.s.dried += b.n; dried += b.n; markUsed(b.src, b.n); return false } return true });
    if (dried) rep.push('<b>' + dried + '</b> portions of meat came off the racks dried.');

    // --- Tannery: hides to leather, leather to clothes ---
    const tanners = w.tannery.length + (worksAt(w, 'tannery', 'tanner') ? 1 : 0);
    const tanned = takeBatch(G.s.hides, tanners);
    G.s.leather += tanned * 2;
    if (tanned) rep.push(plural(tanned, 'hide') + ' tanned into leather.');
    if (w.tannery.length) {
      const made = autoSew(worksAt(w, 'tannery', 'tanner') || heroIs('yara') ? 3 : 2, 2);
      if (made.length) rep.push('The tannery made ' + made.join(', ') + '.');
    }

    // --- Wall repair ---
    let mend = w.repair.length * 20 + (worksAt(w, 'repair', 'carpenter') ? 15 : 0);
    if (mend > 0) {
      const costPer = homeWith('builder') || heroIs('tomas') ? 40 : 20;
      const fixed = Fort.autoRepair(mend, costPer);
      if (fixed) { const open = G.wall.filter(s => s.hp <= 0).length; rep.push('The wall crew mended stakes' + (open ? ', but the wall is still open in ' + plural(open, 'place') + '.' : '. The wall is whole.')) }
    }

    // --- Radio ---
    if (w.radio.length && (G.s.charge > 0 || G.s.batteries > 0)) {
      if (G.s.charge <= 0) { G.s.batteries--; G.s.charge = 1 }
      G.s.charge -= homeWith('radio') ? 1 / 7 : 1 / 5;
      const tw = G.tomorrow;
      rep.push('Radio: tomorrow ' + (tw.storm ? '<b>storm</b>' : fmtTemp(tw.base)) + ', ' + Weather.strength(tw.wind) + ' wind.' + (seasonOf(G.day + 1 > YEAR_DAYS ? 1 : G.day + 1).id === 'storm' && season.id !== 'storm' ? ' <b>The storms arrive tomorrow. Stack wood.</b>' : ''));
    } else if (w.radio.length) rep.push('The radio is silent: no batteries.');

    // --- Smith and carpenter keep the gear working ---
    if (homeWith('smith') && G.s.brass > 0) { G.s.brass--; G.s.cartridges += 1 } // only spent cases can be reloaded
    let mendGear = (homeWith('smith') ? 1 : 0) + (homeWith('carpenter') ? 1 : 0);
    while (mendGear-- > 0 && G.s.bone > 0 && G.s.gear < 95) { G.s.bone--; G.s.gear = Math.min(100, G.s.gear + 12) }
    G.s.gear = Math.max(0, G.s.gear - 2);

    // --- Woodcutting crew: the forest edge moves back ---
    const cut = crewCut(w);
    if (cut.full && w.wood.length) rep.push('The woodpile is full. The woodcutters stacked and split instead of felling.');
    if (cut.dry + cut.green > 0) rep.push('Woodcutters brought in <b>' + cut.dry + '</b> dry and <b>' + cut.green + '</b> green logs' + (cut.far ? ', walking far for it' : '') + '.');

    // --- Green wood dries in the stack ---
    const dryRate = season.id === 'cold' ? .2 : season.id === 'storm' ? .08 : .4;
    for (const b of G.s.green) b.d += dryRate;
    const seasoned = G.s.green.filter(b => b.d >= 1).reduce((a, b) => a + b.n, 0);
    G.s.green = G.s.green.filter(b => b.d < 1); G.s.dry += seasoned;
    if (seasoned) rep.push(seasoned + ' green logs are now dry enough to burn.');

    // --- Spoilage ---
    const fAge = season.id === 'cold' ? 7 : season.id === 'storm' ? 6 : 3, hAge = season.id === 'soft' ? 4 : 6;
    const spoil = (list, age, what) => { let lost = 0; for (const b of list) { b.age++; if (b.age > age) { lost += b.n; wasteFrom(b.src, b.n, what); b.n = 0 } } return [list.filter(b => b.n > 0), lost] };
    let lost;
    [G.s.fresh, lost] = spoil(G.s.fresh, fAge, 'meat spoiled'); if (lost) rep.push('<b>' + lost + ' portions of fresh meat spoiled</b> before they reached the racks.');
    [G.s.hides, lost] = spoil(G.s.hides, hAge, 'a hide rotted'); if (lost) rep.push('<b>' + plural(lost, 'hide') + ' rotted</b> before tanning.');
    [G.s.fat, lost] = spoil(G.s.fat, 8, 'fat went rancid'); if (lost) rep.push(lost + ' fat went rancid.');
    // scraps left lying draw predators, then rot
    let rot = 0;
    for (const b of G.s.scraps) { b.age++; G.land.predator += b.n * .12; if (b.age > 3) { rot += b.n; wasteFrom(b.src, b.n, 'scraps rotted'); b.n = 0 } }
    G.s.scraps = G.s.scraps.filter(b => b.n > 0);
    if (sum(G.s.scraps) > 0) rep.push('<b>' + sum(G.s.scraps) + ' scraps</b> lie in the yard. Predators can smell them.');
    if (rot) rep.push(rot + ' scraps rotted where they lay.');

    // --- Caches left in the valley: wolves find them ---
    for (const c of G.caches) {
      c.age = (c.age || 0) + 1;
      const meat = c.items.meat || 0;
      if (meat > 0) { const took = Math.ceil(meat * .6); c.items.meat -= took; wasteFrom(c.src, took, 'wolves took meat left in the field'); G.land.predator += Math.hypot(c.x, c.z) < 300 ? took * .05 : 0; rep.push('Wolves found meat left out in the valley. <b>' + took + ' portions lost.</b>') }
      for (const k of ['hide', 'fat']) if (c.items[k] && c.age > 2) { wasteFrom(c.src, c.items[k], k + ' left in the field'); c.items[k] = 0 }
    }
    G.caches = G.caches.filter(c => Object.values(c.items).some(v => v > 0) && c.age < 6);

    // --- Health and the cost of cold and hunger ---
    const indoorCold = Math.max(0, 9 - G.indoor);
    for (const p of alive()) {
      const q = G.people[p.id];
      const cold = indoorCold * .9 * (1.45 - warmth(p.id) * .1);
      const hunger = short * 22;
      let heal = 0;
      if (indoorCold <= 0 && short <= 0) heal = 3 + (homeWith('healer') ? 5 : 0) + (q.job === 'rest' ? 6 : 0) + (homeWith('storyteller') ? 1 : 0);
      q.health = clamp(q.health - cold - hunger + heal, 0, 100);
      if (q.health <= 0) die(p.id, short > 0 && hunger >= cold ? 'hunger' : 'the cold');
    }

    // --- Land: predators slowly forget ---
    G.land.predator = Math.max(0, G.land.predator * .85 - .1);
    closePromises();

    // --- The freight sled ---
    if (G.day === SLED_DAY && G.sledYear !== G.year) G.pendingSled = true;

    if (G.year !== prevYear) rep.unshift('<b>A new year begins.</b>');
    checkFail();
    saveGame();
    return rep;
  }

  function markUsed(src, n) { const a = G.animals.find(a => a.id === src); if (a) a.used += n }
  function closePromises() {
    for (const a of G.animals) {
      if (a.status !== 'open') continue;
      const pending = [G.s.fresh, G.s.racks, G.s.hides, G.s.fat, G.s.scraps].some(l => l.some(b => b.src === a.id)) || G.caches.some(c => c.src === a.id);
      if (a.waste > 0 && !pending) { a.status = 'broken'; G.score.broken++ }
      else if (!pending && G.day !== a.day) { a.status = 'kept'; G.score.kept++ }
    }
  }

  /* Tannery sews clothes for whoever is coldest. quality 2 good, 3 warm. */
  function autoSew(quality, maxItems) {
    const made = [];
    for (let i = 0; i < maxItems; i++) {
      let best = null;
      for (const p of alive()) for (const k of ['coat', 'boots', 'mitts']) {
        const lv = G.people[p.id].clothes[k];
        if (lv < quality - 0 && G.s.leather >= CLOTHES[k].leather && (!best || lv < best.lv)) best = { id: p.id, k, lv };
      }
      if (!best || best.lv >= 2) break;
      G.s.leather -= CLOTHES[best.k].leather; G.people[best.id].clothes[best.k] = quality;
      made.push(CLOTHES[best.k].name.toLowerCase() + ' for ' + name(best.id));
    }
    return made;
  }
  function sew(id, kind) {
    const c = CLOTHES[kind]; if (G.s.leather < c.leather) return false;
    G.s.leather -= c.leather;
    G.people[id].clothes[kind] = heroIs('yara') || homeWith('tanner') ? 3 : 2;
    return true;
  }

  /* The crew fells the nearest trees. Ioan picks standing dead first and spares the living. */
  function crewCut(w) {
    const n = w.wood.length; if (!n || G.weather.storm) return { dry: 0, green: 0 }; // nobody leaves the wall in a storm
    const ioan = worksAt(w, 'wood', 'woodcutter');
    let logs = n * 4 + (ioan ? 3 : 0);
    // a full woodpile means the crew leaves the forest alone (about eight days of fuel is enough)
    const stock = G.s.dry + G.s.green.reduce((a, b) => a + b.n, 0) * .6, target = woodNeed(w) * 8;
    if (stock >= target) return { dry: 0, green: 0, full: true };
    logs = Math.min(logs, Math.ceil((target - stock) / 4) * 4);
    const standing = Valley.trees().filter(t => !Valley.isFelled(t) && !Valley.waterAt(t.x, t.z)).map(t => ({ t, d: Math.hypot(t.x, t.z) })).sort((a, b) => a.d - b.d);
    let pool = standing.slice(0, 40);
    if (ioan) pool.sort((a, b) => (b.t.dead - a.t.dead) || (a.d - b.d));
    let dry = 0, green = 0, far = false;
    G.crewProgress = (G.crewProgress || 0) + logs;
    for (const { t, d } of pool) {
      const per = t.dead ? 4 : 6;
      if (G.crewProgress < per) break;
      if (d > 140) { far = true; G.crewProgress -= per * .5 } // a long walk wastes the day
      G.crewProgress -= per;
      G.land.felled[t.key] = G.year;
      if (t.dead) dry += 4; else green += 6;
    }
    G.s.dry += dry; if (green) G.s.green.push({ n: green, d: 0 });
    return { dry, green, far };
  }

  /* ---------------- The year turns ---------------- */
  function yearEnd(rep) {
    const L = G.land;
    G.lastYear = { herd: L.herd, edge: Valley.forestEdge(), alive: aliveCount() };
    L.herd = Math.min(650, Math.round(L.herd * 1.09 + 8));
    L.pressure *= .45;
    L.killsNear = 0;
    for (const p of alive()) for (const k of ['coat', 'mitts', 'boots']) if (Math.random() < .35) G.people[p.id].clothes[k] = Math.max(0, G.people[p.id].clothes[k] - 1);
    G.year++; G.day = 1; G.stats.years++;
    G.yearSummaryPending = true;
    logEvent('Year ' + (G.year - 1) + ' ended. The outpost stood.');
  }

  /* ---------------- Trouble at the fort while the party is out ---------------- */
  function hourOut(rep) {
    const smell = 1 + sum(G.s.racks) / 120 + sum(G.s.scraps) / 10;
    const p = .03 * (1 + G.land.predator * .25) * smell * (seasonOf(G.day).id === 'soft' ? 1.4 : 1);
    if (Math.random() > p) return null;
    const roll = Math.random(), kind = roll < .62 ? 'wolves' : roll < .86 ? 'bear' : 'sabertooth';
    const threat = { wolves: 7, bear: 11, sabertooth: 9 }[kind];
    const str = fortRifles() + Fort.wallScore() / 25;
    const guards = atHome().filter(p => G.people[p.id].health > 25).map(p => p.name);
    const who = guards.slice(0, 2).join(' and ') || 'Nobody';
    let text;
    if (str >= threat * 1.5) { text = who + ' drove off ' + (kind === 'wolves' ? 'wolves at the kennel' : kind === 'bear' ? 'a short-faced bear at the smokehouse' : 'a sabertooth near the dogs') + '.'; G.score.drivenOff++ }
    else if (str >= threat * .9) {
      if (kind === 'bear') { const lost = Math.min(sum(G.s.racks), 25); takeBatch(G.s.racks, lost); text = 'A bear tore at the racks before ' + who + ' drove it off. ' + lost + ' portions lost.' }
      else if (G.dogs.n > 0) { G.dogs.n--; text = (kind === 'wolves' ? 'Wolves' : 'A sabertooth') + ' took a dog before ' + who + ' drove them off.' }
      else text = 'Something prowled the wall. ' + who + ' held it.';
      Fort.damageNear(kind === 'bear' ? 'north' : 'east', 40);
    } else {
      const victims = atHome().filter(p => G.people[p.id].health > 0 && p.id !== G.hero);
      const v = victims.length ? pick(victims) : null;
      if (v) {
        G.people[v.id].health -= 55;
        if (G.people[v.id].health <= 0) { die(v.id, 'killed by a ' + (kind === 'wolves' ? 'wolf pack' : kind === 'bear' ? 'short-faced bear' : 'sabertooth') + ' while the party was out'); text = '<b>' + v.name + ' was killed</b> holding the wall while the party was out.' }
        else text = v.name + ' was hurt holding the wall against ' + (kind === 'wolves' ? 'wolves' : 'a ' + kind) + '.';
      } else text = 'Animals got into the yard.';
      Fort.damageNear('north', 70);
    }
    logEvent(text);
    return text;
  }

  function checkFail() {
    if (G.gameOver) return;
    const n = aliveCount();
    if (n < 6) { G.gameOver = 'Too few remained to hold the wall. The last ' + plural(n, 'person', 'people') + ' closed the gate and walked the ice road south to the collective.' }
    else if (G.land.herd < 90) G.gameOver = 'The great herd no longer passes this valley. There is nothing left for the outpost to do, and its people go home.';
  }

  /* ---------------- Scoring ---------------- */
  function valleyHealth() {
    const forest = Valley.forestHealth(), herd = clamp(G.land.herd / 420);
    return Math.round((forest * .5 + herd * .5) * 100);
  }
  function score() {
    const s = G.score;
    const respect = s.clean * 6 - s.wounded * 2 - s.lost * 8 - s.calves * 6 + s.drivenOff * 5 + s.killed * 1 + s.kept * 4 - s.broken * 6 - Math.round(s.waste / 4);
    const years = G.year - 1 + (G.day - 1) / YEAR_DAYS;
    return { years, alive: aliveCount(), valley: valleyHealth(), respect, total: Math.round(years * 100 + aliveCount() * 25 + valleyHealth() * 3 + respect) };
  }

  return { dawn, woodNeed, burn, spend, die, hourOut, radioOn, W, sew, autoSew, valleyHealth, score, checkFail, closePromises, dayAvgTemp };
})();
