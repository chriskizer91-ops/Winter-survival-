/* =====================================================================
   HERDFALL · 13 · THE HUNT
   Calm, slow, respectful. Raise the great rifle, settle the bead on the
   heart, hold your breath, and fire in the quiet between heartbeats.
   The shot itself is Till the Thaw's AimedShot. After a kill, one of
   the party gives thanks; then the animal is dressed and carried home.
   ===================================================================== */
const Hunt = (() => {
  const ov = $('ov'), g = ov.getContext('2d');
  const rifle = new Image(); rifle.src = IMG.rifle;
  const RIFLE = { bx: 671.1, by: 151.0, k: .525 };                 // where the front bead sits in the picture
  const thanksImg = $('thanksImg'); thanksImg.src = IMG.elk;
  let aim = false, fovNow = 66, h = null, holding = false, target = null, swayNow = { x: 0, y: 0 }, busyUntil = 0, thanksOn = false, pendingFollow = null, lastBeat = 0;
  const cam = () => World3D.camera;

  function reset() { aim = false; holding = false; target = null; fovNow = 66; thanksOn = false; pendingFollow = null; clearOv() }
  function clearOv() { ov.width = ov.width }
  function raise() {
    if (G.s.cartridges <= 0) return UI.toast('No cartridges. The great rifle is empty.');
    aim = true; h = { rate: Wild.me.heart, beat: 0, steady: false, breath: 0, stress: 0, seedBeat: Math.random(), aim: { x: 0, y: 0, touched: false } };
    UI.hint('Drag to put the bead behind the shoulder. Hold <b>Breathe</b> to steady; let go to fire, between heartbeats.');
  }
  function lower() { aim = false; holding = false; UI.hint(''); clearOv() }

  /* Which animal is on the bead, and where its body is relative to the bead, in milliradians. */
  const v = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();
  function findTarget() {
    const c = cam(); c.updateMatrixWorld();
    let best = null, bs = 1e9;
    // the camera is turned by the sway; measure from where the rifle is held, so the sway is counted once (in the dial)
    const sx = (c.rotation.y - Wild.me.yaw) * 1000, sy = (c.rotation.x - Wild.me.pitch) * 1000;
    const consider = (o, kind, x, z, hdg, dead) => {
      if (dead) return;
      const A = ANIMALS[kind];
      // the middle of the body, not the model's feet
      v.set(x + Math.cos(hdg) * A.bx, Valley.groundY(x, z) + A.h, z + Math.sin(hdg) * A.bx).applyMatrix4(c.matrixWorldInverse);
      if (v.z > -3) return;
      const ax = Math.atan2(v.x, -v.z) * 1000 - sx, ay = Math.atan2(v.y, -v.z) * 1000 + sy, d = Math.hypot(ax, ay);
      if (d < bs && d < 140) { bs = d; best = { o, kind, ax, ay, dist: -v.z, hdg } }
    };
    for (const e of Wild.allElk()) consider(e, e.kind, e.x, e.z, e.h, e.state === 'down' || e.gone);
    const b = Wild.bear; if (b && b.state !== 'gone' && b.state !== 'down') consider(b, 'bear', b.x, b.z, b.h || 0, false);
    for (const m of Wild.mammoths) { v.set(m.x, 2.5, m.z).applyMatrix4(c.matrixWorldInverse); if (v.z < -3 && Math.hypot(Math.atan2(v.x, -v.z), Math.atan2(v.y, -v.z)) * 1000 < 90) return { mammoth: true } }
    return best;
  }

  function update(dt) {
    if (pendingFollow && performance.now() > pendingFollow.at) { const f = pendingFollow; pendingFollow = null; follow(f) }
    fovNow += ((aim ? 17 : 66) - fovNow) * Math.min(1, dt * 6);
    if (!aim) { swayNow.x = swayNow.y = 0; if (fovNow > 65) clearOv(); return }
    h.rate = Wild.me.heart + (Wild.me.bodyT < 35.5 ? 12 : 0);
    const before = h.beat % 1;
    h.beat += dt * h.rate / 60;
    if (h.beat % 1 < before) { lastBeat = performance.now(); if (navigator.vibrate && Game.settings.fx) try { navigator.vibrate(8) } catch (e) { } }
    if (holding) { h.breath += dt; h.steady = true; h.stress = Math.max(0, (h.breath - 5.5) / 2.5) } else { h.steady = false; h.breath = 0; h.stress = Math.max(0, h.stress - dt) }
    const w = AimedShot.wobble(h, Wild.t);
    if (Wild.me.bodyT < 35.5) { w.x *= 1.8; w.y *= 1.8 }
    swayNow.x = -w.x / 1000; swayNow.y = w.y / 1000;
    target = findTarget();
    drawSight(w);
    UI.actions([
      { label: holding ? 'Release to fire' : 'Breathe', cls: 'gold big', hold: { start: () => { holding = true; Sound.play('tap') }, end: () => { if (holding) { holding = false; fire() } } } },
      { label: 'Lower', fn: lower }
    ]);
  }

  function drawSight(w) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (ov.width !== Math.round(W * dpr)) { ov.width = Math.round(W * dpr); ov.height = Math.round(H * dpr) }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, S = H / 560 * RIFLE.k, k = clamp((66 - fovNow) / 45);
    // vignette
    const vg = g.createRadialGradient(cx, cy, H * .25, cx, cy, H * .9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,10,20,' + (.55 * k) + ')'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (rifle.complete) g.drawImage(rifle, cx - RIFLE.bx * S, cy - RIFLE.by * S + (1 - k) * H * .6, rifle.width * S, rifle.height * S);
    // the heartbeat, a ring that jumps on each beat and settles in the quiet
    const since = (performance.now() - lastBeat) / 1000, quiet = w.quiet;
    const r = 14 + 22 * Math.exp(-since / .12);
    g.strokeStyle = quiet && h.steady ? 'rgba(150,240,160,.95)' : quiet ? 'rgba(255,240,200,.8)' : 'rgba(255,140,110,.85)';
    g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    g.fillStyle = '#fff4df'; g.font = '600 16px Book, sans-serif'; g.textAlign = 'center';
    g.shadowColor = '#000'; g.shadowBlur = 4;
    const read = target && target.kind ? AimedShot.read('elk', target.dist / AimedShot.PACE, cross(target)) : target && target.mammoth ? 'Nobody here hunts the mammoths.' : 'Nothing on the bead.';
    g.fillText(read, cx, 78);
    g.fillText(Math.round(h.rate) + ' beats a minute' + (h.steady ? ' · breath held ' + h.breath.toFixed(1) + 's' + (h.stress > 0 ? ' — too long' : '') : ''), cx, 102);
    if (target && target.kind === 'calf') { g.fillStyle = '#ffb4a0'; g.fillText('A calf. Let it grow.', cx, 102) }
    g.shadowBlur = 0;
  }
  function cross(t) {
    const w = Weather.wind(), c = cam(); c.getWorldDirection(fwd);
    const fireDir = Math.atan2(fwd.x, -fwd.z);
    return Math.sin(w.dir - fireDir) * clamp(w.speed / 30, 0, 1.2);
  }

  /* ---------- The shot ---------- */
  function fire() {
    if (!aim) return;
    const t = target;
    if (!t || t.mammoth) { UI.toast(t && t.mammoth ? 'You lower the rifle. Nobody hunts the mammoths.' : 'Nothing on the bead. You let the breath go.'); return }
    G.s.cartridges--; G.s.brass = (G.s.brass || 0) + 1; Sound.play('thump'); boom();
    const c = cam(); c.getWorldDirection(fwd); right.set(-fwd.z, 0, fwd.x).normalize();
    const hf = [Math.cos(t.hdg), Math.sin(t.hdg)];
    const facing = (hf[0] * right.x + hf[1] * right.z) > 0 ? 1 : -1;
    const los = Math.atan2(fwd.z, fwd.x), aspect = Math.abs(Math.sin(t.hdg - los));
    h.aim = { x: -t.ax, y: -t.ay, touched: true };
    const d = AimedShot.dial(h, { kind: 'elk', dist: t.dist / AimedShot.PACE, cross: cross(t), facing, aspect: Math.max(.35, aspect), scale: ANIMALS[t.kind].scale, t: Wild.t, seed: Math.random() * 999 });
    lower();
    const o = t.o, here = { x: o.x, z: o.z };
    const group = [Wild.herd, ...Wild.band].find(g => g && g.elk.includes(o));
    if (t.kind === 'bear') { if (d.result !== 'miss') { o.state = 'down'; G.score.killed++; const rec = recordKill('bear', null, o.x, o.z); o.rec = rec; thanks({ kind: 'bear', rec, x: o.x, z: o.z }) } else UI.toast(d.text); return }
    if (group) Wild.startFlee(group, Wild.me);
    if (d.result === 'clean') {
      o.state = 'down'; o.downT = 0; kill(o, null);
      UI.toast(t.dist < 60 ? 'Clean. It takes a few steps and lies down.' : 'A clean shot at ' + Math.round(t.dist / AimedShot.PACE) + ' paces.', 3200);
    } else if (d.result === 'wound') {
      o.state = 'wounded'; G.score.wounded++;
      const a = Math.atan2(o.z - Wild.me.z, o.x - Wild.me.x); o.bed = [o.x + Math.cos(a) * 150, o.z + Math.sin(a) * 150];
      UI.toast('<b>Hit, but not clean.</b> ' + d.text + ' It runs. Follow it and finish it.', 5000);
      const henrik = Wild.companion('marksman');
      if (henrik && G.s.cartridges > 0) pendingFollow = { at: performance.now() + 2600, o, who: henrik };
    } else UI.toast(d.text, 3500);
  }
  function follow(f) {
    const o = f.o; if (o.state !== 'wounded' && o.state !== 'bedded') return;
    G.s.cartridges--; G.s.brass = (G.s.brass || 0) + 1; Sound.play('thump');
    if (Math.random() < .7) { o.state = 'down'; o.downT = 0; G.score.wounded--; kill(o, f.who); UI.say(name(f.who), 'I have it. It is down.', 3500) }
    else UI.say(name(f.who), 'Missed. It is still running.', 3500);
  }
  function kill(o, shooter) {
    const near = Math.hypot(o.x, o.z) < 300;
    G.land.herd = Math.max(0, G.land.herd - 1); G.stats.kills++;
    G.land.pressure += near ? 1 : .3; if (near) G.land.killsNear++;
    if (o.kind === 'calf') { G.score.calves++; UI.say(G.party.members[0] ? name(G.party.members[0]) : '', 'A calf. That is a whole herd’s worth of years we just took.', 4000) }
    else G.score.clean++;
    o.rec = recordKill(o.kind, null, o.x, o.z);
    setTimeout(() => thanks({ kind: o.kind, rec: o.rec, x: o.x, z: o.z }), 1600);
  }

  /* ---------- The thanks ---------- */
  function thanks(k) {
    const members = (G.party ? G.party.members : []).filter(id => P(id).alive);
    const speaker = members.length ? members[(G.thanksTurn = ((G.thanksTurn || 0) + 1)) % members.length] : G.hero;
    k.rec.speaker = speaker;
    const line = PERSON[speaker].thanks.replace('{a}', ANIMALS[k.kind].noun);
    $('thanksLine').textContent = '“' + line + '”';
    $('thanksWho').textContent = '— ' + name(speaker) + ', ' + PERSON[speaker].title + ', to the ' + ANIMALS[k.kind].name;
    thanksImg.style.display = k.kind === 'bear' ? 'none' : 'block';
    $('thanks').classList.add('show'); thanksOn = true; busyUntil = performance.now() + 6500;
    Sound.play('thanks');
    UI.actions([]);
    const done = () => { $('thanks').classList.remove('show'); thanksOn = false; $('thanks').onclick = null };
    $('thanks').onclick = () => { if (performance.now() > busyUntil - 3500) done() };
    setTimeout(() => { if (thanksOn) done() }, 6500);
  }

  /* ---------- Dressing the animal ---------- */
  function dress(o) {
    const kind = o.kind || 'bear', A = ANIMALS[kind];
    const fast = Wild.companion('butcher') || heroIs('emeka');
    const careful = heroIs('yara') || Wild.companion('tanner');
    const secs = fast ? 3 : 6;
    UI.toast('Kneeling to work. Move to stop.');
    let tt = 0;
    const tick = setInterval(() => {
      if (!Wild.active || Input.stick().mag > .3) { clearInterval(tick); UI.meter(null); return }
      tt += .1; UI.meter('Dressing the ' + A.name, tt / secs);
      if (tt < secs) return;
      clearInterval(tick); UI.meter(null);
      const items = { meat: Math.round(A.meat * (careful ? 1.15 : 1) * (fast ? 1.05 : 1)), hide: A.hide, fat: A.fat + (careful ? 1 : 0), bone: A.bone };
      let scraps = Math.max(0, A.scraps - (careful ? 1 : 0) - (fast ? 1 : 0));
      o.dressed = true; o.gone = true; if (kind === 'bear') o.state = 'gone';
      G.min += fast ? 30 : 60;
      const src = o.rec ? o.rec.id : 0;
      const left = Wild.take(items, src, o.x, o.z);
      const near = Math.hypot(o.x, o.z) < 260;
      if (scraps && near) { G.land.predator += scraps * .4 }
      let msg = 'Dressed. ' + (Object.keys(left).length ? 'The packs are full; a cache is marked here with ' + Wild.words(left) + '. Come back for it before the wolves do.' : 'Everything is packed.');
      if (scraps) msg += near ? ' The scraps lie close to the wall: predators will learn this place.' : ' The scraps are left far out, for the ravens.';
      UI.toast(msg, 6000);
      if (fast) UI.say(name(fast === true ? G.hero : fast), 'Quick and clean. Nothing spoiled.', 3000);
    }, 100);
  }

  /* a rifle report, with a bit of echo off the ridge */
  function boom() { try { Sound.play('echo') } catch (e) { } }

  return { reset, raise, lower, update, dress, thanks, aiming: () => aim, fov: () => fovNow, sway: () => swayNow, held: () => holding ? h.breath : 0, busy: () => aim || thanksOn };
})();
