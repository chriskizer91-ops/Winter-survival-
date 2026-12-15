const AimedShot = (() => {
  const M = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const PACE = 0.9;

  /* ---- every number that shapes the shot is in this block ---- */
  const KIND = {
    //        body oval (m)          clean zone: x is toward the head, y is up        rifle: sighted-in distance, longest shot, fall and push at the longest shot (m)
    elk:    { body: { rx: 1.00, ry: .51 }, vital: { x: .71, y: -.14, rx: .27, ry: .27 }, zero: 60, max: 170, drop: .36, drift: .34 },
    hare:   { body: { rx: .21, ry: .14 },  vital: { x: .03, y: 0,    rx: .13, ry: .09 }, zero: 35, max: 110, drop: .10, drift: .12 },
    grouse: { body: { rx: .16, ry: .12 },  vital: { x: .02, y: 0,    rx: .10, ry: .08 }, zero: 35, max: 110, drop: .10, drift: .12 }
  };
  const SWAY = 4.2,        // mrad of wander with normal breathing
        HELD = .18,        // share of that left once the breath is held
        TIRED = 2.4,       // extra mrad per point of stress (held too long)
        KICK = 4.6,        // mrad the muzzle jumps on a heartbeat at 60 bpm
        KICK_FADE = .12,   // seconds for a kick to die away
        QUIET_AFTER = .30, // the still moment starts this long after a beat …
        QUIET_BEFORE = .08,// … and ends this long before the next
        SPREAD = .35;      // mrad of honest rifle scatter

  const init = h => { h.aim = h.aim || { x: 0, y: 0, touched: false }; return h.aim };
  const aimBy = (h, dx, dy, limX = 28, limY = 18) => { const a = init(h); a.x = clamp(a.x + dx, -limX, limX); a.y = clamp(a.y + dy, -limY, limY); a.touched = true };
  const aimAt = (h, x, y) => { const a = init(h); a.x = x; a.y = y; a.touched = true };

  // how far the bullet falls and how far the wind pushes it, in metres. cross: -1 … +1 (+ pushes the bullet to the right)
  function ballistics(kind, dist, cross = 0) {
    const k = KIND[kind] || KIND.elk, f = clamp((dist - k.zero) / (k.max - k.zero));
    return { drop: k.drop * M.pow(f, 1.6), drift: k.drift * cross * M.pow(clamp(dist / k.max, 0, 1.2), 2) };
  }
  // breath and heartbeat: where the muzzle is wandering right now, in mrad
  function wobble(h, t) {
    const rate = clamp(h.rate || 60, 40, 130), period = 60 / rate, phase = ((h.beat || 0) % 1 + 1) % 1, since = phase * period;
    const rest = h.steady ? clamp((h.breath || 0) / .42) : 0, effort = h.stress || 0, A = SWAY * (1 - (1 - HELD) * rest) + TIRED * effort, s = (h.seedBeat || 0) * 18;
    const kick = M.exp(-since / KICK_FADE), K = KICK * M.sqrt(rate / 60) * kick;
    return { x: A * (.62 * M.sin(1.9 * t + s) + .28 * M.sin(4.3 * t + 1 + s)) + .45 * K, y: A * (.5 * M.cos(1.4 * t + s * .7) + .2 * M.sin(3.7 * t)) + K,
             kick, quiet: since > QUIET_AFTER && period - since > QUIET_BEFORE, phase, since, period, rest, effort };
  }
  const inOval = (x, y, o, cx = 0, cy = 0) => { const a = (x - cx) / o.rx, b = (y - cy) / o.ry; return a * a + b * b };
  // which zone a point on the sheet is in. x, y in metres from the middle of the body; facing: +1 if the head is to the right
  function zone(kind, x, y, facing = 1, aspect = 1) {
    const k = KIND[kind] || KIND.elk, sx = clamp(aspect, .35, 1), lx = x * facing / sx;
    if (inOval(lx, y, k.vital, k.vital.x, k.vital.y) <= 1) return 'clean';
    return inOval(lx, y, k.body) <= 1 ? 'wound' : 'miss';
  }
  /* The whole shot. env = { kind, dist, cross, facing, aspect, scale, t, assist, seed }
       cross  = sin(wind direction - direction of fire), signed. In Till the Thaw: Math.sin(h.wind - h.orient)
       facing = +1 when the animal's head is to the right on screen, -1 to the left
       aspect = 1 broadside … smaller when quartering (0.35 is the narrowest it is allowed to get)        */
  function dial(h, env) {
    const a = init(h), kind = env.kind || 'elk', D = M.max(5, env.dist) * PACE, m = D / 1000, w = wobble(h, env.t || 0), b = ballistics(kind, env.dist, env.cross || 0);
    const r1 = M.sin((env.seed || 0) * 12.9898 + 4.1) * 43758.5453, r2 = M.sin((env.seed || 0) * 78.233 + 1.7) * 12543.123, sx = ((r1 - M.floor(r1)) - .5) * 2 * SPREAD, sy = ((r2 - M.floor(r2)) - .5) * 2 * SPREAD;
    const bead = { x: a.x + w.x, y: a.y + w.y };                                             // where the bead is pointing (mrad)
    const impact = { x: (bead.x + sx) * m + b.drift, y: (bead.y + sy) * m - b.drop };       // where the bullet lands (m)
    const sc = env.scale || 1;                                                                // a smaller animal of the same kind (a cow elk is about 0.8 of a bull)
    const facing = env.facing || 1, aspect = env.aspect == null ? 1 : env.aspect, zoneAt = (x, y) => zone(kind, x / sc, y / sc, facing, aspect), result = zoneAt(impact.x, impact.y);
    // an honest reason: take away one cause at a time and see which one would have made it clean
    let text = 'Still and steady.';
    if (result !== 'clean') {
      const clean = (x, y) => zoneAt(x, y) === 'clean', calm = { x: a.x + w.x - .45 * KICK * M.sqrt((h.rate || 60) / 60) * w.kick, y: a.y + w.y - KICK * M.sqrt((h.rate || 60) / 60) * w.kick };
      const aimOnly = clean((a.x + sx) * m + b.drift, (a.y + sy) * m - b.drop);                                   // was the aim itself right?
      text = !w.quiet && clean((calm.x + sx) * m + b.drift, (calm.y + sy) * m - b.drop) ? 'The beat threw it.'
        : aimOnly ? (w.effort > .12 ? 'I held my breath too long.' : !h.steady ? 'I never settled my breathing.' : 'It wandered off the mark.')
        : clean(impact.x, impact.y + b.drop) ? 'Low. Farther than I judged.'
        : clean(impact.x - b.drift, impact.y) ? 'The wind took it.'
        : clean(impact.x - b.drift, impact.y + b.drop) ? 'Low and wide. Distance and wind both.'
        : result === 'miss' ? 'A clean miss. Better that than a bad hit.' : 'Off the mark.';
    }
    return { result, text, bead, impact, drop: b.drop, drift: b.drift, hold: { x: -b.drift / m, y: b.drop / m },   // hold = how far off the mark to aim, in mrad
      quiet: w.quiet, kick: w.kick, phase: w.phase, rate: h.rate || 60, rest: w.rest, effort: w.effort, metres: D,
      guide: env.assist ? { x: b.drift / m, y: -b.drop / m } : null };                                             // where the bullet will land relative to the bead (mrad)
  }
  // one line the hunter says before he raises the rifle
  function read(kind, dist, cross = 0) {
    const paces = M.round(dist / 10) * 10, c = M.abs(cross), w = c < .2 ? 'No wind to speak of.' : (c < .6 ? 'A light wind' : 'A steady wind') + ' from the ' + (cross > 0 ? 'left.' : 'right.');
    return 'About ' + paces + ' paces. ' + w;
  }
  return { KIND, PACE, init, aimBy, aimAt, ballistics, wobble, zone, dial, read };
})();
