/* =====================================================================
   HERDFALL · 14 · THE GAME
   Modes (title, fort, wild), the gate transitions, the main loop, the
   day and night cycle, reports, settings and boot.
   ===================================================================== */
const Game = (() => {
  let mode = 'title', paused = false, last = 0, t = 0, busy = false;
  const settings = Object.assign({ music: true, fx: true, high: !/Android|iPhone|iPad/i.test(navigator.userAgent) }, Store.get('settings', {}));
  const c2 = $('c2'), c3 = $('c3');

  function applySettings() { Store.set('settings', settings); try { Sound.set(settings.music, settings.fx) } catch (e) { } }
  function pause(p) { paused = p; if (p) Input.reset() }

  function show(which) {
    c2.style.display = which === 'fort' ? 'block' : 'none';
    c3.style.display = which === 'wild' ? 'block' : 'none';
    $('hud').hidden = which === 'title';
    $('zoomBtn').hidden = which !== 'fort';
    $('ov').getContext('2d').clearRect(0, 0, 9999, 9999);
    UI.actions([]); UI.hint(''); UI.meter(null);
  }

  /* ---------- Title ---------- */
  function toTitle() {
    mode = 'title'; show('title');
    const tt = $('title'); tt.hidden = false; tt.style.backgroundImage = 'url(' + IMG.vista + ')';
    const has = !!Store.load(), best = Store.get('best', 0);
    $('titleBtns').innerHTML = (has ? '<button class="gold" id="tCont">Continue the outpost</button>' : '') + '<button ' + (has ? '' : 'class="gold"') + ' id="tNew">' + (has ? 'Begin a new outpost' : 'Begin') + '</button>';
    $('titleNote').innerHTML = (best ? 'Best score so far: <b>' + best + '</b>. ' : '') + 'Hold your phone sideways. Left thumb walks, right thumb acts.';
    const unlock = () => { try { Sound.unlock(); applySettings() } catch (e) { } };
    if ($('tCont')) $('tCont').onclick = () => { unlock(); if (loadGame()) { tt.hidden = true; Fort.initWall(); enterFort(); maybeReports() } else UI.toast('That save could not be read.') };
    $('tNew').onclick = () => {
      unlock();
      if (has && !confirm('Start a new outpost? The saved one will be replaced.')) return;
      tt.hidden = true; $('hud').hidden = true;
      Panels.choose(id => { newGame(id); Fort.initWall(); Panels.autoAssign(); enterFort(); intro() });
    };
  }
  function intro() {
    const h = PERSON[G.hero];
    UI.panel('<div class="tag">Year 1 · day 1 · Deep Cold</div><h2>You are ' + h.name + ', ' + h.title + '</h2>' +
      '<p>The Ice Age never ended. This outpost of twenty stands between the forest and the grass plain, near a lake, a river and the sea bay. Its work is the great elk herd: when it migrates past, you hunt it and dry the meat for the collective down the line.</p>' +
      '<p>' + HEROES[G.hero].notice + '</p>' +
      '<p><b>Today:</b> walk out the gate at the bottom of the fort with a small party. Find the herd on the plain east of the river, take one animal cleanly, and bring it home. Cut wood on the way: standing dead trees burn tonight. Be back before dark.</p>' +
      '<div class="row"><button class="gold" data-a="ok">Into the outpost</button></div>', { ok: () => UI.close() }, { noClose: true });
  }

  /* ---------- The fort ---------- */
  function enterFort() {
    mode = 'fort'; show('fort'); $('title').hidden = true;
    G.place = 'fort'; Fort.resize();
    if (G.indoor == null) G.indoor = 15;
  }
  function tryLeave() {
    if (G.phase === 'night' || Night.active()) return UI.toast('The gate is barred for the night.');
    if (G.weather.storm) return UI.toast('A storm is on the outpost. Nobody leaves the wall today.');
    if (G.min > 16.5 * 60) return UI.toast('Too late in the day to go out. The light would be gone before you were back.');
    Panels.party((members, sled) => goOut(members, sled));
  }
  function goOut(members, sled) {
    if (busy) return; busy = true;
    UI.fade(true);
    const first = !World3D.ready;
    if (first) $('loading').style.display = 'grid', $('loading').textContent = 'The camera drops to the snow…';
    setTimeout(() => {
      try {
        World3D.init(settings.high);
        Wild.enter(members, sled);
        mode = 'wild'; show('wild'); World3D.resize();
      } catch (e) { console.error(e); UI.toast('The 3D valley could not open on this device: ' + e.message, 6000); mode = 'fort'; show('fort'); G.party = null; G.place = 'fort' }
      $('loading').style.display = 'none';
      UI.fade(false); busy = false; saveGame();
    }, first ? 80 : 450);
  }
  /* Called by Wild when the party comes back through the gate. */
  function backInside(got, why, party) {
    UI.fade(true);
    setTimeout(() => {
      enterFort(); Fort.placeAtGate(); Hunt.reset();
      UI.fade(false);
      const lines = [];
      if (why === 'hero-died') {
        lines.push('<b>' + G.markers[G.markers.length - 1].name + ' did not come home alive.</b> The party carried them back through the gate. A marker goes up beside it.');
      }
      const w = Wild.words(got);
      if (w) lines.push('Brought home: ' + w + '.');
      if (got.meat) lines.push('Fresh meat must go on the racks before it spoils. Hides to the tannery.');
      if (G.pendingNews && G.pendingNews.length) { lines.push('While you were out: ' + G.pendingNews.join(' ')); G.pendingNews = [] }
      if (why === 'collapse') lines.push('You collapsed from the cold and were carried home.');
      saveGame();
      const after = () => { if (!G.people[G.hero].alive) newHero(); };
      if (lines.length) UI.panel('<div class="tag">Through the gate · ' + fmtClock(G.min) + '</div><h2>Home</h2>' + lines.map(l => '<p>' + l + '</p>').join('') + '<div class="row"><button class="gold" data-a="ok">Into the evening</button></div>', { ok: () => UI.close() }, { noClose: true, onClose: after });
      else after();
    }, 500);
  }
  function newHero() {
    const living = alive().map(p => p.id);
    if (living.length < 6) { Sim.checkFail(); return endGame() }
    Panels.choose(id => { G.hero = id; UI.toast(name(id) + ' takes up the great rifle.'); saveGame() }, living.filter(id => HEROES[id]).concat(living.filter(id => !HEROES[id])).slice(0, 8));
  }

  /* ---------- Night and dawn ---------- */
  function beginNight() {
    if (Night.active() || mode !== 'fort') return;
    if (G.min < 17 * 60) return UI.toast('It is still day.');
    Fort.build.on = false;
    Night.start();
  }
  function dawn(nightLines) {
    const rep = Sim.dawn();
    Fort.invalidate();
    Panels.dawn(nightLines.concat(rep), maybeReports);
  }
  function maybeReports() {
    if (G.gameOver) return endGame();
    if (!G.people[G.hero].alive) return newHero();
    if (G.yearSummaryPending) { G.yearSummaryPending = false; return Panels.year(maybeReports) }
    if (G.pendingSled) return Panels.freight(() => { G.freightVisit = false; saveGame(); maybeReports() });
  }
  function endGame() { mode = 'fort'; Panels.gameOver(); }
  function startBuild() { if (mode !== 'fort' || Night.active()) return; Fort.build.on = true; UI.hint(Fort.buildHint()) }

  /* ---------- HUD in the fort ---------- */
  function fortHud() {
    const T = Weather.temp(), w = Weather.wind();
    UI.updateHud({
      time: fmtClock(G.min) + ' <i>' + (Night.active() ? 'night' : 'day ' + G.day) + '</i>',
      temp: fmtTemp(T) + ' <i>out · ' + fmtTemp(G.indoor ?? 15) + ' in</i>',
      wind: Weather.strength(w.speed) + (heroIs('kele') ? ' · ' + Math.round(w.speed) + ' km/h' : ''), windAngle: w.dir
    });
  }

  /* ---------- The loop ---------- */
  let hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t += dt;
    try {
      if (mode === 'fort' && G) {
        if (!paused) {
          if (Night.active()) Night.update(dt);
          else {
            G.min += dt * (G.weather.storm ? 4 : 2);
            if (G.min >= 21 * 60) { if (Fort.build.on) Fort.build.on = false; Night.start() }
          }
          Fort.update(dt, t);
        }
        Fort.draw(t);
        if ((hudT += dt) > .25) { hudT = 0; fortHud() }
        Sound.update({ inside: true, storm: G.weather.storm, night: Night.active() ? 1 : 0, spring: seasonOf(G.day).id === 'soft', walking: Fort.me.walk });
      } else if (mode === 'wild' && G) {
        if (!paused) Wild.update(dt);
        if (World3D.ready) Wild.draw(dt);
        Sound.update({ inside: false, storm: G.weather.storm, night: 0, spring: seasonOf(G.day).id === 'soft', walking: Wild.me.speed > .3 });
      }
    } catch (e) { console.error(e); if (!frame.err) { frame.err = 1; UI.toast('Something went wrong: ' + e.message, 6000) } }
  }

  function boot() {
    addEventListener('resize', () => { Fort.resize(); World3D.resize() });
    document.addEventListener('visibilitychange', () => { if (document.hidden && G && mode !== 'title') saveGame() });
    $('menuBtn').onclick = () => { if (G && mode !== 'title') Panels.menu() };
    $('zoomBtn').onclick = () => Fort.toggleZoom();
    Fort.resize();
    $('loading').style.display = 'none';
    toTitle();
    requestAnimationFrame(frame);
  }

  return { boot, pause, tryLeave, backInside, beginNight, dawn, startBuild, toTitle, applySettings, settings, get mode() { return mode } };
})();

window.addEventListener('load', () => Game.boot());
