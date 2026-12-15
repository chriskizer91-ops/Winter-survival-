/* =====================================================================
   HERDFALL · 04 · THE VALLEY
   Shared geography for both views. Units are metres. The outpost is at
   (0,0); +x is east, +z is south. The 2D fort map is a window onto the
   same ground: one tile is 1.5 m.
   ===================================================================== */
const Valley = (() => {
  const TILE = 1.5, MAP_W = 56, MAP_H = 44, CX = 28, CY = 22;
  const WALL = { x0: 14, x1: 41, y0: 11, y1: 32 };            // wall tiles (inclusive)
  const GATE = [27, 28];                                         // gate tiles on the south wall
  const tileToWorld = (tx, ty) => [(tx + .5 - CX) * TILE, (ty + .5 - CY) * TILE];
  const worldToTile = (x, z) => [x / TILE + CX - .5, z / TILE + CY - .5];
  const HALF_X = (WALL.x1 - WALL.x0 + 1) * TILE / 2, HALF_Z = (WALL.y1 - WALL.y0 + 1) * TILE / 2;
  const GATE_POS = { x: 0, z: HALF_Z + .2 };
  const BOUNDS = { x0: -430, x1: 520, z0: -520, z1: 430 };

  /* ---------- Water: lake, river, bay ---------- */
  const LAKE = { x: -175, z: 60, rx: 78, rz: 52 };
  const SPRING = { x: -150, z: 82, r: 14 };                     // a warm spring keeps one patch of the lake thin
  const riverX = z => 82 + 18 * Math.sin(z / 70) + 8 * Math.sin(z / 23 + 1);
  const riverW = z => 7 + 2 * Math.sin(z / 41);
  const riverBend = z => Math.abs(-18 / 4900 * Math.sin(z / 70) - 8 / 529 * Math.sin(z / 23 + 1)) * 60; // curvature ~ fast water on bends
  const bayZ = x => 255 + 18 * Math.sin(x / 90) + 9 * Math.sin(x / 31);
  const BRIDGE = { z: -230 };                                    // an old log bridge far upstream

  function lakeD(x, z) { const a = (x - LAKE.x) / LAKE.rx, b = (z - LAKE.z) / LAKE.rz; return Math.sqrt(a * a + b * b) } // <1 inside
  function riverOff(x, z) { if (z > bayZ(x) + 6 || z < BOUNDS.z0) return 9; return (x - riverX(z)) / riverW(z) }   // |v|<1 inside
  function waterAt(x, z) {
    if (lakeD(x, z) < 1) return 'lake';
    if (z > bayZ(x)) return 'bay';
    if (Math.abs(riverOff(x, z)) < 1 && Math.abs(z - BRIDGE.z) > 3) return 'river';
    return null;
  }

  /* ---------- Ground height ---------- */
  function height(x, z) {
    let h = 4.2 * (fbm(x / 140 + 7, z / 140 + 3, 3) - .5) + 1.2 * (noise2(x / 30, z / 30) - .5);
    // flatten the clearing around the outpost
    const fort = smooth(32, 75, Math.max(Math.abs(x) - HALF_X, Math.abs(z) - HALF_Z, 0) + 30);
    h *= fort;
    // the plain is low and wide
    if (x > 100) h *= .55;
    // hills to the north and west
    h += 6 * smooth(-200, -480, z) + 5 * smooth(-280, -420, x);
    // carve the water down below the ice
    const l = lakeD(x, z), ro = Math.abs(riverOff(x, z)), bz = z - bayZ(x);
    const dip = Math.max(smooth(1.25, .95, l), smooth(1.7, 1, ro), smooth(-14, 2, bz));
    return lerp(h, -1.4, dip);
  }
  const ICE_Y = -.45;
  function groundY(x, z) { return waterAt(x, z) ? ICE_Y : Math.max(height(x, z), ICE_Y + .05) }

  /* ---------- Ice thickness in centimetres ---------- */
  function iceBase(kind) {
    const d = G ? G.day : 1, s = seasonOf(d).id;
    const base = { lake: 44, river: 30, bay: 24 }[kind];
    if (s === 'cold') return base;
    if (s === 'storm') return base * 1.08;
    const k = d - 7; // soft weeks: days 8, 9, 10
    return base * [1, .5, .34, .2][k] - (kind === 'bay' ? 3 * k : 0);
  }
  function ice(x, z, t = 0) {
    const kind = waterAt(x, z);
    if (!kind) return null;
    let cm = iceBase(kind) * (.88 + .24 * noise2(x / 9, z / 9));
    if (kind === 'lake') {
      const sp = Math.hypot(x - SPRING.x, z - SPRING.z) / SPRING.r;
      if (sp < 1.6) cm *= lerp(.15, 1, smooth(.3, 1.6, sp));
      cm *= lerp(.82, 1, smooth(.75, .95, 1 - lakeD(x, z))); // slightly thinner at the shore
    } else if (kind === 'river') {
      const off = Math.abs(riverOff(x, z));
      const current = (1 - off) * (.35 + .65 * clamp(riverBend(z) * 2.2));
      cm *= 1 - .78 * current;
      if (seasonOf(G.day).id === 'soft') cm -= 14 * (1 - off);
    } else {
      // salty bay ice shifts with tide and wind through the day
      const drift = (G ? G.min : 0) / 300 + (G ? G.day : 0) * 3;
      cm *= .45 + .9 * fbm(x / 45 + drift, z / 38 - drift * .6, 2);
      cm -= smooth(bayZ(x) + 60, bayZ(x) + 120, z) * 30; // open sea beyond
    }
    return Math.max(0, cm);
  }
  const ICE_NEED = { walk: 8, party: 10, sled: 18 };

  /* ---------- Trees: the same list feeds the 3D forest and the 2D map ---------- */
  let TREES = null;
  function trees() {
    if (TREES) return TREES;
    const out = [], r = rng(90127), step = 11;
    let i = 0;
    for (let z = BOUNDS.z0 + 8; z < BOUNDS.z1 - 8; z += step) for (let x = BOUNDS.x0 + 8; x < BOUNDS.x1 - 8; x += step) {
      const px = x + (r() - .5) * step * .9, pz = z + (r() - .5) * step * .9, roll = r(), roll2 = r(), roll3 = r();
      if (waterAt(px, pz) || lakeD(px, pz) < 1.12 || Math.abs(riverOff(px, pz)) < 1.6 || pz > bayZ(px) - 8) continue;
      // the clearing around the outpost and the track from the gate
      const fx = Math.abs(px) - HALF_X, fz = Math.abs(pz) - HALF_Z;
      if (fx < 9 && fz < 9) continue;
      if (Math.abs(px) < 8 && pz > 0 && pz < 120) continue;
      let dense = 0;
      if (px < 55 && pz < -24) dense = .82;                 // the north forest
      if (px < -30) dense = .78;                            // the west forest
      if (px < -255) dense = .9;                            // old timber beyond the lake
      if (px > 100) dense = .025;                           // the grass plain: a lone tree here and there
      if (px >= 55 && px <= 100 && pz < -24) dense = .45;   // the river woods
      if (pz > 120 && px < 60 && px > -30) dense = .3;
      if (px > -30 && px < 55 && pz > -24) dense = .12 * smooth(30, 70, Math.hypot(px, pz));
      dense *= .6 + .6 * fbm(px / 80, pz / 80, 2);
      if (roll > dense) continue;
      const birch = roll2 < (px < -255 ? .05 : .13);
      const old = px < -255;
      const dead = roll3 < (old ? .42 : .16);
      out.push({ key: 't' + i++, x: px, z: pz, y: groundY(px, pz) - .1, h: (old ? 15 : 10) + r() * 9, birch, dead, seed: 1000 + i, mark: false });
    }
    TREES = out;
    return out;
  }
  const isFelled = t => { const f = G.land.felled[t.key]; return f !== undefined && G.year - f < 5 };
  /* Average distance from the outpost to the nearest standing trees: the forest edge. */
  function forestEdge() {
    const d = trees().filter(t => !isFelled(t)).map(t => Math.hypot(t.x, t.z)).sort((a, b) => a - b).slice(0, 25);
    return d.reduce((a, b) => a + b, 0) / Math.max(1, d.length);
  }
  function forestHealth() {
    const T = trees(), near = T.filter(t => Math.hypot(t.x, t.z) < 260);
    return near.filter(t => !isFelled(t)).length / Math.max(1, near.length);
  }

  return { TILE, MAP_W, MAP_H, CX, CY, WALL, GATE, GATE_POS, HALF_X, HALF_Z, BOUNDS, LAKE, SPRING, BRIDGE, ICE_Y, ICE_NEED,
    tileToWorld, worldToTile, riverX, riverW, riverOff, bayZ, lakeD, waterAt, height, groundY, ice, iceBase, trees, isFelled, forestEdge, forestHealth };
})();
