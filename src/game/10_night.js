/* =====================================================================
   HERDFALL · 10 · NIGHTS AT THE WALL
   Drying meat can be smelled for miles. The animals are hungry, not
   evil: driving them off with fire, noise and good walls scores better
   than killing them. Runs on the 2D fort map, in map pixels.
   ===================================================================== */
const Night = (() => {
  const LEN = 110;                          // real seconds from 21:00 to 06:00
  const KIND = {
    wolf: { speed: 40, hp: 1, fear: 1.1, dig: 7, name: 'wolf' },
    dire: { speed: 44, hp: 2, fear: 1.5, dig: 9, name: 'dire wolf' },
    bear: { speed: 27, hp: 4, fear: 3, dig: 16, name: 'short-faced bear' },
    saber: { speed: 46, hp: 2, fear: 2, dig: 6, name: 'sabertooth' },
    mammoth: { speed: 13, hp: 99, fear: 99, dig: 0, name: 'mammoth' }
  };
  let on = false, beasts = [], schedule = [], elapsed = 0, report = null, cooldown = { torch: 0, shout: 0, shoot: 0 }, rings = [], warned = {}, lamps = true, nid = 0;
  const F = () => Fort;
  const active = () => on;

  function start() {
    on = true; G.phase = 'night'; G.min = 21 * 60; elapsed = 0; beasts = []; rings = []; warned = {};
    report = { driven: 0, killed: 0, dogs: 0, meat: 0, hurt: [], dead: [], wall: 0, trapped: 0, quiet: false, cartridges: 0 };
    // light the fire lines and lamps
    const fires = G.builds.filter(b => b.type === 'fire'), cost = Math.ceil(fires.length / 3);
    const lit = G.s.dry >= cost; if (lit) G.s.dry -= cost;
    fires.forEach(b => b.lit = lit);
    lamps = G.s.tallow > 0; if (lamps) G.s.tallow = Math.max(0, G.s.tallow - 2);
    if (fires.length && !lit) UI.toast('Not enough dry wood to light the fire lines.');
    // what the smell brings in tonight
    const smell = sum(G.s.racks) / 45 + sum(G.s.scraps) * .25 + G.land.predator * .5 + sum(G.s.fresh) / 80;
    const storm = G.weather.storm, soft = seasonOf(G.day).id === 'soft', cold = seasonOf(G.day).id === 'cold';
    let budget = (.8 + smell * .55) * (storm ? .35 : 1);
    const plan = [];
    if (Math.random() < Math.min(.95, .45 + budget * .2)) plan.push(cold && Math.random() < .4 ? 'dire' : 'wolf');
    if (budget > 1.6 && Math.random() < .5) plan.push('bear');
    if (budget > 2.4 && Math.random() < .5) plan.push(Math.random() < .6 ? 'wolf' : 'bear');
    if (G.land.predator > 3 && Math.random() < .35) plan.push('saber');
    if (soft && !storm && Math.random() < .6) plan.push('mammoth');
    if (!plan.length) report.quiet = true;
    schedule = plan.map((k, i) => ({ k, at: 8 + i * (LEN - 30) / Math.max(1, plan.length) + Math.random() * 10 }));
    Sound.play('sleep');
    Fort.setZoom(true); // see the whole wall at night
    UI.toast(plan.length ? 'Night. The smell of the racks carries on the wind.' : 'Night. It is very still.');
  }

  /* ---------- Spawning ---------- */
  function spawn(k) {
    const W = Valley.MAP_W * 16, H = Valley.MAP_H * 16, r = Math.random;
    if (k === 'mammoth') {
      const n = 3 + (r() * 3 | 0), y = F().IN.y0 + 40 + r() * (F().IN.y1 - F().IN.y0 - 80), fromEast = r() < .7;
      for (let i = 0; i < n; i++) beasts.push(make(k, fromEast ? W + 30 + i * 46 : -30 - i * 46, y + (i % 2) * 24 - 12, { vx: fromEast ? -1 : 1, vy: 0, size: i === n - 1 ? .7 : 1 }));
      warn('mammoth', 'The ground shakes. Mammoths are walking toward the ' + (fromEast ? 'east' : 'west') + ' wall.');
      return;
    }
    const n = k === 'wolf' ? 3 + (r() * 3 | 0) : k === 'dire' ? 2 + (r() * 2 | 0) : 1;
    const edge = r(); let x, y;
    if (k === 'bear' || edge < .45) { x = 120 + r() * (W - 240); y = -20 } else if (edge < .75) { x = -20; y = 60 + r() * (H - 200) } else { x = W + 20; y = 60 + r() * (H - 260) }
    const group = nid + 1;
    for (let i = 0; i < n; i++) beasts.push(make(k, x + (r() - .5) * 50, y + (r() - .5) * 40, { group }));
    const side = y < 0 ? 'north' : x < 0 ? 'west' : 'east';
    warn(k + group, (G.dogs.n ? 'The dogs are barking toward the ' + side + '. ' : '') + (heroIs('anouk') || heroIs('kele') || homeWith('nighteyes') ? (n > 1 ? n + ' ' + (/wolf$/.test(KIND[k].name) ? KIND[k].name.replace(/wolf$/, 'wolves') : KIND[k].name + 's') : 'A ' + KIND[k].name) + ' from the ' + side + '.' : 'Something is moving out there.'));
  }
  function make(k, x, y, extra = {}) {
    return Object.assign({ id: ++nid, k, x, y, hp: KIND[k].hp, fear: 0, state: 'approach', t: 0, dir: 'right', moving: true, target: null, seg: null, inside: false, size: 1, vx: 0, vy: 0, wobble: Math.random() * 9 }, extra);
  }
  function warn(key, text) { if (warned[key]) return; warned[key] = 1; UI.toast(text, 3800); Sound.play('warn') }

  /* ---------- Helpers ---------- */
  const inside = (x, y) => x > F().IN.x0 && x < F().IN.x1 && y > F().IN.y0 && y < F().IN.y1;
  function guards() {
    const out = [];
    for (const id in F().agents) { const a = F().agents[id]; if (!a.hidden && G.people[id].post !== 'sleep') out.push({ id, x: a.x, y: a.y, power: riflePower(id) }) }
    return out;
  }
  function segPos(s) { return [(s.x + .5) * 16, (s.y + .5) * 16] }
  function weakestSeg(from, pref) {
    let best = null, bs = 1e9;
    const gs = guards();
    for (const s of G.wall) {
      if (s.gate && s.hp > 50) continue;
      const [sx, sy] = segPos(s);
      if (pref && s.side !== pref) continue;
      let score = s.hp + Math.hypot(sx - from.x, sy - from.y) * .25;
      for (const g of gs) { const d = Math.hypot(g.x - sx, g.y - sy); if (d < 110) score += (110 - d) * .5 }
      if (score < bs) { bs = score; best = s }
    }
    return best;
  }
  function outsideOf(s, d = 22) { const [x, y] = segPos(s); return s.side === 'north' ? [x, y - d] : s.side === 'south' ? [x, y + d] : s.side === 'east' ? [x + d, y] : [x - d, y] }
  function insideOf(s, d = 24) { const [x, y] = segPos(s); return s.side === 'north' ? [x, y + d] : s.side === 'south' ? [x, y - d] : s.side === 'east' ? [x - d, y] : [x + d, y] }
  function blockedTile(x, y) {
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    const s = F().segAt(tx, ty); if (s && s.hp > 0) return s;
    const b = G.builds.find(b => b.type === 'wall' && b.hp > 0 && b.x === tx && b.y === ty); return b || null;
  }
  function steer(b, tx, ty, sp, dt) {
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
    let vx = dx / d, vy = dy / d;
    // fire lines push everything away
    for (const f of G.builds) if (f.type === 'fire' && f.lit) {
      const fx = (f.x + .5) * 16, fy = (f.y + .5) * 16, fd = Math.hypot(b.x - fx, b.y - fy);
      if (fd < 44) { vx += (b.x - fx) / fd * 2.2 * (1 - fd / 44); vy += (b.y - fy) / fd * 2.2 * (1 - fd / 44); b.fear += .5 * dt * (b.k === 'mammoth' ? 0 : 1) }
    }
    const m = Math.hypot(vx, vy) || 1; vx /= m; vy /= m;
    const nx = b.x + vx * sp * dt, ny = b.y + vy * sp * dt;
    const blk = blockedTile(nx, ny);
    if (!blk) { b.x = nx; b.y = ny } else if (b.k !== 'mammoth') { // slide
      if (!blockedTile(nx, b.y)) b.x = nx; else if (!blockedTile(b.x, ny)) b.y = ny; else b.blocked = blk;
    }
    b.dir = vx > 0 ? 'right' : 'left'; b.moving = true;
    return d;
  }

  /* ---------- Each frame ---------- */
  function update(dt) {
    if (!on) return;
    elapsed += dt; G.min = 21 * 60 + Math.min(1, elapsed / LEN) * 9 * 60;
    for (const s of schedule) if (!s.done && elapsed > s.at) { s.done = true; spawn(s.k) }
    for (const k in cooldown) cooldown[k] = Math.max(0, cooldown[k] - dt);
    rings = rings.filter(r => (r.t += dt) < .7);
    // the player moves on the fort map
    const me = F().me, gs = guards();
    for (const b of beasts) think(b, dt, me, gs);
    beasts = beasts.filter(b => !b.gone);
    edgeMarkers();
    actions();
    if (elapsed >= LEN) end();
  }
  function think(b, dt, me, gs) {
    const K = KIND[b.k]; b.t += dt; b.moving = false;
    if (b.state === 'trapped') return;
    // fear from guards (lamps help), the fire pit, and the player
    if (b.k !== 'mammoth' && b.state !== 'flee') {
      const reach = (lamps ? 95 : 60) * (homeWith('nighteyes') ? 1.25 : 1);
      for (const g of gs) { const d = Math.hypot(g.x - b.x, g.y - b.y); if (d < reach) b.fear += dt * .16 * (1 - d / reach) * (1 + g.power * .25) }
      if (b.fear >= K.fear) { b.state = 'flee'; if (!b.counted) { b.counted = 1; report.driven++; G.score.drivenOff++ } }
    }
    // pits
    for (const p of G.builds) if (p.type === 'pit' && !p.trapped && Math.abs((p.x + .5) * 16 - b.x) < 9 && Math.abs((p.y + .5) * 16 - b.y) < 8) {
      if (b.k === 'mammoth') { G.builds.splice(G.builds.indexOf(p), 1); turnHerd(b, 'stumbled into a pit and turned the herd back'); break }
      if (b.state !== 'flee') { p.trapped = b.k; b.state = 'trapped'; b.x = (p.x + .5) * 16; b.y = (p.y + .5) * 16; report.trapped++; UI.toast('A ' + K.name + ' went into a pit trap.'); return }
    }
    if (b.k === 'mammoth') return mammoth(b, dt);
    if (b.state === 'flee') {
      const W = Valley.MAP_W * 16, H = Valley.MAP_H * 16;
      const ex = b.x < W / 2 ? -60 : W + 60, ey = b.y < H / 2 ? -60 : b.y;
      const tx = Math.abs(b.x - ex) < Math.abs(b.y - ey) ? ex : b.x, ty = Math.abs(b.x - ex) < Math.abs(b.y - ey) ? b.y : ey;
      // inside the wall it must find the way out first
      if (inside(b.x, b.y)) { const s = G.wall.find(s => s.hp <= 0 || s.gate) || G.wall[0]; const [ix, iy] = insideOf(s, 0); if (steer(b, ix, iy, K.speed * 1.4, dt) < 10) { b.x = outsideOf(s, 30)[0]; b.y = outsideOf(s, 30)[1] } }
      else steer(b, tx, ty, K.speed * 1.4, dt);
      if (b.x < -50 || b.y < -50 || b.x > W + 50 || b.y > H + 50) b.gone = true;
      return;
    }
    if (!inside(b.x, b.y)) {
      if (!b.seg) b.seg = b.k === 'bear' ? weakestSeg({ x: 324, y: 180 }, 'north') : weakestSeg(b, null);
      const s = b.seg; if (!s) return;
      if (s.hp > 0) {
        const [ox, oy] = outsideOf(s, 18);
        const d = steer(b, ox + Math.sin(b.t + b.wobble) * 6, oy, K.speed * (b.state === 'approach' ? 1 : .4), dt);
        if (d < 14) { b.state = 'dig'; s.hp = Math.max(0, s.hp - K.dig * dt); report.wall += K.dig * dt; b.moving = Math.sin(b.t * 8) > 0 }
      } else {
        const [ix, iy] = insideOf(s, 26);
        const d = steer(b, ix, iy, K.speed, dt);
        if (d < 8) { b.inside = true; b.state = 'raid'; warn('in' + b.id, '<b>A ' + K.name + ' is inside the wall!</b>') }
      }
    } else {
      // inside: wolves and the cat go for the dogs, the bear for the racks
      const target = b.k === 'bear' ? [318, 300] : [590, 452];
      const d = steer(b, target[0], target[1], K.speed, dt);
      if (d < 22) {
        b.feed = (b.feed || 0) + dt;
        if (b.k === 'bear') { const lost = takeBatch(G.s.racks, Math.ceil(dt * 5)) || takeBatch(G.s.fresh, Math.ceil(dt * 5)); report.meat += lost; G.score.waste += lost }
        else if (b.feed > 3.5 && G.dogs.n > 0) { G.dogs.n--; report.dogs++; b.feed = 0; b.fear += .6; UI.toast('<b>A dog was killed.</b>') }
        // anyone near the beast inside the wall can be hurt
        for (const g of gs) if (Math.hypot(g.x - b.x, g.y - b.y) < 26 && Math.random() < dt * (b.k === 'wolf' ? .05 : .14)) hurt(g.id, b.k);
      }
      // guards fire on anything inside the wall
      b.shotT = (b.shotT || 0) + dt;
      if (b.shotT > 2.2 && G.s.cartridges > 0) {
        b.shotT = 0;
        const g = gs.filter(g => Math.hypot(g.x - b.x, g.y - b.y) < 150).sort((p, q) => q.power - p.power)[0];
        if (g) { G.s.cartridges--; G.s.brass = (G.s.brass || 0) + 1; report.cartridges++; Sound.play('thump'); rings.push({ x: b.x, y: b.y - 10, t: 0, c: '#ffe08a' }); if (Math.random() < .3 + g.power * .15) damage(b, 1, name(g.id)); else b.fear += .4 }
      }
    }
  }
  function mammoth(b, dt) {
    // fire ahead, or a torch nearby, turns the herd
    for (const f of G.builds) if (f.type === 'fire' && f.lit) { const fx = (f.x + .5) * 16, fy = (f.y + .5) * 16; if (Math.abs(fy - b.y) < 46 && (fx - b.x) * b.vx > 0 && Math.abs(fx - b.x) < 70) return turnHerd(b, 'turned at the fire line') }
    b.x += b.vx * KIND.mammoth.speed * dt; b.y += b.vy * KIND.mammoth.speed * dt; b.moving = true; b.dir = b.vx > 0 ? 'right' : 'left';
    // anything in the way goes over
    for (const dy of [-10, 0, 10]) {
      const s = blockedTile(b.x + b.vx * 20, b.y + dy);
      if (s && s.hp > 0) { report.wall += s.hp; s.hp = 0; Sound.play('thump'); warn('smash' + b.id, 'A mammoth walked straight through the wall.') }
    }
    const W = Valley.MAP_W * 16;
    if (b.x < -80 || b.x > W + 80 || b.y < -80 || b.y > Valley.MAP_H * 16 + 80) { b.gone = true; if (!b.counted) { b.counted = 1; if (b.turned) { report.driven++; G.score.drivenOff++ } } }
  }
  function turnHerd(b, why) {
    for (const o of beasts) if (o.k === 'mammoth' && !o.turned) { o.turned = true; o.vy = o.y < 352 ? -1 : 1; o.vx *= .25; const m = Math.hypot(o.vx, o.vy); o.vx /= m; o.vy /= m }
    UI.toast('The mammoths ' + why + '.');
  }
  function damage(b, n, who) {
    b.hp -= n; b.fear += .8;
    if (b.hp <= 0) {
      b.gone = true; report.killed++; G.score.killed++;
      const K = KIND[b.k];
      if (b.k === 'bear') { const a = recordKill('cow', null, 0, 0); a.kind = 'cow'; a.note = 'bear'; addBatch(G.s.fresh, 28, a.id); addBatch(G.s.hides, 1, a.id); addBatch(G.s.fat, 8, a.id); G.s.bone += 3; addBatch(G.s.scraps, 3, a.id) }
      else addBatch(G.s.hides, 1, 0);
      UI.toast((who ? who + ' killed' : 'You killed') + ' the ' + K.name + '. It was only hungry.');
      logEvent('A ' + K.name + ' was killed at the wall.');
    }
  }
  function hurt(id, k) {
    const q = G.people[id]; q.health -= 35;
    if (q.health <= 0) { Sim.die(id, 'killed by a ' + KIND[k].name + ' inside the wall'); report.dead.push(name(id)); UI.toast('<b>' + name(id) + ' was killed.</b>', 4000) }
    else { report.hurt.push(name(id)); UI.toast(name(id) + ' was hurt.') }
  }

  /* ---------- The player's own actions ---------- */
  function torch() {
    if (cooldown.torch > 0) return; cooldown.torch = 1.4;
    const me = F().me; rings.push({ x: me.x, y: me.y - 14, t: 0, c: '#ffb050', r: 70 });
    for (const b of beasts) { const d = Math.hypot(b.x - me.x, b.y - me.y); if (d < 72) { if (b.k === 'mammoth') { if (!b.turned) turnHerd(b, 'shied from your torch') } else b.fear += 1.1 * (1 - d / 90) + .3 } }
    Sound.play('fire');
  }
  function shout() {
    if (cooldown.shout > 0) return; cooldown.shout = 3;
    const me = F().me; rings.push({ x: me.x, y: me.y - 14, t: 0, c: '#d8e6ff', r: 120 });
    for (const b of beasts) { const d = Math.hypot(b.x - me.x, b.y - me.y); if (d < 125 && b.k !== 'mammoth') b.fear += .55 * (1 - d / 140) + .1 }
    Sound.play('thump');
  }
  function shoot() {
    if (cooldown.shoot > 0) return;
    if (G.s.cartridges <= 0) return UI.toast('No cartridges left.');
    const me = F().me;
    const t = beasts.filter(b => b.k !== 'mammoth' && b.state !== 'flee' && Math.hypot(b.x - me.x, b.y - me.y) < 150).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    if (!t) { const m = beasts.find(b => b.k === 'mammoth' && Math.hypot(b.x - me.x, b.y - me.y) < 150); return UI.toast(m ? 'Nobody shoots a mammoth. Turn them with fire.' : 'Nothing close enough to shoot.') }
    cooldown.shoot = 1.6; G.s.cartridges--; G.s.brass = (G.s.brass || 0) + 1; report.cartridges++; Sound.play('thump');
    rings.push({ x: t.x, y: t.y - 10, t: 0, c: '#ffe08a', r: 20 });
    if (Math.random() < .82) damage(t, 2, null); else { t.fear += .5; UI.toast('Missed in the dark.') }
  }
  function actions() {
    const quiet = schedule.every(s => s.done) && !beasts.some(b => b.state !== 'trapped');
    const acts = [
      { label: 'Torch', cls: 'big gold', fn: torch },
      { label: 'Shout', cls: 'big', fn: shout },
      { label: 'Shoot · ' + G.s.cartridges, fn: shoot }
    ];
    if (quiet && elapsed > 20) acts.push({ label: 'Sleep till dawn', fn: () => { elapsed = LEN } });
    UI.actions(acts);
  }
  function edgeMarkers() {
    const box = $('edge'); let h = '';
    for (const b of beasts) {
      if (b.gone || b.state === 'flee') continue;
      const [sx, sy] = F().mapToScreen(b.x, b.y - 10);
      if (sx > 0 && sx < innerWidth && sy > 0 && sy < innerHeight) continue;
      const x = clamp(sx, 26, innerWidth - 26), y = clamp(sy, 70, innerHeight - 26);
      h += '<span style="left:' + x + 'px;top:' + y + 'px">' + (b.k === 'mammoth' ? '🦣' : '⚠️') + '</span>';
    }
    if (box.innerHTML !== h) box.innerHTML = h;
  }

  /* ---------- Night ends at six ---------- */
  function end() {
    on = false; $('edge').innerHTML = '';
    for (const b of G.builds) { if (b.type === 'fire') b.lit = false; if (b.trapped) { b.trapped = false; report.driven++; G.score.drivenOff++ } }
    // the cold on the wall
    const T = Weather.temp(3 * 60);
    for (const id in F().agents) if (G.people[id] && G.people[id].post !== 'sleep' && G.people[id].alive) { const loss = Math.max(0, -T - 18) * .25 * (1.4 - warmth(id) * .1) * (G.weather.storm ? 2 : 1); G.people[id].health = Math.max(1, G.people[id].health - loss) }
    G.land.predator += report.dogs * .5 + report.meat / 40;
    beasts = [];
    G.phase = 'day';
    const lines = [];
    if (report.quiet) lines.push('A quiet night. Nothing came to the wall.');
    else {
      if (report.driven) lines.push('<b>' + report.driven + '</b> animals driven off.');
      if (report.trapped) lines.push('At first light you let the animals in the pits go back into the trees.');
      if (report.killed) lines.push(report.killed + ' killed at the wall.');
      if (report.wall > 5) { const down = G.wall.filter(s => s.hp <= 0).length; lines.push(down ? '<b>The wall is open in ' + plural(down, 'place') + '.</b> Mend it before dark.' : 'Claws and teeth on the wall, but it held.') }
      if (report.dogs) lines.push('<b>' + plural(report.dogs, 'dog') + ' lost.</b>');
      if (report.meat) lines.push('<b>' + report.meat + ' portions</b> of meat were taken from the racks.');
      if (report.hurt.length) lines.push('Hurt: ' + report.hurt.join(', ') + '.');
      if (report.dead.length) lines.push('<b>Killed: ' + report.dead.join(', ') + '.</b> A marker goes up by the gate.');
      if (report.cartridges) lines.push(plural(report.cartridges, 'cartridge') + ' spent.');
    }
    Game.dawn(lines);
  }

  /* ---------- Drawing (called from Fort.draw) ---------- */
  function sprites(add, t) {
    for (const b of beasts) add(b.y, () => {
      const ctx = $('c2').getContext('2d');
      if (b.k === 'wolf' || b.k === 'dire') Sprites.wolf(ctx, b.x, b.y, t + b.wobble, b.dir, b.moving && b.state !== 'trapped', b.k === 'dire' ? 1.3 : 1.05);
      else Sprites.drawBeast(ctx, b.k === 'saber' ? 'saber' : b.k, b.x, b.y, t + b.wobble, b.dir, b.moving, b.size || 1);
      if (b.state === 'trapped') { ctx.fillStyle = '#7d8aa3'; ctx.fillRect(b.x - 10, b.y - 4, 20, 5) }
    });
    for (const r of rings) add(9999, () => { const ctx = $('c2').getContext('2d'); ctx.globalAlpha = 1 - r.t / .7; ctx.strokeStyle = r.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, (r.r || 30) * (.3 + r.t / .7), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1 });
  }
  let lc = null, lg = null;
  function light(ctx, dark, t, cam) {
    const k = 4, w = Math.ceil(cam.w / k), h = Math.ceil(cam.h / k);
    if (!lc) { lc = document.createElement('canvas'); lg = lc.getContext('2d') }
    if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h }
    lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, w, h);
    lg.fillStyle = 'rgba(8,14,38,' + (.8 * dark) + ')'; lg.fillRect(0, 0, w, h);
    lg.globalCompositeOperation = 'destination-out';
    const S = cam.scale / k;
    const hole = (x, y, r, a = 1) => { const sx = (x - cam.camX) * S, sy = (y - cam.camY) * S, R = r * S * (1 + .04 * Math.sin(t * 9 + x)); const gr = lg.createRadialGradient(sx, sy, 0, sx, sy, R); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.fillRect(sx - R, sy - R, R * 2, R * 2) };
    const F = Fort;
    hole(F.B.fire.at[0] + 12, F.B.fire.at[1] + 6, 70);
    hole(448, 260, 60, .7); hole(324, 236, 34, .6);
    if (on) for (const id in F.agents) { const a = F.agents[id]; if (!a.hidden && G.people[id].post !== 'sleep') hole(a.x, a.y - 12, lamps ? 62 : 36, .9) }
    hole(F.me.x, F.me.y - 12, 64, .95);
    for (const b of G.builds) if (b.type === 'fire' && b.lit) hole((b.x + .5) * 16, (b.y + .5) * 16, 46, .95);
    for (const r of rings) if (r.c === '#ffb050') hole(r.x, r.y, 90 * (1 - r.t), 1);
    if (G.freightVisit) hole(470, 570, 50);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(lc, 0, 0, cam.w, cam.h); ctx.imageSmoothingEnabled = false; ctx.restore();
    // warm glow over the fires
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .18 * dark;
    for (const b of G.builds) if (b.type === 'fire' && b.lit) { ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc((b.x + .5) * 16, (b.y + .5) * 16, 18, 0, TAU); ctx.fill() }
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(F.B.fire.at[0] + 12, F.B.fire.at[1] + 6, 24, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  return { start, update, active, sprites, light, torch, shout, shoot };
})();
