/* =====================================================================
   HERDFALL · 12 · OUTSIDE THE WALLS (3D, eye level)
   Contents: entering and leaving · moving and looking · the clock and
   the cold · the herd · tracks · companions · ice · trees and wood ·
   caches · fire · the bear, mammoths and wolves · actions · drawing.
   ===================================================================== */
const Wild = (() => {
  const W3 = World3D, V = Valley;
  const me = { x: 0, z: 30, yaw: Math.PI, pitch: 0, bodyT: 37, heart: 64, exert: 0, soaked: false, riding: false, speed: 0, bob: 0, sinceHour: 0 };
  let active = false, t = 0, crumbs = [], herd = null, band = [], wolves = [], mammoths = [], bear = null, trackList = [], task = null, fire = null, lastSay = {}, felledView = {}, treeGrid = null;
  let warnedDark = false, falling = null, camAnim = null, rising = null, checked = new Set();
  const say = (id, text, key, gap = 50) => { const k = key || id + text; if (lastSay[k] && t - lastSay[k] < gap) return; lastSay[k] = t; UI.say(name(id), text, 4600) };
  const companion = skill => G.party && G.party.members.find(id => PERSON[id].skill === skill && P(id).alive);
  const forward = () => [-Math.sin(me.yaw), -Math.cos(me.yaw)];

  /* ---------- Trees: a grid for quick lookups ---------- */
  function grid() {
    if (treeGrid) return treeGrid;
    treeGrid = new Map();
    for (const tr of V.trees()) { const k = Math.floor(tr.x / 10) + ',' + Math.floor(tr.z / 10); if (!treeGrid.has(k)) treeGrid.set(k, []); treeGrid.get(k).push(tr) }
    return treeGrid;
  }
  function treesNear(x, z, r = 1) {
    const out = [], cx = Math.floor(x / 10), cz = Math.floor(z / 10);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const l = grid().get((cx + i) + ',' + (cz + j)); if (l) for (const tr of l) if (!felledView[tr.key]) out.push(tr) }
    return out;
  }
  function refreshFelled() { felledView = {}; for (const tr of V.trees()) if (V.isFelled(tr)) felledView[tr.key] = true }

  /* ---------- Entering through the gate ---------- */
  function enter(members, sled) {
    const kit = { kindling: Math.min(4, G.s.kindling), matches: Math.min(8, G.s.matches) };
    G.s.kindling -= kit.kindling; G.s.matches -= kit.matches;
    const dogs = sled ? Math.min(6, G.dogs.n) : 0;
    G.party = { members, sled, dogs, carry: [], kit, startMin: G.min };
    if (sled) G.s.gear = Math.max(0, G.s.gear - 5);
    // scraps going out to be left far away
    if (G.haulScraps) { const n = Math.min(sum(G.s.scraps), 30); takeBatch(G.s.scraps, n); if (n) G.party.carry.push({ type: 'scraps', n, src: 0 }); G.haulScraps = false }
    G.place = 'wild';
    active = true; t = 0; task = null; fire = null; warnedDark = false; checked.clear();
    Object.assign(me, { x: 0, z: V.HALF_Z + 3.5, yaw: Math.PI, pitch: -.02, bodyT: 37, heart: 66, exert: 0, soaked: false, riding: false, sinceHour: 0 });
    crumbs = []; for (let i = 0; i < 40; i++) crumbs.push([0, V.HALF_Z + 3.5 - i * .3]);
    refreshFelled();
    W3.colourIce(heroIs('siv'));
    W3.updatePalisade();
    for (const id of members) W3.person(id).visible = true;
    if (sled) W3.team();
    planDay();
    Hunt.reset();
    camAnim = { t: 0, dur: 1.8, from: 46, to: 0 };
    Sound.play('open');
  }
  /* ---------- Back through the gate ---------- */
  function leave(why) {
    if (!active) return;
    active = false; task = null; UI.meter(null);
    for (const id in W3.people) W3.people[id].visible = false;
    if (W3.bear) W3.bear.visible = false;
    const got = unload();
    // the fire kit comes home
    G.s.kindling += G.party.kit.kindling; G.s.matches += G.party.kit.matches;
    // a wounded animal left out there is lost
    for (const e of allElk()) if (e.state === 'wounded' || e.state === 'bedded') { G.score.lost++; logEvent('A wounded ' + ANIMALS[e.kind].name + ' was lost.') }
    for (const e of allElk()) if (e.state === 'down' && !e.dressed) { const a = ANIMALS[e.kind]; G.caches.push({ x: e.x, z: e.z, items: { meat: a.meat }, src: e.rec ? e.rec.id : 0, age: 0, whole: true }) }
    if (heroDeadCheck()) return;
    G.party.members.forEach(id => { G.people[id].health = Math.max(1, G.people[id].health - Math.max(0, 36 - me.bodyT) * 6) });
    const last = G.party; G.party = null; G.place = 'fort';
    Sound.play('close');
    rising = { t: 0, cb: () => Game.backInside(got, why, last) };   // the camera lifts back over the wall
  }
  function unload() {
    const got = {};
    for (const b of G.party.carry) {
      got[b.type] = (got[b.type] || 0) + b.n;
      if (b.type === 'meat') addBatch(G.s.fresh, b.n, b.src);
      else if (b.type === 'hide') addBatch(G.s.hides, b.n, b.src);
      else if (b.type === 'fat') addBatch(G.s.fat, b.n, b.src);
      else if (b.type === 'bone') G.s.bone += b.n;
      else if (b.type === 'scraps') addBatch(G.s.scraps, b.n, b.src);
      else if (b.type === 'dry') G.s.dry += b.n;
      else if (b.type === 'green') G.s.green.push({ n: b.n, d: 0 });
    }
    G.party.carry = [];
    return got;
  }

  /* ---------- Carrying ---------- */
  function capacity() {
    let c = 0;
    for (const id of [G.hero, ...G.party.members]) c += PERSON[id].skill === 'hauler' ? CARRY_HAULER : CARRY_PERSON;
    if (G.party.sled) c += CARRY_SLED;
    return c;
  }
  const load = () => G.party.carry.reduce((a, b) => a + LOAD[b.type] * b.n, 0);
  /* Put things in the packs; what does not fit is left as a cache here. Returns what was left. */
  function take(items, src, x, z) {
    const left = {};
    for (const type of ['meat', 'hide', 'fat', 'bone', 'dry', 'green', 'scraps']) {
      let n = items[type] || 0; if (!n) continue;
      const room = Math.floor((capacity() - load()) / LOAD[type]), k = Math.min(n, Math.max(0, room));
      if (k > 0) { const b = G.party.carry.find(b => b.type === type && b.src === src); if (b) b.n += k; else G.party.carry.push({ type, n: k, src }) }
      if (n - k > 0) left[type] = n - k;
    }
    if (Object.keys(left).length) {
      const c = G.caches.find(c => Math.hypot(c.x - x, c.z - z) < 3);
      if (c) for (const k in left) c.items[k] = (c.items[k] || 0) + left[k];
      else G.caches.push({ x, z, items: left, src, age: 0 });
    }
    return left;
  }
  const words = items => Object.entries(items).filter(([, n]) => n > 0).map(([k, n]) => n + ' ' + ({ meat: 'meat', hide: n > 1 ? 'hides' : 'hide', fat: 'fat', bone: 'bone & sinew', dry: 'dry logs', green: 'green logs', scraps: 'scraps' }[k])).join(', ');

  /* ---------- The herd for today ---------- */
  function planDay() {
    const r = rng(G.seed + G.year * 131 + G.day * 17);
    const migrating = HERD_DAYS.includes(G.day), north = seasonOf(G.day).id === 'soft';
    const shift = clamp(G.land.pressure * 26, 0, 230);
    herd = null; band = []; wolves = []; mammoths = []; bear = null; trackList = [];
    const makeGroup = (n, kinds, cx, cz) => ({ cx, cz, alarm: 0, flee: null, off: [0, 0], elk: Array.from({ length: n }, (_, i) => ({ kind: kinds(i), fx: (r() - .5) * 70, fz: (r() - .5) * 110, x: cx, z: cz, h: 0, ph: r() * 9, state: 'graze', graze: r() * 5, hp: 2, rig: null })) });
    if (migrating) {
      const n = clamp(Math.round(G.land.herd / 15), 10, 30);
      const g = makeGroup(n, i => i % 7 === 0 ? 'bull' : i % 5 === 3 ? 'calf' : 'cow', 0, 0);
      g.route = { x: 205 + shift, z0: north ? 235 : -440, z1: north ? -440 : 235 };
      g.migrating = true; herd = g;
      for (const e of g.elk) { const p = routePos(g, Math.max(G.min, 6 * 60)); e.x = p[0] + e.fx; e.z = p[1] + e.fz }
      // tracks from dawn until now
      for (let m = 6 * 60 + 30; m < G.min; m += 6) { const p = routePos(g, m); dropTracks(p[0], p[1], m) }
      wolves = [0, 1, 2].map(i => ({ x: g.route.x + 40, z: 0, ph: i * 2, i, state: 'trail' }));
      if (north) mammoths = [0, 1, 2, 3].map(i => ({ x: 140 + i * 6, z: -80 + i * 9, vx: 0, vz: -.45, ph: i, i }));
    } else {
      const cx = 160 + r() * 220, cz = -300 + r() * 420;
      const g = makeGroup(6, i => i === 0 ? 'bull' : i === 5 ? 'calf' : 'cow', cx, cz); g.wander = [cx, cz];
      for (const e of g.elk) { e.fx *= .4; e.fz *= .4; e.x = cx + e.fx; e.z = cz + e.fz }
      herd = g;
      for (let k = 0; k < 40; k++) dropTracks(cx + (r() - .5) * 60, cz + (r() - .5) * 60, G.min - r() * 300);
    }
    if (r() < .45) { // giant deer in the old timber beyond the lake
      const cx = -300 - r() * 70, cz = -40 + r() * 160;
      const g = makeGroup(2, () => 'giant', cx, cz); g.wander = [cx, cz]; g.giant = true;
      for (const e of g.elk) { e.fx *= .2; e.fz *= .2; e.x = cx + e.fx; e.z = cz + e.fz }
      band.push(g);
    }
  }
  const allElk = () => [herd, ...band].filter(Boolean).flatMap(g => g.elk);
  function routePos(g, min) {
    const p = clamp((min - 6.5 * 60) / (13 * 60));
    const z = lerp(g.route.z0, g.route.z1, p), x = g.route.x + 30 * Math.sin(z / 90);
    return [x + g.off[0], z + g.off[1]];
  }
  function dropTracks(x, z, min) { for (let i = 0; i < 4; i++) trackList.push({ x: x + (Math.random() - .5) * 26, z: z + (Math.random() - .5) * 30, m: min + G.day * 1440 }); if (trackList.length > 1300) trackList.splice(0, 100) }
  const trackLife = () => heroIs('kele') ? 720 : partyHas('tracker') ? 400 : 200;

  function updateGroup(g, dt) {
    const living = g.elk.filter(e => e.state !== 'down' && e.state !== 'wounded' && e.state !== 'bedded');
    if (!living.length) return;
    let cx = 0, cz = 0; for (const e of living) { cx += e.x; cz += e.z } cx /= living.length; cz /= living.length; g.cx = cx; g.cz = cz;
    // what the herd senses of you
    const d = Math.min(...living.map(e => Math.hypot(e.x - me.x, e.z - me.z)));
    const w = Weather.wind(), wv = [Math.sin(w.dir), -Math.cos(w.dir)], to = [(cx - me.x) / (d || 1), (cz - me.z) / (d || 1)];
    const downwind = to[0] * wv[0] + to[1] * wv[1];
    const party = 1 + .22 * (G.party ? G.party.members.length : 0);
    let a = 0;
    if (downwind > .55 && d < 260) { a += .2 * (downwind - .55) / .45 * (1 - d / 260) * clamp(w.speed / 14, .5, 2); g.scent = true } else g.scent = false;
    if (me.speed > .2 && d < 120) a += .06 * (me.speed > 2.4 ? 3.2 : me.speed > 1 ? 1 : .3) * party * (me.riding ? 3 : 1) * (1 - d / 120);
    if (d < 40) a += .1 * (1 - d / 40);
    g.alarm = clamp(g.alarm + (a - .035) * dt, 0, 1.2);
    if (g.alarm >= 1 && !g.flee) startFlee(g);
    // movement
    if (g.flee) {
      g.flee.t -= dt;
      if (g.flee.t <= 0) { g.flee = null; g.alarm = .55 }
    } else if (g.migrating) { const p = routePos(g, G.min); g.cx = p[0]; g.cz = p[1] }
    else { g.wander[0] += Math.sin(t * .05 + g.cx) * dt * .3; g.wander[1] += Math.cos(t * .04) * dt * .3 }
    for (const e of g.elk) updateElk(g, e, dt);
  }
  function startFlee(g, from = me) {
    const dx = g.cx - from.x, dz = g.cz - from.z, d = Math.hypot(dx, dz) || 1;
    const run = 180 + Math.random() * 120;
    g.flee = { x: dx / d, z: dz / d, t: run / 9 };
    g.off[0] += dx / d * run; g.off[1] += dz / d * run * (g.migrating ? .4 : 1);
    if (g.wander) { g.wander[0] += dx / d * run; g.wander[1] += dz / d * run }
    g.alarm = 1;
    Sound.play('elk');
  }
  function updateElk(g, e, dt) {
    if (e.state === 'down') return;
    let tx, tz, sp = 1.1;
    if (e.state === 'wounded' || e.state === 'bedded') {
      if (e.state === 'bedded') { if (Math.hypot(me.x - e.x, me.z - e.z) < 32) { e.state = 'wounded'; e.bed = [e.x + (e.x - me.x) * 3, e.z + (e.z - me.z) * 3] } else { e.walk = false; e.alert = true; return } }
      tx = e.bed[0]; tz = e.bed[1]; sp = 3.4;
      if (Math.hypot(tx - e.x, tz - e.z) < 2) { e.state = 'bedded' }
    } else if (g.flee) { tx = e.x + g.flee.x * 30; tz = e.z + g.flee.z * 30; sp = 8.5 }
    else {
      const base = g.migrating ? routePos(g, G.min) : g.wander;
      tx = base[0] + e.fx; tz = base[1] + e.fz;
    }
    tx = clamp(tx, V.BOUNDS.x0 + 10, V.BOUNDS.x1 - 10); tz = clamp(tz, V.BOUNDS.z0 + 10, V.bayZ(tx) - 2);
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    e.alert = g.alarm > .5 || e.state === 'wounded';
    if (d > 1.5 && !(e.alert && !g.flee && e.state !== 'wounded')) {
      const s = Math.min(d, sp * dt * (d > 10 ? 1.4 : 1)); e.x += dx / d * s; e.z += dz / d * s; e.h = Math.atan2(dz, dx); e.walk = true; e.pace = sp; e.graze = 0;
    } else { e.walk = false; e.graze += dt }
    if (g === herd && herd.migrating && Math.random() < dt * .3) dropTracks(e.x, e.z, G.min);
  }

  /* ---------- Movement ---------- */
  function blockedByFort(x, z) {
    const hx = V.HALF_X + .5, hz = V.HALF_Z + .5;
    if (Math.abs(x) < hx && Math.abs(z) < hz) return !(Math.abs(x) < 1.6 && z > hz - 2.5);
    return false;
  }
  function move(dt) {
    const s = Input.stick(), look = Input.takeLook(), aiming = Hunt.aiming(); Input.takeTaps(); // taps mean nothing out here
    const sens = aiming ? .0016 * (Hunt.fov() / 66) * 3 : .0052;
    me.yaw -= look.x * sens; me.pitch = clamp(me.pitch - look.y * sens, -1.1, .9);
    if (me.face != null) { const dy = wrapAngle(me.face - me.yaw); me.yaw += dy * Math.min(1, dt * 4); me.pitch *= 1 - Math.min(1, dt * 4); if (Math.abs(dy) < .03) me.face = null } // turn to what matters
    if (task || aiming || bear && bear.encounter) { me.speed = 0; return }
    const mag = s.mag;
    let sp = mag < .1 ? 0 : me.riding ? 7.2 : mag > .88 || s.run ? 3.1 : 1.45 * (.4 + .6 * mag / .88);
    if (me.riding && companion('dogs')) sp *= 1.15;
    const [fx, fz] = forward(), rx = -fz, rz = fx;
    let vx = (fx * -s.y + rx * s.x), vz = (fz * -s.y + rz * s.x);
    const m = Math.hypot(vx, vz) || 1; vx /= m; vz /= m;
    let nx = me.x + vx * sp * dt, nz = me.z + vz * sp * dt;
    nx = clamp(nx, V.BOUNDS.x0 + 4, V.BOUNDS.x1 - 4); nz = clamp(nz, V.BOUNDS.z0 + 4, V.BOUNDS.z1 - 4);
    for (const tr of treesNear(nx, nz)) { const r = .45 + .028 * tr.h, d = Math.hypot(nx - tr.x, nz - tr.z); if (d < r) { nx = tr.x + (nx - tr.x) / d * r; nz = tr.z + (nz - tr.z) / d * r } }
    if (blockedByFort(nx, nz)) { nx = me.x; nz = me.z }
    me.speed = Math.hypot(nx - me.x, nz - me.z) / Math.max(dt, 1e-4);
    me.x = nx; me.z = nz;
    if (me.speed > .1) { me.bob += dt * me.speed * 3.2; const c = crumbs[0]; if (Math.hypot(c[0] - me.x, c[1] - me.z) > .9) { crumbs.unshift([me.x, me.z]); if (crumbs.length > 60) crumbs.pop() } }
    me.exert = clamp(me.exert + (sp > 2.5 ? .25 : -.08) * dt, 0, 1);
    // home again?
    if (Math.abs(me.x) < 1.6 && me.z < V.HALF_Z + .8 && me.z > V.HALF_Z - 1.5) leave('gate');
  }

  /* ---------- Clock and cold ---------- */
  function clock(dt) {
    const gmin = dt * 2; G.min += gmin; me.sinceHour += gmin;
    if (me.sinceHour >= 60) {
      me.sinceHour = 0;
      const news = Sim.hourOut();
      if (news) { if (Sim.radioOn()) UI.say('Radio', news, 6500); else G.pendingNews = (G.pendingNews || []).concat(news) }
      if (bear === null && Math.random() < (seasonOf(G.day).id === 'soft' ? .14 : .05) && Math.hypot(me.x, me.z) > 90) spawnBear();
    }
    const T = Weather.temp(), w = Weather.wind(), chill = Weather.chill(T, w.speed);
    const clothes = 1.45 - warmth(G.hero) * .1;
    let loss = Math.max(0, 36 - chill) * .000118 * gmin * clothes * (me.speed > .5 ? .6 : 1) * (partyHas('healer') ? .75 : 1) * (partyHas('cook') ? .92 : 1);
    if (me.soaked) loss *= 6;
    const nearFire = fire && Math.hypot(me.x - fire.x, me.z - fire.z) < 4.5 && G.min < fire.until;
    if (nearFire) { me.bodyT = Math.min(37, me.bodyT + .065 * gmin); if (me.soaked && Math.random() < gmin * .02) { me.soaked = false; UI.toast('Your clothes are dry.') } }
    else me.bodyT -= loss;
    // the heart: calm, cold, exertion, excitement
    const nearHerd = herd && Math.hypot(herd.cx - me.x, herd.cz - me.z) < 90 ? 10 : 0;
    const want = 60 + me.exert * 55 + Math.max(0, 36 - me.bodyT) * 9 + nearHerd + (Hunt.held() > 4 ? 12 : 0);
    me.heart += (want - me.heart) * dt * .4;
    if (me.bodyT < 35.4) say(companion('healer') || G.party.members[0], companion('healer') ? 'You are shivering. Make a fire, or we turn for home.' : 'You are shaking. We need a fire.', 'cold', 90);
    if (me.bodyT < 32.6) collapse();
    if (G.min > 19.5 * 60 && !warnedDark) { warnedDark = true; UI.toast('The light is going. Head for the gate.', 4000) }
    if (G.min > 21 * 60) { UI.toast('Darkness. The party feels its way home along the tracks.', 4500); G.people[G.hero].health -= 10; leave('dark') }
  }
  function collapse() {
    UI.toast('<b>You collapse in the cold.</b> The party carries you home.', 5000);
    G.people[G.hero].health -= 35; G.min += 90; leave('collapse');
  }
  function heroDeadCheck() {
    if (G.people[G.hero].health > 0) return false;
    Sim.die(G.hero, 'the cold, out in the valley');
    const last = G.party; G.party = null; G.place = 'fort';
    Game.backInside({}, 'hero-died', last);
    return true;
  }

  /* ---------- Ice ---------- */
  function iceCheck(dt) {
    const cm = V.ice(me.x, me.z);
    const need = me.riding ? V.ICE_NEED.sled : G.party.members.length ? V.ICE_NEED.party : V.ICE_NEED.walk;
    const [fx, fz] = forward(), ahead = V.ice(me.x + fx * 7, me.z + fz * 7);
    if (ahead !== null && ahead < need * 1.4 && me.speed > .2) {
      const siv = companion('icewalker');
      if (siv) say(siv, ahead < 2 ? 'Open water ahead. Stop.' : 'Grey ice ahead. Go around, or we go in.', 'siv', 18);
      else if (heroIs('siv')) UI.hint('The ice ahead sounds hollow under the snow.');
      if (G.party.sled && (heroIs('anouk') || companion('musher'))) say(companion('musher') || G.hero, 'The dogs won’t go on. Something is wrong with the ice.', 'dogsIce', 25);
    }
    if (cm === null) { me.onIce = false; return }
    me.onIce = true;
    if (cm < need * .55 || cm < 3) return breakThrough(cm);
    if (cm < need && me.speed > .2) { if (!me.crackT || t - me.crackT > 2.5) { me.crackT = t; Sound.play('thump'); UI.toast('The ice cracks under your feet.') } }
  }
  function breakThrough(cm) {
    Sound.play('lose');
    const fx = $('fade'); fx.style.background = '#1d4a70'; UI.fade(true); setTimeout(() => { UI.fade(false); setTimeout(() => fx.style.background = '', 600) }, 700);
    // back to where it held
    for (const c of crumbs) { const k = V.ice(c[0], c[1]); if (k === null || k > 12) { me.x = c[0]; me.z = c[1]; break } }
    me.speed = 0; me.soaked = true; me.bodyT = Math.min(me.bodyT, 34.8);
    if (me.riding) {
      me.riding = false; const lost = G.party.carry.splice(0); if (G.dogs.n > 0) { G.dogs.n--; G.party.dogs-- }
      for (const b of lost) if (b.src) wasteFrom(b.src, b.n, 'lost through the ice');
      UI.toast('<b>The sled went through the ice!</b> You lost the load and a dog. You are soaked.', 6000);
    } else {
      const helper = G.party.members[0];
      UI.toast('<b>You went through the ice!</b> ' + (helper ? name(helper) + ' hauled you out by the rifle sling.' : '') + ' You are soaked: make a fire now.', 6000);
    }
    logEvent(name(G.hero) + ' went through the ice.');
    G.min += 20;
  }

  /* ---------- Fire: kindling, a match, three breaths ---------- */
  function makeFire() {
    if (me.onIce) return UI.toast('Not on the ice.');
    const kit = G.party.kit;
    if (kit.kindling < 1) return UI.toast('No kindling left. Split some at the woodshed before you go out.');
    if (kit.matches < 1) return UI.toast('No matches left.');
    const steps = { stage: 0 };
    const amaru = companion('firekeeper') || heroIs('amaru');
    const step = () => {
      const w = Weather.wind();
      if (steps.stage === 0) { kit.kindling--; steps.stage = 1; UI.toast('Kindling laid in the lee of your body.'); return }
      if (steps.stage === 1) {
        kit.matches--;
        if (!amaru && Math.random() < clamp((w.speed - 8) / 45, 0, .65)) { UI.toast('The wind takes the match. Strike another.'); if (kit.matches < 1) { task = null; UI.toast('No matches left.') } return }
        steps.stage = 2; Sound.play('fire'); UI.toast('A spark catches. Breathe on it, gently.'); return;
      }
      steps.stage++; Sound.play('pick');
      if (steps.stage >= 5) { fire = { x: me.x + forward()[0] * 1.5, z: me.z + forward()[1] * 1.5, until: G.min + 90 }; task = null; UI.toast('The fire is going. Warm up here.'); if (amaru) say(amaru, 'There. She will burn for an hour and a half.', 'fire', 30); G.min += 10 }
    };
    task = { kind: 'fire', steps, step, label: () => ['Lay kindling', 'Strike a match', 'Breathe · 1 of 3', 'Breathe · 2 of 3', 'Breathe · 3 of 3'][steps.stage] };
  }

  /* ---------- Trees ---------- */
  function treeAhead() {
    const [fx, fz] = forward(); let best = null, bd = 3.2;
    for (const tr of treesNear(me.x, me.z, 1)) {
      const dx = tr.x - me.x, dz = tr.z - me.z, d = Math.hypot(dx, dz);
      if (d < bd && (dx * fx + dz * fz) / (d || 1) > .3) { bd = d; best = tr }
    }
    return best;
  }
  const knowsDead = tr => fieldHas('builder') || checked.has(tr.key) || tr.checked;
  function timed(label, secs, done) { task = { kind: 'timed', label, dur: secs, t: 0, done } }
  function fell(tr) {
    const secs = companion('woodcutter') || heroIs('ioan') ? 3.5 : 7;
    timed('Felling the ' + (tr.birch ? 'birch' : 'spruce'), secs, () => {
      const [fx, fz] = forward();
      falling = { key: tr.key, progress: 0, dx: tr.x - me.x || fx, dz: tr.z - me.z || fz, tr };
      Sound.play('wood'); G.min += 30;
    });
  }
  function landTree(tr) {
    G.land.felled[tr.key] = G.year; felledView[tr.key] = true; Fort.invalidate();
    const items = tr.dead ? { dry: 4 } : { green: 6 };
    const left = take(items, 0, tr.x, tr.z);
    const got = words(Object.fromEntries(Object.entries(items).map(([k, n]) => [k, n - (left[k] || 0)])));
    UI.toast((tr.dead ? 'Standing dead: dry wood that will burn tonight.' : 'A living tree: green wood. It must dry in the stack.') + (got ? ' Packed ' + got + '.' : '') + (Object.keys(left).length ? ' Left a pile here: ' + words(left) + '.' : ''), 4500);
    if (Math.hypot(tr.x, tr.z) < 90) say(G.party.members[0], 'That was one of the near trees. The edge moves back every time.', 'edge', 200);
  }

  /* ---------- The bear ---------- */
  function spawnBear() {
    const [fx, fz] = forward();
    const a = Math.atan2(fz, fx) + (Math.random() - .5) * 1.6;
    bear = { x: me.x + Math.cos(a) * 70, z: me.z + Math.sin(a) * 70, state: 'come', ph: 0, encounter: false };
    const dogsWarn = G.party.sled && (heroIs('anouk') || companion('musher'));
    if (dogsWarn) say(companion('musher') || G.hero, 'The dogs smell something big. Bear. Get together.', 'bear', 60);
    else if (companion('nighteyes') || companion('scout')) say(companion('nighteyes') || companion('scout'), 'Movement in the trees. A bear, coming this way.', 'bear', 60);
  }
  function updateBear(dt) {
    if (!bear || bear.state === 'gone') return;
    const dx = me.x - bear.x, dz = me.z - bear.z, d = Math.hypot(dx, dz);
    bear.ph += dt;
    if (bear.state === 'come') { bear.x += dx / d * 3 * dt; bear.z += dz / d * 3 * dt; bear.h = Math.atan2(dz, dx); if (d < 30) { bear.state = 'face'; bear.encounter = true; me.face = Math.atan2(-(bear.x - me.x), -(bear.z - me.z)); Sound.play('warn'); UI.toast('<b>A short-faced bear stands up, thirty paces off.</b>', 4000) } }
    else if (bear.state === 'leave') { bear.x -= dx / d * 5 * dt; bear.z -= dz / d * 5 * dt; bear.h = Math.atan2(-dz, -dx); if (d > 120) bear.state = 'gone' }
    else if (bear.state === 'charge') { bear.h = Math.atan2(dz, dx); bear.x += dx / d * 9 * dt; bear.z += dz / d * 9 * dt; if (d < 3) { mauled(); bear.state = 'leave' } }
  }
  function bearChoice(kind) {
    const n = 1 + G.party.members.length, nearFire = fire && Math.hypot(me.x - fire.x, me.z - fire.z) < 8 && G.min < fire.until;
    bear.encounter = false;
    if (kind === 'shout') { if (Math.random() < .3 + .12 * n + (nearFire ? .3 : 0)) { bear.state = 'leave'; G.score.drivenOff++; UI.toast('All of you shout and raise your arms. The bear drops, huffs, and walks away.', 4500) } else { bear.state = 'charge'; me.face = Math.atan2(-(bear.x - me.x), -(bear.z - me.z)); UI.toast('<b>It comes on anyway!</b> Shoot, or brace.') } }
    else if (kind === 'back') { if (Math.random() < .5) { bear.state = 'leave'; UI.toast('You back away slowly. The bear loses interest.') } else { bear.state = 'charge'; me.face = Math.atan2(-(bear.x - me.x), -(bear.z - me.z)); UI.toast('<b>It follows — and charges!</b>') } }
    else if (kind === 'shoot') {
      if (G.s.cartridges < 1) { bear.encounter = true; return UI.toast('No cartridges.') }
      G.s.cartridges--; G.s.brass = (G.s.brass || 0) + 1; Sound.play('thump');
      if (Math.random() < .72) { bear.state = 'down'; G.score.killed++; const rec = recordKill('bear', null, bear.x, bear.z); Hunt.thanks({ kind: 'bear', rec, x: bear.x, z: bear.z, bear: true }); UI.toast('The bear falls. It was hungry, that was all.') }
      else { bear.state = 'charge'; UI.toast('Hit, but it keeps coming!') }
    }
  }
  function mauled() {
    const all = [G.hero, ...G.party.members], v = pick(all);
    G.people[v].health -= 50;
    Sound.play('lose');
    if (G.people[v].health <= 0 && v !== G.hero) { Sim.die(v, 'killed by a short-faced bear in the valley'); UI.toast('<b>' + name(v) + ' was killed by the bear.</b>', 6000) }
    else UI.toast('<b>The bear knocks ' + (v === G.hero ? 'you' : name(v)) + ' down</b> before it goes. Badly hurt.', 5000);
    if (v === G.hero && G.people[v].health <= 0) leave('mauled');
  }

  /* ---------- Mammoths and wolves (they are part of the valley, not targets) ---------- */
  function updateMammoths(dt) {
    for (const m of mammoths) {
      m.x += m.vx * dt; m.z += m.vz * dt; m.ph += dt;
      const d = Math.hypot(me.x - m.x, me.z - m.z);
      if (d < 26) say(G.party.members[0] || G.hero, 'Give the mammoths room. They walk where they like.', 'mam', 60);
      if (d < 7) { me.x += (me.x - m.x) / d * 3; me.z += (me.z - m.z) / d * 3; G.people[G.hero].health -= 12; UI.toast('A mammoth shoulders past and knocks you into the snow.') }
    }
  }
  function updateWolves(dt) {
    if (!herd || !wolves.length) return;
    for (const w of wolves) {
      w.ph += dt;
      let tx = herd.cx + 90 + w.i * 9, tz = herd.cz + (herd.route ? -Math.sign(herd.route.z1 - herd.route.z0) * 110 : 80) + w.i * 6;
      const carcass = allElk().find(e => e.state === 'down' && !e.dressed && Math.hypot(e.x - me.x, e.z - me.z) > 90);
      if (carcass) { tx = carcass.x + w.i * 2; tz = carcass.z + 2; if (Math.hypot(w.x - tx, w.z - tz) < 4) { carcass.wolfT = (carcass.wolfT || 0) + dt; if (carcass.wolfT > 40 && !carcass.dressed) { carcass.dressed = true; carcass.gone = true; if (carcass.rec) wasteFrom(carcass.rec.id, ANIMALS[carcass.kind].meat, 'wolves took the carcass'); UI.toast('<b>Wolves took the animal you left.</b>', 4000) } } }
      const d = Math.hypot(me.x - w.x, me.z - w.z);
      if (d < 45) { tx = w.x + (w.x - me.x) * 2; tz = w.z + (w.z - me.z) * 2 }
      const dx = tx - w.x, dz = tz - w.z, dd = Math.hypot(dx, dz);
      w.moving = dd > 2; if (w.moving) { const sp = d < 45 ? 7 : 2.2; w.x += dx / dd * Math.min(dd, sp * dt); w.z += dz / dd * Math.min(dd, sp * dt); w.h = Math.atan2(dz, dx) }
    }
  }

  /* ---------- Actions for the right thumb ---------- */
  function actions() {
    if (Hunt.busy()) return;
    const acts = [];
    if (bear && bear.state === 'charge') {
      acts.push({ label: 'Shoot · ' + G.s.cartridges, cls: 'red big', fn: () => bearChoice('shoot') });
      return UI.actions(acts);
    }
    if (bear && bear.encounter) {
      acts.push({ label: 'Shout together', cls: 'gold', fn: () => bearChoice('shout') }, { label: 'Back away slowly', fn: () => bearChoice('back') }, { label: 'Shoot · ' + G.s.cartridges, cls: 'red', fn: () => bearChoice('shoot') });
      return UI.actions(acts);
    }
    if (task) {
      if (task.kind === 'fire') { acts.push({ label: task.label(), cls: 'gold big', fn: task.step }, { label: 'Stop', fn: () => task = null }) }
      else acts.push({ label: 'Stop', fn: () => { task = null; UI.meter(null) } });
      return UI.actions(acts);
    }
    acts.push({ label: 'Raise rifle', cls: 'gold big', fn: () => Hunt.raise() });
    const down = allElk().find(e => e.state === 'down' && !e.dressed && Math.hypot(e.x - me.x, e.z - me.z) < 4.5);
    if (down) acts.push({ label: 'Dress the ' + ANIMALS[down.kind].name, cls: 'gold', fn: () => Hunt.dress(down) });
    if (bear && bear.state === 'down' && !bear.dressed && Math.hypot(bear.x - me.x, bear.z - me.z) < 5) acts.push({ label: 'Dress the bear', cls: 'gold', fn: () => Hunt.dress(bear) });
    const c = G.caches.find(c => Math.hypot(c.x - me.x, c.z - me.z) < 4);
    if (c) acts.push({ label: 'Pick up the cache', fn: () => { const items = c.items; c.items = {}; const left = take(items, c.src, c.x, c.z); G.caches = G.caches.filter(k => Object.values(k.items).some(v => v > 0)); UI.toast(Object.keys(left).length ? 'Packs are full. Left: ' + words(left) : 'Packed it all.') } });
    const tr = !me.onIce && treeAhead();
    if (tr) {
      if (!knowsDead(tr)) acts.push({ label: 'Check the tree', fn: () => timed('Cutting into the bark', 2, () => { checked.add(tr.key); tr.checked = true; UI.toast(tr.dead ? 'Grey and dry under the bark: standing dead. It will burn tonight.' : 'Green and wet under the bark: living. Its wood must dry for days.'); G.min += 5 }) });
      acts.push({ label: 'Fell ' + (knowsDead(tr) ? (tr.dead ? 'dead tree' : 'live tree') : 'tree'), fn: () => fell(tr) });
    }
    if (me.onIce && !heroIs('siv')) acts.push({ label: 'Test the ice', fn: () => timed('Chiselling a hole', 2.5, () => { const cm = V.ice(me.x, me.z) || 0, need = G.party.members.length ? 10 : 8; UI.toast('Ice: <b>' + Math.round(cm) + ' cm</b>. ' + (cm >= 18 ? 'Safe, even for the sled.' : cm >= need ? 'It will hold the party. Not the sled.' : '<b>Not safe.</b> Get off it carefully.'), 4500); G.min += 5 }) });
    if (me.onIce && heroIs('siv')) acts.push({ label: 'Listen to the ice', fn: () => { const cm = V.ice(me.x, me.z) || 0; UI.toast(cm >= 25 ? 'It rings deep and low. Thick ice.' : cm >= 14 ? 'A firm note. It will hold us.' : cm >= 8 ? 'A thin high note. One at a time, and no sled.' : 'It hisses. Get off it.', 3500) } });
    if (!me.onIce && !(fire && G.min < fire.until && Math.hypot(me.x - fire.x, me.z - fire.z) < 6)) acts.push({ label: 'Make a fire', fn: makeFire });
    if (G.party.sled) acts.push({ label: me.riding ? 'Walk beside the sled' : 'Ride the sled', fn: () => { me.riding = !me.riding } });
    UI.actions(acts);
  }

  /* ---------- Each frame ---------- */
  function update(dt) {
    t += dt;
    if (rising) { rising.t += dt; if (rising.t > 1.4) { const cb = rising.cb; rising = null; cb() } return }
    if (!active) return; // home already; waiting for the fort to take over
    if (camAnim) { camAnim.t += dt; if (camAnim.t > camAnim.dur) camAnim = null }
    move(dt);
    if (!active) return;
    clock(dt);
    if (!active) return;
    if (task && task.kind === 'timed') {
      task.t += dt; UI.meter(task.label, task.t / task.dur);
      if (Input.stick().mag > .3) { task = null; UI.meter(null) }
      else if (task.t >= task.dur) { const f = task.done; task = null; UI.meter(null); f() }
    }
    if (falling) { falling.progress += dt / 1.8; if (falling.progress >= 1) { const tr = falling.tr; falling = null; landTree(tr) } }
    iceCheck(dt);
    if (herd) updateGroup(herd, dt);
    for (const g of band) updateGroup(g, dt);
    updateBear(dt); updateMammoths(dt); updateWolves(dt);
    // far from home, scraps brought out are left for the ravens
    const sc = G.party.carry.find(b => b.type === 'scraps' && b.src === 0);
    if (sc && Math.hypot(me.x, me.z) > 300) { G.party.carry = G.party.carry.filter(b => b !== sc); UI.toast('You leave the scraps far out, for the ravens and foxes.') }
    companionsTalk();
    Hunt.update(dt);
    actions();
    hud();
  }
  function companionsTalk() {
    if (!herd) return;
    const d = Math.hypot(herd.cx - me.x, herd.cz - me.z);
    const scout = companion('scout');
    if (scout && d > 160) { const a = Math.atan2(herd.cx - me.x, -(herd.cz - me.z)); say(scout, 'The herd is ' + Weather.compass(a) + ' of us, about ' + Math.round(d / 50) * 50 + ' paces.', 'scout', 70) }
    if (herd.scent && d < 260) {
      if (heroIs('kele')) UI.hint('<b>Your scent is carrying to the herd.</b> Circle round so the wind blows in your face.');
      const k = companion('tracker'); if (k) say(k, 'The wind is taking our smell straight to them. Circle round.', 'scent', 45);
    } else if (heroIs('kele')) UI.hint('');
    if (companion('woodcutter')) { const tr = treeAhead(); if (tr && tr.dead) say(companion('woodcutter'), 'That one is standing dead. Dry right through. Good burning.', 'ioan', 80) }
    if (load() > capacity() * .85) say(companion('hauler') || G.party.members[0], 'We are carrying all we can. Time to head home.', 'full', 120);
  }

  /* ---------- HUD ---------- */
  function hud() {
    const T = Weather.temp(), w = Weather.wind();
    const rel = wrapAngle(w.dir - me.yaw);
    const kele = heroIs('kele');
    const windText = kele ? Math.round(w.speed) + ' km/h · from ' + Weather.fromWord(w.dir) : Weather.strength(w.speed);
    UI.updateHud({
      time: fmtClock(G.min) + ' <i>day ' + G.day + '</i>',
      temp: fmtTemp(T) + ' <i>you ' + me.bodyT.toFixed(1) + '°' + (me.soaked ? ' · soaked' : '') + '</i>',
      wind: windText, windAngle: kele ? -rel : -Math.round(rel / (TAU / 8)) * (TAU / 8)
    });
    // the wind arrow shows where the wind blows TOWARD, relative to where you look (up = ahead)
    const tr = trackHere();
    if (tr && !Hunt.aiming()) { const age = (G.min + G.day * 1440) - tr.m; UI.hint(heroIs('kele') || partyHas('tracker') ? 'Elk tracks · about ' + Math.max(1, Math.round(age / 60)) + (age < 90 ? ' hour' : ' hours') + ' old, heading ' + Weather.compass(herd ? Math.atan2(herd.cx - me.x, -(herd.cz - me.z)) : 0) : 'Elk tracks in the snow.') }
  }
  function trackHere() { const now = G.min + G.day * 1440, life = trackLife(); for (let i = trackList.length - 1; i >= 0; i -= 3) { const k = trackList[i]; if (now - k.m < life && Math.abs(k.x - me.x) < 6 && Math.abs(k.z - me.z) < 6) return k } return null }

  /* ---------- Drawing ---------- */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
  function place(obj, x, z, yaw, y = null) { obj.position.set(x, y == null ? V.groundY(x, z) : y, z); obj.rotation.set(0, yaw, 0); obj.visible = true }
  function draw(dt) {
    const cam = W3.camera;
    let eye = 1.62 + Math.sin(me.bob) * .035 * clamp(me.speed / 1.5) + (me.riding ? .3 : 0);
    let cx = me.x, cz = me.z, pitch = me.pitch;
    if (camAnim) { const k = camAnim.t / camAnim.dur, e = 1 - Math.pow(1 - clamp(k), 3), h = lerp(camAnim.from, camAnim.to, e); eye += h; cz = lerp(me.z - 26, me.z, e); pitch = lerp(-1.35, me.pitch, e) }
    if (rising) { const k = clamp(rising.t / 1.3), e = k * k * (3 - 2 * k); eye += 46 * e; cz = lerp(me.z, me.z - 26, e); pitch = lerp(me.pitch, -1.35, e) }
    cam.position.set(cx, V.groundY(cx, cz) + eye, cz);
    cam.rotation.set(pitch + Hunt.sway().y, me.yaw + Hunt.sway().x, 0);
    cam.fov = Hunt.fov(); cam.updateProjectionMatrix();
    W3.light(t, me.x, me.z); W3.weather(t, dt);
    W3.forest.userData.update(cam, t, felledView, falling, seasonOf(G.day).id === 'soft');
    // elk: full rigs for the nearest, stand-ins for the rest
    const elk = allElk().filter(e => !e.gone).map(e => ({ e, d: Math.hypot(e.x - me.x, e.z - me.z) })).sort((a, b) => a.d - b.d);
    const free = { bull: W3.rigs.bull.slice(), cow: W3.rigs.cow.slice(), calf: W3.rigs.calf.slice(), giant: W3.rigs.giant.slice() };
    for (const k in W3.rigs) for (const r of W3.rigs[k]) r.visible = false;
    const imp = W3.herdImp; let n = 0;
    // phones: fewer full elk, closer in; the rest are light stand-ins
    let rigsLeft = W3.high ? 11 : 6; const rigRange = W3.high ? 170 : 115;
    for (const { e, d } of elk) {
      const yaw = -e.h, rig = d < rigRange && rigsLeft > 0 ? free[e.kind].pop() : null;
      if (rig) rigsLeft--;
      if (rig) {
        place(rig, e.x, e.z, yaw);
        if (e.state === 'down') { rig.rotation.order = 'YXZ'; rig.rotation.x = -1.35 * clamp(e.downT = (e.downT || 0) + dt * .8); rig.position.y -= .15 * clamp(e.downT) }
        else { rig.rotation.x = 0; e.ph += dt * (e.walk ? (e.pace || 1.1) / 1.1 : 1); rig.userData.update(e.ph, !!e.walk, !!e.alert, !e.walk && !e.alert && e.graze > 1) }
        e.rig = rig;
      } else if (n < 64) {
        e.rig = null;
        _q.setFromEuler(_e.set(e.state === 'down' ? -1.3 : 0, yaw, 0, 'YXZ'));
        const s = e.kind === 'calf' ? .6 : e.kind === 'giant' ? 1.35 : e.kind === 'bull' ? 1.08 : .92;
        _m.compose(_v.set(e.x, V.groundY(e.x, e.z), e.z), _q, _s.set(s, s, s)); imp.setMatrixAt(n++, _m);
      }
    }
    imp.count = n; imp.instanceMatrix.needsUpdate = true;
    // tracks
    const now = G.min + G.day * 1440, life = trackLife(); let k = 0;
    for (const tk of trackList) { const age = now - tk.m; if (age < 0 || age > life || Math.abs(tk.x - me.x) > 90 || Math.abs(tk.z - me.z) > 90 || k >= 1400) continue; const s = 1 - age / life * .6; _m.compose(_v.set(tk.x, V.groundY(tk.x, tk.z) + .03, tk.z), _q.identity(), _s.set(s, 1, s * 1.4)); W3.tracks.setMatrixAt(k++, _m) }
    W3.tracks.count = k; W3.tracks.instanceMatrix.needsUpdate = true;
    // ribbons on trees known to be dead
    let rb = 0;
    for (const tr of treesNear(me.x, me.z, 7)) if (tr.dead && knowsDead(tr) && rb < 400) { _m.compose(_v.set(tr.x, tr.y + 1.5, tr.z), _q.identity(), _s.set(.32 + tr.h * .016, 1, .32 + tr.h * .016)); W3.ribbons.setMatrixAt(rb++, _m) }
    W3.ribbons.count = rb; W3.ribbons.instanceMatrix.needsUpdate = true;
    // caches
    let cn = 0; for (const c of G.caches) if (cn < 40) { _m.compose(_v.set(c.x, V.groundY(c.x, c.z), c.z), _q.identity(), _s.set(1, 1, 1)); W3.cacheMesh.setMatrixAt(cn++, _m) }
    W3.cacheMesh.count = cn; W3.cacheMesh.instanceMatrix.needsUpdate = true;
    // companions walk your trail; the dog team behind them, or ahead when you ride
    const members = G.party ? G.party.members : [];
    members.forEach((id, i) => {
      const p = W3.people[id]; if (!p) return;
      const c = crumbs[Math.min(crumbs.length - 1, 2 + i * 2)], c2 = crumbs[Math.min(crumbs.length - 1, 3 + i * 2)];
      const px = c[0] + (i % 2 ? .4 : -.4), pz = c[1];
      const moving = me.speed > .2; const yaw = Math.atan2(-(c[0] - c2[0]), -(c[1] - c2[1]));
      place(p, px, pz, moving ? yaw : (p.rotation.y || yaw)); p.userData.update(t + i, dt, moving, null, 0, 0);
    });
    if (G.party && G.party.sled) {
      const { dogs, sled } = W3.team();
      const [fx, fz] = forward();
      if (me.riding) {
        dogs.forEach((d, i) => { place(d, me.x + fx * (4 + i * 1.4) + (i ? .5 : -.5) * -fz, me.z + fz * (4 + i * 1.4) + (i ? .5 : -.5) * fx, me.yaw); d.userData.update(t, dt, me.speed > .2) });
        sled.visible = false;
      } else {
        const c = crumbs[Math.min(crumbs.length - 1, 4 + members.length * 2)], c2 = crumbs[Math.min(crumbs.length - 1, 6 + members.length * 2)];
        const yaw = Math.atan2(-(c[0] - c2[0]), -(c[1] - c2[1]));
        place(sled, c2[0], c2[1], yaw); sled.userData.update(Math.min(4, Math.round(load() / 25)));
        dogs.forEach((d, i) => { place(d, c[0] + (i ? .45 : -.45), c[1], yaw); d.userData.update(t, dt, me.speed > .2) });
      }
    }
    // wolves, mammoths, the bear
    W3.wolves.forEach((m, i) => { const w = wolves[i]; if (!w || Math.hypot(w.x - me.x, w.z - me.z) > 160) { m.visible = false; return } place(m, w.x, w.z, Math.atan2(-Math.cos(w.h || 0), -Math.sin(w.h || 0)) + Math.PI); m.rotation.y = -(w.h || 0) - Math.PI / 2; m.userData.update(t + w.ph, dt, w.moving) });
    W3.mammoths.forEach((m, i) => { const a = mammoths[i]; if (!a) { m.visible = false; return } place(m, a.x, a.z, -Math.atan2(a.vz, a.vx)); m.userData.update(t + a.ph, true) });
    const B = W3.bear;
    if (bear && bear.state !== 'gone') { place(B, bear.x, bear.z, -(bear.h || 0)); if (bear.state === 'down') { B.rotation.order = 'YXZ'; B.rotation.x = -1.3 } else B.rotation.x = 0; B.userData.update(t * 1.3, bear.state === 'come' || bear.state === 'leave' || bear.state === 'charge') } else B.visible = false;
    // the field fire
    const F = W3.fire, lit = fire && G.min < fire.until;
    F.visible = !!fire; W3.fireLight.intensity = lit ? 2.2 + Math.sin(t * 13) * .3 + Math.sin(t * 7) * .3 : 0;
    if (fire) { F.position.set(fire.x, V.groundY(fire.x, fire.z), fire.z); W3.fireLight.position.set(fire.x, V.groundY(fire.x, fire.z) + 1, fire.z); F.userData.flame.visible = lit; F.userData.flame.scale.set(.9 + Math.sin(t * 11) * .1, 1.3 + Math.sin(t * 8) * .2, 1) }
    W3.renderer.render(W3.scene, cam);
  }

  return {
    enter, leave, update, draw, me, allElk, startFlee, take, words, capacity, load, say, companion, spawnBear,
    get active() { return active }, get herd() { return herd }, get band() { return band }, get bear() { return bear }, get mammoths() { return mammoths }, get t() { return t }, get onIce() { return me.onIce }
  };
})();
