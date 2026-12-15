/* =====================================================================
   HERDFALL · 08 · THE FORT (top-down 2D)
   The outpost inside its wall. Pixel art at 16 px per tile.
   Contents: layout · wall · static ground layer · residents · player ·
   drawing · taps and building panels · build mode.
   ===================================================================== */
const Fort = (() => {
  const T = 16, V = Valley, W_PX = V.MAP_W * T, H_PX = V.MAP_H * T;
  const cv = $('c2'), ctx = cv.getContext('2d');
  const toPx = (wx, wz) => [(wx / V.TILE + V.CX) * T, (wz / V.TILE + V.CY) * T];
  const toWorld = (px, py) => [(px / T - V.CX) * V.TILE, (py / T - V.CY) * V.TILE];
  const IN = { x0: (V.WALL.x0 + 1) * T, x1: V.WALL.x1 * T, y0: (V.WALL.y0 + 1) * T, y1: V.WALL.y1 * T }; // inside the wall, px
  const GATE_PX = { x0: V.GATE[0] * T, x1: (V.GATE[1] + 1) * T, y: V.WALL.y1 * T };

  /* ---------- Layout: where each building stands (px). hit = tap area, solid = blocks walking ---------- */
  const B = {
    bunk: { name: 'Bunkhouse', at: [448, 300], hit: [370, 180, 526, 300], solid: [380, 222, 516, 296], door: [448, 306] },
    smoke: { name: 'Smokehouse', at: [292, 194], hit: [290, 190, 356, 258], solid: [298, 224, 350, 256], door: [324, 266] },
    racks: { name: 'Drying racks', at: [282, 270], hit: [280, 268, 356, 346], door: [318, 352] },
    shed: { name: 'Woodshed', at: [536, 202], hit: [534, 196, 618, 262], solid: [540, 214, 614, 258], door: [576, 270] },
    radio: { name: 'Radio shack', at: [586, 268], hit: [584, 264, 634, 350], solid: [592, 318, 630, 346], door: [608, 356] },
    tannery: { name: 'Tannery', at: [280, 400], hit: [278, 396, 346, 458], solid: [286, 424, 330, 454], door: [304, 462] },
    kennel: { name: 'Kennel', at: [540, 410], hit: [530, 400, 640, 470], solid: [546, 426, 580, 448], door: [562, 456] },
    fire: { name: 'Fire pit', at: [436, 378], hit: [420, 360, 476, 400], door: [448, 400] },
    gate: { name: 'Gate', at: [GATE_PX.x0, GATE_PX.y], hit: [GATE_PX.x0 - 8, GATE_PX.y - 26, GATE_PX.x1 + 8, GATE_PX.y + 18], door: [448, 500] },
    markers: { name: 'The markers', at: [372, 546], hit: [350, 530, 420, 566], door: [390, 548] }
  };
  const PLATFORMS = [[IN.x0 - 2, IN.y0 - 30, 'north'], [IN.x1 - 38, IN.y0 - 30, 'east'], [IN.x0 - 2, IN.y1 - 46, 'west'], [IN.x1 - 38, IN.y1 - 46, 'south']];
  const DOGPOS = [[586, 444], [604, 452], [620, 440], [592, 462], [616, 466], [552, 466], [630, 456], [574, 470]];

  /* ---------- The wall: one segment per perimeter tile ---------- */
  function initWall() {
    if (G.wall) return;
    const segs = [], { x0, x1, y0, y1 } = V.WALL;
    for (let x = x0; x <= x1; x++) segs.push({ x, y: y0, side: 'north', hp: 100 });
    for (let y = y0 + 1; y < y1; y++) segs.push({ x: x1, y, side: 'east', hp: 100 });
    for (let x = x1; x >= x0; x--) segs.push({ x, y: y1, side: 'south', hp: 100, gate: V.GATE.includes(x) });
    for (let y = y1 - 1; y > y0; y--) segs.push({ x: x0, y, side: 'west', hp: 100 });
    // the wall starts a little worn on the forest side
    segs.forEach((s, i) => { if (s.side === 'north' || s.side === 'west') s.hp = 70 + ((i * 37) % 31) });
    G.wall = segs;
  }
  const segAt = (x, y) => G.wall.find(s => s.x === x && s.y === y);
  function wallScore() { return G.wall.reduce((a, s) => a + s.hp, 0) / G.wall.length }
  function autoRepair(points, perWood) {
    let fixed = 0;
    const bad = G.wall.filter(s => s.hp < 100).sort((a, b) => a.hp - b.hp);
    for (const s of bad) {
      if (points <= 0) break;
      const need = Math.min(100 - s.hp, points), wood = need / perWood;
      if (G.s.dry < wood) break;
      G.s.dry -= wood; s.hp += need; points -= need; fixed += need;
    }
    G.s.dry = Math.max(0, Math.round(G.s.dry * 10) / 10);
    return fixed;
  }
  function damageNear(side, amount) {
    const segs = G.wall.filter(s => s.side === side && !s.gate);
    const s = segs[Math.floor(Math.random() * segs.length)]; if (s) s.hp = Math.max(0, s.hp - amount);
  }

  /* ---------- Static ground layer (snow, paths, trees). Rebuilt when trees fall. ---------- */
  let ground = null, groundKey = '';
  function mapTrees() {
    const pad = 3;
    return V.trees().filter(t => { const [px, py] = toPx(t.x, t.z); return px > -pad * T && px < W_PX + pad * T && py > -pad * T && py < H_PX + 6 * T });
  }
  function buildGround() {
    const key = Object.keys(G.land.felled).length + '|' + G.year + '|' + seasonOf(G.day).id;
    if (ground && key === groundKey) return;
    groundKey = key;
    const [c, g] = Sprites.C(W_PX, H_PX);
    const soft = seasonOf(G.day).id === 'soft';
    g.fillStyle = soft ? '#e3eaf0' : '#eef3fa'; g.fillRect(0, 0, W_PX, H_PX);
    const r = rng(4242);
    for (let i = 0; i < 9000; i++) { // snow texture
      const x = r() * W_PX, y = r() * H_PX, k = r();
      g.fillStyle = k < .5 ? '#dfe8f4' : k < .85 ? '#ffffff' : soft ? '#c9d2c2' : '#d3deec';
      g.fillRect(x | 0, y | 0, 1 + (k > .9), 1);
    }
    if (soft) for (let i = 0; i < 260; i++) { const x = r() * W_PX, y = r() * H_PX; if (x > IN.x0 - 20 && x < IN.x1 + 20 && y > IN.y0 - 20 && y < IN.y1 + 20) continue; g.fillStyle = '#b7a77c'; g.fillRect(x | 0, y | 0, 1, 2); g.fillRect((x | 0) + 2, (y | 0) + 1, 1, 2) }
    // trampled yard and paths
    g.fillStyle = '#d6e0ee'; g.fillRect(IN.x0, IN.y0, IN.x1 - IN.x0, IN.y1 - IN.y0);
    for (let i = 0; i < 2600; i++) { const x = IN.x0 + r() * (IN.x1 - IN.x0), y = IN.y0 + r() * (IN.y1 - IN.y0); g.fillStyle = r() < .5 ? '#c8d4e6' : '#e6edf7'; g.fillRect(x | 0, y | 0, 2, 1) }
    g.fillStyle = '#cbd6e8'; g.fillRect(GATE_PX.x0 - 4, IN.y1, GATE_PX.x1 - GATE_PX.x0 + 8, H_PX - IN.y1);
    for (let y = IN.y1; y < H_PX; y += 3) { g.fillStyle = '#bccbe0'; g.fillRect(GATE_PX.x0 + 4 + ((y * 7) % 9), y, 2, 1); g.fillRect(GATE_PX.x1 - 8 - ((y * 5) % 7), y, 2, 1) }
    // trees: standing ones are drawn live (they sort with sprites); stumps go on the ground
    for (const t of mapTrees()) if (V.isFelled(t)) {
      const [px, py] = toPx(t.x, t.z);
      g.fillStyle = '#25304a'; g.fillRect(px - 4, py - 3, 9, 5); g.fillStyle = '#9d5941'; g.fillRect(px - 3, py - 3, 7, 3); g.fillStyle = '#e8c79a'; g.fillRect(px - 2, py - 3, 5, 1);
    }
    ground = c;
  }

  /* ---------- Residents ---------- */
  const agents = {};
  const jobSpot = id => {
    const q = G.people[id], j = q.job, h = (PEOPLE.findIndex(p => p.id === id) * 37) % 23 - 11;
    switch (j) {
      case 'racks': return [300 + h * 2, 352 + (h % 3) * 3, 'work'];
      case 'tannery': return [352 + h, 446, 'work'];
      case 'kennel': return [590 + h, 470 + (h % 4), false];
      case 'radio': return [600 + h * .4, 358, false];
      case 'repair': { const s = worstSeg(); const [px, py] = segInside(s); return [px + h, py, 'work'] }
      case 'hearth': return [h % 2 ? 470 : 576, h % 2 ? 312 : 274, 'carry'];
      case 'wood': return ['out'];
      default: return [436 + h * 2, 396 + (h % 3) * 4, false];
    }
  };
  function worstSeg() { let w = G.wall[0]; for (const s of G.wall) if (s.hp < w.hp) w = s; return w }
  function segInside(s) {
    let px = (s.x + .5) * T, py = (s.y + .5) * T;
    if (s.side === 'north') py += 22; if (s.side === 'south') py -= 14; if (s.side === 'east') px -= 18; if (s.side === 'west') px += 18;
    return [clamp(px, IN.x0 + 10, IN.x1 - 10), clamp(py, IN.y0 + 16, IN.y1 - 8)];
  }
  function postSpot(id, i) {
    const side = G.people[id].post;
    const n = 6, k = i % n;
    if (side === 'north') return [IN.x0 + 50 + k * 60, IN.y0 + 6];
    if (side === 'south') return [IN.x0 + 40 + k * 64, IN.y1 - 6];
    if (side === 'east') return [IN.x1 - 10, IN.y0 + 40 + k * 46];
    if (side === 'west') return [IN.x0 + 10, IN.y0 + 40 + k * 46];
    return null;
  }
  function schedule(id, i) { // where this person wants to be right now
    const m = G.min, night = G.phase === 'night';
    if (night) { const p = postSpot(id, i); return p ? [p[0], p[1], 'hunt', 'watch'] : ['bunk'] }
    if (G.weather && G.weather.storm && G.people[id].job === 'wood') return [436 + (i % 5) * 8, 396, false];
    if (m < 7 * 60) return ['bunk'];
    if (m >= 18 * 60) return [420 + (i % 8) * 9 + (i % 2) * 2, 392 + ((i * 5) % 5) * 4 - (i % 2 ? 18 : 0), false];
    if (G.people[id].job === 'wood' && m > 16 * 60) return [570 + (i % 4) * 8, 272, 'carry'];
    return jobSpot(id);
  }
  function syncAgents() {
    const home = atHome().filter(p => p.id !== G.hero);
    for (const k in agents) if (!home.some(p => p.id === k)) delete agents[k];
    home.forEach((p, i) => {
      if (!agents[p.id]) agents[p.id] = { id: p.id, x: B.bunk.door[0] + (i % 5) * 6, y: B.bunk.door[1] + 4, path: [], dir: 'down', walk: false, act: false, hidden: false, seed: i * 1.7, wait: 0, goal: null, i };
    });
  }
  function routeTo(a, gx, gy) {
    const lane = 382; // the open middle of the yard
    a.path = Math.abs(a.y - gy) < 10 ? [[gx, gy]] : [[a.x, lane], [gx, lane], [gx, gy]];
  }
  function updateAgents(dt) {
    syncAgents();
    let i = 0;
    for (const id in agents) {
      const a = agents[id]; a.i = i++;
      const goal = schedule(id, a.i);
      const gk = goal.join(',');
      if (gk !== a.goal) {
        a.goal = gk; a.hidden = false;
        if (goal[0] === 'bunk') { routeTo(a, B.bunk.door[0] + (a.i % 6) * 4 - 10, B.bunk.door[1]); a.vanish = true }
        else if (goal[0] === 'out') { routeTo(a, 448, GATE_PX.y - 4); a.path.push([448, GATE_PX.y + 30]); a.vanish = true }
        else { routeTo(a, goal[0], goal[1]); a.vanish = false; a.workAct = goal[2] }
      }
      if (a.path.length) {
        const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), sp = 34;
        if (d < 2) { a.path.shift(); if (!a.path.length && a.vanish) a.hidden = true }
        else { a.x += dx / d * Math.min(d, sp * dt); a.y += dy / d * Math.min(d, sp * dt); a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up') }
        a.walk = true; a.act = a.workAct === 'carry' ? 'carry' : false;
      } else {
        a.walk = false; a.act = a.workAct || false;
        if (G.phase === 'night') a.dir = G.people[id].post === 'north' ? 'up' : G.people[id].post === 'east' ? 'right' : G.people[id].post === 'west' ? 'left' : 'down';
        else if (a.act === 'work') a.dir = 'up';
        else a.dir = 'down';
      }
    }
  }

  /* ---------- The player in the fort ---------- */
  const me = { x: 448, y: 470, dir: 'up', walk: false, t: 0 };
  function placeAtGate() { me.x = 448; me.y = GATE_PX.y - 20; me.dir = 'up' }
  function solidAt(x, y) {
    if (x < 4 || y < 4 || x > W_PX - 4 || y > H_PX - 4) return true;
    for (const k in B) { const s = B[k].solid; if (s && x > s[0] && x < s[2] && y > s[1] && y < s[3]) return true }
    const tx = Math.floor(x / T), ty = Math.floor((y - 4) / T);
    const s = segAt(tx, ty);
    if (s && s.hp > 0 && !(s.gate && G.phase !== 'night')) return true;
    for (const b of G.builds) if (b.type === 'wall' && b.hp > 0 && b.x === tx && b.y === ty) return true;
    return false;
  }
  function moveMe(dt) {
    const s = Input.stick(); me.t += dt;
    me.walk = s.mag > .15;
    if (!me.walk) return;
    const sp = 58 * (.5 + .5 * s.mag);
    const nx = me.x + s.x * sp * dt, ny = me.y + s.y * sp * dt;
    if (!solidAt(nx, me.y)) me.x = nx;
    if (!solidAt(me.x, ny)) me.y = ny;
    me.dir = Math.abs(s.x) > Math.abs(s.y) ? (s.x > 0 ? 'right' : 'left') : (s.y > 0 ? 'down' : 'up');
  }
  function nearBuilding() {
    let best = null, bd = 30;
    for (const k in B) { const d = Math.hypot(B[k].door[0] - me.x, B[k].door[1] - me.y); if (d < bd) { bd = d; best = k } }
    for (const [px, py, side] of PLATFORMS) { const d = Math.hypot(px + 20 - me.x, py + 56 - me.y); if (d < 30 && d < bd) { bd = d; best = 'post:' + side } }
    return best;
  }

  /* ---------- Camera ---------- */
  let zoomFar = false, scale = 3, camX = 0, camY = 0, DPR = 1;
  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 3);
    cv.width = Math.round(innerWidth * DPR); cv.height = Math.round(innerHeight * DPR);
  }
  function camera() {
    const near = Math.max(2, Math.round(cv.height / 250));
    // far view: the whole fort with its watch platforms fits on screen
    const far = Math.min(cv.height / (IN.y1 - IN.y0 + 96), cv.width / (IN.x1 - IN.x0 + 120));
    scale = zoomFar || build.on ? far : near;
    const vw = cv.width / scale, vh = cv.height / scale;
    // far view holds still on the fort; build mode and near view follow you
    const fx = zoomFar && !build.on ? (IN.x0 + IN.x1) / 2 : me.x, fy = zoomFar && !build.on ? (IN.y0 + IN.y1) / 2 + 8 : me.y;
    camX = clamp(fx - vw / 2, 0, Math.max(0, W_PX - vw)); camY = clamp(fy - vh / 2, 0, Math.max(0, H_PX - vh));
    if (vw > W_PX) camX = (W_PX - vw) / 2; if (vh > H_PX) camY = (H_PX - vh) / 2;
  }
  const screenToMap = (sx, sy) => [sx * DPR / scale + camX, sy * DPR / scale + camY];
  const mapToScreen = (x, y) => [(x - camX) * scale / DPR, (y - camY) * scale / DPR];

  /* ---------- Drawing ---------- */
  function draw(t) {
    buildGround(); camera();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1b2838'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
    ctx.drawImage(ground, 0, 0);
    const night = G.phase === 'night' ? 1 : smooth(17.5 * 60, 20.5 * 60, G.min) + (1 - smooth(5.5 * 60, 7.5 * 60, G.min)) * (G.min < 8 * 60 ? 1 : 0);
    const lit = night > .2;
    const list = []; // [y, fn]
    const add = (y, f) => list.push([y, f]);

    // trees around the clearing
    for (const tr of mapTrees()) if (!V.isFelled(tr)) {
      const [px, py] = toPx(tr.x, tr.z);
      add(py, () => {
        const h = 46 + tr.h * 2.4;
        if (tr.birch) drawBirch(ctx, px, py, h, tr.seed, false); else drawFir(ctx, px, py, h, tr.seed, false);
        if (tr.dead && (heroIs('tomas') || tr.checked)) { ctx.fillStyle = '#ff5a3c'; ctx.fillRect(px - 1, py - 14, 3, 4) }
      });
    }
    // buildings
    add(B.bunk.at[1], () => { drawCabin(ctx, B.bunk.at[0], B.bunk.at[1], t, night, lit, false); if (lit) drawCabinLights(ctx, B.bunk.at[0], B.bunk.at[1], t, night, lit, false) });
    add(258, () => { ctx.drawImage(Sprites.building('smokehouse', lit), B.smoke.at[0], B.smoke.at[1]); Sprites.smoke(ctx, B.smoke.at[0] + 48, B.smoke.at[1] + 4, t, sum(G.s.racks) > 0 ? 6 : 2) });
    const rackFrac = clamp(sum(G.s.racks) / 170);
    add(306, () => { ctx.drawImage(Sprites.building('racks'), 282, 270); Sprites.rackMeat(ctx, 282, 270, clamp(rackFrac * 2), t) });
    add(344, () => { ctx.drawImage(Sprites.building('racks'), 282, 308); Sprites.rackMeat(ctx, 282, 308, clamp(rackFrac * 2 - 1), t) });
    add(258, () => { ctx.drawImage(Sprites.building('woodshed'), B.shed.at[0], B.shed.at[1]); drawWoodStack(B.shed.at[0] + 6, B.shed.at[1] + 52) });
    add(348, () => ctx.drawImage(Sprites.building('radio', lit && Sim.radioOn()), B.radio.at[0], B.radio.at[1]));
    add(456, () => { ctx.drawImage(Sprites.building('tannery', lit), B.tannery.at[0], B.tannery.at[1]); const h = sum(G.s.hides); for (let i = 0; i < Math.min(3, h); i++) { ctx.fillStyle = '#c9a57c'; ctx.fillRect(348 + i * 3, 440 - i * 2, 9, 7) } });
    add(450, () => ctx.drawImage(Sprites.building('kennel'), B.kennel.at[0], B.kennel.at[1]));
    for (let i = 0; i < Math.min(G.dogs.n, DOGPOS.length) - (G.party && G.party.sled ? Math.min(G.dogs.n, G.party.dogs || 0) : 0); i++) {
      const [dx, dy] = DOGPOS[i]; add(dy, () => { ctx.save(); ctx.translate(dx, dy); Pets.draw(ctx, i % 3 === 1 ? 'honey' : 'birch', t + i, i % 2 ? 'left' : 'right', false); ctx.restore() });
    }
    add(392, () => { ctx.drawImage(Sprites.building('firepit'), B.fire.at[0], B.fire.at[1]); if (G.min > 17 * 60 || G.min < 7 * 60 || G.phase === 'night') Sprites.fire(ctx, B.fire.at[0] + 12, B.fire.at[1] + 10, t, 1.3) });
    for (const [px, py] of PLATFORMS) add(py + 54, () => ctx.drawImage(Sprites.building('platform'), px, py));
    // markers for the dead, by the gate
    G.markers.forEach((m, i) => { const x = 360 + (i % 8) * 9, y = 546 + Math.floor(i / 8) * 10; add(y, () => { // a carved post with a peaked top, tied with a strip of the person's own coat colour
      const c = (PERSON[m.id] || {}).coat || [200, 120, 80];
      ctx.fillStyle = '#25304a'; ctx.fillRect(x - 2, y - 12, 5, 13); ctx.fillRect(x - 1, y - 14, 3, 2);
      ctx.fillStyle = '#9d5941'; ctx.fillRect(x - 1, y - 11, 3, 11); ctx.fillRect(x, y - 13, 1, 2);
      ctx.fillStyle = 'rgb(' + c.join(',') + ')'; ctx.fillRect(x - 1, y - 8, 3, 2);
      ctx.fillStyle = '#e8c79a'; ctx.fillRect(x, y - 11, 1, 1) }) });
    // the wall
    for (const s of G.wall) {
      const x = s.x * T, y = (s.y + 1) * T;
      if (s.gate) add(y, () => drawGate(x, y, s));
      else add(y - (s.side === 'north' ? 6 : 0), () => Sprites.stake(ctx, x, y, s.hp, s.side === 'east' || s.side === 'west' ? 18 : 22));
    }
    // things the player has placed outside
    for (const b of G.builds) {
      const x = b.x * T, y = (b.y + 1) * T;
      if (b.type === 'wall') add(y, () => Sprites.stake(ctx, x, y, b.hp, 18));
      else if (b.type === 'fire') add(y - 8, () => { Sprites.firewood(ctx, x + 8, y - 4); if (b.lit) Sprites.fire(ctx, x + 8, y - 6, t + b.x, 1.1) });
      else if (b.type === 'pit') add(y - 9, () => Sprites.pit(ctx, x + 8, y - 8, b.trapped));
    }
    // residents and the player
    for (const id in agents) { const a = agents[id]; if (!a.hidden) add(a.y, () => Sprites.person(ctx, id, a.x, a.y, t + a.seed, a.dir, a.walk, a.act)) }
    if (G.place === 'fort') add(me.y, () => Sprites.person(ctx, G.hero, me.x, me.y, me.t, me.dir, me.walk, G.phase === 'night' ? 'hunt' : false));
    if (Night.active()) Night.sprites(add, t);
    if (G.freightVisit) add(GATE_PX.y + 40, () => { ctx.save(); ctx.translate(448, GATE_PX.y + 44); Pets.draw(ctx, 'sled', t, 'right', false, 6); ctx.restore(); for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(480 + i * 18, GATE_PX.y + 46); Pets.draw(ctx, i % 2 ? 'honey' : 'birch', t + i, 'right', false); ctx.restore() } });

    list.sort((a, b) => a[0] - b[0]);
    for (const [, f] of list) f();

    if (build.on) drawBuildGrid();
    // night and dusk light
    if (night > .05) Night.light(ctx, night, t, { camX, camY, scale, w: cv.width, h: cv.height });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function drawGate(x, y, s) {
    const open = G.phase !== 'night' && G.place === 'fort' && !G.weather.storm;
    ctx.fillStyle = '#25304a'; ctx.fillRect(x - 1, y - 30, 3, 30);
    if (s.x === V.GATE[1]) { ctx.fillRect(x + 14, y - 30, 3, 30); ctx.fillRect(x - 17, y - 32, 34, 4); ctx.fillStyle = '#9d5941'; ctx.fillRect(x - 16, y - 31, 32, 2) }
    if (!open) { ctx.fillStyle = s.hp > 30 ? '#9d5941' : '#714142'; ctx.fillRect(x + 1, y - 22, 14, 22); ctx.fillStyle = '#c17a4d'; ctx.fillRect(x + 2, y - 21, 4, 20); ctx.fillRect(x + 9, y - 21, 4, 20); ctx.fillStyle = '#25304a'; ctx.fillRect(x + 1, y - 13, 14, 2) }
  }
  function drawWoodStack(x, y) {
    const dry = Math.min(60, Math.round(G.s.dry / 2)), green = Math.min(30, Math.round(greenWood() / 3));
    for (let i = 0; i < dry; i++) { const col = i % 10, row = Math.floor(i / 10); ctx.fillStyle = '#25304a'; ctx.fillRect(x + col * 6.5, y - 6 - row * 5, 6, 5); ctx.fillStyle = '#c99a63'; ctx.fillRect(x + col * 6.5 + 1, y - 5 - row * 5, 4, 3); ctx.fillStyle = '#8c5a33'; ctx.fillRect(x + col * 6.5 + 2, y - 4 - row * 5, 2, 1) }
    for (let i = 0; i < green; i++) { const col = i % 6, row = Math.floor(i / 6); const gx = x + 74 + col * 5, gy = y + 14 - row * 4; ctx.fillStyle = '#25304a'; ctx.fillRect(gx, gy - 5, 5, 4); ctx.fillStyle = '#e8d9a8'; ctx.fillRect(gx + 1, gy - 4, 3, 2) }
  }

  /* ---------- Build mode: walls, fire lines and pit traps outside the wall ---------- */
  const build = { on: false, tool: 'wall' };
  const outsideOk = (tx, ty) => {
    const { x0, x1, y0, y1 } = V.WALL;
    if (tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1) return false;
    if (tx < x0 - 8 || tx > x1 + 8 || ty < y0 - 8 || ty > y1 + 8 || tx < 0 || ty < 0 || tx >= V.MAP_W || ty >= V.MAP_H) return false;
    if (ty > y1 && ty < y1 + 6 && (tx === V.GATE[0] || tx === V.GATE[1])) return false; // keep the gate road open
    for (const tr of mapTrees()) if (!V.isFelled(tr)) { const [px, py] = toPx(tr.x, tr.z); if (Math.abs(px - (tx + .5) * T) < 10 && Math.abs(py - (ty + .5) * T) < 10) return false }
    return true;
  };
  const wallCost = () => heroIs('tomas') ? 3 : COST.wall;
  function buildTap(px, py) {
    const tx = Math.floor(px / T), ty = Math.floor(py / T), tool = build.tool;
    if (tool === 'repair') {
      const s = segAt(tx, ty) || G.builds.find(b => b.type === 'wall' && b.x === tx && b.y === ty);
      if (!s) return UI.toast('Tap a damaged stretch of wall.');
      if (s.hp >= 100) return UI.toast('That stretch is sound.');
      const per = heroIs('tomas') || homeWith('builder') ? 40 : 20, need = Math.ceil((100 - s.hp) / per);
      if (G.s.dry < need) return UI.toast('Not enough dry wood (' + need + ' logs needed).');
      G.s.dry -= need; s.hp = 100; Sound.play('build'); advance(20); return UI.toast('Mended. −' + need + ' dry wood.');
    }
    const existing = G.builds.findIndex(b => b.x === tx && b.y === ty);
    if (tool === 'remove') { if (existing >= 0) { const b = G.builds[existing]; if (b.type === 'wall') G.s.dry += 2; G.builds.splice(existing, 1); Sound.play('wood') } return }
    if (existing >= 0) return UI.toast('Something is already there.');
    if (!outsideOk(tx, ty)) return UI.toast('Build outside the wall, on open ground near it.');
    if (tool === 'wall') { if (!Sim.spend(wallCost())) return UI.toast('A stretch of wall needs ' + wallCost() + ' dry logs.'); G.builds.push({ type: 'wall', x: tx, y: ty, hp: 100 }); advance(15) }
    if (tool === 'fire') { if (!Sim.spend(COST.fire)) return UI.toast('A fire line needs 2 dry logs to lay.'); G.builds.push({ type: 'fire', x: tx, y: ty, lit: false }); advance(10) }
    if (tool === 'pit') { if (G.builds.filter(b => b.type === 'pit').length >= 8) return UI.toast('Eight pits is all the ground will take.'); G.builds.push({ type: 'pit', x: tx, y: ty }); advance(45) }
    Sound.play('build');
  }
  function drawBuildGrid() {
    ctx.globalAlpha = .18; ctx.strokeStyle = '#25304a'; ctx.lineWidth = 1 / scale;
    const { x0, x1, y0, y1 } = V.WALL;
    for (let x = x0 - 8; x <= x1 + 9; x++) { ctx.beginPath(); ctx.moveTo(x * T, (y0 - 8) * T); ctx.lineTo(x * T, (y1 + 9) * T); ctx.stroke() }
    for (let y = y0 - 8; y <= y1 + 9; y++) { ctx.beginPath(); ctx.moveTo((x0 - 8) * T, y * T); ctx.lineTo((x1 + 9) * T, y * T); ctx.stroke() }
    ctx.globalAlpha = 1;
  }
  function buildActions() {
    const tools = [['wall', 'Wall · ' + wallCost()], ['fire', 'Fire line · 2'], ['pit', 'Pit trap'], ['repair', 'Repair'], ['remove', 'Remove']];
    const acts = [{ label: 'Done', cls: 'gold', fn: () => { build.on = false; UI.hint('') } }];
    for (const [k, l] of tools) acts.push({ label: (build.tool === k ? '✓ ' : '') + l, cls: build.tool === k ? 'on' : '', fn: () => { build.tool = k; UI.hint(buildHint()) } });
    UI.actions(acts);
  }
  const buildHint = () => ({ wall: 'Tap open ground outside the wall to raise a stretch of stakes (dry wood).', fire: 'Fire lines burn at night and turn animals away. Each costs wood to light.', pit: 'Pit traps hold a wolf or bear till dawn. Mammoths just fill them in.', repair: 'Tap a damaged stretch of wall to mend it.', remove: 'Tap something you built to take it down.' }[build.tool] + ' Dry wood: ' + Math.floor(G.s.dry));

  /* ---------- Time passes for chores ---------- */
  function advance(minutes) { G.min += minutes }

  /* ---------- Each frame ---------- */
  let hudKey = '';
  function update(dt, t) {
    if (!build.on) moveMe(dt);
    updateAgents(dt);
    for (const tap of Input.takeTaps()) onTap(tap.x, tap.y);
    if (build.on) { buildActions(); return }
    if (Night.active()) return;
    // the gate
    if (me.y > GATE_PX.y - 6 && me.x > GATE_PX.x0 - 2 && me.x < GATE_PX.x1 + 2) {
      me.y = GATE_PX.y - 12;
      Game.tryLeave();
    }
    const near = nearBuilding();
    const acts = [];
    if (near) acts.push({ label: near.startsWith('post:') ? 'Watch posts' : B[near].name, cls: 'gold', fn: () => openBuilding(near) });
    if (G.min >= 18 * 60) acts.push({ label: 'Begin the night', fn: () => Game.beginNight() });
    UI.actions(acts);
    const hk = near || '';
    if (hk !== hudKey) { hudKey = hk; UI.hint(near ? '' : G.min < 18 * 60 ? (G.weather.storm ? 'The storm keeps everyone inside the wall today.' : 'Walk to a building or tap it. The gate is at the bottom.') : 'Evening. Do your chores, then begin the night.') }
  }
  function onTap(sx, sy) {
    const [px, py] = screenToMap(sx, sy);
    if (build.on) return buildTap(px, py);
    for (const k in B) { const h = B[k].hit; if (px > h[0] && px < h[2] && py > h[1] && py < h[3]) return openBuilding(k) }
    for (const [x, y, side] of PLATFORMS) if (px > x && px < x + 40 && py > y && py < y + 56) return openBuilding('post:' + side);
    for (const s of G.wall) if (Math.abs(px - (s.x + .5) * T) < 8 && Math.abs(py - (s.y + .5) * T) < 10) return Panels.wall(s);
    for (const id in agents) { const a = agents[id]; if (!a.hidden && Math.abs(px - a.x) < 8 && py < a.y + 2 && py > a.y - 26) return Panels.person(id) }
  }
  function openBuilding(k) {
    if (k.startsWith('post:')) return Panels.people('posts');
    ({ bunk: Panels.bunk, smoke: Panels.smoke, racks: Panels.smoke, shed: Panels.shed, radio: Panels.radio, tannery: Panels.tannery, kennel: Panels.kennel, fire: Panels.fire, gate: () => Game.tryLeave(), markers: Panels.markers })[k]();
  }

  return { initWall, wallScore, autoRepair, damageNear, segAt, update, draw, resize, placeAtGate, me, agents, B, IN, GATE_PX, PLATFORMS, T, toPx, toWorld, mapToScreen, screenToMap, build, buildHint, advance, solidAt, mapTrees, toggleZoom: () => { zoomFar = !zoomFar }, setZoom: v => { zoomFar = !!v }, get scale() { return scale }, get zoomFar() { return zoomFar }, invalidate: () => { groundKey = '' } };
})();
