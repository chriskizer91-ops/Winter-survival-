/* =====================================================================
   HERDFALL · 09 · PANELS
   Building screens for the evening chores, the people and posts screen,
   the party picker, the menu, and the reports (dawn, freight, year, end).
   ===================================================================== */
const Panels = (() => {
  const S = () => G.s, stat = UI.stat, bar = UI.bar;
  const portrait = id => '<img class="portrait" src="' + Sprites.portrait(id) + '" alt="">';
  const hp = id => { const h = G.people[id].health; return bar(h / 100, h > 60 ? '#8fd18a' : h > 30 ? '#f0c060' : '#e2675a') };
  const ageWord = (b, max) => b.age >= max - 1 ? '<b style="color:#ff9a8a">spoiling</b>' : b.age < 1 ? 'fresh today' : plural(Math.round(b.age), 'day') + ' old';
  const spoilAge = () => { const s = seasonOf(G.day).id; return s === 'cold' ? 7 : s === 'storm' ? 6 : 3 };
  const chore = (mins, f) => () => { if (G.min >= 21 * 60 && G.phase !== 'night') return UI.toast('It is too late. Begin the night.'); f(); Fort.advance(mins); Sound.play('wood'); reopen() };
  let reopen = () => { };

  /* ---------- Bunkhouse ---------- */
  function bunk() {
    reopen = bunk;
    const need = Sim.woodNeed(), sick = alive().filter(p => G.people[p.id].health < 60);
    let h = '<div class="tag">Bunkhouse</div><h2>Twenty bunks, one long stove</h2>';
    h += '<div class="grid2"><div>' + stat('Indoors', fmtTemp(G.indoor ?? 14)) + stat('Outside now', fmtTemp(Weather.temp())) + stat('Wood the fires need each day', need + ' logs') + stat('Dry wood in the shed', Math.floor(S().dry) + ' logs') + stat('People', aliveCount() + ' of 20') + '</div><div>';
    h += '<p class="sub">' + (S().dry >= need * 2 ? 'Enough dry wood for the next days.' : S().dry >= need ? 'Dry wood for one more day. Bring more in.' : '<b>Not enough dry wood for tomorrow.</b> Green wood burns poorly and the bunkhouse will go cold.') + '</p>';
    if (sick.length) h += '<p class="sub">Unwell: ' + sick.map(p => p.name + ' (' + Math.round(G.people[p.id].health) + ')').join(', ') + '</p>';
    h += '</div></div><div class="row">';
    if (G.min >= 17 * 60) h += '<button class="gold" data-a="night">Begin the night<small>Post the watch and sleep</small></button>';
    else h += '<button data-a="wait">Rest until evening<small>Time passes to 18:00</small></button>';
    h += '<button data-a="people">People &amp; posts</button></div>';
    UI.panel(h, { night: () => { UI.close(); Game.beginNight() }, wait: () => { G.min = Math.max(G.min, 18 * 60); UI.close(); UI.toast('Evening comes.') }, people: () => people('jobs') });
  }

  /* ---------- Smokehouse and racks ---------- */
  function smoke() {
    reopen = smoke;
    const fresh = sum(S().fresh), racks = sum(S().racks), fat = sum(S().fat), scraps = sum(S().scraps);
    let h = '<div class="tag">Smokehouse &amp; drying racks</div><h2>Use the whole animal</h2><div class="grid2"><div>';
    h += stat('Fresh meat', fresh + (fresh ? ' · oldest ' + ageWord(S().fresh.reduce((a, b) => b.age > a.age ? b : a), spoilAge()) : ''));
    h += stat('On the racks', racks + ' / 170');
    for (const b of S().racks.slice(0, 3)) h += '<div class="sub">' + b.n + ' portions</div>' + bar(b.age, '#c97a4a');
    h += stat('Dried meat (food and trade)', S().dried);
    h += stat('Fat', fat) + stat('Tallow (lamps)', S().tallow) + stat('Bone &amp; sinew', S().bone);
    h += stat('Scraps in the yard', scraps ? '<b style="color:#ff9a8a">' + scraps + '</b>' : '0');
    h += '</div><div><p class="sub">Fresh meat spoils in ' + spoilAge() + ' days this season unless it goes on the racks. Meat on the racks dries in about two days. Scraps left lying draw predators to the wall: burn them, feed them to the dogs, or haul them far away on your next trip.</p>';
    h += '<div class="row"><button data-a="hang" ' + (fresh && racks < 170 ? '' : 'disabled') + '>Hang meat<small>Up to 25 · 40 min</small></button>';
    h += '<button data-a="render" ' + (fat ? '' : 'disabled') + '>Render fat<small>Fat → tallow · 30 min</small></button></div>';
    h += '<div class="row"><button data-a="burn" ' + (scraps && S().dry >= 1 ? '' : 'disabled') + '>Burn scraps<small>1 dry log per 6</small></button>';
    h += '<button data-a="dogs" ' + (scraps && G.dogs.n ? '' : 'disabled') + '>Feed scraps to dogs<small>Up to ' + G.dogs.n + '</small></button>';
    h += '<button data-a="haul" ' + (scraps ? '' : 'disabled') + '>' + (G.haulScraps ? 'Will haul away ✓' : 'Haul away next trip') + '<small>Takes room in packs</small></button></div></div></div>';
    UI.panel(h, {
      hang: chore(40, () => { let n = Math.min(25 + (homeWith('butcher') ? 10 : 0), 170 - racks); S().fresh.sort((a, b) => b.age - a.age); while (n > 0 && S().fresh.length) { const b = S().fresh[0], k = Math.min(b.n, n); b.n -= k; n -= k; addBatch(S().racks, k, b.src); if (!b.n) S().fresh.shift() } }),
      render: chore(30, () => { const k = takeBatch(S().fat, 8); S().tallow += k; UI.toast('+' + k + ' tallow') }),
      burn: chore(30, () => { const k = Math.min(scraps, Math.floor(S().dry) * 6); takeBatch(S().scraps, k); S().dry -= Math.ceil(k / 6); UI.toast(k + ' scraps burned') }),
      dogs: chore(15, () => { const k = takeBatch(S().scraps, G.dogs.n); G.dogs.fedEarly = k; UI.toast('The dogs ate ' + k + ' scraps') }),
      haul: () => { G.haulScraps = !G.haulScraps; smoke() }
    });
  }

  /* ---------- Woodshed ---------- */
  function shed() {
    reopen = shed;
    const need = Sim.woodNeed();
    let h = '<div class="tag">Woodshed</div><h2>Dead wood burns today. Live wood must dry.</h2><div class="grid2"><div>';
    h += stat('Dry logs', Math.floor(S().dry)) + stat('Kindling bundles', S().kindling) + stat('Matches', S().matches) + stat('The fires need', need + ' a day');
    h += '<p class="sub">Green wood stacks (how dry):</p>';
    if (!S().green.length) h += '<p class="sub">None.</p>';
    for (const b of S().green) h += '<div class="sub">' + b.n + ' logs</div>' + bar(b.d, '#9fc48a');
    h += '</div><div><p class="sub">Standing dead trees give dry wood you can burn tonight. Living trees give green wood that must dry in the stack: about five days in the Deep Cold, longer in the storms, two or three in the Soft Weeks. Green wood that has to be burned gives half the heat.</p>';
    h += '<div class="row"><button data-a="split" ' + (S().dry >= 1 ? '' : 'disabled') + '>Split kindling<small>1 dry log → 3 bundles · 20 min</small></button>';
    h += '<button data-a="build">Build &amp; repair<small>Walls, fire lines, pits</small></button></div></div></div>';
    UI.panel(h, { split: chore(20, () => { S().dry -= 1; S().kindling += 3 }), build: () => { UI.close(); Game.startBuild() } });
  }

  /* ---------- Tannery ---------- */
  function tannery() {
    reopen = tannery;
    const hides = S().hides;
    let h = '<div class="tag">Tannery</div><h2>Hide becomes leather; leather becomes coats</h2><div class="grid2"><div>';
    h += stat('Raw hides', sum(hides) + (hides.length ? ' · oldest ' + ageWord(hides.reduce((a, b) => b.age > a.age ? b : a), seasonOf(G.day).id === 'soft' ? 4 : 6) : '')) + stat('Leather', S().leather);
    h += '<div class="row"><button data-a="tan" ' + (sum(hides) ? '' : 'disabled') + '>Scrape &amp; tan a hide<small>+2 leather · 90 min</small></button></div>';
    const q = heroIs('yara') || homeWith('tanner') ? 'warm' : 'good';
    h += '<p class="sub">Make clothing (' + q + ' quality) for whoever needs it most:</p><div class="row">';
    for (const k in CLOTHES) h += '<button data-a="sew" data-k="' + k + '" ' + (S().leather >= CLOTHES[k].leather ? '' : 'disabled') + '>' + CLOTHES[k].name + '<small>' + CLOTHES[k].leather + ' leather</small></button>';
    h += '</div></div><div><table><tr><th>Who</th><th>Coat</th><th>Mitts</th><th>Boots</th></tr>';
    const word = v => ['<b style="color:#ff9a8a">none</b>', 'worn', 'good', '<b>warm</b>'][v];
    for (const p of alive().sort((a, b) => warmth(a.id) - warmth(b.id)).slice(0, 8)) { const c = G.people[p.id].clothes; h += '<tr><td>' + p.name + '</td><td>' + word(c.coat) + '</td><td>' + word(c.mitts) + '</td><td>' + word(c.boots) + '</td></tr>' }
    h += '</table><p class="sub">The eight coldest are shown. Clothes wear out over each year.</p></div></div>';
    UI.panel(h, {
      tan: chore(90, () => { takeBatch(S().hides, 1); S().leather += 2 }),
      sew: b => { const k = b.dataset.k; let best = null; for (const p of alive()) { const v = G.people[p.id].clothes[k]; if (!best || v < best.v) best = { id: p.id, v } } if (best && Sim.sew(best.id, k)) { UI.toast(CLOTHES[k].name + ' for ' + name(best.id)); Fort.advance(60) } tannery() }
    });
  }

  /* ---------- Kennel ---------- */
  function kennel() {
    reopen = kennel;
    const per = heroIs('anouk') || partyHas('musher') ? 'Anouk’s team runs a long way on little food.' : 'Each dog on a trip eats a meal from the load.';
    let h = '<div class="tag">Kennel</div><h2>' + plural(G.dogs.n, 'dog') + '</h2><div class="grid2"><div>';
    h += stat('Hunger', G.dogs.hungry ? '<b style="color:#ff9a8a">hungry ' + G.dogs.hungry + ' day(s)</b>' : 'fed') + stat('Sled and gear', Math.round(S().gear) + '%') + stat('Scraps', sum(S().scraps)) + stat('Fat', sum(S().fat));
    h += '</div><div><p class="sub">Dogs eat at dawn: scraps first, then fat, then meat. A sled team needs at least four dogs and gear above 30%. ' + per + ' Bone and sinew keep the sleds mended.</p></div></div>';
    UI.panel(h, {});
  }

  /* ---------- Radio shack ---------- */
  function radio() {
    reopen = radio;
    const on = Sim.radioOn(), op = Sim.W().radio.map(name);
    let h = '<div class="tag">Radio shack</div><h2>' + (on ? 'The set is warm and humming' : 'Static') + '</h2>';
    if (!op.length) h += '<p><b>Nobody is on the radio.</b> Assign someone to the radio in People &amp; posts to hear the weather.</p>';
    else if (!on) h += '<p><b>No batteries.</b> The freight sled brings them once a year.</p>';
    else {
      const tw = G.tomorrow;
      h += '<p>' + op.join(' and ') + ' on the set. Battery ' + Math.round(S().charge * 100) + '%, spares: ' + S().batteries + '.</p>';
      h += stat('Tonight', fmtTemp(Weather.temp(23 * 60))) + stat('Tomorrow', (tw.storm ? '<b>storm</b>, ' : '') + fmtTemp(tw.base) + ', ' + Weather.strength(tw.wind) + ' wind from the ' + Weather.fromWord(tw.dir));
      const nd = G.day + 1 > YEAR_DAYS ? 1 : G.day + 1;
      if (seasonOf(nd).id !== seasonOf(G.day).id) h += '<p><b>The season turns tomorrow: ' + seasonOf(nd).name + '.</b></p>';
      if (G.day < SLED_DAY && G.sledYear !== G.year) h += '<p class="sub">The collective says the freight sled will reach you on day ' + SLED_DAY + '. They hope for 150 portions of dried meat.</p>';
      h += '<p class="sub">While you are out, the radio carries word of trouble at the fort to the party.</p>';
    }
    UI.panel(h, {});
  }

  /* ---------- Fire pit and markers ---------- */
  function fire() {
    const gathered = Object.keys(Fort.agents).length;
    const story = PERSON.paulo && G.people.paulo.alive && !isOut('paulo');
    UI.panel('<div class="tag">The fire pit</div><h2>' + (G.min >= 17 * 60 ? 'The evening fire' : 'Cold ashes') + '</h2><p>' + gathered + ' people are about the yard. ' + (story && G.min >= 17 * 60 ? 'Paulo is telling the one about the mammoth that walked through the old gate and left it standing.' : 'Nights here are long; the fire is where the outpost talks them through.') + '</p>', {});
  }
  function markers() {
    let h = '<div class="tag">By the gate</div><h2>Remembered</h2>';
    if (!G.markers.length) h += '<p>No markers yet. Everyone who came here is still here.</p>';
    else h += '<table>' + G.markers.map(m => '<tr><td><b>' + m.name + '</b></td><td>' + m.cause + '</td><td>Year ' + m.year + ', day ' + m.day + '</td></tr>').join('') + '</table>';
    UI.panel(h, {});
  }
  function wall(s) {
    const per = heroIs('tomas') || homeWith('builder') ? 40 : 20, need = Math.ceil((100 - s.hp) / per);
    UI.panel('<div class="tag">' + POSTS[s.side].name + '</div><h2>' + (s.gate ? 'The gate' : 'Wall stakes') + '</h2>' + bar(s.hp / 100, s.hp > 60 ? '#8fd18a' : '#f0c060') + '<p>' + (s.hp >= 100 ? 'Sound.' : s.hp <= 0 ? '<b>A gap.</b> Anything can walk through.' : 'Damaged. Wolves look for stretches like this.') + '</p>' + (s.hp < 100 ? '<div class="row"><button class="gold" data-a="fix" ' + (S().dry >= need ? '' : 'disabled') + '>Mend it<small>' + need + ' dry logs · 20 min</small></button></div>' : ''), {
      fix: () => { if (Sim.spend(need)) { s.hp = 100; Fort.advance(20); Sound.play('build'); UI.close() } }
    });
  }
  function person(id) {
    const p = PERSON[id], q = G.people[id];
    UI.panel('<div class="who">' + portrait(id) + '<div><div class="tag">' + p.title + '</div><h2>' + p.name + '</h2></div></div>' + hp(id) +
      '<p>' + SKILLS[p.skill].town + ' at home. ' + SKILLS[p.skill].field + ' in the field. Carries a <b>' + p.rifle + '</b> rifle.</p>' + stat('Day job', JOBS[q.job].name) + stat('Night post', POSTS[q.post].name) + stat('Warmth of clothes', warmth(id) + ' / 9'), {});
  }

  /* ---------- People and posts ---------- */
  function people(tab = 'jobs') {
    reopen = () => people(tab);
    let h = '<div class="tag">People &amp; posts</div><h2>' + aliveCount() + ' of twenty</h2><div class="tabs"><button data-a="tab" data-t="jobs" class="' + (tab === 'jobs' ? 'on' : '') + '">Day jobs</button><button data-a="tab" data-t="posts" class="' + (tab === 'posts' ? 'on' : '') + '">Night posts &amp; rifles</button><button data-a="auto">Auto-assign</button></div>';
    if (tab === 'posts') {
      const tally = {}; for (const k of POST_ORDER) tally[k] = 0;
      for (const p of alive()) if (p.id !== G.hero && !isOut(p.id)) tally[G.people[p.id].post] += riflePower(p.id);
      h += '<p class="sub">Tap a post to move someone. Rifle strength by wall: ' + ['north', 'east', 'south', 'west'].map(k => POSTS[k].short + ' <b>' + tally[k] + '</b>').join(' · ') + '. You stand the night with the great rifle wherever you walk. Tallow for lamps: ' + S().tallow + '.</p>';
    } else h += '<p class="sub">Tap a job to change it. Woodcutters fell the trees nearest the wall, and the forest edge moves back.</p>';
    h += '<div class="grid">';
    for (const p of PEOPLE) {
      const q = G.people[p.id];
      if (!q.alive) { h += '<div class="pp off"><b>' + p.name + '</b><span>remembered</span></div>'; continue }
      if (p.id === G.hero) { h += '<div class="pp on"><b>' + p.name + '</b><span>you · great rifle</span></div>'; continue }
      const val = tab === 'jobs' ? JOBS[q.job].name : POSTS[q.post].name + ' · ' + p.rifle;
      h += '<button class="pp" data-a="cycle" data-id="' + p.id + '"' + (isOut(p.id) ? ' disabled' : '') + '><b>' + p.name + '</b><span>' + (isOut(p.id) ? 'out with you' : val) + '</span>' + hp(p.id) + '</button>';
    }
    h += '</div>';
    UI.panel(h, {
      tab: b => people(b.dataset.t),
      cycle: b => {
        const q = G.people[b.dataset.id];
        if (tab === 'jobs') q.job = JOB_ORDER[(JOB_ORDER.indexOf(q.job) + 1) % JOB_ORDER.length];
        else q.post = POST_ORDER[(POST_ORDER.indexOf(q.post) + 1) % POST_ORDER.length];
        people(tab);
      },
      auto: () => { autoAssign(); people(tab) }
    });
  }
  function autoAssign() {
    const list = alive().filter(p => p.id !== G.hero);
    const prefer = { woodcutter: 'wood', smoker: 'racks', butcher: 'racks', tanner: 'tannery', musher: 'kennel', dogs: 'kennel', radio: 'radio', carpenter: 'repair', builder: 'repair', firekeeper: 'hearth', healer: 'rest', cook: 'racks', hauler: 'wood' };
    let i = 0;
    for (const p of list) {
      const q = G.people[p.id];
      q.job = prefer[p.skill] || ['wood', 'racks', 'tannery', 'repair', 'wood'][i % 5];
      if (q.health < 45) q.job = 'rest';
      q.post = q.health < 40 ? 'sleep' : ['north', 'east', 'west', 'south', 'sleep'][i % 5];
      if (p.skill === 'nighteyes') q.post = 'north';
      i++;
    }
    if (!list.some(p => G.people[p.id].job === 'radio') && list.length) G.people[list.find(p => p.skill !== 'woodcutter').id].job = 'radio';
  }

  /* ---------- The party: who goes out through the gate ---------- */
  function party(onGo) {
    const sel = new Set(G.lastParty ? G.lastParty.filter(id => G.people[id].alive && id !== G.hero && G.people[id].health > 30) : []);
    let sled = !!G.lastSled;
    const render = () => {
      const members = [...sel];
      const leave = members.reduce((a, id) => a + riflePower(id), 0) + riflePower(G.hero);
      const home = fortRifles() - leave;
      const all = totalRifles();
      const dogsOk = G.dogs.n >= 4 && S().gear >= 30;
      const cost = sled ? Math.ceil(Math.min(G.dogs.n, 6) * (heroIs('anouk') || sel.has('anouk') ? .5 : 1)) : 0;
      let h = '<div class="tag">At the gate · day ' + G.day + ', ' + seasonOf(G.day).name + '</div><h2>Who comes with you?</h2>';
      h += '<p class="sub">Pick one to four. Each one brings their rifle and their skill, and each one is missing from the wall until you are home. You carry the great rifle; it leaves with you.</p>';
      h += '<div class="grid">';
      for (const p of PEOPLE) {
        if (p.id === G.hero) continue;
        const q = G.people[p.id], ok = q.alive && q.health > 30;
        h += '<button class="pp ' + (sel.has(p.id) ? 'on' : '') + '" data-a="pick" data-id="' + p.id + '" ' + (ok ? '' : 'disabled') + '><b>' + p.name + '</b><span>' + (q.alive ? (ok ? SKILLS[p.skill].field : 'too unwell') : 'remembered') + ' · ' + p.rifle + '</span></button>';
      }
      h += '</div><div class="grid2"><div>';
      h += '<p><b>Out with you:</b> ' + (members.length + 1) + ' people, rifle strength ' + leave + '</p>';
      h += '<p><b>Left on the wall:</b> ' + atHome().filter(p => !sel.has(p.id) && p.id !== G.hero).length + ' people, rifle strength ' + home + ' of ' + all + '</p>';
      h += bar(home / Math.max(1, all), home / all > .6 ? '#8fd18a' : home / all > .4 ? '#f0c060' : '#e2675a');
      h += '<p class="sub">' + (home / all > .6 ? 'The wall is well held.' : home / all > .4 ? 'The wall is thin while you are gone.' : '<b>The wall is weak.</b> Trouble at the fort is likely to cost something.') + '</p>';
      h += '</div><div><button data-a="sled" class="' + (sled ? 'on' : '') + '" ' + (dogsOk ? '' : 'disabled') + '>' + (sled ? '✓ ' : '') + 'Take the dog sled<small>' + (dogsOk ? 'Faster, carries ' + CARRY_SLED + '. Costs ' + cost + ' fat or meat.' : 'Needs 4 dogs and working gear') + '</small></button>';
      h += '<div class="row"><button class="gold" data-a="go" ' + (members.length ? '' : 'disabled') + '>Leave by the gate</button><button data-a="stay">Stay inside</button></div></div></div>';
      UI.panel(h, {
        pick: b => { const id = b.dataset.id; if (sel.has(id)) sel.delete(id); else if (sel.size < 4) sel.add(id); else UI.toast('Four is the most the wall can spare.'); render() },
        sled: () => { sled = !sled; render() },
        stay: () => UI.close(),
        go: () => {
          // feed the dogs for the trip from the stores
          if (sled) { let need = cost; need -= takeBatch(S().fat, need); if (need > 0) need -= takeBatch(S().fresh, need); if (need > 0) { const d = Math.min(S().dried, need); S().dried -= d; need -= d } }
          G.lastParty = [...sel]; G.lastSled = sled;
          UI.close(); onGo([...sel], sled);
        }
      });
    };
    render();
  }

  /* ---------- The menu: everything that is not on the HUD ---------- */
  function menu(tab = 'stores') {
    const tabs = [['stores', 'Stores'], ['people', 'People'], ['valley', 'Valley'], ['promises', 'Promises'], ['help', 'How to play'], ['settings', 'Settings']];
    let h = '<div class="tag">Year ' + G.year + ' · day ' + G.day + ' of ' + YEAR_DAYS + ' · ' + seasonOf(G.day).name + '</div><h2>Herdfall</h2><div class="tabs">' + tabs.map(([k, l]) => '<button data-a="tab" data-t="' + k + '" class="' + (tab === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
    if (tab === 'stores') {
      h += '<div class="grid2"><div>' + stat('Dry wood', Math.floor(S().dry)) + stat('Green wood (drying)', greenWood()) + stat('Kindling', S().kindling) + stat('Fresh meat', sum(S().fresh)) + stat('On the racks', sum(S().racks)) + stat('Dried meat', S().dried) + stat('Flour', S().flour) + '</div><div>' +
        stat('Raw hides', sum(S().hides)) + stat('Leather', S().leather) + stat('Fat / tallow', sum(S().fat) + ' / ' + S().tallow) + stat('Bone &amp; sinew', S().bone) + stat('Scraps', sum(S().scraps)) + stat('Cartridges', '<b>' + S().cartridges + '</b>' + (S().brass ? ' <small>+ ' + S().brass + ' spent brass</small>' : '')) + stat('Radio batteries', S().batteries + ' + ' + Math.round(S().charge * 100) + '%') + stat('Dogs', G.dogs.n) + '</div></div>';
      h += '<p class="sub">Food lasts about ' + Math.floor(food() / Math.max(1, aliveCount())) + ' days. Dry wood lasts about ' + Math.floor(S().dry / Math.max(1, Sim.woodNeed())) + ' days. Wall: ' + Math.round(Fort.wallScore()) + '%.</p>';
      if (G.place === 'fort' && !Night.active()) h += '<div class="row"><button data-a="build">Build &amp; repair outside the wall</button><button data-a="pp">People &amp; posts</button></div>';
    } else if (tab === 'people') {
      h += '<table><tr><th></th><th>Who</th><th>Health</th><th>Job</th><th>Night</th></tr>' + PEOPLE.map(p => { const q = G.people[p.id]; return '<tr><td>' + portrait(p.id) + '</td><td><b>' + p.name + '</b><div class="sub">' + p.title + '</div></td><td style="width:22%">' + (q.alive ? hp(p.id) : 'remembered') + '</td><td>' + (q.alive ? (p.id === G.hero ? 'you' : isOut(p.id) ? 'out with you' : JOBS[q.job].short) : '') + '</td><td>' + (q.alive && p.id !== G.hero ? POSTS[q.post].short : '') + '</td></tr>' }).join('') + '</table>';
    } else if (tab === 'valley') {
      const edge = Valley.forestEdge(), fh = Valley.forestHealth(), sc = Sim.score();
      h += '<div class="grid2"><div>' + stat('Valley health', sc.valley + '%') + bar(sc.valley / 100, '#8fd18a') + stat('Forest near the outpost', Math.round(fh * 100) + '% standing') + stat('Forest edge', Math.round(edge) + ' m from the wall') + stat('The great herd', '~' + G.land.herd + ' animals') + stat('Hunting pressure near the fort', G.land.pressure < 2 ? 'light' : G.land.pressure < 5 ? 'heavy: the herd is shifting east' : '<b>very heavy</b>: the herd avoids you') + stat('Predators', G.land.predator < 2 ? 'wary of the outpost' : G.land.predator < 5 ? 'learning where you live' : '<b>they know the smell of this place</b>') + '</div><div>';
      h += stat('Years the outpost has stood', sc.years.toFixed(1)) + stat('People alive', sc.alive + ' / 20') + stat('Clean kills', G.score.clean) + stat('Animals lost wounded', G.score.lost) + stat('Driven off at the wall', G.score.drivenOff) + stat('Killed at the wall', G.score.killed) + stat('Wasted (portions and parts)', G.score.waste) + stat('Score so far', '<b>' + sc.total + '</b>') + '</div></div>';
      h += '<p class="sub">You can live off a place and still leave it whole. Cutting near the wall pushes the forest back; hunting hard near the fort sends the herd away; scraps teach predators where you live.</p>';
    } else if (tab === 'promises') {
      h += '<p class="sub">Every thanks is a promise that nothing will be wasted. Kept: <b>' + G.score.kept + '</b> · Broken: <b>' + G.score.broken + '</b></p>';
      if (!G.animals.length) h += '<p>No animals taken yet.</p>';
      else h += '<table><tr><th>Animal</th><th>When</th><th>Thanks from</th><th>Promise</th></tr>' + G.animals.slice().reverse().slice(0, 20).map(a => '<tr><td>' + ANIMALS[a.kind].name + '</td><td>Y' + a.year + ' D' + a.day + '</td><td>' + (a.speaker ? name(a.speaker) : '') + '</td><td>' + (a.status === 'kept' ? '✓ kept' : a.status === 'broken' ? '<b style="color:#ff9a8a">broken</b>: ' + (a.wasteNote || 'waste') : a.waste ? 'at risk: ' + a.wasteNote : 'in hand') + '</td></tr>').join('') + '</table>';
    } else if (tab === 'help') {
      h += '<div class="grid2"><div><h3>The day</h3><p>Walk out the gate (bottom of the fort) to hunt and cut wood. Left thumb walks; drag with the right thumb to look. The camera drops to the ground as you leave and lifts again when you walk back in.</p><h3>The hunt</h3><p>Come in slowly, downwind. Raise the rifle, put the bead on the heart behind the shoulder, then press and hold <b>Breathe</b> to steady and release to fire, in the quiet between heartbeats. Wounding an animal and losing it costs you. Cartridges are few.</p><h3>The thanks</h3><p>After a kill, someone from your party gives thanks. It is a promise: carry the animal home and use all of it.</p></div><div><h3>The evening</h3><p>Hang meat on the racks, tan hides, stack wood, mend the wall, post people for the night. Tap buildings.</p><h3>The night</h3><p>Animals smell the drying meat. Walk the wall: <b>Torch</b> and <b>Shout</b> drive them off (better), <b>Shoot</b> kills (worse, and costs a cartridge). Fire lines and good walls do the rest.</p><h3>The year</h3><p>Deep Cold: ice safe, cold deadly. Storms: nobody leaves. Soft Weeks: rotten ice, open water. The freight sled comes on day ' + SLED_DAY + '.</p></div></div>';
    } else if (tab === 'settings') {
      const st = Game.settings;
      h += '<div class="row"><button data-a="music" class="' + (st.music ? 'on' : '') + '">Music ' + (st.music ? 'on' : 'off') + '</button><button data-a="fx" class="' + (st.fx ? 'on' : '') + '">Sounds ' + (st.fx ? 'on' : 'off') + '</button><button data-a="quality" class="' + (st.high ? 'on' : '') + '">3D detail: ' + (st.high ? 'high' : 'low') + '</button></div>';
      h += '<div class="row"><button data-a="save">Save now</button><button data-a="title">Save and leave to title</button></div><p class="sub">The game saves itself every morning and whenever you come through the gate.</p>';
    }
    UI.panel(h, {
      tab: b => menu(b.dataset.t), build: () => { UI.close(); Game.startBuild() }, pp: () => people('jobs'),
      music: () => { Game.settings.music = !Game.settings.music; Game.applySettings(); menu('settings') },
      fx: () => { Game.settings.fx = !Game.settings.fx; Game.applySettings(); menu('settings') },
      quality: () => { Game.settings.high = !Game.settings.high; Game.applySettings(); menu('settings') },
      save: () => { UI.toast(Store.save(G) ? 'Saved.' : 'Could not save on this phone.') },
      title: () => { saveGame(); UI.close(); Game.toTitle() }
    });
  }

  /* ---------- Reports ---------- */
  function dawn(lines, after) {
    UI.panel('<div class="tag">Morning · year ' + G.year + ', day ' + G.day + '</div><h2>' + (G.weather.storm ? 'The storm' : seasonOf(G.day).id === 'soft' ? 'A soft grey morning' : 'A hard bright morning') + '</h2>' + (lines.length > 5 ? '<div class="grid2"><div>' + lines.slice(0, Math.ceil(lines.length / 2)).map(l => '<p>' + l + '</p>').join('') + '</div><div>' + lines.slice(Math.ceil(lines.length / 2)).map(l => '<p>' + l + '</p>').join('') + '</div></div>' : lines.map(l => '<p>' + l + '</p>').join('')) + '<div class="row"><button class="gold" data-a="ok">To the day</button></div>', { ok: () => UI.close() }, { onClose: after, noClose: true });
  }
  function freight(after) {
    const quota = 150;
    let send = clamp(Math.floor((S().dried - 80) / 25) * 25, 0, quota); // keep about four days of food at home
    const r = () => {
      const cart = Math.round((8 + send / 10) * G.standing), flour = 25 + Math.round(send / 4), bat = send >= 60 ? 2 : 1;
      UI.panel('<div class="tag">Day ' + SLED_DAY + ' · the ice road</div><h2>The freight sled from the collective</h2><p>Twelve dogs and two drivers came up the Deep Cold ice. They ask for ' + quota + ' portions of dried meat for the towns down the line. They bring what the outpost cannot make.</p>' +
        '<div class="grid2"><div>' + stat('Dried meat in store', S().dried) + stat('You send', '<b>' + send + '</b>') + '<div class="row"><button data-a="m">−25</button><button data-a="p">+25</button></div><p class="sub">That leaves <b>' + (S().dried - send) + '</b> at home: about ' + plural(Math.floor((S().dried - send) / Math.max(1, aliveCount() * .85)), 'day') + ' of food without new meat.</p></div><div>' +
        stat('Cartridges', '+' + cart) + stat('Flour', '+' + flour) + stat('Radio batteries', '+' + bat) + stat('Matches', '+20') + '<p class="sub">' + (send >= quota ? 'They will be glad. Next year they will send more.' : 'They will understand. But the towns will go short, and the collective will remember.') + '</p></div></div><div class="row"><button class="gold" data-a="go">Load the sled</button></div>', {
        m: () => { send = Math.max(0, send - 25); r() }, p: () => { send = Math.min(S().dried, send + 25); r() },
        go: () => {
          S().dried -= send; S().cartridges += cart; S().flour += flour; S().batteries += bat; S().matches += 20;
          G.standing = clamp(G.standing + (send >= quota ? .1 : send >= quota * .6 ? 0 : -.15), .5, 1.5);
          G.sledYear = G.year; G.pendingSled = false; G.stats.sent = (G.stats.sent || 0) + send;
          logEvent('The freight sled took ' + send + ' portions of dried meat.');
          UI.close();
        }
      }, { noClose: true, onClose: after });
    };
    G.freightVisit = true; r();
  }
  function year(after) {
    const ly = G.lastYear || {}, sc = Sim.score();
    UI.panel('<div class="tag">The year turns</div><h2>Year ' + (G.year - 1) + ' is done. The outpost stood.</h2>' +
      '<div class="grid2"><div>' + stat('People alive', sc.alive + ' / 20') + stat('The herd', (ly.herd || G.land.herd) + ' → ' + G.land.herd) + stat('Forest edge', Math.round(Valley.forestEdge()) + ' m from the wall') + stat('Valley health', sc.valley + '%') + '</div><div>' + stat('Promises kept', G.score.kept) + stat('Promises broken', G.score.broken) + stat('Driven off at the wall', G.score.drivenOff) + stat('Score', '<b>' + sc.total + '</b>') + '</div></div>' +
      '<p class="sub">Clothes wore thin over the year. The herd has calved. Trees cut five years ago are coming back.</p><div class="row"><button class="gold" data-a="ok">Into the Deep Cold</button></div>', { ok: () => UI.close() }, { onClose: after, noClose: true });
  }
  function gameOver() {
    const sc = Sim.score();
    Store.clear();
    UI.panel('<div class="tag">The outpost has failed</div><h2>The gate is closed</h2><p>' + G.gameOver + '</p>' +
      '<div class="grid2"><div>' + stat('Years the outpost stood', sc.years.toFixed(1)) + stat('Of the twenty, still alive', sc.alive) + stat('Valley health', sc.valley + '%') + stat('The herd', G.land.herd) + '</div><div>' + stat('Clean kills', G.score.clean) + stat('Promises kept / broken', G.score.kept + ' / ' + G.score.broken) + stat('Animals driven off', G.score.drivenOff) + stat('Final score', '<b>' + sc.total + '</b>') + '</div></div>' +
      (G.markers.length ? '<p class="sub">Remembered: ' + G.markers.map(m => m.name).join(', ') + '.</p>' : '') + '<div class="row"><button class="gold" data-a="t">Back to the title</button></div>', { t: () => { UI.close(); Game.toTitle() } }, { noClose: true });
    const best = Store.get('best', 0); if (sc.total > best) Store.set('best', sc.total);
  }

  /* ---------- Choosing who you are ---------- */
  function choose(onPick, survivors) {
    const ids = survivors ? survivors : Object.keys(HEROES);
    let h = '<div class="tag">' + (survivors ? 'Someone must lead the hunts now' : 'Choose who you are') + '</div><h2>' + (survivors ? 'Who takes up the great rifle?' : 'Five people, five ways of seeing') + '</h2><p class="sub">This does not change how you fight. It changes what you notice. The others stay in town with their skills.</p><div class="grid">';
    for (const id of ids) {
      const p = PERSON[id];
      h += '<button class="pp" data-a="pick" data-id="' + id + '"><div class="who">' + portrait(id) + '<div><b>' + p.name + '</b><div>' + p.title + '</div></div></div><span class="sub" style="color:inherit">' + (HEROES[id] ? HEROES[id].notice : SKILLS[p.skill].field + '.') + '</span></button>';
    }
    h += '</div>';
    UI.panel(h, { pick: b => { UI.close(); onPick(b.dataset.id) } }, { noClose: !!survivors });
  }

  return { bunk, smoke, shed, tannery, kennel, radio, fire, markers, wall, person, people, party, menu, dawn, freight, year, gameOver, choose, autoAssign, portrait };
})();
